// Dars jadvali qo'shish
const { q } = require('../db');
const keyboards = require('../keyboards');
const state = require('../state');
const { parseSchedule, SAMPLE_SCHEDULE } = require('../utils/scheduleParser');
const { saveSchedule } = require('../services/scheduleService');

module.exports = (bot) => {
  // "📚 Darslik qo'shish" tugmasi
  bot.hears('📚 Darslik qo\'shish', async (ctx) => {
    try {
      // Guruhlar borligini tekshir
      const gr = await q(`SELECT COUNT(*) as cnt FROM groups WHERE owner_id = $1`, [ctx.from.id]);
      if (Number(gr.rows[0]?.cnt || 0) === 0) {
        await ctx.reply('❗ Avval guruhga botni qo\'shing.', keyboards.mainMenu);
        return;
      }

      state.setState(ctx.from.id, { type: 'schedule_input' });

      await ctx.reply(
        `📚 *Dars jadvalini qo'shish*\n\n` +
        `Iltimos, 7 kunlik jadvalni bitta xabarda yuboring.\n\n` +
        `*Namuna:*\n\`\`\`\n${SAMPLE_SCHEDULE}\n\`\`\``,
        { parse_mode: 'Markdown' }
      );
    } catch (e) {
      console.error('schedule handler xatolik:', e);
    }
  });

  // Jadval matnini qabul qilish
  bot.on('text', async (ctx, next) => {
    const s = state.getState(ctx.from.id);
    if (!s || s.type !== 'schedule_input') return next();

    try {
      const text = ctx.message.text;
      const parsed = parseSchedule(text);

      if (!parsed.ok) {
        await ctx.reply(
          `❌ Xatolik! *${parsed.missing}* kuni qolib ketdi.\n` +
          `Iltimos, jadvalni to'liq qaytadan yuboring.`,
          { parse_mode: 'Markdown' }
        );
        return; // Holatni saqlab qolamiz
      }

      // Guruhlarni olish
      const groupsRes = await q(
        `SELECT telegram_id, title FROM groups WHERE owner_id = $1`,
        [ctx.from.id]
      );
      const groups = groupsRes.rows;

      if (groups.length === 0) {
        await ctx.reply('❗ Sizda guruh yo\'q. Avval guruhga botni qo\'shing.', keyboards.mainMenu);
        state.clearState(ctx.from.id);
        return;
      }

      state.setState(ctx.from.id, {
        type: 'schedule_select_group',
        schedule: parsed.schedule
      });

      await ctx.reply(
        `✅ Dars jadvali qabul qilindi!\n\n` +
        `Qaysi guruhga eslatishimni xohlaysiz?`,
        keyboards.selectGroupKeyboard(groups, 'sch_group')
      );
    } catch (e) {
      console.error('schedule parse xatolik:', e);
      await ctx.reply('❌ Xatolik yuz berdi.');
      state.clearState(ctx.from.id);
    }
  });

  // Guruh tanlash
  bot.action(/^sch_group:(-?\d+)$/, async (ctx) => {
    try {
      const groupId = Number(ctx.match[1]);
      const s = state.getState(ctx.from.id);
      if (!s || s.type !== 'schedule_select_group') {
        await ctx.answerCbQuery('⏱ Vaqt tugagan. Qaytadan boshlang.');
        return;
      }

      await saveSchedule(groupId, s.schedule);
      await ctx.answerCbQuery('✅ Saqlandi!');

      await ctx.editMessageText('✅ Dars jadvali saqlandi!');

      // Guruhga xabar
      await ctx.telegram.sendMessage(
        groupId,
        `📚 Bugundan boshlab men har kuni dars jadvalini shu guruhga tashlab boraman!\n\n` +
        `⏰ Ertangi kunning jadvali bugun *17:00* da,\n` +
        `⏰ O'sha kunning jadvali ertalab *07:00* da yuboriladi.`,
        { parse_mode: 'Markdown' }
      ).catch(() => {});

      state.clearState(ctx.from.id);
      await ctx.reply('Bosh menyu:', keyboards.mainMenu);
    } catch (e) {
      console.error('sch_group action xatolik:', e);
    }
  });
};