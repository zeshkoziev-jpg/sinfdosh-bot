// So'rovnoma tuzish
const { q } = require('../db');
const keyboards = require('../keyboards');
const state = require('../state');

// Faol so'rovnomalarni kuzatish (30 daqiqa taymer uchun)
const activePolls = new Map(); // pollId -> { timer, groupId }

module.exports = (bot) => {
  // "📊 So'rovnoma tuzish" tugmasi
  bot.hears('📊 So\'rovnoma tuzish', async (ctx) => {
    try {
      const gr = await q(`SELECT COUNT(*) as cnt FROM groups WHERE owner_id = $1`, [ctx.from.id]);
      if (Number(gr.rows[0]?.cnt || 0) === 0) {
        await ctx.reply('❗ Avval guruhga botni qo\'shing.', keyboards.mainMenu);
        return;
      }

      state.setState(ctx.from.id, { type: 'poll_name' });
      await ctx.reply('📊 *So\'rovnoma nomini kiriting:*', { parse_mode: 'Markdown' });
    } catch (e) {
      console.error('poll handler xatolik:', e);
    }
  });

  // Matnli holatlar
  bot.on('text', async (ctx, next) => {
    const s = state.getState(ctx.from.id);
    if (!s) return next();

    try {
      // 1. So'rovnoma nomi
      if (s.type === 'poll_name') {
        const name = ctx.message.text.trim();
        state.setState(ctx.from.id, { type: 'poll_question', name });
        await ctx.reply('❓ *Savolni kiriting:*', { parse_mode: 'Markdown' });
        return;
      }

      // 2. Savol
      if (s.type === 'poll_question') {
        const question = ctx.message.text.trim();
        state.setState(ctx.from.id, {
          type: 'poll_options',
          name: s.name,
          question,
          options: []
        });
        await ctx.reply(
          '📝 *Variantlarni kiriting* (har birini alohida xabarda).\n' +
          'Kamida 2 ta, ko\'pi bilan 6 ta.\n\n' +
          'Tugatish uchun "✅ Tugatish" tugmasini bosing.',
          { parse_mode: 'Markdown', ...keyboards.pollFinishKeyboard() }
        );
        return;
      }

      // 3. Variantlar
      if (s.type === 'poll_options') {
        const text = ctx.message.text.trim();
        if (text === '✅ Tugatish') {
          if (s.options.length < 2) {
            await ctx.reply('❗ Kamida 2 ta variant kerak.');
            return;
          }
          if (s.options.length > 6) {
            await ctx.reply('❗ Ko\'pi bilan 6 ta variant.');
            return;
          }

          // Guruhlarni olish
          const groupsRes = await q(
            `SELECT telegram_id, title FROM groups WHERE owner_id = $1`,
            [ctx.from.id]
          );
          const groups = groupsRes.rows;

          state.setState(ctx.from.id, {
            type: 'poll_select_group',
            name: s.name,
            question: s.question,
            options: s.options
          });

          await ctx.reply(
            'Qaysi guruhga yuborilsin?',
            keyboards.selectGroupKeyboard(groups, 'poll_group')
          );
          return;
        }

        // Yangi variant qo'shish
        if (s.options.length >= 6) {
          await ctx.reply('❗ Maksimum 6 ta variant. "✅ Tugatish" ni bosing.');
          return;
        }
        s.options.push(text);
        state.setState(ctx.from.id, s);
        await ctx.reply(`✅ Variant ${s.options.length} qo'shildi. Yana kiriting yoki "✅ Tugatish" ni bosing.`);
        return;
      }

      return next();
    } catch (e) {
      console.error('poll text xatolik:', e);
    }
  });

  // Guruh tanlash
  bot.action(/^poll_group:(-?\d+)$/, async (ctx) => {
    try {
      const groupId = Number(ctx.match[1]);
      const s = state.getState(ctx.from.id);
      if (!s || s.type !== 'poll_select_group') {
        await ctx.answerCbQuery('⏱ Vaqt tugagan');
        return;
      }

      await ctx.answerCbQuery('✅ Yuborilmoqda...');
      await ctx.editMessageText('⏳ So\'rovnoma tayyorlanmoqda...');

      // Option'larni id bilan formatlash
      const options = s.options.map((text, i) => ({ id: i, text }));

      // Bazaga saqlash
      const ins = await q(
        `INSERT INTO polls (group_id, name, question, options)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [groupId, s.name, s.question, JSON.stringify(options)]
      );
      const pollId = ins.rows[0].id;

      // Guruhga yuborish
      const sent = await ctx.telegram.sendMessage(
        groupId,
        `📊 *${s.name}*\n\n❓ ${s.question}\n\n👇 Ovoz bering:`,
        {
          parse_mode: 'Markdown',
          ...keyboards.pollVoteKeyboard(pollId, options)
        }
      );

      // 30 daqiqadan so'ng statistika yuborish
      const timer = setTimeout(() => {
        sendPollStats(ctx.telegram, pollId, groupId, true).catch(err =>
          console.error('poll stats timer xatolik:', err)
        );
      }, 30 * 60 * 1000);

      activePolls.set(pollId, { timer, groupId });

      state.clearState(ctx.from.id);
      await ctx.reply('✅ So\'rovnoma guruhga yuborildi!', keyboards.mainMenu);
    } catch (e) {
      console.error('poll_group action xatolik:', e);
      await ctx.reply('❌ Xatolik.');
    }
  });

  // Ovoz berish
  bot.action(/^poll_vote:(\d+):(\d+)$/, async (ctx) => {
    try {
      const pollId = Number(ctx.match[1]);
      const optionId = Number(ctx.match[2]);
      const userId = ctx.from.id;

      // Allaqachon ovoz berganmi?
      const existing = await q(
        `SELECT id FROM poll_votes WHERE poll_id = $1 AND telegram_id = $2`,
        [pollId, userId]
      );

      if (existing.rows.length > 0) {
        await ctx.answerCbQuery('⚠️ Siz allaqachon ovoz bergansiz! Ovozni o\'zgartirib bo\'lmaydi.', { show_alert: true });
        return;
      }

      // Ovoz saqlash
      await q(
        `INSERT INTO poll_votes (poll_id, telegram_id, option_id) VALUES ($1, $2, $3)`,
        [pollId, userId, optionId]
      );

      await ctx.answerCbQuery('✅ Ovozingiz qabul qilindi!');
    } catch (e) {
      console.error('poll_vote xatolik:', e);
      await ctx.answerCbQuery('❌ Xatolik');
    }
  });

  // Statistika yangilash tugmasi
  bot.action(/^poll_stats:(\d+)$/, async (ctx) => {
    try {
      const pollId = Number(ctx.match[1]);
      const p = await q(`SELECT group_id FROM polls WHERE id = $1`, [pollId]);
      if (p.rows.length === 0) {
        await ctx.answerCbQuery('❌ So\'rovnoma topilmadi');
        return;
      }
      await ctx.answerCbQuery('🔄 Yangilanmoqda...');
      await sendPollStats(ctx.telegram, pollId, p.rows[0].group_id, false);
    } catch (e) {
      console.error('poll_stats xatolik:', e);
    }
  });
};

// Statistika yuborish
async function sendPollStats(telegram, pollId, groupId, isInitial) {
  try {
    const pollRes = await q(`SELECT * FROM polls WHERE id = $1`, [pollId]);
    if (pollRes.rows.length === 0) return;
    const poll = pollRes.rows[0];
    const options = poll.options;

    // Ovozlar
    const votesRes = await q(
      `SELECT pv.telegram_id, pv.option_id, u.username, u.first_name
       FROM poll_votes pv
       LEFT JOIN users u ON u.telegram_id = pv.telegram_id
       WHERE pv.poll_id = $1
       ORDER BY pv.voted_at ASC`,
      [pollId]
    );

    // Guruh a'zolari sonini olish (Telegram API orqali)
    let memberCount = 0;
    try {
      memberCount = await telegram.getChatMembersCount(groupId);
    } catch (e) { /* ignore */ }

    // Statistika tuzish
    let text = `📊 *${poll.name} — Statistika*\n\n`;
    text += `❓ ${poll.question}\n\n`;

    for (const opt of options) {
      const voters = votesRes.rows.filter(v => v.option_id === opt.id);
      text += `▫️ *${opt.text}* — ${voters.length} ovoz\n`;
      if (voters.length > 0) {
        text += voters.map(v => {
          const name = v.username ? `@${v.username}` : (v.first_name || `User${v.telegram_id}`);
          return `   • ${name}`;
        }).join('\n') + '\n';
      }
      text += '\n';
    }

    text += `👥 Jami ovoz bergan: ${votesRes.rows.length}`;
    if (memberCount > 0) {
      text += ` / ${memberCount} a'zo`;
    }

    // "Yangi statistika" tugmasi - hamma ovoz bergan bo'lsa yo'qoladi
    const allVoted = memberCount > 0 && votesRes.rows.length >= memberCount;
    const kb = allVoted
      ? undefined
      : keyboards.pollStatsRefreshKeyboard(pollId);

    await telegram.sendMessage(groupId, text, {
      parse_mode: 'Markdown',
      ...(kb || {})
    });
  } catch (e) {
    console.error('sendPollStats xatolik:', e);
  }
}