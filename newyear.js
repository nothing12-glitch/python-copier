/* newyear.js — новорічний настрій (26.12.28):
   1) гірлянди-«провиси» під верхньою панеллю та над нижнім краєм екрана;
   2) падаючий сніжок на canvas — дешеві 2D-кола, пауза у фоні, до 70 сніжинок;
   3) віджет відліку до Нового року 2027 (Київ) на головній вкладці.
   Усе поважає reduceMotion і системний prefers-reduced-motion: сніг зникає,
   ліхтарі лишаються статичними. Сезон показу: 1 грудня — 7 січня. */
(function (global) {
  const t = (k, v) => (global.I18n ? global.I18n.t(k, v) : k);

  /* Ціль — 1 січня 2027, 00:00 за київським часом (UTC+2) */
  const TARGET = Date.parse("2027-01-01T00:00:00+02:00");
  const CELEBRATE_UNTIL = Date.parse("2027-01-07T00:00:00+02:00");

  const COLORS = ["#ff5d5d", "#ffd166", "#6ee76e", "#5db8ff", "#d0a3ff", "#ff9de2"];

  function inSeason(d) {
    d = d || new Date();
    const m = d.getMonth();
    return m === 11 || (m === 0 && d.getDate() <= 7);
  }

  function motionOff() {
    try {
      if (global.Settings && global.Settings.get("reduceMotion")) return true;
    } catch (e) { /* Settings ще не ініціалізовані */ }
    return !!(global.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ---------- гірлянди ---------- */

  function makeSwag(cls) {
    const g = document.createElement("div");
    g.className = cls;
    g.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 22; i++) {
      const b = document.createElement("span");
      b.className = "ny-bulb";
      b.style.setProperty("--c", COLORS[i % COLORS.length]);
      b.style.left = (4 + i * (92 / 21)) + "%";
      b.style.animationDelay = ((i * 137) % 900) + "ms";
      g.appendChild(b);
    }
    return g;
  }

  let garlandsOn = false;
  function applyGarlands() {
    const want = inSeason();
    if (want === garlandsOn) return;
    garlandsOn = want;
    if (want) {
      document.body.appendChild(makeSwag("ny-swag-top"));
      document.body.appendChild(makeSwag("ny-swag-bottom"));
    } else {
      document.querySelectorAll(".ny-swag-top, .ny-swag-bottom").forEach((n) => n.remove());
    }
  }

  /* ---------- сніжок ---------- */

  let canvas = null, ctx = null, raf = 0, flakes = [], running = false, W = 0, H = 0;

  function snowCount() {
    return innerWidth < 700 ? 34 : Math.min(70, Math.round(innerWidth / 22));
  }

  function makeFlakes() {
    flakes = [];
    const n = snowCount();
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 1.8,
        vy: 12 + Math.random() * 26,
        vx: 6 + Math.random() * 14,
        ph: Math.random() * Math.PI * 2,
        o: 0.35 + Math.random() * 0.5
      });
    }
  }

  function resize() {
    if (!canvas) return;
    W = innerWidth; H = innerHeight;
    canvas.width = W; canvas.height = H;
    makeFlakes();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    ctx.clearRect(0, 0, W, H);
    const dt = Math.min(0.05, (now - (frame.prev || now)) / 1000);
    frame.prev = now;
    /* На світлій темі білий сніг зник би — беремо помітний блакитний */
    ctx.fillStyle = document.body.classList.contains("dark") ? "#fff" : "#7fa8d9";
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.ph += dt * 1.6;
      const x = f.x + Math.sin(f.ph) * f.vx * 0.4;
      if (f.y - f.r > H) { f.y = -f.r; f.x = Math.random() * W; }
      ctx.globalAlpha = f.o;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function snowWant() { return inSeason() && !motionOff(); }

  function applySnow() {
    const want = snowWant();
    if (want && !canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "nySnow";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      resize();
      addEventListener("resize", resize);
      running = true;
      raf = requestAnimationFrame(frame);
    } else if (!want && canvas) {
      running = false;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      canvas.remove();
      canvas = null; ctx = null; flakes = [];
    }
  }

  /* ---------- відлік до Нового року ---------- */

  let widget = null, timer = 0;

  function buildWidget() {
    const sec = document.getElementById("view-home");
    if (!sec || widget) return;
    widget = document.createElement("div");
    widget.id = "nyCountdown";
    widget.className = "card elev2";
    sec.insertBefore(widget, sec.firstChild);
    document.addEventListener("langchange", renderCountdown);
  }

  function renderCountdown() {
    if (!widget) return;
    const now = Date.now();
    if (!inSeason(new Date(now)) || now > CELEBRATE_UNTIL) { widget.hidden = true; return; }
    widget.hidden = false;
    if (now >= TARGET) {
      widget.innerHTML = '<span class="ny-cd-emoji">🎉</span><b id="nyCdTitle"></b>';
      widget.querySelector("#nyCdTitle").textContent = t("ny.celebrate");
      clearInterval(timer);
      timer = 0;
      return;
    }
    if (!widget.querySelector("#nyCdTitle")) {
      widget.innerHTML =
        '<span class="ny-cd-emoji">🎄</span><b id="nyCdTitle"></b>' +
        '<span class="ny-cd-units">' +
        '<span class="ny-cd-u"><strong id="nyCdD">0</strong><i id="nyCdDL"></i></span>' +
        '<span class="ny-cd-u"><strong id="nyCdH">0</strong><i id="nyCdHL"></i></span>' +
        '<span class="ny-cd-u"><strong id="nyCdM">0</strong><i id="nyCdML"></i></span>' +
        '<span class="ny-cd-u"><strong id="nyCdS">0</strong><i id="nyCdSL"></i></span>' +
        "</span>";
      widget.querySelector("#nyCdTitle").textContent = t("ny.title");
      widget.querySelector("#nyCdDL").textContent = t("ny.days");
      widget.querySelector("#nyCdHL").textContent = t("ny.hours");
      widget.querySelector("#nyCdML").textContent = t("ny.minutes");
      widget.querySelector("#nyCdSL").textContent = t("ny.seconds");
    }
    const diff = TARGET - now;
    const s = Math.floor(diff / 1000);
    widget.querySelector("#nyCdD").textContent = String(Math.floor(s / 86400));
    widget.querySelector("#nyCdH").textContent = String(Math.floor(s / 3600) % 24);
    widget.querySelector("#nyCdM").textContent = String(Math.floor(s / 60) % 60);
    widget.querySelector("#nyCdS").textContent = String(s % 60);
  }

  function applyCountdown() {
    if (!inSeason()) return;
    buildWidget();
    renderCountdown();
    if (!timer && Date.now() < CELEBRATE_UNTIL) timer = setInterval(renderCountdown, 1000);
  }

  /* ---------- ініціалізація ---------- */

  function refresh() {
    applyGarlands();
    applySnow();
    document.body.classList.toggle("ny-static", motionOff());
  }

  function init() {
    refresh();
    applyCountdown();
    /* Людина може перемкнути reduceMotion у налаштуваннях — реагуємо одразу */
    document.addEventListener("settingschange", refresh);
    console.info("[newyear.js] ready, season:", inSeason());
  }

  global.NewYear = { init, refresh, inSeason };
})(window);
