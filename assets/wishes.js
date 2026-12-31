/* ==========================================================================
   LAST NIGHT 2027 · wishes.js
   2027 登机牌生成器 + PNG 下载 + 愿望墙
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var LN = window.LN || {};
    var U = LN.utils;
    var $ = U.$, $$ = U.$$;
    var storage = U.storage;
    var esc = function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var TAU = Math.PI * 2;

    /* ==================================================================
       登机牌
       ================================================================== */
    var PASS_KEY = "ln_pass_v1";
    var DEFAULT_WISH = "把 2026 漂亮翻篇，把 2027 过得尽兴。";
    var nameInput = $("#pName");
    var wishInput = $("#pWish");
    var wishLen = $("#wishLen");
    var destChips = $$("#destChips .chip");
    var seatChips = $$("#seatChips .chip[data-seat]");
    var quickWishes = $$("#quickWishes button");
    var ticketWrap = $("#ticketWrap");
    var passFileNameEl = $("#passFileName");
    var ticket = $("#ticket");
    var tkName = $("#tkName"), tkSeat = $("#tkSeat"), tkSeat2 = $("#tkSeat2"),
        tkWish = $("#tkWish"), tkDest = $("#tkDest"), tkBarcode = $("#tkBarcode");

    var pass = {
      name: "",
      dest: "更好的自己",
      tag: "自己",
      seat: "7A",
      wish: ""
    };
    var savedPass = storage.get(PASS_KEY, null);
    if (savedPass && typeof savedPass === "object") {
      if (typeof savedPass.name === "string") pass.name = savedPass.name.slice(0, 12);
      if (typeof savedPass.dest === "string") pass.dest = savedPass.dest;
      if (typeof savedPass.tag === "string") pass.tag = savedPass.tag;
      if (typeof savedPass.seat === "string") pass.seat = savedPass.seat;
      if (typeof savedPass.wish === "string") pass.wish = savedPass.wish.slice(0, 24);
      var chipMatch = destChips.filter(function (c) { return c.getAttribute("data-dest") === pass.dest; })[0];
      if (!chipMatch) { pass.dest = "更好的自己"; pass.tag = "自己"; }
    }
    if (nameInput) nameInput.value = pass.name;
    if (wishInput) wishInput.value = pass.wish;

    function currentData() {
      var name = (nameInput ? nameInput.value : pass.name).replace(/\s+/g, " ").trim().slice(0, 12);
      var wish = (wishInput ? wishInput.value : pass.wish).replace(/\s+/g, " ").trim().slice(0, 24);
      return {
        name: name || "匿名跨年选手",
        nameRaw: name,
        dest: pass.dest,
        tag: pass.tag,
        seat: pass.seat,
        wish: wish || DEFAULT_WISH,
        wishRaw: wish
      };
    }

    function hashStr(str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }

    function renderBarcode(text) {
      if (!tkBarcode) return;
      var h = hashStr(text || "last-night-2027");
      tkBarcode.innerHTML = "";
      for (var i = 0; i < 36; i++) {
        h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
        var bar = document.createElement("i");
        bar.style.width = (1 + (h % 3)) + "px";
        bar.style.marginRight = (1 + ((h >>> 3) % 2)) + "px";
        if ((h >>> 5) % 5 === 0) bar.style.opacity = "0.55";
        tkBarcode.appendChild(bar);
      }
    }

    function fitTicket() {
      if (!ticketWrap || !ticket) return;
      var w = ticketWrap.clientWidth;
      if (!w) return;
      var scale = w / 760;
      ticket.style.transform = "scale(" + scale.toFixed(4) + ")";
    }

    /* 文件名清洗：去掉系统不允许的字符，空白换成连字符，避免末尾的点或空格 */
    function sanitizeFilePart(str, fallback) {
      var s = String(str == null ? "" : str)
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "")
        .replace(/\s+/g, "-")
        .replace(/\.+/g, ".")
        .replace(/-+/g, "-")
        .replace(/^[-.]+|[-.]+$/g, "");
      s = Array.from(s).slice(0, 16).join("");
      return s || fallback;
    }

    /* 按乘客 / 目的地 / 座位自动生成文件名，例如：2027登机牌_Ling_更好的自己_7A.png */
    function buildPassFileName(d) {
      var name = sanitizeFilePart(d.nameRaw || d.name, "匿名跨年选手");
      var dest = sanitizeFilePart(d.dest, "2027");
      var seat = sanitizeFilePart(d.seat, "7A");
      return "2027登机牌_" + name + "_" + dest + "_" + seat + ".png";
    }

    function updatePreview() {
      var d = currentData();
      if (tkName) tkName.textContent = d.nameRaw || "YOUR NAME";
      if (tkSeat) tkSeat.textContent = d.seat;
      if (tkSeat2) tkSeat2.textContent = d.seat;
      if (tkWish) tkWish.textContent = d.wishRaw || "写一句想带去 2027 的话…";
      if (tkDest) tkDest.textContent = d.dest;
      if (passFileNameEl) passFileNameEl.textContent = buildPassFileName(d);
      if (wishLen && wishInput) wishLen.textContent = String(Array.from(wishInput.value).length);
      renderBarcode(d.name + "|" + d.seat + "|" + d.wish);
      destChips.forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-dest") === d.dest); });
      seatChips.forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-seat") === d.seat); });
      pass.name = d.nameRaw;
      pass.wish = d.wishRaw;
      storage.set(PASS_KEY, pass);
    }

    if (nameInput) {
      nameInput.addEventListener("input", function () {
        if (Array.from(nameInput.value).length > 12) nameInput.value = Array.from(nameInput.value).slice(0, 12).join("");
        updatePreview();
      });
    }
    if (wishInput) {
      wishInput.addEventListener("input", function () {
        if (Array.from(wishInput.value).length > 24) wishInput.value = Array.from(wishInput.value).slice(0, 24).join("");
        updatePreview();
      });
    }
    destChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        pass.dest = chip.getAttribute("data-dest");
        pass.tag = chip.getAttribute("data-tag") || "自己";
        if (LN.sfx) LN.sfx.click();
        updatePreview();
      });
    });
    seatChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        pass.seat = chip.getAttribute("data-seat");
        if (LN.sfx) LN.sfx.click();
        updatePreview();
      });
    });
    var seatRandom = $("#seatRandom");
    if (seatRandom) {
      seatRandom.addEventListener("click", function () {
        var seats = ["7A", "7C", "00F"];
        var next = seats[Math.floor(Math.random() * seats.length)];
        if (next === pass.seat) next = seats[(seats.indexOf(next) + 1) % seats.length];
        pass.seat = next;
        if (LN.sfx) LN.sfx.click();
        updatePreview();
      });
    }
    quickWishes.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!wishInput) return;
        wishInput.value = Array.from(btn.getAttribute("data-wish") || "").slice(0, 24).join("");
        updatePreview();
        if (LN.sfx) LN.sfx.click();
      });
    });

    var passForm = $("#passForm");
    if (passForm) passForm.addEventListener("submit", function (e) { e.preventDefault(); });

    updatePreview();
    fitTicket();
    window.addEventListener("load", function () { fitTicket(); updatePreview(); });
    window.addEventListener("resize", fitTicket);
    if ("ResizeObserver" in window && ticketWrap) {
      new ResizeObserver(fitTicket).observe(ticketWrap);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { fitTicket(); }).catch(function () {});
    }

    /* ---------- Canvas 绘制登机牌 ---------- */
    function roundRectPath(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    function drawStar(c, cx, cy, r) {
      c.beginPath();
      c.moveTo(cx, cy - r);
      c.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
      c.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
      c.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
      c.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
      c.closePath();
    }
    function fitCanvasText(c, text, maxWidth) {
      var t = String(text);
      if (c.measureText(t).width <= maxWidth) return t;
      while (t.length > 1 && c.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
      return t + "…";
    }
    function drawPassCanvas(d) {
      var W = 1520, H = 860;
      var c = document.createElement("canvas");
      c.width = W; c.height = H;
      var x = c.getContext("2d");
      var SANS = '"Noto Sans SC", "Microsoft YaHei", sans-serif';
      var GROT = '"Space Grotesk", "Arial", sans-serif';
      var ANTON = '"Anton", "Arial Black", sans-serif';
      var MONO = '"DM Mono", "Consolas", monospace';
      var INK = "#0c0d15";

      x.save();
      roundRectPath(x, 0, 0, W, H, 44);
      x.clip();

      // 主券底色
      var bg = x.createLinearGradient(0, 0, 1120, 860);
      bg.addColorStop(0, "#fcfaf5");
      bg.addColorStop(1, "#efebe1");
      x.fillStyle = bg;
      x.fillRect(0, 0, 1120, H);
      // 装饰圆环
      x.strokeStyle = "rgba(12,13,21,.055)";
      x.lineWidth = 2;
      [180, 290, 400].forEach(function (r) {
        x.beginPath();
        x.arc(1080, 20, r, 0, TAU);
        x.stroke();
      });

      // 副券底色
      var sg = x.createLinearGradient(1120, 0, 1520, 860);
      sg.addColorStop(0, "#1a1d3c");
      sg.addColorStop(1, "#090a14");
      x.fillStyle = sg;
      x.fillRect(1120, 0, 400, H);
      var ag = x.createLinearGradient(1120, 0, 1520, 0);
      ag.addColorStop(0, "#ffd27a");
      ag.addColorStop(0.48, "#ff4fa3");
      ag.addColorStop(1, "#8b6cff");
      x.fillStyle = ag;
      x.fillRect(1120, 0, 400, 12);
      // 副券装饰圆
      x.strokeStyle = "rgba(255,255,255,.08)";
      x.lineWidth = 2;
      [160, 260].forEach(function (r) {
        x.beginPath();
        x.arc(1420, 700, r, 0, TAU);
        x.stroke();
      });

      // 品牌
      var mg = x.createLinearGradient(64, 50, 110, 96);
      mg.addColorStop(0, "#ffd27a");
      mg.addColorStop(0.55, "#ff4fa3");
      mg.addColorStop(1, "#8b6cff");
      x.fillStyle = mg;
      roundRectPath(x, 64, 50, 46, 46, 12);
      x.fill();
      x.fillStyle = "#0c0d15";
      drawStar(x, 87, 73, 13);
      x.fill();
      x.fillStyle = INK;
      x.textAlign = "left";
      x.textBaseline = "alphabetic";
      x.font = "700 23px " + GROT;
      x.fillText("LAST NIGHT AIRLINES", 126, 82);
      x.textAlign = "right";
      x.font = "500 20px " + MONO;
      x.fillStyle = "rgba(12,13,21,.62)";
      x.fillText("FLIGHT  LN 2027", 1056, 82);

      // 航线
      x.textAlign = "left";
      x.fillStyle = "rgba(12,13,21,.55)";
      x.font = "400 19px " + MONO;
      x.fillText("FROM / 出发", 64, 176);
      x.fillStyle = INK;
      x.font = "400 140px " + ANTON;
      x.fillText("2026", 58, 306);
      x.fillStyle = "rgba(12,13,21,.5)";
      x.font = "500 18px " + GROT;
      x.fillText("THE LAST NIGHT", 68, 344);

      x.textAlign = "right";
      x.fillStyle = "rgba(12,13,21,.55)";
      x.font = "400 19px " + MONO;
      x.fillText("TO / 到达", 1056, 176);
      var tg = x.createLinearGradient(690, 190, 1060, 310);
      tg.addColorStop(0, "#ff5e5b");
      tg.addColorStop(0.5, "#ff4fa3");
      tg.addColorStop(1, "#7b61ff");
      x.fillStyle = tg;
      x.font = "400 152px " + ANTON;
      x.fillText("2027", 1060, 316);
      x.fillStyle = "rgba(12,13,21,.5)";
      x.font = "500 18px " + GROT;
      x.fillText("A BRAND NEW YEAR", 1054, 352);

      // 航线虚线 + 小飞机
      x.save();
      x.strokeStyle = "rgba(12,13,21,.32)";
      x.lineWidth = 3;
      x.setLineDash([8, 12]);
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(444, 286);
      x.bezierCurveTo(520, 178, 628, 172, 706, 228);
      x.stroke();
      x.restore();
      x.save();
      x.translate(706, 228);
      x.rotate(0.62);
      x.fillStyle = INK;
      x.beginPath();
      x.moveTo(18, 0);
      x.lineTo(-12, -11);
      x.lineTo(-5, 0);
      x.lineTo(-12, 11);
      x.closePath();
      x.fill();
      x.restore();
      x.fillStyle = INK;
      x.beginPath();
      x.arc(444, 286, 5, 0, TAU);
      x.fill();

      // 分割线
      x.strokeStyle = "rgba(12,13,21,.14)";
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(64, 386);
      x.lineTo(1056, 386);
      x.stroke();

      // 信息栏
      function cell(label, value, cx, font, maxW) {
        x.textAlign = "left";
        x.fillStyle = "rgba(12,13,21,.52)";
        x.font = "400 17px " + MONO;
        x.fillText(label, cx, 434);
        x.fillStyle = INK;
        x.font = font;
        x.fillText(fitCanvasText(x, value, maxW), cx, 486);
      }
      cell("PASSENGER / 乘客", d.name, 64, "900 34px " + SANS, 292);
      cell("DATE / 日期", "31 DEC 2026", 390, "600 29px " + GROT, 190);
      cell("BOARDING / 登机", "23:59", 598, "600 30px " + GROT, 130);
      cell("GATE / 登机口", "00:00", 762, "600 30px " + GROT, 120);
      cell("SEAT / 座位", d.seat, 922, "700 30px " + GROT, 120);

      // 愿望
      x.fillStyle = "rgba(12,13,21,.52)";
      x.font = "400 17px " + MONO;
      x.fillText("CARRY-ON WISH / 随身愿望", 64, 594);
      x.fillStyle = INK;
      x.font = "700 32px " + SANS;
      x.fillText(fitCanvasText(x, d.wish, 980), 64, 648);

      // 主券底部说明
      x.strokeStyle = "rgba(12,13,21,.12)";
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(64, 748);
      x.lineTo(1056, 748);
      x.stroke();
      x.fillStyle = "rgba(12,13,21,.46)";
      x.font = "400 16px " + MONO;
      x.textAlign = "left";
      x.fillText("ONE WAY · NON-REFUNDABLE", 64, 790);
      x.textAlign = "right";
      x.fillText("BOARDING CLOSES 00:00", 1056, 790);
      x.textAlign = "left";

      // 副券文字
      x.textAlign = "left";
      x.fillStyle = "rgba(255,255,255,.58)";
      x.font = "400 18px " + MONO;
      x.fillText("BOARDING PASS", 1164, 86);
      var yg = x.createLinearGradient(1160, 130, 1470, 230);
      yg.addColorStop(0, "#ffd27a");
      yg.addColorStop(0.5, "#ff7aa8");
      yg.addColorStop(1, "#a48cff");
      x.fillStyle = yg;
      x.font = "400 112px " + ANTON;
      x.fillText("2027", 1158, 232);

      function stubCell(label, value, cx, maxW) {
        x.fillStyle = "rgba(255,255,255,.48)";
        x.font = "400 16px " + MONO;
        x.fillText(label, cx, 302);
        x.fillStyle = "#f7f4ee";
        x.font = "600 30px " + GROT;
        x.fillText(fitCanvasText(x, value, maxW || 120), cx, 342);
      }
      stubCell("GATE", "00:00", 1164, 110);
      stubCell("SEAT", d.seat, 1334, 110);
      x.fillStyle = "rgba(255,255,255,.48)";
      x.font = "400 16px " + MONO;
      x.fillText("DESTINATION", 1164, 424);
      x.fillStyle = "#f7f4ee";
      x.font = "700 27px " + SANS;
      x.fillText(fitCanvasText(x, d.dest, 290), 1164, 468);

      // 条形码
      var bh = hashStr(d.name + "|" + d.seat + "|" + d.wish);
      var bx = 1164;
      var by = 592, bhh = 96;
      while (bx < 1474) {
        bh = Math.imul(bh ^ (bh >>> 15), 2246822519) >>> 0;
        var bw = 2 + (bh % 5);
        var gap = 2 + ((bh >>> 4) % 4);
        if (bx + bw > 1476) break;
        x.fillStyle = "rgba(247,244,238," + (0.55 + ((bh >>> 8) % 40) / 100) + ")";
        x.fillRect(bx, by, bw, bhh);
        bx += bw + gap;
      }
      x.fillStyle = "rgba(255,255,255,.42)";
      x.font = "400 16px " + MONO;
      x.fillText("LN 2027 · 001", 1164, 744);
      x.fillStyle = "rgba(255,255,255,.32)";
      x.fillText("ONE WAY · NON-REFUNDABLE", 1164, 774);

      x.restore();

      // 撕口缺口
      x.save();
      x.globalCompositeOperation = "destination-out";
      x.beginPath(); x.arc(1120, 0, 30, 0, TAU); x.fill();
      x.beginPath(); x.arc(1120, H, 30, 0, TAU); x.fill();
      x.restore();
      return c;
    }

    /* ==================================================================
       愿望墙
       ================================================================== */
    var MY_KEY = "ln_my_wish_v1";
    var LIKE_KEY = "ln_likes_v1";
    var SAMPLE_WISHES = [
      { id: "w1", text: "2027，钱包鼓鼓，烦恼少少。", name: "小满", tag: "搞钱", theme: "gold", likes: 128 },
      { id: "w2", text: "上岸！上岸！上岸！重要的事情说三遍。", name: "熬夜冠军", tag: "上岸", theme: "violet", likes: 96 },
      { id: "w3", text: "去看一次海，一个人也可以。", name: "阿岛", tag: "旅行", theme: "cyan", likes: 74 },
      { id: "w4", text: "谈一场不用猜来猜去的恋爱。", name: "芝士年糕", tag: "恋爱", theme: "pink", likes: 143 },
      { id: "w5", text: "少内耗，多睡觉，按时吃饭。", name: "差不多小姐", tag: "治愈", theme: "lime", likes: 88 },
      { id: "w6", text: "勇敢一点，把想做的事做了。", name: "一颗西柚", tag: "自己", theme: "coral", likes: 61 },
      { id: "w7", text: "2027，把 2026 没休的假都补回来。", name: "打工人本人", tag: "搞钱", theme: "violet", likes: 57 },
      { id: "w8", text: "希望今年许的愿，明年不用再许一次。", name: "人间清醒", tag: "自己", theme: "gold", likes: 112 },
      { id: "w9", text: "和喜欢的人一起跨年，零点拥抱。", name: "甜度超标", tag: "恋爱", theme: "pink", likes: 131 },
      { id: "w10", text: "带爸妈去一次他们没去过的地方。", name: "小树", tag: "旅行", theme: "cyan", likes: 79 }
    ];
    var TAG_THEME = { "搞钱": "gold", "上岸": "violet", "旅行": "cyan", "恋爱": "pink", "自己": "coral", "治愈": "lime" };

    var wallEl = $("#wishWall");
    var wallFilters = $$("#wallFilters .filter");
    var wallCount = $("#wallCount");
    var activeFilter = "all";
    var likes = storage.get(LIKE_KEY, {});
    if (!likes || typeof likes !== "object") likes = {};
    var myWish = storage.get(MY_KEY, null);
    if (myWish && typeof myWish === "object" && typeof myWish.wish === "string") {
      if (myWish.wish.length > 24) myWish.wish = Array.from(myWish.wish).slice(0, 24).join("");
    } else {
      myWish = null;
    }

    var HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.7-9.2C.7 8.2 2.6 4.5 6.3 4.5c2.1 0 3.6 1.1 4.7 2.7 1.1-1.6 2.6-2.7 4.7-2.7 3.7 0 5.6 3.7 4 7.3C19.5 16.4 12 21 12 21Z" fill="currentColor"/></svg>';

    function cardHTML(w, isMine) {
      var liked = !!likes[w.id];
      var count = w.likes + (liked ? 1 : 0);
      return '<article class="wish-card wish-card--' + w.theme + (isMine ? " wish-card--mine" : "") + '" data-tag="' + esc(w.tag) + '" data-id="' + esc(w.id) + '"' + (isMine ? ' id="myWishCard"' : '') + '>' +
        '<div class="wish-card__top">' +
          '<span class="wish-card__tag">#' + esc(w.tag) + '</span>' +
          (isMine ? '<span class="wish-card__mine">MY WISH</span>' : '') +
          '<button class="like-btn' + (liked ? " is-liked" : "") + '" type="button" data-like="' + esc(w.id) + '" aria-label="给这个愿望点赞" aria-pressed="' + (liked ? "true" : "false") + '">' + HEART_SVG + '<span>' + count + '</span></button>' +
        '</div>' +
        '<p class="wish-card__text">' + esc(w.text) + '</p>' +
        '<div class="wish-card__foot"><span class="wish-card__name">— ' + esc(w.name) + '</span><span class="wish-card__to">TO: 2027</span></div>' +
      '</article>';
    }

    function allWishes() {
      var list = SAMPLE_WISHES.slice();
      if (myWish) {
        list.unshift({
          id: "mine",
          text: myWish.wish,
          name: myWish.name || "匿名跨年选手",
          tag: myWish.tag || "自己",
          theme: "user",
          likes: 0
        });
      }
      return list;
    }

    function renderWall() {
      if (!wallEl) return;
      var list = allWishes();
      wallEl.innerHTML = list.map(function (w) { return cardHTML(w, w.id === "mine"); }).join("");
      applyFilter(activeFilter, true);
    }

    function applyFilter(filter, silent) {
      activeFilter = filter || "all";
      wallFilters.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-filter") === activeFilter); });
      var visible = 0;
      $$(".wish-card", wallEl).forEach(function (card) {
        var show = activeFilter === "all" || card.getAttribute("data-tag") === activeFilter;
        card.hidden = !show;
        if (show) visible++;
      });
      if (wallCount) wallCount.textContent = visible + " 个愿望正在排队起飞";
      if (!silent && LN.sfx) LN.sfx.click();
    }

    wallFilters.forEach(function (btn) {
      btn.addEventListener("click", function () { applyFilter(btn.getAttribute("data-filter") || "all"); });
    });

    if (wallEl) {
      wallEl.addEventListener("click", function (e) {
        var btn = e.target.closest(".like-btn");
        if (!btn) return;
        var id = btn.getAttribute("data-like");
        var card = btn.closest(".wish-card");
        var baseLikes = 0;
        var list = allWishes();
        for (var i = 0; i < list.length; i++) if (list[i].id === id) baseLikes = list[i].likes;
        if (likes[id]) { delete likes[id]; } else { likes[id] = true; }
        storage.set(LIKE_KEY, likes);
        var liked = !!likes[id];
        btn.classList.toggle("is-liked", liked);
        btn.setAttribute("aria-pressed", String(liked));
        var num = btn.querySelector("span");
        if (num) num.textContent = String(baseLikes + (liked ? 1 : 0));
        btn.classList.remove("is-pop");
        void btn.offsetWidth;
        btn.classList.add("is-pop");
        if (card) card.classList.remove("is-flash");
        if (LN.sfx) LN.sfx.pop();
      });
    }

    renderWall();

    function saveMyWish(d) {
      myWish = {
        name: d.nameRaw || "匿名跨年选手",
        tag: d.tag,
        wish: d.wish,
        dest: d.dest,
        seat: d.seat,
        ts: Date.now()
      };
      storage.set(MY_KEY, myWish);
      activeFilter = "all";
      renderWall();
      return myWish;
    }

    function scrollToMyCard() {
      var card = $("#myWishCard");
      if (!card) return;
      setTimeout(function () {
        try { card.scrollIntoView({ behavior: LN.reducedMotion() ? "auto" : "smooth", block: "center" }); }
        catch (err) { card.scrollIntoView(); }
        card.classList.add("is-flash");
        setTimeout(function () { card.classList.remove("is-flash"); }, 1400);
      }, 160);
    }

    var downloadBtn = $("#downloadPass");
    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        var d = currentData();
        var fileName = buildPassFileName(d);
        try {
          var canvas = drawPassCanvas(d);
          var finish = function (blob) {
            if (!blob) { LN.toast("图片生成失败，请换一个浏览器试试", 2600); return; }
            var url = URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
            saveMyWish(d);
            LN.toast("登机牌已保存为 " + fileName, 3200);
            LN.confetti(window.innerWidth / 2, window.innerHeight * 0.42, { count: LN.reducedMotion() ? 14 : 34, spread: 320 });
            if (LN.sfx) { LN.sfx.pop(); LN.sfx.win(); }
          };
          if (canvas.toBlob) canvas.toBlob(finish, "image/png");
          else {
            var dataUrl = canvas.toDataURL("image/png");
            var bin = atob(dataUrl.split(",")[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            finish(new Blob([arr], { type: "image/png" }));
          }
        } catch (err) {
          LN.toast("图片生成失败，请稍后再试", 2600);
        }
      });
    }

    var postBtn = $("#postWish");
    if (postBtn) {
      postBtn.addEventListener("click", function () {
        var d = currentData();
        saveMyWish(d);
        if (LN.sfx) LN.sfx.pop();
        LN.toast("愿望已贴上墙 · 去看看吧");
        scrollToMyCard();
      });
    }
  });
})();
