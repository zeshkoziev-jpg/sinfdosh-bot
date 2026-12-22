// Barcha klaviaturalar
const { Markup } = require('telegraf');
const config = require('./config');

// Asosiy menyu (Reply Keyboard)
const mainMenu = Markup.keyboard([
  ['➕ Guruh qo\'shish', '📚 Darslik qo\'shish'],
  ['📊 So\'rovnoma tuzish', '🏆 Viktorina boshlash'],
  ['❓ Yordam', '👥 Guruhlarni tekshirish']
]).resize().persistent();

// Guruhga qo'shish URL tugmasi
function addToGroupKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.url('➕ Guruhga qo\'shish', `https://t.me/${config.BOT_USERNAME}?startgroup=true`)]
  ]);
}

// Guruh tanlash (Inline)
function selectGroupKeyboard(groups, actionPrefix) {
  const rows = groups.map(g => ([
    Markup.button.callback(g.title || `Guruh #${g.telegram_id}`, `${actionPrefix}:${g.telegram_id}`)
  ]));
  return Markup.inlineKeyboard(rows);
}

// Guruhlarni tekshirish (chiqarib tashlash)
function checkGroupsKeyboard(groups) {
  const rows = [];
  for (const g of groups) {
    rows.push([Markup.button.callback(`❌ ${g.title}`, `remove_group:${g.telegram_id}`)]);
  }
  return Markup.inlineKeyboard(rows);
}

// Fan tanlash (Viktorina)
const SUBJECTS = [
  'Matematika', 'Ona tili', 'Adabiyot', 'Ingliz tili',
  'Rus tili', 'Tarix', 'Geografiya', 'Biologiya',
  'Kimyo', 'Fizika', 'Informatika', 'Jismoniy tarbiya'
];

function subjectKeyboard() {
  const rows = [];
  for (let i = 0; i < SUBJECTS.length; i += 2) {
    const row = [Markup.button.callback(SUBJECTS[i], `subj:${SUBJECTS[i]}`)];
    if (SUBJECTS[i + 1]) row.push(Markup.button.callback(SUBJECTS[i + 1], `subj:${SUBJECTS[i + 1]}`));
    rows.push(row);
  }
  return Markup.inlineKeyboard(rows);
}

// Viktorina qo'shilish
function quizJoinKeyboard(quizId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('✅ Qo\'shilish', `quiz_join:${quizId}`)]
  ]);
}

// Viktorina javob variantlari
function quizAnswerKeyboard(quizId, options) {
  return Markup.inlineKeyboard(
    options.map((opt, i) => [Markup.button.callback(opt, `quiz_ans:${quizId}:${i}`)])
  );
}

// So'rovnoma variantlari
function pollVoteKeyboard(pollId, options) {
  return Markup.inlineKeyboard(
    options.map(o => [Markup.button.callback(o.text, `poll_vote:${pollId}:${o.id}`)])
  );
}

// So'rovnoma statistikasi yangilash
function pollStatsRefreshKeyboard(pollId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('🔄 Yangi statistikani ko\'rish', `poll_stats:${pollId}`)]
  ]);
}

// So'rovnoma tugatish
function pollFinishKeyboard() {
  return Markup.keyboard([
    ['✅ Tugatish']
  ]).resize().oneTime();
}

// 18+ foydalanuvchini chiqarish taklifi
function kickUserKeyboard(groupId, userId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('🚫 Guruhdan chiqarish', `kick_user:${groupId}:${userId}`)]
  ]);
}

// Bekor qilish
function cancelKeyboard() {
  return Markup.keyboard([['❌ Bekor qilish']]).resize();
}

module.exports = {
  mainMenu,
  addToGroupKeyboard,
  selectGroupKeyboard,
  checkGroupsKeyboard,
  subjectKeyboard,
  quizJoinKeyboard,
  quizAnswerKeyboard,
  pollVoteKeyboard,
  pollStatsRefreshKeyboard,
  pollFinishKeyboard,
  kickUserKeyboard,
  cancelKeyboard,
  SUBJECTS
};