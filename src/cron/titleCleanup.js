// Unvonlarni tozalash (har soatda)
const cron = require('node-cron');
const { cleanupExpiredTitles } = require('../services/titles');

module.exports = () => {
  cron.schedule('0 * * * *', async () => {
    try {
      const cnt = await cleanupExpiredTitles();
      if (cnt > 0) console.log(`🧹 ${cnt} ta muddati o'tgan unvon tozalandi`);
    } catch (e) {
      console.error('titleCleanup xatolik:', e);
    }
  }, { timezone: 'Asia/Tashkent' });
};