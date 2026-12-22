// Haftalik reyting (Dushanba 09:00)
const cron = require('node-cron');
const { q } = require('../db');
const { getGroupRating } = require('../services/rating');

module.exports = (bot) => {
  cron.schedule('0 9 * * 1', async () => {
    console.log('⏰ Dushanba 09:00 — Haftalik reyting');
    try {
      const groupsRes = await q(`SELECT telegram_id, title FROM groups`);
      for (const g of groupsRes.rows) {
        const rating = await getGroupRating(g.telegram_id);
        if (rating.length === 0) continue;

        let text = `📊 *Haftalik reyting*\n🏫 ${g.title || 'Guruh'}\n\n`;
        for (let i = 0; i < Math.min(rating.length, 20); i++) {
          const r = rating[i];
          const u = await q(`SELECT username, first_name FROM users WHERE telegram_id = $1`, [r.telegram_id]);
          const name = u.rows[0]?.username
            ? `@${u.rows[0].username}`
            : (u.rows[0]?.first_name || `User${r.telegram_id}`);
          text += `${i + 1}. ${name} — ${r.total} ball\n`;
        }

        await bot.telegram.sendMessage(g.telegram_id, text, { parse_mode: 'Markdown' })
          .catch(err => console.error(`Reyting yuborilmadi (${g.telegram_id}):`, err.message));
      }
    } catch (e) {
      console.error('ratingCron xatolik:', e);
    }
  }, { timezone: 'Asia/Tashkent' });
};