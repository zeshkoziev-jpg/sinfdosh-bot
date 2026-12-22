// Guruhlarni tekshirish
const { q } = require('../db');
const keyboards = require('../keyboards');

module.exports = (bot) => {
  bot.hears('👥 Guruhlarni tekshirish', async (ctx) => {
    try {
      const res = await q(
        `SELECT telegram_id, title FROM groups WHERE owner_id = $1`,
        [ctx.from.id]
      );

      if (res.rows.length === 0) {
        await ctx.reply('❗ Siz hali hech qaysi guruhga botni qo\'shmagansiz.', keyboards.mainMenu);
        return;
      }

      await ctx.reply(
        `👥 Sizning guruhlaringiz (${res.rows.length} ta):`,
        keyboards.checkGroupsKeyboard(res.rows)
      );
    } catch (e) {
      console.error('groupCheck xatolik:', e);
    }
  });

  // Guruhdan chiqarib tashlash
  bot.action(/^remove_group:(-?\d+)$/, async (ctx) => {
    try {
      const groupId = Number(ctx.match[1]);
      await ctx.answerCbQuery('⏳ Chiqarib tashlanmoqda...');

      await ctx.telegram.leaveChat(groupId).catch(() => {});
      await q(`DELETE FROM groups WHERE telegram_id = $1`, [groupId]);

      await ctx.editMessageText('✅ Guruhdan chiqarib tashlandi va bazadan o\'chirildi.');
    } catch (e) {
      console.error('remove_group xatolik:', e);
      await ctx.answerCbQuery('❌ Xatolik');
    }
  });

  // 18+ foydalanuvchini guruhdan chiqarish
  bot.action(/^kick_user:(-?\d+):(\d+)$/, async (ctx) => {
    try {
      const groupId = Number(ctx.match[1]);
      const userId = Number(ctx.match[2]);
      await ctx.telegram.banChatMember(groupId, userId).catch(() => {});
      await ctx.telegram.unbanChatMember(groupId, userId).catch(() => {});
      await ctx.answerCbQuery('✅ Foydalanuvchi chiqarildi');
      await ctx.editMessageText('🚫 Foydalanuvchi guruhdan chiqarib yuborildi.');
    } catch (e) {
      console.error('kick_user xatolik:', e);
      await ctx.answerCbQuery('❌ Chiqarish imkoni bo\'lmadi (admin huquqi yo\'q)');
    }
  });
};
//zo'r
