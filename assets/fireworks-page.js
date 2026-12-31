/* ==========================================================================
   LAST NIGHT 2027 · fireworks-page.js
   烟花实验室：花型 / 颜色 / 规模 / 自动秀 / 终章 / 成就徽章
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var LN = window.LN || {};
    if (!LN.fx) return;
    var U = LN.utils;
    var $ = U.$, $$ = U.$$;
    var fx = LN.fx;
    var sfx = LN.sfx;
    var CFG_KEY = "ln_fw_cfg_v1";
    var COUNT_KEY = "ln_fw_count_v1";
    var LEVELS = [
      { at: 0, name: "点火新人" },
      { at: 10, name: "夜空气氛组" },
      { at: 30, name: "烟花导演" },
      { at: 77, name: "跨年烟花大师" }
    ];

    var savedCfg = U.storage.get(CFG_KEY, null) || {};
    var selectedShell = ["peony", "ring", "willow", "double", "heart"].indexOf(savedCfg.shell) >= 0 ? savedCfg.shell : "peony";
    var selectedColor = LN.fx.palette.indexOf(savedCfg.color) >= 0 ? savedCfg.color : "gold";
    var selectedScale = U.clamp(Number(savedCfg.scale) || 1, 0.7, 1.5);
    var total = Math.max(0, Number(U.storage.get(COUNT_KEY, 0)) || 0);
    var level = 0;

    var countEl = $("#fwCount");
    var badgeEl = $("#fwBadge");
    var noteEl = $("#fwNote");
    var autoBtn = $("#fwAuto");
    var scaleInput = $("#fwScale");
    var scaleOut = $("#fwScaleOut");
    var shellBtns = $$("#shellOptions .opt");
    var swatches = $$("#colorOptions .swatch");
    var skyStage = $("#skyStage");
    var labCanvas = $("#labCanvas");
    var skyEmpty = $("#skyEmpty");
    var emptyHidden = false;

    function hideEmpty() {
      if (emptyHidden || !skyEmpty) return;
      emptyHidden = true;
      skyEmpty.classList.add("is-hidden");
      setTimeout(function () { if (skyEmpty) skyEmpty.style.display = "none"; }, 700);
    }

    function saveCfg() {
      U.storage.set(CFG_KEY, { shell: selectedShell, color: selectedColor, scale: selectedScale });
    }

    function computeLevel() {
      var lv = 0;
      for (var i = 0; i < LEVELS.length; i++) if (total >= LEVELS[i].at) lv = i;
      return lv;
    }

    function renderStats(justUnlocked) {
      var lv = computeLevel();
      level = lv;
      if (countEl) countEl.textContent = String(total);
      if (badgeEl) badgeEl.textContent = LEVELS[lv].name;
      if (noteEl) {
        if (lv >= LEVELS.length - 1) {
          noteEl.textContent = "成就已满级：今晚的夜空归你管。换换花型和颜色，继续玩。";
        } else {
          var next = LEVELS[lv + 1];
          noteEl.textContent = "距离下一枚徽章「" + next.name + "」还差 " + (next.at - total) + " 束烟花。连续放，别停。";
        }
      }
      if (justUnlocked) {
        LN.toast("徽章解锁：" + LEVELS[lv].name, 3000);
        LN.confetti(window.innerWidth / 2, window.innerHeight * 0.42, { count: LN.reducedMotion() ? 14 : 38, spread: 340 });
        if (sfx) sfx.win();
      }
    }

    function syncUI() {
      shellBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-shell") === selectedShell); });
      swatches.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-color") === selectedColor); });
      if (scaleInput) scaleInput.value = String(Math.round(selectedScale * 100));
      if (scaleOut) scaleOut.textContent = Math.round(selectedScale * 100) + "%";
      if (autoBtn) {
        var on = fx.isAuto();
        autoBtn.classList.toggle("is-on", on);
        autoBtn.setAttribute("aria-pressed", String(on));
        autoBtn.textContent = on ? "自动烟花秀 · ON" : "自动烟花秀";
      }
    }

    function setAuto(on) {
      if (on) fx.startAuto(950); else fx.stopAuto();
      syncUI();
    }

    shellBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedShell = btn.getAttribute("data-shell") || "peony";
        saveCfg();
        syncUI();
        if (sfx) sfx.click();
      });
    });
    swatches.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedColor = btn.getAttribute("data-color") || "gold";
        saveCfg();
        syncUI();
        if (sfx) sfx.click();
      });
    });
    if (scaleInput) {
      scaleInput.addEventListener("input", function () {
        selectedScale = U.clamp(Number(scaleInput.value) / 100, 0.7, 1.5);
        if (scaleOut) scaleOut.textContent = Math.round(selectedScale * 100) + "%";
        saveCfg();
      });
    }

    function launchSelected() {
      var narrow = fx.w < 640;
      var targetX = fx.w * (narrow ? U.rand(0.4, 0.6) : U.rand(0.36, 0.74));
      var targetY = fx.h * (narrow ? U.rand(0.4, 0.52) : U.rand(0.32, 0.48));
      hideEmpty();
      fx.launch({ x: targetX, y: targetY, type: selectedShell, color: selectedColor, scale: selectedScale });
      if (sfx) sfx.click();
    }

    var launchBtn = $("#fwLaunch");
    if (launchBtn) launchBtn.addEventListener("click", launchSelected);

    if (autoBtn) {
      autoBtn.addEventListener("click", function () {
        if (sfx) sfx.click();
        var turningOn = !fx.isAuto();
        if (turningOn) hideEmpty();
        setAuto(turningOn);
      });
    }

    var finaleBtn = $("#fwFinale");
    if (finaleBtn) {
      finaleBtn.addEventListener("click", function () {
        if (fx.isAuto()) setAuto(false);
        hideEmpty();
        fx.finale();
        LN.toast("终章连发已开始 · 坐稳", 2400);
        if (sfx) sfx.click();
      });
    }

    var clearBtn = $("#fwClear");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (fx.isAuto()) setAuto(false);
        fx.clear();
        LN.toast("夜空已清空", 1800);
        if (sfx) sfx.click();
      });
    }

    // 点击专属夜空窗口内任意位置放烟花
    if (skyStage && labCanvas) {
      skyStage.addEventListener("click", function (e) {
        if (document.body.classList.contains("menu-open")) return;
        if (document.body.classList.contains("is-celebrating")) return;
        if (e.target.closest("a, button, input, select, textarea, label")) return;
        var rect = labCanvas.getBoundingClientRect();
        var x = U.clamp(e.clientX - rect.left, 24, rect.width - 24);
        var y = U.clamp(e.clientY - rect.top, 48, rect.height - 48);
        hideEmpty();
        fx.launchAt(x, y, { type: selectedShell, color: selectedColor, scale: selectedScale });
      });
    }

    // 统计爆炸次数与成就
    document.addEventListener("ln:firework", function () {
      hideEmpty();
      total += 1;
      U.storage.set(COUNT_KEY, total);
      var before = level;
      var after = computeLevel();
      renderStats(after > before);
    });

    // 首次欢迎
    if (!LN.reducedMotion()) {
      setTimeout(function () {
        if (!fx.ready) return;
        hideEmpty();
        fx.launch({ x: fx.w * 0.62, y: fx.h * 0.42, type: "heart", color: "pink", scale: 1.0, silent: true });
        setTimeout(function () {
          fx.launch({ x: fx.w * 0.34, y: fx.h * 0.4, type: "willow", color: "gold", scale: 0.95, silent: true });
        }, 420);
      }, 700);
    }

    syncUI();
    renderStats(false);
  });
})();
