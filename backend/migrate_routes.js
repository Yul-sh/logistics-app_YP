const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'logistics_db',
  password: process.env.DB_PASSWORD || 'admin',
  port: process.env.DB_PORT || 5432,
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create planned_routes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS planned_routes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        vehicle_id INT REFERENCES vehicles(vehicle_id) ON DELETE SET NULL,
        status VARCHAR(50) DEFAULT 'Создан',
        distance_km INT DEFAULT 0,
        estimated_time VARCHAR(50),
        efficiency INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create planned_route_points table
    await client.query(`
      CREATE TABLE IF NOT EXISTS planned_route_points (
        point_id SERIAL PRIMARY KEY,
        planned_route_id INT REFERENCES planned_routes(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        completed BOOLEAN DEFAULT FALSE,
        sequence_order INT NOT NULL
      );
    `);

    // Add planned_route_id to orders
    // Check if column exists first
    const checkCol = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='orders' AND column_name='planned_route_id';
    `);

    if (checkCol.rows.length === 0) {
      await client.query(`
        ALTER TABLE orders 
        ADD COLUMN planned_route_id INT REFERENCES planned_routes(id) ON DELETE SET NULL;
      `);
    }

    await client.query('COMMIT');
    console.log('Migration for planned_routes completed successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
