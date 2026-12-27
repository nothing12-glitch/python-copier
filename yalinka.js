/* yalinka.js — гра «Ялиночка» (26.12.29):
   прикрашаєш ялинку кульками, дзвіночками, бантами й вогниками,
   зберігаєш PNG або публікуєш у загальну галерею через API воркера.
   Дизайн — компактний код «слот:предмет,колір», той самий код малює
   і велику ялинку, і мініатюри в галереї. */
(function (global) {
  const TXT = {
    uk: {
      lights: "Вогники", eraser: "Гумка", random: "Випадково", reset: "Скинути",
      png: "Зберегти PNG", publish: "Опублікувати", gallery: "Галерея", editor: "Редактор",
      namePrompt: "Підпис під ялинкою (до 24 символів)", publishOk: "Опубліковано! Номер: {n}",
      publishSlow: "Публікувати можна раз на годину — спробуй пізніше",
      publishErr: "Не вдалося опублікувати. Перевір мережу.",
      galleryTitle: "Публічні ялинки", galleryEmpty: "Поки немає опублікованих ялинок — будь першим!",
      anon: "Анонім", count: "Прикрас: {n}", close: "Закрити", offline: "Галерея потребує мережі",
      snow: "Сніжок", errNet: "Сервер не відповів. Перевір мережу."
    },
    en: {
      lights: "Lights", eraser: "Eraser", random: "Random", reset: "Reset",
      png: "Save PNG", publish: "Publish", gallery: "Gallery", editor: "Editor",
      namePrompt: "Caption under the tree (up to 24 characters)", publishOk: "Published! Number: {n}",
      publishSlow: "You can publish once an hour — try later",
      publishErr: "Could not publish. Check your connection.",
      galleryTitle: "Public trees", galleryEmpty: "No published trees yet — be the first!",
      anon: "Anonymous", count: "Decorations: {n}", close: "Close", offline: "The gallery needs a network",
      snow: "Snowfall", errNet: "The server did not answer. Check your connection."
    },
    tr: {
      lights: "Işıklar", eraser: "Silgi", random: "Rastgele", reset: "Sıfırla",
      png: "PNG kaydet", publish: "Yayınla", gallery: "Galeri", editor: "Düzenleyici",
      namePrompt: "Ağacın altındaki başlık (en fazla 24 karakter)", publishOk: "Yayınlandı! Numara: {n}",
      publishSlow: "Saatte bir yayın yapabilirsin — sonra dene",
      publishErr: "Yayınlanamadı. Bağlantını kontrol et.",
      galleryTitle: "Herkese açık ağaçlar", galleryEmpty: "Henüz yayınlanmış ağaç yok — ilk sen ol!",
      anon: "Anonim", count: "Süs: {n}", close: "Kapat", offline: "Galeri için ağ gerekir",
      snow: "Kar", errNet: "Sunucu yanıt vermedi. Bağlantını kontrol et."
    }
  };

  const COLORS = ["#e53935", "#fbc02d", "#1e88e5", "#43a047", "#8e24aa", "#ec407a", "#26c6da", "#eceff1"];
  /* Предмети: 0 кулька, 1 дзвіночок, 2 цукерок, 3 сніжинка, 4 бант, 5 зірка, 6 подарунок;
     99 — вогники, 98 — сніжок у фоні */
  const ITEMS = ["ball", "bell", "candy", "flake", "bow", "star", "gift"];
  const ITEM_ICO = ["🔴", "🔔", "🍬", "❄️", "🎀", "⭐", "🎁"];

  /* ---------- геометрія ялинки (viewBox 300×380) ---------- */

  const TIERS = [
    { apexY: 30, baseY: 150, hw: 92, rows: [64, 100, 134] },
    { apexY: 112, baseY: 246, hw: 116, rows: [160, 198, 232] },
    { apexY: 205, baseY: 342, hw: 136, rows: [252, 292, 326] }
  ];

  const SLOTS = (function () {
    const s = [];
    for (const t of TIERS) {
      for (const y of t.rows) {
        const hw = Math.max(16, ((y - t.apexY) / (t.baseY - t.apexY)) * t.hw - 14);
        const n = Math.max(2, Math.min(7, Math.round(hw / 26)));
        for (let i = 0; i < n; i++) {
          const x = n === 1 ? 150 : 150 - hw + (2 * hw * i) / (n - 1);
          s.push({ x: Math.round(x), y });
        }
      }
    }
    return s;
  })();

  /* ---------- дизайн: кодування/декодування ---------- */

  function encode(design) {
    const parts = [];
    if (design.lights) parts.push("99:1");
    if (design.snow) parts.push("98:1");
    for (const k in design.items) parts.push(k + ":" + design.items[k][0] + "" + design.items[k][1]);
    return parts.join(",");
  }

  function decode(str) {
    const design = { items: {}, lights: false, snow: false };
    String(str || "").split(",").forEach((p) => {
      const m = p.match(/^(\d+):(\d)(\d?)$/);
      if (!m) return;
      const slot = +m[1];
      if (slot === 99) { design.lights = m[2] === "1"; return; }
      if (slot === 98) { design.snow = m[2] === "1"; return; }
      if (slot < SLOTS.length && +m[2] < ITEMS.length) design.items[slot] = [+m[2], Math.min(7, +(m[3] || 0))];
    });
    return design;
  }

  /* ---------- рендер ялинки (SVG) ---------- */

  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function starPoints(cx, cy, r1, r2) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? r2 : r1;
      const a = -Math.PI / 2 + (Math.PI * i) / 5;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }

  function drawItem(g, item, color) {
    const c = COLORS[color];
    if (item === 0) { /* кулька */
      el("rect", { x: -1.5, y: -9, width: 3, height: 3.5, rx: 1, fill: "#b0bec5" }, g);
      el("circle", { cx: 0, cy: -2.5, r: 6, fill: c }, g);
      el("ellipse", { cx: -2, cy: -4.5, rx: 1.6, ry: 2.2, fill: "#fff", "fill-opacity": .45 }, g);
    } else if (item === 1) { /* дзвіночок */
      el("path", { d: "M -5.5 -1 Q -6 -8 0 -8.5 Q 6 -8 5.5 -1 Z", fill: c }, g);
      el("rect", { x: -6.5, y: -1.5, width: 13, height: 2.4, rx: 1.2, fill: c }, g);
      el("circle", { cx: 0, cy: 2.6, r: 1.8, fill: "#8d6e63" }, g);
    } else if (item === 2) { /* цукерок-конус */
      el("path", { d: "M 0 -9 L 5 2 L -5 2 Z", fill: c }, g);
      el("path", { d: "M -2.6 -3.3 L 2.6 -3.3 M -4 0 L 4 0", stroke: "#fff", "stroke-opacity": .55, "stroke-width": 1.6 }, g);
    } else if (item === 3) { /* сніжинка */
      const s = { stroke: c, "stroke-width": 1.7, "stroke-linecap": "round" };
      for (let a = 0; a < 3; a++) {
        el("line", Object.assign({ x1: 0, y1: -6.5, x2: 0, y2: 6.5, transform: "rotate(" + a * 60 + ")" }, s), g);
      }
      el("circle", { cx: 0, cy: 0, r: 1.6, fill: c }, g);
    } else if (item === 4) { /* бант */
      el("path", { d: "M 0 0 L -7 -5 L -7 5 Z", fill: c }, g);
      el("path", { d: "M 0 0 L 7 -5 L 7 5 Z", fill: c }, g);
      el("circle", { cx: 0, cy: 0, r: 2.2, fill: "#fff", "fill-opacity": .6 }, g);
    } else if (item === 5) { /* зірка */
      el("polygon", { points: starPoints(0, -2, 7.5, 3.2), fill: c }, g);
    } else { /* подарунок-коробка */
      el("rect", { x: -6.5, y: -5, width: 13, height: 10, rx: 1.8, fill: c }, g);
      el("rect", { x: -7.5, y: -6.6, width: 15, height: 3, rx: 1.2, fill: c }, g);
      el("rect", { x: -1.3, y: -6.6, width: 2.6, height: 11.6, fill: "#ffd54f" }, g);
      el("path", { d: "M -1.3 -6.6 Q -5.5 -11 -6.6 -6.6 M 1.3 -6.6 Q 5.5 -11 6.6 -6.6", stroke: "#ffd54f", "stroke-width": 1.5, fill: "none" }, g);
    }
  }

  function drawLights(g) {
    TIERS.forEach((t, ti) => {
      const pts = [];
      const rows = 4;
      for (let r = 0; r <= rows; r++) {
        const y = t.apexY + 26 + ((t.baseY - t.apexY - 30) * r) / rows;
        const hw = Math.max(10, ((y - t.apexY) / (t.baseY - t.apexY)) * t.hw - 6);
        pts.push((r % 2 ? 150 + hw : 150 - hw).toFixed(1) + "," + y.toFixed(1));
        pts.push((r % 2 ? 150 - hw * 0.35 : 150 + hw * 0.35).toFixed(1) + "," + (y + 8).toFixed(1));
      }
      el("polyline", { points: pts.join(" "), fill: "none", stroke: "rgba(255,235,150,.35)", "stroke-width": 1 }, g);
      for (let i = 0; i < pts.length; i += 2) {
        const [x, y] = pts[i].split(",").map(Number);
        const c = COLORS[(i + ti) % 6];
        el("circle", { cx: x, cy: y, r: 4.5, fill: c, "fill-opacity": .22 }, g);
        el("circle", { cx: x, cy: y, r: 2, fill: c, class: "yl-tw" + ((i + ti) % 3) }, g);
      }
    });
  }

  /* Сніжок у фоні: детермінований псевдо-рандом, тож мініатюра збігається
     з великою ялинкою в редакторі й на PNG. */
  function drawSnow(svg) {
    let seed = 20260101;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) {
      el("circle", {
        cx: (rnd() * 300).toFixed(1), cy: (rnd() * 310).toFixed(1),
        r: (1 + rnd() * 1.8).toFixed(1), fill: "#fff",
        "fill-opacity": (0.45 + rnd() * 0.45).toFixed(2)
      }, svg);
    }
  }

  /* Малює ялинку в svg-корінь. mode: "edit" — показує підказки порожніх слотів. */
  function renderTree(svg, design, mode) {
    svg.setAttribute("viewBox", "0 0 300 380");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const defs = el("defs", {}, svg);
    const grad = el("linearGradient", { id: "ylg" + (++renderTree.uid), x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#2e7d32" }, grad);
    el("stop", { offset: 1, "stop-color": "#1b5e20" }, grad);
    const fill = "url(#" + grad.id + ")";

    if (design.snow) drawSnow(svg);
    el("rect", { x: 138, y: 336, width: 24, height: 26, rx: 4, fill: "#6d4c41" }, svg);
    el("rect", { x: 128, y: 358, width: 44, height: 16, rx: 5, fill: "#8d6e63" }, svg);
    TIERS.slice().reverse().forEach((t) => {
      el("path", {
        d: `M 150 ${t.apexY} L ${150 + t.hw} ${t.baseY} Q 150 ${t.baseY + 14} ${150 - t.hw} ${t.baseY} Z`,
        fill, stroke: "#14491a", "stroke-width": 1.5
      }, svg);
    });
    /* снігова шапка-зунг під ялинкою — дерево «стоїть» у снігу */
    if (design.snow) {
      el("path", { d: "M 0 380 Q 55 354 150 364 Q 245 354 300 380 Z", fill: "#eef6ff", "fill-opacity": .92 }, svg);
    }
    if (design.lights) drawLights(svg);
    el("polygon", { points: starPoints(150, 22, 13, 5.5), fill: "#ffd54f", stroke: "#f9a825", "stroke-width": 1.2 }, svg);

    SLOTS.forEach((s, i) => {
      const d = design.items[i];
      if (d) {
        const g = el("g", { transform: `translate(${s.x},${s.y})` }, svg);
        drawItem(g, d[0], d[1]);
        if (mode === "edit") { g.setAttribute("class", "yl-slot yl-filled"); g.dataset.slot = i; }
      } else if (mode === "edit") {
        const g = el("g", { transform: `translate(${s.x},${s.y})`, class: "yl-slot yl-empty" }, svg);
        g.dataset.slot = i;
        el("circle", { cx: 0, cy: -2, r: 5, fill: "#fff", "fill-opacity": .14, stroke: "#fff", "stroke-opacity": .28, "stroke-dasharray": "2 2" }, g);
      }
    });
  }
  renderTree.uid = 0;

  /* ---------- міні-ялинка для галереї ---------- */

  function miniTree(data) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "yl-mini");
    renderTree(svg, decode(data), "view");
    return svg;
  }

  /* ---------- основний монтаж ---------- */

  const KEY = "yalinka.design";

  function mount(area, score) {
    const L = global.I18n ? global.I18n.langMap(TXT) : TXT.uk;
    const SFX = () => global.Audio2 && global.Audio2.SFX;
    const toast = (m) => {
      const el2 = document.querySelector("#toast");
      if (!el2) return;
      el2.textContent = m; el2.classList.add("show");
      clearTimeout(el2._t); el2._t = setTimeout(() => el2.classList.remove("show"), 2200);
    };

    let design = decode(localStorage.getItem(KEY) || "");
    let tool = 0, color = 0;

    const wrap = document.createElement("div");
    wrap.className = "yl-wrap";
    area.appendChild(wrap);

    /* --- панель інструментів --- */
    const bar = document.createElement("div");
    bar.className = "yl-bar";
    const items = document.createElement("div");
    items.className = "yl-items";
    ITEMS.forEach((_, i) => {
      const b = document.createElement("button");
      b.className = "yl-tool"; b.textContent = ITEM_ICO[i]; b.type = "button";
      b.onclick = () => { tool = i; syncBar(); SFX() && SFX().click(); };
      items.appendChild(b);
    });
    const lightsBtn = document.createElement("button");
    lightsBtn.className = "yl-tool yl-wide"; lightsBtn.textContent = "✨ " + L.lights; lightsBtn.type = "button";
    lightsBtn.onclick = () => { design.lights = !design.lights; changed(); SFX() && SFX().pop && SFX().pop(); };
    const snowBtn = document.createElement("button");
    snowBtn.className = "yl-tool yl-wide"; snowBtn.textContent = "🌨️ " + L.snow; snowBtn.type = "button";
    snowBtn.onclick = () => { design.snow = !design.snow; changed(); SFX() && SFX().pop && SFX().pop(); };
    const eraserBtn = document.createElement("button");
    eraserBtn.className = "yl-tool yl-wide"; eraserBtn.textContent = "🧽 " + L.eraser; eraserBtn.type = "button";
    eraserBtn.onclick = () => { tool = -1; syncBar(); SFX() && SFX().click(); };
    items.append(lightsBtn, snowBtn, eraserBtn);

    const colors = document.createElement("div");
    colors.className = "yl-colors";
    COLORS.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "yl-color"; b.type = "button";
      b.style.background = c; b.setAttribute("aria-label", c);
      b.onclick = () => { color = i; syncBar(); SFX() && SFX().click(); };
      colors.appendChild(b);
    });
    bar.append(items, colors);

    const actions = document.createElement("div");
    actions.className = "yl-actions";
    const mk = (label, fn, cls) => {
      const b = document.createElement("button");
      b.className = "btn " + (cls || "text"); b.type = "button"; b.textContent = label;
      b.onclick = fn; actions.appendChild(b); return b;
    };
    mk("🎲 " + L.random, () => { design = randomDesign(); changed(); SFX() && SFX().pop && SFX().pop(); });
    mk("🗑 " + L.reset, () => { design = { items: {}, lights: false, snow: false }; changed(); });
    mk("🖼 " + L.png, exportPng);
    mk("🌍 " + L.publish, openPublish, "contained");
    mk("🎄 " + L.gallery, openGallery);

    /* --- сцени: редактор і галерея --- */
    const stage = document.createElement("div");
    stage.className = "yl-stage";
    const editor = document.createElement("div");
    editor.className = "yl-editor";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "yl-tree");
    editor.appendChild(svg);
    stage.appendChild(editor);
    wrap.append(bar, stage, actions);

    svg.addEventListener("click", (e) => {
      const g = e.target.closest(".yl-slot");
      if (!g) return;
      const i = +g.dataset.slot;
      if (tool === -1) { delete design.items[i]; }
      else design.items[i] = [tool, color];
      changed(); SFX() && SFX().click();
    });

    function changed() {
      renderTree(svg, design, "edit");
      try { localStorage.setItem(KEY, encode(design)); } catch (e) { /* сховище повне */ }
      const n = Object.keys(design.items).length + (design.lights ? 1 : 0) + (design.snow ? 1 : 0);
      score.textContent = L.count.replace("{n}", n);
      syncBar();
    }

    function syncBar() {
      items.querySelectorAll(".yl-tool").forEach((b, i) => {
        let on = false;
        if (i < ITEMS.length) on = tool === i;
        else if (i === ITEMS.length) on = !!design.lights;
        else if (i === ITEMS.length + 1) on = !!design.snow;
        else on = tool === -1;
        b.classList.toggle("on", on);
      });
      colors.querySelectorAll(".yl-color").forEach((b, i) => b.classList.toggle("on", i === color));
    }

    function randomDesign() {
      const d = { items: {}, lights: Math.random() < 0.6, snow: Math.random() < 0.45 };
      SLOTS.forEach((_, i) => {
        if (Math.random() < 0.55) d.items[i] = [Math.floor(Math.random() * ITEMS.length), Math.floor(Math.random() * COLORS.length)];
      });
      return d;
    }

    /* --- експорт PNG --- */
    async function exportPng() {
      try {
        const clone = svg.cloneNode(true);
        clone.querySelectorAll(".yl-empty").forEach((n) => n.remove());
        clone.setAttribute("xmlns", NS);
        clone.setAttribute("width", "600"); clone.setAttribute("height", "760");
        const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
        const cv = document.createElement("canvas");
        cv.width = 600; cv.height = 760;
        const cx = cv.getContext("2d");
        cx.fillStyle = document.body.classList.contains("dark") ? "#10152a" : "#fdf7ec";
        cx.fillRect(0, 0, 600, 760);
        cx.drawImage(img, 0, 0, 600, 760);
        URL.revokeObjectURL(url);
        cv.toBlob((blob) => {
          if (!blob) return;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "yalinka.png";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          toast("🖼 " + L.png + " ✓");
        }, "image/png");
      } catch (err) {
        toast(L.publishErr);
      }
    }

    /* --- публікація --- */
    function api() { return (global.Net && global.Net.API) || "https://python-copier-api.homakarsenij68.workers.dev"; }

    function openPublish() {
      if (!navigator.onLine) { toast("📡 " + L.offline); return; }
      const me = global.Net && global.Net.meCache ? global.Net.meCache() : null;
      showSheet(L.publish, (body) => {
        const name = document.createElement("input");
        name.type = "text"; name.maxLength = 24; name.className = "yl-name";
        name.placeholder = L.namePrompt;
        name.value = (me && me.name) || "";
        body.appendChild(name);
        return async () => {
          /* багфікс: раніше будь-яка мережева помилка або не-JSON у відповіді
             «з’їдалися» без тосту — діалог просто мовчки лишався відкритим */
          try {
            const data = encode(design);
            const res = await fetch(api() + "/api/tree", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: name.value.trim().slice(0, 24), data })
            });
            const j = await res.json().catch(() => null);
            if (j && j.ok) { toast(L.publishOk.replace("{n}", j.id)); SFX() && SFX().win && SFX().win(); return true; }
            toast(res.status === 429 ? L.publishSlow : L.publishErr);
            return false;
          } catch (e) {
            toast("📡 " + L.offline);
            return false;
          }
        };
      });
    }

    /* --- галерея --- */
    function openGallery() {
      showSheet(L.galleryTitle, (body) => {
        const grid = document.createElement("div");
        grid.className = "yl-grid";
        const loading = document.createElement("p");
        loading.className = "yl-empty-note";
        loading.textContent = "…";
        body.appendChild(grid);
        grid.appendChild(loading);
        (async () => {
          try {
            const res = await fetch(api() + "/api/tree");
            const j = await res.json();
            loading.remove();
            const list = (j && j.items) || [];
            if (!list.length) {
              const p = document.createElement("p");
              p.className = "yl-empty-note"; p.textContent = L.galleryEmpty;
              grid.appendChild(p); return;
            }
            list.forEach((it) => {
              const card = document.createElement("div");
              card.className = "yl-card";
              card.appendChild(miniTree(it.data));
              const nm = document.createElement("div");
              nm.className = "yl-card-name";
              nm.textContent = (it.name || L.anon) + " · #" + it.id;
              card.appendChild(nm);
              grid.appendChild(card);
            });
          } catch (e) {
            loading.textContent = "📡 " + L.offline;
          }
        })();
        return null;
      });
    }

    /* --- загальна шторка з діалогом --- */
    function showSheet(title, build) {
      const old = document.getElementById("ylSheet");
      if (old) old.remove();
      const bd = document.createElement("div");
      bd.id = "ylSheet"; bd.className = "yl-backdrop";
      const card = document.createElement("div");
      card.className = "yl-sheet"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true");
      const head = document.createElement("div");
      head.className = "yl-sheet-head";
      const h = document.createElement("h3"); h.textContent = title;
      const x = document.createElement("button");
      x.className = "icon-btn"; x.type = "button";
      x.innerHTML = '<span class="material-icons">close</span>';
      const close = () => { bd.classList.add("yl-out"); setTimeout(() => bd.remove(), 180); };
      x.onclick = close;
      head.append(h, x);
      const body = document.createElement("div");
      body.className = "yl-sheet-body";
      const submit = build(body);
      const foot = document.createElement("div");
      foot.className = "yl-sheet-foot";
      if (submit) {
        const ok = document.createElement("button");
        ok.className = "btn contained"; ok.type = "button"; ok.textContent = L.publish;
        let busy = false;
        ok.onclick = async () => {
          if (busy) return;
          busy = true; ok.disabled = true;
          try { const done = await submit(); if (done) close(); } finally { busy = false; ok.disabled = false; }
        };
        foot.appendChild(ok);
      }
      const back = document.createElement("button");
      back.className = "btn text"; back.type = "button"; back.textContent = L.close;
      back.onclick = close;
      foot.appendChild(back);
      card.append(head, body, foot);
      bd.appendChild(card);
      bd.onclick = (e) => { if (e.target === bd) close(); };
      document.body.appendChild(bd);
    }

    changed();
    return () => {
      const old = document.getElementById("ylSheet");
      if (old) old.remove();
    };
  }

  global.Yalinka = { mount, renderTree, decode, miniTree };
})(window);
