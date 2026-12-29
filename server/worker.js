/* Cloudflare Worker для python-copier: акаунти, рейтинг сезону, спільні задачі.
   Розгортається у воркер python-copier-api; змінні DB (D1), ALLOWED_ORIGIN і секрет
   SESSION_SECRET задаються зв'язками (bindings) воркера, а не в цьому файлі. */

const PBKDF2_ITER = 100000;
const SESSION_TTL = 60 * 60 * 24 * 30;
const COOKIE = "pc_session";
const MONTH_RE = /^\d{4}-\d{2}$/;
const HANDLE_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
/* код задачі — як його видає constructor.js: префікс "PC1:" + base64 без "=" */
const CODE_RE = /^(?:PC1:)?[A-Za-z0-9+/_-]{8,4096}$/;
const PREFIX = "PC1:";
/* Цілий сейв прогресу: D1 бере одне значення до 2 МБ, тому чанкувати не треба. */
const SAVE_MAX = 1500000;
/* Відгуки: чотири категорії + питання + оцінка сайту (як у Google Формі),
   текст до 2000 символів, email — необов'язковий. */
const FB_CATS = { bug: "🐞", idea: "💡", thanks: "🙏", question: "❓", rating: "⭐" };
const FB_MAX = 2000;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const LANG_RE = /^[a-z][a-z-]{1,4}$/;

/* Анкета бота трьома мовами — як і сайт. Тексти для власника лишаються
   українськими: він один, і перекладати їх сенсу немає. */
const TG_LANGS = ["uk", "en", "tr"];
const TG_L = {
  uk: {
    langAsk: "Привіт! Я бот зворотного зв'язку Python Copier 🐍\nОбери мову анкети:",
    catsTitle: "Python Copier — зворотний зв'язок 💬\nЩо хочеш повідомити?",
    catBug: "🐞 Баг",
    catIdea: "💡 Ідея",
    catThanks: "🙏 Подяка",
    catRating: "⭐ ОЦІНКА САЙТУ",
    catQuestion: "❓ Питання розробнику",
    photoWait: "📸 Фото бачу! Тепер допиши текст-опис до нього (або /cancel).",
    photoNoDraft: "Щоб долучити фото до відгуку, спершу обери «📝 Відгук» і категорію 🙂",
    stWork: "🛠 у роботі",
    stDone: "✅ вирішено",
    notfWork: "Твій відгук «{b}» розробник узяв у роботу 🛠",
    notfDone: "Твій відгук «{b}» позначено як вирішений ✅ Дякую, що допомагаєш сайту ставати кращим!",
    myFb: "📮 Мої відгуки",
    langBtn: "🌐 Мова",
    rateTitle: "Оціни сайт загалом\n1 — дуже погано, 5 — супер",
    yourRate: "Твоя оцінка: {stars} {n}/5",
    chosen: "Обрано!",
    thanks: "Дякую!",
    rateLow: "Чому ти поставив таку оцінку і чого не вистачило?\nНапиши сюди — це найцінніше для розвитку сайту.\nСкасувати — /cancel",
    rateHigh: "Дякую! Напиши, чому наш сайт тобі так сподобався — що найкорисніше?\nСкасувати — /cancel",
    writeBody: "Напиши текст відгуку (до 2000 символів). Можеш спершу кинути 📸 скриншот — потім попросжу опис.\nСкасувати — /cancel",
    cancelled: "Скасовано 👍",
    tooShort: "Напиши, будь ласка, трохи більше — хоча б речення 🙂",
    fewWords: "Напиши хоча б пару слів 🙂 Або /cancel.",
    emailAsk: "Як хочеш, щоб я відповів — надішли сюди email.\nАбо просто надішли повідомлення далі без нього.",
    noEmail: "📤 Надіслати без email",
    notEmail: "Це не схоже на email 🤔 Надішли email, натисни «Надіслати без email» або /cancel.",
    sent: "Дякую! Твій відгук надіслано розробнику 💙",
    devReply: "Ось відповідь від розробника:\n\n{text}",
    myTitle: "📮 <b>Твої відгуки</b>",
    myNone: "Ти ще не залишав відгуків — обери кнопку вище, щоб почати 🙂",
    stSent: "📨 надіслано",
    stRead: "👀 прочитано",
    stReplied: "💬 є відповідь",
    menuTitle: "Що робимо сьогодні? 🐍",
    menuFb: "📝 Відгук",
    menuQuiz: "🎯 Квіз",
    menuDaily: "🔥 Щоденний виклик",
    dailyToday: "📆 Виклик дня — що виведе цей код?",
    dailyDoneToday: "✅ Сьогоднішній виклик уже закрито! Новий — опівночі. Твій стрик:",
    dailyRight: "🎯 Точно, день закрито! Стрик:",
    dailyWrong: "😅 Не цього разу. Правильна відповідь:",
    dailyRetry: "Спробуй ще раз до півночі — або зачекай нове завдання завтра.",
    dailyOld: "Це завдання вже не Актуальне — лови виклик сьогодні:",
    rankTitle: "🏆 Дошка стриків — сайт і бот разом:",
    rankBtn: "🏆 Рейтинг",
    rankEmpty: "Поки ніхто не тримає стрик. Стань першим: /daily",
    rankTotal: "У гонці вже",
    rankTodayDone: "сьогодні закрито ✅",
    rankTodayOpen: "сьогодні ще відкрито — /daily",
    rankRecord: "твій рекорд",
    rankLegend: "🤖 — бот, 💻 — сайт",
    rankGap: "до лідера ще",
    rankPlace: "твоє місце",
    dailyMedalLeft: "🏅 до тижневої нагороди ще",
    dailyStreakLost: "Серія під загрозою — встигни закрити день:",
    dailyBronze: "🥉 Три дні поспіль! Перша нагорода здобута — розганяєшся",
    dailyWeek7: "🏅 Цілий тиждень поспіль! Ти в топ-формі — не зупиняйся",
    dailyBadge14: "🚀 Два тижні без перерви! Це вже справжня дисципліна",
    dailyBadge30: "👑 Місяць стриків! Ти легенда Пайтончика",
    dailyNextBadge: "Ще {n} дн. до нагороди {b}",
    rankHistory: "мій тиждень",
    rankToday: "сьогодні в грі: {n}",
    dailyShareBtn: "📤 Похвалитись у Telegram",
    dailyShareTxt: "Я виборов {b} у щоденному сезоні Pythonchik — 🔥 {n} днів поспіль! Спробуй і ти:",
    nyeMsg: "🎄 31.12.2026 — це буде наше фінальне оновлення перед новим роком! Дякую, що ви були з нами! :)",
    dailyReminder: "🔥 Щоденний виклик дня чекає! Розв'яжи до півночі й подовж серію:",
    menuNewsOn: "🔕 Новини: увімк",
    menuNewsOff: "🔔 Новини: вимк",
    newsOnMsg: "Новини увімкнено — писатиму, коли з'явиться щось важливе 📢",
    newsOffMsg: "Новини вимкнено — більше не турбуватиму 🤫",
    quizTitle: "🎯 Python-квіз\nЩо виведе цей код?",
    quizCorrect: "✅ Правильно! Так тримати!",
    quizWrong: "❌ Ні. Правильна відповідь: {x}",
    quizNext: "➡️ Далі",
    quizScoreBtn: "🏆 Рахунок",
    quizScoreMsg: "🏆 Твій рахунок: {s} · серія: {st} 🔥",
    thReply: "💬 Відповісти",
    thAsk: "Напиши відповідь розробнику (або /cancel).",
    thSent: "Відповідь передано розробнику ✅",
    pollVoted: "Голос зараховано ✅",
    pollClosedMsg: "Це опитування вже завершено 🙈",
    draftLostMsg: "Чернетку втрачено — почни спочатку 🙈"
  },
  en: {
    langAsk: "Hi! I'm the Python Copier feedback bot 🐍\nChoose your survey language:",
    catsTitle: "Python Copier — feedback 💬\nWhat would you like to tell us?",
    catBug: "🐞 Bug",
    catIdea: "💡 Idea",
    catThanks: "🙏 Thanks",
    catRating: "⭐ RATE THE SITE",
    catQuestion: "❓ Ask the developer",
    photoWait: "📸 Got the photo! Now add a text description (or /cancel).",
    photoNoDraft: "To attach a photo, first tap \"📝 Feedback\" and pick a category 🙂",
    stWork: "🛠 in progress",
    stDone: "✅ resolved",
    notfWork: "The developer picked up your feedback \"{b}\" 🛠",
    notfDone: "Your feedback \"{b}\" was marked as resolved ✅ Thanks for making the site better!",
    myFb: "📮 My feedback",
    langBtn: "🌐 Language",
    rateTitle: "Rate the site overall\n1 — very bad, 5 — great",
    yourRate: "Your rating: {stars} {n}/5",
    chosen: "Selected!",
    thanks: "Thank you!",
    rateLow: "Why did you give this rating and what was missing?\nWrite it here — it's the most valuable input for the site.\nCancel — /cancel",
    rateHigh: "Thank you! Tell us why you liked the site — what was most useful?\nCancel — /cancel",
    writeBody: "Write your feedback (up to 2000 characters). You can drop a 📸 screenshot first — I'll ask for a caption after.\nCancel — /cancel",
    cancelled: "Cancelled 👍",
    tooShort: "Please write a bit more — at least a sentence 🙂",
    fewWords: "Write at least a couple of words 🙂 Or /cancel.",
    emailAsk: "Want a reply? Send your email here.\nOr just continue without it.",
    noEmail: "📤 Send without email",
    notEmail: "That doesn't look like an email 🤔 Send an email, tap \"Send without email\" or /cancel.",
    sent: "Thank you! Your feedback has been sent to the developer 💙",
    devReply: "Here is a reply from the developer:\n\n{text}",
    myTitle: "📮 <b>Your feedback</b>",
    myNone: "You haven't left any feedback yet — pick a button above to start 🙂",
    stSent: "📨 sent",
    stRead: "👀 read",
    stReplied: "💬 developer replied",
    menuTitle: "What shall we do today? 🐍",
    menuFb: "📝 Feedback",
    menuQuiz: "🎯 Quiz",
    menuDaily: "🔥 Daily challenge",
    dailyToday: "📆 Today's challenge — what does this code print?",
    dailyDoneToday: "✅ Today's challenge is already closed! A new one at midnight. Your streak:",
    dailyRight: "🎯 Exactly, day closed! Streak:",
    dailyWrong: "😅 Not this time. The correct answer is:",
    dailyRetry: "Try again before midnight — or wait for tomorrow's task.",
    dailyOld: "That task is no longer current — here is today's challenge:",
    rankTitle: "🏆 Streak board — site and bot combined:",
    rankBtn: "🏆 Ranking",
    rankEmpty: "Nobody holds a streak yet. Be the first: /daily",
    rankTotal: "In the race: ",
    rankTodayDone: "today is closed ✅",
    rankTodayOpen: "today is still open — /daily",
    rankRecord: "your best",
    rankLegend: "🤖 — bot, 💻 — site",
    rankGap: "to the leader:",
    rankPlace: "your place:",
    dailyMedalLeft: "🏅 days to the weekly medal:",
    dailyStreakLost: "Streak at risk — close the day before midnight:",
    dailyBronze: "🥉 Three days in a row! First badge earned — you are getting going",
    dailyWeek7: "🏅 A full week in a row! You are on fire — keep going",
    dailyBadge14: "🚀 Two weeks without a break! That is real discipline",
    dailyBadge30: "👑 A whole month of streaks! You are a Pythonchik legend",
    dailyNextBadge: "{n} more days to the {b} badge",
    rankHistory: "my week",
    rankToday: "playing today: {n}",
    dailyShareBtn: "📤 Brag on Telegram",
    dailyShareTxt: "I earned {b} in the Pythonchik daily streak season — 🔥 {n} days in a row! Try it too:",
    nyeMsg: "🎄 31.12.2026 — this will be our final update before the New Year! Thank you for being with us! :)",
    dailyReminder: "🔥 Today's daily challenge is waiting! Solve it before midnight and extend your streak:",
    menuNewsOn: "🔕 News: on",
    menuNewsOff: "🔔 News: off",
    newsOnMsg: "News are on — I'll write when something important happens 📢",
    newsOffMsg: "News are off — I won't bother you 🤫",
    quizTitle: "🎯 Python quiz\nWhat does this code print?",
    quizCorrect: "✅ Correct! Keep going!",
    quizWrong: "❌ Nope. Correct answer: {x}",
    quizNext: "➡️ Next",
    quizScoreBtn: "🏆 Score",
    quizScoreMsg: "🏆 Your score: {s} · streak: {st} 🔥",
    thReply: "💬 Reply",
    thAsk: "Write your reply to the developer (or /cancel).",
    thSent: "Your reply has been delivered to the developer ✅",
    pollVoted: "Vote counted ✅",
    pollClosedMsg: "This poll is already closed 🙈",
    draftLostMsg: "The draft is gone — please start again 🙈"
  },
  tr: {
    langAsk: "Merhaba! Ben Python Copier geri bildirim botuyum 🐍\nAnket dilini seç:",
    catsTitle: "Python Copier — geri bildirim 💬\nNe söylemek istersin?",
    catBug: "🐞 Hata",
    catIdea: "💡 Fikir",
    catThanks: "🙏 Teşekkür",
    catRating: "⭐ SİTEYİ PUANLA",
    catQuestion: "❓ Geliştiriciye soru",
    photoWait: "📸 Fotoğrafı aldım! Şimdi bir açıklama yaz (ya da /cancel).",
    photoNoDraft: "Fotoğraf eklemek için önce \"📝 Geri bildirim\"i seç ve bir kategori belirle 🙂",
    stWork: "🛠 işlemde",
    stDone: "✅ çözüldü",
    notfWork: "Geri bildirimin \"{b}\" geliştirici tarafından alındı 🛠",
    notfDone: "Geri bildirimin \"{b}\" çözüldü olarak işaretlendi ✅ Siteyi geliştirdiğin için teşekkürler!",
    myFb: "📮 Geri bildirimlerim",
    langBtn: "🌐 Dil",
    rateTitle: "Siteyi genel olarak puanla\n1 — çok kötü, 5 — harika",
    yourRate: "Puanın: {stars} {n}/5",
    chosen: "Seçildi!",
    thanks: "Teşekkürler!",
    rateLow: "Bu puanı neden verdin, ne eksikti?\nBuraya yaz — site için en değerlisi bu.\nİptal — /cancel",
    rateHigh: "Teşekkürler! Siteyi neden beğendin — en faydalı neydi?\nİptal — /cancel",
    writeBody: "Geri bildiriminin metnini yaz (en fazla 2000 karakter). Önce bir 📸 ekran görüntüsü atabilirsin — sonra açıklama isterim.\nİptal — /cancel",
    cancelled: "İptal edildi 👍",
    tooShort: "Lütfen biraz daha yaz — en az bir cümle 🙂",
    fewWords: "En az birkaç kelime yaz 🙂 Ya da /cancel.",
    emailAsk: "Yanıt ister misin? Email adresini buraya gönder.\nYa da onsuz devam et.",
    noEmail: "📤 Email olmadan gönder",
    notEmail: "Bu bir email'e benzemiyor 🤔 Email gönder, \"Email olmadan gönder\"e dokun ya da /cancel.",
    sent: "Teşekkürler! Geri bildirimin geliştiriciye gönderildi 💙",
    devReply: "Geliştiriciden yanıt:\n\n{text}",
    myTitle: "📮 <b>Geri bildirimlerin</b>",
    myNone: "Henüz geri bildirim bırakmadın — başlamak için yukarıdan bir düğme seç 🙂",
    stSent: "📨 gönderildi",
    stRead: "👀 okundu",
    stReplied: "💬 yanıt var",
    menuTitle: "Bugün ne yapıyoruz? 🐍",
    menuFb: "📝 Geri bildirim",
    menuQuiz: "🎯 Quiz",
    menuDaily: "🔥 Günlük meydan okuma",
    dailyToday: "📆 Günün meydan okuması — bu kod ne yazar?",
    dailyDoneToday: "✅ Günün meydan okuması zaten kapandı! Yarını yeni görev saat sıfırda. Serin:",
    dailyRight: "🎯 Aynen, gün kapandı! Seri:",
    dailyWrong: "😅 Bu sefer değil. Doğru cevap:",
    dailyRetry: "Gece yarısına kadar tekrar dene — ya da yarınki görevi bekle.",
    dailyOld: "Bu görev artık güncel değil — işte günün sorusu:",
    rankTitle: "🏆 Seri sıralaması — site ve bot birlikte:",
    rankBtn: "🏆 Sıralama",
    rankEmpty: "Henüz seri tutan yok. İlk sen ol: /daily",
    rankTotal: "Yarışta: ",
    rankTodayDone: "bugün kapandı ✅",
    rankTodayOpen: "bugün hâlâ açık — /daily",
    rankRecord: "rekorun",
    rankLegend: "🤖 — bot, 💻 — site",
    rankGap: "liderle aranda:",
    rankPlace: "sıralaman:",
    dailyMedalLeft: "🏅 haftalık madalyaya kalan gün:",
    dailyStreakLost: "Seri tehlikede — günü gece yarısına kadar kapat:",
    dailyBronze: "🥉 Üst üste üç gün! İlk rozet kazanıldı — iyice ısınıyorsun",
    dailyWeek7: "🏅 Tam bir hafta üst üste! Harikasın — devam et",
    dailyBadge14: "🚀 Ara vermeden iki hafta! Bu gerçek disiplin",
    dailyBadge30: "👑 Bir aylık seri! Sen Pythonchik efsanesisin",
    dailyNextBadge: "{b} rozetine {n} gün kaldı",
    rankHistory: "benim hafta",
    rankToday: "bugün oyunda: {n}",
    dailyShareBtn: "📤 Telegram'da paylaş",
    dailyShareTxt: "Pythonchik günlük seri sezonunda {b} kazandım — üst üste 🔥 {n} gün! Sen de dene:",
    nyeMsg: "🎄 31.12.2026 — Yılbaşından önceki son güncellememiz olacak! Bizimle olduğunuz için teşekkürler! :)",
    dailyReminder: "🔥 Günün meydan okuması bekliyor! Gece yarısına kadar çöz, serini uzat:",
    menuNewsOn: "🔕 Haberler: aç",
    menuNewsOff: "🔔 Haberler: kapat",
    newsOnMsg: "Haberler açık — önemli bir şey olunca yazacağım 📢",
    newsOffMsg: "Haberler kapalı — artık rahatsız etmeyeceğim 🤫",
    quizTitle: "🎯 Python quiz\nBu kod ne yazdırır?",
    quizCorrect: "✅ Doğru! Böyle devam!",
    quizWrong: "❌ Hayır. Doğru yanıt: {x}",
    quizNext: "➡️ Sonraki",
    quizScoreBtn: "🏆 Skor",
    quizScoreMsg: "🏆 Skorun: {s} · seri: {st} 🔥",
    thReply: "💬 Yanıtla",
    thAsk: "Geliştiriciye yanıtını yaz (ya da /cancel).",
    thSent: "Yanıtın geliştiriciye iletildi ✅",
    pollVoted: "Oy sayıldı ✅",
    pollClosedMsg: "Bu anket zaten kapandı 🙈",
    draftLostMsg: "Taslak kaybolmuş — lütfen yeniden başla 🙈"
  }
};
const L = (lang) => TG_L[TG_LANGS.includes(lang) ? lang : "uk"];

/* Python-квіз: код і відповіді мовонейтральні, тож банк один на всі мови.
   Кожна задача — що виведе код; варіанти включають типові помилки новачків. */
const QUIZ = [
  { code: 'print(2 ** 3 ** 2)', opts: ["64", "512", "12", "81"], a: 1 },
  { code: 'print(len("🐍"))', opts: ["1", "2", "4", "Error"], a: 0 },
  { code: 'print([1, 2, 3][-1])', opts: ["1", "3", "-1", "Error"], a: 1 },
  { code: 'print("ab" * 2 + "c")', opts: ["ababc", "abab c", "abc", "Error"], a: 0 },
  { code: 'print(7 // 2, 7 % 2)', opts: ["3 1", "3.5 1", "3 0", "2 3"], a: 0 },
  { code: 'print(bool(""))', opts: ["True", "False", "None", "Error"], a: 1 },
  { code: 'print(type(3 / 1).__name__)', opts: ["int", "float", "str", "double"], a: 1 },
  { code: 'print(sorted([3, 1, 2])[0])', opts: ["3", "1", "2", "Error"], a: 1 },
  { code: 'print("Py" in "Python")', opts: ["True", "False", "Py", "Error"], a: 0 },
  { code: 'print(list(range(3)))', opts: ["[1, 2, 3]", "[0, 1, 2]", "[0, 1, 2, 3]", "(0, 1, 2)"], a: 1 },
  { code: 'print("a,b".split(","))', opts: ["['a', 'b']", "['ab']", "('a', 'b')", "['a,', 'b']"], a: 0 },
  { code: 'print(round(2.5))', opts: ["3", "2", "2.5", "Error"], a: 1 },
  { code: 'print(max("abc"))', opts: ["a", "c", "abc", "Error"], a: 1 },
  { code: 'print("5" + str(5))', opts: ["10", "55", "5 5", "Error"], a: 1 },
  { code: 'print([x * x for x in range(3)])', opts: ["[1, 4, 9]", "[0, 1, 4]", "[0, 1, 2]", "[1, 4]"], a: 1 },
  { code: 'print(10 > 9 > 8)', opts: ["True", "False", "Error", "None"], a: 0 },
  { code: 'print(sum([True, False, True]))', opts: ["2", "True", "3", "Error"], a: 0 },
  { code: 'print({"a": 1, "a": 2}["a"])', opts: ["1", "2", "Error", "{'a': 2}"], a: 1 },
  { code: 'print("Hi".swapcase())', opts: ["hI", "HI", "hi", "Hi"], a: 0 },
  { code: 'print((1, 2) + (3,))', opts: ["(1, 2, 3)", "(4, 5)", "Error", "[1, 2, 3]"], a: 0 }
];

/* ---------- сезон стриків: щоденний виклик у боті ---------- */
/* День — UTC (збігається з датою задачі на сайті для більшості часів);
   індекс завдання детермінований, тож уся платформа грає ту саму задачу. */
function dayKey(ts) { return new Date(ts === undefined ? Date.now() : ts).toISOString().slice(0, 10); }
function dayShift(days) { return dayKey(Date.now() + days * 86400000); }
function dailyIdx(dayStr) {
  const d = Math.floor(Date.parse(dayStr + "T00:00:00Z") / 86400000);
  return ((d % QUIZ.length) + QUIZ.length) % QUIZ.length;
}

/* Стрик живий, лише якщо людина відповідала вчора або сьогодні (UTC). */
function aliveSince() {
  return Math.floor(Date.parse(dayShift(-1) + "T00:00:00Z") / 1000);
}

/* Сезон почався 22.12.2026 — довшого за нього стріка не буває. */
const SEASON_START = "2026-12-22";
function seasonMax() {
  return Math.max(1, Math.floor((Date.parse(dayKey() + "T00:00:00Z") - Date.parse(SEASON_START + "T00:00:00Z")) / 864e5) + 1);
}

async function tgDailyGet(env, chatId) {
  return env.DB.prepare(
    "SELECT day, won, last, streak, best, total FROM tg_daily WHERE chat_id = ?"
  ).bind(chatId).first();
}

async function tgDailyPut(env, chatId, day, won, last, streak, best, total) {
  await env.DB.prepare(
    "INSERT INTO tg_daily (chat_id, day, won, last, streak, best, total, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET day = excluded.day, won = excluded.won, last = excluded.last," +
    " streak = excluded.streak, best = excluded.best, total = excluded.total, updated = excluded.updated"
  ).bind(chatId, day, won, last, streak, best, total, now()).run();
}

/* Дошка — спільна: web:<handle> з сайту, tg:<chat_id> з бота. */
async function streakUpsert(env, who, name, src, streak, best, total) {
  await env.DB.prepare(
    "INSERT INTO streaks (who, name, src, streak, best, total, updated) VALUES (?, ?, ?, ?, ?, ?, ?)" +
    " ON CONFLICT(who) DO UPDATE SET name = excluded.name, src = excluded.src," +
    " streak = excluded.streak, best = excluded.best, total = excluded.total, updated = excluded.updated"
  ).bind(who, name, src, streak, best, total, now()).run();
}

/* Сезону нагород спільний для сайту й бота: 3 → 7 → 14 → 30 днів. */
function badgeFor(n) {
  const d = Number(n) || 0;
  return d >= 30 ? "👑" : d >= 14 ? "🚀" : d >= 7 ? "🏅" : d >= 3 ? "🥉" : "";
}

/* Скільки днів лишилось до наступної нагороди лесниці. */
function nextBadgeInfo(n) {
  const d = Number(n) || 0;
  if (d >= 30) return null;
  const next = d >= 14 ? [30, "👑"] : d >= 7 ? [14, "🚀"] : d >= 3 ? [7, "🏅"] : [3, "🥉"];
  return { need: next[0] - d, badge: next[1] };
}

const SITE_URL = "https://python-copier.pages.dev";

/* Денний лог відповідей — рядок на день; повторний запис не бреше: 🟩 сильніший за 🟥. */
async function tgLogPut(env, chatId, day, won) {
  await env.DB.prepare(
    "INSERT INTO tg_daily_log (chat_id, day, won, updated) VALUES (?, ?, ?, ?)" +
    " ON CONFLICT(chat_id, day) DO UPDATE SET won = MAX(won, excluded.won), updated = excluded.updated"
  ).bind(chatId, day, won ? 1 : 0, now()).run();
}

async function tgWeekStrip(env, chatId) {
  const rows = await env.DB.prepare(
    "SELECT day, won FROM tg_daily_log WHERE chat_id = ? AND day >= ?"
  ).bind(chatId, dayShift(-6)).all();
  const m = new Map((rows.results || []).map((r) => [String(r.day), Number(r.won)]));
  let s = "";
  for (let i = 6; i >= 0; i--) {
    const w = m.get(dayShift(-i));
    s += w === 1 ? "🟩" : w === 0 ? "🟥" : "⬜";
  }
  return s;
}

async function tgDailyQuestion(env, chatId) {
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  const day = dayKey();
  const row = await tgDailyGet(env, chatId);
  if (row && row.day === day && row.won) {
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.dailyDoneToday + " 🔥 " + Number(row.streak || 0),
      reply_markup: { inline_keyboard: [[{ text: t.rankBtn, callback_data: "rk" }]] }
    });
    return;
  }
  const q = QUIZ[dailyIdx(day)];
  let medalHint = "";
  if (row && String(row.last) === dayShift(-1) && Number(row.streak) >= 1 && Number(row.streak) < 7) {
    medalHint = "\n" + t.dailyMedalLeft + " " + (7 - Number(row.streak));
  }
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: t.dailyToday + " 📅 " + day + medalHint + "\n<code>" + escHtml(q.code) + "</code>",
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [q.opts.map((o, i) => ({ text: o.slice(0, 40), callback_data: `dd:${dailyIdx(day)}:${i}` }))] }
  });
}

async function tgDailyAnswer(env, cq, qid, idx) {
  const chatId = cq.message.chat.id;
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  const day = dayKey();
  const todayIdx = dailyIdx(day);
  await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
  if (qid !== todayIdx) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.dailyOld });
    await tgDailyQuestion(env, chatId);
    return;
  }
  const q = QUIZ[qid];
  if (!q) return;
  const row = await tgDailyGet(env, chatId);
  if (row && row.day === day && row.won) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.dailyDoneToday + " 🔥 " + Number(row.streak || 0) });
    return;
  }
  const from = cq.from || {};
  const who = "tg:" + chatId;
  const name = String(from.username ? "@" + from.username : (from.first_name || "анонім")).replace(/[\r\n<>]/g, "").slice(0, 24);
  const prevBest = Number((row && row.best) || 0);
  const prevTotal = Number((row && row.total) || 0);
  const prevLast = String((row && row.last) || "");
  const prevStreak = Number((row && row.streak) || 0);
  if (idx === q.a) {
    const streak = prevLast === dayShift(-1) ? prevStreak + 1 : 1;
    const best = Math.max(prevBest, streak);
    await Promise.all([
      tgDailyPut(env, chatId, day, 1, day, streak, best, prevTotal + 1),
      streakUpsert(env, who, name, "tg", streak, best, prevTotal + 1),
      tgLogPut(env, chatId, day, 1)
    ]);
    const nb = nextBadgeInfo(streak);
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.dailyRight + " 🔥 " + streak + (badgeFor(streak) ? " " + badgeFor(streak) : "") +
        (nb ? "\n🔹 " + t.dailyNextBadge.replace("{n}", nb.need).replace("{b}", nb.badge) : ""),
      reply_markup: { inline_keyboard: [[{ text: t.rankBtn, callback_data: "rk" }]] }
    });
    if (streak === 3 || streak === 7 || streak === 14 || streak === 30) {
      const congrats = streak === 3 ? t.dailyBronze : streak === 7 ? t.dailyWeek7 : streak === 14 ? t.dailyBadge14 : t.dailyBadge30;
      const shareTxt = t.dailyShareTxt.replace("{b}", badgeFor(streak)).replace("{n}", streak);
      await tgCall(env, "sendMessage", {
        chat_id: chatId,
        text: congrats,
        reply_markup: { inline_keyboard: [[{
          text: t.dailyShareBtn,
          url: "https://t.me/share/url?url=" + encodeURIComponent(SITE_URL + "/#daily") +
            "&text=" + encodeURIComponent(shareTxt)
        }]] }
      });
    }
  } else {
    await Promise.all([
      tgDailyPut(env, chatId, day, 0, prevLast, prevStreak, prevBest, prevTotal),
      streakUpsert(env, who, name, "tg", prevStreak, prevBest, prevTotal),
      tgLogPut(env, chatId, day, 0)
    ]);
    const lostLine = (prevLast === dayShift(-1) && prevStreak > 0)
      ? "\n⚠️ " + t.dailyStreakLost + " 🔥" + prevStreak : "";
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.dailyWrong + " <code>" + escHtml(q.opts[q.a]) + "</code>\n" + t.dailyRetry + lostLine,
      parse_mode: "HTML"
    });
  }
}

async function tgRank(env, chatId, offset = 0) {
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  const cutoff = aliveSince();
  /* Усі незалежні читання — одним заходом, інакше /rank робить 7 послідовних round-trip */
  const [rows, cnt, drow, pl] = await Promise.all([
    env.DB.prepare(
      "SELECT who, name, streak, best, src, updated FROM streaks WHERE streak > 0 AND updated >= ?" +
      " ORDER BY streak DESC, updated ASC LIMIT 10 OFFSET ?"
    ).bind(cutoff, offset).all(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE streak > 0 AND updated >= ?").bind(cutoff).first(),
    env.DB.prepare("SELECT won, day, best, total FROM tg_daily WHERE chat_id = ?").bind(chatId).first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM tg_daily WHERE day = ?").bind(dayKey()).first()
  ]);
  const items = (rows && rows.results) || [];
  const total = Number((cnt && cnt.n) || items.length);
  const plN = Number((pl && pl.n) || 0);
  const doneToday = !!(drow && drow.day === dayKey() && drow.won);
  if (!items.length) {
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.rankEmpty + "\n\ud83d\udcc6 " + (doneToday ? t.rankTodayDone : t.rankTodayOpen) +
        (plN > 0 ? "\n\ud83d\udc65 " + t.rankToday.replace("{n}", plN) : ""),
      parse_mode: "HTML"
    });
    return;
  }
  const medal = offset === 0 ? ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"] : [];
  const me = "tg:" + chatId;
  let body = t.rankTitle + (offset ? " \u00b7 " + (offset + 1) + "\u2013" + (offset + items.length) : "") + "\n";
  items.forEach((r, i) => {
    const line = (medal[i] || String(offset + i + 1) + ".") + " " + escHtml(r.name || "???") +
      (r.src === "tg" ? " \ud83e\udd16" : " \ud83d\udcbb") + " \u2014 \ud83d\udd25" + Number(r.streak) +
      (badgeFor(r.best) ? " " + badgeFor(r.best) : "");
    body += (r.who === me ? "<b>" + line + " \u2b05\ufe0f</b>" : line) + "\n";
  });
  const own = items.findIndex((r) => r.who === me);
  if (own < 0) {
    const mine = await env.DB.prepare("SELECT streak FROM streaks WHERE who = ? AND streak > 0 AND updated >= ?").bind(me, cutoff).first();
    body += "\n" + t.rankTotal + " " + total +
      " \u00b7 " + (mine && mine.streak > 0 ? "\ud83d\udd25" + mine.streak : "/daily");
    if (mine && Number(mine.streak) > 0) {
      const gap = Number(items[0].streak) - Number(mine.streak);
      if (offset === 0 && gap > 0) body += "\n\ud83d\udcc8 " + t.rankGap + " \ud83d\udd25" + gap;
      const ahead = await env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE streak > ? AND updated >= ?").bind(Number(mine.streak), cutoff).first();
      body += "\n\ud83c\udfaf " + t.rankPlace + " " + (Number((ahead && ahead.n) || 0) + 1) + " / " + total;
    }
  }
  /* Чи закрита сьогодняшня дата — рядок прямо під топом + особистий рекорд + стріч тижня */
  body += "\n\ud83d\udcc6 " + (doneToday ? t.rankTodayDone : t.rankTodayOpen);
  if (plN > 0) body += "\n\ud83d\udc65 " + t.rankToday.replace("{n}", plN);
  if (drow && Number(drow.total) > 0) {
    body += "\n\ud83d\udcca " + t.rankRecord + " \ud83d\udd25" + Number(drow.best) + " \u00b7 \u2705 " + Number(drow.total);
    body += "\n\ud83d\uddd3 " + t.rankHistory + " " + (await tgWeekStrip(env, chatId));
  }
  body += "\n" + t.rankLegend;
  const nav = [];
  if (offset > 0) nav.push({ text: "\u2b05\ufe0f", callback_data: "rk:" + Math.max(0, offset - 10) });
  /* обробчик клампить offset до 40 — кнопка далі вести некуди */
  if (offset + 10 < total && offset < 40) nav.push({ text: "\u27a1\ufe0f", callback_data: "rk:" + (offset + 10) });
  await tgCall(env, "sendMessage", {
    chat_id: chatId, text: body, parse_mode: "HTML",
    reply_markup: nav.length ? { inline_keyboard: [nav] } : undefined
  });
}

/* ---------- допоміжне ---------- */

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const stripPrefix = (code) => code.startsWith(PREFIX) ? code.slice(PREFIX.length) : code;

const fromB64url = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers }
  });

const now = () => Math.floor(Date.now() / 1000);

/* ---------- паролі ---------- */

async function derive(password, saltBytes, iterations = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" }, key, 256
  );
  return b64url(bits);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt);
  return `pbkdf2$${PBKDF2_ITER}$${b64url(salt)}$${hash}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1000) return false;
  const hash = await derive(password, fromB64url(parts[2]), iterations);
  return timingSafeEqual(hash, parts[3]);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------- сесійна cookie (підпис HMAC, без таблиці сесій) ---------- */

async function key(env) {
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET is not set");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function makeToken(env, handle) {
  const exp = now() + SESSION_TTL;
  const body = `${handle}.${exp}`;
  const sig = b64url(await crypto.subtle.sign("HMAC", await key(env), new TextEncoder().encode(body)));
  return `${body}.${sig}`;
}

async function readToken(env, token) {
  /* хендл може містити крапки (HANDLE_RE), тож межі полів шукаємо справа:
     інакше для "jo.hn" токен розпався б на 4 частини й сесія мерла б мовчки */
  const t = String(token || "");
  const i = t.lastIndexOf(".");
  const j = i < 0 ? -1 : t.lastIndexOf(".", i - 1);
  if (j < 0) return null;
  const handle = t.slice(0, j), exp = t.slice(j + 1, i), sig = t.slice(i + 1);
  if (!HANDLE_RE.test(handle)) return null;
  if (!/^\d+$/.test(exp) || Number(exp) < now()) return null;
  let good = false;
  try {
    good = await crypto.subtle.verify("HMAC", await key(env), fromB64url(sig),
      new TextEncoder().encode(`${handle}.${exp}`));
  } catch (e) { return null; }
  return good ? handle : null;
}

/* SameSite=None: сайт живе на pages.dev, а цей API — на workers.dev, тобто інший сайт.
   З Lax браузер не доносив би cookie на запити, і вхід не працював би взагалі. */
function cookieSet(token) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_TTL}`;
}
const cookieClear = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;

/* ---------- ліміт спроб (в межах ізоляту) ---------- */

const attempts = new Map();
function tooMany(ip, limit, windowSec) {
  const t = now();
  const rec = attempts.get(ip);
  if (!rec || rec.reset < t) { attempts.set(ip, { n: 1, reset: t + windowSec }); return false; }
  rec.n += 1;
  if (attempts.size > 50000) attempts.clear();
  return rec.n > limit;
}

/* ---------- запити ---------- */

class TooBig extends Error {}

async function readBody(request, maxBytes) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > maxBytes) throw new TooBig();
  const text = await request.text();
  if (text.length > maxBytes) throw new TooBig();
  try { return JSON.parse(text); } catch { return null; }
}

/* Текст запиту без JSON-розбору: сейв приходить як уже готовий JSON-рядок і
   зберігається дослівно, щоб браузер віддав Exactly те саме, що поклав. */
async function readText(request, maxBytes) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > maxBytes) throw new TooBig();
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) throw new TooBig();
  return new TextDecoder().decode(buf);
}

/* Схема правиться тут, а не в консолі дашборда: у безкоштовному плані D1
   пишеться лише через зв'язку воркера. Міграції ідемпотентні й стартують
   один раз на ізолят. */
const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS save (
     handle TEXT PRIMARY KEY, blob TEXT NOT NULL, at INTEGER NOT NULL, updated INTEGER NOT NULL
   )`,
  "DROP TABLE IF EXISTS save_probe",
  `CREATE TABLE IF NOT EXISTS feedback (
     id INTEGER PRIMARY KEY AUTOINCREMENT, cat TEXT NOT NULL, body TEXT NOT NULL,
     email TEXT NOT NULL DEFAULT '', handle TEXT, lang TEXT NOT NULL DEFAULT 'uk',
     created INTEGER NOT NULL, is_read INTEGER NOT NULL DEFAULT 0
   )`,
  "CREATE INDEX IF NOT EXISTS idx_feedback_new ON feedback (created DESC)",
  "ALTER TABLE feedback ADD COLUMN rating INTEGER",
  "ALTER TABLE feedback ADD COLUMN tgchat INTEGER",
  `CREATE TABLE IF NOT EXISTS tg_draft (
     chat_id INTEGER PRIMARY KEY, cat TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
     stage INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_reply (
     chat_id INTEGER PRIMARY KEY, fid INTEGER NOT NULL, updated INTEGER NOT NULL
   )`,
  "ALTER TABLE feedback ADD COLUMN replied INTEGER NOT NULL DEFAULT 0",
  `CREATE TABLE IF NOT EXISTS tg_lang (
     chat_id INTEGER PRIMARY KEY, lang TEXT NOT NULL, updated INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_quiz (
     chat_id INTEGER PRIMARY KEY, score INTEGER NOT NULL DEFAULT 0,
     streak INTEGER NOT NULL DEFAULT 0, last_q INTEGER NOT NULL DEFAULT -1, updated INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_poll (
     id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL,
     opts TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_poll_vote (
     poll_id INTEGER NOT NULL, chat_id INTEGER NOT NULL, idx INTEGER NOT NULL,
     PRIMARY KEY (poll_id, chat_id)
   )`,
  `CREATE TABLE IF NOT EXISTS tg_thread (
     chat_id INTEGER PRIMARY KEY, fid INTEGER NOT NULL, updated INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_cast (
     id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'draft', created INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tg_sub (
     chat_id INTEGER PRIMARY KEY, off INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS tree_designs (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
     data TEXT NOT NULL, created INTEGER NOT NULL
   )`,
  /* Реліз «бот-платформа 2»: статуси відгуків, фото, швидкі відповіді */
  "ALTER TABLE feedback ADD COLUMN status TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE feedback ADD COLUMN photo TEXT",
  "ALTER TABLE tg_draft ADD COLUMN photo TEXT",
  `CREATE TABLE IF NOT EXISTS tg_quick (
     id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL, created INTEGER NOT NULL
   )`,
  /* Реліз «один бот»: роль при вході (лише чат власника бачить вибір) */
  `CREATE TABLE IF NOT EXISTS tg_role (
     chat_id INTEGER PRIMARY KEY, role TEXT NOT NULL, updated INTEGER NOT NULL
   )`,
  /* Реліз «сезон стриків»: щоденний виклик у боті + спільна дошка сайт↔бот */
  `CREATE TABLE IF NOT EXISTS tg_daily (
     chat_id INTEGER PRIMARY KEY, day TEXT NOT NULL, won INTEGER NOT NULL DEFAULT 0,
     last TEXT NOT NULL DEFAULT '', streak INTEGER NOT NULL DEFAULT 0,
     best INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS streaks (
     who TEXT PRIMARY KEY, name TEXT NOT NULL, src TEXT NOT NULL,
     streak INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0,
     total INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL
   )`,
  /* Історія відповідей по днях — для тижневого стріча в /daily */
  `CREATE TABLE IF NOT EXISTS tg_daily_log (
     chat_id INTEGER NOT NULL, day TEXT NOT NULL, won INTEGER NOT NULL, updated INTEGER NOT NULL,
     PRIMARY KEY (chat_id, day)
   )`,
  `CREATE TABLE IF NOT EXISTS users (
     handle TEXT PRIMARY KEY, name TEXT NOT NULL, pass TEXT NOT NULL,
     created INTEGER NOT NULL, last_seen INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS season (
     handle TEXT NOT NULL, month TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0,
     league INTEGER NOT NULL DEFAULT 0, days INTEGER NOT NULL DEFAULT 0,
     src TEXT NOT NULL DEFAULT '{}', updated INTEGER NOT NULL,
     PRIMARY KEY (handle, month)
   )`,
  `CREATE INDEX IF NOT EXISTS idx_season_rank ON season (month, xp DESC)`,
  `CREATE TABLE IF NOT EXISTS task (
     code TEXT PRIMARY KEY, handle TEXT NOT NULL, name TEXT NOT NULL, title TEXT NOT NULL,
     body TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_task_new ON task (created DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_task_author ON task (handle, created DESC)`,
  /* ghUser читає й пише provider/pid — без цих колонок OAuth-вхід 500-ив
     на будь-якій БД, створеній самим воркером */
  `ALTER TABLE users ADD COLUMN provider TEXT`,
  `ALTER TABLE users ADD COLUMN pid TEXT`
];
let schema = null;
/* batch() у цьому рантаймі не приймає масив рядків, тому міграції йдуть
   по одній через prepare().run() — той самий шлях, що й у решти воркера.
   ALTER на вже наявну колонку — не помилка, а очікуваний повтор. */
function ensureSchema(env) {
  if (!schema) {
    schema = MIGRATIONS.reduce((p, sql) => p.then(async () => {
      try { await env.DB.prepare(sql).run(); }
      catch (e) { if (!/duplicate column/i.test(String((e && e.message) || ""))) throw e; }
    }), Promise.resolve())
      .catch((err) => { schema = null; throw err; });
  }
  return schema;
}

function cleanHandle(raw) {
  const h = String(raw || "").trim().toLowerCase();
  return HANDLE_RE.test(h) ? h : null;
}

function cleanName(raw, fallback) {
  const n = String(raw || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 32);
  return n || fallback;
}

/* ---------- відгуки: адмін і Telegram ---------- */

function isAdmin(env, who) {
  if (!who || !env.ADMIN_HANDLES) return false;
  return env.ADMIN_HANDLES.split(",").map((s) => s.trim()).includes(who);
}

/* Telegram-HTML: без екранування чужий текст зміг би підробити повідомлення
   в чаті власника і зламати розмітку — тому & < > правимо завжди. */
function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function tgCall(env, method, payload, token) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token || env.TG_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (e) {
    console.error(`telegram ${method} failed:`, e && e.message);
    return { ok: false };
  }
}

/* file_id живе лише в межах того бота, що отримав фото, і непередбачуваний
   за розміром. Тому для листа власнику (бот2) розгортаємо file_id основного
   бота в прямий URL: Telegram сам завантажує картинку при відправці.
   URL дійсна година — якраз на момент надсилання. */
async function tgPhotoUrl(env, fileId) {
  if (!fileId || !env.TG_BOT_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fileId)}`);
    const j = await res.json();
    if (j && j.ok && j.result && j.result.file_path) {
      return `https://api.telegram.org/file/bot${env.TG_BOT_TOKEN}/${j.result.file_path}`;
    }
  } catch (e) {
    console.error("getFile failed:", e && e.message);
  }
  return null;
}

/* Фото-лист власнику: спочатку sendPhoto з підписом-кнопками; якщо Telegram
   не віддав картинку (урвався URL, занадто велике) — звичайний текстовий лист. */
async function tgOwnerPhotoLetter(env, chatId, photoFileId, caption, markup, token2) {
  const url = await tgPhotoUrl(env, photoFileId);
  if (url) {
    const r = await tgCall(env, "sendPhoto", {
      chat_id: chatId, photo: url, caption: caption.slice(0, 1024),
      parse_mode: "HTML", reply_markup: markup
    }, token2);
    if (r && r.ok) return r;
  }
  return tgCall(env, "sendMessage", {
    chat_id: chatId, text: caption.slice(0, 4000), parse_mode: "HTML",
    disable_web_page_preview: true, reply_markup: markup
  }, token2);
}

/* Кнопки під листом: п'ять зірочок оцінки + «прочитано» + статусний конвеєр
   (🆕 → 🛠 у роботі → ✅ вирішено, з автоповістом авторові) + «відповісти
   автору» і «🔇 заглушити» (лише якщо автор писав із Telegram — є tgchat)
   + «🗑 видалити» з підтвердженням. Після вибору рядок зірочок замінюється
   на підсумок — повторна оцінка неможлива. */
function fbKeyboard(id, rating, read, tgchat, status) {
  const rows = [];
  if (!rating) {
    rows.push([1, 2, 3, 4, 5].map((n) => ({ text: "⭐" + n, callback_data: `r:${id}:${n}` })));
  } else {
    rows.push([{ text: "Оцінка: " + "⭐".repeat(rating), callback_data: "noop" }]);
  }
  rows.push([{ text: "✅ Прочитано", callback_data: read ? "noop" : `rd:${id}` }]);
  const st = status || "";
  rows.push(["", "work", "done"].map((s) => (s === st
    ? { text: s === "work" ? "🛠 У роботі" : s === "done" ? "✅ Вирішено" : "🆕 Новий", callback_data: "noop" }
    : { text: s === "work" ? "🛠 У роботу" : s === "done" ? "✅ Вирішено" : "🆕 Новий", callback_data: `st:${id}:${s || "new"}` })));
  const tools = [];
  if (tgchat) tools.push({ text: "💬 Відповісти людині", callback_data: `rp:${id}` });
  if (tgchat) tools.push({ text: "🔇 Заглушити", callback_data: `mu:${id}` });
  tools.push({ text: "🗑 Видалити", callback_data: `dl:${id}` });
  rows.push(tools);
  return { inline_keyboard: rows };
}

/* Надіслати готовий текст відповіді автору від імені основного бота,
   позначити відгук отвеченим і підтвердити власнику. Спільно для вільного
   друкованого тексту та кнопки швидкої відповіді. */
async function tgDeliverReply(env, chatId, fid, text) {
  const row = await env.DB.prepare("SELECT tgchat FROM feedback WHERE id = ?").bind(fid).first();
  if (!row || !row.tgchat) {
    await tgCall(env, "sendMessage",
      { chat_id: chatId, text: "Цей автор писав не з Telegram — відповісти неможливо 🤔" },
      env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
    return;
  }
  const rlang = (await tgLangGet(env, row.tgchat)) || "uk";
  const res = await tgCall(env, "sendMessage", {
    chat_id: row.tgchat,
    text: L(rlang).devReply.replace("{text}", text.slice(0, 3900))
  });
  if (res && res.ok) {
    await env.DB.prepare("UPDATE feedback SET replied = 1 WHERE id = ?").bind(fid).run();
  }
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: res && res.ok ? "Відповідь надіслано автору ✅"
      : "Не вдалося надіслати: людина, мабуть, заблокувала бота."
  }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
}

/* Власник пише текст у відповідь — надіслати його людині через основний
   бот (сам туди приходять листи) і підтвердити власнику. */
async function tgOwnerReply(env, chatId, text) {
  const ownerToken = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  if (tooMany("tg2owner:" + chatId, 20, 60)) return;
  const t = await env.DB.prepare("SELECT fid FROM tg_reply WHERE chat_id = ?").bind(chatId).first();
  if (text === "/cancel") {
    if (!t) return;
    await env.DB.prepare("DELETE FROM tg_reply WHERE chat_id = ?").bind(chatId).run();
    await tgCall(env, "sendMessage", { chat_id: chatId, text: "Скасовано 👍" }, ownerToken);
    return;
  }
  if (!t) {
    if (text.startsWith("/")) return;
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: "Спочатку натисни «💬 Відповісти людині» під потрібним листом."
    }, ownerToken);
    return;
  }
  await env.DB.prepare("DELETE FROM tg_reply WHERE chat_id = ?").bind(chatId).run();
  await tgDeliverReply(env, chatId, t.fid, text);
}

/* Швидкі відповіді: збережені власником шаблони. У режимі відповіді
   показуємо їх кнопками, щоб не друкувати одне й те саме щоразу. */
async function tgQuickAll(env) {
  const r = await env.DB.prepare("SELECT id, body FROM tg_quick ORDER BY id DESC LIMIT 12").all();
  return r.results || [];
}

async function tgOwnerQuick(env, chatId, arg) {
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  if (!arg) {
    const items = await tgQuickAll(env);
    if (!items.length) {
      await tgCall(env, "sendMessage", {
        chat_id: chatId,
        text: "Шаблонів ще немає. Додай: /quick Дякую! Фікс уже в дорозі 🙂"
      }, token2);
      return;
    }
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: "⚡ Твої шаблони (натискання видаляє):\n\n" +
        items.map((q) => `${q.id}. ${escHtml(q.body)}`).join("\n\n").slice(0, 3800),
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: items.map((q) => [{ text: `🗑 ${q.id}`, callback_data: `qk:del:${q.id}` }]) }
    }, token2);
    return;
  }
  const body = arg.slice(0, 3000).trim();
  if (body.length < 2) return;
  const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM tg_quick").first();
  if (cnt && cnt.n >= 12) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: "Максимум 12 шаблонів — видали старий кнопкою (/quick)." }, token2);
    return;
  }
  await env.DB.prepare("INSERT INTO tg_quick (body, created) VALUES (?, ?)").bind(body, now()).run();
  await tgCall(env, "sendMessage", { chat_id: chatId, text: `⚡ Шаблон додано: «${body.slice(0, 80)}»` }, token2);
}

/* Зведені цифри відгуків — для /stats і щотижневого дайджесту */
async function fbStats(env) {
  const [total, byCat, unread, week, rows, st] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback").first(),
    env.DB.prepare("SELECT cat, COUNT(*) AS n FROM feedback GROUP BY cat").all(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE is_read = 0").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE created > ?").bind(now() - 7 * 86400).first(),
    env.DB.prepare("SELECT body FROM feedback WHERE cat = 'rating'").all(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM feedback GROUP BY status").all()
  ]);
  let sum = 0, cnt = 0;
  for (const r of (rows && rows.results || [])) {
    const m = /(\d)\/5/.exec(r.body);
    if (m) { sum += Number(m[1]); cnt++; }
  }
  const avg = cnt ? (sum / cnt).toFixed(1) : "—";
  let work = 0, done = 0;
  for (const s of (st && st.results || [])) {
    if (s.status === "work") work = s.n;
    if (s.status === "done") done = s.n;
  }
  const lines = (byCat && byCat.results || []).map((c) => `${FB_CATS[c.cat]} ${c.cat} — ${c.n}`).join("\n");
  return { total: total.n, unread: unread.n, week: week.n, cnt, avg, lines, work, done };
}

async function tgOwnerStats(env, chatId) {
  const [s, st] = await Promise.all([fbStats(env), streakStats(env)]);
  const text =
    `📊 <b>Статистика відгуків</b>\n` +
    `Всього: ${s.total}\n` +
    `Непрочитано: ${s.unread}\n` +
    `За тиждень: ${s.week}\n` +
    `🛠 У роботі: ${s.work} · ✅ Вирішено: ${s.done}\n` +
    `Оцінка сайту: ${s.cnt} разів, середня ${s.avg}/5\n` +
    `🔥 Стрик-сезон: ${st.racers} у гонці, 👑 ${st.crowns}, лідер — ${st.lead}\n` +
    (st.top3.length > 1 ? `🥇 Топ-3: ${st.top3.join(" · ")}\n` : "") +
    "\n" +
    s.lines;
  await tgCall(env, "sendMessage", {
    chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true
  }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
}

/* Cron-дайджест: щопонеділка о 9:00 UTC власник отримує зведення за тиждень */
async function streakStats(env) {
  const cutoff = aliveSince();
  const [c, top, crowns] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE streak > 0 AND updated >= ?").bind(cutoff).first(),
    env.DB.prepare(
      "SELECT name, streak FROM streaks WHERE streak > 0 AND updated >= ? ORDER BY streak DESC, updated ASC LIMIT 3"
    ).bind(cutoff).all(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE best >= 30").first()
  ]);
  const rows = (top && top.results) || [];
  return {
    racers: Number((c && c.n) || 0),
    crowns: Number((crowns && crowns.n) || 0),
    lead: rows.length ? escHtml(String(rows[0].name || "—")) + " 🔥" + Number(rows[0].streak) : "—",
    top3: rows.map((r) => escHtml(String(r.name || "—")) + " 🔥" + Number(r.streak))
  };
}

async function weeklyDigest(env) {
  await ensureSchema(env);
  if (!env.TG_CHAT_ID) return;
  const [s, st] = await Promise.all([fbStats(env), streakStats(env)]);
  await tgCall(env, "sendMessage", {
    chat_id: env.TG_CHAT_ID,
    text:
      `📅 <b>Щотижневий дайджест відгуків</b>\n` +
      `За тиждень: ${s.week}\n` +
      `Всього: ${s.total}\n` +
      `Непрочитано: ${s.unread}\n` +
      `🛠 У роботі: ${s.work} · ✅ Вирішено: ${s.done}\n` +
      `Оцінка сайту: ${s.cnt} разів, середня ${s.avg}/5\n` +
      `🔥 Стрик-сезон: ${st.racers} у гонці, 👑 ${st.crowns}, лідер — ${st.lead}\n` +
    (st.top3.length > 1 ? `🥇 Топ-3: ${st.top3.join(" · ")}\n` : "") +
    "\n" +
      s.lines,
    parse_mode: "HTML", disable_web_page_preview: true
  }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
}

/* Щоденне нагадування про виклик (cron 30 10 * * *): підписникам,
   квіз-гравцям і тим, хто вже грає стрики — хто ще не закрив сьогодні. */
async function dailyReminder(env) {
  await ensureSchema(env);
  if (!env.TG_BOT_TOKEN) return 0;
  const day = dayKey();
  const [rows, done, langs] = await Promise.all([
    env.DB.prepare(
      "SELECT chat_id FROM (SELECT chat_id FROM tg_sub WHERE off = 0 LIMIT 300)" +
      " UNION SELECT chat_id FROM (SELECT chat_id FROM tg_daily LIMIT 300)" +
      " UNION SELECT chat_id FROM (SELECT chat_id FROM tg_quiz LIMIT 300)"
    ).all(),
    env.DB.prepare("SELECT chat_id FROM tg_daily WHERE day = ? AND won = 1").bind(day).all(),
    tgLangMap(env)
  ]);
  const skip = new Set((done.results || []).map((r) => String(r.chat_id)));
  let sent = 0;
  for (const s of (rows.results || [])) {
    if (skip.has(String(s.chat_id))) continue;
    const lang = langs.get(String(s.chat_id)) || "uk";
    const t = L(lang);
    await tgCall(env, "sendMessage", {
      chat_id: s.chat_id,
      text: t.dailyReminder,
      reply_markup: { inline_keyboard: [[{ text: t.menuDaily, callback_data: "mn:dc" }]] }
    });
    sent++;
    if (sent >= 250) break;
  }
  return sent;
}

/* 31.12.2026 — під тим самим щоденним кроном: подяка всій спільноті. */
async function nyeAnnounce(env) {
  await ensureSchema(env);
  if (!env.TG_BOT_TOKEN || dayKey() !== "2026-12-31") return 0;
  const [rows, langs] = await Promise.all([
    env.DB.prepare(
      "SELECT chat_id FROM (SELECT chat_id FROM tg_sub WHERE off = 0 LIMIT 300)" +
      " UNION SELECT chat_id FROM (SELECT chat_id FROM tg_daily LIMIT 300)" +
      " UNION SELECT chat_id FROM (SELECT chat_id FROM tg_quiz LIMIT 300)"
    ).all(),
    tgLangMap(env)
  ]);
  let sent = 0;
  for (const s of (rows.results || [])) {
    const lang = langs.get(String(s.chat_id)) || "uk";
    const t = L(lang);
    await tgCall(env, "sendMessage", { chat_id: s.chat_id, text: t.nyeMsg });
    sent++;
    if (sent >= 250) break;
  }
  return sent;
}
/* Листи власнику з кнопками: спільний рендер для /list, /unread і /search */
const OWNER_LETTER_COLS = "SELECT id, cat, body, handle, lang, created, tgchat, rating, is_read, replied, status, photo FROM feedback";

async function tgOwnerLetters(env, chatId, sql, binds, emptyText) {
  const rows = await env.DB.prepare(sql).bind(...binds).all();
  const items = rows.results || [];
  if (!items.length) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: emptyText }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
    return;
  }
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  for (const r of items) {
    const who = r.handle ? "@" + escHtml(r.handle) : escHtml("анонімно");
    const when = new Date((r.created || 0) * 1000).toISOString().slice(0, 16).replace("T", " ");
    const readMark = r.is_read ? " ✅" : "";
    const repliedMark = r.replied ? " 💬" : "";
    const stMark = r.status === "work" ? " · 🛠" : r.status === "done" ? " · ✅" : "";
    const photoMark = r.photo ? " · 📸" : "";
    const lang = TG_LANGS.includes(r.lang) ? r.lang : "uk";
    const text = `🐍 <b>Відгук python-copier #${r.id}</b>\n${FB_CATS[r.cat] || "•"} ${escHtml(r.cat)} · ${who} · 🌐 ${lang} · 🕒 ${when} UTC${readMark}${repliedMark}${stMark}${photoMark}\n${escHtml(r.body)}`;
    const markup = fbKeyboard(r.id, r.rating || 0, r.is_read ? 1 : 0, r.tgchat, r.status);
    if (r.photo) {
      await tgOwnerPhotoLetter(env, chatId, r.photo, text, markup, token2);
    } else {
      await tgCall(env, "sendMessage", {
        chat_id: chatId, text: text.slice(0, 4000), parse_mode: "HTML",
        disable_web_page_preview: true, reply_markup: markup
      }, token2);
    }
  }
}

/* Останні відгуки для команди /list */
async function tgOwnerList(env, chatId, limit = 5) {
  await tgOwnerLetters(env, chatId, OWNER_LETTER_COLS + " ORDER BY id DESC LIMIT ?", [limit], "Поки що немає відгуків.");
}

/* Непрочитані відгуки для команди /unread */
async function tgOwnerUnread(env, chatId) {
  await tgOwnerLetters(env, chatId, OWNER_LETTER_COLS + " WHERE is_read = 0 ORDER BY id DESC LIMIT ?", [10], "Усе прочитано ✅");
}

/* /search слово — пошук у текстах відгуків і нікнеймах */
async function tgOwnerSearch(env, chatId, q) {
  const like = "%" + q + "%";
  await tgOwnerLetters(env, chatId,
    OWNER_LETTER_COLS + " WHERE body LIKE ? OR handle LIKE ? ORDER BY id DESC LIMIT ?",
    [like, like, 5], `Нічого не знайдено на «${q.slice(0, 60)}» 🤷`);
}

/* /todo — робоча черга: усе непрочитане або в роботі, найстаріше перше */
async function tgOwnerTodo(env, chatId) {
  await tgOwnerLetters(env, chatId,
    OWNER_LETTER_COLS + " WHERE is_read = 0 OR status = 'work' ORDER BY id ASC LIMIT ?",
    [10], "Черга чиста — можна пити каву ☕");
}

/* /done — щойно вирішені (для звітів і скріншотів) */
async function tgOwnerDone(env, chatId) {
  await tgOwnerLetters(env, chatId,
    OWNER_LETTER_COLS + " WHERE status = 'done' ORDER BY id DESC LIMIT ?",
    [5], "Ще нічого не позначено вирішеним 🌱");
}

/* ---------- розсилка новин (власник) ---------- */

/* Аудиторія: усі, хто обирав мову в боті, мінус ті, хто вимкнув новини */
async function tgAudience(env) {
  const r = await env.DB.prepare(
    "SELECT DISTINCT chat_id FROM tg_lang WHERE chat_id NOT IN (SELECT chat_id FROM tg_sub WHERE off = 1)"
  ).all();
  return (r.results || []).map((x) => x.chat_id);
}

/* /broadcast текст — чернетка розсилки з підтвердженням перед відправкою */
async function tgOwnerBroadcast(env, chatId, body) {
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  if (body.length < 3) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: "Формат: /broadcast текст оголошення" }, token2);
    return;
  }
  const aud = await tgAudience(env);
  const ins = await env.DB.prepare(
    "INSERT INTO tg_cast (body, status, created) VALUES (?, 'draft', ?)"
  ).bind(body.slice(0, 3900), now()).run();
  const castId = (ins && ins.meta && ins.meta.last_row_id) || 0;
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: `📢 Надіслати цей текст ${aud.length} людям?\n\n${body.slice(0, 3000)}`,
    reply_markup: { inline_keyboard: [[
      { text: "✅ Надіслати", callback_data: `bc:yes:${castId}` },
      { text: "❌ Скасувати", callback_data: `bc:no:${castId}` }
    ]] }
  }, token2);
}

/* /poll питання | варіант1 | варіант2 — опитування всій аудиторії */
async function tgOwnerPoll(env, chatId, arg) {
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  const parts = arg.split("|").map((s) => s.trim()).filter(Boolean);
  if (parts.length < 3 || parts.length > 7) {
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: "Формат: /poll питання | варіант1 | варіант2 | ...\nПриклад: /poll Який розділ використовуєш найчастіше? | Ігри | Python | Інструменти"
    }, token2);
    return;
  }
  const question = parts[0];
  const opts = parts.slice(1).map((o) => o.slice(0, 60));
  const ins = await env.DB.prepare(
    "INSERT INTO tg_poll (question, opts, closed, created) VALUES (?, ?, 0, ?)"
  ).bind(question.slice(0, 300), JSON.stringify(opts), now()).run();
  const pid = (ins && ins.meta && ins.meta.last_row_id) || 0;
  const aud = await tgAudience(env);
  const markup = { inline_keyboard: [opts.map((o, i) => ({ text: o, callback_data: `pv:${pid}:${i}` }))] };
  let sent = 0;
  for (const cid of aud) {
    const res = await tgCall(env, "sendMessage", {
      chat_id: cid,
      text: `📊 <b>${escHtml(question)}</b>`,
      parse_mode: "HTML",
      reply_markup: markup
    });
    if (res && res.ok) sent++;
  }
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: `📊 Опитування «${question}» надіслано ${sent} з ${aud.length} людей.`,
    reply_markup: { inline_keyboard: [[
      { text: "📊 Результати", callback_data: `pl:res:${pid}` },
      { text: "🏁 Завершити", callback_data: `pl:close:${pid}` }
    ]] }
  }, token2);
}

/* Кнопки власника поза листами: підтвердження розсилки, опитування,
   статусний конвеєр, видалення, глушіння, шаблони. token — бот, яким
   надіслано лист (редагувати markup вміє лише він). */
async function handleOwnerMiscCallback(env, cq, token) {
  const chatId = cq.message && cq.message.chat && cq.message.chat.id;
  const token2 = token || env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  const data = String(cq.data || "");
  const bc = data.match(/^bc:(yes|no):(\d+)$/);
  if (bc) {
    const castId = Number(bc[2]);
    const row = await env.DB.prepare("SELECT body, status FROM tg_cast WHERE id = ?").bind(castId).first();
    if (!row || row.status !== "draft") {
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Уже оброблено" });
      return;
    }
    if (bc[1] === "no") {
      await env.DB.prepare("UPDATE tg_cast SET status = 'cancelled' WHERE id = ?").bind(castId).run();
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Скасовано ❌" });
      return;
    }
    await env.DB.prepare("UPDATE tg_cast SET status = 'sending' WHERE id = ?").bind(castId).run();
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Надсилаю…" });
    const aud = await tgAudience(env);
    let ok = 0;
    for (const cid of aud) {
      const res = await tgCall(env, "sendMessage", {
        chat_id: cid, text: `📢 ${row.body}`.slice(0, 4000), disable_web_page_preview: true
      });
      if (res && res.ok) ok++;
    }
    await env.DB.prepare("UPDATE tg_cast SET status = 'sent' WHERE id = ?").bind(castId).run();
    await tgCall(env, "sendMessage", {
      chat_id: chatId, text: `Розсилку завершено: дійшла до ${ok} з ${aud.length} ✅`
    }, token2);
    return;
  }
  const pl = data.match(/^pl:(res|close):(\d+)$/);
  if (pl) {
    const poll = await env.DB.prepare("SELECT * FROM tg_poll WHERE id = ?").bind(Number(pl[2])).first();
    if (!poll) return;
    if (pl[1] === "close") {
      await env.DB.prepare("UPDATE tg_poll SET closed = 1 WHERE id = ?").bind(poll.id).run();
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Опитування завершено 🏁" });
    } else {
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    }
    await tgCall(env, "sendMessage", { chat_id: chatId, text: await tgPollText(env, poll) }, token2);
    return;
  }
  /* Статусний конвеєр: 🆕/🛠/✅ — автору летить автоповіст його мовою */
  const st = data.match(/^st:(\d+):(new|work|done)$/);
  if (st) {
    const id = Number(st[1]);
    const next = st[2] === "new" ? "" : st[2];
    const row = await env.DB.prepare("SELECT tgchat, body, status, rating FROM feedback WHERE id = ?").bind(id).first();
    if (!row) { await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Не знайдено" }); return; }
    await env.DB.prepare("UPDATE feedback SET status = ?, is_read = 1 WHERE id = ?").bind(next, id).run();
    await tgCall(env, "editMessageReplyMarkup", {
      chat_id: chatId, message_id: cq.message.message_id,
      reply_markup: fbKeyboard(id, (row && row.rating) || 0, 1, row && row.tgchat, next)
    }, token2);
    await tgCall(env, "answerCallbackQuery", {
      callback_query_id: cq.id,
      text: next === "work" ? "Узято в роботу 🛠" : next === "done" ? "Позначено вирішеним ✅" : "Повернуто у «нові» 🆕"
    }, token2);
    if (row.tgchat && row.status !== next) {
      const ulang = (await tgLangGet(env, row.tgchat)) || "uk";
      const ut = L(ulang);
      const brief = String(row.body || "").replace(/\s+/g, " ").slice(0, 60);
      const msg = next === "work" ? ut.notfWork : next === "done" ? ut.notfDone : "";
      if (msg) await tgCall(env, "sendMessage", { chat_id: row.tgchat, text: msg.replace("{b}", brief) });
    }
    return;
  }
  /* Швидка відповідь із шаблону */
  const qs = data.match(/^qs:(\d+):(\d+)$/);
  if (qs) {
    const q = await env.DB.prepare("SELECT body FROM tg_quick WHERE id = ?").bind(Number(qs[2])).first();
    if (!q) { await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Шаблон видалено" }); return; }
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "⚡" });
    await env.DB.prepare("DELETE FROM tg_reply WHERE chat_id = ?").bind(chatId).run();
    await tgDeliverReply(env, chatId, Number(qs[1]), q.body);
    return;
  }
  /* Видалення — з підтвердженням, бо відгуки не відновити */
  const dl = data.match(/^dl:(\d+)$/);
  if (dl) {
    const id = Number(dl[1]);
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: `Точно видалити відгук #${id} без сліду?`,
      reply_markup: { inline_keyboard: [[
        { text: "🗑 Так, видалити", callback_data: `dly:${id}` },
        { text: "↩️ Ні", callback_data: "noop" }
      ]] }
    }, token2);
    return;
  }
  const dly = data.match(/^dly:(\d+)$/);
  if (dly) {
    const id = Number(dly[1]);
    await env.DB.prepare("DELETE FROM feedback WHERE id = ?").bind(id).run();
    await env.DB.prepare("DELETE FROM tg_thread WHERE fid = ?").bind(id).run();
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Видалено 🗑" });
    await tgCall(env, "editMessageReplyMarkup", {
      chat_id: chatId, message_id: cq.message.message_id,
      reply_markup: { inline_keyboard: [[{ text: `🗑 Відгук #${id} видалено`, callback_data: "noop" }]] }
    }, token2);
    return;
  }
  /* 🔇 — вимкнути людині розсилки (вона й далі може писати відгуки) */
  const mu = data.match(/^mu:(\d+)$/);
  if (mu) {
    const row = await env.DB.prepare("SELECT tgchat FROM feedback WHERE id = ?").bind(Number(mu[1])).first();
    if (!row || !row.tgchat) {
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Автор не з Telegram", show_alert: true });
      return;
    }
    await env.DB.prepare(
      "INSERT INTO tg_sub (chat_id, off) VALUES (?, 1) ON CONFLICT(chat_id) DO UPDATE SET off = 1"
    ).bind(row.tgchat).run();
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Заглушено 🔇" }, token2);
    return;
  }
  /* видалення шаблону зі списку /quick */
  const qk = data.match(/^qk:del:(\d+)$/);
  if (qk) {
    await env.DB.prepare("DELETE FROM tg_quick WHERE id = ?").bind(Number(qk[1])).run();
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Шаблон видалено 🗑" });
    await tgCall(env, "editMessageReplyMarkup",
      { chat_id: chatId, message_id: cq.message.message_id, reply_markup: undefined }, token2);
  }
}

/* /export — останні 200 відгуків у CSV, шматками під ліміт Telegram */
async function tgOwnerExport(env, chatId) {
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  const rows = await env.DB.prepare(
    "SELECT id, cat, lang, handle, email, body, created, is_read, replied FROM feedback ORDER BY id DESC LIMIT 200"
  ).all();
  const items = rows.results || [];
  if (!items.length) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: "Експортувати поки нічого." }, token2);
    return;
  }
  const csvEsc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;
  let out = "id,cat,lang,handle,email,created_utc,read,replied,body\n";
  for (const r of items) {
    out += [r.id, csvEsc(r.cat), csvEsc(r.lang), csvEsc(r.handle), csvEsc(r.email),
      new Date((r.created || 0) * 1000).toISOString().slice(0, 16), r.is_read, r.replied, csvEsc(r.body)].join(",") + "\n";
  }
  let n = 0;
  for (let i = 0; i < out.length && n < 3; i += 3900) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: out.slice(i, i + 3900) }, token2);
    n++;
  }
  await tgCall(env, "sendMessage", { chat_id: chatId, text: `📦 Експорт: ${items.length} рядків.` }, token2);
}

async function tgSend(env, html, markup) {
  return tgCall(env, "sendMessage", {
    chat_id: env.TG_CHAT_ID,
    text: html.slice(0, 4000),
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: markup
  }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
}

/* Натискання кнопок «⭐n», «Прочитано» і «Відповісти» — спільне для /tg
   (листи від застосунку, бот1) і /tg2 (листи з Telegram, бот2). Токен той
   самий, що надіслав лист: Telegram дозволяє редагувати markup лише своєму
   боту. mode — токен бота, який пише власнику в підказках. */
async function handleFbCallback(env, cq, token) {
  const chatId = cq.message && cq.message.chat && cq.message.chat.id;
  const mid = cq.message.message_id;
  const data = String(cq.data || "");
  const rate = data.match(/^r:(\d+):([1-5])$/);
  const read = data.match(/^rd:(\d+)$/);
  const reply = data.match(/^rp:(\d+)$/);
  if (rate) {
    const id = Number(rate[1]);
    const n = Number(rate[2]);
    const res = await env.DB.prepare(
      "UPDATE feedback SET rating = ? WHERE id = ? AND rating IS NULL"
    ).bind(n, id).run();
    const row = await env.DB.prepare("SELECT is_read, tgchat, status FROM feedback WHERE id = ?").bind(id).first();
    if (res && res.meta && res.meta.changes > 0) {
      await tgCall(env, "editMessageReplyMarkup",
        { chat_id: chatId, message_id: mid, reply_markup: fbKeyboard(id, n, row ? row.is_read : 0, row && row.tgchat, row && row.status) }, token);
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Дякую за оцінку!" }, token);
    } else {
      await tgCall(env, "answerCallbackQuery",
        { callback_query_id: cq.id, text: "Цей відгук уже оцінено", show_alert: true }, token);
    }
  } else if (read) {
    const id = Number(read[1]);
    await env.DB.prepare("UPDATE feedback SET is_read = 1 WHERE id = ?").bind(id).run();
    const row = await env.DB.prepare("SELECT rating, tgchat, status FROM feedback WHERE id = ?").bind(id).first();
    await tgCall(env, "editMessageReplyMarkup",
      { chat_id: chatId, message_id: mid, reply_markup: fbKeyboard(id, (row && row.rating) || 0, 1, row && row.tgchat, row && row.status) }, token);
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Позначено прочитаним" }, token);
  } else if (reply) {
    const id = Number(reply[1]);
    const row = await env.DB.prepare("SELECT tgchat FROM feedback WHERE id = ?").bind(id).first();
    if (!row || !row.tgchat) {
      await tgCall(env, "answerCallbackQuery",
        { callback_query_id: cq.id, text: "Цей автор писав не з Telegram — відповісти неможливо", show_alert: true }, token);
      return;
    }
    await env.DB.prepare(
      "INSERT INTO tg_reply (chat_id, fid, updated) VALUES (?, ?, ?)" +
      " ON CONFLICT(chat_id) DO UPDATE SET fid = excluded.fid, updated = excluded.updated"
    ).bind(chatId, id, now()).run();
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Режим відповіді" }, token);
    /* Швидкі шаблони — кнопкою, власний текст — звичайним повідомленням */
    const quicks = await tgQuickAll(env);
    const kb = quicks.map((q) => [{ text: q.body.slice(0, 40), callback_data: `qs:${id}:${q.id}` }]);
    kb.push([{ text: "✍️ Написати свій текст", callback_data: "noop" }]);
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: quicks.length
        ? "Обери швидку відповідь 👇 або просто напиши свій текст.\nСкасувати — /cancel"
        : "Напиши текст відповіді — я надішлю його автору в основний бот.\nСкасувати — /cancel",
      reply_markup: quicks.length ? { inline_keyboard: kb } : undefined
    }, token);
  }
}

/* Анкета в Telegram — ті самі питання, що й у Google Формі та у
   застосунку: тип відгуку → текст → email (необов'язково). Чернетку
   тримаємо в tg_draft: stage 1 — чекаємо текст, stage 2 — чекаємо email. */
const FB_DRAFT_TTL = 86400;

async function tgLangGet(env, chatId) {
  const r = await env.DB.prepare("SELECT lang FROM tg_lang WHERE chat_id = ?").bind(chatId).first();
  return r && TG_LANGS.includes(r.lang) ? r.lang : null;
}

/* Мови всіх чатів одним запитом — для масових розсилок (cron),
   де tgLangGet по чату давав би +1 round-trip на кожного. */
async function tgLangMap(env) {
  const rows = await env.DB.prepare("SELECT chat_id, lang FROM tg_lang").all();
  const m = new Map();
  for (const r of (rows && rows.results) || []) {
    if (TG_LANGS.includes(r.lang)) m.set(String(r.chat_id), r.lang);
  }
  return m;
}

async function tgLangSet(env, chatId, lang) {
  await env.DB.prepare(
    "INSERT INTO tg_lang (chat_id, lang, updated) VALUES (?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET lang = excluded.lang, updated = excluded.updated"
  ).bind(chatId, lang, now()).run();
}

/* Роль у чаті: "admin" — консоль власника, "user" — звичайне меню.
   Питати й перемикати можна лише чату власника (TG_CHAT_ID). */
async function tgRoleGet(env, chatId) {
  const r = await env.DB.prepare("SELECT role FROM tg_role WHERE chat_id = ?").bind(chatId).first();
  return r && (r.role === "admin" || r.role === "user") ? r.role : null;
}

async function tgRoleSet(env, chatId, role) {
  await env.DB.prepare(
    "INSERT INTO tg_role (chat_id, role, updated) VALUES (?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET role = excluded.role, updated = excluded.updated"
  ).bind(chatId, role, now()).run();
}

function fbLangKeyboard() {
  return { inline_keyboard: [[
    { text: "🇺🇦 Українська", callback_data: "lg:uk" },
    { text: "🇬🇧 English", callback_data: "lg:en" },
    { text: "🇹🇷 Türkçe", callback_data: "lg:tr" }
  ]] };
}

async function tgAskLang(env, chatId) {
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: TG_L.uk.langAsk + "\nChoose your language / Dilini seç",
    reply_markup: fbLangKeyboard()
  });
}

function fbCatKeyboard(t) {
  return { inline_keyboard: [
    [
      { text: t.catBug, callback_data: "fc:bug" },
      { text: t.catIdea, callback_data: "fc:idea" },
      { text: t.catThanks, callback_data: "fc:thanks" }
    ],
    /* Питання розробнику — намагається відповісти на наступному ж листуванні;
       оцінка сайту — як питання «Оціни сайт загалом» у Google Формі. */
    [
      { text: t.catQuestion, callback_data: "fc:question" },
      { text: t.catRating, callback_data: "fc:rating" }
    ],
    [
      { text: t.myFb, callback_data: "my" },
      { text: t.langBtn, callback_data: "lang" }
    ]
  ] };
}

function fbScaleKeyboard() {
  return { inline_keyboard: [
    [1, 2, 3, 4, 5].map((n) => ({ text: String(n), callback_data: `fr:${n}` }))
  ] };
}

async function tgAskCats(env, chatId) {
  const lang = await tgLangGet(env, chatId);
  if (!lang) { await tgAskLang(env, chatId); return; }
  const t = L(lang);
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: t.catsTitle,
    reply_markup: fbCatKeyboard(t)
  });
}

/* «📮 Мої відгуки»: останні 5 листів людини зі статусом відповіді,
   бейджами досягнень і кнопкою «💬 Відповісти» під відповідженими листами. */
async function tgMyFeedback(env, chatId) {
  /* Усі п'ять читань незалежні — одним пакетом замість п'ять послідовних */
  const [langRow, rows, cntAll, cntRate, qz] = await Promise.all([
    tgLangGet(env, chatId),
    env.DB.prepare(
      "SELECT id, cat, body, is_read, replied, created, status FROM feedback WHERE tgchat = ? ORDER BY id DESC LIMIT 5"
    ).bind(chatId).all(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE tgchat = ?").bind(chatId).first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE tgchat = ? AND cat = 'rating'").bind(chatId).first(),
    tgQuizRow(env, chatId)
  ]);
  const lang = langRow || "uk";
  const t = L(lang);
  const items = rows.results || [];
  if (!items.length) {
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.myNone });
    return;
  }
  const badges = [];
  if ((cntAll && cntAll.n) >= 1) badges.push("🌱");
  if ((cntAll && cntAll.n) >= 5) badges.push("💬");
  if ((cntRate && cntRate.n) >= 1) badges.push("⭐");
  if (qz && qz.score >= 10) badges.push("🧠");
  if (qz && qz.streak >= 3) badges.push("🔥");
  const lines = items.map((r) => {
    const when = new Date((r.created || 0) * 1000).toISOString().slice(0, 10);
    const st = r.status === "done" ? t.stDone
      : r.status === "work" ? t.stWork
      : (r.replied ? t.stReplied : (r.is_read ? t.stRead : t.stSent));
    return `${FB_CATS[r.cat] || "•"} ${when} — ${st}\n${escHtml(String(r.body).slice(0, 120))}`;
  });
  const replyRows = items.filter((r) => r.replied).map((r) => [{
    text: `${t.thReply} · ${new Date((r.created || 0) * 1000).toISOString().slice(0, 10)}`,
    callback_data: `th:${r.id}`
  }]);
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: `${t.myTitle}${badges.length ? " " + badges.join(" ") : ""}\n\n${lines.join("\n\n")}`.slice(0, 4000),
    parse_mode: "HTML", disable_web_page_preview: true,
    reply_markup: replyRows.length ? { inline_keyboard: replyRows } : undefined
  });
}

/* ---------- головне меню бота ---------- */

async function tgSubOff(env, chatId) {
  const r = await env.DB.prepare("SELECT off FROM tg_sub WHERE chat_id = ?").bind(chatId).first();
  return r && r.off ? 1 : 0;
}

async function tgSubToggle(env, chatId) {
  const off = (await tgSubOff(env, chatId)) ? 0 : 1;
  await env.DB.prepare(
    "INSERT INTO tg_sub (chat_id, off) VALUES (?, ?) ON CONFLICT(chat_id) DO UPDATE SET off = excluded.off"
  ).bind(chatId, off).run();
  return off;
}

function tgMenuKeyboard(t, off) {
  return { inline_keyboard: [
    [{ text: t.menuFb, callback_data: "mn:fb" }, { text: t.menuQuiz, callback_data: "mn:qz" }],
    [{ text: t.menuDaily, callback_data: "mn:dc" }, { text: t.rankBtn, callback_data: "rk" }],
    [{ text: t.myFb, callback_data: "mn:my" }, { text: t.langBtn, callback_data: "mn:lg" }],
    [{ text: off ? t.menuNewsOff : t.menuNewsOn, callback_data: "mn:sub" }]
  ] };
}

/* /start і /menu: спочатку мова, потім велике меню замість прямої анкети */
async function tgStartMenu(env, chatId) {
  const lang = await tgLangGet(env, chatId);
  if (!lang) { await tgAskLang(env, chatId); return; }
  const t = L(lang);
  const off = await tgSubOff(env, chatId);
  const kb = tgMenuKeyboard(t, off);
  if (env.TG_CHAT_ID && String(chatId) === String(env.TG_CHAT_ID)) {
    const role = await tgRoleGet(env, chatId);
    kb.inline_keyboard.push(role === "admin"
      ? [{ text: "🛡 Адмін-режим увімкнено — /help", callback_data: "noop" },
         { text: "👤 Стати користувачем", callback_data: "rl:user" }]
      : [{ text: "🛡 Увійти як Адмін", callback_data: "rl:admin" }]);
  }
  await tgCall(env, "sendMessage", {
    chat_id: chatId, text: t.menuTitle, reply_markup: kb
  });
}

/* Вибір ролі перед входом — тільки для чату власника */
async function tgAskRole(env, chatId) {
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: "🐍 Цей чат — чат власника. Перед входом обери роль:\n\n" +
      "🛡 Адмін — консоль відгуків: листи, /todo, /stats, відповіді авторам, шаблони, розсилки\n" +
      "👤 Користувач — звичайне меню: анкета, квіз, «Мої відгуки»",
    reply_markup: { inline_keyboard: [[
      { text: "👤 Простий користувач", callback_data: "rl:user" },
      { text: "🛡 Адмін", callback_data: "rl:admin" }
    ]] }
  }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
}

async function tgOwnerStart(env, chatId) {
  const role = await tgRoleGet(env, chatId);
  if (role) await tgStartMenu(env, chatId);
  else await tgAskRole(env, chatId);
}

/* ---------- Python-квіз ---------- */

async function tgQuizRow(env, chatId) {
  return env.DB.prepare("SELECT score, streak, last_q FROM tg_quiz WHERE chat_id = ?").bind(chatId).first();
}

async function tgQuizPut(env, chatId, score, streak, lastQ) {
  await env.DB.prepare(
    "INSERT INTO tg_quiz (chat_id, score, streak, last_q, updated) VALUES (?, ?, ?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET score = excluded.score, streak = excluded.streak," +
    " last_q = excluded.last_q, updated = excluded.updated"
  ).bind(chatId, score, streak, lastQ, now()).run();
}

async function tgQuizAsk(env, chatId) {
  const lang = await tgLangGet(env, chatId);
  if (!lang) { await tgAskLang(env, chatId); return; }
  const t = L(lang);
  const prev = await tgQuizRow(env, chatId);
  let qid = Math.floor(Math.random() * QUIZ.length);
  if (prev && prev.last_q === qid) qid = (qid + 1) % QUIZ.length;
  const q = QUIZ[qid];
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: `${t.quizTitle}\n<code>${escHtml(q.code)}</code>`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: q.opts.map((o, i) => [{ text: o.slice(0, 60), callback_data: `qz:${qid}:${i}` }]) }
  });
  await tgQuizPut(env, chatId, prev ? prev.score : 0, prev ? prev.streak : 0, qid);
}

async function tgQuizAnswer(env, cq, qid, idx) {
  const chatId = cq.message.chat.id;
  const t = L((await tgLangGet(env, chatId)) || "uk");
  const q = QUIZ[qid];
  if (!q) return;
  const prev = (await tgQuizRow(env, chatId)) || { score: 0, streak: 0, last_q: qid };
  /* Питання вже змінили — клік по старій кнопці ігноруємо */
  if (prev.last_q !== qid) {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "…" });
    return;
  }
  const ok = idx === q.a;
  const score = ok ? prev.score + 1 : prev.score;
  const streak = ok ? prev.streak + 1 : 0;
  await tgQuizPut(env, chatId, score, streak, -1);
  await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: ok ? "✅" : "❌" });
  await tgCall(env, "editMessageText", {
    chat_id: chatId, message_id: cq.message.message_id,
    text: `${t.quizTitle}\n<code>${escHtml(q.code)}</code>\n\n` +
      (ok ? t.quizCorrect : t.quizWrong.replace("{x}", "<code>" + escHtml(q.opts[q.a]) + "</code>")),
    parse_mode: "HTML"
  });
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text: t.quizScoreMsg.replace("{s}", String(score)).replace("{st}", String(streak)),
    reply_markup: { inline_keyboard: [[
      { text: t.quizNext, callback_data: "qz:next" },
      { text: t.quizScoreBtn, callback_data: "qz:score" }
    ]] }
  });
}

async function tgQuizScore(env, chatId, cqId) {
  const t = L((await tgLangGet(env, chatId)) || "uk");
  const prev = (await tgQuizRow(env, chatId)) || { score: 0, streak: 0 };
  await tgCall(env, "answerCallbackQuery", {
    callback_query_id: cqId,
    text: t.quizScoreMsg.replace("{s}", String(prev.score)).replace("{st}", String(prev.streak))
  });
}

/* ---------- опитування: голос людини ---------- */

async function tgPollText(env, poll) {
  const votes = await env.DB.prepare(
    "SELECT idx, COUNT(*) AS n FROM tg_poll_vote WHERE poll_id = ? GROUP BY idx"
  ).bind(poll.id).all();
  const counts = {};
  let total = 0;
  for (const v of (votes.results || [])) { counts[v.idx] = v.n; total += v.n; }
  const opts = JSON.parse(poll.opts);
  const lines = opts.map((o, i) => {
    const n = counts[i] || 0;
    const pct = total ? Math.round((n * 100) / total) : 0;
    return `${escHtml(String(o))} — ${n} (${pct}%)`;
  });
  return `📊 <b>${escHtml(poll.question)}</b>\n\n${lines.join("\n")}\n👥 ${total}`;
}

async function tgPollVote(env, cq, pid, idx) {
  const chatId = cq.message.chat.id;
  const t = L((await tgLangGet(env, chatId)) || "uk");
  const poll = await env.DB.prepare("SELECT * FROM tg_poll WHERE id = ?").bind(pid).first();
  if (!poll) return;
  let opts = [];
  try { opts = JSON.parse(poll.opts || "[]"); } catch (e) { opts = []; }
  if (!Number.isInteger(idx) || idx < 0 || idx >= opts.length) return;
  if (poll.closed) {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: t.pollClosedMsg });
    return;
  }
  await env.DB.prepare(
    "INSERT INTO tg_poll_vote (poll_id, chat_id, idx) VALUES (?, ?, ?)" +
    " ON CONFLICT(poll_id, chat_id) DO UPDATE SET idx = excluded.idx"
  ).bind(pid, chatId, idx).run();
  await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: t.pollVoted });
  await tgCall(env, "sendMessage", {
    chat_id: chatId, text: await tgPollText(env, poll),
    parse_mode: "HTML", disable_web_page_preview: true
  });
}

/* ---------- діалог: відповідь людини розробнику ---------- */

async function tgThreadSet(env, chatId, fid) {
  await env.DB.prepare(
    "INSERT INTO tg_thread (chat_id, fid, updated) VALUES (?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET fid = excluded.fid, updated = excluded.updated"
  ).bind(chatId, fid, now()).run();
}

async function tgThreadGet(env, chatId) {
  return env.DB.prepare("SELECT fid FROM tg_thread WHERE chat_id = ?").bind(chatId).first();
}

/* Текст людини у відкритому діалозі — переслати власнику його ботом */
async function tgThreadSend(env, from, chatId, text) {
  const t = L((await tgLangGet(env, chatId)) || "uk");
  const th = await tgThreadGet(env, chatId);
  if (!th) return false;
  await env.DB.prepare("DELETE FROM tg_thread WHERE chat_id = ?").bind(chatId).run();
  const who = from.username ? "@" + escHtml(from.username) : escHtml(from.first_name || "анонімно");
  if (env.TG_CHAT_ID) {
    await tgCall(env, "sendMessage", {
      chat_id: env.TG_CHAT_ID,
      text: `↩️ <b>Відповідь людини (відгук #${th.fid})</b>\n${who}:\n${escHtml(text.slice(0, FB_MAX))}`.slice(0, 4000),
      parse_mode: "HTML", disable_web_page_preview: true
    }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
  }
  await tgCall(env, "sendMessage", { chat_id: chatId, text: t.thSent });
  return true;
}

async function tgDraftGet(env, chatId) {
  const d = await env.DB.prepare("SELECT * FROM tg_draft WHERE chat_id = ?").bind(chatId).first();
  if (!d) return null;
  if (now() - d.updated > FB_DRAFT_TTL) {
    await env.DB.prepare("DELETE FROM tg_draft WHERE chat_id = ?").bind(chatId).run();
    return null;
  }
  return d;
}

async function tgDraftPut(env, chatId, cat, body, stage, photo, clearPhoto) {
  const ph = photo === undefined ? null : photo;
  await env.DB.prepare(
    "INSERT INTO tg_draft (chat_id, cat, body, stage, updated, photo) VALUES (?, ?, ?, ?, ?, ?)" +
    " ON CONFLICT(chat_id) DO UPDATE SET cat = excluded.cat, body = excluded.body," +
    " stage = excluded.stage, updated = excluded.updated," +
    " photo = " + (clearPhoto ? "NULL" : "COALESCE(excluded.photo, tg_draft.photo)")
  ).bind(chatId, cat, body, stage, now(), ph).run();
}

/* Готовий відгук: зберегти як із застосунку, подякувати людині й
   показати власнику його особистим ботом з кнопками оцінки. ownerExtra —
   підказка власнику (наприклад, «відповіси автору?»). */
async function tgFinalize(env, from, chatId, cat, body, email, ownerExtra, lang = "uk", photo = null) {
  await env.DB.prepare("DELETE FROM tg_draft WHERE chat_id = ?").bind(chatId).run();
  const langTag = TG_LANGS.includes(lang) ? lang : "uk";
  const ins = await env.DB.prepare(
    "INSERT INTO feedback (cat, body, email, handle, lang, created, tgchat, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(cat, body, email, from.username || null, langTag, now(), chatId, photo).run();
  const fid = (ins && ins.meta && ins.meta.last_row_id) || 0;
  await tgCall(env, "sendMessage",
    { chat_id: chatId, text: L(langTag).sent });
  if (!env.TG_CHAT_ID) return;
  const who = from.username ? "@" + escHtml(from.username) : escHtml(from.first_name || "анонімно");
  const when = new Date().toISOString().slice(0, 16).replace("T", " ");
  const mailLine = email ? `✉️ ${escHtml(email)}\n` : "";
  const extra = ownerExtra ? `\n${ownerExtra}` : "";
  const token2 = env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN;
  const html = `🐍 <b>Відгук python-copier #${fid}</b>\n${FB_CATS[cat] || "•"} ${escHtml(cat)} · ${who} · 🌐 ${langTag} · 🕒 ${when} UTC${photo ? " · 📸" : ""}\n${mailLine}${escHtml(body)}${extra}`;
  const markup = fbKeyboard(fid, 0, 0, chatId, "");
  /* Фото — окремим листом-картинкою: caption Telegram обмежує 1024 символами,
     тому повний текст відгуку лишається під картинкою звичайним повідомленням. */
  if (photo) await tgOwnerPhotoLetter(env, env.TG_CHAT_ID, photo, `📸 <b>Скріншот до відгуку #${fid}</b>\n${escHtml(body)}`, undefined, token2);
  const res = await tgCall(env, "sendMessage", {
    chat_id: env.TG_CHAT_ID,
    text: html.slice(0, 4000),
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: markup
  }, token2);
  /* Якщо власник ще не натискав /start у особистого бота — лист не дійде. */
  if (!res || !res.ok) console.error("owner delivery failed for feedback", fid);
}

/* Оцінка сайту: записуємо чернетку (stage 3) та питаємо причину —
   1–3: «чому так і чого не вистачило», 4–5: «що сподобалось». */
async function tgRateSite(env, chatId, mid, n, cqId) {
  const t = L((await tgLangGet(env, chatId)) || "uk");
  const stars = "⭐".repeat(n);
  await tgDraftPut(env, chatId, "rating", String(n), 3, null, true);
  await tgCall(env, "editMessageReplyMarkup", {
    chat_id: chatId, message_id: mid,
    reply_markup: { inline_keyboard: [[{ text: t.yourRate.replace("{stars}", stars).replace("{n}", String(n)), callback_data: "noop" }]] }
  });
  await tgCall(env, "answerCallbackQuery", { callback_query_id: cqId, text: t.thanks });
  await tgCall(env, "sendMessage", { chat_id: chatId, text: n <= 3 ? t.rateLow : t.rateHigh });
}

/* Натискання кнопок анкети в будь-якого чату: вибір типу, оцінка сайту
   або «без email». */
async function handleFbFormCallback(env, cq) {
  const chatId = cq.message && cq.message.chat && cq.message.chat.id;
  if (chatId === undefined || chatId === null) return;
  const data = String(cq.data || "");
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  const lg = data.match(/^lg:(uk|en|tr)$/);
  if (lg) {
    await tgLangSet(env, chatId, lg[1]);
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "OK!" });
    const nt = L(lg[1]);
    await tgCall(env, "sendMessage", {
      chat_id: chatId, text: nt.catsTitle, reply_markup: fbCatKeyboard(nt)
    });
    return;
  }
  if (data === "lang") {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    await tgAskLang(env, chatId);
    return;
  }
  if (data === "my") {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    await tgMyFeedback(env, chatId);
    return;
  }
  /* Кнопки головного меню */
  const mn = data.match(/^mn:(fb|qz|dc|my|lg|sub)$/);
  if (mn) {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    if (mn[1] === "fb") { await tgAskCats(env, chatId); return; }
    if (mn[1] === "qz") { await tgQuizAsk(env, chatId); return; }
    if (mn[1] === "dc") { await tgDailyQuestion(env, chatId); return; }
    if (mn[1] === "my") { await tgMyFeedback(env, chatId); return; }
    if (mn[1] === "lg") { await tgAskLang(env, chatId); return; }
    const off = await tgSubToggle(env, chatId);
    await tgCall(env, "sendMessage", { chat_id: chatId, text: off ? t.newsOffMsg : t.newsOnMsg });
    return;
  }
  /* Квіз: наступне питання, рахунок і відповідь на конкретне */
  if (data === "qz:next") {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    await tgQuizAsk(env, chatId);
    return;
  }
  if (data === "qz:score") { await tgQuizScore(env, chatId, cq.id); return; }
  /* Щоденний виклик: рейтинг і відповідь на задачу дня */
  if (data === "rk" || /^rk:\d+$/.test(data)) {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    const off = Math.max(0, Math.min(40, Math.floor((Number(data.split(":")[1]) || 0) / 10) * 10));
    await tgRank(env, chatId, off);
    return;
  }
  const dd = data.match(/^dd:(\d+):(\d)$/);
  if (dd) {
    if (tooMany("tgdaily:" + chatId, 20, 60)) return;
    await tgDailyAnswer(env, cq, Number(dd[1]), Number(dd[2]));
    return;
  }
  const qz = data.match(/^qz:(\d+):(\d)$/);
  if (qz) {
    if (tooMany("tgqz:" + chatId, 20, 60)) return;
    await tgQuizAnswer(env, cq, Number(qz[1]), Number(qz[2]));
    return;
  }
  /* Голос в опитуванні */
  const pv = data.match(/^pv:(\d+):(\d)$/);
  if (pv) {
    if (tooMany("tgpv:" + chatId, 20, 60)) return;
    await tgPollVote(env, cq, Number(pv[1]), Number(pv[2]));
    return;
  }
  /* «💬 Відповісти» у «Моїх відгуках» — відкрити діалог із розробником */
  const th = data.match(/^th:(\d+)$/);
  if (th) {
    await tgThreadSet(env, chatId, Number(th[1]));
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id });
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.thAsk });
    return;
  }
  if (data === "fc:rating") {
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: t.chosen });
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.rateTitle,
      reply_markup: fbScaleKeyboard()
    });
    return;
  }
  const fr = data.match(/^fr:([1-5])$/);
  if (fr) {
    if (tooMany("tgfb:" + chatId, 10, 60)) return;
    await tgRateSite(env, chatId, cq.message.message_id, Number(fr[1]), cq.id);
    return;
  }
  const fc = data.match(/^fc:(bug|idea|thanks|question)$/);
  if (fc) {
    await tgDraftPut(env, chatId, fc[1], "", 1, null, true);
    await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: t.chosen });
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.writeBody });
    return;
  }
  if (data === "fs") {
    const d = await tgDraftGet(env, chatId);
    if (d && d.stage === 2) {
      await tgFinalize(env, cq.from || {}, chatId, d.cat, d.body, "", "", lang, d.photo);
    } else {
      await tgCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: t.draftLostMsg, show_alert: true });
      await tgStartMenu(env, chatId);
    }
  }
}

/* Повідомлення-текст у основному боті: кроки анкети або підказка почати. */
async function tgUserFlow(env, msg) {
  const chatId = msg.chat && msg.chat.id;
  if (chatId === undefined || chatId === null) return;
  const text = String(msg.text || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  const cmd = text.toLowerCase();
  if (tooMany("tgfb:" + chatId, 10, 60)) return;
  const d = await tgDraftGet(env, chatId);
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  if (cmd === "/cancel") {
    if (d) await env.DB.prepare("DELETE FROM tg_draft WHERE chat_id = ?").bind(chatId).run();
    await env.DB.prepare("DELETE FROM tg_thread WHERE chat_id = ?").bind(chatId).run();
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.cancelled });
    return;
  }
  if (cmd === "/my") { await tgMyFeedback(env, chatId); return; }
  if (cmd === "/lang") { await tgAskLang(env, chatId); return; }
  if (cmd === "/quiz") { await tgQuizAsk(env, chatId); return; }
  if (cmd === "/daily") { await tgDailyQuestion(env, chatId); return; }
  if (cmd === "/rank" || cmd === "/стрик" || cmd === "/streak") { await tgRank(env, chatId); return; }
  if (!d && (cmd === "/start" || cmd === "/menu")) { await tgStartMenu(env, chatId); return; }
  if (!d && !text.startsWith("/")) {
    /* Відкрите «віконце відповіді» розробнику має пріоритет над анкетою */
    if (await tgThreadSend(env, msg.from || {}, chatId, text)) return;
  }
  if (!d) {
    await tgStartMenu(env, chatId);
    return;
  }
  const from = msg.from || {};
  if (d.stage === 3) {
    /* Причина оцінки сайту: 1–3 — «чому і чого не вистачило», 4–5 — «що сподобалось». */
    if (text.length < 2) {
      await tgCall(env, "sendMessage", { chat_id: chatId, text: t.fewWords });
      return;
    }
    const n = Number(d.body) || 3;
    const stars = "⭐".repeat(n);
    const extra = n <= 3
      ? "✍️ Натисни «Відповісти людині», щоб уточнити причину й пообіцяти фікс."
      : "✍️ Можеш подякувати людині кнопкою «Відповісти людині».";
    await tgFinalize(env, from, chatId, "rating",
      `Оцінка сайту: ${stars} ${n}/5\n${text.slice(0, FB_MAX)}`, "", extra, lang, d.photo);
    return;
  }
  if (d.stage === 1) {
    if (text.length < 5) {
      await tgCall(env, "sendMessage", { chat_id: chatId, text: t.tooShort });
      return;
    }
    await tgDraftPut(env, chatId, d.cat, text.slice(0, FB_MAX), 2, null);
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.emailAsk,
      reply_markup: { inline_keyboard: [[{ text: t.noEmail, callback_data: "fs" }]] }
    });
    return;
  }
  if (EMAIL_RE.test(text)) {
    await tgFinalize(env, from, chatId, d.cat, d.body, text, "", lang, d.photo);
  } else {
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: t.notEmail,
      reply_markup: { inline_keyboard: [[{ text: t.noEmail, callback_data: "fs" }]] }
    });
  }
}

/* Фото в основному боті: всередині анкети — записуємо file_id у чернетку й
   далі просимо текст; у відкритому діалозі — пересилаємо власнику як скріншот
   до відповіді; поза всім — м'яко повертаємо до анкети. */
async function tgUserPhoto(env, msg) {
  const chatId = msg.chat && msg.chat.id;
  if (chatId === undefined || chatId === null) return;
  if (tooMany("tgfb:" + chatId, 10, 60)) return;
  const photos = Array.isArray(msg.photo) ? msg.photo : [];
  const fileId = photos.length ? photos[photos.length - 1].file_id : "";
  if (!fileId) return;
  const lang = (await tgLangGet(env, chatId)) || "uk";
  const t = L(lang);
  const d = await tgDraftGet(env, chatId);
  if (d) {
    await tgDraftPut(env, chatId, d.cat, d.body, d.stage, fileId);
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.photoWait });
    return;
  }
  const th = await tgThreadGet(env, chatId);
  if (th && env.TG_CHAT_ID) {
    await env.DB.prepare("DELETE FROM tg_thread WHERE chat_id = ?").bind(chatId).run();
    const from = msg.from || {};
    const who = from.username ? "@" + escHtml(from.username) : escHtml(from.first_name || "анонімно");
    await tgOwnerPhotoLetter(env, env.TG_CHAT_ID, fileId,
      `↩️ <b>Фото у відповіді (відгук #${th.fid})</b>\n${who}`, undefined,
      env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
    await tgCall(env, "sendMessage", { chat_id: chatId, text: t.thSent });
    return;
  }
  await tgCall(env, "sendMessage", { chat_id: chatId, text: t.photoNoDraft });
}

/* ---------- консоль власника (працює в головному боті, не окремо) ---------- */

/* Ознака «це команда пульта», а не звичайне повідомлення. Викликається лише
   для чату власника (TG_CHAT_ID): для решти чатів ці слова — просто текст. */
const OWNER_CMD_RE = /^\/(stats|list|unread|todo|done|quick|broadcast|poll|search|export|help|daily|rank|cancel)(\s|$)/i;
/* Таємний вхід у консоль виглядає як безневинна пітон-шутка: /pep8 — 🛡 Адмін,
   /pep8 off — 👤 Користувач. Працює лише в чаті власника (TG_CHAT_ID);
   у всіх решту чатів «/pep8» — просто текст, на який бот відповідає меню. */
const OWNER_SECRET_RE = /^\/pep8(\s|$)/i;

/* Текстові команди пульта власника. Спільні для /tg (головний бот) і /tg2
   (старий особистий бот — поки живий, його листи ще можна обробляти). */
async function handleOwnerConsoleText(env, chatId, text) {
  if (text === "/stats") {
    await tgOwnerStats(env, chatId);
  } else if (text === "/list") {
    await tgOwnerList(env, chatId);
  } else if (text === "/unread") {
    await tgOwnerUnread(env, chatId);
  } else if (text === "/todo") {
    await tgOwnerTodo(env, chatId);
  } else if (text === "/done") {
    await tgOwnerDone(env, chatId);
  } else if (text === "/quick") {
    await tgOwnerQuick(env, chatId, "");
  } else if (text.startsWith("/quick ")) {
    await tgOwnerQuick(env, chatId, text.slice(7).trim());
  } else if (text.startsWith("/broadcast ")) {
    await tgOwnerBroadcast(env, chatId, text.slice(11).trim());
  } else if (text.startsWith("/poll ")) {
    await tgOwnerPoll(env, chatId, text.slice(6).trim());
  } else if (text.startsWith("/search ")) {
    await tgOwnerSearch(env, chatId, text.slice(8).trim());
  } else if (text === "/export") {
    await tgOwnerExport(env, chatId);
  } else if (text === "/daily") {
    await tgDailyQuestion(env, chatId);
  } else if (text === "/rank") {
    await tgRank(env, chatId);
  } else if (OWNER_SECRET_RE.test(text)) {
    if (/^\/pep8\s+off\b/i.test(text)) {
      await tgRoleSet(env, chatId, "user");
      await tgCall(env, "sendMessage", {
        chat_id: chatId,
        text: "👤 Режим користувача: звичайне меню, консольні команди вимкнено. Таємний вхід назад: /pep8"
      }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
    } else {
      await tgRoleSet(env, chatId, "admin");
      await tgCall(env, "sendMessage", {
        chat_id: chatId,
        text: "🛡 Адмін-режим увімкнено — пульт власника працює. Назад у користувача: /pep8 off"
      }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
      await handleOwnerConsoleText(env, chatId, "/help");
    }
  } else if (text === "/help") {
    await tgCall(env, "sendMessage", {
      chat_id: chatId,
      text: "🐍 Консоль власника — прямо в головному боті, окремого бота не треба\n\n/stats — зведена статистика\n/todo — робоча черга (нове + в роботі)\n/list — останні 5 відгуків\n/unread — непрочитані\n/done — вирішені\n/search слово — пошук\n/export — 200 відгуків CSV\n/broadcast текст — новина всім (з підтвердженням)\n/poll питання | варіант1 | варіант2 — опитування\n/quick текст — швидка відповідь; /quick — список\n\nРоль: /pep8 — увійти в цей пульт, /pep8 off — назад у користувача, /start — меню з перемикачем\n\nПід кожним листом: ⭐ оцінка, ✅ прочитано, 🛠/✅ статус (автор отримує повіст), 💬 відповідь (можна шаблоном), 🔇 заглушити, 🗑 видалити. Листи з 📸 мають окремий скріншот.\n\nЩопонеділка о 9:00 UTC — автоматичний дайджест.\nУ режимі відповіді будь-який текст летить авторові; /cancel — вийти.\nЯкщо хочеш сам залишити відгук — /start."
    }, env.TG_BOT_TOKEN || env.TG2_BOT_TOKEN);
  } else {
    await tgOwnerReply(env, chatId, text.trim());
  }
}

/* ---------- вхід через GitHub ---------- */

const GH_PROVIDER = "github";
const GH_SCOPE = "read:user user:email";

const ghCallbackUrl = (url) => `${url.origin}/api/oauth/${GH_PROVIDER}/callback`;

/* Ст тримається підписом, а не в пам'яті: людина починає вхід в одному
   ізоляті, а повертається з GitHub у інший, таблиці сесій у нас немає. */
async function makeState(env, base, nonce) {
  const body = `${base}.${nonce}`;
  const sig = b64url(await crypto.subtle.sign("HMAC", await key(env), new TextEncoder().encode(body)));
  return `${b64url(new TextEncoder().encode(body))}.${sig}`;
}

/* Повертаємо рядок, з якого почався вхід, але лише якщо його хост у списку. */
async function readState(env, state) {
  const parts = String(state || "").split(".");
  if (parts.length !== 2) return null;
  let body = "";
  try { body = new TextDecoder().decode(fromB64url(parts[0])); } catch (e) { return null; }
  const i = body.lastIndexOf(".");
  if (i < 0) return null;
  const base = body.slice(0, i);
  let good = false;
  try {
    good = await crypto.subtle.verify("HMAC", await key(env), fromB64url(parts[1]),
      new TextEncoder().encode(body));
  } catch (e) { return null; }
  if (!good) return null;
  let origin = "";
  try { origin = new URL(base).origin; } catch (e) { return null; }
  return allowsOrigin(env, origin) ? base : null;
}

/* Ім'я акаунта з GitHub: префікс gh- і лише те, що проходить HANDLE_RE.
   Довгий логін або самі незвичні символи — тоді вже номер, він завжди короткий. */
function ghHandle(login, id) {
  const raw = ("gh-" + String(login || "").toLowerCase()).replace(/[^a-z0-9._-]/g, "-").slice(0, 24).replace(/[-._]+$/, "");
  return cleanHandle(raw) || cleanHandle("gh-" + String(id));
}

/* Адресь папки + наш рядок статусу. Ламаємо тут, а не в браузері: подвійний
   слеш («8787//?gh=ok») статичний сервер уже читає як інший шлях і дає 404. */
function ghTarget(base, flag) {
  const dir = base.endsWith("/") ? base : `${base}/`;
  return `${dir}?gh=${flag}#profile`;
}

const ghBack = (base, flag) => new Response(null, { status: 302, headers: { location: ghTarget(base, flag) } });

/* Обмін коду на токен і токена на людину. Помилка будь-якого кроку — чесний
   «failed» назад на сайт: без цього браузер лишався б на порожній сторінці. */
async function ghExchange(env, code, callbackUrl) {
  const tokRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      client_id: env.GH_CLIENT_ID, client_secret: env.GH_CLIENT_SECRET,
      code, redirect_uri: callbackUrl
    })
  });
  const tok = await tokRes.json().catch(() => ({}));
  if (!tok || !tok.access_token) return null;
  const userRes = await fetch("https://api.github.com/user", {
    headers: { authorization: "Bearer " + tok.access_token, accept: "application/vnd.github+json", "user-agent": "python-copier" }
  });
  const gh = await userRes.json().catch(() => ({}));
  return gh && gh.id ? gh : null;
}

async function ghUser(env, gh) {
  const found = await env.DB.prepare("SELECT handle FROM users WHERE provider = ? AND pid = ?")
    .bind(GH_PROVIDER, String(gh.id)).first();
  if (found) return found.handle;
  let handle = ghHandle(gh.login, gh.id);
  if (!handle) return null;
  const clash = await env.DB.prepare("SELECT handle FROM users WHERE handle = ?").bind(handle).first();
  if (clash) handle = cleanHandle("gh-" + String(gh.id));
  if (!handle) return null;
  /* Пароль — випадковий: людина з GitHub не може мати «свій» пароль тут,
     а отже ніколи не зайде під цим ім'ям через форму з паролем. */
  const pass = await hashPassword(crypto.randomUUID());
  await env.DB.prepare(
    "INSERT INTO users (handle, name, pass, created, last_seen, provider, pid) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(handle, cleanName(gh.name || gh.login, handle), pass, now(), now(), GH_PROVIDER, String(gh.id)).run();
  return handle;
}

/* ---------- обробка ---------- */

function allowsOrigin(env, origin) {
  if (!origin) return false;
  /* локальна розробка: loopback-origin дозволяємо завжди, без bindings */
  if (/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) return true;
  if (!env.ALLOWED_ORIGIN) return false;
  return env.ALLOWED_ORIGIN.split(",").some((o) => o.trim() === origin);
}

async function handle2(request, env, ctx) {
  const url = new URL(request.url);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const origin = request.headers.get("origin");
  const cors = {};
  if (allowsOrigin(env, origin)) {
    cors["access-control-allow-origin"] = origin;
    cors["access-control-allow-credentials"] = "true";
    cors["vary"] = "Origin";
  }
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...cors, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "600" } });
  }
  const withCors = (res) => { Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v)); return res; };

  if (path === "/api/health") return withCors(json({ ok: true }));

  /* Схема для всього воркера одним викликом: ensureSchema мемоїзований
     на ізолят, а без нього signup/login/sync/leaderboard/tasks падали б
     на порожній БД у першому ж запиті нового ізолята. */
  await ensureSchema(env);

  /* --- публічна галерея ялинок (гра «Ялиночка») --- */

  if (path === "/api/tree" && request.method === "GET") {
    await ensureSchema(env);
    const rows = await env.DB.prepare(
      "SELECT id, name, data, created FROM tree_designs ORDER BY id DESC LIMIT 40"
    ).all();
    return withCors(json({ ok: true, items: (rows && rows.results) || [] }));
  }

  if (path === "/api/tree" && request.method === "POST") {
    if (tooMany("tree:" + ip, 6, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 4096);
    const name = String((body && body.name) || "").replace(/\s+/g, " ").trim().slice(0, 24) || "Анонім";
    const data = String((body && body.data) || "");
    /* лише цифри, двокрапки й коми — компактний код дизайну; усе інше — відмова */
    if (!/^[\d:,]{1,1500}$/.test(data)) return withCors(json({ ok: false, code: "bad" }, 400));
    await ensureSchema(env);
    const r = await env.DB.prepare(
      "INSERT INTO tree_designs (name, data, created) VALUES (?, ?, ?)"
    ).bind(name, data, now()).run();
    const id = Number((r && r.meta && r.meta.last_row_id) || 0);
    return withCors(json({ ok: true, id }));
  }

  /* --- акаунти --- */

  if (path === "/api/signup" && request.method === "POST") {
    if (tooMany(ip, 10, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 4096);
    const handle = body && cleanHandle(body.handle);
    const name = body && cleanName(body.name, handle || "");
    const password = String((body && body.password) || "");
    if (!handle) return withCors(json({ ok: false, code: "badhandle" }, 400));
    if (password.length < 6 || password.length > 128) return withCors(json({ ok: false, code: "badpass" }, 400));
    const pass = await hashPassword(password);
    const exists = await env.DB.prepare("SELECT handle FROM users WHERE handle = ?").bind(handle).first();
    if (exists) return withCors(json({ ok: false, code: "exists" }, 409));
    try {
      await env.DB.prepare("INSERT INTO users (handle, name, pass, created, last_seen) VALUES (?, ?, ?, ?, ?)")
        .bind(handle, name, pass, now(), now()).run();
    } catch (e) {
      /* два паралельні сайни одного хендла: constraint → та сама відповідь, що й при перевірці */
      if (/UNIQUE|constraint/i.test(String((e && e.message) || ""))) {
        return withCors(json({ ok: false, code: "exists" }, 409));
      }
      throw e;
    }
    return withCors(json({ ok: true, handle, name }, 200, { "set-cookie": cookieSet(await makeToken(env, handle)) }));
  }

  if (path === "/api/login" && request.method === "POST") {
    if (tooMany(ip, 15, 900)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 4096);
    const handle = body && cleanHandle(body.handle);
    const password = String((body && body.password) || "");
    if (!handle) return withCors(json({ ok: false, code: "badhandle" }, 400));
    const user = await env.DB.prepare("SELECT name, pass FROM users WHERE handle = ?").bind(handle).first();
    const ok = user ? await verifyPassword(password, user.pass) : false;
    if (!ok) return withCors(json({ ok: false, code: "bad" }, 401));
    await env.DB.prepare("UPDATE users SET last_seen = ? WHERE handle = ?").bind(now(), handle).run();
    return withCors(json({ ok: true, handle, name: user.name }, 200,
      { "set-cookie": cookieSet(await makeToken(env, handle)) }));
  }

  if (path === "/api/logout" && request.method === "POST") {
    return withCors(json({ ok: true }, 200, { "set-cookie": cookieClear() }));
  }

  /* --- вхід через GitHub: обидва кроки — звичайні переходи браузера, не fetch --- */

  if (path === `/api/oauth/${GH_PROVIDER}/start`) {
    /* Повертатися завжди в папку сайта: «index.html?gh=ok» браузер порахував
       би папкою з ім'ям index.html, і сторінка залишилась би без своїх файлів. */
    const base = (url.searchParams.get("return") || "").replace(/index\.html?$/i, "");
    let origin = "";
    try { origin = new URL(base).origin; } catch (e) { origin = ""; }
    /* Спершу куди повертати: чужу адресу не повинен обробляти навіть код,
       який далі міг би втекти з браузером на сторонній сайт. */
    if (!allowsOrigin(env, origin)) return withCors(json({ ok: false, code: "badorigin" }, 400));
    if (!env.GH_CLIENT_ID || !env.GH_CLIENT_SECRET) return withCors(json({ ok: false, code: "notconfigured" }, 501));
    if (tooMany(ip, 30, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const state = await makeState(env, base, b64url(crypto.getRandomValues(new Uint8Array(8))));
    const q = new URLSearchParams({
      client_id: env.GH_CLIENT_ID,
      redirect_uri: ghCallbackUrl(url),
      scope: GH_SCOPE,
      state
    });
    return Response.redirect(`https://github.com/login/oauth/authorize?${q.toString()}`, 302);
  }

  if (path === `/api/oauth/${GH_PROVIDER}/callback`) {
    const base = await readState(env, url.searchParams.get("state"));
    if (!base) return withCors(json({ ok: false, code: "badstate" }, 400));
    const code = url.searchParams.get("code");
    if (!code || url.searchParams.get("error")) return ghBack(base, "cancel");
    const gh = await ghExchange(env, code, ghCallbackUrl(url));
    if (!gh) return ghBack(base, "failed");
    await ensureSchema(env);
    const handle = await ghUser(env, gh);
    if (!handle) return ghBack(base, "failed");
    await env.DB.prepare("UPDATE users SET last_seen = ? WHERE handle = ?").bind(now(), handle).run();
    /* Кука та сама, що й після входу з паролем: далі акаунт бачить /api/me,
       тож прогрес і хмара працюють без жодної окремої логіки. */
    return new Response(null, {
      status: 302,
      headers: { location: ghTarget(base, "ok"), "set-cookie": cookieSet(await makeToken(env, handle)) }
    });
  }

  const cookie = request.headers.get("cookie") || "";
  const token = (cookie.match(/(?:^|;\s*)pc_session=([^;]+)/) || [])[1];
  const handle = await readToken(env, token);

  if (path === "/api/me") {
    if (!handle) return withCors(json({ ok: false }, 401));
    const u = await env.DB.prepare("SELECT name, created FROM users WHERE handle = ?").bind(handle).first();
    return withCors(json({ ok: true, handle, name: u ? u.name : handle, created: u ? u.created : 0 }));
  }

  if (path === "/api/rename" && request.method === "POST") {
    if (!handle) return withCors(json({ ok: false }, 401));
    if (tooMany("rename:" + ip, 20, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 4096);
    const name = body && cleanName(body.name, handle);
    await env.DB.prepare("UPDATE users SET name = ? WHERE handle = ?").bind(name, handle).run();
    return withCors(json({ ok: true, name }));
  }

  /* --- спільна дошка стриків: сайт надсилає свій, обидва дивляться топ --- */

  if (path === "/api/streaks" && request.method === "GET") {
    await ensureSchema(env);
    const cutoff = aliveSince();
    const [rows, cnt] = await Promise.all([
      env.DB.prepare(
        "SELECT who, name, streak, best, total, updated FROM streaks WHERE streak > 0 AND updated >= ?" +
        " ORDER BY streak DESC, updated ASC LIMIT 20"
      ).bind(cutoff).all(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE streak > 0 AND updated >= ?").bind(cutoff).first()
    ]);
    return withCors(json({
      ok: true,
      count: Number((cnt && cnt.n) || 0) || ((rows && rows.results) || []).length,
      items: (rows && rows.results) || []
    }, 200, { "cache-control": "public, max-age=30" }));
  }

  if (path === "/api/streaks" && request.method === "POST") {
    if (!handle) return withCors(json({ ok: false, code: "auth" }, 401));
    if (tooMany("streaks:" + ip, 30, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    await ensureSchema(env);
    const body = await readBody(request, 1024);
    const num = (v, cap) => Math.max(0, Math.min(cap, Math.floor(Number(v) || 0)));
    let streak = num(body && body.streak, 3650);
    let best = Math.max(streak, num(body && body.best, 3650));
    let total = num(body && body.total, 100000);
    /* Чесність дошки: стрик росте максимум на 1 за день (sync мог пропускатись
       офлайном) і не може перевищувати тривалість сезону. */
    const who = "web:" + handle;
    const [old, u] = await Promise.all([
      env.DB.prepare("SELECT streak, best, total, updated FROM streaks WHERE who = ?").bind(who).first(),
      env.DB.prepare("SELECT name FROM users WHERE handle = ?").bind(handle).first()
    ]);
    if (streak > 0) {
      const sMax = seasonMax();
      let allowed = sMax;
      if (old) {
        const gapDays = Math.max(0, Math.round((Date.parse(dayKey() + "T00:00:00Z") -
          Date.parse(dayKey(Number(old.updated) * 1000) + "T00:00:00Z")) / 864e5));
        allowed = Number(old.streak) + Math.max(1, gapDays);
      }
      streak = Math.min(streak, allowed, sMax);
      /* +1 на день, а не на POST: без бюджету оберт "streak+1" у межах
         доби накручував до стелі сезону за хвилину */
      if (old && streak > Number(old.streak) && tooMany("streakgrow:" + handle + ":" + dayKey(), 1, 86400)) {
        streak = Number(old.streak);
      }
      best = Math.min(best, sMax);
      if (best < streak) best = streak;
    }
    /* best і total ніколи не зменшуються: старий сейв з іншого пристрою
       не має зносити рекорд, досягний раніше. */
    if (old) {
      best = Math.max(best, Math.min(Number(old.best) || 0, seasonMax()));
      total = Math.max(total, Number(old.total) || 0);
    }
    await streakUpsert(env, who, String((u && u.name) || handle).slice(0, 24), "web", streak, best, total);
    let rank = null;
    if (streak > 0) {
      const ahead = await env.DB.prepare("SELECT COUNT(*) AS n FROM streaks WHERE streak > ? AND updated >= ?").bind(streak, aliveSince()).first();
      rank = Number((ahead && ahead.n) || 0) + 1;
    }
    return withCors(json({ ok: true, rank, streak, best }));
  }

  /* --- сейв прогресу (щоб акаунт відкрився з будь-якого пристрою) --- */

  if (path === "/api/save" && request.method === "POST") {
    if (!handle) return withCors(json({ ok: false, code: "auth" }, 401));
    if (tooMany("save:" + handle, 120, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    await ensureSchema(env);
    const text = await readText(request, SAVE_MAX);
    let obj = null;
    try { obj = JSON.parse(text); } catch { obj = null; }
    if (!obj || typeof obj !== "object" || typeof obj.data !== "object" || !obj.data) {
      return withCors(json({ ok: false, code: "badsave" }, 400));
    }
    /* at — мітка часу самого сейва на пристрої. Виграні за нею: пристрій,
       де пізніше грали, переписує хмару; старіший сейв відбивається. */
    const at = Math.max(0, Number(Date.parse(obj.at || "")) || Date.now());
    const cur = await env.DB.prepare("SELECT at FROM save WHERE handle = ?").bind(handle).first();
    if (cur && Number(cur.at) > at) {
      return withCors(json({ ok: false, code: "newer", at: Number(cur.at) }, 409));
    }
    await env.DB.prepare(
      `INSERT INTO save (handle, blob, at, updated) VALUES (?, ?, ?, ?)
       ON CONFLICT(handle) DO UPDATE SET blob = excluded.blob, at = excluded.at, updated = excluded.updated`
    ).bind(handle, text, at, now()).run();
    return withCors(json({ ok: true, at, bytes: text.length }));
  }

  if (path === "/api/save" && request.method === "GET") {
    if (!handle) return withCors(json({ ok: false, code: "auth" }, 401));
    await ensureSchema(env);
    const row = await env.DB.prepare("SELECT blob, at, updated FROM save WHERE handle = ?").bind(handle).first();
    if (!row) return withCors(json({ ok: false, code: "empty" }, 404));
    return withCors(new Response(row.blob, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-save-at": String(row.at)
      }
    }));
  }

  /* --- сезон --- */

  if (path === "/api/sync" && request.method === "POST") {
    if (!handle) return withCors(json({ ok: false, code: "auth" }, 401));
    if (tooMany("sync:" + handle, 120, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 65536);
    const month = body && String(body.month || "");
    const xp = body ? Math.max(0, Math.min(1e9, Number(body.xp) || 0)) : 0;
    if (!MONTH_RE.test(month)) return withCors(json({ ok: false, code: "month" }, 400));
    const league = Math.max(0, Math.min(7, Number(body.league) || 0));
    const days = Math.max(0, Math.min(31, Number(body.days) || 0));
    const src = JSON.stringify((body.src && typeof body.src === "object") ? body.src : {}).slice(0, 8000);
    const row = await env.DB.prepare(
      `INSERT INTO season (handle, month, xp, league, days, src, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(handle, month) DO UPDATE SET
         xp = MAX(excluded.xp, season.xp), league = excluded.league,
         days = MAX(excluded.days, season.days), src = excluded.src, updated = excluded.updated
       RETURNING xp`
    ).bind(handle, month, xp, league, days, src, now()).first();
    return withCors(json({ ok: true, xp: row && typeof row.xp === "number" ? row.xp : xp }));
  }

  if (path === "/api/leaderboard") {
    const month = url.searchParams.get("month") || "";
    if (!MONTH_RE.test(month)) return withCors(json({ ok: false, code: "month" }, 400));
    const leagueParam = url.searchParams.get("league");
    const leagueNum = Number(leagueParam);
    /* NaN у бінді D1 кидав 500 на лівий ?league=abc — лишаємо null або число */
    const league = leagueParam === null || leagueParam === "" || !Number.isInteger(leagueNum)
      ? null : Math.max(0, Math.min(7, leagueNum));
    const rows = await env.DB.prepare(
      `SELECT s.handle, u.name, s.xp, s.league, s.days FROM season s JOIN users u ON u.handle = s.handle
       WHERE s.month = ? ${league === null ? "" : "AND s.league = ?"} ORDER BY s.xp DESC, s.updated ASC LIMIT 101`
    ).bind(...(league === null ? [month] : [month, league])).all();
    let myRank = null;
    if (handle) {
      const mine = rows.results.find((r) => r.handle === handle);
      if (mine) {
        const better = await env.DB.prepare(
          `SELECT COUNT(*) AS n FROM season s WHERE s.month = ? AND s.xp > ? ${league === null ? "" : "AND s.league = ?"}`
        ).bind(...(league === null ? [month, mine.xp] : [month, mine.xp, league])).first();
        myRank = (better && better.n) + 1;
      }
    }
    return withCors(json({
      ok: true, month, league, myHandle: handle || null, myRank,
      rows: rows.results.map((r, i) => ({ rank: i + 1, handle: r.handle, name: r.name, xp: r.xp, league: r.league, days: r.days }))
    }, 200, { "cache-control": "public, max-age=15" }));
  }

  /* --- загальний двір задач --- */

  if (path === "/api/tasks" && request.method === "POST") {
    if (!handle) return withCors(json({ ok: false, code: "auth" }, 401));
    if (tooMany("tasks:" + handle, 30, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    const body = await readBody(request, 65536);
    const raw = body ? String(body.code || "") : "";
    if (!CODE_RE.test(raw)) return withCors(json({ ok: false, code: "badcode" }, 400));
    const code = stripPrefix(raw);
    const title = cleanName(body.title, "task").slice(0, 120);
    const taskBody = JSON.stringify(body.body || {});
    if (taskBody.length > 40000) return withCors(json({ ok: false, code: "big" }, 413));
    const u = await env.DB.prepare("SELECT name FROM users WHERE handle = ?").bind(handle).first();
    await env.DB.prepare(
      `INSERT INTO task (code, handle, name, title, body, hits, created) VALUES (?, ?, ?, ?, ?, 0, ?)
       ON CONFLICT(code) DO UPDATE SET title = excluded.title, body = excluded.body`
    ).bind(code, handle, u ? u.name : handle, title, taskBody, now()).run();
    return withCors(json({ ok: true, code: PREFIX + code }));
  }

  if (path === "/api/tasks" && request.method === "GET") {
    const q = (url.searchParams.get("q") || "").slice(0, 60);
    const author = cleanHandle(url.searchParams.get("author"));
    const where = [];
    const args = [];
    if (q) { where.push("title LIKE ?"); args.push(`%${q.replace(/[%_]/g, "")}%`); }
    if (author) { where.push("handle = ?"); args.push(author); }
    const limit = Math.max(1, Math.min(50, Math.floor(Number(url.searchParams.get("limit")) || 24)));
    const rows = await env.DB.prepare(
      `SELECT code, name, title, created, hits FROM task ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY created DESC LIMIT ${limit}`
    ).bind(...args).all();
    const out = (rows.results || []).map((t) => ({ ...t, code: PREFIX + t.code }));
    return withCors(json({ ok: true, rows: out }, 200, { "cache-control": "public, max-age=10" }));
  }

  if (path.startsWith("/api/task/")) {
    let rawCode = "";
    try { rawCode = decodeURIComponent(path.slice("/api/task/".length)); }
    catch (e) { return withCors(json({ ok: false, code: "badcode" }, 400)); }
    const code = stripPrefix(rawCode);
    if (!CODE_RE.test(code)) return withCors(json({ ok: false, code: "badcode" }, 400));
    const row = await env.DB.prepare("SELECT body, name, title FROM task WHERE code = ?").bind(code).first();
    if (!row) return withCors(json({ ok: false, code: "notfound" }, 404));
    /* Лічильник переглядів не має тримати відповідь — доробимо у фоні */
    ctx.waitUntil(env.DB.prepare("UPDATE task SET hits = hits + 1 WHERE code = ?").bind(code).run());
    return withCors(json({ ok: true, title: row.title, name: row.name, body: JSON.parse(row.body) }));
  }

  /* --- відгуки --- */

  if (path === "/api/feedback" && request.method === "POST") {
    if (tooMany(ip, 8, 3600)) return withCors(json({ ok: false, code: "slow" }, 429));
    await ensureSchema(env);
    const body = await readBody(request, 8192);
    const cat = body ? String(body.cat || "") : "";
    if (!FB_CATS[cat]) return withCors(json({ ok: false, code: "badcat" }, 400));
    const text = String((body && body.text) || "")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, FB_MAX);
    if (text.length < 5) return withCors(json({ ok: false, code: "short" }, 400));
    const email = String((body && body.email) || "").trim().slice(0, 254);
    if (email && !EMAIL_RE.test(email)) return withCors(json({ ok: false, code: "bademail" }, 400));
    const langRaw = body ? String(body.lang || "") : "";
    const lang = LANG_RE.test(langRaw) ? langRaw : "uk";
    const ins = await env.DB.prepare(
      "INSERT INTO feedback (cat, body, email, handle, lang, created) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(cat, text, email, handle || null, lang, now()).run();
    const fid = (ins && ins.meta && ins.meta.last_row_id) || 0;
    /* Лист власнику — ідеальним не буває: Telegram лежить чи токен протерто,
       відгук уже в базі, і запит не маємо право на це ламати. */
    if (env.TG_BOT_TOKEN && env.TG_CHAT_ID && ctx) {
      const who = handle ? "@" + escHtml(handle) : "анонімно";
      const when = new Date().toISOString().slice(0, 16).replace("T", " ");
      const mailLine = email ? `✉️ ${escHtml(email)}\n` : "";
      ctx.waitUntil(tgSend(env,
        `🐍 <b>Відгук python-copier #${fid}</b>\n${FB_CATS[cat] || "•"} ${escHtml(cat)} · ${who} · 🌐 ${escHtml(lang)} · 🕒 ${when} UTC\n${mailLine}${escHtml(text)}`,
        fbKeyboard(fid, 0, 0, null, "")));
    }
    return withCors(json({ ok: true, admin: isAdmin(env, handle) }));
  }

  if (path === "/api/feedback" && request.method === "GET") {
    if (!isAdmin(env, handle)) return withCors(json({ ok: false, code: "auth" }, 401));
    if (tooMany(ip, 120, 60)) return withCors(json({ ok: false, code: "slow" }, 429));
    await ensureSchema(env);
    const limit = Math.max(1, Math.min(100, Math.floor(Number(url.searchParams.get("limit")) || 50)));
    const offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset")) || 0));
    const where = url.searchParams.get("unread") === "1" ? " WHERE is_read = 0" : "";
    const [rows, stats] = await Promise.all([
      env.DB.prepare(
        `SELECT id, cat, body, email, handle, lang, created, is_read, rating FROM feedback${where}
         ORDER BY created DESC LIMIT ${limit} OFFSET ${offset}`
      ).all(),
      env.DB.prepare(
        "SELECT COUNT(*) AS n, COALESCE(SUM(is_read = 0), 0) AS unread FROM feedback"
      ).first()
    ]);
    return withCors(json({
      ok: true, rows: rows.results || [],
      n: stats ? stats.n : 0, unread: stats ? stats.unread : 0
    }, 200, { "cache-control": "no-store" }));
  }

  if (path === "/api/feedback/read" && request.method === "POST") {
    if (!isAdmin(env, handle)) return withCors(json({ ok: false, code: "auth" }, 401));
    const body = await readBody(request, 1024);
    if (body && body.all) {
      await env.DB.prepare("UPDATE feedback SET is_read = 1 WHERE is_read = 0").run();
    } else {
      const id = Math.floor(Number(body && body.id));
      if (!Number.isInteger(id) || id <= 0) return withCors(json({ ok: false, code: "badid" }, 400));
      await env.DB.prepare("UPDATE feedback SET is_read = 1 WHERE id = ?").bind(id).run();
    }
    return withCors(json({ ok: true }));
  }

  /* --- Основний бот: анкети від людей і кнопки власника на старих листах --- */

  if (path === "/tg" && request.method === "POST") {
    const secret = request.headers.get("x-telegram-bot-api-secret-token") ||
      request.headers.get("x-tg-webhook-secret") || "";
    if (!env.TG_WEBHOOK_SECRET || secret !== env.TG_WEBHOOK_SECRET) {
      return new Response("forbidden", { status: 403 });
    }
    const upd = await readBody(request, 65536);
    const cq = upd && upd.callback_query;
    const chatId = cq && cq.message && cq.message.chat && cq.message.chat.id;
    const data = cq ? String(cq.data || "") : "";
    const ownerCq = cq && String(chatId) === String(env.TG_CHAT_ID);
    if (ownerCq && /^(r:|rd:|rp:)/.test(data)) {
      await ensureSchema(env);
      await handleFbCallback(env, cq);
    } else if (ownerCq && /^(st:|dl:|dly:|mu:|qs:|qk:|bc:|pl:)/.test(data)) {
      /* Листи головного бота в його ж чаті — правимо markup токеном бота1 */
      await ensureSchema(env);
      await handleOwnerMiscCallback(env, cq, env.TG_BOT_TOKEN);
    } else if (ownerCq && /^rl:(user|admin)$/.test(data)) {
      await ensureSchema(env);
      await tgRoleSet(env, chatId, data.slice(3));
      await tgCall(env, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: data === "rl:admin" ? "🛡 Адмін-режим увімкнено" : "👤 Режим користувача"
      }, env.TG_BOT_TOKEN);
      if (data === "rl:admin") await handleOwnerConsoleText(env, chatId, "/help");
      else await tgStartMenu(env, chatId);
    } else if (cq && /^(fc:|fr:|fs$|lg:|my$|lang$|mn:|qz:|dd:|rk(:\d+)?$|pv:|th:)/.test(data)) {
      await ensureSchema(env);
      await handleFbFormCallback(env, cq);
    }
    const msg = upd && upd.message;
    if (msg && typeof msg.text === "string") {
      await ensureSchema(env);
      const ownerChat = msg.chat && String(msg.chat.id) === String(env.TG_CHAT_ID);
      const txt = String(msg.text).trim();
      /* Чат власника: спершу роль (🛡 Адмін / 👤 Користувач). Консольні
         команди — лише в адмін-режимі, /admin|/user — завжди, текст у
         режимі відповіді (tg_reply) — теж. Решта — звичайний шлях. */
      let consoleRoute = false;
      let ownerStart = false;
      if (ownerChat) {
        const role = await tgRoleGet(env, msg.chat.id);
        consoleRoute = OWNER_SECRET_RE.test(txt) ||
          (role === "admin" && OWNER_CMD_RE.test(txt));
        if (!consoleRoute && !txt.startsWith("/")) {
          const pending = await env.DB.prepare("SELECT fid FROM tg_reply WHERE chat_id = ?").bind(msg.chat.id).first();
          consoleRoute = !!pending;
        }
        if (!consoleRoute && (txt === "/start" || txt === "/menu" || txt === "/role")) ownerStart = true;
      }
      if (consoleRoute) await handleOwnerConsoleText(env, msg.chat.id, txt);
      else if (ownerStart) await tgOwnerStart(env, msg.chat.id);
      else await tgUserFlow(env, msg);
    } else if (msg && msg.photo) {
      await ensureSchema(env);
      await tgUserPhoto(env, msg);
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  }

  /* --- Особистий бот власника: кнопки листів і текст відповідей --- */

  if (path === "/tg2" && request.method === "POST") {
    const secret = request.headers.get("x-telegram-bot-api-secret-token") ||
      request.headers.get("x-tg-webhook-secret") || "";
    if (!env.TG_WEBHOOK_SECRET || secret !== env.TG_WEBHOOK_SECRET) {
      return new Response("forbidden", { status: 403 });
    }
    const upd = await readBody(request, 65536);
    const cq = upd && upd.callback_query;
    const cqChat = cq && cq.message && cq.message.chat && cq.message.chat.id;
    if (cq && String(cqChat) === String(env.TG_CHAT_ID)) {
      await ensureSchema(env);
      const cqd = String((cq && cq.data) || "");
      /* Кнопки розсилки й опитувань — окремо від кнопок під листами */
      if (/^(bc:|pl:|st:|dl:|dly:|mu:|qs:|qk:)/.test(cqd)) await handleOwnerMiscCallback(env, cq);
      else await handleFbCallback(env, cq, env.TG2_BOT_TOKEN);
    }
    const msg2 = upd && upd.message;
    const m2Chat = msg2 && msg2.chat && msg2.chat.id;
    if (msg2 && typeof msg2.text === "string" &&
        String(m2Chat) === String(env.TG_CHAT_ID)) {
      await ensureSchema(env);
      /* Той самий пульт, що й у головному боті: рядок з /tg2 може бути
         відповіддю в режимі rp: (tg_reply), решта — команди */
      await handleOwnerConsoleText(env, m2Chat, msg2.text.trim());
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  }

  return withCors(json({ ok: false, code: "notfound" }, 404));
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle2(request, env, ctx);
    } catch (err) {
      const cors = {};
      const origin = request.headers.get("origin");
      if (allowsOrigin(env, origin)) {
        cors["access-control-allow-origin"] = origin;
        cors["access-control-allow-credentials"] = "true";
        cors["vary"] = "Origin";
      }
      if (err instanceof TooBig) return json({ ok: false, code: "big" }, 413, cors);
      console.error("worker error:", err && err.message);
      return json({ ok: false, code: "server" }, 500, cors);
    }
  },

  /* Cron Triggers: дайджест — понеділок 9:00; нагадування про виклик — щодня 10:30 */
  async scheduled(event, env, ctx) {
    if (event && event.cron === "30 10 * * *") {
      ctx.waitUntil(dailyReminder(env).catch((e) => console.error("daily reminder failed:", e && e.message)));
      ctx.waitUntil(nyeAnnounce(env).catch((e) => console.error("nye announce failed:", e && e.message)));
    } else {
      ctx.waitUntil(weeklyDigest(env).catch((e) => console.error("digest failed:", e && e.message)));
    }
  }
};
