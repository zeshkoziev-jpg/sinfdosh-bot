// Bazani ishga tushirish
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'database.sql'), 'utf-8');
    await pool.query(sql);
    console.log('✅ Baza muvaffaqiyatli ishga tushirildi!');
  } catch (err) {
  console.error('❌ Baza xatolik:', err);
  console.error(err.stack);
  process.exit(1);
  } finally {
    await pool.end();
  }
})();