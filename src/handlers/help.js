// Yordam
module.exports = (bot) => {
  bot.hears('❓ Yordam', async (ctx) => {
    try {
      const text =
        `❓ *SinfdoshBot — Yordam*\n\n` +
        `🤖 *Bot nima qiladi?*\n` +
        `Sinfdoshlar uchun dars jadvali, so'rovnoma va viktorinalar tuzib beradi.\n\n` +
        `📋 *Menyu tugmalari:*\n\n` +
        `➕ *Guruh qo'shish* — botni guruhingizga qo'shish\n` +
        `📚 *Darslik qo'shish* — 7 kunlik dars jadvalini saqlash\n` +
        `📊 *So'rovnoma tuzish* — guruhda ovoz berish (30 daqiqadan so'ng statistika)\n` +
        `🏆 *Viktorina boshlash* — 12 fandan birini tanlab viktorina o'tkazish\n` +
        `👥 *Guruhlarni tekshirish* — qo'shilgan guruhlarni ko'rish va chiqarish\n\n` +
        `⏰ *Eslatmalar:*\n` +
        `• Ertangi jadval bugun 17:00 da\n` +
        `• Bugungi jadval ertalab 07:00 da\n` +
        `• Haftalik reyting — Dushanba 09:00\n\n` +
        `🏆 *Viktorina ballari:*\n` +
        `1-o'rin — 30 ball\n` +
        `2-o'rin — 20 ball\n` +
        `3-o'rin — 10 ball\n` +
        `Qolganlar — 1 balldan\n\n` +
        `👑 *Unvonlar:*\n` +
        `"Afsonaviy" — 5 marta ketma-ket 1-o'rin (1 oy)\n` +
        `"Uyatsiz" — 18+ kontentni 5+ marta yuborish (1 oy)\n\n` +
        `🚫 *18+ Himoya:*\n` +
        `Guruhga 18+ kontent yuborilsa — o'chiriladi, ball ayriladi!\n\n` +
        `📌 *Buyruqlar:*\n` +
        `/start — Boshlash\n` +
        `/help — Yordam`;

      await ctx.reply(text, { parse_mode: 'Markdown' });
    } catch (e) {
      console.error('help xatolik:', e);
    }
  });
};