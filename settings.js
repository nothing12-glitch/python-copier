/* Централізовані налаштування: схема, збереження, застосування ефектів, рендер UI */
(function (global) {
  const KEY = "app.settings";

  const DEFAULTS = {
    style: "new", theme: "auto", accent: "purple", bgGlow: true, cursorGlow: true, bgAnimate: true,
    /* null = «людина ще не обирала»: тоді скло вмикається саме там, де
       пристрій Apple (iPhone, iPad), і лишається вимкненим на решті.
       Явні true/false поважаємо завжди. */
    glass: null, reduceMotion: false, compact: false, fontSize: 14,
    perf: "auto",
    deviceForm: "auto",
    mobileOs: "auto",
    navDesign: "pill",
    deviceKind: "auto",
    navSize: "medium",
    navPos: "left",
    navLabels: true,
    lineNumbers: true, wordWrap: true, autocomplete: true, autoIndent: true, codeCheck: true, syntaxHighlight: true, tabSize: 4, autosaveCode: true, timestamps: false,
    sfx: true, music: false, sfxVolume: 0.25, musicVolume: 0.12,
    musicTrack: 0,
    musicShuffle: false,
    musicLoop: false,
    snakeSpeed: "normal", snakeField: 18, snakeWrap: "off",
    memorySize: 8, memoryPeek: 0,
    tttMode: "ai", tttAi: "normal",
    g2048Size: 4, g2048Start: "2",
    rpsTarget: 1, reactRounds: 1,
    simonSpeed: "normal", simonStart: 1,
    minesField: 9, minesCount: 10, guessMax: 100,
    hanoiDisks: 4, slideSize: 4, slideShuffle: "normal",
    mazeSize: 13, mazeTrail: "on",
    trackRecords: true, showHints: true, shortcuts: true,
    cloudAuto: true,
    pyNoCode: true, pyAiUrl: "https://api.openai.com/v1/chat/completions", pyAiModel: "gpt-4o-mini", pyAiKey: "",
    language: null
  };

  let state = load();

  function load() {
    let s;
    try { s = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch { s = Object.assign({}, DEFAULTS); }
    // одноразова міграція на новий інтерфейс
    try {
      if (!localStorage.getItem("app.styleMigrated")) {
        s.style = DEFAULTS.style;
        localStorage.setItem("app.styleMigrated", "1");
        localStorage.setItem(KEY, JSON.stringify(s));
      }
      // одноразова міграція: новий інтерфейс має бічну панель зліва
      if (!localStorage.getItem("app.navLayoutMigrated")) {
        s.navPos = DEFAULTS.navPos;
        localStorage.setItem("app.navLayoutMigrated", "1");
        localStorage.setItem(KEY, JSON.stringify(s));
      }
      // одноразова міграція: попереднє «скло» було просто напівпрозорим,
      // тому знімємо позначку «людина обрала» — нехай новий розв'язник
      // сам вирішить за системою
      if (!localStorage.getItem("app.glassAutoMigrated")) {
        s.glass = DEFAULTS.glass;
        localStorage.setItem("app.glassAutoMigrated", "1");
        localStorage.setItem(KEY, JSON.stringify(s));
      }
    } catch {}
    return s;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  function get(k) { return state[k]; }
  /* Пайтончик на дорозробці: його групу позначено devLock, тому будь-який запис
     ігнорується — навіть якщо хтось викличе Settings.set напряму. */
  function isDevLocked(k) {
    for (const g of SCHEMA) {
      if (!g.devLock) continue;
      for (const it of g.items) if (it.id === k) return true;
    }
    return false;
  }
  function set(k, v) {
    if (isDevLocked(k)) return;
    state[k] = v; save(); apply();
    document.dispatchEvent(new CustomEvent("settingschange", { detail: { key: k, value: v } }));
  }
  function resetAll() { state = Object.assign({}, DEFAULTS); save(); apply(); document.dispatchEvent(new CustomEvent("settingschange", { detail: { key: "*", value: null } })); }

  const darkMQ = global.matchMedia ? global.matchMedia("(prefers-color-scheme: dark)") : null;
  function isDark() {
    if (state.theme === "dark") return true;
    if (state.theme === "light") return false;
    if (state.style === "new") return true;
    return !!(darkMQ && darkMQ.matches);
  }

  /* «Liquid Glass» — мова дизайну Apple, тому діє лише на iPhone та iPad.
     На ПК, Android і будь-де ще скло вимкнено намертво: ані автоматично,
     ані вручну. Device.os() розпізнає iPhone, iPad і тач-маки. Додатково,
     якщо людина сама позначила «Який у тебе комп'ютер» як ПК чи ноутбук,
     скло не показуємо навіть якщо система хибно впізнала пристрій як Apple. */
  function isGlassDevice() {
    if (state.deviceForm === "desktop" || state.deviceForm === "laptop") return false;
    try { return !!(global.Device && global.Device.os && global.Device.os() === "ios"); }
    catch { return false; }
  }

  /* Чи показувати скло зараз: на не-iOS — ніколи; на iOS явний вибір людини
     має перевагу, а поки його немає — вмикаємо саме. */
  function glassOn() {
    if (!isGlassDevice()) return false;
    if (state.glass !== null && state.glass !== undefined) return !!state.glass;
    return true;
  }

  function apply() {
    const b = document.body;
    b.dataset.style = state.style;
    b.classList.toggle("dark", isDark());
    b.dataset.accent = state.accent;
    b.classList.toggle("bg-glow-on", !!state.bgGlow);
    b.classList.toggle("bg-animate-on", !!state.bgAnimate);
    b.classList.toggle("cursor-glow-on", !!state.cursorGlow);
    b.classList.toggle("glass-on", glassOn());
    b.classList.toggle("reduce-motion", !!state.reduceMotion);
    b.classList.toggle("compact", !!state.compact);
    b.classList.toggle("no-linenumbers", !state.lineNumbers);
    b.classList.toggle("no-wrap", !state.wordWrap);
    b.classList.toggle("no-hints", !state.showHints);
    b.classList.toggle("no-highlight", !state.syntaxHighlight);
    b.dataset.nav = state.navDesign;
    b.classList.toggle("projector-mode", state.deviceKind === "projector");
    if (global.Device && global.Device.os) global.Device.os();
    if (global.Device && global.Device.scale) global.Device.scale();
    if (global.Device && global.Device.perf) global.Device.perf();
    b.dataset.navSize = state.navSize;
    b.dataset.navPos = state.navPos;
    b.classList.toggle("no-nav-labels", !state.navLabels);
    document.documentElement.style.setProperty("--editor-font", state.fontSize + "px");
    document.documentElement.style.setProperty("--tab-size", state.tabSize);
    if (global.Audio2) {
      global.Audio2.setSfxVolume(state.sfxVolume);
      global.Audio2.setMusicVolume(state.musicVolume);
    }
  }

  function initCursorGlow() {
    const g = document.getElementById("cursorGlow");
    if (!g) return;
    let raf = null, x = 0, y = 0;
    window.addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => { g.style.transform = `translate(${x - 250}px, ${y - 250}px)`; raf = null; });
    }, { passive: true });
  }

  const SCHEMA = [
    { group: "settings.personalization", items: [
      { id: "style", type: "select", label: "set.style", options: [
        ["new", "set.styleNew"], ["classic", "set.styleClassic"] ] },
      { id: "theme", type: "select", label: "settings.theme", options: [
        ["auto", "set.themeAuto"], ["light", "set.themeLight"], ["dark", "set.themeDark"] ] },
      { id: "accent", type: "select", label: "set.accent", options: [
        ["purple", "set.acc.purple"], ["blue", "set.acc.blue"], ["green", "set.acc.green"], ["orange", "set.acc.orange"], ["pink", "set.acc.pink"],
        ["cyan", "set.acc.cyan"], ["red", "set.acc.red"], ["gold", "set.acc.gold"], ["mint", "set.acc.mint"] ] },
      { id: "bgGlow", type: "switch", label: "set.bgGlow" },
      { id: "cursorGlow", type: "switch", label: "set.cursorGlow" },
      { id: "bgAnimate", type: "switch", label: "set.bgAnimate" },
      { id: "glass", type: "switch", label: "set.glass", hideIf: () => !isGlassDevice() },
      { id: "reduceMotion", type: "switch", label: "set.reduceMotion" },
      { id: "perf", type: "select", label: "set.perf", options: [
        ["auto", "set.perfAuto"], ["full", "set.perfFull"], ["light", "set.perfLight"] ] },
      { id: "deviceForm", type: "select", label: "set.deviceForm", options: [
        ["auto", "set.formAuto"], ["desktop", "set.formDesktop"], ["laptop", "set.formLaptop"] ] },
      { id: "mobileOs", type: "select", label: "set.mobileOs", options: [
        ["auto", "set.osAuto"], ["android", "set.osAndroid"], ["ios", "set.osIos"] ] },
      { id: "compact", type: "switch", label: "set.compact" },
      { id: "fontSize", type: "range", label: "set.fontSize", min: 12, max: 20, step: 1 },
      { id: "language", type: "select", label: "settings.language", fromLangs: true },
      { id: "replayTour", type: "button", label: "settings.replayTour", icon: "smart_toy", variant: "outlined" }
    ]},
    { group: "settings.navPanel", items: [
      { id: "navPos", type: "select", label: "set.navPos", options: [
        ["top", "set.posTop"], ["bottom", "set.posBottom"], ["left", "set.posLeft"], ["right", "set.posRight"] ] },
      { id: "navLabels", type: "switch", label: "set.navLabels" }
    ]},
    { group: "set.editor", items: [
      { id: "lineNumbers", type: "switch", label: "set.lineNumbers" },
      { id: "wordWrap", type: "switch", label: "set.wordWrap" },
      { id: "autocomplete", type: "switch", label: "set.autocomplete" },
      { id: "autoIndent", type: "switch", label: "set.autoIndent" },
      { id: "codeCheck", type: "switch", label: "set.codeCheck" },
      { id: "syntaxHighlight", type: "switch", label: "set.syntaxHighlight" },
      { id: "tabSize", type: "select", label: "set.tabSize", options: [["2", "2"], ["4", "4"]] , cast: Number },
      { id: "autosaveCode", type: "switch", label: "set.autosaveCode" },
      { id: "timestamps", type: "switch", label: "set.timestamps" }
    ]},
    { group: "settings.audio", items: [
      { id: "sfx", type: "switch", label: "settings.sound" },
      { id: "music", type: "switch", label: "settings.music" },
      { id: "musicTrack", type: "select", label: "set.musicTrack", options: [
        [0, "Docstring Chill"], [1, "Focus Flow"], [2, "print(Hello, Chill)"], [3, "Py_Serenade"], [4, "Steady Pocket"] ] , cast: Number },
      { id: "musicShuffle", type: "switch", label: "set.musicShuffle" },
      { id: "musicLoop", type: "switch", label: "set.musicLoop" },
      { id: "sfxVolume", type: "range", label: "set.sfxVolume", min: 0, max: 1, step: 0.05 },
      { id: "musicVolume", type: "range", label: "set.musicVolume", min: 0, max: 1, step: 0.05 }
    ]},
    { group: "set.pychik", devLock: true, items: [
      { id: "pyNoCode", type: "switch", label: "set.pyNoCode" },
      { id: "pyAiKey", type: "text", label: "set.pyAiKey", secret: true, placeholder: "sk-..." },
      { id: "pyAiModel", type: "text", label: "set.pyAiModel", placeholder: "gpt-4o-mini" },
      { id: "pyAiUrl", type: "text", label: "set.pyAiUrl", placeholder: "https://..." }
    ]},
    { group: "set.account", items: [
      { id: "google", type: "button", label: "set.google", icon: "login", variant: "contained" },
      { id: "github", type: "button", label: "set.github", icon: "login", variant: "outlined" }
    ]},
    { group: "set.backupGroup", items: [
      { id: "backupExport", type: "button", label: "set.backupExport", icon: "cloud_download", variant: "outlined" },
      { id: "backupImport", type: "button", label: "set.backupImport", icon: "cloud_upload", variant: "contained" },
      { id: "backupStats", type: "button", label: "set.backupStats", icon: "data_usage", variant: "text" }
    ]},
    { group: "set.cloudGroup", items: [
      { id: "cloudAuto", type: "switch", label: "set.cloudAuto" },
      { id: "cloudPush", type: "button", label: "set.cloudPush", icon: "cloud_upload", variant: "contained" },
      { id: "cloudPull", type: "button", label: "set.cloudPull", icon: "cloud_download", variant: "outlined" }
    ]},
    { group: "settings.data", items: [
      { id: "export", type: "button", label: "set.export", icon: "download", variant: "outlined" },
      { id: "resetRecords", type: "button", label: "settings.resetRecords", icon: "restart_alt", variant: "outlined danger" },
      { id: "clearAll", type: "button", label: "settings.clearAll", icon: "delete_forever", variant: "outlined danger" },
      { id: "resetSettings", type: "button", label: "set.resetSettings", icon: "settings_backup_restore", variant: "text" }
    ]}
  ];

  const t = (k) => (global.I18n ? global.I18n.t(k) : k);

  function langRows() {
    return (global.I18n && global.I18n.langs) || [["uk", "Українська"], ["en", "English"]];
  }
  function langLabel() {
    const cur = state.language || global.I18n.lang;
    return t("settings.language") + " (" + global.I18n.nativeName(cur) + ")";
  }

  function row(item, locked) {
    const wrap = document.createElement("div");
    wrap.className = "setting-row";
    const name = document.createElement("span");
    name.className = "setting-name";
    name.textContent = item.fromLangs ? langLabel() : t(item.label);
    wrap.appendChild(name);

    if (item.type === "switch") {
      const lab = document.createElement("label"); lab.className = "switch";
      const inp = document.createElement("input"); inp.type = "checkbox"; inp.dataset.set = item.id;
      const isToggleVal = item.on !== undefined;
      /* перемикач скла показує справжній стан, а не «null = авто»,
         інакше на iPhone було б увімкнено, а лампочка — ніби вимкнено */
      inp.checked = isToggleVal ? state[item.id] === item.on
        : item.id === "glass" ? glassOn() : !!state[item.id];
      inp.onchange = () => set(item.id, isToggleVal ? (inp.checked ? item.on : item.off) : inp.checked);
      const tr = document.createElement("span"); tr.className = "track";
      lab.append(inp, tr); wrap.appendChild(lab);
    }
    else if (item.type === "text") {
      const inp = document.createElement("input");
      inp.type = item.secret ? "password" : "text";
      inp.className = "md-input";
      inp.dataset.set = item.id;
      inp.placeholder = item.placeholder || "";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.value = String(state[item.id] || "");
      inp.onchange = () => set(item.id, inp.value.trim());
      wrap.appendChild(inp);
    }
    else if (item.type === "select") {
      const sel = document.createElement("select"); sel.className = "md-select"; sel.dataset.set = item.id;
      const opts = item.fromLangs ? langRows() : item.options;
      opts.forEach(([v, lk, beta]) => {
        const o = document.createElement("option"); o.value = v;
        o.textContent = (lk.startsWith("set.") || lk.startsWith("settings.") ? t(lk) : lk) + (beta ? " · BETA" : "");
        sel.appendChild(o);
      });
      sel.value = String(item.id === "language" ? (state.language || global.I18n.lang) : (state[item.id] == null ? "" : state[item.id]));
      sel.onchange = () => {
        let v = sel.value; if (item.cast) v = item.cast(v);
        if (item.id === "language") { global.I18n.setLang(v); state.language = v; save(); }
        else set(item.id, v);
      };
      wrap.appendChild(sel);
    }
    else if (item.type === "range") {
      const box = document.createElement("div"); box.className = "range-box";
      const inp = document.createElement("input"); inp.type = "range"; inp.dataset.set = item.id;
      inp.min = item.min; inp.max = item.max; inp.step = item.step; inp.value = state[item.id];
      const val = document.createElement("span"); val.className = "range-val"; val.dataset.setVal = item.id; val.textContent = fmt(state[item.id]);
      inp.oninput = () => { val.textContent = fmt(parseFloat(inp.value)); set(item.id, parseFloat(inp.value)); };
      box.append(inp, val); wrap.appendChild(box);
    }
    else if (item.type === "button") {
      const btn = document.createElement("button");
      btn.className = "btn " + (item.variant || "outlined");
      btn.innerHTML = `<span class="material-icons">${item.icon}</span><span>${t(item.label)}</span>`;
      btn.onclick = () => document.dispatchEvent(new CustomEvent("settings-action", { detail: { id: item.id } }));
      wrap.appendChild(btn);
    }
    if (locked) {
      wrap.classList.add("setting-locked");
      const ctrl = wrap.querySelector("input, select, button");
      if (ctrl) ctrl.disabled = true;
    }
    return wrap;
  }
  function fmt(v) { return (typeof v === "number" && v < 1 && v > 0) ? v.toFixed(2) : String(v); }

  function devNotice() {
    const box = document.createElement("div");
    box.className = "setting-dev";
    const stamp = document.createElement("span");
    stamp.className = "setting-dev-stamp";
    stamp.textContent = t("pychik.devStamp");
    const note = document.createElement("span");
    note.className = "setting-dev-note";
    note.textContent = t("pychik.devNote");
    box.append(stamp, note);
    return box;
  }

  function render(container) {
    if (!container) return;
    container.innerHTML = "";
    SCHEMA.forEach((g) => {
      const h = document.createElement("h4"); h.className = "settings-group"; h.textContent = t(g.group);
      container.appendChild(h);
      if (g.devLock) container.appendChild(devNotice());
      g.items.forEach((it) => { if (it.hideIf && it.hideIf()) return; container.appendChild(row(it, !!g.devLock)); });
    });
  }

  function syncUI(container) {
    const root = container || document.getElementById("settingsBody");
    if (!root) return;
    root.querySelectorAll("[data-set]").forEach((el) => {
      const id = el.dataset.set;
      if (el.type === "checkbox") {
        const item = findItem(id);
        el.checked = id === "glass" ? glassOn()
          : item && item.on !== undefined ? state[id] === item.on : !!state[id];
      } else if (el.type === "range") {
        el.value = state[id];
      } else {
        el.value = String(id === "language" ? (state[id] || global.I18n.lang) : (state[id] == null ? "" : state[id]));
      }
    });
    root.querySelectorAll("[data-set-val]").forEach((el) => { el.textContent = fmt(state[el.dataset.setVal]); });
  }
  function findItem(id) {
    for (const g of SCHEMA) for (const it of g.items) if (it.id === id) return it;
    return null;
  }

  function init() {
    apply();
    initCursorGlow();
    if (darkMQ) {
      const onScheme = () => { if (state.theme === "auto") apply(); };
      if (darkMQ.addEventListener) darkMQ.addEventListener("change", onScheme);
      else darkMQ.addListener(onScheme);
    }
    document.addEventListener("langchange", () => {
      const c = document.getElementById("settingsBody");
      if (c) render(c);
    });
  }

  global.Settings = { get, set, resetAll, apply, render, syncUI, init, DEFAULTS };
})(window);
