require('dotenv').config();
const { Telegraf } = require('telegraf');
const config = require('../src/config');

const bot = new Telegraf(config.BOT_TOKEN);

bot.catch((err, ctx) => {
  console.error('Bot xatolik:', err.message);
});

// Handlerlarni ulash
require('../src/handlers/start')(bot);
require('../src/handlers/groups')(bot);
require('../src/handlers/schedule')(bot);
require('../src/handlers/poll')(bot);
require('../src/handlers/quiz')(bot);
require('../src/handlers/help')(bot);
require('../src/handlers/groupCheck')(bot);
require('../src/handlers/moderationHandler')(bot);

module.exports = async (req, res) => {
  try {
    if (req.method === 'POST') {
      await bot.handleUpdate(req.body, res);
      if (!res.writableEnded) {
        res.status(200).send('OK');
      }
    } else {
      res.status(200).send('SinfdoshBot webhook ishlayapti');
    }
  } catch (err) {
    console.error('Webhook xatolik:', err);
    if (!res.writableEnded) {
      res.status(500).send('Error');
    }
  }
};