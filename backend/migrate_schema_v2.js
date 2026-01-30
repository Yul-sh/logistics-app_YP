const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'logistics_db',
  password: process.env.DB_PASSWORD || 'postgres',
  port: process.env.DB_PORT || 5432,
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Starting migration V2...');

    // 1. Update planned_routes table
    // Adding fields to match the new requirement while keeping existing ones
    await client.query(`
      ALTER TABLE planned_routes
      ADD COLUMN IF NOT EXISTS route_from VARCHAR(100),
      ADD COLUMN IF NOT EXISTS route_to VARCHAR(100),
      ADD COLUMN IF NOT EXISTS planned_departure DATE,
      ADD COLUMN IF NOT EXISTS planned_arrival DATE,
      ADD COLUMN IF NOT EXISTS cargo_description TEXT,
      ADD COLUMN IF NOT EXISTS weight_tons DECIMAL(6,2);
    `);
    console.log('Updated planned_routes table.');

    // 2. Create actual_routes table (Races)
    await client.query(`
      CREATE TABLE IF NOT EXISTS actual_routes (
        id SERIAL PRIMARY KEY,
        planned_route_id INT NOT NULL REFERENCES planned_routes(id) ON DELETE CASCADE,
        driver_id INT NOT NULL REFERENCES drivers(driver_id) ON DELETE RESTRICT,
        vehicle_id INT NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT,
        status VARCHAR(20) NOT NULL DEFAULT 'назначен',
        start_time TIMESTAMP WITHOUT TIME ZONE,
        end_time TIMESTAMP WITHOUT TIME ZONE,
        created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Created actual_routes table.');

    // 3. Update drivers table
    await client.query(`
      ALTER TABLE drivers 
      ADD COLUMN IF NOT EXISTS current_actual_route_id INT 
      REFERENCES actual_routes(id) ON DELETE SET NULL;
    `);
    console.log('Updated drivers table.');

    await client.query('COMMIT');
    console.log('Migration V2 completed successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
