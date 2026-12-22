/* Онбординг: вибір мови -> нікнейм -> вітання, далі естафету бере автопілот-тур Пайтончика */
(function (global) {
  const KEY = "app.onboarded";

  const L = {
    uk: {
      langTitle: "Обери мову",
      langText: "Мову можна будь-коли змінити у налаштуваннях.",
      nickTitle: "Як тебе звати?",
      nickText: "Введи свій нікнейм — це буде твоє ім'я за замовчуванням. Його можна будь-коли змінити у профілі.",
      nickPlaceholder: "Github user",
      nickOk: "Продовжити",
      welcomeTitle: "Вітаємо на сайті!",
      welcomeText: "Тут ти можеш запускати Python прямо в браузері, грати в міні-ігри, зберігати рекорди у профілі та налаштовувати все під себе. А проводити тебе всіма розділами зараз буде Пайтончик!",
      skip: "Пропустити",
      nickSkip: "Пропустити (зроблю пізніше)",
      start: "Почати тур"
    },
    en: {
      langTitle: "Choose your language",
      langText: "You can change it anytime in Settings.",
      nickTitle: "What's your nickname?",
      nickText: "Enter your nickname — it will be your default name. You can change it anytime in your profile.",
      nickPlaceholder: "Github user",
      nickOk: "Continue",
      welcomeTitle: "Welcome to the site!",
      welcomeText: "Here you can run Python right in the browser, play mini-games, keep records in your profile and customize everything. And now Pythonchik will show you around!",
      skip: "Skip",
      nickSkip: "Skip (I'll do it later)",
      start: "Start tour"
    },
    tr: {
      langTitle: "Dilini seç",
      langText: "Bunu istediğin zaman Ayarlar'dan değiştirebilirsin.",
      nickTitle: "Takma adın ne?",
      nickText: "Takma adını gir — varsayılan ismin olacak. İstediğin zaman profilden değiştirebilirsin.",
      nickPlaceholder: "Github user",
      nickOk: "Devam",
      welcomeTitle: "Sitemize hoş geldin!",
      welcomeText: "Burada Python'u doğrudan tarayıcıda çalıştırabilir, mini oyunlar oynayabilir, rekorlarını profilinde saklayabilir ve her şeyi kendine göre ayarlayabilirsin. Şimdi sana her bölümü Pythonchik gösterecek!",
      skip: "Atla",
      nickSkip: "Atla (sonra yaparım)",
      start: "Tura başla"
    }
  };

  let phase = null; // "lang" | "nick" | "welcome" | number | "thanks"
  let backdrop = null;
  let sysLang = null; // мова системи (prefixed, напр. "de")

  const SITE_LANGS = () => (global.I18n && global.I18n.langs
    ? global.I18n.langs.map((x) => x[0]) : ["uk", "en", "tr"]);

  // Текст кроку вибору мови багатьма мовами, щоб питати мовою системи
  const LANG_UI = {
    uk: { langTitle: "Обери мову", langText: "Мову можна будь-коли змінити у налаштуваннях." },
    en: { langTitle: "Choose your language", langText: "You can change it anytime in Settings." },
    tr: { langTitle: "Dilini seç", langText: "Bunu istediğin zaman Ayarlar'dan değiştirebilirsin." },
    de: { langTitle: "Wähle deine Sprache", langText: "Du kannst sie jederzeit in den Einstellungen ändern." },
    fr: { langTitle: "Choisis ta langue", langText: "Tu peux la changer à tout moment dans les paramètres." },
    es: { langTitle: "Elige tu idioma", langText: "Puedes cambiarlo cuando quieras en Ajustes." },
    pl: { langTitle: "Wybierz język", langText: "Możesz go zmienić w dowolnym momencie w ustawieniach." },
    it: { langTitle: "Scegli la tua lingua", langText: "Puoi cambiarla in qualsiasi momento nelle impostazioni." },
    pt: { langTitle: "Escolha seu idioma", langText: "Você pode alterá-lo a qualquer momento nas configurações." },
    ja: { langTitle: "言語を選んでください", langText: "設定からいつでも変更できます。" },
    zh: { langTitle: "选择你的语言", langText: "你可以随时在设置中更改。" },
    ko: { langTitle: "언어를 선택하세요", langText: "설정에서 언제든지 변경할 수 있어요." },
    ar: { langTitle: "اختر لغتك", langText: "يمكنك تغييرها في أي وقت من الإعدادات." },
    hi: { langTitle: "अपनी भाषा चुनें", langText: "इसे कभी भी सेटिंग्स में बदला जा सकता है।" },
    cs: { langTitle: "Vyber si jazyk", langText: "Kdykoli jej můžeš změnit v nastavení." },
    ro: { langTitle: "Alege limba ta", langText: "O poți schimba oricând din setări." },
    sv: { langTitle: "Välj ditt språk", langText: "Du kan ändra det när som helst i inställningarna." },
    nl: { langTitle: "Kies je taal", langText: "Je kunt dit altijd wijzigen in de instellingen." },
    hu: { langTitle: "Válaszd ki a nyelved", langText: "Bármikor megváltoztathatod a beállításokban." },
    id: { langTitle: "Pilih bahasamu", langText: "Kamu bisa mengubahnya kapan saja di pengaturan." },
    el: { langTitle: "Διάλεξε τη γλώσσα σου", langText: "Μπορείς να την αλλάξεις όποτε θέλεις στις ρυθμίσεις." },
    he: { langTitle: "בחר את השפה שלך", langText: "אפשר לשנות אותה בכל עת בהגדרות." },
    vi: { langTitle: "Chọn ngôn ngữ của bạn", langText: "Bạn có thể thay đổi bất cứ lúc nào trong Cài đặt." },
    th: { langTitle: "เลือกภาษาของคุณ", langText: "คุณสามารถเปลี่ยนได้ทุกเมื่อในการตั้งค่า" }
  };

  /* Браузер часто ставить наперед en-US, хоча рідна мова є наступною у списку
     переваг — тому перебираємо весь navigator.languages, а не лише перший рядок. */
  function detectSysLang() {
    const nav = global.navigator || {};
    const list = (nav.languages && nav.languages.length ? nav.languages : [nav.language]).filter(Boolean);
    const supported = SITE_LANGS();
    for (let i = 0; i < list.length; i++) {
      const code = String(list[i]).toLowerCase().split("-")[0];
      if (supported.includes(code)) return code;
    }
    return String(list[0] || "en").toLowerCase().split("-")[0];
  }

  const S = () => (global.I18n ? global.I18n.langMap(L) : L.en);
  const langUi = () => LANG_UI[sysLang] || LANG_UI[(global.I18n && global.I18n.lang) || "uk"] || LANG_UI.en;

  function close() {
    if (backdrop) { backdrop.remove(); backdrop = null; }
    phase = null;
  }

  function finishTour(routeHome) {
    localStorage.setItem(KEY, "1");
    /* «Пропустити» в онбордингу = не показувати й автопілот-тур Пайтончика */
    localStorage.setItem("app.pychik.tourSeen", "1");
    close();
    if (routeHome && global.App) global.App.route("home");
  }

  /* Далі естафету бере Пайтончик: він веде тур сам, із спотлайтом і справжніми кліками. */
  function handToPythonchik() {
    localStorage.setItem(KEY, "1");
    close();
    if (global.Pythonchik) global.Pythonchik.tour();
    else if (global.App) global.App.route("home");
  }

  function shell() {
    close();
    backdrop = document.createElement("div");
    backdrop.className = "ob-backdrop";
    const card = document.createElement("div");
    card.className = "ob-card";
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    return card;
  }

  function actions(card, list) {
    const row = document.createElement("div");
    row.className = "ob-actions";
    list.forEach(([label, variant, fn]) => {
      const b = document.createElement("button");
      b.className = "btn " + variant;
      b.textContent = label;
      b.onclick = fn;
      row.appendChild(b);
    });
    card.appendChild(row);
  }

  function renderLang() {
    phase = "lang";
    const card = shell();
    const emo = document.createElement("div");
    emo.className = "ob-emoji";
    emo.textContent = "\u{1F30D}";
    const h = document.createElement("h3");
    h.textContent = langUi().langTitle;
    const p = document.createElement("p");
    p.textContent = langUi().langText;
    const list = document.createElement("div");
    list.className = "ob-langs";
    const cur = global.I18n ? global.I18n.lang : "uk";
    (global.I18n && global.I18n.langs ? global.I18n.langs : [["uk", "Українська"], ["en", "English"], ["tr", "Türkçe"]]).forEach(([code, name, beta]) => {
      const b = document.createElement("button");
      b.textContent = name + (beta ? " · BETA" : "");
      // позначаємо мову, яку вже визначено з телефону, щоб людина бачила вибір
      if (code === cur) {
        b.classList.add("is-current");
        b.appendChild(document.createTextNode(" \u2713"));
      }
      b.onclick = () => {
        if (global.I18n) global.I18n.setLang(code);
        renderNickname();
      };
      list.appendChild(b);
    });
    card.append(emo, h, p, list);
  }

  function saveNickname(v) {
    const name = (v || "").trim() || "Github user";
    if (global.Profile && global.Profile.setNickname) global.Profile.setNickname(name);
    else localStorage.setItem("app.nickname", name);
    document.dispatchEvent(new CustomEvent("profilechange"));
  }

  function renderNickname() {
    phase = "nick";
    const card = shell();
    const emo = document.createElement("div");
    emo.className = "ob-emoji";
    emo.textContent = "\u{1F600}";
    const h = document.createElement("h3");
    h.textContent = S().nickTitle;
    const p = document.createElement("p");
    p.textContent = S().nickText;
    const inp = document.createElement("input");
    inp.className = "ob-input";
    inp.type = "text";
    inp.maxLength = 24;
    inp.placeholder = S().nickPlaceholder;
    inp.value = localStorage.getItem("app.nickname") || "";
    const save = () => { saveNickname(inp.value); renderWelcome(); };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
    card.append(emo, h, p, inp);
    actions(card, [
      [S().nickSkip, "text", () => { saveNickname(""); renderWelcome(); }],
      [S().nickOk, "contained", save]
    ]);
    setTimeout(() => inp.focus(), 60);
  }

  function renderWelcome() {
    phase = "welcome";
    const card = shell();
    const emo = document.createElement("div");
    emo.className = "ob-emoji";
    emo.textContent = "\u{1F44B}";
    const h = document.createElement("h3");
    h.textContent = S().welcomeTitle;
    const p = document.createElement("p");
    p.textContent = S().welcomeText;
    card.append(emo, h, p);
    actions(card, [
      [S().skip, "text", () => finishTour(true)],
      [S().start, "contained", handToPythonchik]
    ]);
  }

  function start() {
    /* Вже обрана користувачем мова важливіша за мову системи — інакше онбординг щовідкриття скидає вибір. */
    if (localStorage.getItem("lang") && global.I18n) {
      sysLang = global.I18n.lang;
    } else {
      sysLang = detectSysLang();
      if (!SITE_LANGS().includes(sysLang)) sysLang = global.I18n ? global.I18n.lang : "uk";
      else if (global.I18n && global.I18n.lang !== sysLang) global.I18n.setLang(sysLang);
    }
    renderLang();
  }

  function init() {
    if (localStorage.getItem(KEY)) return;
    if (global.Splash) global.Splash.after(start);
    else start();
    document.addEventListener("langchange", () => {
      if (phase === null) return;
      if (phase === "lang") renderLang();
      else if (phase === "nick") renderNickname();
      else renderWelcome();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
  global.Onboarding = { start };
})(window);
