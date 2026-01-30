const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all actual routes (races)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                ar.*,
                ar.planned_route_id as route_id,
                pr.name as route_name,
                pr.route_from,
                pr.route_to,
                d.full_name as driver_name,
                v.brand,
                v.model,
                v.license_plate,
                (SELECT order_id FROM orders WHERE planned_route_id = pr.id LIMIT 1) as order_id
            FROM actual_routes ar
            JOIN planned_routes pr ON ar.planned_route_id = pr.id
            JOIN drivers d ON ar.driver_id = d.driver_id
            JOIN vehicles v ON ar.vehicle_id = v.vehicle_id
            ORDER BY ar.created_at DESC
        `);
        
        // Format for frontend
        const races = result.rows.map(r => ({
            ...r,
            vehicle_details: `${r.brand} ${r.model} (${r.license_plate})`,
            vehicle_model: `${r.brand} ${r.model}` // For frontend compatibility
        }));
        
        res.json(races);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// POST create new actual route (assign driver/vehicle to plan)
router.post('/', async (req, res) => {
    const { planned_route_id, driver_id, vehicle_id, start_time, status } = req.body;
    
    const client = await pool.pool.connect();
    try {
        await client.query('BEGIN');

        // Check if driver is available - DISABLED by request to allow reassignment
        /*
        const driverCheck = await client.query(
            'SELECT current_actual_route_id FROM drivers WHERE driver_id = $1',
            [driver_id]
        );
        if (driverCheck.rows[0]?.current_actual_route_id) {
            throw new Error('Driver is already assigned to a race');
        }
        */

        // Create actual route
        const insertResult = await client.query(`
            INSERT INTO actual_routes (planned_route_id, driver_id, vehicle_id, status, start_time)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [planned_route_id, driver_id, vehicle_id, status || 'назначен', start_time || new Date()]);
        
        const newRace = insertResult.rows[0];

        // Update driver status
        await client.query(
            'UPDATE drivers SET current_actual_route_id = $1 WHERE driver_id = $2',
            [newRace.id, driver_id]
        );

        // Update planned route status (optional but good for UX)
        await client.query(
            "UPDATE planned_routes SET status = 'В работе' WHERE id = $1",
            [planned_route_id]
        );

        await client.query('COMMIT');
        res.json(newRace);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err.message);
        res.status(400).json({ error: err.message });
    } finally {
        client.release();
    }
});

// PUT update status (e.g. complete race)
router.put('/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body; // 'в пути', 'выполнен', 'отменён'
    
    const client = await pool.pool.connect();
    try {
        await client.query('BEGIN');
        
        await client.query(
            'UPDATE actual_routes SET status = $1 WHERE id = $2',
            [status, id]
        );
        
        if (status === 'выполнен' || status === 'отменён') {
            // Free up the driver
            // We need to find the driver first
            const raceRes = await client.query('SELECT driver_id FROM actual_routes WHERE id = $1', [id]);
            if (raceRes.rows.length > 0) {
                const driverId = raceRes.rows[0].driver_id;
                await client.query(
                    'UPDATE drivers SET current_actual_route_id = NULL WHERE driver_id = $1',
                    [driverId]
                );
            }
        }
        
        await client.query('COMMIT');
        res.json({ message: 'Status updated' });
        
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Server Error');
    } finally {
        client.release();
    }
});

// PUT update race (full update)
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { driver_id, vehicle_id, start_time, status } = req.body;
    
    const client = await pool.pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Get old driver to free them if driver changed
        const oldRaceRes = await client.query('SELECT driver_id FROM actual_routes WHERE id = $1', [id]);
        if (oldRaceRes.rows.length === 0) {
            throw new Error('Race not found');
        }
        const oldDriverId = oldRaceRes.rows[0].driver_id;

        // 2. Update actual_routes
        await client.query(`
            UPDATE actual_routes 
            SET driver_id = $1, vehicle_id = $2, start_time = $3, status = $4
            WHERE id = $5
        `, [driver_id, vehicle_id, start_time, status, id]);

        // 3. Handle driver switch
        if (oldDriverId !== driver_id) {
            // Free old driver
            await client.query('UPDATE drivers SET current_actual_route_id = NULL WHERE driver_id = $1', [oldDriverId]);
            // Assign new driver
            await client.query('UPDATE drivers SET current_actual_route_id = $1 WHERE driver_id = $2', [id, driver_id]);
        }

        await client.query('COMMIT');
        res.json({ message: 'Race updated successfully' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    } finally {
        client.release();
    }
});

// DELETE race
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    const client = await pool.pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Find driver to free
        const raceRes = await client.query('SELECT driver_id FROM actual_routes WHERE id = $1', [id]);
        if (raceRes.rows.length > 0) {
            const driverId = raceRes.rows[0].driver_id;
            // Free driver
            await client.query('UPDATE drivers SET current_actual_route_id = NULL WHERE driver_id = $1', [driverId]);
        }

        // 2. Delete race
        await client.query('DELETE FROM actual_routes WHERE id = $1', [id]);

        await client.query('COMMIT');
        res.json({ message: 'Race deleted successfully' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    } finally {
        client.release();
    }
});

module.exports = router;
