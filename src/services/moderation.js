// 18+ kontent tekshiruvi
// Izoh: rasm/video kontentini ANIQLASH uchun tashqi API kerak (SightEngine, Hive, va h.k.).
// MODERATION_API_URL sozlansa - o'sha API chaqiriladi.
// Sozlanmasa - faqat matn/caption kalit so'zlar bo'yicha tekshiriladi.

const config = require('../config');

const BANNED_KEYWORDS = [
  'porn', 'sex', 'seks', 'erotik', 'erotic', 'xxx',
  '18+', 'adult', 'nude', 'yalang\'och', 'fohish',
  'pornografiya', 'g\'ayri axloqiy'
];

function checkText(text) {
  if (!text) return false;
  const lower = text.toLowerCase();
  return BANNED_KEYWORDS.some(k => lower.includes(k));
}

function getMediaInfo(message) {
  if (message.photo) {
    const p = message.photo[message.photo.length - 1];
    return { type: 'photo', fileId: p.file_id };
  }
  if (message.video) return { type: 'video', fileId: message.video.file_id };
  if (message.sticker) return { type: 'sticker', fileId: message.sticker.file_id };
  if (message.animation) return { type: 'animation', fileId: message.animation.file_id };
  if (message.document) return { type: 'document', fileId: message.document.file_id };
  return null;
}

// Tashqi API orqali tekshirish (agar sozlangan bo'lsa)
async function checkMediaViaApi(fileId) {
  if (!config.MODERATION_API_URL) {
    // API yo'q - faqat caption matnini tekshirish
    return { isAdult: false };
  }
  try {
    const response = await fetch(config.MODERATION_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.MODERATION_API_KEY ? { 'Authorization': `Bearer ${config.MODERATION_API_KEY}` } : {})
      },
      body: JSON.stringify({ fileId })
    });
    if (!response.ok) return { isAdult: false };
    const data = await response.json();
    return { isAdult: !!data.isAdult, reason: data.reason };
  } catch (e) {
    console.error('Moderatsiya API xatolik:', e.message);
    return { isAdult: false };
  }
}

// Asosiy funksiya
async function checkMessage(message) {
  // 1. Matn/caption tekshir
  const text = message.caption || message.text || '';
  if (checkText(text)) {
    return { isAdult: true, reason: 'matn' };
  }

  // 2. Media bo'lsa - API orqali
  const media = getMediaInfo(message);
  if (media) {
    return await checkMediaViaApi(media.fileId);
  }

  return { isAdult: false };
}

module.exports = { checkMessage, checkText };