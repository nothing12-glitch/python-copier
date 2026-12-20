/* xmas.js — різдвяний набір лімітованих ігор (26.12.34).
   6 міні-ігор, усі DOM/emoji-легкі, з паузою через Games.isPaused():
   ❄️ Сніжкобій, 🎁 Піймай подарунок, 🎅 Різдвяне мемо,
   🛷 Сани Санти, 💡 Вогники, ❓ Новорічний квіз.
   Показуються в хабі лише в сезон (NewYear.inSeason). */
(function (global) {
  const t = (k, v) => (global.I18n ? global.I18n.t(k, v) : k);
  const SFX = () => global.Audio2 && global.Audio2.SFX;
  const paused = () => !!(global.Games && global.Games.isPaused());

  function rec(id, val, better) {
    try { global.Profile && global.Profile.setRecord(id, val, better); } catch (e) { /* без профілю */ }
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
    uk: { over: "Гра завершена", result: "Результат", again: "Ще раз", time: "Час", misses: "Промахи", bomb: "Бомба!", right: "Правильно!", wrong: "Неправильно!", watch: "Дивись...", your: "Твоя черга", qOf: "Питання {a} з {b}" },
    en: { over: "Game over", result: "Result", again: "Play again", time: "Time", misses: "Misses", bomb: "Bomb!", right: "Correct!", wrong: "Wrong!", watch: "Watch...", your: "Your turn", qOf: "Question {a} of {b}" },
    tr: { over: "Oyun bitti", result: "Sonuç", again: "Tekrar oyna", time: "Süre", misses: "Iska", bomb: "Bomba!", right: "Doğru!", wrong: "Yanlış!", watch: "İzle...", your: "Sıra sende", qOf: "Soru {a}/{b}" }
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
  function again(id, ms) { setTimeout(() => { if (global.Games) global.Games.open(id); }, ms || 1800); }

  /* ---------- ❄️ Сніжкобій: торкайся сніжок, поки не впали ---------- */
  function mountSnow(area, score) {
    const box = mk("div", "xs-box", area);
    const hud = mk("div", "xs-hud", area);
    let hits = 0, miss = 0, left = 40, spawnAcc = 0;
    const items = [];
    setScore(score, t("games.score"), 0);
    function renderHud() { hud.textContent = `${L().time}: ${Math.ceil(left)}s · ${L().misses}: ${miss}/5`; }
    renderHud();
    function spawn() {
      const s = mk("div", "xs-snow", box, "❄️");
      s.style.left = (4 + Math.random() * 90) + "%";
      const it = { node: s, x: s.offsetLeft, y: -36, v: 130 + Math.random() * 160, dead: false };
      s.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (it.dead || paused()) return;
        it.dead = true; hits++;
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
          if (miss >= 5) return over();
        }
      }
      renderHud();
      if (left <= 0) over();
    });
    function over() {
      stop();
      rec("xsnow", hits, "high");
      SFX() && SFX().lose();
      box.innerHTML = "";
      mk("div", "xs-over", box, `${L().over}: ${hits} ❄️`);
      again("xsnow", 2200);
    }
    return stop;
  }

  /* ---------- 🎁 Піймай подарунок: рухай кошик ---------- */
  function mountCatch(area, score) {
    const box = mk("div", "xs-box", area);
    const basket = mk("div", "xs-basket", box, "🧺");
    const hud = mk("div", "xs-hud", area);
    let bx = 0.5, pts = 0, left = 45, spawnAcc = 0;
    const items = [];
    setScore(score, t("games.score"), 0);
    basket.style.left = "50%";
    function renderHud() { hud.textContent = `${L().time}: ${Math.ceil(left)}s`; }
    renderHud();
    function move(nx) {
      bx = Math.min(1, Math.max(0, nx));
      basket.style.left = (bx * 100) + "%";
    }
    const onPtr = (e) => {
      const r = box.getBoundingClientRect();
      if (!r.width) return;
      move((e.clientX - r.left) / r.width);
    };
    box.addEventListener("pointermove", onPtr);
    box.addEventListener("pointerdown", onPtr);
    const onKey = (e) => {
      if (e.key === "ArrowLeft") { move(bx - 0.07); e.preventDefault(); }
      if (e.key === "ArrowRight") { move(bx + 0.07); e.preventDefault(); }
    };
    window.addEventListener("keydown", onKey);
    function spawn() {
      const r = Math.random();
      const kind = r < 0.12 ? "bomb" : r < 0.3 ? "star" : "gift";
      const s = mk("div", "xs-drop", box, kind === "bomb" ? "💣" : kind === "star" ? "⭐" : "🎁");
      s.style.left = (3 + Math.random() * 94) + "%";
      items.push({ node: s, x: parseFloat(s.style.left), y: -34, v: 150 + Math.random() * 110 + (45 - left) * 2.4, kind });
    }
    const stop = loop((dt) => {
      left -= dt;
      spawnAcc += dt;
      if (spawnAcc > 0.72) { spawnAcc = 0; spawn(); }
      const H = box.clientHeight || 300, W = box.clientWidth || 300;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.v * dt;
        it.node.style.top = it.y + "px";
        const cx = (it.x / 100) * W, bpx = bx * W;
        if (it.y > H - 52 && it.y < H - 8 && Math.abs(cx - bpx) < 40) {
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
      rec("xcatch", pts, "high");
      SFX() && SFX().lose();
      box.innerHTML = "";
      mk("div", "xs-over", box, bomb ? `💥 ${L().bomb} ${pts} 🎁` : `${L().over}: ${pts} 🎁`);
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
    const EMO = ["🎄", "🎅", "⛄", "🎁", "🔔", "⭐", "🦌", "🍪"];
    const deck = [...EMO, ...EMO].sort(() => Math.random() - 0.5);
    const grid = mk("div", "xmem", area);
    let first = null, lock = false, moves = 0, done = 0;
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
          if (done === EMO.length) {
            SFX() && SFX().win();
            rec("xmemory", moves, "low");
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
    return null;
  }

  /* ---------- 🛷 Сани Санти: перестрибуй ялинки ---------- */
  function mountSleigh(area, score) {
    const box = mk("div", "xs-box xs-run", area);
    const sleigh = mk("div", "xs-sleigh", box, "🛷");
    let y = 0, vy = 0, dist = 0, spawnAcc = 1.2, running = true;
    const trees = [];
    setScore(score, t("games.score"), 0);
    function jump() {
      if (!running || paused()) return;
      if (y <= 0.5) { vy = 560; SFX() && SFX().pop(); }
    }
    const onKey = (e) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") { jump(); e.preventDefault(); }
    };
    box.addEventListener("pointerdown", jump);
    window.addEventListener("keydown", onKey);
    const stop = loop((dt) => {
      const H = box.clientHeight || 300, W = box.clientWidth || 300;
      const spd = 250 + dist / 90;
      dist += spd * dt;
      vy -= 1500 * dt;
      y = Math.max(0, y + vy * dt);
      sleigh.style.bottom = (10 + y * 0.09) + "px";
      spawnAcc -= dt;
      if (spawnAcc <= 0) {
        spawnAcc = Math.max(0.75, 1.7 - dist / 9000) * (0.7 + Math.random() * 0.6);
        const tr = mk("div", "xs-tree", box, "🌲");
        trees.push({ node: tr, x: W + 30 });
      }
      for (let i = trees.length - 1; i >= 0; i--) {
        const it = trees[i];
        it.x -= spd * dt;
        it.node.style.left = it.x + "px";
        if (it.x < -40) { it.node.remove(); trees.splice(i, 1); continue; }
        /* зона саней: 8%..20% ширини, низ — якщо стрибнув невисоко */
        if (it.x < W * 0.2 && it.x > W * 0.08 && y < 52) return over();
      }
      setScore(score, t("games.score"), Math.floor(dist / 40));
    });
    function over() {
      running = false;
      stop();
      box.removeEventListener("pointerdown", jump);
      window.removeEventListener("keydown", onKey);
      const pts = Math.floor(dist / 40);
      rec("xsleigh", pts, "high");
      SFX() && SFX().lose();
      mk("div", "xs-over", box, `${L().over}: ${pts} м`);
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
    const COLORS = ["#ff5d5d", "#ffd166", "#6ee76e", "#5db8ff", "#d0a3ff", "#ff9de2"];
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
      setTimeout(() => { if (!closed) bulbs[i].classList.remove("lit"); }, 320);
    }
    function play() {
      accepting = false;
      status.textContent = L().watch;
      seq.forEach((v, n) => setTimeout(() => { if (!closed && !paused()) flash(v); }, 600 + n * 520));
      setTimeout(() => {
        if (closed) return;
        accepting = true; idx = 0;
        status.textContent = L().your;
      }, 600 + seq.length * 520);
    }
    function next() {
      level++;
      setScore(score, t("games.score"), level);
      seq.push((Math.random() * COLORS.length) | 0);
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
    const qs = L2.slice().sort(() => Math.random() - 0.5);
    let qi = 0, pts = 0, lock = false;
    const q = mk("div", "xs-quiz-q", area);
    const row = mk("div", "xs-quiz-opts", area);
    const info = mk("div", "xs-status", area);
    setScore(score, t("games.score"), 0);
    function render() {
      lock = false;
      const cur = qs[qi];
      q.textContent = cur[0];
      info.textContent = L().qOf.replace("{a}", qi + 1).replace("{b}", qs.length);
      row.innerHTML = "";
      cur[1].forEach((a, i) => {
        const b = mk("button", "btn outlined", row, a);
        b.onclick = () => pick(i, b);
      });
    }
    function pick(i, btn) {
      if (lock || paused()) return;
      lock = true;
      const right = i === qs[qi][2];
      btn.classList.add(right ? "xs-right" : "xs-wrong");
      if (right) { pts++; setScore(score, t("games.score"), pts); SFX() && SFX().coin(); }
      else SFX() && SFX().lose();
      setTimeout(() => {
        qi++;
        if (qi >= qs.length) return finish();
        render();
      }, 900);
    }
    function finish() {
      rec("xquiz", pts, "high");
      SFX() && SFX().win();
      q.textContent = `${L().result}: ${pts}/${qs.length} 🎄`;
      row.innerHTML = ""; info.textContent = "";
      again("xquiz", 2600);
    }
    render();
    return null;
  }

  const MOUNTS = { xsnow: mountSnow, xcatch: mountCatch, xmemory: mountXMemory, xsleigh: mountSleigh, xlights: mountLights, xquiz: mountQuiz };

  global.Xmas = {
    mount: (id, area, score) => (MOUNTS[id] ? MOUNTS[id](area, score) : null),
    ids: () => Object.keys(MOUNTS)
  };
})(window);
