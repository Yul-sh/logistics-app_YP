const db = require('./db');

async function migrate() {
  try {
    console.log('Migrating orders table...');
    await db.query(`
      ALTER TABLE orders 
      ADD COLUMN IF NOT EXISTS distance_km INT CHECK (distance_km >= 0);
    `);
    console.log('Migration successful');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
