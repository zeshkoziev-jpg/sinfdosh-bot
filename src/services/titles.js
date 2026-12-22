// Unvonlarni boshqarish
const { q } = require('../db');

// Unvon berish (expires_at = null bo'lsa muddatsiz)
async function grantTitle(telegramId, groupId, title, expiresInDays = null) {
  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
    : null;

  await q(
    `INSERT INTO titles (telegram_id, group_id, title, expires_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (telegram_id, group_id, title)
     DO UPDATE SET expires_at = $4, created_at = NOW()`,
    [telegramId, groupId, title, expiresAt]
  );
}

async function getUserTitles(telegramId, groupId) {
  const res = await q(
    `SELECT title, expires_at FROM titles
     WHERE telegram_id = $1 AND group_id = $2
       AND (expires_at IS NULL OR expires_at > NOW())`,
    [telegramId, groupId]
  );
  return res.rows;
}

async function hasTitle(telegramId, groupId, title) {
  const res = await q(
    `SELECT 1 FROM titles
     WHERE telegram_id = $1 AND group_id = $2 AND title = $3
       AND (expires_at IS NULL OR expires_at > NOW())`,
    [telegramId, groupId, title]
  );
  return res.rows.length > 0;
}

async function cleanupExpiredTitles() {
  const res = await q(`DELETE FROM titles WHERE expires_at IS NOT NULL AND expires_at < NOW() RETURNING id`);
  return res.rowCount;
}

// Ketma-ket g'alabalar
async function incrementWinStreak(telegramId, groupId) {
  const res = await q(
    `INSERT INTO user_streaks (telegram_id, group_id, consecutive_wins)
     VALUES ($1, $2, 1)
     ON CONFLICT (telegram_id, group_id)
     DO UPDATE SET consecutive_wins = user_streaks.consecutive_wins + 1, updated_at = NOW()
     RETURNING consecutive_wins`,
    [telegramId, groupId]
  );
  return res.rows[0].consecutive_wins;
}

async function resetWinStreak(telegramId, groupId) {
  await q(
    `UPDATE user_streaks SET consecutive_wins = 0, updated_at = NOW()
     WHERE telegram_id = $1 AND group_id = $2`,
    [telegramId, groupId]
  );
}

module.exports = {
  grantTitle,
  getUserTitles,
  hasTitle,
  cleanupExpiredTitles,
  incrementWinStreak,
  resetWinStreak
};