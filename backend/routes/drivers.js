const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all drivers with route and vehicle details
router.get('/', async (req, res) => {
  try {
    const query = `
       SELECT 
         d.*,
         o.route_from,
         o.route_to,
         v.brand,
         v.model,
         v.license_plate
       FROM drivers d
       LEFT JOIN routes r ON d.current_route_id = r.route_id
       LEFT JOIN orders o ON r.order_id = o.order_id
       LEFT JOIN vehicles v ON r.vehicle_id = v.vehicle_id
       ORDER BY d.full_name
     `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get driver by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM drivers WHERE driver_id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new driver
router.post('/', async (req, res) => {
  try {
    const { full_name, phone, experience_years } = req.body;
    
    if (!full_name) {
      return res.status(400).json({ error: 'Full name is required' });
    }

    const query = `
      INSERT INTO drivers (full_name, phone, experience_years)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await db.query(query, [full_name, phone, experience_years || 0]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update driver
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, phone, experience_years } = req.body;
    
    const result = await db.query(
      'UPDATE drivers SET full_name = $1, phone = $2, experience_years = $3 WHERE driver_id = $4 RETURNING *',
      [full_name, phone, experience_years, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete driver
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM drivers WHERE driver_id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json({ message: 'Driver deleted successfully' });
  } catch (err) {
    console.error(err);
    // Check for foreign key constraint (e.g. driver assigned to route)
    if (err.code === '23503') {
        return res.status(400).json({ error: 'Cannot delete driver assigned to a route' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
