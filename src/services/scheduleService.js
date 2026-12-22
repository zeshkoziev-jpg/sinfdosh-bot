// Jadval saqlash va o'qish
const { q } = require('../db');

async function saveSchedule(groupId, schedule) {
  await q(
    `UPDATE groups SET schedule_json = $1 WHERE telegram_id = $2`,
    [JSON.stringify(schedule), groupId]
  );
}

async function getSchedule(groupId) {
  const res = await q(`SELECT schedule_json FROM groups WHERE telegram_id = $1`, [groupId]);
  if (res.rows.length === 0) return null;
  return res.rows[0].schedule_json;
}

async function getAllGroupsWithSchedule() {
  const res = await q(`SELECT telegram_id, title, schedule_json FROM groups WHERE schedule_json IS NOT NULL`);
  return res.rows;
}

module.exports = { saveSchedule, getSchedule, getAllGroupsWithSchedule };