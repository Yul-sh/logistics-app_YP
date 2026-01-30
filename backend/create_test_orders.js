const pool = require('./db');

async function create() {
  try {
    console.log('Fixing sequence...');
    await pool.query("SELECT setval('orders_order_id_seq', (SELECT MAX(order_id) FROM orders))");
    
    console.log('Creating unassigned orders...');
    await pool.query(`
      INSERT INTO orders (client_id, cargo_description, weight_tons, route_from, route_to, distance_km, departure_date, cost, status, planned_route_id)
      VALUES 
      (1, 'Тестовый груз 1', 5.5, 'Москва', 'Тула', 180, '2026-03-01', 15000, 'создан', NULL),
      (2, 'Тестовый груз 2', 3.2, 'Москва', 'Тула', 180, '2026-03-02', 12000, 'создан', NULL),
      (3, 'Тестовый груз 3', 10.0, 'Казань', 'Уфа', 500, '2026-03-05', 40000, 'создан', NULL)
    `);
    console.log('Orders created.');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

create();