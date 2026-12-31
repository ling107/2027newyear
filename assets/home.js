/* ==========================================================================
   LAST NIGHT 2027 · home.js
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var LN = window.LN || {};
    var U = LN.utils;
    var $ = U.$, $$ = U.$$;
    var fx = LN.fx;
    var music = LN.music;
    var sfx = LN.sfx;

    /* ---------- 首屏欢迎烟花 ---------- */
    if (fx && !LN.reducedMotion()) {
      setTimeout(function () {
        if (window.innerWidth > 720 && window.pageYOffset < window.innerHeight * 0.6 && !document.body.classList.contains("is-celebrating")) {
          fx.launch({ x: window.innerWidth * 0.72, y: window.innerHeight * 0.3, type: "willow", color: "gold", scale: 1.0, silent: true });
          setTimeout(function () {
            fx.launch({ x: window.innerWidth * 0.33, y: window.innerHeight * 0.24, type: "peony", color: "coral", scale: 0.86, silent: true });
          }, 280);
        }
      }, 950);
    }

    /* ---------- 点击夜空放烟花 ---------- */
    var hero = $("#top");
    if (hero && fx) {
      hero.addEventListener("click", function (e) {
        if (document.body.classList.contains("is-celebrating")) return;
        if (e.target.closest("a, button, input, textarea, label, .count-card, .site-header, .music-dock")) return;
        fx.launchAt(e.clientX, e.clientY, {});
      });
    }

    function partyBursts() {
      if (!fx) return;
      var w = window.innerWidth, h = window.innerHeight;
      fx.launch({ x: w * 0.70, y: h * 0.28, type: "peony", color: "gold", scale: 1.05 });
      setTimeout(function () { fx.launch({ x: w * 0.50, y: h * 0.30, type: "heart", color: "pink", scale: 0.95 }); }, 160);
      setTimeout(function () { fx.launch({ x: w * 0.82, y: h * 0.22, type: "ring", color: "cyan", scale: 0.9 }); }, 330);
    }

    /* ---------- 派对按钮 ---------- */
    var partyBtn = $("#partyBtn");
    var partyLabel = $("#partyBtnLabel");
    function updatePartyBtn() {
      if (!partyBtn || !partyLabel) return;
      var isNew = document.body.classList.contains("is-newyear");
      var st = music.getState();
      partyBtn.classList.toggle("is-playing", st.playing);
      if (isNew) partyLabel.textContent = "2027 已上线 · 看一场烟花";
      else if (st.playing) partyLabel.textContent = "BGM 已开启 · 继续派对";
      else if (st.pending) partyLabel.textContent = "点击继续播放 BGM";
      else partyLabel.textContent = "开始今晚的派对";
    }
    if (partyBtn) {
      partyBtn.addEventListener("click", function () {
        if (document.body.classList.contains("is-newyear")) {
          openMidnight();
          return;
        }
        if (sfx) sfx.click();
        var before = music.getState();
        if (!before.playing) {
          music.play();
          LN.toast("BGM 已开启 · 夜空交给你");
        } else {
          LN.toast("又放了三束烟花 · 今晚不散场");
        }
        partyBursts();
        updatePartyBtn();
      });
    }
    document.addEventListener("ln:music", updatePartyBtn);
    document.addEventListener("ln:newyear", updatePartyBtn);

    /* ---------- 今晚时间表 ---------- */
    var setRows = $$(".set");
    var nowTimeEl = $("#nowTime");
    var nowTextEl = $("#nowText");
    var nowBarEl = $("#nowBar");
    function toMin(str) {
      var p = str.split(":");
      return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    }
    function fmtHM(mins) {
      mins = ((mins % 1440) + 1440) % 1440;
      return U.pad2(Math.floor(mins / 60)) + ":" + U.pad2(mins % 60);
    }
    function updateSchedule() {
      if (!setRows.length) return;
      var now = new Date();
      var cur = now.getHours() * 60 + now.getMinutes();
      var activeIdx = -1, nextIdx = -1;
      var rows = setRows.map(function (row) {
        return {
          el: row,
          start: toMin(row.getAttribute("data-start")),
          end: toMin(row.getAttribute("data-end")),
          title: (row.querySelector("h3") || {}).textContent || ""
        };
      });
      rows.forEach(function (r, i) {
        r.el.classList.remove("is-now", "is-next");
        if (r.start < r.end) {
          if (cur >= r.start && cur < r.end) activeIdx = i;
        } else {
          // 00:00 – 05:00（跨过零点）
          if (cur >= r.start || cur < r.end) activeIdx = i;
        }
      });
      if (activeIdx < 0) {
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (r.start > cur && r.start >= 20 * 60) { nextIdx = i; break; }
        }
      }
      if (activeIdx >= 0) rows[activeIdx].el.classList.add("is-now");
      if (nextIdx >= 0) rows[nextIdx].el.classList.add("is-next");

      if (nowTimeEl) nowTimeEl.textContent = "NOW · " + fmtHM(cur);
      if (nowTextEl) {
        if (activeIdx >= 0) {
          nowTextEl.textContent = "正在发生：「" + rows[activeIdx].title + "」。别想太多，享受当下。";
        } else if (nextIdx >= 0) {
          var diff = rows[nextIdx].start - cur;
          var h = Math.floor(diff / 60), m = diff % 60;
          var left = h > 0 ? h + " 小时 " + (m > 0 ? m + " 分钟" : "") : m + " 分钟";
          nowTextEl.textContent = "距离「" + rows[nextIdx].title + "」还有 " + left + "，先去领张登机牌？";
        } else if (cur >= 5 * 60 && cur < 20 * 60) {
          nowTextEl.textContent = "今晚的派对已存档，2027 继续营业。随时可以再放一场烟花。";
        } else {
          nowTextEl.textContent = "今晚的派对正在进行，2027 继续营业。";
        }
      }
      if (nowBarEl) {
        var pct;
        if (cur >= 20 * 60 && cur <= 24 * 60) pct = U.clamp((cur - 20 * 60) / (4 * 60), 0, 1) * 100;
        else if (cur < 5 * 60) pct = 100;
        else pct = 0;
        nowBarEl.style.width = pct.toFixed(1) + "%";
      }
    }
    updateSchedule();
    setInterval(updateSchedule, 30000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) updateSchedule(); });

    /* ---------- 首页歌单与播放器联动 ---------- */
    var trackEls = $$(".track", $("#homeTracks") || document);
    function updateTracks(state) {
      if (!state) state = music.getState();
      trackEls.forEach(function (el) {
        var idx = Number(el.getAttribute("data-track"));
        var active = idx === state.index && (state.playing || state.pending);
        el.classList.toggle("is-active", active);
        el.classList.toggle("is-playing", active && state.playing);
        el.setAttribute("aria-pressed", String(active && state.playing));
      });
    }
    trackEls.forEach(function (el) {
      el.addEventListener("click", function () {
        var idx = Number(el.getAttribute("data-track"));
        var st = music.getState();
        if (sfx) sfx.click();
        if (idx === st.index && st.playing) {
          music.pause();
        } else {
          music.play(idx);
        }
      });
    });
    document.addEventListener("ln:music", function (e) { updateTracks(e.detail); });
    updateTracks(music.getState());

    /* ---------- 零点终章 ---------- */
    var midnight = $("#midnight");
    var midnightInner = midnight ? midnight.querySelector(".midnight__inner") : null;
    var midnightSub = $("#midnightSub");
    var lastFocus = null;
    var midnightAutoOpened = false;

    function setMidnightSub() {
      if (!midnightSub) return;
      var pass = U.storage.get("ln_pass_v1", null);
      var wishes = U.storage.get("ln_my_wish", null);
      if (pass && pass.name) {
        midnightSub.textContent = pass.name + "，你的 2027 已起飞。愿新一年，比昨晚的烟花更亮。";
      } else if (wishes && typeof wishes === "object" && wishes.wish) {
        midnightSub.textContent = "带着「" + wishes.wish + "」出发吧。愿你的 2027，比昨晚的烟花更亮。";
      } else {
        midnightSub.textContent = "愿你的 2027，比昨晚的烟花更亮。";
      }
    }

    function openMidnight(isAuto) {
      if (!midnight) return;
      if (midnight.classList.contains("is-open")) {
        if (fx) { fx.stopFinale(); fx.finale(); }
        return;
      }
      lastFocus = document.activeElement;
      setMidnightSub();
      midnight.classList.add("is-open");
      midnight.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-celebrating", "no-scroll");
      if (fx) { fx.stopFinale(); fx.finale(); }
      if (music.getState().playing && sfx) sfx.win();
      var closeBtn = $("#midnightClose");
      setTimeout(function () {
        if (midnight.classList.contains("is-open") && closeBtn) {
          try { closeBtn.focus({ preventScroll: true }); } catch (err) { closeBtn.focus(); }
        }
      }, 700);
    }
    function closeMidnight() {
      if (!midnight || !midnight.classList.contains("is-open")) return;
      midnight.classList.remove("is-open");
      midnight.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-celebrating", "no-scroll");
      if (fx) fx.stopFinale();
      if (lastFocus && typeof lastFocus.focus === "function") {
        try { lastFocus.focus({ preventScroll: true }); } catch (err) { lastFocus.focus(); }
      }
    }

    $$("[data-open-finale]").forEach(function (btn) {
      btn.addEventListener("click", function () { openMidnight(false); });
    });
    document.addEventListener("ln:midnight", function () {
      if (!midnightAutoOpened) {
        midnightAutoOpened = true;
        openMidnight(true);
      }
    });

    if (midnight) {
      var again = $("#midnightAgain");
      var closeBtn = $("#midnightClose");
      if (again) {
        again.addEventListener("click", function () {
          if (fx) { fx.stopFinale(); fx.finale(); }
          LN.confetti(window.innerWidth / 2, window.innerHeight * 0.45, { count: 24, spread: 320 });
          if (sfx) sfx.pop();
        });
      }
      if (closeBtn) closeBtn.addEventListener("click", closeMidnight);
      if (midnightInner) {
        midnightInner.addEventListener("click", function (e) {
          if (!e.target.closest(".midnight__content")) closeMidnight();
        });
      }
      midnight.addEventListener("keydown", function (e) {
        if (e.key === "Escape" || e.key === "Esc") { closeMidnight(); return; }
        if (e.key !== "Tab") return;
        var f = [again, closeBtn].filter(Boolean);
        if (!f.length) return;
        var idx = f.indexOf(document.activeElement);
        if (e.shiftKey) {
          if (idx <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        } else if (idx === f.length - 1 || idx === -1) {
          e.preventDefault(); f[0].focus();
        }
      });
    }

    updatePartyBtn();
    if (document.body.classList.contains("is-newyear")) updatePartyBtn();
  });
})();
