// /start va asosiy menyu
const { Markup } = require('telegraf');
const { q } = require('../db');
const keyboards = require('../keyboards');

module.exports = (bot) => {
  bot.start(async (ctx) => {
    try {
      const userId = ctx.from.id;
      const username = ctx.from.username || null;
      const firstName = ctx.from.first_name || 'Foydalanuvchi';

      // Foydalanuvchini saqlash
      await q(
        `INSERT INTO users (telegram_id, username, first_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (telegram_id)
         DO UPDATE SET username = $2, first_name = $3`,
        [userId, username, firstName]
      );

      // Foydalanuvchi guruh qo'shganmi tekshir
      const gr = await q(
        `SELECT COUNT(*) as cnt FROM groups WHERE owner_id = $1`,
        [userId]
      );
      const groupCount = Number(gr.rows[0]?.cnt || 0);

      if (groupCount === 0) {
        // Hali guruh qo'shmagan - guruhga qo'shishni taklif qilish
        await ctx.reply(
          `Assalomu alaykum, ${firstName}! 👋\n\n` +
          `Men *SinfdoshBot* — o'quvchilar va talabalar guruhlari uchun dars jadvali, ` +
          `so'rovnoma va viktorina botiman.\n\n` +
          `Boshlash uchun meni guruhingizga qo'shing 👇`,
          {
            parse_mode: 'Markdown',
            ...keyboards.addToGroupKeyboard()
          }
        );
      } else {
        // Guruh bor - asosiy menyu
        await ctx.reply(
          `Assalomu alaykum, ${firstName}! 👋\n\n` +
          `Siz ${groupCount} ta guruh qo'shgansiz.\n` +
          `Quyidagi menyudan kerakli bo'limni tanlang:`,
          keyboards.mainMenu
        );
      }
    } catch (e) {
      console.error('/start xatolik:', e);
      await ctx.reply('❌ Xatolik yuz berdi. Qayta urinib ko\'ring.').catch(() => {});
    }
  });
};