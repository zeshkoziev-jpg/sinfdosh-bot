// Reyting ballarini boshqarish
const { q } = require('../db');

async function addPoints(telegramId, groupId, subject, points) {
  await q(
    `INSERT INTO ratings (telegram_id, group_id, subject, score)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (telegram_id, group_id, subject)
     DO UPDATE SET score = ratings.score + $4, updated_at = NOW()`,
    [telegramId, groupId, subject, points]
  );
}

async function getGroupRating(groupId) {
  const res = await q(
    `SELECT telegram_id, SUM(score) as total
     FROM ratings
     WHERE group_id = $1
     GROUP BY telegram_id
     ORDER BY total DESC
     LIMIT 100`,
    [groupId]
  );
  return res.rows;
}

async function getUserRating(telegramId, groupId) {
  const res = await q(
    `SELECT COALESCE(SUM(score), 0) as total FROM ratings WHERE telegram_id = $1 AND group_id = $2`,
    [telegramId, groupId]
  );
  return Number(res.rows[0]?.total || 0);
}

async function subtractPoints(telegramId, groupId, subject, points) {
  await q(
    `INSERT INTO ratings (telegram_id, group_id, subject, score)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (telegram_id, group_id, subject)
     DO UPDATE SET score = GREATEST(0, ratings.score + $4), updated_at = NOW()`,
    [telegramId, groupId, subject, -Math.abs(points)]
  );
}

module.exports = { addPoints, getGroupRating, getUserRating, subtractPoints };