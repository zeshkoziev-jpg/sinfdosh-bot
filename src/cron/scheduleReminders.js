// Dars jadvali eslatmalari (07:00 va 17:00)
const cron = require('node-cron');
const { getAllGroupsWithSchedule } = require('../services/scheduleService');
const { ORDERED_DAYS, todayIndex, tomorrowIndex } = require('../utils/time');

module.exports = (bot) => {
  // Ertalab 07:00 - BUGUNGI jadval
  cron.schedule('0 7 * * *', async () => {
    console.log('⏰ 07:00 — Bugungi jadval eslatmasi');
    await sendTodaySchedule(bot);
  }, { timezone: 'Asia/Tashkent' });

  // Kechqurun 17:00 - ERTANGI jadval
  cron.schedule('0 17 * * *', async () => {
    console.log('⏰ 17:00 — Ertangi jadval eslatmasi');
    await sendTomorrowSchedule(bot);
  }, { timezone: 'Asia/Tashkent' });
};

async function sendTodaySchedule(bot) {
  try {
    const groups = await getAllGroupsWithSchedule();
    const dayIdx = todayIndex();
    const dayName = ORDERED_DAYS[dayIdx];

    for (const g of groups) {
      const schedule = g.schedule_json;
      if (!schedule || !schedule[dayName]) continue;

      const lessons = schedule[dayName];
      if (lessons.length === 0) continue;

      const text =
        `🌅 *Xayrli tong!*\n\n` +
        `📅 *Bugun: ${dayName}*\n\n` +
        `📚 *Dars jadvali:*\n` +
        lessons.map((l, i) => `${i + 1}. ${l}`).join('\n');

      await bot.telegram.sendMessage(g.telegram_id, text, { parse_mode: 'Markdown' })
        .catch(err => console.error(`Bugungi jadval yuborilmadi (${g.telegram_id}):`, err.message));
    }
  } catch (e) {
    console.error('sendTodaySchedule xatolik:', e);
  }
}

async function sendTomorrowSchedule(bot) {
  try {
    const groups = await getAllGroupsWithSchedule();
    const dayIdx = tomorrowIndex();
    const dayName = ORDERED_DAYS[dayIdx];

    for (const g of groups) {
      const schedule = g.schedule_json;
      if (!schedule || !schedule[dayName]) continue;

      const lessons = schedule[dayName];
      if (lessons.length === 0) continue;

      const text =
        `🌆 *Ertangi kun jadvali*\n\n` +
        `📅 *${dayName}*\n\n` +
        `📚 *Dars jadvali:*\n` +
        lessons.map((l, i) => `${i + 1}. ${l}`).join('\n') +
        `\n\n💪 Yaxshi tayyorgarlik ko'ring!`;

      await bot.telegram.sendMessage(g.telegram_id, text, { parse_mode: 'Markdown' })
        .catch(err => console.error(`Ertangi jadval yuborilmadi (${g.telegram_id}):`, err.message));
    }
  } catch (e) {
    console.error('sendTomorrowSchedule xatolik:', e);
  }
}