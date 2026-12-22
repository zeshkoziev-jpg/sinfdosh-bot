// SinfdoshBot - asosiy kirish nuqtasi
require('dotenv').config();
const { Telegraf } = require('telegraf');
const config = require('./src/config');

if (!config.BOT_TOKEN) {
  console.error('❌ BOT_TOKEN .env faylida yo\'q!');
  process.exit(1);
}
if (!config.DATABASE_URL) {
  console.error('❌ DATABASE_URL .env faylida yo\'q!');
  process.exit(1);
}

const bot = new Telegraf(config.BOT_TOKEN);

// Xatoliklarni ushlash (bot qulamasin)
bot.catch((err, ctx) => {
  console.error(`❌ Bot xatolik [${ctx?.updateType || 'unknown'}]:`, err.message);
});

// Handlerlarni ulash
require('./src/handlers/start')(bot);
require('./src/handlers/groups')(bot);
require('./src/handlers/schedule')(bot);
require('./src/handlers/poll')(bot);
require('./src/handlers/quiz')(bot);
require('./src/handlers/help')(bot);
require('./src/handlers/groupCheck')(bot);
require('./src/handlers/moderationHandler')(bot);

// Cron vazifalarni ishga tushirish
require('./src/cron/scheduleReminders')(bot);
require('./src/cron/ratingCron')(bot);
require('./src/cron/titleCleanup')();

// Ishga tushirish
(async () => {
  try {
    await bot.launch();
    console.log('✅ SinfdoshBot ishga tushdi!');
  } catch (e) {
    console.error('❌ Botni ishga tushirishda xatolik:', e.message);
    process.exit(1);
  }
})();

// To'xtatish
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
//asdfghjkl