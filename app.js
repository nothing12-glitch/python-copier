/* app.js — головний ініціалізатор (v26.10.02d).
   - Навігація через делегування подій: кнопки НЕ можуть "не прив'язатись".
   - renderLearn повертає справжні картки "Що таке Python?" / "Для чого цей проєкт?".
   - Усі блоки init у try/catch: одна помилка не вбиває решту. */
(function (global) {
  const $ = (s) => document.querySelector(s);
  const t = (k, vars) => (global.I18n ? global.I18n.t(k, vars) : k);

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* Код помилки входу → свій рядок. Один текст на всі випадки змушує людину
     перебирати пароль, коли справа в ліміті спроб або в тому, що сервер мовчить. */
  function authErrorText(res) {
    const code = res && res.code;
    if (code === "exists") return t("profile.errExists");
    if (code === "slow") return t("profile.errSlow");
    if (code === "badhandle") return t("profile.errHandle");
    if (code === "offline") return t("profile.errOffline");
    return t("profile.errLogin");
  }
  global.App = { toast };

  /* ---------- Haptic Feedback (мобільні) ---------- */
  function haptic(type) {
    try {
      if (!navigator.vibrate) return;
      const patterns = {
        light: [5],           // легкий тап
        medium: [10],         // середній
        heavy: [20],          // важкий
        selection: [2, 50, 2], // вибір (для перемикачів)
        success: [10, 50, 10, 50, 10], // успіх
        error: [50, 100, 50],  // помилка
        warning: [30, 30, 30, 30] // попередження
      };
      navigator.vibrate(patterns[type] || patterns.light);
    } catch (e) {}
  }
  global.App.haptic = haptic;

  /* ---------- Розблокування розділів за досвідом (XP) ----------
     Три «підсумкові» розділи ховаються за замком, доки гравець не накопичить
     потрібний досвід (Season.xp). Числа нижче — підказка «що зробити», а не штраф. */
  const GATES = { review: 30, debug: 60, mastery: 120 };

  function xpNow() {
    try { return (global.Season && global.Season.stats && global.Season.stats().xp) || 0; }
    catch (e) { return 0; }
  }

  function gateHint(name, xp) {
    if (xp === undefined) xp = xpNow();
    return t("nav.lockedXp", { n: GATES[name], cur: xp });
  }

  function isGated(name, xp) {
    if (xp === undefined) xp = xpNow();
    return Object.prototype.hasOwnProperty.call(GATES, name) && xp < GATES[name];
  }

  function paintNavLocks() {
    const xp = xpNow();
    Object.keys(GATES).forEach((name) => {
      const btns = document.querySelectorAll(
        '#mainnav .rail-btn[data-route="' + name + '"], #moreSheetGrid [data-route="' + name + '"]'
      );
      const locked = isGated(name, xp);
      btns.forEach((btn) => {
        btn.classList.toggle("is-locked", locked);
        let badge = btn.querySelector(".rail-lock");
        if (locked) {
          if (!badge) {
            badge = document.createElement("span");
            badge.className = "rail-lock material-icons";
            badge.textContent = "lock";
            btn.appendChild(badge);
          }
          btn.title = gateHint(name, xp);
        } else {
          if (badge) badge.remove();
          const lab = btn.querySelector(".rail-label");
          if (lab) btn.title = lab.textContent.trim();
        }
      });
    });
  }

  /* ---------- Маршрутизатор ---------- */
  function route(name) {
    if (isGated(name)) {
      toast(gateHint(name));
      try { if (global.Audio2 && global.Audio2.SFX && global.Audio2.SFX.error) global.Audio2.SFX.error(); } catch (e) {}
      if (!document.querySelector(".view.active")) route("home");
      return;
    }
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const view = $("#view-" + name);
    if (view) view.classList.add("active");
    document.querySelectorAll("[data-route]").forEach((b) => b.classList.toggle("active", b.dataset.route === name));
    const activeRail = $("#mainnav .rail-btn.active");
    if (activeRail && activeRail.scrollIntoView) {
      try { activeRail.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e) {}
    }
    if (name === "games" && global.Games && global.Games.renderHub) {
      try { global.Games.renderHub(); } catch (e) { console.warn(e); }
    }
    if (name === "tasks" && global.Tasks) {
      try { global.Tasks.render(); } catch (e) { console.warn(e); }
      try { if (global.Contest) global.Contest.render(); } catch (e) { console.warn(e); }
    }
    if (name === "daily" && global.Daily) {
      try { global.Daily.render(); } catch (e) { console.warn(e); }
    }
    if (name === "modules" && global.Modules) {
      try { global.Modules.render(); } catch (e) { console.warn(e); }
    }
    if (name === "course" && global.Course) {
      try { global.Course.render(); } catch (e) { console.warn(e); }
    }
    if (name === "projects" && global.Projects) {
      try { global.Projects.render(); } catch (e) { console.warn(e); }
    }
    if (name === "glossary" && global.Glossary) {
      try { global.Glossary.render(); } catch (e) { console.warn(e); }
    }
    if (name === "review" && global.Review) {
      try { global.Review.init(); } catch (e) { console.warn(e); }
    }
    if (name === "debug" && global.DebugLab) {
      try { global.DebugLab.init(); } catch (e) { console.warn(e); }
    }
    if (name === "mastery" && global.Mastery) {
      try { global.Mastery.init(); } catch (e) { console.warn(e); }
    }
    if (name === "exam" && global.Exam) {
      try { global.Exam.render(); } catch (e) { console.warn(e); }
    }
    if (name === "turtle" && global.TurtleLab) {
      try { global.TurtleLab.render(); } catch (e) { console.warn(e); }
    }
    if (name === "constructor" && global.Constructor) {
      try { global.Constructor.render(); } catch (e) { console.warn(e); }
    }
    if (name === "season" && global.Season) {
      try { global.Season.render(); } catch (e) { console.warn(e); }
    }
    if ((name === "home" || name === "profile") && global.Dashboard) {
      try { global.Dashboard.render(); } catch (e) { console.warn(e); }
    }
    if (name === "profile") {
      try { renderProfile(); } catch (e) { console.warn(e); }
    }
    if (name === "settings" && global.Settings) {
      try { global.Settings.render($("#settingsBody")); } catch (e) { console.warn(e); }
    }
    if (name === "achievements" && global.Achievements) {
      try { global.Achievements.render($("#achGrid")); } catch (e) { console.warn(e); }
    }
    if (name === "help" && global.AppUpdates) {
      try { global.AppUpdates.renderHelp(); } catch (e) { console.warn(e); }
    }
    location.hash = name;
    try { updateNavProgress(); } catch (e) { console.warn("updateNavProgress", e); }
    try { paintNavLocks(); } catch (e) { console.warn("paintNavLocks", e); }
    try { decorateCards(); } catch (e) { console.warn("decorateCards", e); }
    console.info("[app.js] route ->", name);
    document.dispatchEvent(new CustomEvent("routechange", { detail: name }));
  }
  global.route = route;

  /* ---------- Навігація: делегування на весь документ (безсмертне) ---------- */
  function bindNavDelegation() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest ? e.target.closest("[data-route],[data-goto]") : null;
      if (!el) return;
      e.preventDefault();
      const name = el.dataset.route || el.dataset.goto;
      if (name) {
        haptic("light");
        route(name);
      }
    });
  }

  /* ---------- Ріппл ефект ---------- */
  function bindRipple() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn, .chip-btn, .icon-btn, .chip, .rail-btn, .game-card, .tool-card");
      if (!btn) return;
      haptic("light");
      const r = document.createElement("span");
      r.className = "ripple";
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      r.style.width = r.style.height = size + "px";
      r.style.left = (e.clientX - rect.left - size / 2) + "px";
      r.style.top = (e.clientY - rect.top - size / 2) + "px";
      btn.appendChild(r);
      setTimeout(() => r.remove(), 550);
    });
  }

  /* ---------- Мова ---------- */
  function bindLang() {
    document.addEventListener("langchange", () => {
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = t(el.getAttribute("data-i18n"));
      });
      if (global.Settings) { try { global.Settings.render($("#settingsBody")); } catch (e) {} }
      renderLearn();
      try { renderProfile(); } catch (e) {}
    });
  }

  /* ---------- Аудіо (null-safe) ---------- */
  function bindAudio() {
    const sfxBtn = $("#sfxToggle");
    const focusBtn = $("#focusToggle");
    function sync() {
      const A = global.Audio2;
      if (!A) return;
      const sOn = A.sfxOn, mOn = A.musicOn;
      if (sfxBtn && !sfxBtn.dataset.shield) {
        const ico = sfxBtn.querySelector(".material-icons");
        if (ico) ico.textContent = sOn ? "volume_up" : "volume_off";
        sfxBtn.setAttribute("aria-pressed", String(sOn));
      }
      const musicBtn = $("#musicToggle");
      if (musicBtn && !musicBtn.dataset.shield) {
        const ico = musicBtn.querySelector(".material-icons");
        if (ico) ico.textContent = mOn ? "music_note" : "music_off";
        musicBtn.setAttribute("aria-pressed", String(mOn));
      }
    }
    if (sfxBtn && !sfxBtn.dataset.shield) {
      sfxBtn.onclick = () => {
        if (!global.Audio2) return;
        global.Audio2.setSfx(!global.Audio2.sfxOn);
        toast(global.Audio2.sfxOn ? t("audio.sfxOn") : t("audio.sfxOff"));
        haptic("selection");
        sync();
      };
    }
    if (focusBtn && !focusBtn.dataset.shield) {
      focusBtn.onclick = () => {
        setFocusMode(!document.body.classList.contains("focus-mode"), true);
        haptic("selection");
      };
    }
    document.addEventListener("settingschange", sync);
    sync();

    // Theme toggle in appbar
    const themeBtn = $("#themeToggle");
    if (themeBtn && !themeBtn.dataset.shield) {
      const updateThemeBtn = () => {
        const isDark = document.body.classList.contains("dark");
        const ico = themeBtn.querySelector(".material-icons");
        if (ico) ico.textContent = isDark ? "light_mode" : "dark_mode";
        themeBtn.setAttribute("aria-pressed", String(isDark));
      };
      themeBtn.onclick = () => {
        haptic("selection");
        const isDark = document.body.classList.toggle("dark");
        try {
          if (global.Settings) global.Settings.set("theme", isDark ? "dark" : "light");
        } catch (e) {}
        updateThemeBtn();
        toast(t(isDark ? "settings.themeDark" : "settings.themeLight"));
      };
      updateThemeBtn();
      document.addEventListener("settingschange", updateThemeBtn);
    }
  }

  /* ---------- Режим фокусу ---------- */
  const FOCUS_TARGETS = [
    { route: "python", key: "nav.python", icon: "code" },
    { route: "games", key: "nav.games", icon: "sports_esports" },
    { route: "course", key: "nav.course", icon: "school" },
    { route: "tasks", key: "nav.tasks", icon: "assignment" }
  ];

  function setFocusMode(on, announce) {
    document.body.classList.toggle("focus-mode", on);
    const fb = $("#focusToggle");
    if (fb && !fb.dataset.shield) fb.setAttribute("aria-pressed", String(on));
    if (announce) toast(t(on ? "focus.on" : "focus.off"));
    if (on) {
      const esc = (e) => {
        if (e.key === "Escape" && document.body.classList.contains("focus-mode")) {
          setFocusMode(false, true);
          document.removeEventListener("keydown", esc);
        }
      };
      document.addEventListener("keydown", esc);
    }
    document.dispatchEvent(new CustomEvent("focusmode", { detail: { on } }));
  }

  function bindFocusPicker() {
    const btn = $("#focusPick");
    const exitBtn = $("#focusExit");
    if (exitBtn) exitBtn.onclick = () => { setFocusMode(false, true); paint(); };
    if (!btn || !global.UI) return;
    const label = btn.querySelector(".qm-value");
    const nameOf = (routeName) => {
      const f = FOCUS_TARGETS.find((x) => x.route === routeName);
      return f ? t(f.key) : t("focus.pickNone");
    };
    function paint() {
      const on = document.body.classList.contains("focus-mode");
      label.textContent = on && btn.dataset.route ? nameOf(btn.dataset.route) : t("focus.pickNone");
      btn.classList.toggle("qm-sel", on);
    }
    btn.onclick = () => {
      const on = document.body.classList.contains("focus-mode");
      const items = FOCUS_TARGETS.map((f) => ({
        label: t(f.key), value: f.route, icon: f.icon,
        selected: on && btn.dataset.route === f.route
      }));
      if (on) items.push({ label: t("focus.exit"), value: "", icon: "center_focus_weak" });
      global.UI.menu(btn, items, (it) => {
        if (!it.value) { setFocusMode(false, true); paint(); return; }
        btn.dataset.route = it.value;
        route(it.value);
        setFocusMode(true, true);
        paint();
      });
    };
    document.addEventListener("keyup", paint);
    paint();
  }

  /* ---------- Профіль ---------- */
  function bindAuth() {
    const loginForm = $("#loginForm");
    const registerForm = $("#registerForm");
    const tabs = document.querySelectorAll("[data-authtab]");
    tabs.forEach((tab) => {
      tab.onclick = () => {
        tabs.forEach((x) => x.classList.toggle("active", x === tab));
        const mode = tab.dataset.authtab;
        if (loginForm) loginForm.classList.toggle("hidden", mode !== "login");
        if (registerForm) registerForm.classList.toggle("hidden", mode !== "register");
      };
    });
    if (loginForm) {
      loginForm.onsubmit = async (e) => {
        e.preventDefault();
        if (!global.Profile) return;
        const u = ($("#loginUser") || {}).value || "";
        const p = ($("#loginPass") || {}).value || "";
        const msg = $("#loginMsg");
        try {
          const res = await global.Profile.login(u.trim(), p);
          if (res && res.ok) {
            if (msg) { msg.className = "auth-msg ok"; msg.textContent = t("profile.okLogin"); }
            toast(t("profile.okLogin"));
            renderProfile();
          } else if (msg) { msg.className = "auth-msg err"; msg.textContent = authErrorText(res); }
        } catch (err) {
          console.warn("login", err);
          if (msg) { msg.className = "auth-msg err"; msg.textContent = t("net.failed"); }
        }
      };
    }
    if (registerForm) {
      registerForm.onsubmit = async (e) => {
        e.preventDefault();
        if (!global.Profile) return;
        const u = ($("#regUser") || {}).value || "";
        const p = ($("#regPass") || {}).value || "";
        const msg = $("#regMsg");
        try {
          const res = await global.Profile.register(u.trim(), p);
          if (res && res.ok) {
            if (msg) { msg.className = "auth-msg ok"; msg.textContent = t("profile.okRegister"); }
            toast(t("profile.okRegister"));
            renderProfile();
          } else if (msg) {
            msg.className = "auth-msg err";
            msg.textContent = authErrorText(res);
          }
        } catch (err) {
          console.warn("register", err);
          if (msg) { msg.className = "auth-msg err"; msg.textContent = t("net.failed"); }
        }
      };
    }
    document.querySelectorAll(".field-eye").forEach((btn) => {
      btn.onclick = () => {
        const inp = document.getElementById(btn.dataset.eye);
        if (!inp) return;
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        const icon = btn.querySelector(".material-icons");
        if (icon) icon.textContent = show ? "visibility_off" : "visibility";
        const key = show ? "profile.hidePass" : "profile.showPass";
        btn.setAttribute("data-i18n-title", key);
        btn.setAttribute("title", t(key));
        btn.setAttribute("aria-label", t(key));
        inp.focus();
      };
    });
    const logoutBtn = $("#logoutBtn");
    if (logoutBtn) {
      logoutBtn.onclick = () => {
        if (global.Profile) global.Profile.logout();
        toast(t("profile.loggedOut"));
        renderProfile();
      };
    }
  }

  function renderProfile() {
    const auth = $("#authPanel");
    const prof = $("#profilePanel");
    if (!auth || !prof) return;
    if (!global.Profile || !global.Profile.current()) {
      auth.classList.remove("hidden");
      prof.classList.add("hidden");
      updateHeaderProfile();
      return;
    }
    auth.classList.add("hidden");
    prof.classList.remove("hidden");
    try { if (global.Net) global.Net.paint(); } catch (e) { console.warn("Net.paint", e); }
    const info = global.Profile.info() || {};
    const avatarChar = global.Profile.getAvatar() || "\u{1F9D1}";
    const nameEl = $("#profileDisplayName");
    const meta = $("#profileMeta");
    const avatar = $("#avatarBig");
    const panel = $("#profilePanel");
    if (nameEl) nameEl.textContent = info.name || global.Profile.getNickname() || "—";
    if (meta) meta.textContent = (t("profile.memberSince") || "member since") + " " + (info.created ? new Date(info.created).toLocaleDateString() : "");
    if (global.Avatar) {
      global.Avatar.renderAvatar(avatar, avatarChar);
      global.Avatar.renderBackground(panel, global.Avatar.getBg());
    } else {
      if (avatar) avatar.textContent = avatarChar;
    }
    const grid = $("#recordsGrid");
    if (grid) {
      grid.innerHTML = "";
      const recs = global.Profile.getRecords() || {};
      const keys = Object.keys(recs).filter((k) => !isOwnStatsKey(k));
      if (!keys.length) {
        const p = document.createElement("p");
        p.className = "muted";
        p.textContent = t("profile.noRecords");
        grid.appendChild(p);
      } else {
        const meta = (global.Games && global.Games.list ? global.Games.list() : []).reduce((acc, g) => {
          acc[g.id] = g; return acc;
        }, {});
        keys.forEach((k) => {
          const g = meta[k];
          const d = document.createElement("div");
          d.className = "record";
          const name = g ? t(g.name) : (k === "contest" ? t("contest.title") : k);
          const unit = g && g.unit ? " " + t(g.unit) : "";
          d.innerHTML = '<div class="g"></div><div class="v"></div>';
          d.querySelector(".g").textContent = name;
          d.querySelector(".v").textContent = recs[k] + unit;
          grid.appendChild(d);
        });
      }
      grid.appendChild(ownProgramsCard());
    }
    updateHeaderProfile();
  }

  /* ---------- «Власні програми» в профілі ----------
     Окремий показник (не ігровий рекорд): свої написані й збережені програми. */
  const OWN_STATS = {
    uk: { label: "Власні програми", tip: "Програми, які ти написав і зберіг сам. Готові приклади та запуск чужого коду не рахуються. «Запуски» в досягненнях — це всі виконання в майданчику, навіть приклади." },
    en: { label: "Own programs", tip: "Programs you wrote and saved yourself. Ready-made examples and running example code are not counted. Runs in achievements count every execution, examples included." },
    tr: { label: "Kendi programlarım", tip: "Kendinin yazıp kaydettiği programlar. Hazır örnekler ve örnek kodu çalıştırmalar sayılmaz. Çalıştırmalar ise her çalıştırmayı sayar." }
  };
  const OWN_STATS_KEYS = ["own_programs", "_ownIds"];
  const ownT = (o) => (global.I18n ? global.I18n.langMap(o) : o.uk);
  function isOwnStatsKey(k) {
    if (OWN_STATS_KEYS.indexOf(k) >= 0 || String(k).charAt(0) === "_") return true;
    return !!(global.Profile && global.Profile.isOwnRecordKey && global.Profile.isOwnRecordKey(k));
  }
  function ownProgramsCard() {
    const txt = ownT(OWN_STATS);
    const n = global.Profile && global.Profile.getOwnPrograms ? global.Profile.getOwnPrograms() : 0;
    const d = document.createElement("div");
    d.className = "record own-record";
    d.title = txt.tip;
    d.tabIndex = 0;
    d.setAttribute("aria-label", txt.label + ": " + n + ". " + txt.tip);
    const g = document.createElement("div");
    g.className = "g own-record-label";
    const label = document.createElement("span");
    label.textContent = txt.label;
    const ico = document.createElement("span");
    ico.className = "material-icons own-record-info";
    ico.textContent = "info";
    ico.setAttribute("aria-hidden", "true");
    ico.title = txt.tip;
    g.append(label, ico);
    const v = document.createElement("div");
    v.className = "v own-record-value";
    v.textContent = String(n);
    d.append(g, v);
    return d;
  }

  function updateHeaderProfile() {
    const nameEl = $("#profileName");
    const avatar = $("#avatarTop");
    const loggedIn = !!(global.Profile && global.Profile.current());
    const info = loggedIn ? (global.Profile.info() || {}) : {};
    if (nameEl) nameEl.textContent = loggedIn ? (info.name || global.Profile.getNickname()) : t("profile.guest");
    const avatarVal = (loggedIn && global.Profile.getAvatar()) || "\u{1F9D1}";
    if (global.Avatar) {
      global.Avatar.renderAvatar(avatar, avatarVal);
    } else if (avatar) {
      avatar.textContent = avatarVal;
    }
  }

  function bindRecordRefresh() {
    // Показник у профілі живий: «Власні програми» оновлюються відразу після збереження.
    document.addEventListener("recordchange", () => {
      const view = document.getElementById("view-profile");
      if (view && view.classList.contains("active")) { try { renderProfile(); } catch (e) {} }
    });
  }

  function bindProfileEdit() {
    const rename = $("#renameBtn");
    const big = $("#avatarBig");
    const name = $("#profileDisplayName");
    const bgBtn = $("#bgEditBtn");
    if (rename) {
      rename.onclick = () => {
        if (!global.Profile || !global.Profile.current()) return;
        if (global.Avatar) {
          global.Avatar.openNicknameModal((val) => {
            global.Profile.rename(val);
            renderProfile();
          });
        } else {
          const n = prompt(global.I18n ? global.I18n.tr("Нік:") : "Нік:", global.Profile.getNickname() || "");
          if (n !== null && n.trim()) { global.Profile.rename(n.trim()); renderProfile(); }
        }
      };
    }
    if (big) {
      big.onclick = () => {
        if (!global.Profile || !global.Profile.current()) return;
        if (global.Avatar) {
          global.Avatar.openAvatarModal((val) => {
            global.Profile.setAvatar(val);
            renderProfile();
          });
        } else {
          const emojis = ["\u{1F9D1}", "\u{1F469}", "\u{1F468}", "\u{1F9D2}", "\u{1F47B}", "\u{1F916}", "\u{1F431}", "\u{1F436}", "\u{1F981}", "\u{1F43C}", "\u{1F984}", "\u{1F430}"];
          const cur = global.Profile.getAvatar() || "\u{1F9D1}";
          const choice = prompt((global.I18n ? global.I18n.tr("Аватар (emoji):") : "Аватар (emoji):") + " " + emojis.join(" "), cur);
          if (choice !== null && choice.trim()) { global.Profile.setAvatar(choice.trim()); renderProfile(); }
        }
      };
    }
    if (bgBtn) {
      bgBtn.onclick = () => {
        if (!global.Profile || !global.Profile.current()) return;
        if (global.Avatar) {
          global.Avatar.openBackgroundModal((val) => {
            global.Avatar.setBg(val);
            renderProfile();
          });
        }
      };
    }
    if (name) name.onclick = () => { if (rename) rename.click(); };
  }

  /* ---------- Дії налаштувань ---------- */
  function bindSettingsActions() {
    document.addEventListener("settings-action", (e) => {
      const id = e.detail && e.detail.id;
      if (!id) return;
      if (id === "export") {
        if (!global.Profile) return;
        const data = JSON.stringify({ profile: global.Profile.info(), nickname: global.Profile.getNickname(), records: global.Profile.getRecords() || {} }, null, 2);
        const blob = new Blob([data], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "python-copier-data.json";
        a.click();
        toast(t("set.exportDone"));
      } else if (id === "resetRecords") {
        if (global.Profile && global.Profile.clearRecords) global.Profile.clearRecords();
        toast(t("settings.recordsCleared"));
        renderProfile();
      } else if (id === "clearAll") {
        if (confirm(t("settings.clearAll") + "?")) { localStorage.clear(); location.reload(); }
      } else if (id === "resetSettings") {
        if (global.Settings) global.Settings.resetAll();
        toast(t("set.settingsReset"));
      } else if (id === "github") {
        /* Справжній OAuth: браузер іде на GitHub і повертається вже з кукою. */
        if (global.Net && global.Net.oauthStart) global.Net.oauthStart("github");
        else toast(t("net.failed"));
      } else if (id === "google") {
        toast(t("set.socialDemo"));
      } else if (id === "replayTour") {
        if (global.Pythonchik) global.Pythonchik.tour();
      }
    });
  }

  /* ---------- Learn cards: СПРАВЖНІ тексти ---------- */
  const LEARN = {
    uk: [
      { ico: "🐍", h: "Що таке Python?", p: "Python — одна з найпопулярніших мов програмування у світі: проста й читабельна, але водночас потужна. Нею створюють сайти, ігри, аналіз даних, штучний інтелект та автоматизацію. На цьому сайті ти можеш писати й запускати Python-код прямо у браузері — нічого не встановлюючи." },
      { ico: "🎯", h: "Для чого цей проєкт?", p: "Це навчальний майданчик: знайомся з Python на готових прикладах, тренуйся з підказками, відпочивай у міні-іграх та інструментах, зберігай рекорди у профілі. Акаунт і дані — локальні (демо, без сервера), тож усе залишається у твоєму браузері." }
    ],
    en: [
      { ico: "🐍", h: "What is Python?", p: "Python is one of the most popular programming languages in the world: simple and readable, yet powerful. It is used for websites, games, data analysis, artificial intelligence and automation. On this site you can write and run Python code right in your browser — nothing to install." },
      { ico: "🎯", h: "Why this project?", p: "It is a learning playground: get to know Python with ready examples, practice with hints, relax with mini-games and tools, and keep records in your profile. The account and data are local (demo, no server), so everything stays in your browser." }
    ],
    tr: [
      { ico: "🐍", h: "Python nedir?", p: "Python, dünyanın en popüler programlama dillerinden biridir: basit ve okunaklı, aynı zamanda güçlü. Web siteleri, oyunlar, veri analizi, yapay zekâ ve otomasyon için kullanılır. Bu sitede Python kodunu doğrudan tarayıcıda yazıp çalıştırabilirsin — kurulum gerekmez." },
      { ico: "🎯", h: "Bu proje neden var?", p: "Burası bir öğrenme alanı: hazır örneklerle Python'u tanı, ipuçlarıyla pratik yap, mini oyunlar ve araçlarla dinlen, rekorlarını profilinde sakla. Hesap ve veriler yereldir (demo, sunucu yok), her şey tarayıcında kalır." }
    ]
  };
  function renderLearn() {
    const host = $("#learnSection");
    if (!host) return;
    const items = global.I18n ? global.I18n.langMap(LEARN) : LEARN.uk;
    host.innerHTML = "";
    items.forEach((it) => {
      const c = document.createElement("article");
      c.className = "card elev1 learn-card";
      const ico = document.createElement("span");
      ico.className = "learn-ico";
      ico.textContent = it.ico;
      const h = document.createElement("h3");
      h.textContent = it.h;
      const p = document.createElement("p");
      p.textContent = it.p;
      c.append(ico, h, p);
      host.appendChild(c);
    });
  }

  /* ---------- Новий інтерфейс: підзаголовки, CTA карток, пошук, лист «Ще», прогрес ---------- */
  const SUB_KEYS = {
    python: "home.cardPythonText", modules: "home.cardModulesText", course: "home.cardCourseText",
    tasks: "home.cardTasksText", games: "home.cardGamesText", profile: "home.cardProfileText",
    tools: "tools.sub", feedback: "feedback.sub", achievements: "ach.sub", settings: "settings.sub",
    projects: "home.cardProjectsText", glossary: "home.cardGlossaryText", exam: "home.cardExamText",
    turtle: "turtle.sub", constructor: "mk.sub", season: "season.sub"
  };

  function loc(obj) {
    if (!obj) return "";
    if (global.I18n) return global.I18n.localize(obj);
    return obj.uk || "";
  }

  function decorateSections() {
    Object.keys(SUB_KEYS).forEach((name) => {
      const head = $("#view-" + name + " .section-head");
      if (!head || head.querySelector(".section-sub")) return;
      const p = document.createElement("p");
      p.className = "section-sub";
      p.setAttribute("data-i18n", SUB_KEYS[name]);
      p.textContent = t(SUB_KEYS[name]);
      head.appendChild(p);
    });
  }

  function decorateCards() {
    document.querySelectorAll("#view-home .cards .card[data-goto]").forEach((card) => {
      if (card.querySelector(".card-cta")) return;
      const s = document.createElement("span");
      s.className = "card-cta";
      s.setAttribute("data-i18n", "home.open");
      s.textContent = t("home.open");
      card.appendChild(s);
    });
  }

  function searchIndex() {
    const out = [];
    document.querySelectorAll("#mainnav .rail-btn[data-route]").forEach((b) => {
      const lab = b.querySelector(".rail-label");
      const ico = b.querySelector(".material-icons");
      const name = b.dataset.route;
      out.push({
        kind: "section", label: t("search.kindSection"), name: lab ? lab.textContent.trim() : name,
        icon: ico ? ico.textContent : "arrow_forward", run: () => route(name)
      });
    });
    try {
      if (global.Modules) global.Modules.all().forEach((p) => out.push({
        kind: "module", label: t("search.kindModule"), name: p.name, icon: "storefront",
        run: () => {
          route("modules");
          const input = $("#modulesSearch");
          if (input) { input.value = p.name; input.dispatchEvent(new Event("input", { bubbles: true })); }
        }
      }));
    } catch (e) { console.warn("search modules", e); }
    try {
      if (global.Tasks) global.Tasks.list().forEach((x) => out.push({
        kind: "task", label: t("search.kindTask"), name: loc(x.title), icon: "assignment",
        run: () => { route("tasks"); global.Tasks.open(x.id); }
      }));
    } catch (e) { console.warn("search tasks", e); }
    try {
      if (global.Course) global.Course.lessons().forEach((x) => out.push({
        kind: "lesson", label: t("search.kindLesson"), name: loc(x.title), icon: "school",
        run: () => { route("course"); global.Course.open(x.id); }
      }));
    } catch (e) { console.warn("search course", e); }
    try {
      if (global.Glossary) global.Glossary.terms.forEach((x) => out.push({
        kind: "term", label: t("search.kindTerm"), name: x.term, icon: "menu_book",
        run: () => {
          route("glossary");
          const input = $("#glossSearch");
          if (input) { input.value = x.term; input.dispatchEvent(new Event("input", { bubbles: true })); }
        }
      }));
    } catch (e) { console.warn("search glossary", e); }
    try {
      if (global.Games) global.Games.list().forEach((g) => out.push({
        kind: "game", label: t("search.kindGame"), name: t(g.name), icon: "sports_esports",
        run: () => { route("games"); global.Games.open(g.id); }
      }));
    } catch (e) { console.warn("search games", e); }
    return out;
  }

  function bindGlobalSearch() {
    const box = $("#appbarSearch");
    const input = $("#globalSearch");
    const pop = $("#searchPop");
    if (!box || !input || !pop) return;
    let hot = -1;

    const close = () => { pop.hidden = true; hot = -1; };
    const norm = (s) => String(s).toLowerCase().replace(/['’`]/g, "").replace(/i̇/g, "i");

    function fill(query) {
      const q = norm(query.trim());
      if (!q) return [];
      const items = searchIndex();
      const hits = [];
      for (const it of items) {
        const n = norm(it.name);
        if (n.startsWith(q)) hits.push({ it, rank: 0 });
        else if (n.includes(q)) hits.push({ it, rank: 1 });
      }
      hits.sort((a, b) => a.rank - b.rank || a.it.name.length - b.it.name.length);
      return hits.slice(0, 12).map((h) => h.it);
    }

    function render(hits) {
      pop.innerHTML = "";
      if (!hits.length) {
        const empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = t("search.empty");
        pop.appendChild(empty);
        return;
      }
      hits.forEach((it, i) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "search-row" + (i === hot ? " is-hot" : "");
        const ico = document.createElement("span");
        ico.className = "material-icons";
        ico.textContent = it.icon;
        const name = document.createElement("span");
        name.className = "search-row-name";
        name.textContent = it.name;
        const kind = document.createElement("span");
        kind.className = "search-row-kind";
        kind.textContent = it.label;
        row.append(ico, name, kind);
        row.addEventListener("mousedown", (e) => { e.preventDefault(); });
        row.addEventListener("click", () => pick(it));
        pop.appendChild(row);
      });
    }

    function pick(it) {
      if (!it) return;
      try { it.run(); } catch (e) { console.warn("search pick", e); }
      input.value = "";
      close();
      input.blur();
      document.body.classList.remove("search-open");
    }

    input.addEventListener("input", () => {
      const q = input.value.trim();
      if (!q) { close(); return; }
      hot = 0;
      render(fill(q));
      pop.hidden = false;
    });
    input.addEventListener("focus", () => {
      if (input.value.trim()) { render(fill(input.value)); pop.hidden = false; }
    });
    input.addEventListener("keydown", (e) => {
      const rows = pop.querySelectorAll(".search-row");
      if (e.key === "Escape") { close(); input.blur(); return; }
      if (!rows.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        hot = (hot + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
        rows.forEach((r, i) => r.classList.toggle("is-hot", i === hot));
        rows[hot].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        pick(fill(input.value)[Math.max(hot, 0)]);
      }
    });
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); input.focus();
      }
    });
    document.addEventListener("langchange", () => { if (!pop.hidden && input.value.trim()) render(fill(input.value)); });

    const mBtn = $("#mobileSearchBtn");
    if (mBtn) {
      mBtn.addEventListener("click", () => {
        document.body.classList.add("search-open");
        input.focus();
      });
      input.addEventListener("blur", () => {
        setTimeout(() => {
          if (!input.value.trim()) { document.body.classList.remove("search-open"); close(); }
        }, 160);
      });
    }
  }

  /* «Край прокрутки», як в iOS: доки сторінка не зсунулася — шапка майже
     невидима, щось тільки під нею поїхало — скло густішає й дістає волосину
     рамку. Слухач пасивний, кадрами не керує, а атрибут пише лише коли стан
     змінюється. */
  function bindScrollEdge() {
    let last = null, raf = 0;
    function read() {
      raf = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const next = y > 8 ? "under" : "top";
      if (next !== last) { last = next; document.body.dataset.edge = next; }
    }
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(read); }, { passive: true });
    read();
  }

  function bindMoreSheet() {
    const sheet = $("#moreSheet");
    const grid = $("#moreSheetGrid");
    const btn = $("#navMore");
    if (!sheet || !grid || !btn) return;

    function build() {
      grid.innerHTML = "";
      document.querySelectorAll("#mainnav .rail-btn[data-route]").forEach((src) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.route = src.dataset.route;
        b.classList.toggle("active", src.classList.contains("active"));
        const ico = document.createElement("span");
        ico.className = "material-icons";
        ico.textContent = (src.querySelector(".material-icons") || {}).textContent || "";
        const lab = document.createElement("span");
        lab.textContent = (src.querySelector(".rail-label") || {}).textContent || "";
        b.append(ico, lab);
        b.addEventListener("click", () => { route(src.dataset.route); close(); });
        grid.appendChild(b);
      });
    }
    const open = () => { build(); paintNavLocks(); sheet.hidden = false; document.body.classList.add("sheet-open"); };
    const close = () => { sheet.hidden = true; document.body.classList.remove("sheet-open"); };
    btn.addEventListener("click", () => { sheet.hidden ? open() : close(); });
    sheet.querySelectorAll("[data-more-close]").forEach((el) => el.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) close(); });
    document.addEventListener("routechange", close);
  }

  function updateNavProgress() {
    const fill = $("#navProgressFill");
    const text = $("#navProgressText");
    if (!fill || !text) return;
    let done = 0, total = 0;
    try {
      if (global.Course) { total = global.Course.count || 0; done = global.Course.done(); }
    } catch (e) { return; }
    if (!total) return;
    const pct = Math.round((done / total) * 100);
    fill.style.width = pct + "%";
    text.textContent = t("course.progress", { n: done, total: total, percent: pct });
  }

  /* ---------- Init ---------- */
  function init() {
    try { bindNavDelegation(); } catch (e) { console.warn("bindNavDelegation", e); }
    try { bindRipple(); } catch (e) { console.warn("bindRipple", e); }
    try { bindLang(); } catch (e) { console.warn("bindLang", e); }
    try { bindAudio(); } catch (e) { console.warn("bindAudio", e); }
    try { bindAuth(); } catch (e) { console.warn("bindAuth", e); }
    try { bindProfileEdit(); } catch (e) { console.warn("bindProfileEdit", e); }
    try { bindRecordRefresh(); } catch (e) { console.warn("bindRecordRefresh", e); }
    try { renderProfile(); } catch (e) { console.warn("renderProfile", e); }
    try {
      if (global.Settings) {
        global.Settings.init();
        global.Settings.render($("#settingsBody"));
      }
    } catch (e) { console.warn("Settings", e); }
    try { bindSettingsActions(); } catch (e) { console.warn("bindSettingsActions", e); }
    try { if (global.PythonPad) global.PythonPad.init(); } catch (e) { console.warn("PythonPad", e); }
    try { if (global.Tasks) global.Tasks.init(); } catch (e) { console.warn("Tasks", e); }
    try { if (global.Contest) global.Contest.init(); } catch (e) { console.warn("Contest", e); }
    try { if (global.Daily) global.Daily.init(); } catch (e) { console.warn("Daily", e); }
    try { if (global.Course) global.Course.init(); } catch (e) { console.warn("Course", e); }
    try { if (global.Projects) global.Projects.init(); } catch (e) { console.warn("Projects", e); }
    try { if (global.Glossary) global.Glossary.init(); } catch (e) { console.warn("Glossary", e); }
    try { if (global.Review) global.Review.init(); } catch (e) { console.warn("Review", e); }
    try { if (global.DebugLab) global.DebugLab.init(); } catch (e) { console.warn("DebugLab", e); }
    try { if (global.Mastery) global.Mastery.init(); } catch (e) { console.warn("Mastery", e); }
    try { if (global.Exam) global.Exam.init(); } catch (e) { console.warn("Exam", e); }
    try { if (global.TurtleLab) global.TurtleLab.init(); } catch (e) { console.warn("TurtleLab", e); }
    try { if (global.Constructor) global.Constructor.init(); } catch (e) { console.warn("Constructor", e); }
    try { if (global.Season) global.Season.install(); } catch (e) { console.warn("Season", e); }
    try { if (global.Dashboard) global.Dashboard.init(); } catch (e) { console.warn("Dashboard", e); }
    try { if (global.Backup) global.Backup.init(); } catch (e) { console.warn("Backup", e); }
    try { if (global.Net) global.Net.init(); } catch (e) { console.warn("Net", e); }
    try { if (global.Games) global.Games.init(); } catch (e) { console.warn("Games", e); }
    try { if (global.Tools) global.Tools.init(); } catch (e) { console.warn("Tools", e); }
    try { renderLearn(); } catch (e) { console.warn("renderLearn", e); }
    try { decorateSections(); } catch (e) { console.warn("decorateSections", e); }
    try { decorateCards(); } catch (e) { console.warn("decorateCards", e); }
    try { bindGlobalSearch(); } catch (e) { console.warn("bindGlobalSearch", e); }
    try { bindMoreSheet(); } catch (e) { console.warn("bindMoreSheet", e); }
    try { bindScrollEdge(); } catch (e) { console.warn("bindScrollEdge", e); }
    try { if (global.Pythonchik) global.Pythonchik.init(); } catch (e) { console.warn("Pythonchik", e); }
    try { bindFocusPicker(); } catch (e) { console.warn("bindFocusPicker", e); }
    try { updateNavProgress(); } catch (e) { console.warn("updateNavProgress", e); }

    // початковий маршрут
    try {
      const hash = (location.hash || "#home").slice(1);
      route(["home", "python", "modules", "course", "tasks", "daily", "projects", "glossary", "review", "debug", "mastery", "exam", "turtle", "constructor", "season", "games", "tools", "feedback", "profile", "achievements", "settings", "help"].includes(hash) ? hash : "home");
    } catch (e) { console.warn("initial route", e); }

    if (global.I18n && global.I18n.apply) { try { global.I18n.apply(); } catch (e) {} }
    try { syncNavTitles(); } catch (e) { console.warn("syncNavTitles", e); }
    try { paintNavLocks(); } catch (e) { console.warn("paintNavLocks", e); }
    document.addEventListener("langchange", () => { try { syncNavTitles(); } catch (e) {} });
    document.addEventListener("langchange", () => { try { paintNavLocks(); } catch (e) {} });
    document.addEventListener("seasonchange", () => { try { paintNavLocks(); } catch (e) {} });
    try { mirrorNote(); } catch (e) { console.warn("mirrorNote", e); }
    try { githubReturn(); } catch (e) { console.warn("githubReturn", e); }
    document.addEventListener("langchange", () => { try { mirrorNote(); } catch (e) {} });

    // Command Palette (Ctrl+K)
    try { bindCommandPalette(); } catch (e) { console.warn("bindCommandPalette", e); }

    // Keyboard Shortcuts Help (?)
    try { bindKeyboardShortcutsHelp(); } catch (e) { console.warn("bindKeyboardShortcutsHelp", e); }

    // Copy Code as Image
    try { bindCopyAsImage(); } catch (e) { console.warn("bindCopyAsImage", e); }

    console.info("[app.js] init done");
  }

  /* ---------- Command Palette (Ctrl+K) ---------- */
  function bindCommandPalette() {
    const palette = $("#cmdPalette");
    const input = $("#cmdInput");
    const list = $("#cmdList");
    const backdrop = palette ? palette.querySelector(".cmd-backdrop") : null;
    if (!palette || !input || !list || !backdrop) return;

    let items = [];
    let selected = 0;

    function buildIndex() {
      items = [];
      const t = (k) => global.I18n && global.I18n.t ? global.I18n.t(k) : k;

      // Sections
      document.querySelectorAll("#mainnav .rail-btn[data-route]").forEach((b) => {
        const lab = b.querySelector(".rail-label");
        const ico = b.querySelector(".material-icons");
        const name = b.dataset.route;
        if (!lab) return;
        items.push({
          kind: t("search.kindSection"), name: lab.textContent.trim(), icon: ico ? ico.textContent : "arrow_forward",
          shortcut: "", run: () => { route(name); close(); }
        });
      });

      // Modules
      try {
        if (global.Modules) global.Modules.all().forEach((p) => items.push({
          kind: t("search.kindModule"), name: p.name, icon: "storefront",
          shortcut: "", run: () => { route("modules"); close(); const i = $("#modulesSearch"); if (i) { i.value = p.name; i.dispatchEvent(new Event("input", { bubbles: true })); } }
        }));
      } catch (e) {}

      // Tasks
      try {
        if (global.Tasks) global.Tasks.list().forEach((x) => items.push({
          kind: t("search.kindTask"), name: global.I18n ? global.I18n.localize(x.title) : (x.title?.uk || ""), icon: "assignment",
          shortcut: "", run: () => { route("tasks"); close(); global.Tasks.open(x.id); }
        }));
      } catch (e) {}

      // Course lessons
      try {
        if (global.Course) global.Course.lessons().forEach((x) => items.push({
          kind: t("search.kindLesson"), name: global.I18n ? global.I18n.localize(x.title) : (x.title?.uk || ""), icon: "school",
          shortcut: "", run: () => { route("course"); close(); global.Course.open(x.id); }
        }));
      } catch (e) {}

      // Games
      try {
        if (global.Games) global.Games.list().forEach((g) => items.push({
          kind: t("search.kindGame"), name: t(g.name), icon: "sports_esports",
          shortcut: "", run: () => { route("games"); close(); global.Games.open(g.id); }
        }));
      } catch (e) {}

      // Glossary terms
      try {
        if (global.Glossary) global.Glossary.terms.forEach((x) => items.push({
          kind: t("search.kindTerm"), name: x.term, icon: "menu_book",
          shortcut: "", run: () => { route("glossary"); close(); const i = $("#glossSearch"); if (i) { i.value = x.term; i.dispatchEvent(new Event("input", { bubbles: true })); } }
        }));
      } catch (e) {}

      // Settings shortcuts
      const settingsActions = [
        { id: "theme", label: t("settings.theme"), icon: "dark_mode", shortcut: "", run: () => { route("settings"); close(); const s = $("#themeSelect"); if (s) s.focus(); } },
        { id: "language", label: t("settings.language"), icon: "language", shortcut: "", run: () => { route("settings"); close(); const s = $("#langSelect"); if (s) s.focus(); } },
        { id: "sound", label: t("settings.sound"), icon: "volume_up", shortcut: "", run: () => { route("settings"); close(); const s = $("#sfxToggle"); if (s) s.click(); } },
        { id: "focus", label: t("settings.focusMode"), icon: "center_focus_strong", shortcut: "", run: () => { setFocusMode(!document.body.classList.contains("focus-mode"), true); close(); } },
        { id: "glass", label: t("settings.glass"), icon: "blur_on", shortcut: "", run: () => { route("settings"); close(); const s = $("#glassToggle"); if (s) s.click(); } },
        { id: "reducedMotion", label: t("settings.reducedMotion"), icon: "accessibility", shortcut: "", run: () => { route("settings"); close(); const s = $("#reduceMotion"); if (s) s.click(); } },
        { id: "navStyle", label: t("settings.navStyle"), icon: "view_sidebar", shortcut: "", run: () => { route("settings"); close(); const s = $("#navStyleSelect"); if (s) s.focus(); } },
        { id: "clearData", label: t("settings.clearData"), icon: "delete_sweep", shortcut: "", run: () => { route("settings"); close(); const s = $("#clearDataBtn"); if (s) s.click(); } },
      ];
      settingsActions.forEach(a => items.push({ ...a, kind: t("settings.title") }));

      // Global actions
      items.push(
        { kind: t("cmd.actions"), label: t("cmd.refresh"), icon: "refresh", shortcut: "", run: () => { location.reload(); } },
        { kind: t("cmd.actions"), label: t("cmd.toggleTheme"), icon: "brightness_4", shortcut: "", run: () => { document.body.classList.toggle("dark"); try { if (global.Settings) global.Settings.set("theme", document.body.classList.contains("dark") ? "dark" : "light"); } catch(e) {} close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openProfile"), icon: "person", shortcut: "", run: () => { route("profile"); close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openPython"), icon: "code", shortcut: "", run: () => { route("python"); close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openGames"), icon: "sports_esports", shortcut: "", run: () => { route("games"); close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openTasks"), icon: "assignment", shortcut: "", run: () => { route("tasks"); close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openCourse"), icon: "school", shortcut: "", run: () => { route("course"); close(); } },
        { kind: t("cmd.actions"), label: t("cmd.openModules"), icon: "storefront", shortcut: "", run: () => { route("modules"); close(); } }
      );
    }

    function norm(s) { return String(s).toLowerCase().replace(/['’`]/g, "").replace(/i̇/g, "i"); }

    function filter(query) {
      const q = norm(query.trim());
      if (!q) return items;
      return items.filter((it) => norm(it.name).includes(q) || norm(it.label).includes(q) || norm(it.kind).includes(q));
    }

    function render(filtered) {
      list.innerHTML = "";
      selected = 0;
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "cmd-empty";
        empty.textContent = global.I18n ? global.I18n.t("cmd.empty") : "Нічого не знайдено";
        list.appendChild(empty);
        return;
      }
      let lastKind = null;
      filtered.forEach((it, i) => {
        if (it.kind !== lastKind) {
          const group = document.createElement("div");
          group.className = "cmd-group";
          group.textContent = it.kind;
          group.style.cssText = "padding:8px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--md-primary)";
          list.appendChild(group);
          lastKind = it.kind;
        }
        const row = document.createElement("div");
        row.className = "cmd-item" + (i === selected ? " cmd-sel" : "");
        row.setAttribute("role", "option");
        row.dataset.index = i;
        row.innerHTML = '<span class="material-icons cmd-ico">' + (it.icon || "radio_button_unchecked") + '</span>' +
          '<span class="cmd-name"></span>' +
          '<span class="cmd-kind"></span>' +
          (it.shortcut ? '<kbd class="cmd-shortcut"></kbd>' : "");
        row.querySelector(".cmd-name").textContent = it.name;
        row.querySelector(".cmd-kind").textContent = it.label;
        if (it.shortcut) row.querySelector(".cmd-shortcut").textContent = it.shortcut;
        row.addEventListener("mousedown", (e) => { e.preventDefault(); });
        row.addEventListener("click", () => { select(i); });
        list.appendChild(row);
      });
      updateSelection();
    }

    function updateSelection() {
      list.querySelectorAll(".cmd-item").forEach((el, i) => {
        el.classList.toggle("cmd-sel", i === selected);
        if (i === selected) el.scrollIntoView({ block: "nearest" });
      });
    }

    function select(idx) {
      const filtered = filter(input.value);
      if (filtered[idx] && filtered[idx].run) {
        try { filtered[idx].run(); } catch (e) { console.warn("cmd run", e); }
      }
      close();
    }

    function open() {
      buildIndex();
      input.value = "";
      render(items);
      palette.hidden = false;
      document.body.classList.add("cmd-open");
      setTimeout(() => input.focus(), 0);
    }

    function close() {
      palette.hidden = true;
      document.body.classList.remove("cmd-open");
      input.blur();
    }

    // Keyboard
    document.addEventListener("keydown", (e) => {
      // Open with Ctrl/Cmd+K
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
          e.preventDefault();
          if (palette.hidden) open(); else close();
        }
      }
      if (palette.hidden) return;

      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); selected = (selected + 1) % filter(input.value).length; updateSelection(); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); selected = (selected - 1 + filter(input.value).length) % filter(input.value).length; updateSelection(); return; }
      if (e.key === "Enter") { e.preventDefault(); select(selected); return; }
    });

    // Input filtering
    input.addEventListener("input", () => {
      selected = 0;
      render(filter(input.value));
    });

    // Click outside
    backdrop.addEventListener("click", close);
    palette.addEventListener("click", (e) => { if (e.target === palette) close(); });

    // Rebuild on language change
    document.addEventListener("langchange", () => {
      if (!palette.hidden) {
        buildIndex();
        render(filter(input.value));
      }
    });
  }

  /* ---------- Keyboard Shortcuts Help (?) ---------- */
  function bindKeyboardShortcutsHelp() {
    const modal = $("#kbdHelp");
    const content = $("#kbdContent");
    const closeBtn = modal ? modal.querySelector(".kbd-close") : null;
    if (!modal || !content) return;

    const shortcuts = [
      { category: "cmd.nav", keys: ["Ctrl+K", "⌘K"], desc: "cmd.openPalette" },
      { category: "cmd.nav", keys: ["Escape"], desc: "cmd.closeModal" },
      { category: "cmd.nav", keys: ["Tab"], desc: "cmd.nextFocus" },
      { category: "cmd.nav", keys: ["Shift+Tab"], desc: "cmd.prevFocus" },
      { category: "cmd.editor", keys: ["Ctrl+Enter", "⌘Enter"], desc: "cmd.runCode" },
      { category: "cmd.editor", keys: ["Ctrl+S", "⌘S"], desc: "cmd.saveCode" },
      { category: "cmd.editor", keys: ["Ctrl+Z", "⌘Z"], desc: "cmd.undo" },
      { category: "cmd.editor", keys: ["Ctrl+Y", "⌘Shift+Z"], desc: "cmd.redo" },
      { category: "cmd.editor", keys: ["Ctrl+/", "⌘/"], desc: "cmd.toggleComment" },
      { category: "cmd.editor", keys: ["Tab"], desc: "cmd.indent" },
      { category: "cmd.editor", keys: ["Shift+Tab"], desc: "cmd.outdent" },
      { category: "cmd.editor", keys: ["Alt+Up", "⌥↑"], desc: "cmd.moveLineUp" },
      { category: "cmd.editor", keys: ["Alt+Down", "⌥↓"], desc: "cmd.moveLineDown" },
      { category: "cmd.global", keys: ["F1", "?"], desc: "cmd.openHelp" },
      { category: "cmd.global", keys: ["Ctrl+D", "⌘D"], desc: "cmd.toggleTheme" },
      { category: "cmd.global", keys: ["Ctrl+P", "⌘P"], desc: "cmd.openProfile" },
    ];

    function render() {
      const byCat = {};
      shortcuts.forEach((s) => {
        if (!byCat[s.category]) byCat[s.category] = [];
        byCat[s.category].push(s);
      });

      content.innerHTML = "";
      Object.entries(byCat).forEach(([cat, items]) => {
        const group = document.createElement("div");
        group.className = "kbd-group";
        const label = document.createElement("div");
        label.className = "kbd-category";
        label.textContent = t(cat);
        group.appendChild(label);
        const grid = document.createElement("div");
        grid.className = "kbd-grid";
        items.forEach((item) => {
          const row = document.createElement("div");
          row.className = "kbd-row";
          const keys = document.createElement("div");
          keys.className = "kbd-keys";
          item.keys.forEach((k, i) => {
            const kbd = document.createElement("kbd");
            kbd.textContent = k;
            keys.appendChild(kbd);
            if (i < item.keys.length - 1) {
              const sep = document.createElement("span");
              sep.className = "kbd-sep";
              sep.textContent = "/";
              keys.appendChild(sep);
            }
          });
          const desc = document.createElement("div");
          desc.className = "kbd-desc";
          desc.textContent = t(item.desc);
          row.append(keys, desc);
          grid.appendChild(row);
        });
        group.appendChild(grid);
        content.appendChild(group);
      });
    }

    function open() {
      render();
      modal.hidden = false;
      document.body.classList.add("kbd-open");
      if (global.Audio2 && global.Audio2.SFX) global.Audio2.SFX.click();
      haptic("light");
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove("kbd-open");
    }

    // Open with F1 or ? key (when not in input)
    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "F1" || (e.key === "?" && e.shiftKey)) {
        e.preventDefault();
        if (modal.hidden) open(); else close();
      }
      if (e.key === "Escape" && !modal.hidden) close();
    });

    closeBtn?.addEventListener("click", close);
    modal.querySelector(".kbd-backdrop")?.addEventListener("click", close);
    document.addEventListener("routechange", close);
    document.addEventListener("langchange", render);
  }

  /* ---------- Copy Code as Image ---------- */
  function bindCopyAsImage() {
    const modal = $("#copyImageModal");
    const preview = $("#copyImagePreview");
    const copyBtn = $("#copyImgCopy");
    const downloadBtn = $("#copyImgDownload");
    const closeBtn = modal ? modal.querySelector(".copy-image-close") : null;
    const optLineNumbers = $("#copyImgLineNumbers");
    const optTheme = $("#copyImgTheme");
    const optShadow = $("#copyImgShadow");
    const optWatermark = $("#copyImgWatermark");
    if (!modal || !preview || !copyBtn || !downloadBtn) return;

    let currentCode = "";
    let currentLang = "python";

    function renderPreview() {
      if (!currentCode) {
        preview.innerHTML = '<div class="copy-image-empty" data-i18n="copyImg.empty">Немає коду для перегляду</div>';
        if (global.I18n && global.I18n.apply) global.I18n.apply(preview);
        return;
      }

      // Simple syntax highlighting for preview
      const lines = currentCode.split("\n");
      const showLineNumbers = optLineNumbers?.checked;
      const showTheme = optTheme?.checked;
      const showShadow = optShadow?.checked;
      const showWatermark = optWatermark?.checked;

      let html = "";
      if (showTheme) {
        html += '<style>.copy-image-preview code{background:var(--md-sys-color-surface-container-highest);color:var(--md-sys-color-on-surface)}</style>';
      }

      lines.forEach((line, i) => {
        const num = showLineNumbers ? `<span class="line-num">${i + 1}</span>` : "";
        html += `<div class="code-line">${num}<code>${escapeHtml(line)}</code></div>`;
      });

      if (showWatermark) {
        html += '<div class="copy-image-watermark">python-copier</div>';
      }

      preview.innerHTML = `<div class="code-preview ${showShadow ? "with-shadow" : ""}">${html}</div>`;
    }

    function escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    }

    function open(code, lang) {
      currentCode = code || "";
      currentLang = lang || "python";
      renderPreview();
      modal.hidden = false;
      document.body.classList.add("copy-image-open");
      if (global.Audio2 && global.Audio2.SFX) global.Audio2.SFX.click();
      haptic("light");
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove("copy-image-open");
    }

    // Options change
    [optLineNumbers, optTheme, optShadow, optWatermark].forEach((el) => {
      el?.addEventListener("change", renderPreview);
    });

    // Copy to clipboard as image
    copyBtn.addEventListener("click", async () => {
      const container = preview.querySelector(".code-preview");
      if (!container) return;

      try {
        // Use html2canvas if available, otherwise fallback
        if (window.html2canvas) {
          const canvas = await window.html2canvas(container, {
            backgroundColor: getComputedStyle(document.body).getPropertyValue("--md-sys-color-surface") || "#1C1B1F",
            scale: 2,
            logging: false,
            useCORS: true,
          });
          canvas.toBlob(async (blob) => {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            global.App.toast(t("copyImg.copied"));
            haptic("success");
          }, "image/png");
        } else {
          // Fallback: copy as text with formatting
          await navigator.clipboard.writeText(currentCode);
          global.App.toast(t("copyImg.copiedText"));
          haptic("success");
        }
      } catch (e) {
        console.warn("copy as image", e);
        global.App.toast(t("copyImg.failed"));
        haptic("error");
      }
    });

    // Download as PNG
    downloadBtn.addEventListener("click", async () => {
      const container = preview.querySelector(".code-preview");
      if (!container) return;

      try {
        if (window.html2canvas) {
          const canvas = await window.html2canvas(container, {
            backgroundColor: getComputedStyle(document.body).getPropertyValue("--md-sys-color-surface") || "#1C1B1F",
            scale: 2,
            logging: false,
            useCORS: true,
          });
          const link = document.createElement("a");
          link.download = `python-code-${Date.now()}.png`;
          link.href = canvas.toDataURL("image/png");
          link.click();
          global.App.toast(t("copyImg.downloaded"));
          haptic("success");
        } else {
          global.App.toast(t("copyImg.needHtml2canvas"));
          haptic("warning");
        }
      } catch (e) {
        console.warn("download image", e);
        global.App.toast(t("copyImg.failed"));
        haptic("error");
      }
    });

    closeBtn?.addEventListener("click", close);
    modal.querySelector(".copy-image-backdrop")?.addEventListener("click", close);
    document.addEventListener("routechange", close);
    document.addEventListener("langchange", () => {
      if (global.I18n && global.I18n.apply) global.I18n.apply(modal);
      renderPreview();
    });

    // Expose globally for PythonPad to call
    global.App.openCopyAsImage = open;
  }

  function syncNavTitles() {
    document.querySelectorAll("#mainnav .rail-btn").forEach((btn) => {
      const lab = btn.querySelector(".rail-label");
      if (lab) btn.title = lab.textContent.trim();
    });
  }

  /* Той самий сайт віддають дві адреси: стара (GitHub Pages) — основна,
     нова (Cloudflare Pages) — резерв. Рядок показуємо лише на цих двох:
     на localhost і на прев'ю-деплоях він був би брехнею. */
  const MIRRORS = {
    "nothing12-glitch.github.io": { key: "site.mirrorBackup", href: "https://python-copier.pages.dev", label: "python-copier.pages.dev" },
    "python-copier.pages.dev": { key: "site.mirrorMain", href: "https://nothing12-glitch.github.io/python-copier/", label: "nothing12-glitch.github.io/python-copier" }
  };

  function mirrorNote() {
    const box = document.getElementById("mirrorNote");
    if (!box) return;
    const m = MIRRORS[String(location.hostname || "").toLowerCase()];
    if (!m) { box.hidden = true; return; }
    const text = document.getElementById("mirrorText");
    const link = document.getElementById("mirrorLink");
    if (!text || !link) return;
    text.setAttribute("data-i18n", m.key);
    link.href = m.href;
    link.textContent = m.label;
    box.hidden = false;
    if (global.I18n && global.I18n.apply) global.I18n.apply(box);
  }

  /* Повернення з GitHub: ?gh=ok означає, що сервер уже видав свою куку —
     з неї й відкриваємо сейшн. Рядок прибираємо з адреси, щоб перезавантаження
     сторінки не влаштовувало вхід заново. */
  async function githubReturn() {
    const q = new URLSearchParams(location.search);
    const flag = q.get("gh");
    if (!flag) return;
    q.delete("gh");
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + (location.hash || "#profile"));
    if (flag !== "ok") {
      toast(t(flag === "cancel" ? "profile.ghCancel" : "profile.ghFailed"));
      return;
    }
    const ok = !!(global.Profile && global.Profile.adoptCloud && await global.Profile.adoptCloud());
    toast(t(ok ? "profile.okLogin" : "profile.ghFailed"));
    renderProfile();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
