const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all planned routes
router.get('/', async (req, res) => {
  try {
    const routesResult = await pool.query(`
      SELECT 
        pr.*, 
        v.brand || ' ' || v.model as vehicle_name, 
        v.license_plate,
        d.full_name as driver_name
      FROM planned_routes pr
      LEFT JOIN vehicles v ON pr.vehicle_id = v.vehicle_id
      LEFT JOIN (
        SELECT DISTINCT ON (planned_route_id) planned_route_id, driver_id
        FROM actual_routes
        ORDER BY planned_route_id, created_at DESC
      ) ar ON pr.id = ar.planned_route_id
      LEFT JOIN drivers d ON ar.driver_id = d.driver_id
      ORDER BY pr.id DESC
    `);
    
    const routes = routesResult.rows;

    // Fetch points and orders for each route
    for (let route of routes) {
      // Points
      const pointsResult = await pool.query(`
        SELECT * FROM planned_route_points 
        WHERE planned_route_id = $1 
        ORDER BY sequence_order ASC
      `, [route.id]);
      route.points = pointsResult.rows;

      // Orders (IDs only for frontend compatibility or full objects)
      const ordersResult = await pool.query(`
        SELECT order_id FROM orders 
        WHERE planned_route_id = $1
      `, [route.id]);
      route.orders = ordersResult.rows.map(o => o.order_id); // Array of IDs
      
      // Format vehicle string for frontend
      if (route.vehicle_name) {
        route.vehicle = `${route.vehicle_name} (${route.license_plate})`;
      } else {
        route.vehicle = 'Не назначен';
      }
      
      // Default time if null
      if (!route.estimated_time) route.estimated_time = '0 ч 0 мин';
      
      // Default distance if null
      if (!route.distance_km) route.distance_km = 0;
      
      // Frontend expects 'distance' but DB has 'distance_km'
      // Although Dashboard.js fetches and maps it: data.map(r => ({...r, distance: r.distance_km, ...}))
      // But initial load might need it.
      route.distance = route.distance_km;
      route.time = route.estimated_time;
    }

    res.json(routes);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// POST optimize routes
router.post('/optimize', async (req, res) => {
  const client = await pool.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Get unassigned orders
    const ordersResult = await client.query(`
      SELECT * FROM orders 
      WHERE planned_route_id IS NULL 
      AND status NOT IN ('доставлен', 'отменен', 'выполнен')
    `);
    const orders = ordersResult.rows;

    if (orders.length === 0) {
      await client.query('ROLLBACK');
      return res.json({ message: 'Нет заказов для оптимизации', newRoutes: [] });
    }

    // 2. Group by destination
    const groups = {};
    orders.forEach(o => {
      const dest = o.route_to;
      if (!groups[dest]) groups[dest] = [];
      groups[dest].push(o);
    });

    const newRoutes = [];

    // 3. Create routes for each group
    for (const dest in groups) {
      const groupOrders = groups[dest];
      const totalWeight = groupOrders.reduce((sum, o) => sum + Number(o.weight_tons), 0);
      const origin = groupOrders[0].route_from; // Assume mostly same origin or pick first
      
      // Find a suitable vehicle (simplistic: first available that fits weight)
      const vehicleResult = await client.query(`
        SELECT vehicle_id FROM vehicles 
        WHERE status = 'свободен' 
        AND capacity_tons >= $1
        LIMIT 1
      `, [totalWeight]);
      
      const vehicleId = vehicleResult.rows.length > 0 ? vehicleResult.rows[0].vehicle_id : null;

      // Create Route
      const routeResult = await client.query(`
        INSERT INTO planned_routes (
          name, vehicle_id, status, distance_km, estimated_time, efficiency,
          route_from, route_to, planned_departure, weight_tons
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `, [
        `Маршрут в г. ${dest}`, 
        vehicleId, 
        'создан', 
        groupOrders[0].distance_km || 0, // Approx
        '0 ч 0 мин', // Placeholder
        85, // Estimated efficiency
        origin, 
        dest, 
        groupOrders[0].departure_date,
        totalWeight
      ]);
      
      const newRoute = routeResult.rows[0];
      newRoutes.push(newRoute);

      // Link orders to route
      for (const order of groupOrders) {
        await client.query(`
          UPDATE orders SET planned_route_id = $1 WHERE order_id = $2
        `, [newRoute.id, order.order_id]);
      }
      
      // Add points (Origin -> Destination)
      await client.query(`
        INSERT INTO planned_route_points (planned_route_id, name, sequence_order, completed)
        VALUES ($1, $2, 0, false), ($1, $3, 1, false)
      `, [newRoute.id, origin, dest]);
    }

    await client.query('COMMIT');
    res.json({ message: `Создано маршрутов: ${newRoutes.length}`, newRoutes });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: err.message, stack: err.stack });
  } finally {
    client.release();
  }
});

// POST create new route
router.post('/', async (req, res) => {
  const { 
    name, vehicle_id, status, distance_km, estimated_time, efficiency, points, orders,
    route_from, route_to, planned_departure, planned_arrival, cargo_description, weight_tons
  } = req.body;
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Insert route
    const routeResult = await client.query(`
      INSERT INTO planned_routes (
        name, vehicle_id, status, distance_km, estimated_time, efficiency,
        route_from, route_to, planned_departure, planned_arrival, cargo_description, weight_tons
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      name, vehicle_id || null, status || 'Создан', distance_km || 0, estimated_time || '0 ч 0 мин', efficiency || 0,
      route_from || null, route_to || null, planned_departure || null, planned_arrival || null, cargo_description || null, weight_tons || 0
    ]);
    
    const newRoute = routeResult.rows[0];
    
    // Insert points
    if (points && points.length > 0) {
      for (let i = 0; i < points.length; i++) {
        await client.query(`
          INSERT INTO planned_route_points (planned_route_id, name, completed, sequence_order)
          VALUES ($1, $2, $3, $4)
        `, [newRoute.id, points[i].name, points[i].completed || false, i]);
      }
    }
    
    // Update orders
    if (orders && orders.length > 0) {
      for (let orderId of orders) {
        await client.query(`
          UPDATE orders SET planned_route_id = $1 WHERE order_id = $2
        `, [newRoute.id, orderId]);
      }
    }
    
    await client.query('COMMIT');
    
    // Return the full object (simplified)
    newRoute.points = points || [];
    newRoute.orders = orders || [];
    res.json(newRoute);
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
});

// PUT update route
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { 
    name, vehicle_id, status, distance_km, estimated_time, efficiency, points, orders,
    route_from, route_to, planned_departure, planned_arrival, cargo_description, weight_tons
  } = req.body;
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Update route details
    await client.query(`
      UPDATE planned_routes 
      SET name = $1, vehicle_id = $2, status = $3, distance_km = $4, estimated_time = $5, efficiency = $6,
          route_from = $7, route_to = $8, planned_departure = $9, planned_arrival = $10, cargo_description = $11, weight_tons = $12
      WHERE id = $13
    `, [
      name, vehicle_id || null, status, distance_km, estimated_time, efficiency,
      route_from, route_to, planned_departure, planned_arrival, cargo_description, weight_tons,
      id
    ]);
    
    // Update points: Delete old and insert new (simplest strategy)
    await client.query('DELETE FROM planned_route_points WHERE planned_route_id = $1', [id]);
    
    if (points && points.length > 0) {
      for (let i = 0; i < points.length; i++) {
        await client.query(`
          INSERT INTO planned_route_points (planned_route_id, name, completed, sequence_order)
          VALUES ($1, $2, $3, $4)
        `, [id, points[i].name, points[i].completed || false, i]);
      }
    }
    
    // Update orders: 
    // 1. Unassign orders that were previously assigned to this route but not in the new list
    await client.query(`
        UPDATE orders SET planned_route_id = NULL WHERE planned_route_id = $1
    `, [id]);

    // 2. Assign new orders
    if (orders && orders.length > 0) {
      for (let orderId of orders) {
        await client.query(`
          UPDATE orders SET planned_route_id = $1 WHERE order_id = $2
        `, [id, orderId]);
      }
    }
    
    await client.query('COMMIT');
    res.json({ message: 'Route updated successfully' });
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
});

// DELETE route
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Foreign keys with ON DELETE CASCADE/SET NULL handle points and orders
    await pool.query('DELETE FROM planned_routes WHERE id = $1', [id]);
    res.json({ message: 'Route deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
