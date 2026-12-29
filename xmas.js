/* xmas.js — різдвяний набір лімітованих ігор (26.12.34, розширено 26.12.36).
   9 DOM-ігор з паузою через Games.isPaused():
   ❄️ Сніжкобій, 🎁 Піймай подарунок, 🎅 Різдвяне мемо,
   🛷 Сани Санти, 💡 Вогники, ❓ Новорічний квіз,
   ⛄ Різдвяне 2048, 🧊 Сніговий сапер, 🔐 Шифровка Діда.
   Показуються в хабі лише в сезон (NewYear.inSeason). */
(function (global) {
  const t = (k, v) => (global.I18n ? global.I18n.t(k, v) : k);
  const SFX = () => global.Audio2 && global.Audio2.SFX;
  const paused = () => !!(global.Games && global.Games.isPaused());

  function rec(id, val, better) {
    try { return global.Profile && global.Profile.setRecord(id, val, better); } catch (e) { return null; }
  }
  function recBadge(r) {
    return r && r.isNew && r.prev != null ? " · \u{1F3C6} " + L().record : "";
  }
  /* значення налаштування гри з Settings (діалог ⚙ у хабі) */
  function opt(key, fb) {
    let v = null;
    try { v = global.Settings && global.Settings.get(key); } catch (e) { /* ще не готові */ }
    return v === null || v === undefined || v === "" ? fb : v;
  }
  function setScore(el, label, value) { el.textContent = label + ": " + value; }
  function mk(tag, cls, parent, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    if (parent) parent.appendChild(n);
    return n;
  }

  const TXT = {
    uk: { over: "Гра завершена", result: "Результат", again: "Ще раз", time: "Час", misses: "Промахи", bomb: "Бомба!", right: "Правильно!", wrong: "Неправильно!", watch: "Дивись...", your: "Твоя черга", qOf: "Питання {a} з {b}", hint: "Підказка", goal: "Мета", flag: "Прапорець", sapBoom: "Бум! 💥", sapWin: "Поле очищене! 🎉", wasWord: "Слово було:", typePh: "Твоє слово…", wOf: "Слово {a} з {b}", noPeek: "Без підказок", record: "новий рекорд!" },
    en: { over: "Game over", result: "Result", again: "Play again", time: "Time", misses: "Misses", bomb: "Bomb!", right: "Correct!", wrong: "Wrong!", watch: "Watch...", your: "Your turn", qOf: "Question {a} of {b}", hint: "Hint", goal: "Goal", flag: "Flag", sapBoom: "Boom! 💥", sapWin: "Field cleared! 🎉", wasWord: "The word was:", typePh: "Your word…", wOf: "Word {a} of {b}", noPeek: "No hints", record: "new record!" },
    tr: { over: "Oyun bitti", result: "Sonuç", again: "Tekrar oyna", time: "Süre", misses: "Iska", bomb: "Bomba!", right: "Doğru!", wrong: "Yanlış!", watch: "İzle...", your: "Sıra sende", qOf: "Soru {a}/{b}", hint: "İpucu", goal: "Hedef", flag: "Bayrak", sapBoom: "Patladı! 💥", sapWin: "Alan temizlendi! 🎉", wasWord: "Kelime şuydu:", typePh: "Tahminin…", wOf: "Soru {a}/{b}", noPeek: "İpucu yok", record: "yeni rekor!" }
  };
  function L() { return global.I18n ? global.I18n.langMap(TXT) : TXT.uk; }

  /* rAF-цикл, що сам паузується; повертає stop-функцію */
  function loop(fn) {
    let id = 0, closed = false, last = 0;
    const tick = (now) => {
      if (closed) return;
      id = requestAnimationFrame(tick);
      if (paused() || document.hidden) { last = now; return; }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      fn(dt);
    };
    id = requestAnimationFrame(tick);
    return () => { closed = true; cancelAnimationFrame(id); };
  }
  /* Автоперезапуск після виграшу/програшу: не смикаємо гравця назад,
     якщо він уже вийшов з гри, і дочекуємось закінчення паузи. */
  let againTimer = 0;
  function again(id, ms) {
    clearTimeout(againTimer);
    const tryOpen = () => {
      const G = global.Games;
      if (!G) return;
      if (G.current && G.current() !== id) return;
      if (G.isPaused && G.isPaused()) { againTimer = setTimeout(tryOpen, 600); return; }
      G.open(id);
    };
    againTimer = setTimeout(tryOpen, ms || 1800);
  }

  /* ---------- ❄️ Сніжкобій: торкайся сніжок, поки не впали ---------- */
  function mountSnow(area, score) {
    const box = mk("div", "xs-box", area);
    const hud = mk("div", "xs-hud", area);
    const DUR = Math.max(15, Number(opt("xsTime", 45)) || 45);
    const SPD = { slow: .65, normal: 1, fast: 1.5 }[opt("xsSpeed", "normal")] || 1;
    const SZ = { small: .75, normal: 1, big: 1.4 }[opt("xsSize", "normal")] || 1;
    const MISS_MAX = Math.max(2, Number(opt("xsMiss", 5)) || 5);
    let hits = 0, miss = 0, left = DUR, spawnAcc = 0;
    const items = [];
    setScore(score, t("games.score"), 0);
    let hudPv = "";
    function renderHud() {
      const txt = `${L().time}: ${Math.ceil(left)}s · ${L().misses}: ${miss}/${MISS_MAX}`;
      if (txt === hudPv) return; /* рядок змінюється раз на секунду, не щокадру */
      hudPv = txt;
      hud.textContent = txt;
    }
    renderHud();
    function spawn() {
      const golden = Math.random() < 0.05;
      const s = mk("div", "xs-snow" + (golden ? " xs-gold" : ""), box, golden ? "⭐" : "❄️");
      s.style.left = (4 + Math.random() * 90) + "%";
      s.style.fontSize = Math.round((golden ? 28 : 30) * SZ) + "px";
      const it = { node: s, x: s.offsetLeft, y: -40, v: (130 + Math.random() * 160) * SPD, dead: false, golden };
      s.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (it.dead || paused()) return;
        it.dead = true; hits += golden ? 3 : 1;
        setScore(score, t("games.score"), hits);
        SFX() && SFX().coin();
        s.classList.add("xs-pop");
        setTimeout(() => s.remove(), 220);
      });
      items.push(it);
    }
    const stop = loop((dt) => {
      left -= dt;
      spawnAcc += dt;
      const rate = left < 15 ? 0.42 : 0.62;
      if (spawnAcc > rate) { spawnAcc = 0; spawn(); }
      const H = box.clientHeight || 300;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.dead) { items.splice(i, 1); continue; }
        it.y += it.v * dt;
        it.node.style.top = it.y + "px";
        if (it.y > H - 20) {
          it.node.remove(); items.splice(i, 1); miss++;
          renderHud();
          if (miss >= MISS_MAX) return over();
        }
      }
      renderHud();
      if (left <= 0) over();
    });
    function over() {
      stop();
      const r = rec("xsnow", hits, "high");
      SFX() && SFX().lose();
      box.innerHTML = "";
      mk("div", "xs-over", box, `${L().over}: ${hits} ❄️` + recBadge(r));
      again("xsnow", 2200);
    }
    return stop;
  }

  /* ---------- 🎁 Піймай подарунок: рухай кошик ---------- */
  function mountCatch(area, score) {
    const box = mk("div", "xs-box", area);
    const basket = mk("div", "xs-basket", box, "🧺");
    const hud = mk("div", "xs-hud", area);
    const DUR = Math.max(15, Number(opt("xcTime", 45)) || 45);
    const BS = { small: .75, normal: 1, big: 1.35 }[opt("xcBasket", "normal")] || 1;
    const BOMB_P = { rare: .06, normal: .15, often: .3 }[opt("xcBombs", "normal")] || .15;
    basket.style.fontSize = Math.round(42 * BS) + "px";
    let bx = 0.5, pts = 0, left = DUR, spawnAcc = 0;
    const items = [];
    setScore(score, t("games.score"), 0);
    basket.style.left = "50%";
    let hudPv = "";
    function renderHud() {
      const txt = `${L().time}: ${Math.ceil(left)}s`;
      if (txt === hudPv) return;
      hudPv = txt;
      hud.textContent = txt;
    }
    renderHud();
    function move(nx) {
      bx = Math.min(1, Math.max(0, nx));
      basket.style.left = (bx * 100) + "%";
    }
    let boxR = box.getBoundingClientRect();
    const onPtr = (e) => {
      /* геометрія НЕ читається на кожен pointermove (миша дає до 120 Гц) —
         прямокутник нерухомий, цикл оновлює його один раз на кадр */
      if (!boxR.width) return;
      move((e.clientX - boxR.left) / boxR.width);
    };
    box.addEventListener("pointermove", onPtr);
    box.addEventListener("pointerdown", onPtr);
    const onKey = (e) => {
      if (paused()) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { move(bx - 0.07); e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { move(bx + 0.07); e.preventDefault(); }
    };
    window.addEventListener("keydown", onKey);
    function spawn() {
      const r = Math.random();
      const kind = r < BOMB_P ? "bomb" : r < BOMB_P + 0.16 ? "star" : "gift";
      const s = mk("div", "xs-drop", box, kind === "bomb" ? "💣" : kind === "star" ? "⭐" : "🎁");
      s.style.left = (3 + Math.random() * 94) + "%";
      items.push({ node: s, x: parseFloat(s.style.left), y: -34, v: 150 + Math.random() * 110 + (45 - left) * 2.4, kind });
    }
    const stop = loop((dt) => {
      left -= dt;
      spawnAcc += dt;
      if (spawnAcc > 0.72) { spawnAcc = 0; spawn(); }
      const H = box.clientHeight || 300, W = box.clientWidth || 300;
      boxR = box.getBoundingClientRect();
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.v * dt;
        it.node.style.top = it.y + "px";
        const cx = (it.x / 100) * W, bpx = bx * W;
        if (it.y > H - 56 * BS && it.y < H - 6 && Math.abs(cx - bpx) < 40 * BS) {
          it.node.remove(); items.splice(i, 1);
          if (it.kind === "bomb") return over(true);
          pts += it.kind === "star" ? 2 : 1;
          setScore(score, t("games.score"), pts);
          SFX() && SFX().coin();
          continue;
        }
        if (it.y > H) { it.node.remove(); items.splice(i, 1); }
      }
      renderHud();
      if (left <= 0) over(false);
    });
    function over(bomb) {
      stop();
      box.removeEventListener("pointermove", onPtr);
      box.removeEventListener("pointerdown", onPtr);
      window.removeEventListener("keydown", onKey);
      const r = rec("xcatch", pts, "high");
      SFX() && SFX().lose();
      box.innerHTML = "";
      mk("div", "xs-over", box, (bomb ? `💥 ${L().bomb} ${pts} 🎁` : `${L().over}: ${pts} 🎁`) + recBadge(r));
      again("xcatch", 2200);
    }
    return () => {
      stop();
      box.removeEventListener("pointermove", onPtr);
      box.removeEventListener("pointerdown", onPtr);
      window.removeEventListener("keydown", onKey);
    };
  }

  /* ---------- 🎅 Різдвяне мемо ---------- */
  function mountXMemory(area, score) {
    const EMO = ["🎄", "🎅", "⛄", "🎁", "🔔", "⭐", "🦌", "🍪", "🕯️", "🧤", "🎶", "☃️"];
    const pairs = Math.min(EMO.length, Math.max(4, Number(opt("xmPairs", 8)) || 8));
    const PEEK = Math.max(0, Number(opt("xmPeek", 0)) || 0);
    const set = EMO.slice(0, pairs);
    const deck = [...set, ...set];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    const grid = mk("div", "xmem", area);
    grid.style.gridTemplateColumns = "repeat(" + (pairs > 8 ? 6 : 4) + ", 1fr)";
    if (pairs > 8) grid.style.maxWidth = "540px";
    const win = mk("div", "xs-status", area);
    let first = null, lock = false, moves = 0, done = 0, closed = false;
    setScore(score, t("games.score"), 0);
    deck.forEach((emo) => {
      const c = mk("div", "mcard", grid);
      c.dataset.emo = emo;
      c.onclick = () => {
        if (paused() || lock || c.classList.contains("flip") || c.classList.contains("done")) return;
        c.textContent = emo; c.classList.add("flip"); SFX() && SFX().pop();
        if (!first) { first = c; return; }
        moves++; setScore(score, t("games.score"), moves);
        if (first.dataset.emo === emo) {
          first.classList.add("done"); c.classList.add("done"); first = null; done++;
          SFX() && SFX().coin();
          if (done === set.length) {
            SFX() && SFX().win();
            win.textContent = "🎉 " + L().result + ": " + moves + recBadge(rec("xmemory", moves, "low"));
            again("xmemory", 2400);
          }
        } else {
          lock = true;
          const a = first, b = c; first = null;
          setTimeout(() => {
            a.classList.remove("flip"); b.classList.remove("flip");
            a.textContent = ""; b.textContent = ""; lock = false;
          }, 700);
        }
      };
    });
    if (PEEK) {
      lock = true;
      [...grid.children].forEach((c) => { c.textContent = c.dataset.emo; c.classList.add("flip"); });
      setTimeout(() => {
        if (closed) return;
        [...grid.children].forEach((c) => { c.classList.remove("flip"); c.textContent = ""; });
        lock = false;
      }, PEEK * 1000);
    }
    return () => { closed = true; };
  }

  /* ---------- 🛷 Сани Санти: перестрибуй ялинки ---------- */
  function mountSleigh(area, score) {
    const box = mk("div", "xs-box xs-run", area);
    const sleigh = mk("div", "xs-sleigh", box, "🛷");
    const SPD0 = { slow: 190, normal: 250, fast: 330 }[opt("xlSpeed", "normal")] || 250;
    const GAP0 = { few: 2.3, normal: 1.7, many: 1.2 }[opt("xlObstacles", "normal")] || 1.7;
    let y = 0, vy = 0, dist = 0, spawnAcc = 1.2, running = true;
    const trees = [];
    setScore(score, t("games.score"), 0);
    function jump() {
      if (!running || paused()) return;
      if (y <= 0.5) { vy = 560; SFX() && SFX().pop(); }
    }
    const onKey = (e) => {
      if (paused()) return;
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") { jump(); e.preventDefault(); }
    };
    box.addEventListener("pointerdown", jump);
    window.addEventListener("keydown", onKey);
    const stop = loop((dt) => {
      const H = box.clientHeight || 300, W = box.clientWidth || 300;
      const spd = SPD0 + dist / 90;
      dist += spd * dt;
      vy -= 1500 * dt;
      y = Math.max(0, y + vy * dt);
      sleigh.style.bottom = (10 + y * 0.45) + "px";
      spawnAcc -= dt;
      if (spawnAcc <= 0) {
        spawnAcc = Math.max(GAP0 * 0.45, GAP0 - dist / 9000) * (0.7 + Math.random() * 0.6);
        const tr = mk("div", "xs-tree", box, "🌲");
        trees.push({ node: tr, x: W + 30 });
      }
      for (let i = trees.length - 1; i >= 0; i--) {
        const it = trees[i];
        it.x -= spd * dt;
        it.node.style.left = it.x + "px";
        if (it.x < -40) { it.node.remove(); trees.splice(i, 1); continue; }
        /* зона саней: 8%..20% ширини, низ — якщо стрибнув невисоко */
        if (it.x < W * 0.2 && it.x > W * 0.08 && y < 50) return over();
      }
      setScore(score, t("games.score"), Math.floor(dist / 40));
    });
    function over() {
      running = false;
      stop();
      box.removeEventListener("pointerdown", jump);
      window.removeEventListener("keydown", onKey);
      const pts = Math.floor(dist / 40);
      const r = rec("xsleigh", pts, "high");
      SFX() && SFX().lose();
      mk("div", "xs-over", box, `${L().over}: ${pts} м` + recBadge(r));
      again("xsleigh", 2200);
    }
    return () => {
      stop();
      box.removeEventListener("pointerdown", jump);
      window.removeEventListener("keydown", onKey);
    };
  }

  /* ---------- 💡 Вогники: повтори послідовність ---------- */
  function mountLights(area, score) {
    const ALL_COLORS = ["#ff5d5d", "#ffd166", "#6ee76e", "#5db8ff", "#d0a3ff", "#ff9de2", "#ff8c42", "#22d3ee"];
    const N = Math.min(ALL_COLORS.length, Math.max(4, Number(opt("xgCount", 6)) || 6));
    const COLORS = ALL_COLORS.slice(0, N);
    const TEMPO = { slow: 1.5, normal: 1, fast: .65 }[opt("xgSpeed", "normal")] || 1;
    const START = Math.max(1, Number(opt("xgStart", 1)) || 1);
    const SHOW = Math.round(520 * TEMPO), GAPMS = Math.round(600 * TEMPO);
    const wrap = mk("div", "xs-bulbs", area);
    const bulbs = COLORS.map((c) => {
      const b = mk("button", "xs-bulb", wrap);
      b.style.background = c;
      b.style.color = c;
      return b;
    });
    const status = mk("div", "xs-status", area);
    let seq = [], idx = 0, level = 0, accepting = false, closed = false;
    setScore(score, t("games.score"), 0);
    function flash(i) {
      bulbs[i].classList.add("lit");
      SFX() && SFX().pop();
      setTimeout(() => { if (!closed) bulbs[i].classList.remove("lit"); }, Math.round(320 * TEMPO));
    }
    function play() {
      accepting = false;
      status.textContent = L().watch;
      let n = 0;
      /* послідовність показуємо кроками: на паузі — чекаємо, не «з'їдаємо» вогники */
      const step = () => {
        if (closed) return;
        if (paused()) { setTimeout(step, 250); return; }
        if (n < seq.length) { flash(seq[n]); n++; setTimeout(step, SHOW); }
        else setTimeout(() => {
          if (closed) return;
          accepting = true; idx = 0;
          status.textContent = L().your;
        }, GAPMS);
      };
      setTimeout(step, GAPMS);
    }
    function next() {
      level++;
      setScore(score, t("games.score"), level);
      seq.push((Math.random() * COLORS.length) | 0);
      while (seq.length < START) seq.push((Math.random() * COLORS.length) | 0);
      play();
    }
    bulbs.forEach((b, i) => {
      b.onclick = () => {
        if (!accepting || paused() || closed) return;
        flash(i);
        if (i === seq[idx]) {
          idx++;
          if (idx === seq.length) {
            accepting = false;
            rec("xlights", level, "high");
            SFX() && SFX().coin();
            setTimeout(() => { if (!closed) next(); }, 800);
          }
        } else {
          accepting = false;
          rec("xlights", level, "high");
          SFX() && SFX().lose();
          status.textContent = `${L().over}: ${level}`;
          seq = []; level = 0;
          setScore(score, t("games.score"), 0);
          setTimeout(() => { if (!closed) next(); }, 1900);
        }
      };
    });
    next();
    return () => { closed = true; };
  }

  /* ---------- ❓ Новорічний квіз ---------- */
  const QUIZ = {
    uk: [
      ["Хто приносить подарунки дітям на Різдво в Україні?", ["Святий Миколай", "Дід Мороз", "Снігуронька"], 0],
      ["Яка страва починає українську святвечерю?", ["Кутя", "Борщ", "Вареники"], 0],
      ["Скільки страв традиційно готують на святвечерю?", ["12", "7", "9"], 0],
      ["У якій країні Різдвяний дід — Йоулупуккі?", ["Фінляндія", "Швеція", "Норвегія"], 0],
      ["Якою рослиною прикрашають дім на Різдво в Англії?", ["Омела", "Кактус", "Тюльпан"], 0],
      ["Що таке «Advent»?", ["Очікування Різдва", "Назва ялинки", "Святковий торт"], 0]
    ],
    en: [
      ["Who brings gifts to children at Christmas in Ukraine?", ["Saint Nicholas", "Santa Claus", "Snow Maiden"], 0],
      ["Which dish starts the Ukrainian Christmas Eve supper?", ["Kutia", "Borscht", "Dumplings"], 0],
      ["How many dishes are traditionally served at Sviata Vecheria?", ["12", "7", "9"], 0],
      ["In which country is the Christmas figure Joulupukki?", ["Finland", "Sweden", "Norway"], 0],
      ["Which plant decorates homes at Christmas in England?", ["Mistletoe", "Cactus", "Tulip"], 0],
      ["What is Advent?", ["The waiting season before Christmas", "A type of tree", "A holiday cake"], 0]
    ],
    tr: [
      ["Ukrayna'da çocuklara Noel hediyelerini kim getirir?", ["Aziz Nikola", "Noel Baba", "Kar Kızı"], 0],
      ["Ukrayna Noel arifesi yemeği hangi yemekle başlar?", ["Kutia", "Borş", "Mantı"], 0],
      ["Noel arifesi sofrasında geleneksel olarak kaç yemek olur?", ["12", "7", "9"], 0],
      ["Joulupukki hangi ülkenin Noel karakteridir?", ["Finlandiya", "İsveç", "Norveç"], 0],
      ["İngiltere'de Noel'de evler hangi bitkiyle süslenir?", ["Ökse otu", "Kaktüs", "Lale"], 0],
      ["Advent nedir?", ["Noel'den önceki bekleme dönemi", "Bir ağaç türü", "Bayram keki"], 0]
    ]
  };

  function mountQuiz(area, score) {
    const L2 = global.I18n && global.I18n.langMap ? global.I18n.langMap(QUIZ) : QUIZ.uk;
    const COUNT = Math.min(L2.length, Math.max(1, Number(opt("xqCount", L2.length)) || L2.length));
    const LIMIT = Math.max(0, Number(opt("xqTime", 0)) || 0);
    const qs = L2.slice().sort(() => Math.random() - 0.5).slice(0, COUNT);
    let qi = 0, pts = 0, lock = false, tick = null, secs = 0;
    const q = mk("div", "xs-quiz-q", area);
    const row = mk("div", "xs-quiz-opts", area);
    const info = mk("div", "xs-status", area);
    setScore(score, t("games.score"), 0);
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
    function head() {
      info.textContent = L().qOf.replace("{a}", qi + 1).replace("{b}", qs.length) + (LIMIT ? " · ⏱ " + secs : "");
    }
    function render() {
      lock = false;
      stopTick();
      const cur = qs[qi];
      q.textContent = cur[0];
      secs = LIMIT;
      head();
      row.innerHTML = "";
      cur[1].forEach((a, i) => {
        const b = mk("button", "btn outlined", row, a);
        b.onclick = () => pick(i, b);
      });
      if (LIMIT) tick = setInterval(() => {
        if (paused()) return;
        secs--;
        head();
        if (secs <= 0) pick(-1, null);
      }, 1000);
    }
    function pick(i, btn) {
      if (lock || paused()) return;
      lock = true;
      stopTick();
      const right = i === qs[qi][2];
      if (btn) btn.classList.add(right ? "xs-right" : "xs-wrong");
      else {
        /* час вийшов — показуємо правильну відповідь */
        const ok = row.children[qs[qi][2]];
        if (ok) ok.classList.add("xs-right");
      }
      if (right) { pts++; setScore(score, t("games.score"), pts); SFX() && SFX().coin(); }
      else SFX() && SFX().lose();
      setTimeout(() => {
        qi++;
        if (qi >= qs.length) return finish();
        render();
      }, 900);
    }
    function finish() {
      stopTick();
      const r = rec("xquiz", pts, "high");
      SFX() && SFX().win();
      q.textContent = `${L().result}: ${pts}/${qs.length} 🎄` + recBadge(r);
      row.innerHTML = ""; info.textContent = "";
      again("xquiz", 2600);
    }
    render();
    return stopTick;
  }

  /* ---------- ⛄ Різдвяне 2048: зливай плитки, збери Діда ---------- */
  function mountX2048(area, score) {
    const SIZE = Math.max(4, Math.min(6, Number(opt("xiSize", 4)) || 4));
    const ICONS = { 2: "⛄", 4: "🎁", 8: "🔔", 16: "⭐", 32: "🦌", 64: "🕯️", 128: "🧤", 256: "🎶", 512: "🍪", 1024: "🎄", 2048: "🎅" };
    const cells = new Array(SIZE * SIZE).fill(0);
    let pts = 0, dead = false, celebr = false;
    const box = mk("div", "xs-box xs-box-soft", area);
    const wrap = mk("div", "xs-2048", box);
    wrap.style.gridTemplateColumns = "repeat(" + SIZE + ", 1fr)";
    const hud = mk("div", "xs-hud", area);
    setScore(score, t("games.score"), 0);
    function render() {
      wrap.innerHTML = "";
      cells.forEach((v) => {
        const lv = v ? Math.min(11, Math.round(Math.log2(v))) : 0;
        const c = mk("div", v ? "xt xt" + lv : "xt xt0", wrap);
        if (v) { mk("span", "xt-ico", c, ICONS[v] || "🎅"); mk("span", "xt-num", c, String(v)); }
      });
      const best = cells.reduce((a, b) => Math.max(a, b), 0);
      hud.textContent = L().goal + ": 🎅 2048 · " + L().result + ": " + pts + (best ? " · " + (ICONS[best] || "🎅") + best : "");
      setScore(score, t("games.score"), pts);
    }
    function addTile() {
      const empty = [];
      cells.forEach((v, i) => { if (!v) empty.push(i); });
      if (!empty.length) return;
      cells[empty[(Math.random() * empty.length) | 0]] = Math.random() < 0.9 ? 2 : 4;
    }
    function canMove() {
      for (let i = 0; i < cells.length; i++) if (!cells[i]) return true;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        const v = cells[r * SIZE + c];
        if (c + 1 < SIZE && cells[r * SIZE + c + 1] === v) return true;
        if (r + 1 < SIZE && cells[(r + 1) * SIZE + c] === v) return true;
      }
      return false;
    }
    function move(d) { /* 0 вліво 1 вгору 2 вправо 3 вниз */
      if (dead || paused()) return;
      const snap = cells.join(",");
      let gained = 0;
      for (let l = 0; l < SIZE; l++) {
        const idxs = [];
        for (let k = 0; k < SIZE; k++) {
          if (d === 0) idxs.push(l * SIZE + k);
          else if (d === 2) idxs.push(l * SIZE + (SIZE - 1 - k));
          else if (d === 1) idxs.push(k * SIZE + l);
          else idxs.push((SIZE - 1 - k) * SIZE + l);
        }
        const vals = idxs.map((i) => cells[i]).filter((v) => v);
        const out = [];
        for (let i = 0; i < vals.length; i++) {
          if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); gained += vals[i] * 2; i++; }
          else out.push(vals[i]);
        }
        while (out.length < SIZE) out.push(0);
        idxs.forEach((ix, k) => { cells[ix] = out[k]; });
      }
      if (cells.join(",") === snap) return;
      addTile();
      pts += gained;
      if (!celebr && cells.indexOf(2048) >= 0) { celebr = true; SFX() && SFX().win(); }
      render();
      if (!canMove()) over();
    }
    function over() {
      dead = true;
      const r = rec("xi2048", pts, "high");
      SFX() && SFX().lose();
      mk("div", "xs-over", box, L().over + ": " + pts + recBadge(r));
      again("xi2048", 2400);
    }
    const DIRK = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3 };
    const onKey = (e) => {
      const d = DIRK[e.key];
      if (d === undefined || paused()) return;
      e.preventDefault();
      move(d);
    };
    window.addEventListener("keydown", onKey);
    let px = 0, py = 0;
    const onDown = (e) => { px = e.clientX; py = e.clientY; };
    const onUp = (e) => {
      const dx = e.clientX - px, dy = e.clientY - py;
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1));
    };
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointerup", onUp);
    addTile(); addTile(); render();
    return () => {
      dead = true;
      window.removeEventListener("keydown", onKey);
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointerup", onUp);
    };
  }

  /* ---------- 🧊 Сніговий сапер: поле з крижаними мінами ---------- */
  function mountSaper(area, score) {
    const N = 8;
    const MINES = Math.max(5, Math.min(20, Number(opt("xaMines", 10)) || 10));
    const cells = [];
    for (let i = 0; i < N * N; i++) cells.push({ mine: false, open: false, flag: false, adj: 0, node: null });
    let planted = false, opened = 0, flagCount = 0, secs = 0, dead = false, flagMode = false, timer = null;
    const box = mk("div", "xs-sapbox", area);
    const grid = mk("div", "xs-sap", box);
    grid.style.gridTemplateColumns = "repeat(" + N + ", 1fr)";
    const hud = mk("div", "xs-hud", area);
    const flagBtn = mk("button", "btn outlined xs-flagbtn", area, "🚩 " + L().flag);
    function hudRender() {
      hud.textContent = "💣 " + Math.max(0, MINES - flagCount) + " · ⏱ " + secs + "s";
      setScore(score, t("games.score"), opened);
      flagBtn.classList.toggle("on", flagMode);
    }
    function neighbors(i) {
      const r = (i / N) | 0, c = i % N, out = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
        out.push(rr * N + cc);
      }
      return out;
    }
    function plant(safe) {
      const banned = new Set([safe]);
      neighbors(safe).forEach((i) => banned.add(i));
      let placed = 0;
      while (placed < MINES) {
        const i = (Math.random() * cells.length) | 0;
        if (banned.has(i) || cells[i].mine) continue;
        cells[i].mine = true; placed++;
      }
      cells.forEach((c, i) => { c.adj = neighbors(i).filter((n) => cells[n].mine).length; });
      planted = true;
      timer = setInterval(() => { if (!paused() && !dead) { secs++; hudRender(); } }, 1000);
    }
    function paint(i) {
      const c = cells[i], n = c.node;
      n.className = "sapc" + (c.open ? " sap-open" : "") + (c.open && c.mine ? " sap-mine" : "") +
        (c.open && !c.mine && c.adj ? " n" + Math.min(4, c.adj) : "") + (!c.open && c.flag ? " sap-flag" : "");
      n.textContent = c.open ? (c.mine ? "💣" : c.adj ? String(c.adj) : "") : (c.flag ? "🚩" : "");
    }
    function boom() {
      dead = true;
      if (timer) { clearInterval(timer); timer = null; }
      cells.forEach((c, i) => { if (c.mine) { c.open = true; paint(i); } });
      SFX() && SFX().lose();
      mk("div", "xs-over", box, L().sapBoom);
      again("xsaper", 2400);
    }
    function win() {
      dead = true;
      if (timer) { clearInterval(timer); timer = null; }
      const r = rec("xsaper", secs, "low");
      SFX() && SFX().win();
      mk("div", "xs-over", box, L().sapWin + " ⏱ " + secs + "s" + recBadge(r));
      again("xsaper", 2600);
    }
    function open(i) {
      const c = cells[i];
      if (c.open || c.flag || dead) return;
      c.open = true; opened++;
      paint(i);
      if (c.mine) return boom();
      SFX() && SFX().pop();
      if (!c.adj) neighbors(i).forEach(open);
      hudRender();
      if (opened === cells.length - MINES) win();
    }
    function toggleFlag(i) {
      const c = cells[i];
      if (c.open || dead || paused()) return;
      c.flag = !c.flag;
      flagCount += c.flag ? 1 : -1;
      paint(i);
      hudRender();
      /* всі міни позначені правильно — поле взятe, відкриваємо решту самі */
      if (flagCount === MINES && cells.every((x) => x.flag === x.mine)) {
        cells.forEach((x, n) => { if (!x.open) { x.open = true; paint(n); } });
        win();
      }
    }
    flagBtn.onclick = () => { flagMode = !flagMode; hudRender(); };
    cells.forEach((c, i) => {
      const n = mk("div", "sapc", grid);
      c.node = n;
      let lpTimer = 0, longFired = false;
      n.addEventListener("click", () => {
        if (longFired) { longFired = false; return; }
        if (dead || paused()) return;
        if (flagMode) return toggleFlag(i);
        if (!planted) plant(i);
        open(i);
      });
      n.addEventListener("contextmenu", (e) => { e.preventDefault(); toggleFlag(i); });
      n.addEventListener("pointerdown", () => {
        longFired = false;
        lpTimer = setTimeout(() => { longFired = true; toggleFlag(i); }, 450);
      });
      const clr = () => clearTimeout(lpTimer);
      n.addEventListener("pointerup", clr);
      n.addEventListener("pointerleave", clr);
    });
    hudRender();
    return () => {
      dead = true;
      if (timer) { clearInterval(timer); timer = null; }
    };
  }

  /* ---------- 🔐 Шифровка Діда: вгадай переставлене слово ---------- */
  const CODE_WORDS = {
    uk: ["ЯЛИНКА", "ПОДАРУНОК", "СНІЖИНКА", "ОЛЕНЬ", "ДЗИВУЛЬКА", "МАНДАРИН", "ВІНОК", "ІГРУШКА"],
    en: ["SNOWMAN", "PRESENT", "REINDEER", "ORNAMENT", "WREATH", "SNOWFLAKE", "TANGERINE", "BELLS"],
    tr: ["YILBASI", "HEDIYE", "KIZAK", "KOMIN", "BACA", "NOELBABA", "YILDIZ", "KARTOPU"]
  };
  function mountCode(area, score) {
    const WL = global.I18n && global.I18n.langMap ? global.I18n.langMap(CODE_WORDS) : CODE_WORDS.uk;
    const ROUNDS = Math.max(1, Math.min(WL.length, Number(opt("xhWords", 5)) || 5));
    const HINTS = opt("xhHints", "on") !== "off";
    const bag = WL.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
    }
    const list = bag.slice(0, ROUNDS);
    let ri = 0, pts = 0, lives = 0, hintCount = 0, closed = false, busy = false;
    let word = "", shown = "", revealed = [];
    const box = mk("div", "xs-code", area);
    const head = mk("div", "xs-status", box);
    const scramble = mk("div", "xs-code-scramble", box);
    const masked = mk("div", "xs-code-masked", box);
    const input = mk("input", "xs-code-input", box);
    input.placeholder = L().typePh;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("autocapitalize", "characters");
    const btnRow = mk("div", "xs-code-btns", box);
    const guessBtn = mk("button", "btn contained", btnRow, "✔");
    const hintBtn = mk("button", "btn outlined", btnRow, "💡 " + L().hint);
    if (!HINTS) hintBtn.style.display = "none";
    const msg = mk("div", "xs-status", box);
    setScore(score, t("games.score"), 0);
    function shuffleWord(w) {
      const arr = w.split("");
      for (let i = arr.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr.join("");
    }
    function render() {
      head.textContent = L().wOf.replace("{a}", ri + 1).replace("{b}", list.length) + " · " + "❤️".repeat(Math.max(0, lives));
      scramble.textContent = shown.split("").join(" ");
      masked.textContent = word.split("").map((ch, i) => (revealed[i] ? ch : "▢")).join(" ");
      setScore(score, t("games.score"), pts);
    }
    function newRound() {
      word = list[ri]; lives = 3; hintCount = 0; busy = false;
      let sc = shuffleWord(word), guard = 0;
      while (sc === word && guard++ < 20) sc = shuffleWord(word);
      shown = sc;
      revealed = word.split("").map(() => false);
      msg.textContent = "";
      input.value = ""; input.disabled = false;
      guessBtn.disabled = false; hintBtn.disabled = false;
      render();
    }
    function advance() {
      if (closed) return;
      ri++;
      if (ri >= list.length) return finish();
      newRound();
    }
    function finish() {
      const r = rec("xcode", pts, "high");
      mk("div", "xs-over", box, L().result + ": " + pts + recBadge(r));
      again("xcode", 2600);
    }
    function hint() {
      if (busy || closed || paused() || !HINTS) return;
      const i = revealed.findIndex((r) => !r);
      if (i < 0) return;
      revealed[i] = true; hintCount++;
      SFX() && SFX().pop();
      render();
    }
    function guess() {
      if (busy || closed || paused()) return;
      const v = (input.value || "").trim().toUpperCase();
      if (!v) return;
      if (v === word) {
        busy = true;
        const gain = Math.max(5, 10 - hintCount * 5);
        pts += gain;
        revealed = word.split("").map(() => true);
        render();
        msg.textContent = L().right + " +" + gain;
        input.disabled = true; guessBtn.disabled = true; hintBtn.disabled = true;
        SFX() && SFX().win();
        setTimeout(advance, 1400);
      } else {
        lives--;
        SFX() && SFX().lose();
        render();
        if (lives <= 0) {
          busy = true;
          revealed = word.split("").map(() => true);
          render();
          msg.textContent = L().wasWord + " " + word;
          input.disabled = true; guessBtn.disabled = true; hintBtn.disabled = true;
          setTimeout(advance, 1800);
        } else {
          /* залишаємо введений текст і виділяємо — хай гравць править, а не друкує заново */
          input.focus();
          input.select();
          msg.textContent = L().wrong;
        }
      }
    }
    guessBtn.onclick = guess;
    hintBtn.onclick = hint;
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") guess(); });
    newRound();
    return () => { closed = true; };
  }

  const MOUNTS = { xsnow: mountSnow, xcatch: mountCatch, xmemory: mountXMemory, xsleigh: mountSleigh, xlights: mountLights, xquiz: mountQuiz, xi2048: mountX2048, xsaper: mountSaper, xcode: mountCode };

  global.Xmas = {
    mount: (id, area, score) => (MOUNTS[id] ? MOUNTS[id](area, score) : null),
    ids: () => Object.keys(MOUNTS)
  };
})(window);
