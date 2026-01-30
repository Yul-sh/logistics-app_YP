const fs = require('fs');
const path = require('path');
const db = require('./db');

async function run() {
  try {
    console.log('Running seed_v2.sql...');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed_v2.sql'), 'utf8');
    await db.query(seedSql);
    console.log('Seed V2 data inserted successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding database:', err);
    process.exit(1);
  }
}

run();
