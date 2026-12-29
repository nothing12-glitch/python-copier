/* teacher.js — фікси UI + секретний екран.
   1) Пасхалка: 10 кліків по НАЗВІ в шапці (.appbar-title) -> секретний екран
      із написом «тут нічого немає (поки що…)». (Бонус: Ctrl+Shift+T)
   2) Кнопка музики: повторний клік НЕ вимикає музику, а лише відкриває панель.
   3) Анімована «бульбка» в дизайні «пігулка».
   4) Помідоро-таймер у #pomoBox (щоб tools.js не треба було чіпати).
   Привітання з Днем учителя прибрано на прохання.
*/
(function (global) {
  const t = (k, v) => (global.I18n ? global.I18n.t(k, v) : k);
  const toast = (m) => { if (global.App && global.App.toast) global.App.toast(m); };

  const SL = {
    uk: { soon: "Ще {n} кліків…", empty: "тут нічого немає (поки що…)", close: "Закрити" },
    en: { soon: "{n} clicks to go…", empty: "there is nothing here (yet…)", close: "Close" },
    tr: { soon: "{n} tıklama kaldı…", empty: "burada hiçbir şey yok (şimdilik…)", close: "Kapat" }
  };
  const T = () => (global.I18n ? global.I18n.langMap(SL) : SL.uk);

  /* ---------- 1) Секретний екран «тут нічого немає» ---------- */
  function ensureRoom() {
    let el = document.getElementById("teacherGreet");
    if (el && el.querySelector(".teacher-card")) return el;
    // shield.js створює ПОРОЖНІЙ #teacherGreet (в index.html його вже немає),
    // тому картку будуємо самі й витираємо будь-який старий вміст (конфеті).
    if (!el) {
      el = document.createElement("div");
      el.id = "teacherGreet";
      document.body.appendChild(el);
    }
    el.className = "teacher-greet";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML = "";

    const card = document.createElement("div");
    card.className = "teacher-card";

    const ico = document.createElement("span");
    ico.className = "material-icons room-ico";
    ico.textContent = "search_off";

    const p = document.createElement("p");
    p.className = "room-empty";
    p.dataset.roomText = "1";
    p.textContent = T().empty;

    const row = document.createElement("div");
    row.className = "teacher-close";
    const btn = document.createElement("button");
    btn.className = "btn contained";
    btn.id = "teacherClose";
    btn.dataset.roomClose = "1";
    btn.textContent = T().close;
    btn.addEventListener("click", closeRoom);
    row.appendChild(btn);

    card.append(ico, p, row);
    el.appendChild(card);
    if (!el.dataset.roomBound) {
      el.dataset.roomBound = "1";
      el.addEventListener("click", (e) => { if (e.target === el) closeRoom(); });
    }
    return el;
  }

  function openRoom() {
    const el = ensureRoom();
    if (el.classList.contains("show")) return;
    el.style.display = "grid";
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("show")));
    if (global.Audio2 && global.Audio2.SFX) global.Audio2.SFX.pop();
  }

  function closeRoom() {
    const el = document.getElementById("teacherGreet");
    if (!el) return;
    el.classList.remove("show");
    setTimeout(() => { el.style.display = "none"; }, 450);
  }

  function retextRoom() {
    const txt = document.querySelector("[data-room-text]");
    if (txt) txt.textContent = T().empty;
    const btn = document.querySelector("[data-room-close]");
    if (btn) btn.textContent = T().close;
  }

  let clicks = 0, lastClick = 0;
  function bindTitleEgg() {
    // у новому стилі назва сайту є ще й у бічній панелі — клікабельні обидві
    document.querySelectorAll(".appbar-title, .nav-brand-name").forEach((title) => {
      title.addEventListener("click", () => {
        const now = Date.now();
        if (now - lastClick > 2000) clicks = 0;   // пауза >2с скидає лічильник
        lastClick = now;
        clicks++;
        if (clicks === 7) toast(T().soon.replace("{n}", "3"));
        if (clicks >= 10) { clicks = 0; openRoom(); }
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "t") { e.preventDefault(); openRoom(); }
      else if (e.key === "Escape") closeRoom();
    });
  }

  /* ---------- 2) Фікс кнопки музики (не вимикати при повторному кліку) ---------- */
  function bindMusicFix() {
    // capture на document спрацьовує РАНІШЕ за onclick у app.js і блокує його
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("#musicToggle") : null;
      if (!btn) return;
      e.stopPropagation();
      e.preventDefault();
      const A = global.Audio2;
      if (!A) return;
      if (A.musicOn) {
        if (A.openPanelOnly) A.openPanelOnly();   // просто відкриваємо панель, музика грає далі
      } else {
        A.setMusic(true);
        toast(t("audio.musicOn"));
      }
    }, true);
  }

  /* ---------- 3) Анімована бульбка в пігулці ---------- */
  function initDrop() {
    const nav = document.getElementById("mainnav");
    if (!nav) return;
    const drop = document.createElement("div");
    drop.className = "pill-drop";
    nav.appendChild(drop);
    const SIZES = { small: 40, medium: 48, large: 56 };

    function offsetTo(el, root) {
      let x = 0, y = 0;
      while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return { x, y };
    }
    function place(animate) {
      if (document.body.dataset.nav !== "pill") { drop.classList.remove("on"); return; }
      const active = nav.querySelector(".rail-btn.active");
      if (!active) { drop.classList.remove("on"); return; }
      const ico = active.querySelector(".rail-ico") || active;
      const s = SIZES[document.body.dataset.navSize] || 48;
      const p = offsetTo(ico, nav);
      const x = p.x + ico.offsetWidth / 2 - s / 2;
      const y = p.y + ico.offsetHeight / 2 - s / 2;
      drop.style.width = s + "px";
      drop.style.height = s + "px";
      if (!animate) drop.style.transition = "none";
      drop.style.transform = "translate(" + x + "px," + y + "px)";
      drop.classList.add("on");
      if (!animate) { void drop.offsetWidth; drop.style.transition = ""; }
    }
    // БЕЗ MutationObserver: спостерігач за class у nav породжував шквал
    // зворотних викликів (place змінює клас drop у тому ж піддереві) ->
    // зависання вкладки. Тепер розміщуємо бульбку не частіше разу на кадр.
    let raf = 0;
    function schedule(animate) {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; place(animate); });
    }
    nav.addEventListener("click", () => schedule(true));            // клік по пункту меню
    window.addEventListener("hashchange", () => schedule(true));    // route() змінює location.hash
    window.addEventListener("resize", () => schedule(false));
    document.addEventListener("settingschange", () => schedule(false));
    document.addEventListener("langchange", () => schedule(false));
    setTimeout(() => place(false), 60);
  }

  /* ---------- 4) Помідоро ---------- */
  let pomoTimer = null;
  function renderPomo(force) {
    const box = document.getElementById("pomoBox");
    if (!box) return;
    if (box.dataset.rendered === "1" && !force) return;  // захист від подвійного рендеру
    box.dataset.rendered = "1";
    if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = null; }
    box.innerHTML = "";

    const MODES = [
      ["work", t("pomo.work"), 25 * 60],
      ["short", t("pomo.short"), 5 * 60],
      ["long", t("pomo.long"), 15 * 60]
    ];
    let current = MODES[0], left = current[2];

    const wrap = document.createElement("div"); wrap.className = "pomo";
    const ring = document.createElement("div"); ring.className = "pomo-ring";
    ring.innerHTML = '<svg viewBox="0 0 170 170" width="170" height="170"><circle class="bg" cx="85" cy="85" r="75"/><circle class="fg" cx="85" cy="85" r="75" stroke-dasharray="471.24" stroke-dashoffset="0"/></svg>';
    const fg = ring.querySelector(".fg");
    const time = document.createElement("div"); time.className = "pomo-time";
    ring.appendChild(time);
    wrap.appendChild(ring);

    const modes = document.createElement("div"); modes.className = "pomo-mode";
    MODES.forEach((m, i) => {
      const b = document.createElement("button");
      b.textContent = m[1];
      if (i === 0) b.classList.add("active");
      b.onclick = () => {
        current = m; stop(); left = m[2]; draw();
        modes.querySelectorAll("button").forEach((x, j) => x.classList.toggle("active", j === i));
      };
      modes.appendChild(b);
    });
    wrap.appendChild(modes);

    const btns = document.createElement("div"); btns.className = "pomo-btns";
    const startBtn = document.createElement("button"); startBtn.className = "btn contained";
    const resetBtn = document.createElement("button"); resetBtn.className = "btn outlined";
    resetBtn.textContent = t("pomo.reset");
    btns.append(startBtn, resetBtn);
    wrap.appendChild(btns);
    box.appendChild(wrap);

    function draw() {
      const m = Math.floor(left / 60), s = left % 60;
      time.textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
      fg.setAttribute("stroke-dashoffset", String(471.24 * (1 - left / current[2])));
    }
    function tick() {
      left--;
      if (left <= 0) {
        stop();
        if (global.Audio2 && global.Audio2.SFX) global.Audio2.SFX.win();
        toast(t("pomo.done"));
        left = current[2];
      }
      draw();
    }
    function start() { if (pomoTimer) return; pomoTimer = setInterval(tick, 1000); startBtn.textContent = t("pomo.pause"); }
    function stop() { clearInterval(pomoTimer); pomoTimer = null; startBtn.textContent = t("pomo.start"); }
    startBtn.onclick = () => { if (pomoTimer) stop(); else start(); };
    resetBtn.onclick = () => { stop(); left = current[2]; draw(); };
    stop(); draw();
  }

  function init() {
    bindTitleEgg();
    bindMusicFix();
    initDrop();
    renderPomo(true);
    document.addEventListener("langchange", () => {
      retextRoom();
      const b = document.getElementById("pomoBox");
      if (b) b.dataset.rendered = "";
      renderPomo(true);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  // Маркер TeacherSecret обов'язковий: fix.js перевіряє його наявність і без нього
  // поставив би дубльований фікс кнопки музики.
  global.TeacherSecret = { open: openRoom, close: closeRoom };
})(window);
