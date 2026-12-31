/* ==========================================================================
   LAST NIGHT 2027 · arcade.js
   好运转盘 / 关键词老虎机 / 零点反应挑战
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var LN = window.LN || {};
    var U = LN.utils;
    var $ = U.$, $$ = U.$$;
    var sfx = LN.sfx;
    var TAU = Math.PI * 2;

    /* ==================================================================
       01 · 2027 好运转盘
       ================================================================== */
    var PRIZES = [
      { label: ["给想念的人", "发句新年快乐"], title: "给想念的人发一句新年快乐", note: "别犹豫，现在就去发。TA 会开心的。", bg: "#8b6cff", fg: "#ffffff" },
      { label: ["2027 第一杯", "奶茶免单"], title: "2027 第一杯奶茶免单", note: "自己请自己，双倍快乐。", bg: "#ffd27a", fg: "#0b0c15" },
      { label: ["许一个", "无条件愿望"], title: "获得一次无条件许愿机会", note: "有效期：整个 2027。请认真使用。", bg: "#ff4fa3", fg: "#ffffff" },
      { label: ["零点前", "不许说丧气话"], title: "零点前不许说丧气话", note: "抓到一次，罚讲一个冷笑话。", bg: "#37d7f5", fg: "#0b0c15" },
      { label: ["给今晚的", "自己一个拥抱"], title: "给今晚的自己一个拥抱", note: "辛苦了，真的。", bg: "#ff6b4a", fg: "#ffffff" },
      { label: ["拍一张", "跨年自拍"], title: "立刻拍一张跨年自拍", note: "不许删，2027 年底再翻出来看。", bg: "#d7ff5f", fg: "#0b0c15" },
      { label: ["2027 幸运色", "电光紫"], title: "2027 幸运色：电光紫", note: "今晚看到紫色的东西，会有好事发生。", bg: "#8b6cff", fg: "#ffffff" },
      { label: ["烦恼减半", "快乐翻倍"], title: "烦恼减半，快乐翻倍", note: "已生效，不可撤销。", bg: "#ffd27a", fg: "#0b0c15" },
      { label: ["第一个", "新年拥抱"], title: "把第一个新年拥抱送出去", note: "对象不限，真诚就行。", bg: "#ff4fa3", fg: "#ffffff" },
      { label: ["把遗憾留在", "2026"], title: "把遗憾留在 2026", note: "旧年翻篇，轻装上阵。", bg: "#37d7f5", fg: "#0b0c15" }
    ];
    var wheelCanvas = $("#wheelCanvas");
    var wheelCtx = wheelCanvas ? wheelCanvas.getContext("2d") : null;
    var wheelSpinBtn = $("#wheelSpin");
    var wheelResultLabel = $("#wheelResultLabel");
    var wheelResultTitle = $("#wheelResultTitle");
    var wheelResultNote = $("#wheelResultNote");
    var wheelCountEl = $("#wheelCount");
    var wheelHistoryEl = $("#wheelHistory");
    var WHEEL_KEY = "ln_wheel_v1";
    var wheelState = U.storage.get(WHEEL_KEY, null) || { count: 0, history: [] };
    if (!Array.isArray(wheelState.history)) wheelState.history = [];
    var wheelRotation = 0;
    var wheelSpinning = false;
    var wheelTimer = null;

    function drawWheel() {
      if (!wheelCtx) return;
      var c = wheelCtx;
      var S = 1040, cx = 520, cy = 520, R = 486;
      c.clearRect(0, 0, S, S);
      var n = PRIZES.length;
      var seg = TAU / n;
      // 外圈底
      c.beginPath();
      c.arc(cx, cy, R + 18, 0, TAU);
      c.fillStyle = "#0d0f20";
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = "rgba(255,255,255,.22)";
      c.stroke();
      // 扇形
      for (var i = 0; i < n; i++) {
        var a0 = i * seg, a1 = (i + 1) * seg;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, R, a0, a1);
        c.closePath();
        c.fillStyle = PRIZES[i].bg;
        c.fill();
        c.strokeStyle = "rgba(6,7,13,.28)";
        c.lineWidth = 4;
        c.stroke();
      }
      // 外圈灯珠
      for (var d = 0; d < n * 2; d++) {
        var da = (d / (n * 2)) * TAU;
        c.beginPath();
        c.arc(cx + Math.cos(da) * (R + 2), cy + Math.sin(da) * (R + 2), 6, 0, TAU);
        c.fillStyle = d % 2 === 0 ? "#ffd27a" : "#f7f4ee";
        c.fill();
      }
      // 标签
      for (var j = 0; j < n; j++) {
        var mid = j * seg + seg / 2;
        var lx = cx + Math.cos(mid) * R * 0.65;
        var ly = cy + Math.sin(mid) * R * 0.65;
        c.save();
        c.translate(lx, ly);
        var rot = mid + Math.PI / 2;
        if (rot > Math.PI / 2 && rot < Math.PI * 1.5) rot += Math.PI;
        c.rotate(rot);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = PRIZES[j].fg;
        c.font = '700 31px "Noto Sans SC", "Microsoft YaHei", sans-serif';
        var lines = PRIZES[j].label;
        if (lines.length > 1) {
          c.fillText(lines[0], 0, -21);
          c.fillText(lines[1], 0, 21);
        } else {
          c.fillText(lines[0], 0, 0);
        }
        c.restore();
      }
      // 中心底盘
      c.beginPath();
      c.arc(cx, cy, 118, 0, TAU);
      c.fillStyle = "#0b0c18";
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = "rgba(255,255,255,.25)";
      c.stroke();
    }

    function renderWheelMeta() {
      if (wheelCountEl) wheelCountEl.textContent = "已转 " + wheelState.count + " 次";
      if (wheelHistoryEl) {
        if (!wheelState.history.length) {
          wheelHistoryEl.innerHTML = "";
        } else {
          wheelHistoryEl.innerHTML = '<span class="game-history__label">最近转到</span>' + wheelState.history.slice(-3).reverse().map(function (t) {
            return '<span class="game-history__item">' + t.replace(/</g, "&lt;") + "</span>";
          }).join("");
        }
      }
    }

    function wheelResult(prize) {
      if (wheelResultLabel) wheelResultLabel.textContent = "YOU GOT";
      if (wheelResultTitle) wheelResultTitle.textContent = prize.title;
      if (wheelResultNote) wheelResultNote.textContent = prize.note;
    }

    function spinWheel() {
      if (!wheelCanvas || wheelSpinning) return;
      wheelSpinning = true;
      if (wheelSpinBtn) wheelSpinBtn.disabled = true;
      if (wheelResultLabel) wheelResultLabel.textContent = "SPINNING...";
      if (wheelResultTitle) wheelResultTitle.textContent = "转盘正在转，好运正在赶来…";
      if (wheelResultNote) wheelResultNote.textContent = "屏住呼吸。";
      if (sfx) sfx.click();
      var target = Math.floor(Math.random() * PRIZES.length);
      var seg = TAU / PRIZES.length;
      var mid = target * seg + seg / 2;
      var currentMod = ((wheelRotation % TAU) + TAU) % TAU;
      var desiredMod = ((-Math.PI / 2 - mid) % TAU + TAU) % TAU;
      var delta = (desiredMod - currentMod + TAU) % TAU;
      var jitter = (Math.random() - 0.5) * seg * 0.56;
      delta = (delta + jitter + TAU) % TAU;
      var turns = 6;
      var finalRotation = wheelRotation + TAU * turns + delta;
      var dur = LN.reducedMotion() ? 900 : 4600;
      wheelCanvas.style.transition = "transform " + dur + "ms cubic-bezier(.12,.72,.12,1)";
      // 强制回流，保证后续旋转过渡生效
      void wheelCanvas.offsetWidth;
      wheelCanvas.style.transform = "rotate(" + finalRotation + "rad)";
      wheelRotation = finalRotation;

      // 渐慢的滴答声
      var elapsed = 0, gap = 55;
      var tick = function () {
        if (!wheelSpinning || elapsed > dur - 250) return;
        if (sfx) sfx.tick();
        elapsed += gap;
        gap *= 1.12;
        wheelTimer = setTimeout(tick, gap);
      };
      tick();

      wheelTimer = setTimeout(function () {
        wheelSpinning = false;
        if (wheelSpinBtn) { wheelSpinBtn.disabled = false; wheelSpinBtn.innerHTML = '再转一次 <span aria-hidden="true">↻</span>'; }
        var prize = PRIZES[target];
        wheelResult(prize);
        wheelState.count += 1;
        wheelState.history.push(prize.title);
        if (wheelState.history.length > 8) wheelState.history.shift();
        U.storage.set(WHEEL_KEY, wheelState);
        renderWheelMeta();
        var rect = wheelCanvas.getBoundingClientRect();
        LN.confetti(rect.left + rect.width / 2, rect.top + rect.height * 0.45, { count: LN.reducedMotion() ? 12 : 30, spread: 280 });
        if (sfx) sfx.win();
      }, dur + 120);
    }

    drawWheel();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWheel).catch(function () {});
    renderWheelMeta();
    if (wheelSpinBtn) wheelSpinBtn.addEventListener("click", spinWheel);

    /* ==================================================================
       02 · 2027 关键词老虎机
       ================================================================== */
    var SLOT_POOLS = [
      ["暴富", "自由", "上岸", "松弛", "发光", "顺遂", "勇敢", "自在"],
      ["清醒", "热烈", "被爱", "翻篇", "搞钱", "早睡", "出发", "盛开"],
      ["不内耗", "且自由", "有人爱", "自然醒", "去看海", "万事胜意", "钱包鼓鼓", "心想事成"]
    ];
    var SLOT_KEY = "ln_slot_v1";
    var slotMachine = $("#slotMachine");
    var slotSpinBtn = $("#slotSpin");
    var slotCopyBtn = $("#slotCopy");
    var slotResultLabel = $("#slotResultLabel");
    var slotResultTitle = $("#slotResultTitle");
    var slotResultNote = $("#slotResultNote");
    var reelEls = [$("#reel0"), $("#reel1"), $("#reel2")];
    var reelWraps = reelEls.map(function (el) { return el ? el.parentElement : null; });
    var slotSpinning = false;
    var slotWords = ["暴富", "自由", "不内耗"];
    var slotCommentary = [
      "听起来就很 2027。",
      "玄学已就位，剩下的交给行动。",
      "把这三个词记在备忘录里，年底回来对答案。",
      "不错，这个组合很有画面感。",
      "已截图，坐等显灵。"
    ];
    var savedSlot = U.storage.get(SLOT_KEY, null);

    function renderSlotResult(words, note, label) {
      slotWords = words.slice();
      if (slotResultLabel) slotResultLabel.textContent = label || "YOUR 2027 KEYWORDS";
      if (slotResultTitle) slotResultTitle.textContent = "你的 2027 关键词：" + words.join(" · ");
      if (slotResultNote) slotResultNote.textContent = note;
      if (slotCopyBtn) slotCopyBtn.disabled = false;
      if (slotSpinBtn) slotSpinBtn.innerHTML = '再摇一次 <span aria-hidden="true">↻</span>';
    }

    if (savedSlot && Array.isArray(savedSlot.words) && savedSlot.words.length === 3) {
      for (var si = 0; si < 3; si++) if (reelEls[si]) reelEls[si].textContent = savedSlot.words[si];
      renderSlotResult(savedSlot.words, savedSlot.note || slotCommentary[0]);
    } else {
      for (var sj = 0; sj < 3; sj++) if (reelEls[sj]) reelEls[sj].textContent = SLOT_POOLS[sj][sj === 2 ? 0 : sj === 1 ? 1 : 0];
    }

    function spinSlot() {
      if (slotSpinning) return;
      slotSpinning = true;
      if (slotSpinBtn) slotSpinBtn.disabled = true;
      if (slotCopyBtn) slotCopyBtn.disabled = true;
      if (slotMachine) slotMachine.classList.add("is-spinning");
      if (slotResultLabel) slotResultLabel.textContent = "SPINNING...";
      if (slotResultTitle) slotResultTitle.textContent = "正在向 2027 借一点好运…";
      if (slotResultNote) slotResultNote.textContent = "别眨眼。";
      if (sfx) sfx.click();

      var targets = [0, 0, 0];
      for (var i = 0; i < 3; i++) targets[i] = Math.floor(Math.random() * SLOT_POOLS[i].length);
      var durations = [1150, 1500, 1880];
      var intervals = [];
      var finished = 0;

      reelWraps.forEach(function (wrap, idx) {
        if (wrap) { wrap.classList.remove("is-stopped"); wrap.classList.add("is-rolling"); }
        var counter = 0;
        intervals[idx] = setInterval(function () {
          counter++;
          if (reelEls[idx]) {
            var pool = SLOT_POOLS[idx];
            var w = pool[(counter * 3 + idx * 2) % pool.length];
            if (w === reelEls[idx].textContent) w = pool[(counter + 1) % pool.length];
            reelEls[idx].textContent = w;
          }
        }, 62);
        setTimeout(function () {
          clearInterval(intervals[idx]);
          if (reelEls[idx]) reelEls[idx].textContent = SLOT_POOLS[idx][targets[idx]];
          if (wrap) {
            wrap.classList.remove("is-rolling");
            wrap.classList.add("is-stopped");
            setTimeout(function () { wrap.classList.remove("is-stopped"); }, 520);
          }
          if (sfx) sfx.tick();
          finished++;
          if (finished === 3) {
            slotSpinning = false;
            if (slotMachine) slotMachine.classList.remove("is-spinning");
            if (slotSpinBtn) slotSpinBtn.disabled = false;
            var words = targets.map(function (t, idx) { return SLOT_POOLS[idx][t]; });
            var allSame = targets[0] === targets[1] && targets[1] === targets[2];
            var note = allSame ? "隐藏彩蛋：三连同频！2027 会对你偏心。" : slotCommentary[Math.floor(Math.random() * slotCommentary.length)];
            renderSlotResult(words, note);
            U.storage.set(SLOT_KEY, { words: words, note: note });
            var rect = slotMachine ? slotMachine.getBoundingClientRect() : null;
            if (rect) LN.confetti(rect.left + rect.width / 2, rect.top + rect.height * 0.45, { count: LN.reducedMotion() ? 12 : (allSame ? 40 : 26), spread: 280 });
            if (sfx) { sfx.pop(); sfx.win(); }
          }
        }, durations[idx] + Math.floor(Math.random() * 140));
      });
    }

    if (slotSpinBtn) slotSpinBtn.addEventListener("click", spinSlot);
    if (slotCopyBtn) {
      slotCopyBtn.addEventListener("click", function () {
        if (slotCopyBtn.disabled) return;
        var text = "我的 2027 关键词是：" + slotWords.join(" · ") + "，你呢？";
        LN.copyText(text).then(function (ok) {
          if (ok) {
            LN.toast("已复制，去发给今晚一起跨年的人", 2400);
            var old = slotCopyBtn.textContent;
            slotCopyBtn.textContent = "已复制 ✓";
            setTimeout(function () { slotCopyBtn.textContent = old.indexOf("已复制") >= 0 ? "复制关键词" : old; }, 1800);
            if (sfx) sfx.pop();
          } else {
            LN.toast("复制失败，请手动选择文字复制", 2400);
          }
        });
      });
    }

    /* ==================================================================
       03 · 零点反应挑战
       ================================================================== */
    var REFLEX_KEY = "ln_reflex_v1";
    var pad = $("#reflexPad");
    var padKicker = $("#reflexKicker");
    var padMain = $("#reflexMain");
    var padSub = $("#reflexSub");
    var bestEl = $("#reflexBest");
    var rankEl = $("#reflexRank");
    var reflexState = "idle";
    var reflexTimer = null;
    var reflexStart = 0;
    var reflexSaved = U.storage.get(REFLEX_KEY, null) || {};
    var reflexBest = Number(reflexSaved.best) > 0 ? Number(reflexSaved.best) : 0;
    if (bestEl) bestEl.textContent = reflexBest ? String(reflexBest) : "--";
    if (rankEl && reflexSaved.lastRank) rankEl.textContent = reflexSaved.lastRank;

    function reflexRank(ms) {
      if (ms < 180) return "预判了零点的人";
      if (ms < 240) return "跨年特种兵";
      if (ms < 330) return "手速在线";
      return "气氛组选手（快乐就完事）";
    }
    function setPad(state, kicker, main, sub, aria) {
      reflexState = state;
      if (pad) {
        pad.dataset.state = state;
        if (aria) pad.setAttribute("aria-label", aria);
      }
      if (padKicker) padKicker.textContent = kicker;
      if (padMain) padMain.textContent = main;
      if (padSub) padSub.textContent = sub;
    }

    function startReflex() {
      clearTimeout(reflexTimer);
      setPad("waiting", "GET READY", "屏住呼吸…", "等它变绿再点", "等待信号变绿，然后立刻点击");
      if (sfx) sfx.click();
      var delay = U.rand(1500, 3800);
      reflexTimer = setTimeout(function () {
        if (reflexState !== "waiting") return;
        reflexStart = performance.now();
        setPad("ready", "NOW!", "就是现在！", "快点！", "就是现在，立刻点击");
        if (sfx) sfx.tick();
      }, delay);
    }

    if (pad) {
      pad.addEventListener("click", function () {
        if (reflexState === "waiting") {
          clearTimeout(reflexTimer);
          setPad("early", "TOO EARLY", "抢跑了！", "等变绿再点 · 点击重新开始", "抢跑了，点击重新开始挑战");
          if (sfx) sfx.pop();
          return;
        }
        if (reflexState === "ready") {
          var ms = Math.max(1, Math.round(performance.now() - reflexStart));
          var rank = reflexRank(ms);
          setPad("result", "YOUR REACTION", ms + " ms", "点击再来一次", "你的反应时间 " + ms + " 毫秒，点击再来一次");
          if (rankEl) rankEl.textContent = rank;
          var isBest = !reflexBest || ms < reflexBest;
          if (isBest) {
            reflexBest = ms;
            if (bestEl) bestEl.textContent = String(reflexBest);
          }
          U.storage.set(REFLEX_KEY, { best: reflexBest, lastRank: rank });
          var rect = pad.getBoundingClientRect();
          if (ms < 240) {
            LN.confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: LN.reducedMotion() ? 12 : 30, spread: 260 });
            if (sfx) sfx.win();
          } else if (sfx) {
            sfx.pop();
          }
          return;
        }
        startReflex();
      });
    }
  });
})();
