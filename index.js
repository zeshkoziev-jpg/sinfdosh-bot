const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

require('dotenv').config();
const http = require('http');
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

// Render uchun HTTP port serveri
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('SinfdoshBot ishlayapti');
}).listen(PORT, '0.0.0.0', () => {
  console.log(`✅ HTTP server ${PORT}-portda ishlamoqda`);
});

const bot = new Telegraf(config.BOT_TOKEN);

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

// Botni ishga tushirish (polling)
(async () => {
  try {
    await bot.launch();
    console.log('✅ SinfdoshBot ishga tushdi!');
  } catch (e) {
    console.error('❌ Botni ishga tushirishda xatolik:', e.message);
    process.exit(1);
  }
})();

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
//start