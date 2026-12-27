/* Інструменти: калькулятор, конвертер величин, випадкові числа */
(function (global) {
  const $ = (s) => document.querySelector(s);

  const TL = {
    uk: {
      nav: "Інструменти", title: "Інструменти", calc: "Калькулятор", conv: "Конвертер величин", rand: "Випадкове",
      length: "Довжина", weight: "Маса", temp: "Температура",
      value: "Значення", from: "З одиниці", to: "В одиницю",
      randNum: "Випадкове число", min: "Мін", max: "Макс", generate: "Згенерувати",
      coin: "Монетка", heads: "Орел", tails: "Решка", flip: "Підкинути",
      dice: "Кубик", roll: "Кинути", err: "Помилка", badRange: "Мін має бути менше за Макс",
      pwd: "Генератор паролів", pwdLen: "Довжина", pwdGen: "Згенерувати", pwdCopy: "Копіювати", pwdCopied: "Скопійовано!",
      pwdStrength: "Надійність", pwdS1: "слабкий", pwdS2: "терпний", pwdS3: "добрий", pwdS4: "мурований",
      date: "Різниця дат", dFrom: "Від", dTo: "До", dEq: "Це той самий день", dDays: "днів різниці", dY: "р", dM: "міс", dD: "дн"
    },
    en: {
      nav: "Tools", title: "Tools", calc: "Calculator", conv: "Unit converter", rand: "Random",
      length: "Length", weight: "Weight", temp: "Temperature",
      value: "Value", from: "From", to: "To",
      randNum: "Random number", min: "Min", max: "Max", generate: "Generate",
      coin: "Coin", heads: "Heads", tails: "Tails", flip: "Flip",
      dice: "Dice", roll: "Roll", err: "Error", badRange: "Min must be less than Max",
      pwd: "Password generator", pwdLen: "Length", pwdGen: "Generate", pwdCopy: "Copy", pwdCopied: "Copied!",
      pwdStrength: "Strength", pwdS1: "weak", pwdS2: "fair", pwdS3: "good", pwdS4: "rock-solid",
      date: "Date difference", dFrom: "From", dTo: "To", dEq: "That is the same day", dDays: "days apart", dY: "y", dM: "mo", dD: "d"
    },
    tr: {
      nav: "Araçlar", title: "Araçlar", calc: "Hesap Makinesi", conv: "Birim dönüştürücü", rand: "Rastgele",
      length: "Uzunluk", weight: "Ağırlık", temp: "Sıcaklık",
      value: "Değer", from: "Kaynak", to: "Hedef",
      randNum: "Rastgele sayı", min: "Min", max: "Maks", generate: "Oluştur",
      coin: "Para", heads: "Yazı", tails: "Tura", flip: "At",
      dice: "Zar", roll: "At", err: "Hata", badRange: "Min, Maks'tan küçük olmalı",
      pwd: "Parola oluşturucu", pwdLen: "Uzunluk", pwdGen: "Oluştur", pwdCopy: "Kopyala", pwdCopied: "Kopyalandı!",
      pwdStrength: "Güç", pwdS1: "zayıf", pwdS2: "idaresiz", pwdS3: "iyi", pwdS4: "kale gibi",
      date: "Tarih farkı", dFrom: "Başlangıç", dTo: "Bitiş", dEq: "Aynı gün", dDays: "gün fark", dY: "y", dM: "ay", dD: "g"
    }
  };
  const S = () => (global.I18n ? global.I18n.langMap(TL) : TL.uk);

  /* ---------- Calculator ---------- */
  let expr = "";
  const PAD = [
    ["C", "op"], ["\u{232B}", "op"], ["%", "op"], ["\u{00F7}", "op"],
    ["7", ""], ["8", ""], ["9", ""], ["\u{00D7}", "op"],
    ["4", ""], ["5", ""], ["6", ""], ["\u{2212}", "op"],
    ["1", ""], ["2", ""], ["3", ""], ["+", "op"],
    ["\u{00B1}", "op"], ["0", ""], [".", ""], ["=", "eq"]
  ];

  function fmtNum(v) {
    if (!isFinite(v)) return S().err;
    const r = parseFloat(v.toPrecision(12));
    return String(r);
  }

  function calcEval() {
    let s = expr
      .replace(/\u{00F7}/gu, "/")
      .replace(/\u{00D7}/gu, "*")
      .replace(/\u{2212}/gu, "-")
      .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
    if (!/^[-+*/().\d\s]+$/.test(s) || !s.trim()) return S().err;
    try {
      const v = Function('"use strict";return (' + s + ')')();
      return typeof v === "number" ? fmtNum(v) : S().err;
    } catch { return S().err; }
  }

  function calcPress(label) {
    if (label === "C") expr = "";
    else if (label === "\u{232B}") expr = expr.slice(0, -1);
    else if (label === "=") {
      const r = calcEval();
      expr = r === S().err ? "" : r;
      const d = $("#calcDisplay");
      if (d) d.textContent = r;
      document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "calc" } }));
      return;
    }
    else if (label === "\u{00B1}") expr = expr.startsWith("-") ? expr.slice(1) : (expr ? "-" + expr : expr);
    else expr += label;
    const d = $("#calcDisplay");
    if (d) d.textContent = expr || "0";
  }

  function buildCalc() {
    const box = $("#calcBox");
    if (!box) return;
    box.innerHTML = "";
    const disp = document.createElement("div");
    disp.className = "calc-display";
    disp.id = "calcDisplay";
    disp.textContent = "0";
    box.appendChild(disp);
    const pad = document.createElement("div");
    pad.className = "calc-pad";
    PAD.forEach(([label, cls]) => {
      const b = document.createElement("button");
      b.type = "button";
      if (cls) b.className = cls;
      b.textContent = label;
      b.onclick = () => calcPress(label);
      pad.appendChild(b);
    });
    box.appendChild(pad);
  }

  /* ---------- Converter ---------- */
  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, t: 1000, lb: 0.45359237, oz: 0.028349523 }
  };
  const TEMPS = ["\u{00B0}C", "\u{00B0}F", "K"];
  let conv = { cat: "length", from: "m", to: "km", val: "1" };

  function convUnits() { return conv.cat === "temp" ? TEMPS : Object.keys(UNITS[conv.cat]); }

  function toC(v, u) { return u === "\u{00B0}C" ? v : u === "\u{00B0}F" ? (v - 32) * 5 / 9 : v - 273.15; }
  function fromC(v, u) { return u === "\u{00B0}C" ? v : u === "\u{00B0}F" ? v * 9 / 5 + 32 : v + 273.15; }

  function convCalc() {
    const x = parseFloat(String(conv.val).replace(",", "."));
    if (isNaN(x)) return "\u{2014}";
    let r;
    if (conv.cat === "temp") r = fromC(toC(x, conv.from), conv.to);
    else r = x * UNITS[conv.cat][conv.from] / UNITS[conv.cat][conv.to];
    return fmtNum(r);
  }

  function buildConv() {
    const box = $("#convBox");
    if (!box) return;
    box.innerHTML = "";
    const s = S();

    const catRow = document.createElement("div");
    catRow.className = "conv-row";
    const catSel = document.createElement("select");
    catSel.className = "md-select";
    [["length", s.length], ["weight", s.weight], ["temp", s.temp]].forEach(([v, label]) => {
      const o = document.createElement("option");
      o.value = v; o.textContent = label;
      catSel.appendChild(o);
    });
    catSel.value = conv.cat;
    catSel.onchange = () => {
      conv.cat = catSel.value;
      conv.from = convUnits()[0];
      conv.to = convUnits()[1] || convUnits()[0];
      buildConv();
    };
    catRow.appendChild(catSel);
    box.appendChild(catRow);

    const valRow = document.createElement("div");
    valRow.className = "conv-row";
    const valInp = document.createElement("input");
    valInp.type = "number";
    valInp.className = "md-input";
    valInp.placeholder = s.value;
    valInp.value = conv.val;
    valInp.oninput = () => { conv.val = valInp.value; res.textContent = convCalc() + " " + conv.to; document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "conv" } })); };
    valRow.appendChild(valInp);
    box.appendChild(valRow);

    const unitRow = document.createElement("div");
    unitRow.className = "conv-row";
    const fromSel = document.createElement("select");
    fromSel.className = "md-select";
    const toSel = document.createElement("select");
    toSel.className = "md-select";
    convUnits().forEach((u) => {
      const a = document.createElement("option"); a.value = u; a.textContent = u; fromSel.appendChild(a);
      const b = document.createElement("option"); b.value = u; b.textContent = u; toSel.appendChild(b);
    });
    if (!convUnits().includes(conv.from)) conv.from = convUnits()[0];
    if (!convUnits().includes(conv.to)) conv.to = convUnits()[1] || convUnits()[0];
    fromSel.value = conv.from;
    toSel.value = conv.to;
    const arrow = document.createElement("span");
    arrow.className = "material-icons muted";
    arrow.textContent = "arrow_forward";
    fromSel.onchange = () => { conv.from = fromSel.value; res.textContent = convCalc() + " " + conv.to; };
    toSel.onchange = () => { conv.to = toSel.value; res.textContent = convCalc() + " " + conv.to; };
    unitRow.append(fromSel, arrow, toSel);
    box.appendChild(unitRow);

    const res = document.createElement("div");
    res.className = "conv-result";
    res.title = s.pwdCopy;
    res.style.cursor = "pointer";
    res.textContent = convCalc() + " " + conv.to;
    /* клік по результату — копія числа в буфер, і коротке «Скопійовано!» */
    res.onclick = () => {
      const done = () => {
        res.textContent = s.pwdCopied;
        setTimeout(() => { res.textContent = convCalc() + " " + conv.to; }, 900);
      };
      const num = String(convCalc());
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(num).then(done).catch(done);
      else done();
    };
    box.appendChild(res);
  }

  /* ---------- Random ---------- */
  function buildRand() {
    const box = $("#randBox");
    if (!box) return;
    box.innerHTML = "";
    const s = S();

    const b1 = document.createElement("div");
    b1.className = "rand-block";
    const h1 = document.createElement("div");
    h1.className = "rand-label";
    h1.textContent = s.randNum;
    const row = document.createElement("div");
    row.className = "conv-row";
    const minI = document.createElement("input");
    minI.type = "number"; minI.className = "md-input"; minI.value = "1"; minI.placeholder = s.min;
    const maxI = document.createElement("input");
    maxI.type = "number"; maxI.className = "md-input"; maxI.value = "100"; maxI.placeholder = s.max;
    row.append(minI, maxI);
    const out1 = document.createElement("div");
    out1.className = "rand-out";
    out1.textContent = "\u{2014}";
    const gen = document.createElement("button");
    gen.className = "btn contained";
    gen.textContent = s.generate;
    gen.onclick = () => {
      const a = parseInt(minI.value, 10), b = parseInt(maxI.value, 10);
      if (isNaN(a) || isNaN(b) || a >= b) { out1.textContent = s.badRange; return; }
      out1.textContent = String(Math.floor(Math.random() * (b - a + 1)) + a);
      document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "rand" } }));
    };
    b1.append(h1, row, gen, out1);
    box.appendChild(b1);

    const b2 = document.createElement("div");
    b2.className = "rand-block";
    const h2 = document.createElement("div");
    h2.className = "rand-label";
    h2.textContent = s.coin;
    const out2 = document.createElement("div");
    out2.className = "rand-out";
    out2.textContent = "\u{2014}";
    const flip = document.createElement("button");
    flip.className = "btn outlined";
    flip.textContent = s.flip;
    flip.onclick = () => {out2.textContent = Math.random() < 0.5 ? s.heads : s.tails; document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "rand" } })); };
    b2.append(h2, flip, out2);
    box.appendChild(b2);

    const b3 = document.createElement("div");
    b3.className = "rand-block";
    const h3 = document.createElement("div");
    h3.className = "rand-label";
    h3.textContent = s.dice;
    const out3 = document.createElement("div");
    out3.className = "rand-out";
    out3.textContent = "\u{2014}";
    const roll = document.createElement("button");
    roll.className = "btn outlined";
    roll.textContent = s.roll;
    roll.onclick = () => {
      const n = Math.floor(Math.random() * 6) + 1;
      out3.textContent = String.fromCodePoint(0x267F + n) + "  " + n;
      document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "rand" } }));
    };
    b3.append(h3, roll, out3);
    box.appendChild(b3);
  }

  /* ---------- Password generator ---------- */
  const PWD_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=";
  let pwdLen = 12;

  function genPwd(n) {
    let s = "";
    /* старі WebKit/Silk не мають crypto.getRandomValues — без фолбека падає
       весь рендер інструментів, а не лише пароль */
    const c = global.crypto || global.msCrypto;
    if (c && c.getRandomValues) {
      const a = new Uint32Array(n);
      c.getRandomValues(a);
      for (let i = 0; i < n; i++) s += PWD_CHARS[a[i] % PWD_CHARS.length];
    } else {
      for (let i = 0; i < n; i++) s += PWD_CHARS[Math.floor(Math.random() * PWD_CHARS.length)];
    }
    return s;
  }

  function buildPwd() {
    const box = $("#pwdBox");
    if (!box) return;
    box.innerHTML = "";
    const s = S();

    const lenRow = document.createElement("div");
    lenRow.className = "pwd-len";
    const lab = document.createElement("label");
    lab.textContent = s.pwdLen + ": " + pwdLen;
    const rng = document.createElement("input");
    rng.type = "range";
    rng.min = 6; rng.max = 32; rng.step = 1; rng.value = pwdLen;
    rng.oninput = () => { pwdLen = parseInt(rng.value, 10); lab.textContent = s.pwdLen + ": " + pwdLen; updStrength(); };
    lenRow.append(lab, rng);
    box.appendChild(lenRow);

    const out = document.createElement("div");
    out.className = "pwd-out";
    out.textContent = genPwd(pwdLen);
    box.appendChild(out);

    /* Смужка надійності: довжина — головний чинник, нехай буде видно */
    const meter = document.createElement("div");
    meter.className = "pwd-meter";
    const fill = document.createElement("i");
    const strengthLab = document.createElement("span");
    meter.append(fill, strengthLab);
    box.appendChild(meter);
    const updStrength = () => {
      const lvl = pwdLen < 8 ? 1 : pwdLen < 12 ? 2 : pwdLen < 20 ? 3 : 4;
      const s2 = S();
      fill.className = "lvl" + lvl;
      fill.style.width = (lvl * 25) + "%";
      strengthLab.textContent = s2.pwdStrength + ": " + s2["pwdS" + lvl];
    };
    updStrength();

    const btns = document.createElement("div");
    btns.className = "pwd-btns";
    const gen = document.createElement("button");
    gen.className = "btn contained";
    gen.textContent = s.pwdGen;
    gen.onclick = () => { out.textContent = genPwd(pwdLen); document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "pwd" } })); };
    const copy = document.createElement("button");
    copy.className = "btn outlined";
    copy.textContent = s.pwdCopy;
    copy.onclick = () => {
      const done = () => { const old = copy.textContent; copy.textContent = s.pwdCopied; setTimeout(() => { copy.textContent = old; }, 1200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(done).catch(done);
      else done();
    };
    btns.append(gen, copy);
    box.appendChild(btns);
  }

  /* ---------- Date difference ---------- */
  function buildDate() {
    const box = $("#dateBox");
    if (!box) return;
    box.innerHTML = "";
    const s = S();
    const today = new Date();
    const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

    const row = document.createElement("div");
    row.className = "conv-row";
    const a = document.createElement("input");
    a.type = "date"; a.className = "md-input"; a.value = iso(today); a.title = s.dFrom;
    const arrow = document.createElement("span");
    arrow.className = "material-icons muted";
    arrow.textContent = "arrow_forward";
    const b = document.createElement("input");
    b.type = "date"; b.className = "md-input"; b.value = iso(today); b.title = s.dTo;
    row.append(a, arrow, b);
    box.appendChild(row);

    const res = document.createElement("div");
    res.className = "conv-result";
    const calc = () => {
      const d1 = new Date(a.value), d2 = new Date(b.value);
      if (isNaN(d1.getTime()) || isNaN(d2.getTime())) { res.textContent = "\u{2014}"; return; }
      const days = Math.round((d2 - d1) / 864e5);
      if (days === 0) { res.textContent = s.dEq; return; }
      const from = days > 0 ? d1 : d2, to = days > 0 ? d2 : d1;
      let y = to.getFullYear() - from.getFullYear();
      let m = to.getMonth() - from.getMonth();
      let dd = to.getDate() - from.getDate();
      if (dd < 0) { m -= 1; dd += new Date(to.getFullYear(), to.getMonth(), 0).getDate(); }
      if (m < 0) { y -= 1; m += 12; }
      const ymd = (y ? " \u{2248} " + y + s.dY : "") + (m ? " " + m + s.dM : "") + " " + dd + s.dD;
      res.textContent = Math.abs(days) + " " + s.dDays + ymd;
    };
    const onChange = () => {
      calc();
      document.dispatchEvent(new CustomEvent("tooluse", { detail: { tool: "date" } }));
    };
    a.onchange = onChange;
    b.onchange = onChange;
    calc();
    box.appendChild(res);
  }

  /* ---------- Labels & init ---------- */
  function applyLabels() {
    const s = S();
    const nav = $("#toolsNavLabel"), ttl = $("#toolsTitle");
    if (nav) nav.textContent = s.nav;
    if (ttl) ttl.textContent = s.title;
    const c = $("#calcTitle"), v = $("#convTitle"), r = $("#randTitle"), p = $("#pwdTitle"), dt = $("#dateTitle");
    if (c) c.textContent = s.calc;
    if (v) v.textContent = s.conv;
    if (r) r.textContent = s.rand;
    if (p) p.textContent = s.pwd;
    if (dt) dt.textContent = s.date;
  }

  function render() {
    applyLabels();
    buildCalc();
    buildConv();
    buildRand();
    buildPwd();
    buildDate();
  }

  function init() {
    if (!$("#calcBox")) return;
    render();
    document.addEventListener("langchange", render);
    /* Калькулятор розуміє й клавіатуру: цифри, + - * / ( ) % .,
       Enter чи = — дорівнює, Backspace — ⌫, Esc — C */
    document.addEventListener("keydown", (e) => {
      if (location.hash !== "#tools") return;
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
      const map = { "*": "\u{00D7}", "/": "\u{00F7}", "-": "\u{2212}", "+": "+", ".": ".", "(": "(", ")": ")", "%": "%" };
      if (/^[0-9]$/.test(e.key)) { calcPress(e.key); e.preventDefault(); }
      else if (map[e.key]) { calcPress(map[e.key]); e.preventDefault(); }
      else if (e.key === "Enter" || e.key === "=") { calcPress("="); e.preventDefault(); }
      else if (e.key === "Backspace") { calcPress("\u{232B}"); e.preventDefault(); }
      else if (e.key === "Escape") { calcPress("C"); e.preventDefault(); }
    });
  }

  global.Tools = { init };
})(window);
