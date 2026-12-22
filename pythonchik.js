/* pythonchik.js — маскот і помічник сайту «Пайтончик».
   Плаваючий асистент: база знань з основ Python, переклад traceback'ів
   людською мовою та тур по розділах сайту. Повністю локальний, без мережі. */
(function (global) {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const TOUR_KEY = "app.pychik.tourSeen";

  function toast(msg) { if (global.App && global.App.toast) global.App.toast(msg); }
  function sfx(name) {
    try {
      const A = global.Audio2;
      if (A && A.SFX && typeof A.SFX[name] === "function") A.SFX[name]();
    } catch (e) { /* звук не критичний */ }
  }

  /* ---------- Тексти інтерфейсу (власний словник: i18n.js редагувати не можна) ---------- */
  const TXT = {
    uk: {
      name: "Пайтончик",
      fabLabel: "Відкрити помічника Пайтончика",
      close: "Закрити",
      send: "Надіслати",
      placeholder: "Запитай про Python або встав текст помилки...",
      copy: "Копіювати",
      copied: "Код скопійовано",
      copyFail: "Не вдалося скопіювати, виділи код вручну",
      tourNext: "Далі",
      tourSkip: "Пропустити",
      tourFinish: "Гаразд",
      tourCounter: "{n} з {m}",
      tourDone: "Ось і весь сайт. Щасти у вивченні Python!",
      tourChip: "Показати тур",
      tourBtnL: "Показати тур сайтом",
      tourWaitInstall: "Завантажую потрібні модулі — це займе мить чи дві. Як закінчу, поїдемо далі.",
      padToast: "Код уже в редакторі — тисни «Запуск»",
      whyLabel: "Чому так",
      tutPrevL: "Крок назад",
      tutPauseL: "Призупинити автопілот",
      tutPlayL: "Увімкнути автопілот",
      fallback: "Про це я поки не знаю. Обери підказку нижче або встав текст помилки — я поясню, що сталося, і підкажу розв'язок.",
      errIntro: "Дивлюся твій текст помилки.",
      errLine: "Проблема в рядку {n}.",
      errLineFile: "Проблема в рядку {n} у файлі {f}.",
      errUnknownWhat: "Бачу текст помилки, але такий тип мені незнайомий.",
      errUnknownCause: "Прочитай останній рядок: там назва помилки й короткий опис.",
      errUnknownFix: "Надішли мені лише останній рядок помилки — я поясню його простими словами.",
      errNameWhat: "NameError — Python не знає ім'я «{name}».",
      errModuleWhat: "ModuleNotFoundError — Python не знайшов модуль «{name}».",
      greetDefault: "Привіт! Я Пайтончик, твій помічник. Запитай мене про Python або встав текст помилки — поясню простими словами.",
      greetPython: "Привіт! Ти в Python-майданчику. Пиши код сміливо, а якщо трапиться помилка — встав її текст мені.",
      greetCourse: "Привіт! Ти в курсі Python. Не зрозумів тему уроку? Запитай мене — поясню коротко і просто.",
      greetModules: "Привіт! Це розділ модулів. Хочеш дізнатися, що таке модуль у Python? Запитай мене.",
      greetTasks: "Привіт! Це задачі. Якщо застряг — запитай мене про потрібну тему, наприклад про цикли чи умови.",
      greetMorning: "Доброго ранку! Я Пайтончик, твій помічник. На свіжу голову навіть цикли даються легше — запитай щось про Python або встав текст помилки.",
      greetDay: "Привіт! Я Пайтончик. Чудовий час, щоб дізнатися щось нове: запитай про Python або встав текст помилки — поясню просто.",
      greetEvening: "Добрий вечір! Я Пайтончик. Давай закриємо день одним корисним питанням про Python? Або кинь мені текст помилки.",
      greetNight: "Ого, пізно! Я Пайтончик. Одна хвилинка Python — і спати. Запитай щось легеньке або встав помилку, якщо вона не дає спокою.",
      toPadBtn: "У редактор",
      errChip: "Поясни останню помилку",
      factChip: "Цікавий факт",
      newChatL: "Нова розмова",
      toTopL: "До початку розмови",
      rateUpL: "Допомогло",
      rateDownL: "Не допомогло",
      rateThanks: "Дякую! Записав собі на майбутнє",
      clearAsk: "Тисни ще раз, щоб стерти все",
      copyChatL: "Скопіювати розмову",
      chatCopied: "Розмову скопійовано",
      meLabel: "Ти",
      simplerBtn: "Простіше",
      simplerAsk: "Поясни простіше, для початківця:",
      quizStart: "Міні-квіз на {n} питань! Пиши відповідь прямо в чат — я скажу, чи влучив.",
      quizRight: "Точно! Саме так.",
      quizWrong: "Не зовсім — правильна відповідь: {a}.",
      quizEnd: "Квіз завершено: {g} з {n}. Ти ростеш, як список після .append()!",
      quizAgainL: "Ще одну вікторину!",
      helpList: "Я Пайтончик. О що вмію:\n• пояснити тему Python — просто запитай;\n• розібрати помилку — встав текст трейсбека;\n• сказати цікавий факт — напиши «факт»;\n• влаштувати міні-квіз — напиши «квіз»;\n• пояснити простіше — кнопка 🤔 під відповіддю;\n• Alt+P відкриває мене з будь-якої сторінки; 🧹 — нова розмова; ⧉ — скопіювати всю.",
      suggest: "Спробуй запитати:"
    },
    en: {
      name: "Pythonchik",
      fabLabel: "Open the Pythonchik assistant",
      close: "Close",
      send: "Send",
      placeholder: "Ask about Python or paste an error text...",
      copy: "Copy",
      copied: "Code copied",
      copyFail: "Could not copy, please select the code manually",
      tourNext: "Next",
      tourSkip: "Skip",
      tourFinish: "Got it",
      tourCounter: "{n} of {m}",
      tourDone: "That is the whole site. Good luck learning Python!",
      tourChip: "Show the tour",
      tourBtnL: "Take the site tour",
      tourWaitInstall: "I am downloading the modules now — a moment or two. As soon as they are ready, we move on.",
      padToast: "The code is in the editor — hit Run",
      whyLabel: "Why this way",
      tutPrevL: "Previous step",
      tutPauseL: "Pause autopilot",
      tutPlayL: "Resume autopilot",
      fallback: "I do not know about this yet. Pick a suggestion below or paste the error text — I will explain what happened and suggest a fix.",
      errIntro: "Looking at your error text.",
      errLine: "The problem is on line {n}.",
      errLineFile: "The problem is on line {n} in {f}.",
      errUnknownWhat: "I see an error text, but this type is new to me.",
      errUnknownCause: "Read the last line: it has the error name and a short description.",
      errUnknownFix: "Send me just the last line of the error and I will explain it in simple words.",
      errNameWhat: "NameError — Python does not know the name \u00AB{name}\u00BB.",
      errModuleWhat: "ModuleNotFoundError — Python could not find the module \u00AB{name}\u00BB.",
      greetDefault: "Hi! I am Pythonchik, your helper. Ask me about Python or paste an error text — I will explain it in simple words.",
      greetPython: "Hi! You are in the Python playground. Write code freely, and if an error happens — paste its text to me.",
      greetCourse: "Hi! You are in the Python course. Did a lesson topic feel unclear? Ask me and I will explain it briefly.",
      greetModules: "Hi! This is the modules section. Want to know what a Python module is? Ask me.",
      greetTasks: "Hi! These are the tasks. If you are stuck — ask me about a topic, for example loops or conditions.",
      greetMorning: "Good morning! I am Pythonchik, your helper. Fresh heads learn loops faster — ask me about Python or paste an error text.",
      greetDay: "Hi! I am Pythonchik. Great time to learn something new: ask about Python or paste an error text — I will explain it simply.",
      greetEvening: "Good evening! I am Pythonchik. Let us close the day with one useful Python question — or just paste me an error.",
      greetNight: "Wow, late night! I am Pythonchik. One minute of Python and then to bed — ask something light or paste that stubborn error.",
      toPadBtn: "To editor",
      errChip: "Explain my last error",
      factChip: "Fun fact",
      newChatL: "New chat",
      toTopL: "Back to the start of the chat",
      rateUpL: "This helped",
      rateDownL: "This did not help",
      rateThanks: "Thanks! Noted for the future",
      clearAsk: "Click again to erase everything",
      copyChatL: "Copy the conversation",
      chatCopied: "Conversation copied",
      meLabel: "You",
      simplerBtn: "Simpler",
      simplerAsk: "Explain more simply, for a beginner:",
      quizStart: "A mini-quiz of {n} questions! Type your answer right in the chat — I will tell you if you nailed it.",
      quizRight: "Exactly! That is it.",
      quizWrong: "Not quite — the answer is: {a}.",
      quizEnd: "Quiz finished: {g} out of {n}. You are growing like a list after .append()!",
      quizAgainL: "One more quiz!",
      helpList: "I am Pythonchik. Here is what I can do:\n• explain any Python topic — just ask;\n• dissect an error — paste the traceback;\n• tell a fun fact — type “fact”;\n• run a mini quiz — type “quiz”;\n• explain more simply — the 🤔 button under each answer;\n• Alt+P opens me from any page; 🧹 starts a new chat; ⧉ copies the whole one.",
      suggest: "Try asking:"
    },
    tr: {
      name: "Pythonchik",
      fabLabel: "Pythonchik yardımcısını aç",
      close: "Kapat",
      send: "Gönder",
      placeholder: "Python hakkında sor ya da hata metnini yapıştır...",
      copy: "Kopyala",
      copied: "Kod kopyalandı",
      copyFail: "Kopyalanamadı, kodu elle seç",
      tourNext: "İleri",
      tourSkip: "Atla",
      tourFinish: "Tamam",
      tourCounter: "{n} / {m}",
      tourDone: "Tüm site bu kadar. Python öğrenirken bol şans!",
      tourChip: "Tur göster",
      tourBtnL: "Site turunu başlat",
      tourWaitInstall: "Modülleri şimdi indiriyorum — bir an, belki iki. Hazır olunca devam ederiz.",
      padToast: "Kod düzenleyicide — Çalış'a bas",
      whyLabel: "Neden böyle",
      tutPrevL: "Önceki adım",
      tutPauseL: "Otomatik turu duraklat",
      tutPlayL: "Otomatik tura devam",
      fallback: "Bunu henüz bilmiyorum. Aşağıdaki önerilerden birini seç ya da hata metnini yapıştır; ne olduğunu anlatıp bir çözüm önereyim.",
      errIntro: "Hata metnine bakıyorum.",
      errLine: "Sorun {n}. satırda.",
      errLineFile: "Sorun {f} dosyasının {n}. satırında.",
      errUnknownWhat: "Bir hata metni görüyorum ama bu türü tanımıyorum.",
      errUnknownCause: "Son satırı oku: orada hatanın adı ve kısa bir açıklama vardır.",
      errUnknownFix: "Bana yalnızca hatanın son satırını gönder, sade bir dille açıklayayım.",
      errNameWhat: "NameError — Python «{name}» adını bilmiyor.",
      errModuleWhat: "ModuleNotFoundError — Python «{name}» modülünü bulamadı.",
      greetDefault: "Merhaba! Ben Pythonchik, yardımcınım. Python hakkında sor ya da bir hata metni yapıştır; sade bir dille açıklayayım.",
      greetPython: "Merhaba! Python alanındasın. Kodu özgürce yaz, bir hata olursa metnini bana yapıştır.",
      greetCourse: "Merhaba! Python kursundasın. Bir ders konusu anlaşılmaz mı geldi? Sor, kısaca açıklayayım.",
      greetModules: "Merhaba! Bu, modüller bölümü. Python'da modül nedir, öğrenmek ister misin? Sor.",
      greetTasks: "Merhaba! Burası görevler bölümü. Takıldıysan bir konuyu sor, örneğin döngüleri ya da koşulları.",
      greetMorning: "Günaydın! Ben Pythonchik, yardımcınım. Taze kafa döngüleri daha çabuk kavrar — Python hakkında sor ya da hata metnini yapıştır.",
      greetDay: "Merhaba! Ben Pythonchik. Yeni bir şey öğrenmek için harika zaman: Python hakkında sor ya da bir hata metni yapıştır, sade anlatayım.",
      greetEvening: "İyi akşamlar! Ben Pythonchik. Günü tek bir faydalı Python sorusuyla kapatalım mı? Ya da bana bir hata metni at.",
      greetNight: "Ay, ne kadar geç! Ben Pythonchik. Bir dakikalık Python ve yatış — hafif bir şey sor ya da peşini bırakmayan hatayı yapıştır.",
      toPadBtn: "Editöre",
      errChip: "Son hatamı açıkla",
      factChip: "İlginç bilgi",
      newChatL: "Yeni sohbet",
      toTopL: "Sohbetin başına dön",
      rateUpL: "İşime yaradı",
      rateDownL: "Yaramadı",
      rateThanks: "Teşekkürler! İlerisi için not aldım",
      clearAsk: "Her şeyi silmek için tekrar bas",
      copyChatL: "Sohbeti kopyala",
      chatCopied: "Sohbet kopyalandı",
      meLabel: "Sen",
      simplerBtn: "Daha basit",
      simplerAsk: "Yeni başlayana anlatır gibi daha basit anlat:",
      quizStart: "{n} soruluk mini bilgi yarışması! Cevabı doğrudan sohbete yaz — isabet edip etmediğini söyleyeyim.",
      quizRight: "Aynen öyle! Tam isabet.",
      quizWrong: "Pek değil — doğru cevap: {a}.",
      quizEnd: "Yarışma bitti: {n} soruda {g}. Tıpkı .append() sonrası liste gibi büyüyordun!",
      quizAgainL: "Bir yarışma daha!",
      helpList: "Ben Pythonchik. Neler yapabilirim:\n• herhangi bir Python konusunu anlatırım — sadece sor;\n• hatanı çözerim — hata metnini yapıştır;\n• ilginç bilgi veririm — “bilgi” yaz;\n• mini yarışma yaparım — “yarışma” yaz;\n• daha basit anlatırım — cevabın altındaki 🤔 düğmesi;\n• Alt+P ile her sayfadan açılırım; 🧹 yeni sohbet; ⧉ tümünü kopyala.",
      suggest: "Şunu sorabilirsin:"
    }
  };

  function lang() {
    return global.I18n ? global.I18n.lang : "uk";
  }
  /* Загальні ключі інтерфейсу живуть у словнику I18n, а не в TXT асистента. */
  function ui(key) {
    return global.I18n ? global.I18n.t(key) : key;
  }
  /* Рядки є лише uk/en/tr → решту мов беремо з контентного паку за українським оригіналом. */
  function tx(key, vars) {
    const L = lang();
    const own = TXT[L] && TXT[L][key];
    let s = own || TXT.en[key] || TXT.uk[key] || key;
    if (!own && L !== "en" && L !== "tr" && TXT.uk[key]) s = pick({ uk: TXT.uk[key] }) || s;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return s;
  }
  /* Багатомовне поле запису: pick(obj) обирає рядок поточною мовою. */
  function pick(obj) {
    if (!obj) return "";
    if (global.I18n) return global.I18n.localize(obj);
    return obj.en || obj.uk || "";
  }

  /* ---------- База знань ---------- */
  const KB = [
    {
      kw: "print виве вивод вивести друк надруку yazdır ekrana çıkar",
      a: {
        uk: "print() виводить текст або число на екран. Текст пиши в лапках — це рядок.",
        en: "print() shows text or a number on screen. Put text in quotes — that is a string.",
        tr: "print() ekrana metin ya da sayı yazar. Metni tırnak içine al; bu bir dizedir."
      },
      code: "print(\"Привіт, Python!\")\nprint(2026)",
      related: [
        { uk: "Що таке змінна?", en: "What is a variable?", tr: "Değişken nedir?" },
        { uk: "Що таке f-рядок?", en: "What is an f-string?", tr: "f-dize nedir?" }
      ]
    },
    {
      kw: "змінна змінні перемен variable değişken atama",
      a: {
        uk: "Змінна — це ім'я для значення. Ліворуч ім'я, праворуч після = значення.",
        en: "A variable is a name for a value. The name goes on the left, the value after = on the right.",
        tr: "Değişken, bir değerin adıdır. Ad solda, değer = işaretinden sonra sağdadır."
      },
      code: "age = 13\nname = \"Olya\"\nprint(name, age)"
    },
    {
      kw: "input int float зчита зчитув введен клавіатур число ціле дробов oku giriş girdi",
      a: {
        uk: "input() зчитує рядок з клавіатури. Щоб отримати число, обгорни його: int() для цілого, float() для дробового.",
        en: "input() reads a line from the keyboard. To get a number, wrap it: int() for a whole number, float() for a decimal.",
        tr: "input() klavyeden bir satır okur. Sayı almak için sar: tam sayı için int(), ondalık için float()."
      },
      code: "n = int(input())\nx = float(input())\nprint(n + x)",
      related: [
        { uk: "Що таке TypeError?", en: "What is TypeError?", tr: "TypeError nedir?" }
      ]
    },
    {
      kw: "string строк рядк текст dize",
      a: {
        uk: "Рядок — це текст у лапках. Рядки можна склеювати (+) і множити на число (*).",
        en: "A string is text in quotes. Strings can be joined with + and multiplied by a number with *.",
        tr: "Dize, tırnak içindeki metindir. Dizeler + ile birleştirilir ve * ile bir sayıyla çarpılabilir."
      },
      code: "s = \"Py\"\nprint(s + \"thon\")\nprint(s * 2)"
    },
    {
      kw: "len довж длин length uzunluk",
      a: {
        uk: "len() повертає довжину рядка або списку — кількість символів чи елементів.",
        en: "len() returns the length of a string or list — the number of characters or items.",
        tr: "len() bir dizenin ya da listenin uzunluğunu, yani karakter veya öğe sayısını verir."
      },
      code: "print(len(\"Python\"))  # 6\nprint(len([1, 2, 3]))  # 3"
    },
    {
      kw: "if elif else умо умов ветв розгалуж koşul şart eğer",
      a: {
        uk: "if перевіряє умову, elif — наступну умову, else виконується, коли жодна умова не справдилася. Після умови став двокрапку, а тіло пиши з відступом.",
        en: "if checks a condition, elif checks the next one, and else runs when no condition was true. Put a colon after the condition and write the body indented.",
        tr: "if bir koşulu denetler, elif sıradaki koşulu denetler, else hiçbir koşul sağlanmazsa çalışır. Koşuldan sonra iki nokta koy, gövdeyi girintili yaz."
      },
      code: "n = int(input())\nif n > 0:\n    print(\"додатне\")\nelif n < 0:\n    print(\"від'ємне\")\nelse:\n    print(\"нуль\")",
      related: [
        { uk: "Які є оператори порівняння?", en: "What comparison operators are there?", tr: "Karşılaştırma operatörleri nelerdir?" },
        { uk: "Що таке True і False?", en: "What are True and False?", tr: "True ve False nedir?" }
      ]
    },
    {
      kw: "порівн сравн сравнен comparison == != більше менше дорівню buyuk",
      a: {
        uk: "Оператори порівняння: == дорівнює, != не дорівнює, >, <, >=, <=. Результат порівняння — True або False.",
        en: "Comparison operators: == equals, != not equals, >, <, >=, <=. A comparison gives True or False.",
        tr: "Karşılaştırma operatörleri: == eşit, != eşit değil, >, <, >=, <=. Karşılaştırma True ya da False verir."
      },
      code: "print(5 > 3)   # True\nprint(5 == 6)  # False"
    },
    {
      kw: "for range цикл фор рендж діапазона диапазон döngü aralık",
      a: {
        uk: "for проходить по кожному елементу послідовності. range(a, b) дає числа від a до b мінус один.",
        en: "for visits every item of a sequence. range(a, b) gives numbers from a up to b minus one.",
        tr: "for bir dizideki her öğeyi dolaşır. range(a, b) a'dan b-1'e kadar sayılar verir."
      },
      code: "for i in range(1, 6):\n    print(i)  # 1 2 3 4 5",
      related: [
        { uk: "Як працює while?", en: "How does while work?", tr: "while nasıl çalışır?" },
        { uk: "Що робить break?", en: "What does break do?", tr: "break ne yapar?" }
      ]
    },
    {
      kw: "while поки доки whilst während пока цикл shart",
      a: {
        uk: "while повторює блок, поки умова істинна. Усередині циклу обов'язково змінюй умову, інакше цикл ніколи не завершиться.",
        en: "while repeats a block as long as the condition is true. Change the condition inside the loop, or it will never end.",
        tr: "while, koşul doğru olduğu sürece bloğu tekrarlar. Döngünün içinde koşulu değiştir, yoksa döngü hiç bitmez."
      },
      code: "n = 5\nwhile n > 0:\n    print(n)\n    n -= 1"
    },
    {
      kw: "list список списки liste array масив",
      a: {
        uk: "Список — це багато значень під одним ім'ям, у квадратних дужках через кому. Новий елемент додає .append().",
        en: "A list holds many values under one name, in square brackets separated by commas. Use .append() to add an item.",
        tr: "Liste, tek ad altında birçok değeri köşeli parantez içinde virgülle tutar. Yeni öğeyi .append() ekler."
      },
      code: "a = [3, 1, 4]\na.append(5)\nprint(a)  # [3, 1, 4, 5]",
      related: [
        { uk: "Як зробити зріз списку?", en: "How do I slice a list?", tr: "Dilim nedir?" },
        { uk: "Як відсортувати список?", en: "How do I sort a list?", tr: "sorted nasıl kullanılır?" }
      ]
    },
    {
      kw: "індекс индекс index елемент numbering нумерац öğe indis",
      a: {
        uk: "Елементи списку нумеруються з нуля: a[0] — перший, a[-1] — останній.",
        en: "List items are numbered from zero: a[0] is the first, a[-1] is the last.",
        tr: "Liste öğeleri sıfırdan numaralanır: a[0] birinci, a[-1] sonuncudur."
      },
      code: "a = [10, 20, 30]\nprint(a[0])   # 10\nprint(a[-1])  # 30"
    },
    {
      kw: "dict словник словарь dictionary ключ key sözlük anahtar",
      a: {
        uk: "Словник зберігає пари «ключ — значення». Значення дістають за ключем у квадратних дужках.",
        en: "A dictionary stores key-value pairs. Get a value by its key in square brackets.",
        tr: "Sözlük, anahtar-değer çiftleri tutar. Bir değeri köşeli parantez içinde anahtarıyla alırsın."
      },
      code: "d = {\"name\": \"Olya\", \"age\": 13}\nprint(d[\"name\"])  # Olya",
      related: [
        { uk: "Що таке оператор in?", en: "What is the in operator?", tr: "in operatörü nedir?" }
      ]
    },
    {
      kw: "def функц function функція fonksiyon tanımla",
      a: {
        uk: "def створює функцію: ім'я і параметри в дужках, а тіло — нижче з відступом.",
        en: "def creates a function: a name and parameters in brackets, and the body below, indented.",
        tr: "def bir fonksiyon oluşturur: parantez içinde ad ve parametreler, altında girintili gövde."
      },
      code: "def greet(name):\n    print(\"Привіт,\", name)\n\ngreet(\"Olya\")",
      related: [
        { uk: "Навіщо потрібен return?", en: "Why do I need return?", tr: "return neden gerekli?" },
        { uk: "Що таке max()?", en: "What is max()?", tr: "max nedir?" }
      ]
    },
    {
      kw: "return поверн верни поверта результат döndür geri",
      a: {
        uk: "return повертає результат з функції назад у місце виклику. Після return функція одразу завершується.",
        en: "return sends a result from the function back to the caller. After return the function ends immediately.",
        tr: "return fonksiyondan sonucu çağıran yere geri gönderir. return'den sonra fonksiyon hemen biter."
      },
      code: "def add(a, b):\n    return a + b\n\nprint(add(2, 3))  # 5"
    },
    {
      kw: "f-string fstring f-ряд fстрока форматув format f-dize",
      a: {
        uk: "f-рядок підставляє значення змінних просто в текст: перед лапками напиши f, а змінну візьми у фігурні дужки.",
        en: "An f-string puts variable values right into the text: write f before the quotes and take the variable in curly braces.",
        tr: "f-dize, değişken değerlerini doğrudan metne koyar: tırnaktan önce f yaz, değişkeni süslü paranteze al."
      },
      code: "name = \"Olya\"\nprint(f\"Привіт, {name}!\")"
    },
    {
      kw: "modulo остач залиш остаток остаток остатча %  парн непарн",
      a: {
        uk: "Оператор % дає остачу від ділення. Так перевіряють парність: n % 2 == 0 означає, що число парне.",
        en: "The % operator gives the remainder of division. It checks parity: n % 2 == 0 means the number is even.",
        tr: "% operatörü bölmeden kalanı verir. Çiftlik böyle denetlenir: n % 2 == 0 ise sayı çifttir."
      },
      code: "print(7 % 3)  # 1\nprint(8 % 2)  # 0 — число парне"
    },
    {
      kw: "цілочис целочисл integer division ділення націло націло ціла tam bölme //",
      a: {
        uk: "Оператор // ділить націло і відкидає дробову частину. Звичайний / завжди дає float.",
        en: "The // operator divides and drops the fractional part. Plain / always gives a float.",
        tr: "// operatörü tam böler ve ondalık kısmı atar. Düz / her zaman float verir."
      },
      code: "print(7 // 2)  # 3\nprint(7 / 2)   # 3.5"
    },
    {
      kw: "sorted sort reverse сортув упоряд развер спадання зростання sırala tersine",
      a: {
        uk: "sorted() повертає новий відсортований список, а .sort() сортує наявний. Параметр reverse=True сортує за спаданням.",
        en: "sorted() returns a new sorted list, while .sort() sorts the existing one. reverse=True sorts in descending order.",
        tr: "sorted() yeni sıralı bir liste verir, .sort() ise mevcut listeyi sıralar. reverse=True büyükten küçüğe sıralar."
      },
      code: "a = [3, 1, 2]\nprint(sorted(a))                # [1, 2, 3]\nprint(sorted(a, reverse=True))  # [3, 2, 1]"
    },
    {
      kw: "break continue перерв продов пропуск вихід з циклу durdur devam",
      a: {
        uk: "break негайно перериває цикл, а continue пропускає решту поточної ітерації та переходить до наступної.",
        en: "break stops the loop immediately; continue skips the rest of the current iteration and moves to the next one.",
        tr: "break döngüyü hemen durdurur; continue o turun geri kalanını atlayıp sıradakine geçer."
      },
      code: "for i in range(10):\n    if i == 3:\n        continue\n    if i == 6:\n        break\n    print(i)  # 0 1 2 4 5"
    },
    {
      kw: "bool boolean true false буле логічн логич истина dogru mantıksal",
      a: {
        uk: "True і False — булеві значення. Пиши їх з великої літери і без лапок: у лапках це вже рядок.",
        en: "True and False are boolean values. Write them capitalised and without quotes: in quotes it is already a string.",
        tr: "True ve False mantıksal değerlerdir. Büyük harfle ve tırnaksız yaz: tırnak içinde bu artık bir dizedir."
      },
      code: "print(True and False)  # False\nprint(True or False)   # True"
    },
    {
      kw: "upper lower split join метод рядка метод строки метод dize büyük küçük",
      a: {
        uk: "У рядків є корисні методи: .upper() і .lower() змінюють регістр, .split() ріже рядок на список, а .join() склеює список у рядок.",
        en: "Strings have handy methods: .upper() and .lower() change case, .split() cuts a string into a list, and .join() glues a list into a string.",
        tr: "Dizelerin kullanışlı metotları vardır: .upper() ve .lower() büyük/küçük harfi değiştirir, .split() dizeyi listeye böler, .join() listeyi dizede birleştirir."
      },
      code: "s = \"python\"\nprint(s.upper())          # PYTHON\nprint(\"a,b\".split(\",\"))  # ['a', 'b']"
    },
    {
      kw: "import module модуль пакет package math modül імпорт",
      a: {
        uk: "Модуль — це файл із готовим кодом. import підключає його, і функції модуля стають доступні через крапку. Модуль math є в самому Python, його встановлювати не треба.",
        en: "A module is a file with ready code. import connects it, and its functions become available via a dot. The math module ships with Python; nothing to install.",
        tr: "Modül, hazır kod içeren bir dosyadır. import onu bağlar, fonksiyonları noktayla kullanılabilir. math modülü Python ile gelir; kurman gerekmez."
      },
      code: "import math\nprint(math.sqrt(16))  # 4.0"
    },
    {
      kw: "indentation відступ отступ indentationerror табуляц tab пропуск girinti",
      a: {
        uk: "Відступ — це пробіли на початку рядка. Звичайні рядки пишуть від лівого краю, а рядки блоку після двокрапки зсувають вправо, зазвичай на 4 пропуски. Не мішай пропуски й таби.",
        en: "Indentation is the spaces at the start of a line. Ordinary lines are written from the left edge, while the lines of a block after a colon are shifted right, usually by 4 spaces. Do not mix spaces and tabs.",
        tr: "Girinti, satır başındaki boşluklardır. Normal satırlar en soldan yazılır; iki noktadan sonraki bloğun satırları ise sağa, genelde 4 boşluk kaydırılır. Boşlukla sekmeyi karıştırma."
      },
      code: "if True:\n    print(\"так\")  # рівно 4 пропуски"
    },
    {
      kw: "nameerror ім'я имя name error не визнач не найден не знає ad hatası",
      a: {
        uk: "NameError — Python не знає такого імені. Зазвичай змінну ще не створено або в імені є одруківка.",
        en: "NameError — Python does not know that name. Usually the variable was not created yet or the name has a typo.",
        tr: "NameError — Python bu adı bilmiyor. Genelde değişken henüz oluşturulmamıştır ya da adda yazım yanlışı vardır."
      },
      code: "x = 5\nprint(x)  # спочатку створи, потім використовуй"
    },
    {
      kw: "typeerror тип type error операнд concatenate несуміс тип hatası",
      a: {
        uk: "TypeError — операція з'єднала несумісні типи. Найчастіше це спроба додати рядок і число: input() завжди повертає рядок.",
        en: "TypeError — an operation mixed incompatible types. Most often it is adding a string and a number: input() always returns a string.",
        tr: "TypeError — bir işlem uyuşmayan türleri karıştırdı. En sık neden dizeyle sayıyı toplamaktır: input() her zaman dize verir."
      },
      code: "n = int(input())\nprint(\"Вік: \" + str(n))"
    },
    {
      kw: "zerodivision ділення ділити нуль на ноль деление division zero sıfıra bölme",
      a: {
        uk: "ZeroDivisionError — ділення на нуль. На нуль ділити не можна, тому перевіряй дільник перед діленням.",
        en: "ZeroDivisionError — division by zero. Dividing by zero is not allowed, so check the divisor first.",
        tr: "ZeroDivisionError — sıfıra bölme. Sıfıra bölme yapılamaz, önce böleni denetle."
      },
      code: "if b != 0:\n    print(a / b)\nelse:\n    print(\"На нуль ділити не можна\")"
    },
    {
      kw: "indexerror index індекс error вихід виход за меж межа граница index hatası",
      a: {
        uk: "IndexError — індекс виходить за межі списку. Останній елемент має індекс len(a) - 1.",
        en: "IndexError — the index is outside the list. The last item has the index len(a) - 1.",
        tr: "IndexError — indeks listenin dışında. Son öğenin indeksi len(a) - 1'dir."
      },
      code: "a = [1, 2, 3]\nprint(a[len(a) - 1])  # 3"
    },
    {
      kw: "try except виключн исключение error обробл перехоп hata yakala",
      a: {
        uk: "try/except ловить помилку і не дає програмі впастати: у try пишеш ризикований код, а в except — що робити, якщо сталася біда.",
        en: "try/except catches an error so the program does not crash: put the risky code in try, and what to do if it fails in except.",
        tr: "try/except hatayı yakalar ve programın çökmesini engeller: riskli kodu try içine, sorun olunca ne yapılacağını except içine yaz."
      },
      code: "try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print(\"На нуль ділити не можна\")",
      related: [
        { uk: "Що таке ZeroDivisionError?", en: "What is ZeroDivisionError?", tr: "ZeroDivisionError nedir?" },
        { uk: "Навіщо потрібен int()?", en: "Why do I need int()?", tr: "int() neden gerekli?" }
      ]
    },
    {
      kw: "enumerate перелік перебор нумерація з порядковим enumerate say",
      a: {
        uk: "enumerate дає одразу й номер елемента, і сам елемент — зручно, коли під час циклу потрібен його індекс.",
        en: "enumerate gives both the item number and the item itself — handy when a loop needs the index too.",
        tr: "enumerate hem öğe numarasını hem öğenin kendisini verir; döngüde indeks gerekiyorsa çok kullanışlıdır."
      },
      code: "fruits = [\"apple\", \"pear\"]\nfor i, f in enumerate(fruits):\n    print(i, f)  # 0 apple, 1 pear",
      related: [
        { uk: "Як працює цикл for?", en: "How does a for loop work?", tr: "for döngüsü nasıl çalışır?" }
      ]
    },
    {
      kw: "min max sum мінімум максимум maximum сума总金额 en küçük en büyük toplam maksimu",
      a: {
        uk: "min() і max() шукають найменше й найбільше число списку, а sum() додає всі елементи разом.",
        en: "min() and max() find the smallest and largest number of a list, and sum() adds all items together.",
        tr: "min() ve max() listenin en küçük ve en büyük sayısını bulur, sum() ise tüm öğeleri toplar."
      },
      code: "a = [3, 1, 4, 1, 5]\nprint(min(a), max(a), sum(a))  # 1 5 14",
      related: [
        { uk: "Як відсортувати список?", en: "How do I sort a list?", tr: "sorted nasıl kullanılır?" }
      ]
    },
    {
      kw: "round округл заокругл округление yuvarla",
      a: {
        uk: "round() округлює число: без другого аргументу — до цілого, round(x, 2) — до двох знаків після коми.",
        en: "round() rounds a number: with no second argument to a whole number, round(x, 2) to two decimal places.",
        tr: "round() sayıyı yuvarlar: ikinci argüman yoksa tam sayıya, round(x, 2) ise virgülden sonra iki basamağa."
      },
      code: "print(round(3.7))     # 4\nprint(round(2.3456, 2))  # 2.35",
      related: [
        { uk: "Навіщо потрібен //?", en: "Why use //?", tr: "// ne işe yarar?" }
      ]
    },
    {
      kw: "slice зріз срез切片 dilim a[1:3] підмножин",
      a: {
        uk: "Зріз a[start:stop] відрізає шматок списку або рядка: від start до stop, не включаючи stop.",
        en: "A slice a[start:stop] cuts a piece out of a list or string: from start up to stop, not including stop.",
        tr: "Dilim a[start:stop], liste veya dizeden bir parça keser: start'tan stop'a kadar, stop hariç."
      },
      code: "a = [0, 1, 2, 3, 4]\nprint(a[1:4])  # [1, 2, 3]\nprint(a[:3])   # [0, 1, 2]",
      related: [
        { uk: "З чого починається індекс?", en: "What does an index start at?", tr: "indeks kaçtan başlar?" }
      ]
    },
    {
      kw: "membership оператор in чи містить внутри содержит içinde mi var mı",
      a: {
        uk: "Оператор in питає «чи є це тут?»: `if \"a\" in text:` або `if item in list:`. Зворот — not in.",
        en: "The operator in asks \"is it here?\": `if \"a\" in text:` or `if item in list:`. The opposite is not in.",
        tr: "in operatörü «burada mı?» diye sorar: `if \"a\" in text:` ya da `if item in list:`. Tersi not in."
      },
      code: "a = [1, 2, 3]\nprint(2 in a)      # True\nprint(9 not in a)  # True",
      related: [
        { uk: "Як працює if?", en: "How does if work?", tr: "if nasıl çalışır?" }
      ]
    },
    {
      kw: "random випадк случайн rastgele şans рендом",
      a: {
        uk: "Модуль random дає випадкові числа: randint(a, b) — ціле в межах від a до b, а choice(a) — випадковий елемент списку.",
        en: "The random module gives random numbers: randint(a, b) is a whole number between a and b, choice(a) picks a random list item.",
        tr: "random modülü rastgele sayılar verir: randint(a, b) a ile b arasında tam sayı, choice(a) listeden rastgele öğe seçer."
      },
      code: "import random\nprint(random.randint(1, 6))          # кид кубика\nprint(random.choice([\"rock\", \"paper\"]))"
    },
    {
      kw: "tuple кортеж кортежі крот корт tuple demet",
      a: {
        uk: "Кортеж (tuple) — це список, який не можна змінити: створив — і все. Його пишуть у круглих дужках, і він ідеальний для значень-констант (координати, RGB).",
        en: "A tuple is a list you cannot change: once created — that is it. Written in round brackets, perfect for constant values like coordinates or RGB.",
        tr: "tuple değiştirilemez bir listedir: oluşturduktan sonra nokta. Yuvarlak parantezle yazılır; koordinat, RGB gibi sabit değerler için idealdir."
      },
      code: "point = (10, 20)\nprint(point[0])        # 10\n# point[0] = 5         # Помилка! Кортеж незмінний",
      related: [
        { uk: "Що таке список?", en: "What is a list?", tr: "Liste nedir?" }
      ]
    },
    {
      kw: "set множина множества set küme benzersiz уникальн",
      a: {
        uk: "Множина (set) зберігає лише унікальні елементи — дублікати зникають самі. Швидка перевірка «чи є таке?» і перетини/об'єднання.",
        en: "A set keeps only unique items — duplicates vanish on their own. It is fast at \"is it there?\" checks and supports intersections and unions.",
        tr: "kümeler yalnız benzersiz öğeleri tutar — tekrarlar kendiliğinden kaybolur. \"var mı?\" kontrolünde hızlıdır; kesişim ve birleşim destekler."
      },
      code: "words = {\"я\", \"ти\", \"я\"}\nprint(len(words))      # 2 — дублікат зник\nprint(\"ти\" in words)   # True",
      related: [
        { uk: "Як працює in?", en: "How does in work?", tr: "in nasıl çalışır?" }
      ]
    },
    {
      kw: "append insert remove додати видалити список метод append ekle çıkar",
      a: {
        uk: "Список живий: append(x) додає в кінець, insert(i, x) — у позицію i, remove(x) прибирає перше знайдене. Усі три змінюють сам список.",
        en: "A list is alive: append(x) adds at the end, insert(i, x) at position i, remove(x) deletes the first match. All three change the list itself.",
        tr: "liste canlıdır: append(x) sona ekler, insert(i, x) i. sıraya ekler, remove(x) ilk eşleşmeyi siler. Üçü de listeyi değiştirir."
      },
      code: "a = [1, 2]\na.append(3)      # [1, 2, 3]\na.insert(0, 0)   # [0, 1, 2, 3]\na.remove(2)      # [0, 1, 3]",
      related: [
        { uk: "Як працює len()?", en: "How does len() work?", tr: "len() nasıl çalışır?" }
      ]
    },
    {
      kw: "str int float перетворенн перевести конвертац dönüşüm type casting str() int()",
      a: {
        uk: "Типи можна перетворювати: int(\"42\") робить число з рядка, str(42) — навпаки. Класична пастка: input() завжди дає рядок, тому для математики обгорни його в int().",
        en: "Types convert on demand: int(\"42\") turns a string into a number, str(42) the other way. Classic trap: input() always returns a string, so wrap it in int() for math.",
        tr: "Türler istenince dönüşür: int(\"42\") metni sayı yapar, str(42) tam tersi. Klasik tuzak: input() hep metin döner, hesap için int() ile sar."
      },
      code: "age = int(input(\"Скільки тобі років? \"))\nprint(\"Через 5 буде\", str(age + 5) + \"!\")",
      related: [
        { uk: "Як читати з клавіатури?", en: "How to read from keyboard?", tr: "Klavyeden nasıl okunur?" }
      ]
    },
    {
      kw: "коментар коментарі comment注释 yorum # поясн",
      a: {
        uk: "Все після # — коментар: Python його не читає, а людина — так. Пиши коротко «навіщо», а не «що»: код і так показує, що він робить.",
        en: "Everything after # is a comment: Python ignores it, humans read it. Write the why, not the what — the code already shows what it does.",
        tr: "# sonrası yorumdur: Python görmezden gelir, insan okur. Ne yaptığını değil neden yaptığını yaz; kodu zaten kendisi anlatır."
      },
      code: "x = 7  # щасливе число\n# print(x)  — цей рядок вимкнено до кінця прогону",
      related: [
        { uk: "Як працює print()?", en: "How does print() work?", tr: "print() nasıl çalışır?" }
      ]
    },
    {
      kw: "none null нічого порожньо pass boş bir şey yok nothing",
      a: {
        uk: "None — це «нічого», окреме значення (не 0 і не порожній рядок). Функція без return повертає саме None. А pass — порожня дія-заглушка, коли синтаксис вимагає тіло, а робити поки нічого.",
        en: "None means literally \"nothing\" — its own value, not 0 or an empty string. A function without return gives back None. And pass is an empty placeholder statement when the syntax needs a body but you have nothing to do yet.",
        tr: "None kelimenin tam anlamıyla \"hiçbir şey\"dir — 0 ya da boş metin değil. return olmayan fonksiyon None döndürür. pass ise gövde gerekip henüz bir şey yapılmadığında konan boş yer tutucudur."
      },
      code: "def hello():\n    print(\"Привіт\")\n\nx = hello()\nprint(x)   # None — функція нічого не повернула",
      related: [
        { uk: "Як працює return?", en: "How does return work?", tr: "return nasıl çalışır?" }
      ]
    },
    {
      kw: "zip zipує цип pairing спарити eşleştirmek zip()",
      a: {
        uk: "zip() зшиває два списки по позиціях: (імена[0], оцінки[0]), (імена[1], оцінки[1])… Ідеально для «пройти двома списками одночасно».",
        en: "zip() stitches two lists by position: (names[0], grades[0]), (names[1], grades[1])… Perfect for walking two lists at once.",
        tr: "zip() iki listeyi konuma göre diler: (isim[0], not[0]), (isim[1], not[1])… İki listeyi aynı anda gezmek için birebirdir."
      },
      code: "names = [\"Оля\", \"Мак\"]\ngrades = [12, 9]\nfor n, g in zip(names, grades):\n    print(n, \"->\", g)",
      related: [
        { uk: "Як працює for?", en: "How does for work?", tr: "for nasıl çalışır?" }
      ]
    },
    {
      kw: "map filter lambda мап фільтр анонімн fonksiyonu filtre",
      a: {
        uk: "map(f, a) застосовує f до кожного елемента, filter(f, a) лишає ті, де f дала True. Lambda — коротка функція-одноразка всередині виклику.",
        en: "map(f, a) applies f to every item; filter(f, a) keeps items where f returns True. A lambda is a throwaway one-line function written right inside the call.",
        tr: "map(f, a) her öğeye f'yi uygular; filter(f, a) f'nin True olduğu öğeleri bırakır. lambda ise çağrının içinde yazılan tek satırlık geçici fonksiyondur."
      },
      code: "nums = [1, 2, 3, 4]\nsq = list(map(lambda x: x * x, nums))\neven = list(filter(lambda x: x % 2 == 0, nums))",
      related: [
        { uk: "Як працює def?", en: "How does def work?", tr: "def nasıl çalışır?" }
      ]
    },
    {
      kw: "global глобальн змінна всередині функції içinde küresel global",
      a: {
        uk: "Зсередини функції зовнішні змінні видно, але не змінюються: для запису треба global x. Частіша порада — краще повертати значення через return, ніж чіпляти глобал.",
        en: "Inside a function you can read outer variables but not rebind them: writing needs global x. Better habit — return a new value instead of touching globals.",
        tr: "Fonksiyon içinden dış değişkenler okunur ama yeniden atanamaz; yazmak için global x gerekir. Daha iyi alışkanlık: globale dokunmak yerine return ile yeni değer döndürmek."
      },
      code: "score = 0\n\ndef add(n):\n    global score\n    score += n\n\nadd(5)\nprint(score)   # 5",
      related: [
        { uk: "Як працює return?", en: "How does return work?", tr: "return nasıl çalışır?" }
      ]
    },
    {
      kw: "comprehension генератор списку компріхенд список з циклу list comprehension liste anlama",
      a: {
        uk: "Генератор списку — це цикл, що народжує список в один рядок: [x*x for x in a if x > 0]. Читается як речення: «візьми x·x для кожного x, якщо x додатний».",
        en: "A list comprehension is a loop that births a list in one line: [x*x for x in a if x > 0]. Read it as a sentence: take x·x for every x where x is positive.",
        tr: "liste çıkarımı tek satırda liste üreten bir döngüdür: [x*x for x in a if x > 0]. Cümle gibi okunur: her x için x·x, yeter ki x pozitif olsun."
      },
      code: "nums = [1, 2, 3, 4, 5]\nsq = [x * x for x in nums]\neven = [x for x in nums if x % 2 == 0]\nprint(sq, even)",
      related: [
        { uk: "Як працює for?", en: "How does for work?", tr: "for nasıl çalışır?" }
      ]
    },
    {
      kw: "keys values items get словник метод метод字典 sözlük anahtarlar",
      a: {
        uk: "Словник відкривається трьома ключами: keys() — усі ключі, values() — усі значення, items() — пари для циклу. А get(k) повертає значення або заготовку замість помилки, коли ключа немає.",
        en: "A dictionary opens with three keys: keys() lists all keys, values() all values, items() gives pairs for loops. And get(k) returns the value or a fallback instead of crashing on a missing key.",
        tr: "sözlük üç anahtarla açılır: keys() tüm anahtarları, values() tüm değerleri, items() döngü için çiftleri verir. get(k) ise anahtar yoksa çökmek yerine yedek değer döndürür."
      },
      code: "g = {\"uk\": \"Привіт\", \"tr\": \"Merhaba\"}\nprint(g.get(\"de\", \"—\"))   # без помилки: —\nfor lang, word in g.items():\n    print(lang, word)",
      related: [
        { uk: "Що таке словник?", en: "What is a dict?", tr: "sözlük nedir?" }
      ]
    },
    {
      kw: "union intersection difference об'єднання перетин різниця множества күмел кesişim",
      a: {
        uk: "Множини рахують як на гуртожку: union (|) — усе разом без дублів, intersection (&) — спільне, difference (-) — що є в однієї, але не в іншої.",
        en: "Sets do kitchen math: union (|) merges without duplicates, intersection (&) keeps what is shared, difference (-) leaves what only the first set has.",
        tr: "kümeler mutfak matematiği yapar: birleşim (|) tekrarları siler, kesişim (&) ortakları bırakır, fark (-) yalnız ilk kümede olanları verir."
      },
      code: "a = {1, 2, 3}\nb = {3, 4}\nprint(a | b)   # {1, 2, 3, 4}\nprint(a & b)   # {3}\nprint(a - b)   # {1, 2}",
      related: [
        { uk: "Що таке множина?", en: "What is a set?", tr: "kümeler nedir?" }
      ]
    },
    {
      kw: "class клас класи об'єкт ооп class object sinif sınıф",
      a: {
        uk: "class — це креслення нового типу: __init__ зустрічає аргументи й створює поля об'єкта, self — сам об'єкт всередині методів. Навіщо? Тримати дані та дії з ними в одному місці.",
        en: "A class is a blueprint for a new type: __init__ takes the arguments and builds the object's fields, self is the object itself inside methods. Why? Data and the actions on it live together.",
        tr: "class yeni bir türün planıdır: __init__ argümanları alıp alanları kurar, self ise metodların içindeki nesnenin kendisidir. Neden? Veri ve onunla yapılan işler tek yerde durur."
      },
      code: "class Cat:\n    def __init__(self, name):\n        self.name = name\n    def speak(self):\n        print(self.name, \"meow!\")\n\nCat(\"Murzik\").speak()",
      related: [
        { uk: "Як працює def?", en: "How does def work?", tr: "def nasıl çalışır?" }
      ]
    },
    {
      kw: "with open файл читати запис file dosya oku yaz контекст",
      a: {
        uk: "Файли відкривають через with open(\"a.txt\") as f: — крапка з комою обіцяє закрийти файл навіть якщо всередині станеться помилка. mode=\"w\" перезаписує, \"a\" дописує, без mode — читання.",
        en: "Open files with with open(\"a.txt\") as f: — the with-statement promises to close the file even if the body crashes. mode=\"w\" overwrites, \"a\" appends, no mode means reading.",
        tr: "dosyaları with open(\"a.txt\") as f: ile aç — with bloğu, içinde hata olsa bile dosyayı kapatma sözü verir. mode=\"w\" üzerine yazar, \"a\" ekler, mode yoksa okuma."
      },
      code: "with open(\"notes.txt\", \"w\") as f:\n    f.write(\"перший рядок\\n\")\n\nwith open(\"notes.txt\") as f:\n    print(f.read())",
      related: [
        { uk: "Як працює try/except?", en: "How does try/except work?", tr: "try/except nasıl çalışır?" }
      ]
    },
    {
      kw: "sorted key сортування за параметром sıralama anahtar key=",
      a: {
        uk: "sorted(a, key=len) сортує не за значеннями, а за чимось, що ти сам порахуєш: key — це функція-лінійний. За словником: sorted(people, key=lambda p: p[\"age\"]).",
        en: "sorted(a, key=len) sorts not by the values themselves but by whatever you compute: key is the function that measures each item. For dicts: sorted(people, key=lambda p: p[\"age\"]).",
        tr: "sorted(a, key=len) değerlerin kendine göre değil senin hesapladığın şeye göre sıralar: key her öğeyi ölçen fonksiyondur. Sözlükte: sorted(people, key=lambda p: p[\"age\"])."
      },
      code: "words = [\"фікус\", \"ялина\", \"баобаб\"]\nprint(sorted(words, key=len))",
      related: [
        { uk: "Як працює lambda?", en: "How does lambda work?", tr: "lambda nasıl çalışır?" }
      ]
    },
    {
      kw: "count index порахувати скільки разів шукати в списку say index ara",
      a: {
        uk: "a.count(x) — скільки разів x трапляється в списку, a.index(x) — на якій позиції він уперше. index кине ValueError, якщо елемента немає — тоді спершу перевір через in.",
        en: "a.count(x) is how often x appears in the list, a.index(x) is where it first shows up. index throws ValueError when the item is missing — check with in first.",
        tr: "a.count(x) listenin içinde x'in kaç kez geçtiği, a.index(x) ise ilk nerede göründüğü. index öğe yoksa ValueError atar — önce in ile kontrol et."
      },
      code: "a = [1, 2, 2, 3]\nprint(a.count(2))   # 2\nprint(a.index(3))   # 3\nprint(5 in a)       # False",
      related: [
        { uk: "Як працює in?", en: "How does in work?", tr: "in nasıl çalışır?" }
      ]
    },
    {
      kw: "форматування чисел крапка з комою округлення до сотих .2f sayı format",
      a: {
        uk: "f\"{x:.2f}\" лишає два знаки після коми — класика для цін і відсотків. :.0f — без дробів, :>8 — вирівнювання вправо вісімкою.",
        en: "f\"{x:.2f}\" keeps two digits after the dot — the classic for prices and percents. :.0f drops decimals, :>8 right-aligns to width 8.",
        tr: "f\"{x:.2f}\" noktadan sonra iki basamak bırakır — fiyat ve yüzdelerin klasiği. :.0f ondalığı siler, :>8 sağa sekiz genişlikte hizalar."
      },
      code: "price = 19.999\nprint(f\"До сплати: {price:.2f} грн\")   # 20.00",
      related: [
        { uk: "Що таке f-рядок?", en: "What is an f-string?", tr: "f-dize nedir?" }
      ]
    },
    {
      kw: "while True нескінченний цикл вийти з меню menu sonsuz döngü",
      a: {
        uk: "while True — цикл без умови виходу, тому всередині обовʼязково має бути break (або return). Класика: меню, що питає, доки не введеш «q».",
        en: "while True loops forever by design, so a break (or return) inside is mandatory. The classic: a menu that keeps asking until you type q.",
        tr: "while True sonsuz döngüdür, içinde break (ya da return) şarttır. Klasik örnek: sen q yazana kadar soran menü."
      },
      code: "while True:\n    cmd = input(\">> \")\n    if cmd == \"q\":\n        break\n    print(\"Команда:\", cmd)",
      related: [
        { uk: "Як працює break?", en: "How does break work?", tr: "break nasıl çalışır?" }
      ]
    },
    {
      kw: "any all хоча б один всі перевірка истин any() all() herhangi tüm",
      a: {
        uk: "any(iterable) — True, якщо хоча б один елемент істинний; all(iterable) — True, лише якщо всі. Ідеально для перевірок умов списком без зайвих циклів.",
        en: "any(iterable) is True if at least one element is truthy; all(iterable) only if every one is. Perfect for checks over a list without an explicit loop.",
        tr: "any(iterable) en az bir öğe doğruysa True; all(iterable) hepsi doğruysa True. Döngü kurmadan liste üzerinde kontrol için idealdir."
      },
      code: "ages = [12, 15, 19]\nprint(any(a >= 18 for a in ages))  # True\nprint(all(a >= 18 for a in ages))  # False",
      related: [
        { uk: "Що таке генератор списку?", en: "What is a list comprehension?", tr: "List comprehension nedir?" }
      ]
    },
    {
      kw: "dict comprehension генератор словника словник з циклу sözlük anlama dict {}",
      a: {
        uk: "Дикт-компрехенсія будує словник в один рядок: {ключ: значення for ... in ...}. Наприклад, квадрати чисел або перестановка ключів і значень.",
        en: "A dict comprehension builds a dictionary in one line: {key: value for ... in ...}. For example squares of numbers or swapping keys and values.",
        tr: "Sözlük anlama (dict comprehension) sözlüğü tek satırda kurar: {anahtar: değer for ... in ...}. Örneğin kareler ya da anahtar-değer değişimi."
      },
      code: "squares = {n: n * n for n in range(5)}\nprint(squares)  # {0: 0, 1: 1, 2: 4, 3: 9, 4: 16}",
      related: [
        { uk: "Як працює keys(), values(), items()?", en: "How do keys(), values(), items() work?", tr: "keys(), values(), items() nasıl çalışır?" }
      ]
    },
    {
      kw: "подвійний слеш цілочисельне ділення floor // бөлю ділення без остачі",
      a: {
        uk: "// ділить і відкидає дробову частину: 7 // 2 = 3. Зручно для «скільки цілих коробок» чи центрів сітки. Звичайний / завжди дає float.",
        en: "// divides and drops the fraction: 7 // 2 = 3. Handy for \"how many whole boxes\" or grid centers. Plain / always gives a float.",
        tr: "// böler ve ondalık kısmı atar: 7 // 2 = 3. \"Kaç tam kutu\" ya da ızgara merkezi için kullanışlı. Normal / daima float verir."
      },
      code: "print(7 / 2)   # 3.5\nprint(7 // 2)  # 3\nprint(-7 // 2) # -4 (округлення вниз)",
      related: [
        { uk: "Що таке % (остача)?", en: "What is % (modulo)?", tr: "% (kalan) nedir?" }
      ]
    },
    {
      kw: "args kwargs зірочки довільна кількість аргументів іменовані argüman sayı *args **kwargs",
      a: {
        uk: "Зірка в оголошенні функції збирає зайві аргументи: *args — у кортеж, **kwargs — у словник іменованих. Так print() приймає скільки завгодно значень.",
        en: "A star in the definition gathers the extras: *args into a tuple, **kwargs into a dict of named arguments. That is how print() takes any number of values.",
        tr: "Tanımlamada yıldız fazlalıkları toplar: *args demete, **kwargs isimli argümanlar sözlüğe. print() işte böyle istediğin kadar değer alır."
      },
      code: "def log(tag, *args, **kw):\n    print(tag, args, kw)\nlog(\"hi\", 1, 2, lvl=3)",
      related: [
        { uk: "Як працюють функції?", en: "How do functions work?", tr: "Fonksiyonlar nasıl çalışır?" }
      ]
    },
    {
      kw: "finally інакше else у спробі try else блок виконання sonunda finally eninde sonunda",
      a: {
        uk: "try/except має й інші блоки: else виконується, якщо помилки НЕ було, а finally — завжди, навіть із return усередині. finally — місце для закриття файлів і зʼєднань.",
        en: "try/except has more blocks: else runs only when nothing failed, finally runs always — even around a return. finally is where files and connections get closed.",
        tr: "try/except başka bloklara da sahip: else hiçbir şey patlamadığında çalışır, finally ise return olsa bile her zaman çalışır. Dosya ve bağlantı kapatma yeri finally'dir."
      },
      code: "try:\n    n = int(s)\nexcept ValueError:\n    print(\"не число\")\nelse:\n    print(\"ок,\", n)\nfinally:\n    print(\"все одно закрию\")",
      related: [
        { uk: "Як працює try/except?", en: "How does try/except work?", tr: "try/except nasıl çalışır?" }
      ]
    }
  ];

  /* ---------- Міні-квіз у чаті: 5 питань «що надрукує» ---------- */
  const QUIZ = [
    {
      q: { uk: "Що надрукує `print(7 // 2)`?", en: "What does `print(7 // 2)` print?", tr: "`print(7 // 2)` ne yazdırır?" },
      a: "3",
      why: { uk: "// ділить націло: 7 // 2 = 3, остачу просто викидає.", en: "// is floor division: 7 // 2 = 3, the remainder is dropped.", tr: "// tam bölme: 7 // 2 = 3, kalan atılır." }
    },
    {
      q: { uk: "А це? `print(len([1, 2, 3, 4][1:3]))`", en: "And this one? `print(len([1, 2, 3, 4][1:3]))`", tr: "Ya bu? `print(len([1, 2, 3, 4][1:3]))`" },
      a: "2",
      why: { uk: "Зріз [1:3] бере індекси 1 і 2 — це [2, 3], довжина 2.", en: "The slice [1:3] takes indexes 1 and 2 — that is [2, 3], length 2.", tr: "[1:3] dilimi 1 ve 2 indekslerini alır; yani [2, 3], uzunluk 2." }
    },
    {
      q: { uk: "`print(\"ab\" * 3)` — що вийде?", en: "`print(\"ab\" * 3)` — what comes out?", tr: "`print(\"ab\" * 3)` — sonuç ne?" },
      a: "ababab",
      why: { uk: "Рядок можна множити: \"ab\" * 3 склеює його тричі.", en: "Strings multiply: \"ab\" * 3 joins it three times.", tr: "Metin çarpılır: \"ab\" * 3 üç kez birleştirir." }
    },
    {
      q: { uk: "`print(bool([]))` — правда чи ні?", en: "`print(bool([]))` — true or false?", tr: "`print(bool([]))` — doğru mu yanlış mı?" },
      a: "false",
      why: { uk: "Порожня колекція — хибність, тож bool([]) = False.", en: "An empty collection is falsy, so bool([]) = False.", tr: "Boş koleksiyon yanlıştır; bu yüzden bool([]) = False." }
    },
    {
      q: { uk: "Останнє: `print(2 ** 3)`?", en: "Last one: `print(2 ** 3)`?", tr: "Son soru: `print(2 ** 3)`?" },
      a: "8",
      why: { uk: "** — це ступінь: 2 у кубі = 8.", en: "** is exponentiation: 2 cubed = 8.", tr: "** üs alma: 2'nin küpü = 8." }
    }
  ];
  let quiz = null;

  function startQuiz() {
    quiz = { i: 0, good: 0 };
    mood("happy");
    addMsg("bot", tx("quizStart", { n: QUIZ.length }) + "\n\n" + pick(QUIZ[0].q));
  }

  function answerQuiz(msg) {
    const item = QUIZ[quiz.i];
    const ok = norm(msg).includes(item.a.toLowerCase());
    if (ok) quiz.good += 1;
    quiz.i += 1;
    mood(ok ? "happy" : "think");
    const fb = (ok ? "✅ " + tx("quizRight") : "❌ " + tx("quizWrong", { a: item.a })) + " " + pick(item.why);
    if (quiz.i >= QUIZ.length) {
      const res = fb + "\n\n" + tx("quizEnd", { g: quiz.good, n: QUIZ.length });
      const good = quiz.good;
      quiz = null;
      addMsg("bot", res, null, [{ label: tx("quizAgainL"), q: "квіз" }]);
      document.dispatchEvent(new CustomEvent("quizdone", { detail: { good, total: QUIZ.length } }));
    } else {
      addMsg("bot", fb + "\n\n" + pick(QUIZ[quiz.i].q));
    }
    document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "quiz" } }));
  }

  const SUGGEST = [
    { uk: "Міні-квіз 🎲", en: "Mini quiz 🎲", tr: "Mini yarışma 🎲", q: "квіз" },
    { uk: "Як вивести текст?", en: "How do I print text?", tr: "Metin nasıl yazdırılır?", q: "print" },
    { uk: "Що таке змінна?", en: "What is a variable?", tr: "Değişken nedir?", q: "variable" },
    { uk: "Як працює if?", en: "How does if work?", tr: "if nasıl çalışır?", q: "if else" },
    { uk: "Що таке цикл for?", en: "What is a for loop?", tr: "for döngüsü nedir?", q: "for range" }
  ];

  /* ---------- Цікаві факти ---------- */
  const FACTS = {
    uk: [
      "Python називають не на честь змії, а на честь шоу «Моні Пайтон» — а змія просто стала логотипом.",
      "Гвідо ван Россум почав писати Python на різдвяних канікулах 1989 року — як хобі на місяць. Місяць тягне вже 35+ років!",
      "Пробіли в Python — не краса, а закон: покриви відступ — і програма взагалі не запуститься.",
      "Напиши в майданчику import this і запусти — Python покаже свій «Дзен»: 19 філософських правил програмування.",
      "Слово «spam» у прикладах коду — привіт із скетча «Моні Пайтон» про ресторан, де все меню зі шпінату.",
      "На Python працюють NASA, Instagram і Dropbox — від розрахунків ракет до стрічки фото.",
      "Логотип Python — це дві змійки, синя і жовта; вони переплетені у форму літери P.",
      "В Python можна написати «привіт» одним рядком, а можна — цілим ботом. І те, і те починається з print()."
    ],
    en: [
      "Python is named after the show Monty Python, not the snake — the snake just became the logo.",
      "Guido van Rossum started Python as a one-month Christmas hobby in 1989. That month has run for 35+ years now!",
      "In Python, indentation is not decoration but law: misplace spaces and the program will not run at all.",
      "Type import this in the playground and run it — Python will print its own “Zen”: 19 philosophical rules of coding.",
      "The word “spam” in code examples is a nod to the Monty Python sketch about a café where the whole menu is spam.",
      "NASA, Instagram and Dropbox run on Python — from rocket maths to your photo feed.",
      "The Python logo is two snakes, blue and yellow, intertwined into the shape of a letter P.",
      "In Python you can write “hello” in one line or build a whole chatbot — and both start with print()."
    ],
    tr: [
      "Python adını yılanlardan değil, Monty Python şovundan alır; yılan sadece logoya dönüştü.",
      "Guido van Rossum Python'a 1989 Noel tatilinde bir aylık hobi olarak başladı; o ay hâlâ 35 yılı aşkın sürüyor!",
      "Python'da girinti süs değil, yasadır: boşlukları yanlış koyarsan program hiç çalışmaz.",
      "Maidanda import this yaz ve çalıştır — Python kendi “Zen”ini, 19 felsefi kuralını yazdırır.",
      "Kod örneklerindeki “spam” kelimesi, menüsü tamamen spam olan Monty Python faksısından gelir.",
      "NASA, Instagram ve Dropbox Python kullanır — roket hesaplarından fotoğraf akışına kadar.",
      "Python logosu, P harfini oluşturacak şekilde sarılmış mavi ve sarı iki yılandır.",
      "Python'da “merhaba” tek satırla da yazılır, tam bir botla da — ikisi de print() ile başlar."
    ]
  };

  function norm(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-яіїєґ0-9+%\/\-]+/gi, " ");
  }

  function matchKB(question) {
    const q = norm(question);
    if (!q.trim()) return null;
    const words = q.split(" ").filter(Boolean);
    let best = null, bestScore = 0;
    KB.forEach((e) => {
      let score = 0;
      e.kw.toLowerCase().split(" ").forEach((k) => {
        if (k.length <= 1) return;
        /* короткі ключі («на», «if», «int») ловимо лише цілим словом:
           інакше «напиши програму» потрапляє в ZeroDivisionError через «на» */
        if (k.length < 5) { if (words.indexOf(k) !== -1) score++; }
        else if (q.indexOf(k) !== -1) score++;
      });
      if (score > bestScore) { bestScore = score; best = e; }
    });
    return bestScore >= 1 ? best : null;
  }

  /* ---------- Пояснення помилок ---------- */
  const ERR_TYPES = [
    "IndentationError", "ModuleNotFoundError", "SyntaxError", "NameError",
    "TypeError", "ZeroDivisionError", "IndexError", "ValueError",
    "EOFError", "AttributeError", "RecursionError",
    "KeyError", "FileNotFoundError", "KeyboardInterrupt"
  ];

  const ERR = {
    SyntaxError: {
      what: {
        uk: "SyntaxError — Python не зрозумів сам запис команди.",
        en: "SyntaxError — Python could not parse the command itself.",
        tr: "SyntaxError — Python komutun yazılışını anlayamadı."
      },
      cause: {
        uk: "Програма зупиняється ще до першої команди. Найчастіше це незакрита дужка — тоді видно «'(' was never closed» — або незакрита лапка: «unterminated string literal»; буває й символ не за правилами Python.",
        en: "The program stops before its first command. Most often it is an unclosed bracket — the message says “'(' was never closed” — or an unclosed quote: “unterminated string literal”; sometimes a symbol against Python rules.",
        tr: "Program ilk komuttan önce durur. Genelde kapatılmamış parantez — mesaj «'(' was never closed» olur — ya da kapatılmamış tırnak: «unterminated string literal»; bazen de Python kurallarına uymayan bir sembol."
      },
      fix: {
        uk: "Перевір вказаний рядок: закрий усі лапки й дужки, прибери зайві символи.",
        en: "Check the reported line: close all quotes and brackets, remove stray symbols.",
        tr: "Bildirilen satırı denetle: tüm tırnak ve parantezleri kapat, fazladan sembolleri kaldır."
      },
      code: "print(\"Привіт\")  # лапки закрито"
    },
    IndentationError: {
      what: {
        uk: "IndentationError — неправильний відступ.",
        en: "IndentationError — the indentation is wrong.",
        tr: "IndentationError — girinti hatalı."
      },
      cause: {
        uk: "Дві типові причини: звичайний рядок зайво зсунутий управо або рядки одного блоку починаються з різної кількості пропусків.",
        en: "Two typical causes: a plain line shifted right for no reason, or lines of one block starting with different numbers of spaces.",
        tr: "İki yaygın neden: gereksiz yere sağa kaydırılmış düz bir satır ya da aynı bloğun satırlarının farklı sayıda boşlukla başlaması."
      },
      fix: {
        uk: "Якщо вище немає рядка з двокрапкою — прибери пробіли на початку рядка й пиши від лівого краю. У блоці після двокрапки навпаки: тримай однакові 4 пропуски й не мішай пропуски з табами.",
        en: "If there is no colon line above, delete the spaces at the start of the line and write from the left edge. Inside a block after a colon it is the opposite: keep the same 4 spaces and do not mix spaces with tabs.",
        tr: "Yukarıda iki noktalı bir satır yoksa satır başındaki boşlukları sil ve en soldan yaz. İki noktadan sonraki blokta tam tersi: aynı 4 boşluğu koru, boşlukla sekmeyi karıştırma."
      },
      code: "if x > 0:\n    print(\"додатне\")"
    },
    NameError: {
      what: { uk: "", en: "", tr: "" },
      cause: {
        uk: "Змінну чи функцію ще не створено, або в імені є одруківка.",
        en: "The variable or function was not created yet, or the name has a typo.",
        tr: "Değişken ya da fonksiyon henüz oluşturulmamış veya adda yazım yanlışı var."
      },
      fix: {
        uk: "Створи змінну до того, як використовувати її, і перевір написання імені літера за літерою.",
        en: "Create the variable before using it, and check the spelling of the name letter by letter.",
        tr: "Değişkeni kullanmadan önce oluştur ve adı harf harf denetle."
      },
      code: "x = 5\nprint(x)"
    },
    TypeError: {
      what: {
        uk: "TypeError — операція з'єднала несумісні типи даних.",
        en: "TypeError — an operation mixed incompatible data types.",
        tr: "TypeError — bir işlem uyuşmayan veri türlerini karıştırdı."
      },
      cause: {
        uk: "Найчастіше це спроба додати рядок і число: input() завжди повертає рядок.",
        en: "Most often it is adding a string and a number: input() always returns a string.",
        tr: "En sık neden dizeyle sayıyı toplamaktır: input() her zaman dize verir."
      },
      fix: {
        uk: "Перетвори тип: int(input()) для числа або str(x), щоб підставити число в рядок.",
        en: "Convert the type: int(input()) for a number, or str(x) to put a number into a string.",
        tr: "Türü dönüştür: sayı için int(input()), sayıyı dizeye koymak için str(x)."
      },
      code: "n = int(input())\nprint(\"Вік: \" + str(n))"
    },
    ZeroDivisionError: {
      what: {
        uk: "ZeroDivisionError — ділення на нуль.",
        en: "ZeroDivisionError — division by zero.",
        tr: "ZeroDivisionError — sıfıra bölme."
      },
      cause: {
        uk: "Дільник виявився нулем, а на нуль ділити не можна.",
        en: "The divisor turned out to be zero, and dividing by zero is not allowed.",
        tr: "Bölen sıfır çıktı; sıfıra bölme yapılamaz."
      },
      fix: {
        uk: "Перед діленням перевір, чи дільник не дорівнює нулю.",
        en: "Before dividing, check that the divisor is not zero.",
        tr: "Bölmeden önce bölenin sıfır olmadığını denetle."
      },
      code: "if b != 0:\n    print(a / b)\nelse:\n    print(\"На нуль ділити не можна\")"
    },
    IndexError: {
      what: {
        uk: "IndexError — звернення до елемента, якого немає у списку.",
        en: "IndexError — access to an item that the list does not have.",
        tr: "IndexError — listede olmayan bir öğeye erişim."
      },
      cause: {
        uk: "Індекс більший за довжину списку. Останній елемент має індекс len(a) - 1.",
        en: "The index is larger than the list length. The last item has the index len(a) - 1.",
        tr: "İndeks liste uzunluğundan büyük. Son öğenin indeksi len(a) - 1'dir."
      },
      fix: {
        uk: "Перевір довжину списку і не виходь за її межі.",
        en: "Check the list length and stay inside its bounds.",
        tr: "Liste uzunluğunu denetle ve sınırlarının dışına çıkma."
      },
      code: "a = [1, 2, 3]\nif i < len(a):\n    print(a[i])"
    },
    ValueError: {
      what: {
        uk: "ValueError — тип правильний, а саме значення не підходить.",
        en: "ValueError — the type is right but the value itself does not fit.",
        tr: "ValueError — tür doğru ama değerin kendisi uymuyor."
      },
      cause: {
        uk: "Часто це спроба зробити int() з тексту, який не є числом, наприклад int(\"abc\") або порожній input.",
        en: "Often it is int() applied to text that is not a number, like int(\"abc\") or an empty input.",
        tr: "Genelde sayı olmayan bir metne int() uygulamaktır; örneğin int(\"abc\") ya da boş girdi."
      },
      fix: {
        uk: "Переконайся, що у значенні справді число — без літер і зайвих символів.",
        en: "Make sure the value really is a number — no letters or stray symbols.",
        tr: "Değerin gerçekten sayı olduğundan emin ol — harf ya da fazladan sembol olmadan."
      },
      code: "s = input().strip()\nif s.isdigit():\n    print(int(s))"
    },
    EOFError: {
      what: {
        uk: "EOFError — програма чекала введення з клавіатури, а його не було.",
        en: "EOFError — the program waited for keyboard input but none came.",
        tr: "EOFError — program klavye girdisi bekledi ama gelmedi."
      },
      cause: {
        uk: "Код викликано там, де ввести текст неможливо, або введення обірвалося.",
        en: "The code ran where typing input is impossible, or the input ended early.",
        tr: "Kod, girdi yazmanın mümkün olmadığı bir yerde çalıştı ya da girdi erken bitti."
      },
      fix: {
        uk: "Якщо задачу перевіряють автоматично, прибери зайві input(): дані мають надходити самі.",
        en: "If the task is judged automatically, remove extra input() calls: the data arrives on its own.",
        tr: "Görev otomatik değerlendiriliyorsa gereksiz input() çağrılarını kaldır: veri kendi gelir."
      },
      code: "n = int(input())  # лише там, де є що зчитати"
    },
    ModuleNotFoundError: {
      what: { uk: "", en: "", tr: "" },
      cause: {
        uk: "Модуль не встановлено або в його назві є одруківка.",
        en: "The module is not installed or its name has a typo.",
        tr: "Modül kurulu değil ya da adında yazım yanlışı var."
      },
      fix: {
        uk: "Перевір назву модуля. Стандартні модулі, як-от math, працюють одразу; сторонні треба встановити через pip install.",
        en: "Check the module name. Standard modules like math work out of the box; third-party ones need pip install.",
        tr: "Modül adını denetle. math gibi standart modüller hemen çalışır; üçüncü parti modüller pip install ister."
      },
      code: "import math\nprint(math.pi)"
    },
    AttributeError: {
      what: {
        uk: "AttributeError — у цього об'єкта немає такого атрибута чи методу.",
        en: "AttributeError — this object has no such attribute or method.",
        tr: "AttributeError — bu nesnede böyle bir öznitelik ya da metot yok."
      },
      cause: {
        uk: "Метод викликано в об'єкта неправильного типу або в назві методу є одруківка.",
        en: "The method was called on an object of the wrong type, or the method name has a typo.",
        tr: "Metot yanlış türde bir nesne üzerinde çağrıldı ya da metot adında yazım yanlışı var."
      },
      fix: {
        uk: "Перевір, до чого застосовуєш метод: .upper() є у рядків, але не у чисел.",
        en: "Check what you apply the method to: .upper() exists for strings, not for numbers.",
        tr: "Metodu neye uyguladığını denetle: .upper() dizelerde vardır, sayılarda yoktur."
      },
      code: "s = \"python\"\nprint(s.upper())"
    },
    RecursionError: {
      what: {
        uk: "RecursionError — функція викликає сама себе без кінця.",
        en: "RecursionError — the function calls itself endlessly.",
        tr: "RecursionError — fonksiyon kendini sonu olmadan çağırıyor."
      },
      cause: {
        uk: "У рекурсії немає базового випадку або він не спрацьовує, тому виклики ніколи не завершуються.",
        en: "The recursion has no base case, or the base case never triggers, so the calls never finish.",
        tr: "Özyinelemede temel durum yok ya da hiç tetiklenmiyor, bu yüzden çağrılar bitmiyor."
      },
      fix: {
        uk: "Додай умову виходу, за якої функція повертає значення без нового виклику себе.",
        en: "Add an exit condition where the function returns a value without calling itself again.",
        tr: "Fonksiyonun kendini çağırmadan değer döndürdüğü bir çıkış koşulu ekle."
      },
      code: "def f(n):\n    if n <= 0:\n        return 0\n    return f(n - 1)"
    },
    KeyError: {
      what: {
        uk: "KeyError — у словнику немає такого ключа.",
        en: "KeyError — the dictionary has no such key.",
        tr: "KeyError — sözlükte böyle bir anahtar yok."
      },
      cause: {
        uk: "Звернувся до ключа, якого в словнику не існує: зазвичай одруківка або плутанина великої й малої літери.",
        en: "You asked for a key that does not exist in the dictionary: usually a typo or mixed upper/lower case.",
        tr: "Sözlükte olmayan bir anahtar istendi: genelde yazım yanlışı ya da büyük/küçük harf karışıklığı."
      },
      fix: {
        uk: "Візьми значення з запасним варіантом: d.get(key, 0), або спершу перевір «чи є ключ» через in.",
        en: "Use a fallback value: d.get(key, 0), or first check whether the key exists with in.",
        tr: "Yedek değerle al: d.get(key, 0), ya da önce anahtarın var olduğunu in ile denetle."
      },
      code: "d = {\"a\": 1}\nprint(d.get(\"b\", 0))  # 0 замість помилки"
    },
    FileNotFoundError: {
      what: {
        uk: "FileNotFoundError — файл не знайдено за вказаним шляхом.",
        en: "FileNotFoundError — the file was not found at the given path.",
        tr: "FileNotFoundError — dosya verilen yolda bulunamadı."
      },
      cause: {
        uk: "Ім'я чи шлях файлу неправильні, або файл лежить не в тій папці, звідки працює програма.",
        en: "The file name or path is wrong, or the file sits in a different folder than the one the program runs from.",
        tr: "Dosya adı ya da yolu yanlış ya da dosya programın çalıştığı klasörde değil."
      },
      fix: {
        uk: "Перевір назву літера за літерою разом із розширенням (.txt тощо) і поклади файл у ту саму папку, що й програму.",
        en: "Check the name letter by letter together with the extension (.txt and so on) and put the file in the same folder as the program.",
        tr: "Adı uzantıyla (.txt vb.) birlikte harf harf denetle ve dosyayı programla aynı klasöre koy."
      },
      code: "import os\nprint(os.path.exists(\"data.txt\"))  # True чи False"
    },
    KeyboardInterrupt: {
      what: {
        uk: "KeyboardInterrupt — програму зупинили вручну, це не помилка в коді.",
        en: "KeyboardInterrupt — the program was stopped by hand; it is not a bug in the code.",
        tr: "KeyboardInterrupt — program elle durduruldu; bu kodda bir hata değil."
      },
      cause: {
        uk: "Хтось натиснув Ctrl+C — найчастіше тоді, коли цикл «застряг» і крутиться без кінця.",
        en: "Someone pressed Ctrl+C — most often when a loop got stuck and spins forever.",
        tr: "Biri Ctrl+C'ye bastı — genelde sonsuz dönen takılmış bir döngüde olur."
      },
      fix: {
        uk: "Якщо зупинка була випадковою — просто запусти ще раз. Якщо цикл не закінчувався: перевір, що лічильник всередині дійсно змінюється.",
        en: "If the stop was accidental — just run it again. If the loop never ended: check that the counter inside really changes.",
        tr: "Durdurma kaza ile olduysa yeniden çalıştır. Döngü bitmiyorsa: içindeki sayacın gerçekten değiştiğini denetle."
      },
      code: "n = 5\nwhile n > 0:\n    print(n)\n    n -= 1  # лічильник рухається до виходу"
    }
  };

  function explainError(rawText) {
    const s = String(rawText || "");
    let type = null;
    for (let i = 0; i < ERR_TYPES.length; i++) {
      if (s.indexOf(ERR_TYPES[i]) !== -1) { type = ERR_TYPES[i]; break; }
    }
    const parts = [];
    const vars = {};

    const mName = s.match(/name ['\u0022\u2018\u2019\u201C\u201D]([^'\u0022\u2018\u2019\u201C\u201D]+)['\u0022\u2018\u2019\u201C\u201D] is not defined/);
    const mMod = s.match(/No module named ['\u0022]([^'\u0022]+)['\u0022]/);

    let code = null;
    if (type === "NameError") {
      vars.name = mName ? mName[1] : "?";
      parts.push(tx("errNameWhat", vars));
    } else if (type === "ModuleNotFoundError") {
      vars.name = mMod ? mMod[1] : "?";
      parts.push(tx("errModuleWhat", vars));
    }

    if (type && ERR[type]) {
      const e = ERR[type];
      const w = pick(e.what);
      if (w) parts.push(w);
      parts.push(pick(e.cause));
      parts.push(pick(e.fix));
      code = e.code || null;
    } else {
      parts.push(tx("errUnknownWhat"));
      parts.push(tx("errUnknownCause"));
      parts.push(tx("errUnknownFix"));
    }

    const mFile = s.match(/File ['\u0022]([^'\u0022]+)['\u0022],\s*line\s+(\d+)/i);
    const mLine = s.match(/\bline\s+(\d+)/i);
    if (mFile) {
      parts.push(tx("errLineFile", { n: mFile[2], f: mFile[1].split(/[\/\\]/).pop() }));
    } else if (mLine) {
      parts.push(tx("errLine", { n: mLine[1] }));
    }

    return { text: parts.join(" "), code: code };
  }

  function looksLikeError(text) {
    return /traceback/i.test(text) || /[A-Za-z]Error\b/.test(text) || /KeyboardInterrupt\b/.test(text);
  }

  /* ---------- Маскот: статична SVG-розмітка (без користувацьких даних) ---------- */
  const SVG_NS = "http://www.w3.org/2000/svg";
  function mascotSVG(cls) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 96 96");
    svg.setAttribute("class", cls || "pychik-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<g class="pychik-body">' +
        '<path class="pychik-tail" d="M26 74 C10 78 8 62 18 60 C26 58 28 66 22 67" fill="none" stroke-width="6" stroke-linecap="round"/>' +
        '<ellipse class="pychik-head" cx="50" cy="46" rx="30" ry="27"/>' +
        '<path class="pychik-tuft" d="M50 19 C48 12 54 10 56 14 C60 9 66 13 62 19 Z"/>' +
        '<g class="pychik-eye pychik-eye-l">' +
          '<circle class="pychik-sclera" cx="40" cy="43" r="7.5"/>' +
          '<circle class="pychik-pupil" cx="40" cy="44" r="3.2"/>' +
          '<rect class="pychik-lid" x="31" y="33" width="18" height="20" rx="6"/>' +
        '</g>' +
        '<g class="pychik-eye pychik-eye-r">' +
          '<circle class="pychik-sclera" cx="62" cy="43" r="7.5"/>' +
          '<circle class="pychik-pupil" cx="62" cy="44" r="3.2"/>' +
          '<rect class="pychik-lid" x="53" y="33" width="18" height="20" rx="6"/>' +
        '</g>' +
        '<path class="pychik-cheek" d="M31 54 q3 3 6 1" fill="none" stroke-width="2" stroke-linecap="round" opacity=".5"/>' +
        '<path class="pychik-mouth pychik-mouth-smile" d="M44 59 q6 5 12 0" fill="none" stroke-width="3" stroke-linecap="round"/>' +
        '<path class="pychik-mouth pychik-mouth-open" d="M44 57 q6 9 12 0 q-6 3 -12 0 Z" stroke-width="2"/>' +
        '<path class="pychik-mouth pychik-mouth-sad" d="M44 62 q6 -5 12 0" fill="none" stroke-width="3" stroke-linecap="round"/>' +
      '</g>' +
      '<g class="pychik-dots" opacity="0">' +
        '<circle cx="76" cy="22" r="3"/><circle cx="84" cy="14" r="2.4"/><circle cx="90" cy="8" r="2"/>' +
      '</g>';
    return svg;
  }

  /* «Лапка» туторіалу: витягнута вбік +X, тому повертається під кутом до цілі. */
  function pawSVG(cls) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 44 44");
    svg.setAttribute("class", cls || "pychik-paw-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<path d="M2 30 q10 -2 18 -8" fill="none" stroke-width="7" stroke-linecap="round" class="pychik-paw-arm"/>' +
      '<circle cx="25" cy="19" r="8" class="pychik-paw-hand"/>' +
      '<path d="M31 17 l9 -1" fill="none" stroke-width="5.5" stroke-linecap="round" class="pychik-paw-arm"/>';
    return svg;
  }

  /* ---------- Стан ---------- */
  let inited = false;
  let root = null, fab = null, panel = null, msgsEl = null, chipsEl = null,
      inputEl = null, mascotEl = null,
      spotEl = null, petEl = null, pawEl = null, sayEl = null, lockEl = null,
      sayTextEl = null, sayCountEl = null,
      sayPrevBtn = null, sayAutoBtn = null, sayNextBtn = null, saySkipBtn = null,
      devStampEl = null, devTagEl = null, newChatBtn = null;
  let toTopBtn = null, countEl = null;
  let clearArmed = false, clearTimer = null;
  let lastQ = "";
  function disarmClear() {
    clearArmed = false;
    clearTimeout(clearTimer);
    if (!newChatBtn) return;
    newChatBtn.classList.remove("pychik-armed");
    newChatBtn.innerHTML = '<span class="material-icons">restart_alt</span>';
    newChatBtn.setAttribute("aria-label", tx("newChatL"));
  }
  /* Історія введених питань: стрілки вгору/вниз гортають її, як у терміналі */
  const inputHist = [];
  let histIdx = -1, histDraft = "";
  let ctx = { section: "home" };
  let thinkTimer = null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  let cheerTimer = null;
  function mood(name) {
    if (!root) return;
    ["idle", "think", "happy", "sad", "cheer"].forEach((m) => root.classList.remove("mood-" + m));
    const m = ["think", "happy", "sad", "cheer"].indexOf(name) !== -1 ? name : "idle";
    root.classList.add("mood-" + m);
    clearTimeout(cheerTimer);
    /* «чеер» — коротке свято: саме повертається в спокій */
    if (m === "cheer") cheerTimer = setTimeout(() => mood("idle"), 2800);
  }

  /* ---------- Чіпи підказок ---------- */
  const CHIPS = {
    python: ["Як вивести текст?", "Як зчитати input?", "Що таке f-рядок?", "Що таке TypeError?"],
    pythonEn: ["How do I print text?", "How do I read input?", "What is an f-string?", "What is TypeError?"],
    course: ["Що таке змінна?", "Як працює if?", "Що таке цикл for?", "Навіщо потрібен return?"],
    courseEn: ["What is a variable?", "How does if work?", "What is a for loop?", "Why do I need return?"],
    modules: ["Що таке модуль і import?", "Що таке словник dict?", "Що таке список?", "Як відсортувати список?"],
    modulesEn: ["What is a module and import?", "What is a dict?", "What is a list?", "How do I sort a list?"],
    tasks: ["Що таке цикл for?", "Як працює while?", "Що дає оператор %?", "Що роблять break і continue?"],
    tasksEn: ["What is a for loop?", "How does while work?", "What does % do?", "What do break and continue do?"],
    home: ["Міні-квіз 🎲", "Як вивести текст?", "Що таке змінна?", "Як працює if?", "Що таке цикл for?"],
    homeEn: ["Mini quiz 🎲", "How do I print text?", "What is a variable?", "How does if work?", "What is a for loop?"]
  };

  function chipSet() {
    const L = lang();
    const key = (CHIPS[ctx.section] ? ctx.section : "home");
    const ukSet = CHIPS[key];
    if (L === "uk") return ukSet;
    if (L === "en" || L === "tr") return CHIPS[key + "En"];
    return ukSet.map((q) => pick({ uk: q }) || q);
  }

  function renderChips() {
    if (!chipsEl) return;
    while (chipsEl.firstChild) chipsEl.removeChild(chipsEl.firstChild);
    const tourChip = el("button", "pychik-chip pychik-chip-tour", tx("tourChip"));
    tourChip.type = "button";
    tourChip.addEventListener("click", () => { sfx("click"); tour(); });
    chipsEl.appendChild(tourChip);
    if (lastTraceText()) {
      const errChip = el("button", "pychik-chip pychik-chip-err", "🚨 " + tx("errChip"));
      errChip.type = "button";
      errChip.addEventListener("click", () => { sfx("click"); explainLast(); });
      chipsEl.appendChild(errChip);
    }
    chipSet().forEach((q) => {
      const b = el("button", "pychik-chip", q);
      b.type = "button";
      b.addEventListener("click", () => { sfx("click"); ask(q); });
      chipsEl.appendChild(b);
    });
    const factChip = el("button", "pychik-chip", "💡 " + tx("factChip"));
    factChip.type = "button";
    factChip.addEventListener("click", () => { tellFact(); });
    chipsEl.appendChild(factChip);
  }

  /* ---------- Повідомлення ---------- */
  /* Clipboard з фолбеком: у Firefox-приваті та на http:// API буфера може
     не бути — тоді рятує приховане textarea+execCommand. */
  function copyAny(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(false));
      return;
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      done(ok);
    } catch (e) { done(false); }
  }

  function addCodeBlock(container, code) {
    const wrap = el("div", "pychik-code");
    const pre = el("pre", "pychik-pre");
    pre.textContent = code;
    const btn = el("button", "pychik-copy", tx("copy"));
    btn.type = "button";
    btn.addEventListener("click", () => {
      copyAny(code, (ok) => {
        toast(ok ? tx("copied") : tx("copyFail"));
        if (ok) sfx("pop");
      });
    });
    const pad = el("button", "pychik-copy", "📝 " + tx("toPadBtn"));
    pad.type = "button";
    pad.addEventListener("click", () => { sfx("click"); close(); toPad(code); });
    const btns = el("div", "pychik-code-btns");
    btns.appendChild(pad);
    btns.appendChild(btn);
    wrap.appendChild(pre);
    wrap.appendChild(btns);
    container.appendChild(wrap);
  }

  /* `ось так` у відповідях перетворюємо на моноширинні вставки — так читаць
     одразу бачить назви функцій і ключові слова, а не просто лапки. */
  function setBubbleText(bubble, text) {
    const parts = String(text).split(/`([^`\n]{1,80})`/);
    if (parts.length === 1) { bubble.textContent = text; return; }
    parts.forEach((p, i) => {
      if (i % 2) bubble.appendChild(el("code", "pychik-inl", p));
      else if (p) bubble.appendChild(document.createTextNode(p));
    });
  }

  function addRate(bubble) {
    const old = msgsEl.querySelector(".pychik-rate");
    if (old) old.remove();
    const row = el("div", "pychik-rate");
    const up = el("button", "pychik-rate-btn", "👍");
    const down = el("button", "pychik-rate-btn", "👎");
    up.type = down.type = "button";
    up.setAttribute("aria-label", tx("rateUpL"));
    down.setAttribute("aria-label", tx("rateDownL"));
    const done = (key) => {
      let r = { up: 0, down: 0 };
      try { r = JSON.parse(localStorage.getItem(RATE_KEY) || "null") || r; } catch (e) {}
      r[key] = (r[key] || 0) + 1;
      try { localStorage.setItem(RATE_KEY, JSON.stringify(r)); } catch (e) {}
      while (row.firstChild) row.removeChild(row.firstChild);
      row.appendChild(document.createTextNode("🩷 " + tx("rateThanks")));
      row.classList.add("pychik-rate-done");
      sfx("pop");
    };
    up.addEventListener("click", () => done("up"));
    down.addEventListener("click", () => done("down"));
    const simpler = el("button", "pychik-rate-btn", "🤔 " + tx("simplerBtn"));
    simpler.type = "button";
    simpler.addEventListener("click", () => {
      if (!lastQ) return;
      sfx("click");
      ask(tx("simplerAsk") + " " + lastQ);
    });
    row.appendChild(up);
    row.appendChild(down);
    row.appendChild(simpler);
    bubble.appendChild(row);
  }

  function addMsg(who, text, code, suggestions, note) {
    if (!msgsEl) return null;
    const m = el("div", "pychik-msg pychik-msg-" + who);
    const bubble = el("div", who === "bot" ? "pychik-bubble pychik-bubble-bot" : "pychik-bubble pychik-bubble-user");
    setBubbleText(bubble, text);
    m.appendChild(bubble);
    if (code) addCodeBlock(bubble, code);
    if (note) {
      const n = el("div", "pychik-note");
      n.appendChild(el("span", "pychik-note-label", tx("whyLabel") + ":"));
      n.appendChild(document.createTextNode(" " + note));
      bubble.appendChild(n);
    }
    if (suggestions && suggestions.length) {
      const srow = el("div", "pychik-suggest");
      srow.appendChild(el("span", "pychik-suggest-label", tx("suggest")));
      suggestions.forEach((s) => {
        const b = el("button", "pychik-chip", s.label);
        b.type = "button";
        b.addEventListener("click", () => { sfx("click"); ask(s.q); });
        srow.appendChild(b);
      });
      bubble.appendChild(srow);
    }
    /* 👍/👎 — лише на найсвіжішій відповіді: оцінюють Пайтончика, а не музей */
    if (who === "bot" && !restoring) addRate(bubble);
    /* Людина могла загортати вгору, щоб дочитати історію, — не смикаємо
       її назад униз при кожному новому повідомленні. Приклеюємось, лише
       якщо до цього вже були біля самого низу (або відновлюємо чат). */
    const nearBottom = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 80;
    msgsEl.appendChild(m);
    if (nearBottom || restoring) msgsEl.scrollTop = msgsEl.scrollHeight;
    persistMsg(who, text, code);
    return m;
  }

  /* ---------- Пам'ять розмови: останні репліки переживають перезавантаження ---------- */
  const CHAT_KEY = "pychik.chat.v1";
  const CHAT_CAP = 30;
  /* Панель, відкрита в цій сесії, повертається після перезавантаження */
  const OPEN_KEY = "pychik.openSession";
  const RATE_KEY = "pychik.rate.v1";
  let restoring = false;

  function loadChat() {
    try {
      const arr = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]");
      return Array.isArray(arr) ? arr.filter((m) => m && m.t && (m.w === "bot" || m.w === "user")).slice(-CHAT_CAP) : [];
    } catch (e) { return []; }
  }

  function persistMsg(who, text, code) {
    if (restoring) return;
    const arr = loadChat();
    arr.push({ w: who, t: String(text).slice(0, 600), c: code ? String(code).slice(0, 1200) : null });
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(arr.slice(-CHAT_CAP))); } catch (e) { /* приватний режим */ }
  }

  function restoreChat() {
    const saved = loadChat();
    if (!saved.length) { greet(); return; }
    restoring = true;
    saved.forEach((m) => addMsg(m.w, m.t, m.c || null));
    restoring = false;
    transcript = saved.map((m) => ({ me: m.w === "user", text: m.t })).slice(-16);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function clearChat() {
    quiz = null;
    try { localStorage.removeItem(CHAT_KEY); } catch (e) { /* */ }
    transcript = [];
    if (msgsEl) while (msgsEl.firstChild) msgsEl.removeChild(msgsEl.firstChild);
    sfx("pop");
    greet();
  }

  function greet() {
    const g = {
      python: "greetPython", course: "greetCourse", modules: "greetModules",
      tasks: "greetTasks"
    };
    let key = g[ctx.section];
    if (!key) {
      /* на головній вітаємось за часом доби — «пізна» завжди влучніше за «привіт» */
      const h = new Date().getHours();
      key = h < 6 ? "greetNight" : h < 12 ? "greetMorning" : h < 18 ? "greetDay" : h < 23 ? "greetEvening" : "greetNight";
    }
    addMsg("bot", tx(key));
  }

  /* ---------- Факти й пояснення помилки останнього запуску ---------- */
  let lastFact = -1;
  function tellFact() {
    const arr = FACTS[lang()] || FACTS.en;
    let i;
    do { i = Math.floor(Math.random() * arr.length); } while (arr.length > 1 && i === lastFact);
    lastFact = i;
    mood("happy");
    sfx("pop");
    addMsg("bot", "💡 " + arr[i]);
  }

  function lastTraceText() {
    try {
      return global.PythonPad && global.PythonPad.lastTraceback ? (global.PythonPad.lastTraceback() || "") : "";
    } catch (e) { return ""; }
  }

  const TRY_Q = { uk: "Як приборкати помилку: try/except", en: "Tame the error: try/except", tr: "Hatayı yola getir: try/except" };

  function explainLast() {
    const tr = lastTraceText();
    if (!tr) return;
    const lastLine = tr.split("\n").filter(Boolean).slice(-1)[0].slice(0, 120);
    addMsg("user", "🚨 " + lastLine);
    const r = explainError(tr);
    mood("sad");
    const q = pick(TRY_Q);
    addMsg("bot", r.text, r.code, [{ label: q, q: q }]);
  }

  /* ---------- Локальний «мозок» розмови (pychik-ai.js) ---------- */
  const STATS_TXT = {
    uk: { course: "Курс", tasks: "Задачі", modules: "Модулі", ach: "Досягнення", of: "із" },
    en: { course: "Course", tasks: "Tasks", modules: "Modules", ach: "Achievements", of: "of" },
    tr: { course: "Kurs", tasks: "Görevler", modules: "Modüller", ach: "Başarımlar", of: "/" }
  };

  /* «Пов'язані теми» ззапису бази — чіпи з тим самим питанням як запит */
  function relSugs(entry) {
    if (!entry || !entry.related) return null;
    return entry.related.map((o) => {
      const t = pick(o);
      return { label: t, q: t };
    });
  }

  function kbWords() {
    const seen = {};
    KB.forEach((e) => {
      e.kw.toLowerCase().split(" ").forEach((k) => { if (k.length >= 4) seen[k] = 1; });
    });
    return Object.keys(seen);
  }

  /* назву розділу бере з живої навігації — тож вона завжди поточною мовою */
  function routeLabel(route) {
    const node = document.querySelector('.rail-btn[data-route="' + route + '"] .rail-label');
    return node ? node.textContent.trim() : String(route);
  }

  function statsLine() {
    const raw = STATS_TXT[lang()];
    const S = {};
    Object.keys(STATS_TXT.uk).forEach((k) => {
      S[k] = (raw && raw[k]) || pick({ uk: STATS_TXT.uk[k] }) || STATS_TXT.en[k];
    });
    const parts = [];
    try {
      const C = global.Course;
      if (C && C.count) {
        const done = typeof C.done === "function" ? C.done() : C.done;
        parts.push(S.course + ": " + done + " " + S.of + " " + C.count);
      }
    } catch (e) { /* модуль ще не ініціалізований */ }
    try {
      const T = global.Tasks;
      if (T && T.count && T.list) {
        const solved = T.list().filter((x) => T.isSolved(x.id)).length;
        parts.push(S.tasks + ": " + solved + " " + S.of + " " + T.count);
      }
    } catch (e) { /* */ }
    try {
      if (global.Modules && global.Modules.installed) parts.push(S.modules + ": " + global.Modules.installed().length);
    } catch (e) { /* */ }
    try {
      if (global.Achievements && global.Achievements.getUnlocked) parts.push(S.ach + ": " + global.Achievements.getUnlocked().length);
    } catch (e) { /* */ }
    return parts.join(" · ");
  }

  /* Кладемо код у редактор — той самий шлях, що кнопка «приклад» у «Модулях». */
  function toPad(code) {
    const editor = $("#code");
    if (editor && editor.tagName === "TEXTAREA") {
      editor.value = code;
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (global.App && global.App.route) global.App.route("python");
    toast(tx("padToast"));
  }

  function applyAct(act, code) {
    if (!act) return;
    const run = () => {
      if (act === "tour") { tour(); return; }
      if (act === "pad") { if (code) toPad(code); return; }
      if (act === "whatsnew") {
        if (global.AppUpdates && global.AppUpdates.showWhatsNew) global.AppUpdates.showWhatsNew();
        return;
      }
      if (act.indexOf("route:") === 0) {
        if (global.App && global.App.route) global.App.route(act.slice(6));
        return;
      }
      if (act.indexOf("lang:") === 0) {
        if (global.I18n && global.I18n.setLang) global.I18n.setLang(act.slice(5));
        return;
      }
      if (act.indexOf("sound:") === 0) {
        const on = act.slice(6) !== "0";
        try { if (global.Settings) global.Settings.set("sfx", on); } catch (e) { /* */ }
        try { if (global.Audio2 && global.Audio2.setSfx) global.Audio2.setSfx(on); } catch (e) { /* */ }
        try { if (global.Settings && global.Settings.syncUI) global.Settings.syncUI(); } catch (e) { /* */ }
      }
    };
    /* дає користувачеві прочитати репліку, перш ніж екран почне рухатися */
    setTimeout(run, 700);
  }

  /* Місточок: мозок не знає про App, I18n чи Editor — усе це приходить звідси. */
  function aiBridge() {
    return {
      lang: lang,
      section: () => ctx.section,
      kb: (q) => {
        const e = matchKB(q);
        return e ? { a: e.a, code: e.code || null, sugs: relSugs(e) } : null;
      },
      kbWords: kbWords,
      routeLabel: routeLabel,
      goto: (r) => { if (global.App && global.App.route) global.App.route(r); },
      setLang: (c) => { if (global.I18n && global.I18n.setLang) global.I18n.setLang(c); },
      sound: (on) => { try { if (global.Settings) global.Settings.set("sfx", on); } catch (e) { /* */ } },
      whatsNew: () => { if (global.AppUpdates && global.AppUpdates.showWhatsNew) global.AppUpdates.showWhatsNew(); },
      tour: () => tour(),
      name: () => {
        try {
          if (global.Profile && global.Profile.getNickname) return global.Profile.getNickname() || "";
          return localStorage.getItem("app.nickname") || "";
        } catch (e) { return ""; }
      },
      stats: statsLine
    };
  }

  /* Останні репліки — щоб хмарний мозок пам'ятав, про що мова. */
  let transcript = [];

  function aiAsk(question, done) {
    const AI = global.PychikAI;
    if (!AI || !AI.chat) { done(false); return; }
    let settled = false;
    const fin = (r) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      if (!r || !r.text) { done(false); return; }
      mood(r.mood || "happy");
      addMsg("bot", r.text, r.code || null, r.sugs || null, r.why || null);
      transcript.push({ me: true, text: question }, { me: false, text: r.text });
      if (transcript.length > 16) transcript = transcript.slice(-16);
      applyAct(r.act, r.code);
      done(true);
    };
    /* хмара мовчить довше за п'ятнадцять секунд — не будемо тримати користувача в підвішеному стані */
    const guard = setTimeout(() => { try { fin(AI.think(question, aiBridge())); } catch (e) { fin(null); } }, 18000);
    try { AI.chat(question, aiBridge(), transcript, fin); } catch (e) { clearTimeout(guard); fin(null); }
  }

  /* ---------- Мозок ---------- */
  function answer(question) {
    if (quiz && !/(квіз|вікторин|kviz|quiz|yarış)/i.test(question)) {
      answerQuiz(question);
      return;
    }
    if (/(квіз|вікторин|kviz|quiz|yarış)/i.test(question)) {
      startQuiz();
      return;
    }
    if (/^\s*(допомога|меню|help|команди|commands|yapabilir|neler)\b/i.test(question) || question.trim() === "/help") {
      mood("happy");
      addMsg("bot", tx("helpList"), null, [
        { label: pick({ uk: "Міні-квіз 🎲", en: "Mini quiz 🎲", tr: "Mini yarışma 🎲" }), q: "квіз" },
        { label: pick({ uk: "Цікавий факт 💡", en: "Fun fact 💡", tr: "İlginç bilgi 💡" }), q: "факт" }
      ]);
      document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "menu" } }));
      return;
    }
    if (/(^|\s)(факт|цікаве|цікавий|fun.?fact|interesting|fact|bilgi)(\s|$|!|\?)/i.test(question)) {
      tellFact();
      return;
    }
    if (looksLikeError(question)) {
      const r = explainError(question);
      mood("sad");
      const tq = pick(TRY_Q);
      addMsg("bot", r.text, r.code, [{ label: tq, q: tq }]);
      return;
    }
    /* спершу розмовний мозок: він сам звертається до бази знань, коли треба */
    aiAsk(question, (handled) => {
      if (handled) return;
      const entry = matchKB(question);
      if (entry) {
        mood("happy");
        addMsg("bot", pick(entry.a), entry.code || null, relSugs(entry));
      } else {
        mood("sad");
        addMsg("bot", tx("fallback"), null, SUGGEST.map((s) => ({ label: pick(s), q: s.q })));
      }
    });
  }

  function ask(question) {
    const q = String(question || "").trim();
    if (!q) return;
    lastQ = q;
    if (panel && !panel.classList.contains("pychik-open")) open();
    addMsg("user", q);
    mood("think");
    clearTimeout(thinkTimer);
    thinkTimer = setTimeout(() => {
      try { answer(q); } catch (e) { mood("sad"); addMsg("bot", tx("fallback")); }
    }, 320);
  }

  /* ---------- Тур ---------- */
  /* ---------- Туторіал: кроки автопілота ----------
     Кожен крок або «натискає» пункт навігації справжнім кліком (nav+click),
     або підсвічує живий елемент розділу (sel+show). Репліка маскота — у say. */
  const TUTOR_STEPS = [
    { route: "home", sel: "#view-home .hero", act: "show",
      say: {
        uk: "Привіт! Я Пайтончик — твій провідник цим сайтом. Тримайся міцніше за клавіатуру: зараз я покажу тут усе. І ні, я не вкушу, я ж на Python.",
        en: "Hi! I am Pythonchik, your guide around this site. Hold on to your keyboard: I am about to show you everything. And no, I won't bite — I'm written in Python.",
        tr: "Merhaba! Ben Pythonchik, bu sitenin rehberiyim. Klavyeye sıkı tutun: şimdi her yeri göstereceğim. Ve hayır, ısırmam — ben Python'ım."
      } },
    { route: "python", nav: "python", act: "click",
      say: {
        uk: "Оце — Python-майданчик. Натискаю сам, бо мишки в мене немає, є лише лапки. Дивись: справжній клік, справжній перехід!",
        en: "This is the Python playground. I click it myself — I have no mouse, only paws. Look: a real click and a real page switch!",
        tr: "Burası Python alanı. Kendim tıklıyorum — farem yok, sadece patilerim var. Bak: gerçek tıklama, gerçek geçiş!"
      } },
    { route: "python", sel: "#run", act: "click", wait: "install",
      say: {
        uk: "Це «Запуск» — тисну її сам. Спершу вона вантажить потрібні модулі, а вже тоді запускає твій код у браузері.",
        en: "This is Run — I press it myself. First it downloads the modules it needs, and only then it runs your code right in the browser.",
        tr: "Bu Çalıştır düğmesi — kendim basıyorum. Önce gerekli modülleri indirir, sonra kodunu tarayıcıda çalıştırır."
      } },
    { route: "modules", nav: "modules", act: "click",
      say: {
        uk: "Магазинчик модулів: тут живуть бібліотеки. numpy, pandas, навіть qrcode — ставлю їх собі сам і тобі допоможу.",
        en: "The module shop: libraries live here. numpy, pandas, even qrcode — I install them myself and I'll help you too.",
        tr: "Modül dükkânı: kütüphaneler burada yaşar. numpy, pandas, hatta qrcode — kendim kurarım, sana da yardım ederim."
      } },
    { route: "course", nav: "course", act: "click",
      say: {
        uk: "Курс — це сходинки: теорія, приклад і практика. Наступний урок відкривається після розв'язаної практики. Як у житті, тільки добріше.",
        en: "The course is a ladder: theory, example, practice. The next lesson opens once you solve the practice. Like life, but kinder.",
        tr: "Kurs bir merdiven: teori, örnek, alıştırma. Sonraki ders, alıştırmayı çözünce açılır. Hayat gibi ama daha nazik."
      } },
    { route: "course", sel: "#courseList .course-lesson", act: "show",
      say: {
        uk: "Ось урок. Усередині — приклад, який запускається одним дотиком, і задача з автоперевіркою. Перший урок уже чекає на тебе.",
        en: "Here is a lesson. Inside there is an example that runs with one tap and a task with automatic checking. The first lesson is already waiting for you.",
        tr: "İşte bir ders. İçinde tek dokunuşla çalışan bir örnek ve otomatik denetimli bir görev var. İlk ders seni bekliyor."
      } },
    { route: "tasks", nav: "tasks", act: "click",
      say: {
        uk: "Задачі! Тут тренуються перед олімпіадами. Я вірю в тебе більше, ніж у рекурсію без базового випадку.",
        en: "Tasks! This is where people train for olympiads. I believe in you more than in recursion without a base case.",
        tr: "Görevler! Burada olimpiyatlara hazırlanılır. Sana, taban durumu olmayan özyinelemeden daha çok inanıyorum."
      } },
    { route: "tasks", sel: "#tasksList .task-card", act: "show",
      say: {
        uk: "Кожна задача має тести, підказку і чернетку коду. Бали за розв'язок капають у профіль — приємно, як і має бути.",
        en: "Every task has tests, a hint and a code draft. Points for solving it drip into your profile — nice, as it should be.",
        tr: "Her görevde testler, ipucu ve kod taslağı var. Çözünce puanlar profiline işler — olması gerektiği gibi hoş."
      } },
    { route: "games", nav: "games", act: "click",
      say: {
        uk: "Ігри — це законна перерва між задачами. Змійка, сапер, 2048… Обережно: затягує гірше за while True.",
        en: "Games are a legal break between tasks. Snake, minesweeper, 2048… Careful: more addictive than while True.",
        tr: "Oyunlar görevler arasında yasal moladır. Yılan, mayın tarlası, 2048… Dikkat: while True'dan daha bağımlılık yapar."
      } },
    { route: "settings", nav: "settings", act: "click",
      say: {
        uk: "Налаштування: мова, тема, звуки і вся магія зовнішнього вигляду. Там є навіть кнопка «Повторити туторіал» — це ж я!",
        en: "Settings: language, theme, sounds and all the look-and-feel magic. There is even a \"Replay the tutorial\" button — that's me!",
        tr: "Ayarlar: dil, tema, sesler ve tüm görünüm sihri. Orada bir de \"Tur'u tekrar izle\" düğmesi var — yani ben!"
      } },
    { route: "help", nav: "help", act: "click",
      say: {
        uk: "Допомога: відповіді на часті питання та історія оновлень. Я там теж є в списку змін — приємно, знаєте чи.",
        en: "Help: answers to frequent questions and the update history. I am in that changelog too — feels good, you know.",
        tr: "Yardım: sık sorulan sorular ve güncelleme geçmişi. O değişiklik listesinde ben de varım — hoş bir duygu."
      } },
    { fab: true, act: "show",
      say: {
        uk: "А це — я. Натисни на мою мордочку будь-коли: поясню тему, розберу твою помилку чи просто побалакаємо про Python. Бувай, друже!",
        en: "And this is me. Tap my face any time: I'll explain a topic, unpack your error, or we'll just chat about Python. Bye, friend!",
        tr: "Ve bu benim. Yüzüme istediğin an dokun: bir konuyu açıklarım, hatanı çözerim ya da Python hakkında sohbet ederiz. Görüşürüz, dostum!"
      } }
  ];

  let tutor = null; /* { i, auto, done, waiting, steps, timer, tapTimer } */
  let installWait = null; /* { timer, started, waited, shown } — чекання на завантаження модулів */

  const INSTALL_POLL_MS = 320;
  const INSTALL_START_GRACE_MS = 9000;
  const INSTALL_MAX_MS = 300000;

  function goto(routeName) {
    try {
      if (global.App && typeof global.App.route === "function") { global.App.route(routeName); return; }
      if (typeof global.route === "function") { global.route(routeName); return; }
    } catch (e) { /* резервний шлях нижче */ }
    location.hash = routeName;
  }

  function tutorVisible(node) {
    if (!node) return false;
    const r = node.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  function tutorNavBtn(route) {
    return document.querySelector('.rail-btn[data-route="' + route + '"]');
  }
  /* На телефоні більшість пунктів схова за нижньою панеллю, тому Пайтончик
     сам розкриває шторку «Ще» й показує вже на пункт у ній. */
  function tutorMoreBtn() {
    return document.querySelector("#navMore");
  }
  function tutorSheetBtn(route) {
    const sheet = document.querySelector("#moreSheet");
    if (!sheet || sheet.hidden) return null;
    return sheet.querySelector('#moreSheetGrid [data-route="' + route + '"]');
  }
  function tutorCanClick(step) {
    if (!step.nav) return false;
    if (tutorVisible(tutorNavBtn(step.nav))) return true;
    /* сітку шторки будується лише при відкритті, тому перевіряємо саму оболонку */
    return tutorVisible(tutorMoreBtn()) && !!document.querySelector("#moreSheet #moreSheetGrid");
  }
  function tutorTarget(step) {
    if (step.fab) return fab;
    if (step.nav) {
      if (tutor.done) return null;
      const rail = tutorNavBtn(step.nav);
      if (tutorVisible(rail)) return rail;
      const inSheet = tutorSheetBtn(step.nav);
      if (tutorVisible(inSheet)) return inSheet;
      const more = tutorMoreBtn();
      return tutorVisible(more) ? more : null;
    }
    if (step.sel) {
      const list = document.querySelectorAll(step.sel);
      for (let i = 0; i < list.length; i++) if (tutorVisible(list[i])) return list[i];
    }
    return null;
  }
  /* Підсвічуємо лише те, що справді видно. Раніше резервним варіантом міг
     стати неактивний розділ (прямокутник 0x0) — і тоді рамка з бульбашкою
     з'їжджали в лівий верхній кут екрана. */
  function tutorNarrow(node) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const r = node.getBoundingClientRect();
    if (r.width * r.height <= vw * vh * 0.5) return node;
    const kids = node.querySelectorAll("h1, h2, h3, .section-head, .hero-badge, .btn");
    for (let i = 0; i < kids.length; i++) {
      const kr = kids[i].getBoundingClientRect();
      if (kr.width > 10 && kr.height > 10 && kr.width * kr.height <= vw * vh * 0.3) return kids[i];
    }
    return node;
  }
  function tutorSpotTarget(step) {
    const cands = [tutorTarget(step)];
    if (step.route) {
      cands.push(document.querySelector("#view-" + step.route + " .section-head"));
      cands.push(document.querySelector("#view-" + step.route));
    }
    for (let i = 0; i < cands.length; i++) {
      if (tutorVisible(cands[i])) return tutorNarrow(cands[i]);
    }
    return null;
  }
  function clearTutorTimers() {
    if (!tutor) return;
    if (tutor.timer) { clearTimeout(tutor.timer); tutor.timer = null; }
    if (tutor.tapTimer) { clearTimeout(tutor.tapTimer); tutor.tapTimer = null; }
  }
  function slowMotion() {
    return !document.body.classList.contains("reduce-motion");
  }

  function rectBox(node) {
    const r = node.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
  }
  function boxHit(a, b) {
    return a.left < b.left + b.width && b.left < a.left + a.width &&
      a.top < b.top + b.height && b.top < a.top + a.height;
  }
  /* Поле з відступом: щоб маскот не ледь чіпляв краї цілі чи репліки. */
  function inflate(b, m) {
    return { left: b.left - m, top: b.top - m, width: b.width + m * 2, height: b.height + m * 2 };
  }
  function clampBox(x, y, w, h, pad) {
    return {
      left: Math.min(Math.max(pad, x), window.innerWidth - w - pad),
      top: Math.min(Math.max(pad, y), window.innerHeight - h - pad),
      width: w,
      height: h
    };
  }

  function moveSpot(r) {
    const pad = 8;
    spotEl.style.left = (r.left - pad) + "px";
    spotEl.style.top = (r.top - pad) + "px";
    spotEl.style.width = (r.width + pad * 2) + "px";
    spotEl.style.height = (r.height + pad * 2) + "px";
    spotEl.classList.add("pychik-spot-on");
  }
  function hideTourMarks() {
    spotEl.classList.remove("pychik-spot-on");
    petEl.classList.remove("pychik-pet-on");
    pawEl.classList.remove("pychik-paw-on");
  }
  /* Кільце малюється на 8px ширше за ціль — з обох боків. */
  const SPOT_PAD = 8;
  /* Репліка стає у вільну смугу — над кільцем або під ним. На телефоні інакше
     бульбашка наїжджає рівно на те, про що Пайтончик саме говорить. */
  function sayBoxFor(r, w, gap, vh, h) {
    const ring = inflate(r, SPOT_PAD);
    const above = ring.top - gap - h;
    const below = ring.bottom + gap;
    const fitsAbove = above >= gap;
    const fitsBelow = below + h + gap <= vh;
    let top;
    if (fitsAbove && fitsBelow) top = ring.top >= vh - ring.bottom ? above : below;
    else if (fitsAbove) top = above;
    else if (fitsBelow) top = below;
    /* смуги немає ніде: притискаємо до того краю, де цілі більше місця */
    else top = ring.top >= vh - ring.bottom ? above : vh - h - gap;
    return clampBox(r.left + r.width / 2 - w / 2, top, w, h, gap);
  }
  function placeSay(r) {
    const w = Math.min(340, window.innerWidth - 20);
    const gap = 10, vh = window.innerHeight;
    sayEl.style.width = w + "px";
    let box = sayBoxFor(r, w, gap, vh, sayEl.offsetHeight || 140);
    sayEl.style.left = box.left + "px";
    sayEl.style.top = box.top + "px";
    /* Висоту рахуємо до перебирання тексту — на телефоні вона росте на 1-2 рядки,
       і бульбашка сідає на ціль. Переміряємо й поправимо. */
    const real = sayEl.offsetHeight;
    if (Math.abs(real - box.height) > 2) {
      box = sayBoxFor(r, w, gap, vh, real);
      sayEl.style.left = box.left + "px";
      sayEl.style.top = box.top + "px";
    }
    return box;
  }
  /* Маскот шукає місце поруч із ціллю, що не перекриває ані ціль, ані репліку.
     Не знайшов — краще вже сховатися, ніж лізти лапками просто в текст. */
  function movePet(r, sayBox) {
    const pr = petEl.getBoundingClientRect();
    const pw = Math.round(pr.width) || petEl.offsetWidth || 104;
    const ph = Math.round(pr.height) || petEl.offsetHeight || 104;
    /* 18px: кільце малюється на 8px ширше за ціль, ще ~8px може додати анімація
       й округлення вимірювань — з таким запасом маскот не зачіпає рамку навіть
       на вузькому екрані, де він менший за 104px */
    const clear = 18;
    /* кандидат має починатися ЗА межами кільця clear: якщо відступ менший,
       кожен варіант «врізається» в ціль і маскот зникає з усього туру */
    const gap = clear + 2;
    const rt = inflate(r, clear), st = sayBox ? inflate(sayBox, 8) : null;
    const cands = [
      [r.right + gap, r.top + r.height / 2 - ph / 2],
      [r.left - gap - pw, r.top + r.height / 2 - ph / 2],
      [r.left + r.width / 2 - pw / 2, r.bottom + gap],
      [r.left + r.width / 2 - pw / 2, r.top - gap - ph]
    ];
    for (let i = 0; i < cands.length; i++) {
      const box = clampBox(cands[i][0], cands[i][1], pw, ph, 6);
      if (boxHit(box, rt)) continue;
      if (st && boxHit(box, st)) continue;
      petEl.style.transform = "translate(" + Math.round(box.left) + "px," + Math.round(box.top) + "px)";
      petEl.classList.add("pychik-pet-on");
      return { x: box.left + pw / 2, y: box.top + ph / 2 };
    }
    petEl.classList.remove("pychik-pet-on");
    pawEl.classList.remove("pychik-paw-on");
    return null;
  }
  /* Лапка тягнеться від маскота до центра елемента й повертається в його бік. */
  function aimPaw(from, r) {
    if (!from) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = cx - from.x, dy = cy - from.y;
    const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const reach = Math.max(46, len - Math.max(r.width, r.height) / 2 - 8);
    const d = Math.min(reach, len - 8);
    const px = from.x + (dx / len) * d;
    const py = from.y + (dy / len) * d;
    pawEl.style.transform = "translate(" + Math.round(px - 22) + "px," + Math.round(py - 22) +
      "px) rotate(" + Math.atan2(dy, dx).toFixed(3) + "rad)";
    pawEl.classList.add("pychik-paw-on");
  }
  function tapAt(r) {
    const tap = el("div", "pychik-tap");
    tap.style.left = (r.left + r.width / 2 - 24) + "px";
    tap.style.top = (r.top + r.height / 2 - 24) + "px";
    /* саме всередині .pychik: звідти успадковується --pychik-z */
    (root || document.body).appendChild(tap);
    setTimeout(() => { if (tap.parentNode) tap.parentNode.removeChild(tap); }, 750);
  }

  function tutorSayTexts() {
    if (!tutor) return;
    const step = tutor.steps[tutor.i];
    sayTextEl.textContent = installWait && installWait.shown ? tx("tourWaitInstall") : pick(step.say);
    sayCountEl.textContent = tx("tourCounter", { n: tutor.i + 1, m: tutor.steps.length });
    sayNextBtn.textContent = tutor.i === tutor.steps.length - 1 ? tx("tourFinish") : tx("tourNext");
    sayPrevBtn.disabled = tutor.i === 0;
    const ico = sayAutoBtn.querySelector(".material-icons");
    if (ico) ico.textContent = tutor.auto ? "pause" : "play_arrow";
    sayAutoBtn.setAttribute("aria-label", tx(tutor.auto ? "tutPauseL" : "tutPlayL"));
  }
  /* scroll=true — одразу після справжнього переходу: нова сторінка може зберегти
     старий зсув, і інакше підсвітка лізе за край екрана.
     При прокрутці самим користувачем чіпати зсув не можна — це брало б сторінку замість нього. */
  /* Спотлайт, репліка й маскот розставляються одним викликом: на вузькому
     екрані окремі кроки роз'їжджалися, і бульбашка сідала на ціль. */
  function tourShow(r) {
    moveSpot(r);
    aimPaw(movePet(r, placeSay(r)), r);
  }
  function tutorReposition(scroll) {
    if (!tutor) return;
    if (holdForModal(tutor.steps[tutor.i])) return;
    const target = tutorSpotTarget(tutor.steps[tutor.i]);
    if (!target) { tutorNowhere(); return; }
    if (scroll) {
      try { target.scrollIntoView({ block: "center", behavior: "auto" }); } catch (e) { /* старі браузери */ }
    }
    tourShow(rectBox(target));
  }
  /* Цілі немає взагалі: краще вже чиста репліка внизу, ніж рамка в куті екрана. */
  function tutorNowhere() {
    hideTourMarks();
    placeSay({
      left: 0, top: 0, width: window.innerWidth, height: window.innerHeight,
      right: window.innerWidth, bottom: window.innerHeight
    });
  }
  /* ---------- Блокування сторінки й чекання на модулі ---------- */
  function setTourLock(on) {
    if (root) root.classList.toggle("tour-locking", !!on);
  }
  function installerBusyNow() {
    const I = global.Installer;
    return !!(I && typeof I.busy === "function" && I.busy());
  }
  function installerReadyNow() {
    const I = global.Installer;
    return !!(I && typeof I.recommendedDone === "function" && I.recommendedDone());
  }
  function stopInstallWait() {
    if (!installWait) return;
    clearInterval(installWait.timer);
    installWait = null;
    if (tutor) tutor.waiting = false;
  }
  /* «Запуск» відкриває вікно завантаження модулів. Автопілот завмирає, доки
     пакети не приїдуть, — інакше тур пробіг би повз сам процес установлення. */
  function waitForInstall() {
    if (!tutor || !global.Installer || installerReadyNow()) return;
    stopInstallWait();
    tutor.waiting = true;
    if (tutor.timer) { clearTimeout(tutor.timer); tutor.timer = null; }
    installWait = {
      started: false, waited: 0, shown: false,
      timer: setInterval(pollInstallWait, INSTALL_POLL_MS)
    };
  }
  /* Готове вікно встановлення чекає на клік «Закрити» — під час туру його
     замість користувача закриваємо самі, інакше воно лишалося під шаром. */
  function closeInstallerModal() {
    const b = document.querySelector("#installerModal .ip-actions button");
    if (b && !b.disabled) b.click();
  }
  function pollInstallWait() {
    if (!tutor || !installWait) return;
    /* готовність перевіряємо першою: відкрите вікно «Готово!» раніше вічно
       тримало тур на цьому кроці, бо кнопка в ньому нікому не потрібна */
    if (installerReadyNow()) { closeInstallerModal(); releaseInstallWait(true); return; }
    if (installerBusyNow() || document.querySelector("#installerModal")) {
      installWait.started = true;
      installWait.waited = 0;
      /* вікно установщика має z-index 98 — воно під блокуючим шаром, тому на
         час його відкриття шар знімаємо, інакше кнопку в вікні не натиснути */
      setTourLock(false);
      if (!installWait.shown) {
        installWait.shown = true;
        spotEl.classList.remove("pychik-spot-on");
        mood("think");
        tutorSayTexts();
      }
      return;
    }
    installWait.waited += INSTALL_POLL_MS;
    if (installWait.waited > (installWait.started ? INSTALL_MAX_MS : INSTALL_START_GRACE_MS)) {
      releaseInstallWait(false);
    }
  }
  function releaseInstallWait(completed) {
    stopInstallWait();
    if (!tutor) return;
    setTourLock(true);
    mood(completed ? "happy" : "idle");
    tutorSayTexts();
    tutorReposition();
    if (completed && tutor.auto) {
      tutor.timer = setTimeout(tutorNext, slowMotion() ? 1500 : 80);
      return;
    }
    armAutoTimer();
  }
  function armAutoTimer() {
    if (!tutor || !tutor.auto || tutor.waiting) return;
    if (tutor.timer) clearTimeout(tutor.timer);
    const step = tutor.steps[tutor.i];
    tutor.timer = setTimeout(() => { if (tutor && tutor.auto) tutorNext(); },
      step.act === "click" ? 6400 : 4600);
  }

  /* ---------- Чекання на вікно, що відкрилося поверх сторінки ---------- */
  /* Шар туру має z-index 1500 — він вищий за будь-яке вікно. Без паузи кільце
     світило б крізь «З якого пристрою ви заходите?» у порожнечу за ним.
     Шторку «Ще» не чекаємо: тур сам її відкриває на своїх кроках. */
  const MODAL_HOLD_SELECTORS = [
    ".wn-backdrop", ".ob-backdrop", ".device-ask", ".av-modal-backdrop",
    ".gs-backdrop", ".ht-backdrop", ".vlt-backdrop"
  ];
  function tourModalUp() {
    for (let i = 0; i < MODAL_HOLD_SELECTORS.length; i++) {
      const nodes = document.querySelectorAll(MODAL_HOLD_SELECTORS[i]);
      for (let j = 0; j < nodes.length; j++) {
        const n = nodes[j];
        if (n.hidden) continue;
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        if (Number(cs.opacity) < 0.05) continue;
        const r = n.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return true;
      }
    }
    return false;
  }
  let modalHold = null;   /* крок, заморожений відкритим вікном */
  let modalWatch = null;  /* стежимо весь час туру: вікно може з'явитися на рівному місці */
  function stopModalHold() {
    if (!modalHold) return;
    modalHold = null;
    if (tutor) tutor.waiting = false;
  }
  function startModalWatch() {
    if (modalWatch) return;
    modalWatch = setInterval(pollModalHold, INSTALL_POLL_MS);
  }
  function stopModalWatch() {
    if (modalWatch) { clearInterval(modalWatch); modalWatch = null; }
    stopModalHold();
  }
  function resumeAfterModal() {
    const step = modalHold.step;
    stopModalHold();
    setTourLock(true);
    mood("idle");
    tutorSayTexts();
    tutorPlace(step);
    armAutoTimer();
  }
  function pollModalHold() {
    if (!tutor || installWait) return;
    if (modalHold) { if (!tourModalUp()) resumeAfterModal(); return; }
    if (tourModalUp()) holdForModal(tutor.steps[tutor.i]);
  }
  function holdForModal(step) {
    /* установщик має власний чекач — не плутати два одночасно */
    if (!tutor || installWait || !tourModalUp()) return false;
    modalHold = { step: step };
    startModalWatch();
    clearTutorTimers();
    tutor.waiting = true;
    setTourLock(false);
    hideTourMarks();
    tutorNowhere();
    return true;
  }

  /* «Натискання» елемента: кільце, звук і справжній клік. */
  function tutorPoke(node) {
    tapAt(node.getBoundingClientRect());
    sfx("pop");
    node.click();
  }
  function tutorPlace(step) {
    if (holdForModal(step)) return;
    const target = tutorSpotTarget(step);
    if (!target) { tutorNowhere(); return; }
    try { target.scrollIntoView({ block: "center", behavior: slowMotion() ? "smooth" : "auto" }); } catch (e) { /* старі браузери */ }
    setTimeout(() => {
      if (!tutor) return;
      if (holdForModal(step)) return;
      tourShow(rectBox(target));
      if (step.act !== "click") return;
      if (!step.nav) {
        /* крок без навігації тисне свою кнопку — і, якщо вона щось вантажить, чекаємо */
        const node = tutorTarget(step);
        if (!node) return;
        tutorPoke(node);
        if (step.wait === "install") waitForInstall();
        return;
      }
      const rail = tutorNavBtn(step.nav);
      const more = tutorMoreBtn();
      tutor.tapTimer = setTimeout(() => {
        if (!tutor) return;
        if (tutorVisible(rail)) { tutor.done = true; tutorPoke(rail); return; }
        if (!tutorVisible(more)) { goto(step.route); return; }
        /* телефон: спершу «натискаємо» «Ще», дочекуємось шторки — і тоді сам пункт */
        tutorPoke(more);
        tutor.tapTimer = setTimeout(() => {
          if (!tutor) return;
          tutorReposition();
          const inSheet = tutorSheetBtn(step.nav);
          if (!tutorVisible(inSheet)) { goto(step.route); return; }
          tutor.tapTimer = setTimeout(() => {
            if (!tutor) return;
            tutor.done = true;
            tutorPoke(inSheet);
          }, slowMotion() ? 760 : 60);
        }, slowMotion() ? 320 : 30);
      }, slowMotion() ? 980 : 80);
    }, slowMotion() ? 430 : 40);
  }
  function tutorGo(i) {
    if (!tutor) return;
    clearTutorTimers();
    stopInstallWait();
    stopModalHold();
    setTourLock(true);
    tutor.i = Math.min(Math.max(0, i), tutor.steps.length - 1);
    tutor.done = false;
    const step = tutor.steps[tutor.i];
    if (step.route && !tutorCanClick(step)) goto(step.route);
    tutorSayTexts();
    tutorPlace(step);
    armAutoTimer();
  }
  /* user=true — це клік самої людини: вона має право піти далі навіть тоді,
     коли автопілот ще чекає на завантаження модулів. */
  function tutorNext(user) {
    if (!tutor || (tutor.waiting && !user)) return;
    if (tutor.i >= tutor.steps.length - 1) { endTour(true); return; }
    tutorGo(tutor.i + 1);
  }
  function tutorPrev() { if (tutor) tutorGo(tutor.i - 1); }
  function tutorToggleAuto() {
    if (!tutor) return;
    tutor.auto = !tutor.auto;
    clearTutorTimers();
    tutorSayTexts();
    sfx("click");
    if (tutor.auto && !tutor.waiting) tutor.timer = setTimeout(tutorNext, 2400);
  }
  function endTour(finished) {
    clearTutorTimers();
    stopInstallWait();
    stopModalWatch();
    tutor = null;
    setTourLock(false);
    spotEl.classList.remove("pychik-spot-on");
    petEl.classList.remove("pychik-pet-on");
    pawEl.classList.remove("pychik-paw-on");
    sayEl.classList.remove("pychik-say-open");
    try { localStorage.setItem(TOUR_KEY, "1"); } catch (e) {}
    if (finished) {
      toast(tx("tourDone"));
      mood("happy");
      sfx("success");
    }
  }
  function tour(routeName) {
    if (!inited) init();
    if (!root) return;
    let steps = TUTOR_STEPS;
    if (routeName) {
      const one = TUTOR_STEPS.filter((s) => s.route === routeName || s.nav === routeName);
      if (one.length) steps = one;
    }
    if (panel && panel.classList.contains("pychik-open")) close();
    stopInstallWait();
    stopModalWatch();
    tutor = { i: -1, auto: true, done: false, waiting: false, steps: steps, timer: null, tapTimer: null };
    startModalWatch();
    setTourLock(true);
    sayEl.classList.add("pychik-say-open");
    mood("happy");
    sfx("pop");
    tutorGo(0);
  }

  /* ---------- Відкриття / закриття ---------- */
  function open() {
    if (!inited) init();
    if (!panel) return;
    panel.classList.add("pychik-open");
    root.classList.add("pychik-open");
    fab.setAttribute("aria-expanded", "true");
    sfx("pop");
    if (!msgsEl.childNodes.length) restoreChat();
    renderChips();
    try { sessionStorage.setItem(OPEN_KEY, "1"); } catch (e) {}
    setTimeout(() => { if (inputEl) inputEl.focus(); }, 220);
  }

  function close() {
    if (!panel) return;
    panel.classList.remove("pychik-open");
    root.classList.remove("pychik-open");
    fab.setAttribute("aria-expanded", "false");
    try { sessionStorage.removeItem(OPEN_KEY); } catch (e) {}
  }

  function toggle() {
    if (panel && panel.classList.contains("pychik-open")) close();
    else open();
  }

  /* ---------- Побудова DOM ---------- */
  function buildDOM() {
    root = el("div", "pychik mood-idle");

    spotEl = el("div", "pychik-spot");
    lockEl = el("div", "pychik-lock");
    lockEl.setAttribute("aria-hidden", "true");
    petEl = el("div", "pychik-pet");
    petEl.appendChild(mascotSVG("pychik-svg pychik-svg-pet"));
    pawEl = el("div", "pychik-paw");
    pawEl.appendChild(pawSVG("pychik-svg-paw"));

    sayEl = el("div", "pychik-say");
    sayEl.setAttribute("role", "dialog");
    sayEl.setAttribute("aria-label", tx("name"));
    sayTextEl = el("div", "pychik-say-text");
    sayEl.appendChild(sayTextEl);
    const sfoot = el("div", "pychik-say-foot");
    sayPrevBtn = el("button", "pychik-say-ico");
    sayPrevBtn.type = "button";
    sayPrevBtn.innerHTML = '<span class="material-icons">chevron_left</span>';
    sayPrevBtn.setAttribute("aria-label", tx("tutPrevL"));
    sayPrevBtn.addEventListener("click", () => { sfx("click"); tutorPrev(); });
    sayAutoBtn = el("button", "pychik-say-ico");
    sayAutoBtn.type = "button";
    sayAutoBtn.innerHTML = '<span class="material-icons">pause</span>';
    sayAutoBtn.setAttribute("aria-label", tx("tutPauseL"));
    sayAutoBtn.addEventListener("click", tutorToggleAuto);
    sayCountEl = el("span", "pychik-say-count");
    sayNextBtn = el("button", "pychik-say-next", tx("tourNext"));
    sayNextBtn.type = "button";
    sayNextBtn.addEventListener("click", () => { sfx("click"); tutorNext(true); });
    /* \u00AB\u041F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u0438\u00BB \u0441\u043B\u043E\u0432\u043E\u043C, \u0430 \u043D\u0435 \u0445\u0440\u0435\u0441\u0442\u0438\u043A\u043E\u043C: \u0433\u0430\u0439\u0434 \u043C\u0430\u0439\u0436\u0435 \u043D\u0456\u0445\u0442\u043E \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0443\u0454, \u0456
     \u043B\u044E\u0434\u0438 \u0445\u043E\u0447\u0443\u0442\u044C \u043E\u0434\u0440\u0430\u0437\u0443 \u043F\u043E\u0447\u0430\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0443. */
    saySkipBtn = el("button", "pychik-say-skip", tx("tourSkip"));
    saySkipBtn.type = "button";
    saySkipBtn.addEventListener("click", () => { sfx("click"); endTour(false); });
    sfoot.appendChild(sayPrevBtn);
    sfoot.appendChild(sayAutoBtn);
    sfoot.appendChild(sayCountEl);
    sfoot.appendChild(saySkipBtn);
    sfoot.appendChild(sayNextBtn);
    sayEl.appendChild(sfoot);

    fab = el("button", "pychik-fab");
    fab.type = "button";
    fab.setAttribute("aria-label", tx("fabLabel"));
    fab.setAttribute("aria-expanded", "false");
    fab.appendChild(mascotSVG("pychik-svg pychik-svg-fab"));
    fab.addEventListener("click", () => { sfx("click"); toggle(); });

    /* На телефоні кнопка висить прямо над останнім рядом списку й закриває
       собою клавіші калькулятора та перемикачі налаштувань. Гортаємо вниз —
       ховаємо її за край, поїхав угору чи до кінця сторінки — повертаємо. */
    let fabY = window.scrollY || 0;
    window.addEventListener("scroll", () => {
      if (!fab) return;
      const y = window.scrollY || 0;
      const dy = y - fabY;
      fabY = y;
      if (Math.abs(dy) < 8) return;
      if (panel && panel.classList.contains("pychik-open")) return;
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 24;
      fab.classList.toggle("tucked", dy > 0 && !atEnd);
    }, { passive: true });

    panel = el("div", "pychik-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", tx("name"));

    const head = el("div", "pychik-head");
    mascotEl = mascotSVG("pychik-svg pychik-svg-head");
    head.appendChild(mascotEl);
    head.appendChild(el("span", "pychik-title", tx("name")));
    devTagEl = el("span", "pychik-dev-tag", ui("pychik.devStamp"));
    head.appendChild(devTagEl);
    const tourBtn = el("button", "pychik-head-btn");
    tourBtn.type = "button";
    tourBtn.innerHTML = '<span class="material-icons">explore</span>';
    tourBtn.setAttribute("aria-label", tx("tourBtnL"));
    tourBtn.addEventListener("click", () => { sfx("click"); tour(); });
    head.appendChild(tourBtn);
    newChatBtn = el("button", "pychik-head-btn");
    newChatBtn.type = "button";
    newChatBtn.innerHTML = '<span class="material-icons">restart_alt</span>';
    newChatBtn.setAttribute("aria-label", tx("newChatL"));
    newChatBtn.addEventListener("click", () => {
      /* Випадковий клік не повинен спалювати розмову: перший друк —
         «впевнений?», другий (або таймер у 3 с) — справді стирає */
      if (!clearArmed && msgsEl && msgsEl.querySelectorAll(".pychik-msg").length > 1) {
        clearArmed = true;
        newChatBtn.classList.add("pychik-armed");
        newChatBtn.innerHTML = '<span class="material-icons">delete_forever</span>';
        newChatBtn.setAttribute("aria-label", tx("clearAsk"));
        clearTimeout(clearTimer);
        clearTimer = setTimeout(disarmClear, 3000);
        return;
      }
      disarmClear();
      sfx("click");
      clearChat();
    });
    head.appendChild(newChatBtn);
    /* 📜 — скопіювати всю розмову текстом (вчуток, щоб вставити у нотатник) */
    const copyChatBtn = el("button", "pychik-head-btn");
    copyChatBtn.type = "button";
    copyChatBtn.innerHTML = '<span class="material-icons">content_copy</span>';
    copyChatBtn.setAttribute("aria-label", tx("copyChatL"));
    copyChatBtn.addEventListener("click", () => {
      sfx("click");
      const lines = [];
      msgsEl.querySelectorAll(".pychik-msg").forEach((m) => {
        const b = m.querySelector(".pychik-bubble");
        if (!b) return;
        const who = m.classList.contains("pychik-msg-user") ? tx("meLabel") : tx("name");
        lines.push(who + ": " + b.textContent.replace(/\s+/g, " ").trim());
      });
      if (!lines.length) return;
      copyAny(lines.join("\n"), (ok) => {
        toast(ok ? tx("chatCopied") : tx("copyFail"));
        if (ok) sfx("pop");
      });
    });
    head.appendChild(copyChatBtn);
    const closeBtn = el("button", "pychik-close", "\u00D7");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", tx("close"));
    closeBtn.addEventListener("click", () => { sfx("click"); close(); });
    head.appendChild(closeBtn);
    panel.appendChild(head);

    msgsEl = el("div", "pychik-msgs");
    panel.appendChild(msgsEl);

    /* Гортаєш чат угору — з'являється ґудзик «назад до початку» */
    toTopBtn = el("button", "pychik-totop");
    toTopBtn.type = "button";
    toTopBtn.innerHTML = '<span class="material-icons">expand_less</span>';
    toTopBtn.setAttribute("aria-label", tx("toTopL"));
    toTopBtn.addEventListener("click", () => {
      sfx("click");
      msgsEl.scrollTo({ top: 0, behavior: slowMotion() ? "auto" : "smooth" });
    });
    panel.appendChild(toTopBtn);
    msgsEl.addEventListener("scroll", () => {
      toTopBtn.classList.toggle("pychik-totop-on", msgsEl.scrollTop > 160);
    }, { passive: true });

    chipsEl = el("div", "pychik-chips");
    panel.appendChild(chipsEl);

    const row = el("div", "pychik-row");
    inputEl = el("input", "pychik-input");
    inputEl.type = "text";
    inputEl.placeholder = tx("placeholder");
    inputEl.maxLength = 2000;
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { sendInput(); return; }
      /* Стрілки вгору/вниз — як у терміналі: гортають власні попередні питання */
      if (e.key === "ArrowUp" && inputHist.length) {
        if (histIdx === -1) { histDraft = inputEl.value; histIdx = inputHist.length; }
        if (histIdx > 0) histIdx--;
        inputEl.value = inputHist[histIdx];
        e.preventDefault();
      } else if (e.key === "ArrowDown" && histIdx !== -1) {
        histIdx++;
        if (histIdx >= inputHist.length) { histIdx = -1; inputEl.value = histDraft; }
        else inputEl.value = inputHist[histIdx];
        e.preventDefault();
      }
    });
    const sendBtn = el("button", "pychik-send", tx("send"));
    sendBtn.type = "button";
    sendBtn.addEventListener("click", sendInput);
    row.appendChild(inputEl);
    row.appendChild(sendBtn);
    panel.appendChild(row);

    /* Лічильник спливає лише на довгих текстах — близько до ліміту 2000 */
    countEl = el("div", "pychik-count");
    countEl.style.display = "none";
    panel.appendChild(countEl);
    inputEl.addEventListener("input", updateCount);

    /* Асистент на дорозробці: велика печатка через усю панель, щоб жодну
       відповідь не сприйняли як остаточну. Клікам не заважає. */
    devStampEl = el("div", "pychik-dev");
    devStampEl.setAttribute("aria-hidden", "true");
    devStampEl.appendChild(el("span", "pychik-dev-text", ui("pychik.devStamp")));
    panel.appendChild(devStampEl);

    /* Коліщатко над панеллю гортає лише розмову: без цього скролилася б ще й сторінка.
       Жест із дельтою по X не чіпаємо — ним гортають довгі рядки коду. */
    panel.addEventListener("wheel", (e) => {
      if (!e.deltaY) return;
      e.preventDefault();
      e.stopPropagation();
      if (!msgsEl) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? msgsEl.clientHeight : 1;
      msgsEl.scrollTop += e.deltaY * unit;
    }, { passive: false });

    /* На телефоні розмову гортають пальцем, і на комп'ютері до чата тягнуться
       так само — колесо це не завжди вгадують. Тому звичайне тягнення
       мишкою по повідомленнях теж стає скролом. На блоці коду не втручаємося:
       там зазвичай виділяють текст. */
    let dragY = null;
    let dragMoved = 0;
    msgsEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".pychik-code")) return;
      dragY = e.clientY;
      dragMoved = 0;
    });
    window.addEventListener("pointermove", (e) => {
      if (dragY === null) return;
      const dy = e.clientY - dragY;
      if (!dy) return;
      dragY = e.clientY;
      dragMoved += Math.abs(dy);
      msgsEl.scrollTop -= dy;
      if (dragMoved > 6 && !msgsEl.classList.contains("pychik-dragging")) {
        msgsEl.classList.add("pychik-dragging");
        const sel = global.getSelection && global.getSelection();
        if (sel) sel.removeAllRanges();
      }
    });
    window.addEventListener("pointerup", () => { dragY = null; msgsEl.classList.remove("pychik-dragging"); });
    /* Після справжнього тягнення клік-луна по кнопці не повинна нічого вмикати */
    msgsEl.addEventListener("click", (e) => {
      if (dragMoved > 6) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    root.appendChild(panel);
    root.appendChild(fab);
    root.appendChild(lockEl);
    root.appendChild(spotEl);
    root.appendChild(petEl);
    root.appendChild(pawEl);
    root.appendChild(sayEl);
    document.body.appendChild(root);

    document.addEventListener("keydown", (e) => {
      /* Alt+P — миттєво відкрити/закрити Пайтончика (літера P і в українській
         розкладці на тій самій клавіші: «а») */
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^[pPаА]$/.test(e.key)) {
        e.preventDefault();
        toggle();
        return;
      }
      if (e.key === "Escape") {
        if (tutor) { endTour(false); return; }
        /* Esc у незаповненому полі закриває панель; з текстом — спершу
           просто витирає чернетку, щоб не втратити довге питання випадково */
        if (panel && panel.classList.contains("pychik-open") && inputEl && inputEl.value) {
          inputEl.value = "";
          histIdx = -1;
          updateCount();
          return;
        }
        close();
      }
    });
    window.addEventListener("resize", () => { if (tutor) tutorReposition(); });
    /* Веб-шрифт добирається вже під час туру: репліка раптом росте на рядок і
       сідає на ціль. Тому щойно шрифти завантажаться — переставляємо все заново. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (tutor) tutorReposition(); });
    }
    let repositionQueued = false;
    window.addEventListener("scroll", () => {
      if (!tutor || repositionQueued) return;
      repositionQueued = true;
      requestAnimationFrame(() => {
        repositionQueued = false;
        if (tutor) tutorReposition();
      });
    }, true);
    document.addEventListener("langchange", () => {
      if (!root) return;
      inputEl.placeholder = tx("placeholder");
      fab.setAttribute("aria-label", tx("fabLabel"));
      panel.querySelector(".pychik-title").textContent = tx("name");
      panel.querySelector(".pychik-close").setAttribute("aria-label", tx("close"));
      if (newChatBtn) newChatBtn.setAttribute("aria-label", tx("newChatL"));
      panel.querySelector(".pychik-send").textContent = tx("send");
      if (devStampEl) devStampEl.querySelector(".pychik-dev-text").textContent = ui("pychik.devStamp");
      if (devTagEl) devTagEl.textContent = ui("pychik.devStamp");
      sayPrevBtn.setAttribute("aria-label", tx("tutPrevL"));
      saySkipBtn.textContent = tx("tourSkip");
      renderChips();
      if (tutor) tutorSayTexts();
    });
    document.addEventListener("routechange", (e) => {
      setContext({ section: e.detail });
      /* після справжнього переходу секція змінюється — підсвітка має поїхати за нею */
      if (tutor) setTimeout(() => tutorReposition(true), slowMotion() ? 360 : 20);
    });
  }

  function updateCount() {
    if (!countEl || !inputEl) return;
    const n = inputEl.value.length;
    if (n > 1500) {
      countEl.textContent = n + " / 2000";
      countEl.classList.toggle("pychik-count-max", n >= 2000);
      countEl.style.display = "";
    } else {
      countEl.style.display = "none";
    }
  }

  function sendInput() {
    const q = inputEl.value.trim();
    if (!q) return;
    inputEl.value = "";
    updateCount();
    if (inputHist[inputHist.length - 1] !== q) {
      inputHist.push(q);
      if (inputHist.length > 50) inputHist.shift();
    }
    histIdx = -1;
    ask(q);
  }

  function setContext(obj) {
    if (!obj || typeof obj !== "object") return;
    Object.keys(obj).forEach((k) => { ctx[k] = obj[k]; });
    if (chipsEl) renderChips();
    if (obj.error) {
      if (!inited) init();
      ask(String(obj.error));
    }
  }

  /* Авто-тур чекає, поки зникне стартовий екран і черга вступних вікон:
     інакше він починається під заставкою і користувач його просто не бачить. */
  function stageBusy() {
    return !!document.querySelector("#splash, .wn-backdrop, .ob-backdrop, .av-modal-backdrop, .modal-backdrop");
  }

  function scheduleTour() {
    let waited = 2500;
    const tick = () => {
      if (stageBusy() || waited < 6000) {
        waited += 500;
        if (waited <= 90000) setTimeout(tick, 500);
        return;
      }
      try { localStorage.setItem(TOUR_KEY, "1"); } catch (e) {}
      if (!tutor) tour();
    };
    setTimeout(tick, 2500);
  }

  function init() {
    if (inited || document.querySelector(".pychik")) return;
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", init);
      return;
    }
    try {
      buildDOM();
      inited = true;
      let seen = false;
      try { seen = localStorage.getItem(TOUR_KEY) === "1"; } catch (e) {}
      if (!seen) scheduleTour();
      /* закривав чат у цій сесії чи ні — відновлюємо відкритий стан */
      try { if (sessionStorage.getItem(OPEN_KEY) === "1") open(); } catch (e) {}
    } catch (e) {
      if (global.console) console.warn("[pythonchik] init failed", e);
    }
  }

  global.Pythonchik = {
    init: init,
    open: open,
    close: close,
    toggle: toggle,
    ask: ask,
    explainError: explainError,
    explainLast: explainLast,
    tellFact: tellFact,
    clearChat: clearChat,
    tour: tour,
    setContext: setContext,
    mood: mood
  };
})(window);
