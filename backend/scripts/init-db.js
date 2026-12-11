const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function initializeDatabase() {
  for (const file of ['schema.sql', 'seed.sql']) {
    const sql = fs.readFileSync(path.join(__dirname, '../db', file), 'utf8');
    await pool.query(sql);
  }
}

initializeDatabase()
  .catch((error) => {
    console.error('Database initialization failed:', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
