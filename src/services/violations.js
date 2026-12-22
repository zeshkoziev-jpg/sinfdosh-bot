// 18+ qoidabuzarliklar
const { q } = require('../db');

async function addViolation(telegramId, groupId, type, reason) {
  await q(
    `INSERT INTO violations (telegram_id, group_id, type, reason) VALUES ($1, $2, $3, $4)`,
    [telegramId, groupId, type, reason]
  );
}

async function countTodayViolations(telegramId, groupId) {
  const res = await q(
    `SELECT COUNT(*) as cnt FROM violations
     WHERE telegram_id = $1 AND group_id = $2
       AND created_at >= date_trunc('day', NOW())`,
    [telegramId, groupId]
  );
  return Number(res.rows[0]?.cnt || 0);
}

async function countRecentViolations(telegramId, groupId, minutes = 30) {
  const res = await q(
    `SELECT COUNT(*) as cnt FROM violations
     WHERE telegram_id = $1 AND group_id = $2
       AND created_at >= NOW() - ($3 || ' minutes')::interval`,
    [telegramId, groupId, minutes]
  );
  return Number(res.rows[0]?.cnt || 0);
}

module.exports = { addViolation, countTodayViolations, countRecentViolations };