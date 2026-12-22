// 18+ kontent himoyasi
const { q } = require('../db');
const { checkMessage } = require('../services/moderation');
const { addViolation, countTodayViolations } = require('../services/violations');
const { subtractPoints } = require('../services/rating');
const { grantTitle } = require('../services/titles');
const keyboards = require('../keyboards');

// Xabar chastotasini kuzatish (avtomatik so'rovnoma uchun)
const groupMessageTimes = new Map(); // groupId -> [timestamps]
const autopollHour = new Map(); // groupId -> {count, hour}

module.exports = (bot) => {
  // Har bir guruh xabari
  bot.on('message', async (ctx, next) => {
    // Faqat guruhlar
    if (ctx.chat.type !== 'group' && ctx.chat.type !== 'supergroup') return next();

    try {
      // 1. 18+ kontent tekshirish
      const mod = await checkMessage(ctx.message);
      if (mod.isAdult) {
        await handleAdultContent(ctx, mod);
        return; // keyingi handlerlarga o'tmaymiz
      }

      // 2. Xabar chastotasini kuzatish (auto poll uchun)
      trackGroupActivity(ctx);
    } catch (e) {
      console.error('moderationHandler xatolik:', e);
    }

    next();
  });
};

async function handleAdultContent(ctx, mod) {
  const groupId = ctx.chat.id;
  const userId = ctx.from.id;
  const userName = ctx.from.username ? `@${ctx.from.username}` : ctx.from.first_name;

  // Xabarni o'chirish
  await ctx.deleteMessage().catch(() => {});

  // Qoidabuzarlik qo'shish
  await addViolation(userId, groupId, '18+', mod.reason || 'media');

  // Ogohlantirish
  await ctx.telegram.sendMessage(groupId,
    `🚫 *${userName}* 18+ kontent yubordi! Xabar o'chirildi.`,
    { parse_mode: 'Markdown' }
  ).catch(() => {});

  // Kunlik urinishlar soni
  const todayCount = await countTodayViolations(userId, groupId);

  // 3 tadan ko'p - 10 ball ayriladi
  if (todayCount > 3) {
    await subtractPoints(userId, groupId, 'Moderatsiya', 10);
    await ctx.telegram.sendMessage(groupId,
      `⚠️ *${userName}* 3 tadan ko'p urinish qildi. Reytingdan *10 ball* ayrildi.`,
      { parse_mode: 'Markdown' }
    ).catch(() => {});
  }

  // 5 tadan ko'p - Uyatsiz unvoni
  if (todayCount > 5) {
    const has = await hasTitle(userId, groupId, '🚫 Uyatsiz');
    const titleName = has ? '🚫🚫 2x Uyatsiz' : '🚫 Uyatsiz';

    await grantTitle(userId, groupId, titleName, 30);

    await ctx.telegram.sendMessage(groupId,
      `🚫🚫 *${userName}* bir kunda 5+ marta 18+ kontent yubordi!\n` +
      `Unga "${titleName}" unvoni berildi (1 oy muddatga).\n\n` +
      `Guruhdan chiqarishni xohlaysizmi?`,
      { parse_mode: 'Markdown', ...keyboards.kickUserKeyboard(groupId, userId) }
    ).catch(() => {});
  }
}

// Guruh xabarlarini kuzatish
function trackGroupActivity(ctx) {
  const groupId = ctx.chat.id;
  const now = Date.now();
  const twoHoursAgo = now - 2 * 60 * 60 * 1000;

  if (!groupMessageTimes.has(groupId)) {
    groupMessageTimes.set(groupId, []);
  }

  const times = groupMessageTimes.get(groupId).filter(t => t > twoHoursAgo);
  times.push(now);
  groupMessageTimes.set(groupId, times);

  // 30 tadan ko'p xabar bo'lsa - avtomatik so'rovnoma
  if (times.length > 30) {
    triggerAutoPoll(ctx.telegram, groupId);
    groupMessageTimes.set(groupId, []); // reset
  }
}

async function triggerAutoPoll(telegram, groupId) {
  try {
    // Kuniga 3 tadan ko'p emas
    const currentHour = new Date().getHours();
    const dayKey = `${groupId}-${new Date().toISOString().slice(0, 10)}`;

    if (!autopollHour.has(dayKey)) {
      autopollHour.set(dayKey, 0);
    }
    const count = autopollHour.get(dayKey);
    if (count >= 3) return;

    // DB tekshirish (kuniga 3 tadan)
    const res = await q(
      `SELECT COUNT(*) as cnt FROM autopoll_counts
       WHERE group_id = $1 AND sent_at >= date_trunc('day', NOW())`,
      [groupId]
    );
    if (Number(res.rows[0]?.cnt || 0) >= 3) return;

    autopollHour.set(dayKey, count + 1);

    // Tasodifiy savol
    const polls = [
      {
        name: 'Kunlik so\'rovnoma',
        question: 'Bugungi kayfiyatingiz qanday?',
        options: [
          { id: 0, text: '😊 Ajoyib' },
          { id: 1, text: '🙂 Yaxshi' },
          { id: 2, text: '😐 O\'rtacha' },
          { id: 3, text: '😔 Yomon' }
        ]
      },
      {
        name: 'Kunlik so\'rovnoma',
        question: 'Eng sevimli faningiz?',
        options: [
          { id: 0, text: '📐 Matematika' },
          { id: 1, text: '📖 Adabiyot' },
          { id: 2, text: '🌍 Geografiya' },
          { id: 3, text: '⚗️ Kimyo' }
        ]
      }
    ];

    const p = polls[Math.floor(Math.random() * polls.length)];

    const ins = await q(
      `INSERT INTO polls (group_id, name, question, options) VALUES ($1, $2, $3, $4) RETURNING id`,
      [groupId, p.name, p.question, JSON.stringify(p.options)]
    );
    const pollId = ins.rows[0].id;

    await q(`INSERT INTO autopoll_counts (group_id) VALUES ($1)`, [groupId]);

    await telegram.sendMessage(groupId,
      `📊 *${p.name}* (avtomatik)\n\n❓ ${p.question}`,
      { parse_mode: 'Markdown', ...keyboards.pollVoteKeyboard(pollId, p.options) }
    ).catch(() => {});

    console.log(`✅ Avto so'rovnoma yuborildi: group=${groupId}, poll=${pollId}`);
  } catch (e) {
    console.error('triggerAutoPoll xatolik:', e);
  }
}