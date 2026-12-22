// Dars jadvali matnini tahlil qilish
const { ORDERED_DAYS } = require('./time');

/**
 * Matndan 7 kunlik jadvalni ajratib oladi.
 * Format:
 * Dushanba:
 * Matematika
 * Ona tili
 *
 * Seshanba:
 * ...
 *
 * Qaytaradi: { ok: true, schedule: { Dushanba: [...], ... } }
 *           yoki { ok: false, missing: 'Seshanba' }
 */
function parseSchedule(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const schedule = {};
  let currentDay = null;

  const dayRegex = /^(dushanba|seshanba|chorshanba|payshanba|juma|shanba|yakshanba)\s*:?\s*$/i;

  for (const line of lines) {
    const m = line.match(dayRegex);
    if (m) {
      const dayName = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
      // "Dushanba" etc.
      currentDay = dayName;
      schedule[currentDay] = [];
    } else if (currentDay) {
      // Dars nomi
      schedule[currentDay].push(line);
    }
  }

  // Yetishmayotgan kunlarni tekshirish
  for (const day of ORDERED_DAYS) {
    if (!schedule[day]) {
      return { ok: false, missing: day };
    }
  }

  return { ok: true, schedule };
}

// Namuna matni
const SAMPLE_SCHEDULE = `Dushanba:
Matematika
Ona tili
Ingliz tili
Jismoniy tarbiya
Informatika

Seshanba:
Matematika
Adabiyot
Fizika
Kimyo

Chorshanba:
Matematika
Ona tili
Tarix
Biologiya

Payshanba:
Fizika
Kimyo
Informatika
Ingliz tili

Juma:
Matematika
Adabiyot
Geografiya
Jismoniy tarbiya

Shanba:
Matematika
Ona tili
Biologiya

Yakshanba:
Dam olish kuni`;

module.exports = { parseSchedule, SAMPLE_SCHEDULE };