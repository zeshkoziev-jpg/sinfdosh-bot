// Atrof-muhit sozlamalari
require('dotenv').config();

module.exports = {
  BOT_TOKEN: process.env.BOT_TOKEN,
  BOT_USERNAME: process.env.BOT_USERNAME || 'SinfdoshBot',
  DATABASE_URL: process.env.DATABASE_URL,
  MODERATION_API_URL: process.env.MODERATION_API_URL || '',
  MODERATION_API_KEY: process.env.MODERATION_API_KEY || '',
  TZ: 'Asia/Tashkent'
};