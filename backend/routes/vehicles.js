const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all vehicles
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM vehicles ORDER BY brand, model');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new vehicle
router.post('/', async (req, res) => {
  try {
    const { brand, model, license_plate, capacity_tons, mileage, last_maintenance_date } = req.body;

    if (!brand || !model || !license_plate || !capacity_tons) {
      return res.status(400).json({ error: 'Brand, model, license plate and capacity are required' });
    }

    // Check for duplicate license plate
    const check = await db.query('SELECT * FROM vehicles WHERE license_plate = $1', [license_plate]);
    if (check.rows.length > 0) {
      return res.status(400).json({ error: 'Vehicle with this license plate already exists' });
    }

    const query = `
      INSERT INTO vehicles (brand, model, license_plate, capacity_tons, status, mileage, last_maintenance_date)
      VALUES ($1, $2, $3, $4, 'свободен', $5, $6)
      RETURNING *
    `;

    const result = await db.query(query, [
      brand, 
      model, 
      license_plate, 
      capacity_tons, 
      mileage || 0, 
      last_maintenance_date || null
    ]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update vehicle
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { brand, model, license_plate, capacity_tons, mileage, last_maintenance_date } = req.body;
    
    const result = await db.query(
      'UPDATE vehicles SET brand = $1, model = $2, license_plate = $3, capacity_tons = $4, mileage = $5, last_maintenance_date = $6 WHERE vehicle_id = $7 RETURNING *',
      [brand, model, license_plate, capacity_tons, mileage, last_maintenance_date, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete vehicle
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM vehicles WHERE vehicle_id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    console.error(err);
    if (err.code === '23503') {
        return res.status(400).json({ error: 'Cannot delete vehicle assigned to a route' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
