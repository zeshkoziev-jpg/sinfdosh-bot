// Guruh qo'shish va my_chat_member
const { Markup } = require('telegraf');
const { q } = require('../db');
const keyboards = require('../keyboards');

module.exports = (bot) => {
  // "➕ Guruh qo'shish" tugmasi
  bot.hears('➕ Guruh qo\'shish', async (ctx) => {
    try {
      await ctx.reply(
        `📌 *Guruhga qo'shish bo'yicha qo'llanma:*\n\n` +
        `1️⃣ Quyidagi "Guruhga qo'shish" tugmasini bosing\n` +
        `2️⃣ Guruhni tanlang yoki guruh nomini kiriting\n` +
        `3️⃣ Botni guruhga qo'shing va *Administrator* qilib tayinlang\n\n` +
        `Bot guruhga qo'shilgach sizga avtomatik xabar keladi ✅`,
        {
          parse_mode: 'Markdown',
          ...keyboards.addToGroupKeyboard()
        }
      );
    } catch (e) {
      console.error('Guruh qo\'shish handler xatolik:', e);
    }
  });

  // Bot guruhga qo'shilganda (my_chat_member)
  bot.on('my_chat_member', async (ctx) => {
    try {
      const chat = ctx.chat;
      const newMember = ctx.myChatMember.new_chat_member;
      const status = newMember.status;

      // Bot guruhga qo'shildi
      if (chat.type === 'group' || chat.type === 'supergroup') {
        if (status === 'member' || status === 'administrator') {
          const fromUser = ctx.myChatMember.from;

          // Bazaga saqlash
          await q(
            `INSERT INTO groups (telegram_id, title, owner_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (telegram_id)
             DO UPDATE SET title = $2, owner_id = COALESCE(groups.owner_id, $3)`,
            [chat.id, chat.title, fromUser.id]
          );

          // Guruhga xabar
          await ctx.telegram.sendMessage(
            chat.id,
            `✅ *SinfdoshBot* guruhga muvaffaqiyatli qo'shildi!\n\n` +
            `Meni qo'shgan: ${fromUser.first_name}${fromUser.username ? ' (@' + fromUser.username + ')' : ''}\n\n` +
            `Endi guruh a'zolari shaxsiy chatda /start bosib, dars jadvali, ` +
            `so'rovnoma va viktorinalarni boshqarishlari mumkin.`,
            { parse_mode: 'Markdown' }
          ).catch(() => {});

          // Foydalanuvchiga lichkada xabar
          await ctx.telegram.sendMessage(
            fromUser.id,
            `✅ *${chat.title}* guruhi muvaffaqiyatli qo'shildi!`,
            { parse_mode: 'Markdown' }
          ).catch(() => {});

        } else if (status === 'left' || status === 'kicked') {
          // Bot chiqarib yuborildi
          await q(`DELETE FROM groups WHERE telegram_id = $1`, [chat.id]);
        }
      }
    } catch (e) {
      console.error('my_chat_member xatolik:', e);
    }
  });
};