const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all clients
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM clients ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create a new client
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, contact_info } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const result = await db.query(
      'INSERT INTO clients (name, phone, email, contact_info) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, phone, email, contact_info]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update a client
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email, contact_info } = req.body;

    const result = await db.query(
      'UPDATE clients SET name = $1, phone = $2, email = $3, contact_info = $4 WHERE client_id = $5 RETURNING *',
      [name, phone, email, contact_info, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a client
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM clients WHERE client_id = $1', [id]);
    res.json({ message: 'Client deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
