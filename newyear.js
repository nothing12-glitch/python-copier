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
  /* 26.12.220: сезон триває весь 7-те включно (inSeason), тож і відлік
     ховаємо лише з настанням 8 січня, а не опівночі сьомого */
  const CELEBRATE_UNTIL = Date.parse("2027-01-08T00:00:00+02:00");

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

  /* Телефони й планшети: менше частинок, кадри 30/с, вужчі ореоли —
     батарея й слабкі GPU дякують, око різниці не помічає. */
  const COARSE = !!(global.matchMedia && matchMedia("(pointer: coarse)").matches);

  /* ---------- гірлянди: реалістичні SVG-провиси з ліхтарями й шапочками ---------- */

  const NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  let swagUid = 0;

  /* Квадратична крива провису: P0(x0,3) → C(mid, 3+2sag) → P1(x1,3) */
  function swagPoint(x0, x1, sag, t) {
    const cx = (x0 + x1) / 2, cy = 3 + sag * 2;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) * (1 - t) * 3 + 2 * (1 - t) * t * cy + t * t * 3;
    return { x, y };
  }

  function drawSwag(svg) {
    const W = Math.max(320, Math.round(svg.clientWidth || innerWidth));
    const H = 56;
    const uid = ++swagUid;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const defs = svgEl("defs", {}, svg);
    COLORS.forEach((c, i) => {
      const g = svgEl("radialGradient", { id: `nybg${uid}_${i}`, cx: ".35", cy: ".3", r: ".85" }, defs);
      svgEl("stop", { offset: "0", "stop-color": "#ffffff", "stop-opacity": ".95" }, g);
      svgEl("stop", { offset: ".3", "stop-color": c }, g);
      svgEl("stop", { offset: "1", "stop-color": "#000000", "stop-opacity": ".28" }, g);
      /* ореол світловіддачі навколо ліхтаря */
      const h = svgEl("radialGradient", { id: `nyhalo${uid}_${i}`, cx: ".5", cy: ".5", r: ".5" }, defs);
      svgEl("stop", { offset: "0", "stop-color": c, "stop-opacity": ".75" }, h);
      svgEl("stop", { offset: ".45", "stop-color": c, "stop-opacity": ".22" }, h);
      svgEl("stop", { offset: "1", "stop-color": c, "stop-opacity": "0" }, h);
    });

    const scallops = Math.max(3, Math.round(W / 230));
    const sw = W / scallops;
    const sag = Math.min(26, 12 + sw * 0.09);
    let wire = "";
    for (let i = 0; i < scallops; i++) {
      const x0 = i * sw, x1 = (i + 1) * sw;
      wire += `M ${x0.toFixed(1)} 3 Q ${((x0 + x1) / 2).toFixed(1)} ${(3 + sag * 2).toFixed(1)} ${x1.toFixed(1)} 3 `;
    }
    /* дріт: темна основа + тонкий блік зверху */
    svgEl("path", { d: wire, fill: "none", stroke: "#2f3a2c", "stroke-width": "2.4", "stroke-linecap": "round" }, svg);
    svgEl("path", { d: wire, fill: "none", stroke: "#7d8a72", "stroke-width": ".8", "stroke-opacity": ".7" }, svg);

    let bulbIdx = 0;
    for (let i = 0; i < scallops; i++) {
      const x0 = i * sw, x1 = (i + 1) * sw;
      /* цвяхи-кріплення на стиках */
      [x0, x1].forEach((px) => {
        svgEl("circle", { cx: px.toFixed(1), cy: 3, r: 2.6, fill: "#9aa0a6" }, svg);
        svgEl("circle", { cx: (px - 0.8).toFixed(1), cy: 2.2, r: .8, fill: "#e3e6e8" }, svg);
      });
      [0.14, 0.32, 0.5, 0.68, 0.86].forEach((t) => {
        const p = swagPoint(x0, x1, sag, t);
        const ci = bulbIdx % COLORS.length;
        /* Зовнішній g тримає позицію (атрибут), внутрішній — анімацію
           гойдання (CSS transform), інакше CSS перезаписав би translate. */
        const pos = svgEl("g", { transform: `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})` }, svg);
        /* гойдаємо кожен третій ліхтар: 80 безперервних SVG-transform
           анімацій перемальовували гірлянду щокадру на всіх вьюхах */
        const g = svgEl("g", { class: bulbIdx % 3 ? "" : "ny-sway" }, pos);
        g.style.animationDelay = ((bulbIdx * 137) % 1400) + "ms";
        /* ніжка + патрон */
        svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 4, stroke: "#2f3a2c", "stroke-width": "1.6" }, g);
        svgEl("rect", { x: -2.6, y: 3.4, width: 5.2, height: 4.6, rx: 1.2, fill: "#c3c9cf" }, g);
        svgEl("rect", { x: -2.6, y: 5, width: 5.2, height: 1, fill: "#8a9199" }, g);
        /* світловіддача: широкий ореол + ближнє сяйво + яскраве ядро.
           На телефонах ореол удвічі менший — градієнти r22 дорогі для GPU. */
        const halo = svgEl("circle", { cx: 0, cy: 16, r: COARSE ? 13 : 22, fill: `url(#nyhalo${uid}_${ci})`, class: "ny-halo" }, g);
        halo.style.animationDelay = ((bulbIdx * 211) % 1800) + "ms";
        const glow = svgEl("circle", { cx: 0, cy: 16, r: 12, fill: COLORS[ci], class: "ny-glow", opacity: ".2" }, g);
        glow.style.animationDelay = ((bulbIdx * 211) % 1800) + "ms";
        /* колба: грушоподібна */
        svgEl("path", {
          d: "M -2 8 L 2 8 L 3.4 11.5 A 5.6 6.4 0 1 1 -3.4 11.5 Z",
          fill: `url(#nybg${uid}_${ci})`
        }, g);
        /* розжарене ядро всередині колби */
        const core = svgEl("circle", { cx: 0, cy: 15, r: 2.4, fill: "#fff", class: "ny-core" }, g);
        core.style.animationDelay = ((bulbIdx * 211) % 1800) + "ms";
        /* блік на склі */
        svgEl("ellipse", { cx: -1.9, cy: 13.2, rx: 1.3, ry: 2.3, fill: "#fff", opacity: ".65" }, g);
        /* кожен п'ятий ліхтар — у новорічній шапочці */
        if (bulbIdx % 5 === 2) {
          const hat = svgEl("g", { transform: "translate(0,14) rotate(-16)" }, g);
          svgEl("path", { d: "M -5 2 Q -1 -8 5 -4 Q 1 -2 5 2 Z", fill: "#d32f2f" }, hat);
          svgEl("rect", { x: -5.6, y: 1, width: 11.2, height: 2.8, rx: 1.4, fill: "#f5f5f5" }, hat);
          svgEl("circle", { cx: 5, cy: -4.4, r: 1.8, fill: "#fff" }, hat);
        }
        bulbIdx++;
      });
    }
  }

  function makeSwag(cls) {
    const g = document.createElement("div");
    g.className = cls;
    g.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "ny-swag-svg");
    svg.setAttribute("preserveAspectRatio", "none");
    g.appendChild(svg);
    drawSwag(svg);
    return g;
  }

  function redrawSwags() {
    document.querySelectorAll(".ny-swag-svg").forEach((s) => drawSwag(s));
  }
  let swagRz = 0;
  function onResizeSwags() {
    clearTimeout(swagRz);
    swagRz = setTimeout(redrawSwags, 180);
  }

  /* шапочки на логотипах — маленький SVG, надійніше за CSS-фігури.
     У сайдбарі шапочка йде потоком ПЕРЕД значком і негативними margin-ами
     наїжджає на нього: такі елементи не зрізаються overflow-ом предків. */
  function hatEl(cls) {
    const h = document.createElement("span");
    h.className = "ny-hat " + cls;
    h.setAttribute("aria-hidden", "true");
    h.innerHTML =
      '<svg viewBox="0 0 32 24" aria-hidden="true">' +
      '<path d="M4 17 L18 3 L29 13 L26 18 Z" fill="#e53935" stroke="#b71c1c" stroke-width="1" stroke-linejoin="round"/>' +
      '<circle cx="18.5" cy="3.4" r="3.4" fill="#ffffff"/>' +
      '<rect x="1" y="15.6" width="29" height="6.4" rx="3.2" fill="#fafafa"/>' +
      "</svg>";
    return h;
  }
  function addHats() {
    const logo = document.querySelector(".appbar-logo");
    if (logo && !logo.querySelector(".ny-hat")) {
      logo.classList.add("ny-hatted");
      logo.appendChild(hatEl("ny-hat-abs"));
    }
    const ico = document.querySelector(".nav-brand-ico");
    const brand = ico && ico.parentElement;
    if (brand && !brand.querySelector(".ny-hat")) {
      brand.insertBefore(hatEl("ny-hat-flow"), brand.firstChild);
    }
  }
  function removeHats() {
    document.querySelectorAll(".ny-hat").forEach((n) => n.remove());
    document.querySelectorAll(".ny-hatted").forEach((n) => n.classList.remove("ny-hatted"));
  }

  let garlandsOn = false;
  function applyGarlands() {
    const want = inSeason();
    if (want === garlandsOn) return;
    garlandsOn = want;
    if (want) {
      document.body.appendChild(makeSwag("ny-swag-top"));
      document.body.appendChild(makeSwag("ny-swag-bottom"));
      addEventListener("resize", onResizeSwags);
      addHats();
    } else {
      removeEventListener("resize", onResizeSwags);
      document.querySelectorAll(".ny-swag-top, .ny-swag-bottom").forEach((n) => n.remove());
      removeHats();
    }
    document.body.classList.toggle("ny-on", want);
  }

  /* ---------- сніжок ---------- */

  let canvas = null, ctx = null, raf = 0, flakes = [], running = false, W = 0, H = 0;
  let sparks = []; /* короткі частинки «вибуху» — маленька родзинка до відліку */

  function burstAt(x, y) {
    if (!canvas || !snowWant()) return; /* canvas існує лише коли сніг увімкнено; motionOff блокував би вибух і в примусовому режимі */
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 170;
      sparks.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        r: 1.4 + Math.random() * 1.6, life: 1, c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (sparks.length > 120) sparks = sparks.slice(-120);
  }

  function snowCount() {
    if (innerWidth < 700) return COARSE ? 24 : 34;
    return Math.min(COARSE ? 46 : 70, Math.round(innerWidth / 22));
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

  let snowRz = 0;
  function onResizeSnow() { clearTimeout(snowRz); snowRz = setTimeout(resize, 180); }

  function resize() {
    if (!canvas) return;
    W = innerWidth; H = innerHeight;
    canvas.width = W; canvas.height = H;
    makeFlakes();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    /* 30 к/с для всіх: снігу вистачає, а 60 fps безперервного
       перемальовування canvas поверх усього застунку крали кадри набору */
    if (now - (frame.last || 0) < 33) return;
    frame.last = now;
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
    /* іскри вибуху: гравітація + згасання, малюємо лише коли є що */
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt * 1.4;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      p.vy += 320 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* 26.12.218: «Сніжок» у налаштуваннях — auto (поважаємо менше анімацій),
     on (сніг попри системне prefers-reduced-motion) або off */
  function snowWant() {
    if (!inSeason()) return false;
    let mode = "auto";
    try { mode = (global.Settings && global.Settings.get("snow")) || "auto"; } catch (e) { /* ще не ініціалізовані */ }
    if (mode === "off") return false;
    if (mode === "on") return true;
    return !motionOff();
  }

  /* Поки видимий сплеш-екран (z-index 99999), сніжок має бути поверх нього */
  function snowZ() {
    if (!canvas) return;
    const sp = document.getElementById("splash");
    canvas.style.zIndex = sp && !sp.classList.contains("pc-hide") ? "100000" : "";
  }

  function applySnow() {
    const want = snowWant();
    if (want && !canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "nySnow";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      resize();
      snowZ();
      addEventListener("resize", onResizeSnow);
      running = true;
      raf = requestAnimationFrame(frame);
    } else if (!want && canvas) {
      running = false;
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResizeSnow);
      canvas.remove();
      canvas = null; ctx = null; flakes = []; sparks = [];
    }
  }

  /* ---------- відлік до Нового року ---------- */

  let widget = null, timer = 0, langBound = false;

  function buildWidget() {
    const sec = document.getElementById("view-home");
    if (!sec || widget) return;
    widget = document.createElement("div");
    widget.id = "nyCountdown";
    widget.className = "card elev2";
    sec.insertBefore(widget, sec.firstChild);
    /* клік по ялинці/салюту — сніжний вибух (родзинка) */
    widget.addEventListener("click", (e) => {
      const em = e.target.closest(".ny-cd-emoji");
      if (em) burstAt(e.clientX, e.clientY);
      /* 26.12.222: 🎉 відліку після Нового року відновлює велике привітання */
      if (em && Date.now() >= TARGET) showGreet();
    });
    if (!langBound) {
      langBound = true;
      document.addEventListener("langchange", renderCountdown);
    }
  }

  let cdNodes = null;
  const cdPv = ["", "", "", ""];
  function renderCountdown() {
    if (document.hidden) return; /* прихована вкладка — перефарбовувати ніхто не бачить */
    /* багфікс: якщо головну вкладку перебудували й відлитий від DOM віджет
       лишився в пам'яті, раніше відлік зникав назавжди — тепер будуємо наново */
    if (widget && !widget.isConnected) widget = null;
    if (!widget) buildWidget();
    if (!widget) return;
    const now = Date.now();
    if (!inSeason(new Date(now)) || now > CELEBRATE_UNTIL) {
      /* інакше тикірка живеться на довгій вкладці вічно, навіть поза сезоном */
      clearInterval(timer);
      timer = 0;
      widget.hidden = true;
      return;
    }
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
    const vals = [String(Math.floor(s / 86400)), String(Math.floor(s / 3600) % 24), String(Math.floor(s / 60) % 60), String(s % 60)];
    if (!cdNodes || !cdNodes.d || !cdNodes.d.isConnected) {
      cdNodes = { d: widget.querySelector("#nyCdD"), h: widget.querySelector("#nyCdH"), m: widget.querySelector("#nyCdM"), sEl: widget.querySelector("#nyCdS") };
      cdPv[0] = cdPv[1] = cdPv[2] = cdPv[3] = ""; /* перебудований віджет — перемальовуємо все */
    }
    const els = [cdNodes.d, cdNodes.h, cdNodes.m, cdNodes.sEl];
    for (let i = 0; i < 4; i++) {
      if (!els[i] || vals[i] === cdPv[i]) continue;
      cdPv[i] = vals[i];
      els[i].textContent = vals[i];
    }
  }

  function applyCountdown() {
    if (!inSeason()) return;
    buildWidget();
    renderCountdown();
    if (!timer && Date.now() < CELEBRATE_UNTIL) timer = setInterval(renderCountdown, 1000);
  }

  /* ---------- велике привітання (26.12.222) ---------- */
  /* З 1 січня привітання розкривається на весь екран — великий рік,
     подяка і власний салют на canvas. Раз на сезон (app.nyGreet.<рік>),
     потім відновлюється кліком по 🎉 на відліку. */
  const GYEAR = new Date(TARGET).getFullYear();
  let greetEl = null, greetRaf = 0, greetLate = 0, greetWake = 0, teaserEl = null;

  function greetSeen() {
    try { return localStorage.getItem("app.nyGreet." + GYEAR) === "1"; } catch (e) { return true; }
  }

  function greetWants() {
    const now = Date.now();
    return now >= TARGET && now < CELEBRATE_UNTIL && inSeason(new Date(now)) && !greetSeen();
  }

  function greetFx() {
    const cv = greetEl.querySelector("#nyGreetFx");
    if (!cv || !snowWant()) return; /* сніг вимкнено — привітання статичне */
    const g = cv.getContext("2d");
    if (!g) return;
    const FW = cv.width = cv.clientWidth || innerWidth;
    const FH = cv.height = cv.clientHeight || innerHeight;
    const FXC = ["#ffd76a", "#ff6ec7", "#7c5cff", "#4ad9ff", "#6bff8e", "#ff4a5e"];
    const rockets = [], parts = [];
    let last = 0, since = 1e9;
    function tick(now) {
      greetRaf = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (now - last < 33) return; /* 30 к/с — як сніжок */
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, FW, FH);
      since += dt * 1000;
      if (since > 700) {
        since = 0;
        rockets.push({
          x: FW * (0.15 + Math.random() * 0.7), y: FH + 6,
          vy: -(FH * (0.9 + Math.random() * 0.4)), ty: FH * (0.12 + Math.random() * 0.3),
          c: FXC[(Math.random() * FXC.length) | 0]
        });
      }
      g.globalCompositeOperation = "lighter";
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        g.fillStyle = r.c;
        g.beginPath(); g.arc(r.x, r.y, 2.2, 0, 6.2832); g.fill();
        if (r.y <= r.ty) {
          rockets.splice(i, 1);
          const n = COARSE ? 40 : 70;
          for (let k = 0; k < n; k++) {
            const a = Math.random() * 6.2832, v = 90 + Math.random() * 320;
            parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: r.c, rr: 1 + Math.random() * 2 });
          }
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt * 1.1;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += 260 * dt;
        p.vx *= Math.pow(0.35, dt); p.vy *= Math.pow(0.35, dt);
        p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = Math.max(0, p.life);
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.rr * p.life + 0.4, 0, 6.2832); g.fill();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }
    greetRaf = requestAnimationFrame(tick);
  }

  /* 26.12.223: вкладка, відкрита ще до півночі, теж дочекується свята */
  function greetWindow() {
    const now = Date.now();
    return now >= TARGET && now < CELEBRATE_UNTIL && inSeason(new Date(now));
  }

  /* 26.12.224: кнопка-«подарунок» посередині екрана — розкриває привітання
     вручну, навіть якщо автопоказ уже був (або вкладка чекала півночі) */
  function buildTeaser() {
    if (teaserEl || !greetWindow()) return;
    teaserEl = document.createElement("button");
    teaserEl.type = "button";
    teaserEl.id = "nyGreetTeaser";
    teaserEl.className = "ny-greet-teaser";
    teaserEl.innerHTML = '<span class="ny-gift">🎁</span><span class="ny-g-teaser-txt"></span>';
    teaserEl.querySelector(".ny-g-teaser-txt").textContent = t("ny.greetOpen");
    teaserEl.addEventListener("click", () => {
      hideTeaser();
      showGreet();
    });
    document.body.appendChild(teaserEl);
  }

  function hideTeaser() {
    if (teaserEl) { teaserEl.remove(); teaserEl = null; }
  }

  function onGreetVisible() {
    if (document.hidden) return;
    if (greetWants()) showGreet();
    else buildTeaser();
  }

  function showGreet() {
    if (greetEl || !inSeason()) return;
    hideTeaser();
    const y = GYEAR, p = y - 1;
    greetEl = document.createElement("div");
    greetEl.id = "nyGreet";
    greetEl.className = "ny-greet";
    greetEl.innerHTML =
      '<canvas id="nyGreetFx" aria-hidden="true"></canvas>' +
      '<div class="ny-g-year">' + y + "</div>" +
      '<div class="ny-g-title"></div>' +
      '<div class="ny-g-sub"></div>' +
      '<div class="ny-g-note"></div>' +
      '<button type="button" class="btn contained ny-g-btn" id="nyGreetBtn"></button>';
    greetEl.querySelector(".ny-g-title").textContent = t("ny.greetTitle", { y });
    greetEl.querySelector(".ny-g-sub").textContent = t("ny.greetSub", { p });
    greetEl.querySelector(".ny-g-note").textContent = t("ny.greetNote");
    greetEl.querySelector("#nyGreetBtn").textContent = t("ny.greetBtn");
    function onKey(ev) { if (ev.key === "Escape") closeGreet(); }
    function closeGreet() {
      cancelAnimationFrame(greetRaf);
      greetRaf = 0;
      try { localStorage.setItem("app.nyGreet." + GYEAR, "1"); } catch (e) { /* приватний режим — не запам'ятаємо */ }
      document.removeEventListener("keydown", onKey);
      greetEl.remove();
      greetEl = null;
      if (greetWindow()) buildTeaser();
    }
    greetEl.querySelector("#nyGreetBtn").addEventListener("click", closeGreet);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(greetEl);
    greetFx();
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
    /* 26.12.222: велике привітання — раз на сезон, коли сплеш уже згас */
    clearTimeout(greetLate);
    greetLate = setTimeout(() => { if (greetWants()) showGreet(); else buildTeaser(); }, 1600);
    /* 26.12.223: прокинутися точно після півночі, якщо вкладка живе з вечора,
       і ще раз перевірити, коли вкладки повертається на передній план */
    const gNow = Date.now();
    if (gNow < TARGET && inSeason()) {
      clearTimeout(greetWake);
      greetWake = setTimeout(() => { if (greetWants()) showGreet(); else buildTeaser(); }, TARGET - gNow + 1700);
    }
    document.addEventListener("visibilitychange", onGreetVisible);
    /* 26.12.224: уже бачив привітання — лишаємо кнопку-подарунок по центру */
    if (greetSeen()) buildTeaser();
    /* Людина може перемкнути reduceMotion у налаштуваннях — реагуємо одразу */
    document.addEventListener("settingschange", refresh);
    /* Навігація перебудовується при зміні мови — шапочки можуть зникнути,
       addHats() ідемпотентна, тож просто повертаємо їх на місце */
    document.addEventListener("langchange", () => { if (garlandsOn) addHats(); });
    try { if (global.Splash && global.Splash.after) global.Splash.after(snowZ); } catch (e) { /* без сплеша */ }
    console.info("[newyear.js] ready, season:", inSeason());
  }

  global.NewYear = { init, refresh, inSeason, TARGET, greet: showGreet };
})(window);
