// Viktorina
const fs = require('fs');
const path = require('path');
const { q } = require('../db');
const keyboards = require('../keyboards');
const state = require('../state');
const quizState = require('../quizState');
const { addPoints, getGroupRating, subtractPoints } = require('../services/rating');
const { grantTitle, incrementWinStreak, resetWinStreak, hasTitle } = require('../services/titles');

const QUESTIONS_DIR = path.join(__dirname, '..', '..', 'questions');

// Savollarni yuklash
function loadQuestions(subject) {
  const file = path.join(QUESTIONS_DIR, `${subject.replace(/ /g, '_')}.json`);
  if (!fs.existsSync(file)) {
    console.error('Savollar fayli topilmadi:', file);
    return [];
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
  return data.questions || [];
}

// Tasodifiy 10 ta savol
function pickQuestions(subject, count = 10) {
  const all = loadQuestions(subject);
  if (all.length === 0) return [];
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

module.exports = (bot) => {
  // "🏆 Viktorina boshlash" tugmasi
  bot.hears('🏆 Viktorina boshlash', async (ctx) => {
    try {
      const gr = await q(`SELECT COUNT(*) as cnt FROM groups WHERE owner_id = $1`, [ctx.from.id]);
      if (Number(gr.rows[0]?.cnt || 0) === 0) {
        await ctx.reply('❗ Avval guruhga botni qo\'shing.', keyboards.mainMenu);
        return;
      }

      await ctx.reply(
        '🏆 *Viktorina boshlash*\n\nFan tanlang:',
        { parse_mode: 'Markdown', ...keyboards.subjectKeyboard() }
      );
    } catch (e) {
      console.error('quiz handler xatolik:', e);
    }
  });

  // Fan tanlash
  bot.action(/^subj:(.+)$/, async (ctx) => {
    try {
      const subject = ctx.match[1];
      const groupsRes = await q(
        `SELECT telegram_id, title FROM groups WHERE owner_id = $1`,
        [ctx.from.id]
      );
      const groups = groupsRes.rows;

      if (groups.length === 0) {
        await ctx.answerCbQuery('❗ Guruh yo\'q');
        return;
      }

      state.setState(ctx.from.id, { type: 'quiz_select_group', subject });

      await ctx.answerCbQuery(`✅ ${subject}`);
      await ctx.editMessageText(
        `📚 Fan: *${subject}*\n\nQaysi guruhga viktorina yuborilsin?`,
        { parse_mode: 'Markdown', ...keyboards.selectGroupKeyboard(groups, 'quiz_group') }
      );
    } catch (e) {
      console.error('subj action xatolik:', e);
    }
  });

  // Guruh tanlash
  bot.action(/^quiz_group:(-?\d+)$/, async (ctx) => {
    try {
      const groupId = Number(ctx.match[1]);
      const s = state.getState(ctx.from.id);
      if (!s || s.type !== 'quiz_select_group') {
        await ctx.answerCbQuery('⏱ Vaqt tugagan');
        return;
      }

      await ctx.answerCbQuery('✅ Tayyorlanmoqda...');
      await ctx.editMessageText('⏳ Viktorina tayyorlanmoqda...');

      // Savollarni yuklash
      const questions = pickQuestions(s.subject, 10);
      if (questions.length < 10) {
        await ctx.editMessageText('❌ Bu fan uchun yetarli savollar yo\'q.');
        state.clearState(ctx.from.id);
        return;
      }

      // Bazaga sessiya yaratish
      const ins = await q(
        `INSERT INTO quiz_sessions (group_id, subject) VALUES ($1, $2) RETURNING id`,
        [groupId, s.subject]
      );
      const quizId = ins.rows[0].id;

      // Runtime state
      quizState.createQuiz(quizId, groupId, s.subject, questions);

      // Guruhga xabar
      const sent = await ctx.telegram.sendMessage(
        groupId,
        `🏆 *Viktorina boshlanmoqda!*\n\n` +
        `📚 Fan: *${s.subject}*\n\n` +
        `Qatnashish uchun kamida *5 kishi* qo'shilishi kerak.\n` +
        `👇 Qo'shilish uchun tugmani bosing!`,
        {
          parse_mode: 'Markdown',
          ...keyboards.quizJoinKeyboard(quizId)
        }
      );

      await q(`UPDATE quiz_sessions SET message_id = $1 WHERE id = $2`, [sent.message_id, quizId]);
      state.clearState(ctx.from.id);
      await ctx.reply('✅ Viktorina guruhga yuborildi!', keyboards.mainMenu);
    } catch (e) {
      console.error('quiz_group action xatolik:', e);
      await ctx.reply('❌ Xatolik.');
    }
  });

  // Qo'shilish
  bot.action(/^quiz_join:(\d+)$/, async (ctx) => {
    try {
      const quizId = Number(ctx.match[1]);
      const qz = quizState.getQuiz(quizId);
      if (!qz || qz.status !== 'waiting') {
        await ctx.answerCbQuery('⚠️ Viktorina boshlangan yoki tugagan', { show_alert: true });
        return;
      }

      const userId = ctx.from.id;
      if (qz.participants.has(userId)) {
        await ctx.answerCbQuery('⚠️ Siz allaqachon qo\'shilgansiz');
        return;
      }

      // Bazaga
      await q(
        `INSERT INTO quiz_participants (quiz_id, telegram_id, username, first_name)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (quiz_id, telegram_id) DO NOTHING`,
        [quizId, userId, ctx.from.username || null, ctx.from.first_name || 'User']
      );

      qz.participants.set(userId, {
        username: ctx.from.username,
        firstName: ctx.from.first_name
      });

      await ctx.answerCbQuery(`✅ Qo'shildingiz! (${qz.participants.size}/5)`);

      // Xabarni yangilash
      const namesList = [...qz.participants.values()].map(p => {
        const name = p.username ? `@${p.username}` : p.firstName;
        return `• ${name}`;
      }).join('\n');

      const newText =
        `🏆 *Viktorina boshlanmoqda!*\n\n` +
        `📚 Fan: *${qz.subject}*\n\n` +
        `Qatnashchilar (${qz.participants.size}/5):\n${namesList}\n\n` +
        (qz.participants.size < 5
          ? `⏳ Yana ${5 - qz.participants.size} kishi kerak!`
          : `🚀 *Boshlaymiz!*`);

      await ctx.editMessageText(newText, {
        parse_mode: 'Markdown',
        ...keyboards.quizJoinKeyboard(quizId)
      }).catch(() => {});

      // 5 kishi bo'lsa - boshlash
      if (qz.participants.size >= 5) {
        startCountdown(ctx.telegram, quizId);
      }
    } catch (e) {
      console.error('quiz_join xatolik:', e);
    }
  });

  // Javob tanlash
  bot.action(/^quiz_ans:(\d+):(\d+)$/, async (ctx) => {
    try {
      const quizId = Number(ctx.match[1]);
      const answerIdx = Number(ctx.match[2]);
      const userId = ctx.from.id;

      const qz = quizState.getQuiz(quizId);
      if (!qz || qz.status !== 'active') {
        await ctx.answerCbQuery('⚠️ Viktorina aktiv emas', { show_alert: true });
        return;
      }

      // Qatnashchimi?
      if (!qz.participants.has(userId)) {
        await ctx.answerCbQuery('⚠️ Siz qatnashmayapsiz', { show_alert: true });
        return;
      }

      // Javob berilganmi?
      if (qz.currentQuestionLocked) {
        await ctx.answerCbQuery('⏱ Kech qoldingiz! Boshqa birov to\'g\'ri javob berdi.');
        return;
      }

      const current = qz.questions[qz.currentIndex];
      if (!current) return;

      if (answerIdx === current.answer) {
        // TO'G'RI - qulflash
        qz.currentQuestionLocked = true;

        const participant = qz.participants.get(userId);
        const name = participant.username ? `@${participant.username}` : participant.firstName;

        await ctx.answerCbQuery('✅ To\'g\'ri!');
        await ctx.telegram.sendMessage(qz.groupId,
          `🎉 *${name}* to'g'ri javob berdi!`,
          { parse_mode: 'Markdown' }
        ).catch(() => {});

        // Ball qo'shish (bazada)
        await q(
          `UPDATE quiz_participants SET score = score + 1, correct_answers = correct_answers + 1
           WHERE quiz_id = $1 AND telegram_id = $2`,
          [quizId, userId]
        );

        // Keyingi savolga o'tish
        qz.currentIndex++;
        qz.currentQuestionLocked = false;

        // 1.5 sekund kutib keyingi savolni yuborish
        await new Promise(r => setTimeout(r, 1500));

        if (qz.currentIndex >= qz.questions.length) {
          await finishQuiz(ctx.telegram, quizId);
        } else {
          await sendCurrentQuestion(ctx.telegram, quizId);
        }
      } else {
        // NOTO'G'RI - faqat o'ziga ko'rinadigan xabar
        await ctx.answerCbQuery('❌ Noto\'g\'ri javob!', { show_alert: false });
      }
    } catch (e) {
      console.error('quiz_ans xatolik:', e);
    }
  });
};

// 10..1 teskari sanoq
async function startCountdown(telegram, quizId) {
  const qz = quizState.getQuiz(quizId);
  if (!qz) return;
  qz.status = 'countdown';

  // Avval guruhga qoidalarni eslatish
  await telegram.sendMessage(qz.groupId,
    `📋 *Viktorina qoidalari:*\n\n` +
    `• 10 ta savol\n` +
    `• Har bir savolda 4 variant\n` +
    `• Kim birinchi to'g'ri javobni bossa - 1 ball\n` +
    `• 1-o'rin: 30 ball\n` +
    `• 2-o'rin: 20 ball\n` +
    `• 3-o'rin: 10 ball\n` +
    `• Qolganlar: 1 ball\n\n` +
    `🏆 *Unvon:* Ketma-ket 5 marta 1-o'rin egasi - "👑 Afsonaviy" (1 oy)\n\n` +
    `🚀 *Tayyormisiz?*`,
    { parse_mode: 'Markdown' }
  ).catch(() => {});

  let count = 10;
  const interval = setInterval(async () => {
    if (count > 0) {
      await telegram.sendMessage(qz.groupId, `⏳ *${count}*`, { parse_mode: 'Markdown' }).catch(() => {});
      count--;
    } else {
      clearInterval(interval);
      qz.countdownTimer = null;
      qz.status = 'active';
      await q(`UPDATE quiz_sessions SET status = 'active', started_at = NOW() WHERE id = $1`, [quizId]);
      await sendCurrentQuestion(telegram, quizId);
    }
  }, 1000);

  qz.countdownTimer = interval;
}

// Joriy savolni yuborish
async function sendCurrentQuestion(telegram, quizId) {
  const qz = quizState.getQuiz(quizId);
  if (!qz) return;

  const current = qz.questions[qz.currentIndex];
  if (!current) return;

  const qNum = qz.currentIndex + 1;
  const text =
    `❓ *Savol ${qNum}/${qz.questions.length}*\n\n` +
    `${current.q}`;

  const sent = await telegram.sendMessage(qz.groupId, text, {
    parse_mode: 'Markdown',
    ...keyboards.quizAnswerKeyboard(quizId, current.options)
  });
  qz.currentMessageId = sent.message_id;

  // 30 sekunddan so'ng avtomatik keyingi savol (agar hech kim to'g'ri javob bermasa)
  qz.questionTimer = setTimeout(async () => {
    const freshQz = quizState.getQuiz(quizId);
    if (!freshQz || freshQz.currentIndex !== qNum - 1 || freshQz.currentQuestionLocked) return;

    await telegram.sendMessage(qz.groupId,
      `⏰ Vaqt tugadi! To'g'ri javob: *${current.options[current.answer]}*`,
      { parse_mode: 'Markdown' }
    ).catch(() => {});

    freshQz.currentIndex++;
    if (freshQz.currentIndex >= freshQz.questions.length) {
      await finishQuiz(telegram, quizId);
    } else {
      await sendCurrentQuestion(telegram, quizId);
    }
  }, 30000);
}

// Viktorinani tugatish
async function finishQuiz(telegram, quizId) {
  const qz = quizState.getQuiz(quizId);
  if (!qz) return;
  qz.status = 'finished';

  try {
    // Qatnashchilarni olish
    const res = await q(
      `SELECT telegram_id, username, first_name, correct_answers
       FROM quiz_participants
       WHERE quiz_id = $1
       ORDER BY correct_answers DESC, joined_at ASC`,
      [quizId]
    );
    const participants = res.rows;

    // Ballarni hisoblash va qo'shish
    const scores = [30, 20, 10];
    let resultText = `🏆 *Viktorina yakunlandi!*\n📚 Fan: *${qz.subject}*\n\n`;
    resultText += `*Natijalar:*\n`;

    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      const name = p.username ? `@${p.username}` : p.first_name;
      const points = i < 3 ? scores[i] : 1;

      resultText += `${i + 1}. ${name} — ${points} ball (${p.correct_answers} to'g'ri)\n`;

      // Bazaga ball qo'shish
      await addPoints(p.telegram_id, qz.groupId, qz.subject, points);

      // Ketma-ket g'alaba
      if (i === 0) {
        const streak = await incrementWinStreak(p.telegram_id, qz.groupId);
        if (streak >= 5) {
          // Afsonaviy unvon
          const has = await hasTitle(p.telegram_id, qz.groupId, '👑 Afsonaviy');
          if (!has) {
            await grantTitle(p.telegram_id, qz.groupId, '👑 Afsonaviy', 30);
            resultText += `\n👑 *${name}* "Afsonaviy" unvoniga sazovor bo'ldi!\n`;
          } else {
            // Muddatni yangilash
            await grantTitle(p.telegram_id, qz.groupId, '👑 Afsonaviy', 30);
          }
        }
      } else {
        await resetWinStreak(p.telegram_id, qz.groupId);
      }
    }

    // Umumiy reyting
    const rating = await getGroupRating(qz.groupId);
    resultText += `\n📊 *Guruhning umumiy reytingi:*\n`;
    for (let i = 0; i < Math.min(rating.length, 20); i++) {
      const r = rating[i];
      const u = await q(`SELECT username, first_name FROM users WHERE telegram_id = $1`, [r.telegram_id]);
      const name = u.rows[0]?.username ? `@${u.rows[0].username}` : (u.rows[0]?.first_name || `User${r.telegram_id}`);
      resultText += `${i + 1}. ${name} — ${r.total} ball\n`;
    }

    await telegram.sendMessage(qz.groupId, resultText, { parse_mode: 'Markdown' });

    await q(`UPDATE quiz_sessions SET status = 'finished' WHERE id = $1`, [quizId]);

    // State tozalash
    quizState.deleteQuiz(quizId);
  } catch (e) {
    console.error('finishQuiz xatolik:', e);
  }
}