// Vaqt yordamchilari (Asia/Tashkent)
const config = require('../config');

function nowTashkent() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: config.TZ }));
}

// Hafta kuni: 0=Yakshanba, 1=Dushanba, ..., 6=Shanba
function getDayIndex(date = nowTashkent()) {
  return date.getDay();
}

// Kun nomlari (Dushanba..Yakshanba)
const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

// Dushanba=0, ..., Yakshanba=6 formatiga o'tkazish
function mondayBasedIndex(jsDay) {
  return (jsDay + 6) % 7;
}

// Ertangi kun indeksi (0=Dushanba..6=Yakshanba)
function tomorrowIndex(date = nowTashkent()) {
  return (mondayBasedIndex(getDayIndex(date)) + 1) % 7;
}

// Bugungi kun indeksi
function todayIndex(date = nowTashkent()) {
  return mondayBasedIndex(getDayIndex(date));
}

// Kun nomi (Dushanba formatida)
const ORDERED_DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

module.exports = {
  nowTashkent,
  getDayIndex,
  DAYS,
  ORDERED_DAYS,
  mondayBasedIndex,
  todayIndex,
  tomorrowIndex
};