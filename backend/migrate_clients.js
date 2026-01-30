const db = require('./db');

async function migrate() {
  try {
    console.log('Migrating clients table...');
    await db.query(`
      ALTER TABLE clients 
      ADD COLUMN IF NOT EXISTS phone VARCHAR(50), 
      ADD COLUMN IF NOT EXISTS email VARCHAR(100);
    `);
    console.log('Migration successful');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
