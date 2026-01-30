const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all orders
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT o.*, c.name as client_name 
      FROM orders o 
      LEFT JOIN clients c ON o.client_id = c.client_id 
      ORDER BY o.created_at DESC
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get order by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT o.*, c.name as client_name, c.phone, c.email
      FROM orders o 
      LEFT JOIN clients c ON o.client_id = c.client_id 
      WHERE o.order_id = $1
    `;
    const result = await db.query(query, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new order
router.post('/', async (req, res) => {
  try {
    const { client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status } = req.body;
    
    const query = `
      INSERT INTO orders (client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;
    
    const values = [client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status || 'создан'];
    
    const result = await db.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update order
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status } = req.body;
    
    const query = `
      UPDATE orders 
      SET client_id = $1, cargo_description = $2, weight_tons = $3, route_from = $4, route_to = $5, distance_km = $6, departure_date = $7, cost = $8, status = $9
      WHERE order_id = $10
      RETURNING *
    `;
    
    const values = [client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status, id];
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete order
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM orders WHERE order_id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json({ message: 'Order deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
