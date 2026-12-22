require('dotenv').config();
const { Telegraf } = require('telegraf');
const config = require('../src/config');

const bot = new Telegraf(config.BOT_TOKEN, {
  telegram: { webhookReply: false },
});

bot.catch((err, ctx) => {
  console.error('Bot xatolik:', err);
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
  if (req.method === 'GET') {
    return res.status(200).send('SinfdoshBot webhook ishlayapti');
  }

  if (req.method === 'POST') {
    try {
      let update = req.body;
      if (typeof update === 'string') {
        update = JSON.parse(update);
      }
      await bot.handleUpdate(update);
      return res.status(200).send('OK');
    } catch (err) {
      console.error('Webhook xatolik:', err);
      return res.status(500).send('Error: ' + err.message);
    }
  }

  return res.status(405).send('Method Not Allowed');
};