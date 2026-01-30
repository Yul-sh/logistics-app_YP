const fs = require('fs');
const path = require('path');
const db = require('./db');

async function run() {
  try {
    // 1. Run Schema (Create tables)
    console.log('Running schema.sql...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await db.query(schemaSql);
    console.log('Schema created successfully.');

    // 2. Run Seed (Insert data)
    console.log('Running seed.sql...');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
    await db.query(seedSql);
    console.log('Seed data inserted successfully.');

    process.exit(0);
  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  }
}

run();
