// PostgreSQL ulanish puli
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 10
});

pool.on('error', (err) => {
  console.error('❌ DB pool xatolik:', err.message);
});

// Oddiy query yordamchisi
async function q(text, params) {
  try {
    return await pool.query(text, params);
  } catch (e) {
    console.error('❌ DB query xatolik:', e.message, '\nSQL:', text);
    throw e;
  }
}

module.exports = { pool, q };