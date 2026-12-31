/* ==========================================================================
   LAST NIGHT 2027 · fireworks.js
   Canvas 星空 + 烟花引擎：牡丹 / 星环 / 垂柳 / 双环 / 爱心
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("labCanvas") || document.getElementById("fxCanvas");
  if (!canvas) return;
  var isWindow = canvas.id === "labCanvas";
  var ctx = canvas.getContext("2d");
  var LN = window.LN || (window.LN = {});
  var U = LN.utils || {};
  var TAU = Math.PI * 2;
  var clamp = U.clamp || function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var rand = U.rand || function (a, b) { return a + Math.random() * (b - a); };
  var pick = U.pick || function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var reduced = function () { return LN.reducedMotion ? LN.reducedMotion() : false; };

  var PALETTE = {
    gold: { hue: 43, sat: 90, light: 66, alt: { hue: 12, sat: 92, light: 64 } },
    coral: { hue: 12, sat: 92, light: 64, alt: { hue: 330, sat: 88, light: 68 } },
    pink: { hue: 330, sat: 90, light: 68, alt: { hue: 270, sat: 82, light: 72 } },
    violet: { hue: 262, sat: 86, light: 72, alt: { hue: 196, sat: 88, light: 68 } },
    cyan: { hue: 194, sat: 90, light: 66, alt: { hue: 270, sat: 82, light: 72 } },
    jade: { hue: 162, sat: 76, light: 64, alt: { hue: 43, sat: 88, light: 68 } },
    lime: { hue: 82, sat: 88, light: 64, alt: { hue: 194, sat: 88, light: 66 } },
    ivory: { hue: 42, sat: 50, light: 88, alt: { hue: 43, sat: 88, light: 68 } }
  };
  var COLOR_KEYS = Object.keys(PALETTE);
  var SHELLS = ["peony", "ring", "willow", "double", "heart"];

  var fx = {
    w: 0, h: 0, dpr: 1, ready: false,
    stars: [], rockets: [], particles: [], flashes: [], shooting: [],
    lastT: performance.now(), nextShoot: performance.now() + rand(4000, 8000),
    autoTimer: null, grandTimers: [], maxParticles: 2200
  };

  function initStars() {
    fx.stars = [];
    var count = clamp(Math.round((fx.w * fx.h) / 10500), 50, 180);
    for (var i = 0; i < count; i++) {
      var big = i < Math.round(count * 0.07);
      fx.stars.push({
        x: rand(0, fx.w), y: rand(0, fx.h),
        r: big ? rand(1.2, 1.8) : rand(0.4, 1.2),
        a: big ? rand(0.55, 0.9) : rand(0.2, 0.68),
        sp: rand(0.35, 1.5), ph: rand(0, TAU), big: big
      });
    }
  }

  function resize() {
    fx.w = canvas.clientWidth || document.documentElement.clientWidth || window.innerWidth;
    fx.h = canvas.clientHeight || window.innerHeight || document.documentElement.clientHeight;
    fx.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(fx.w * fx.dpr);
    canvas.height = Math.round(fx.h * fx.dpr);
    ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
    initStars();
    fx.ready = true;
  }

  function randomType() {
    var r = Math.random();
    if (r < 0.36) return "peony";
    if (r < 0.56) return "ring";
    if (r < 0.72) return "willow";
    if (r < 0.86) return "double";
    return "heart";
  }

  function launch(opts) {
    opts = opts || {};
    if (!fx.ready) return null;
    var x = (typeof opts.x === "number" && isFinite(opts.x)) ? opts.x : rand(fx.w * 0.16, fx.w * 0.84);
    var y = (typeof opts.y === "number" && isFinite(opts.y)) ? opts.y : rand(fx.h * 0.16, fx.h * 0.42);
    var tx = clamp(x, 36, fx.w - 36);
    var ty = clamp(y, 58, fx.h * 0.64);
    var sx = clamp(tx + rand(-26, 26), 16, fx.w - 16);
    var sy = fx.h + 12;
    var dist = Math.abs(sy - ty);
    var type = SHELLS.indexOf(opts.type) >= 0 ? opts.type : randomType();
    var color = PALETTE[opts.color] ? opts.color : pick(COLOR_KEYS);
    var rawScale = Number(opts.scale);
    var fit = clamp(Math.min(fx.w, fx.h) / 780, 0.5, 1);
    var scale = clamp((isFinite(rawScale) && rawScale > 0 ? rawScale : 1) * fit, 0.3, 1.8);
    fx.rockets.push({
      sx: sx, sy: sy, tx: tx, ty: ty, x: sx, y: sy, px: sx, py: sy,
      t: 0, dur: clamp(dist / 1040, 0.38, 0.82), curve: rand(-34, 34),
      type: type, color: color, scale: scale, silent: !!opts.silent
    });
    if (LN.sfx && !opts.silent) LN.sfx.whoosh();
    return { type: type, color: color, scale: scale };
  }

  function explode(r) {
    var pal = PALETTE[r.color] || PALETTE.gold;
    var x = r.x, y = r.y, type = r.type, scale = r.scale || 1;
    var q = reduced() ? 0.55 : (fx.w < 640 ? (isWindow ? 0.86 : 0.72) : 1);
    var maxP = fx.maxParticles;

    fx.flashes.push({
      x: x, y: y, hue: pal.hue, sat: pal.sat, light: 84,
      r: (type === "willow" ? 175 : (type === "heart" ? 190 : 220)) * scale,
      life: 0.72, maxLife: 0.72
    });

    function add(p) { if (fx.particles.length < maxP) fx.particles.push(p); }

    function make(angle, speed, hue, sat, light, life, extra) {
      extra = extra || {};
      var vx = Math.cos(angle) * speed;
      var vy = Math.sin(angle) * speed;
      if (extra.ring) {
        vy *= 0.82;
        var tilt = extra.tilt || 0;
        var c = Math.cos(tilt), s = Math.sin(tilt);
        var rx = vx * c - vy * s;
        var ry = vx * s + vy * c;
        vx = rx; vy = ry;
      }
      add({
        x: x, y: y, px: x, py: y, vx: vx, vy: vy,
        life: life, maxLife: life, hue: hue, sat: sat, light: light,
        size: (extra.size || rand(1.5, 2.6) * scale),
        drag: extra.drag || 0.978,
        gravity: extra.gravity === undefined ? 92 : extra.gravity,
        twinkle: !!extra.twinkle, phase: rand(0, TAU), flicker: extra.flicker || 0
      });
    }

    if (type === "ring") {
      var n = Math.round(88 * q * scale);
      var tiltR = rand(-0.45, 0.45);
      for (var i = 0; i < n; i++) {
        var a = (i / n) * TAU + rand(-0.02, 0.02);
        make(a, rand(360, 420) * (0.8 + 0.2 * scale), pal.hue + rand(-6, 6), pal.sat, pal.light + 6, rand(2.1, 2.7), {
          ring: true, tilt: tiltR, drag: 0.984, gravity: 50, size: rand(2.4, 3.6) * scale, twinkle: Math.random() < 0.3
        });
      }
      var m = Math.round(40 * q * scale);
      for (var j = 0; j < m; j++) {
        var a2 = rand(0, TAU);
        var sp2 = Math.pow(Math.random(), 0.6) * 160 * scale;
        make(a2, sp2, pal.alt.hue, pal.alt.sat, pal.alt.light + 8, rand(1.5, 2.1), {
          drag: 0.982, gravity: 62, size: rand(2.0, 3.0) * scale
        });
      }
    } else if (type === "double") {
      var n1 = Math.round(74 * q * scale);
      var tiltD = rand(-0.32, 0.32);
      for (var k = 0; k < n1; k++) {
        var a3 = (k / n1) * TAU;
        make(a3, rand(420, 480) * (0.8 + 0.2 * scale), pal.hue + rand(-5, 5), pal.sat, pal.light + 6, rand(2.0, 2.6), {
          ring: true, tilt: tiltD, drag: 0.984, gravity: 55, size: rand(2.3, 3.4) * scale, twinkle: Math.random() < 0.25
        });
      }
      var n2 = Math.round(52 * q * scale);
      for (var k2 = 0; k2 < n2; k2++) {
        var a4 = (k2 / n2) * TAU + 0.3;
        make(a4, rand(250, 295) * (0.8 + 0.2 * scale), pal.alt.hue, pal.alt.sat, pal.alt.light + 6, rand(1.8, 2.3), {
          ring: true, tilt: -tiltD, drag: 0.984, gravity: 55, size: rand(2.1, 3.0) * scale
        });
      }
      var n3 = Math.round(42 * q * scale);
      for (var k3 = 0; k3 < n3; k3++) {
        var a5 = rand(0, TAU);
        var sp5 = Math.pow(Math.random(), 0.7) * 180 * scale;
        make(a5, sp5, pal.hue, pal.sat, pal.light + 12, rand(1.3, 1.9), {
          drag: 0.982, gravity: 75, size: rand(2.0, 2.8) * scale
        });
      }
    } else if (type === "willow") {
      var willowFit = isWindow ? 0.56 : 1;
      var nw = Math.round(108 * q * scale);
      for (var w = 0; w < nw; w++) {
        var aw = rand(0, TAU);
        var spw = Math.pow(Math.random(), 0.5) * 440 * (0.8 + 0.2 * scale) * willowFit;
        make(aw, spw, 42 + rand(-8, 9), 92, rand(62, 74), rand(3.0, 4.2), {
          drag: 0.993, gravity: 122, size: rand(2.3, 3.6) * scale, twinkle: Math.random() < 0.35, flicker: 0.6
        });
      }
      var nc = Math.round(28 * q);
      for (var c = 0; c < nc; c++) {
        var ac = rand(0, TAU);
        var spc = rand(40, 130) * scale * willowFit;
        make(ac, spc, 46, 64, 88, rand(1.4, 2.1), {
          drag: 0.982, gravity: 60, size: rand(2.0, 2.8)
        });
      }
    } else if (type === "heart") {
      var nH = Math.round(122 * q * scale);
      var factor = 20.5 * scale * (0.88 + 0.12 * scale);
      for (var hi = 0; hi < nH; hi++) {
        var th = (hi / nH) * TAU + rand(-0.02, 0.02);
        var hx = 16 * Math.pow(Math.sin(th), 3) + rand(-0.35, 0.35);
        var hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) - 2.2 + rand(-0.35, 0.35);
        var hLife = rand(2.3, 3.0);
        add({
          x: x, y: y, px: x, py: y,
          vx: hx * factor * rand(0.94, 1.06),
          vy: hy * factor * rand(0.94, 1.06),
          life: hLife, maxLife: hLife,
          hue: pal.hue + rand(-6, 6), sat: pal.sat, light: pal.light + 12,
          size: rand(2.8, 4.0) * scale, drag: 0.986, gravity: 42,
          twinkle: Math.random() < 0.28, phase: rand(0, TAU), flicker: 0.25
        });
      }
      var nI = Math.round(46 * q * scale);
      for (var hi2 = 0; hi2 < nI; hi2++) {
        var th2 = (hi2 / nI) * TAU;
        var hx2 = 16 * Math.pow(Math.sin(th2), 3);
        var hy2 = -(13 * Math.cos(th2) - 5 * Math.cos(2 * th2) - 2 * Math.cos(3 * th2) - Math.cos(4 * th2)) - 2.2;
        var hLife2 = rand(1.9, 2.5);
        add({
          x: x, y: y, px: x, py: y,
          vx: hx2 * factor * 0.58, vy: hy2 * factor * 0.58,
          life: hLife2, maxLife: hLife2,
          hue: pal.alt.hue, sat: pal.alt.sat, light: 84,
          size: rand(2.0, 2.9) * scale, drag: 0.985, gravity: 44,
          twinkle: Math.random() < 0.35, phase: rand(0, TAU), flicker: 0.2
        });
      }
      var nC = Math.round(34 * q);
      for (var hc = 0; hc < nC; hc++) {
        var ah = rand(0, TAU), sph = Math.pow(Math.random(), 0.7) * 120 * scale;
        make(ah, sph, pal.hue, pal.sat, 82, rand(1.2, 1.8), {
          drag: 0.98, gravity: 60, size: rand(2.0, 2.8)
        });
      }
    } else {
      var np = Math.round(150 * q * scale);
      for (var p = 0; p < np; p++) {
        var ap = rand(0, TAU);
        var spp = Math.pow(Math.random(), 0.55) * 580 * (0.78 + 0.22 * scale);
        var useAlt = Math.random() < 0.28;
        var hue = useAlt ? pal.alt.hue + rand(-6, 6) : pal.hue + rand(-10, 10);
        make(ap, spp, hue, 90, rand(62, 74), rand(1.8, 2.8), {
          drag: 0.983, gravity: 82, size: rand(2.3, 3.7) * scale, twinkle: Math.random() < 0.3
        });
      }
      var ns = Math.round(36 * q);
      for (var s = 0; s < ns; s++) {
        var as = rand(0, TAU);
        var sps = rand(30, 120) * scale;
        make(as, sps, 45, 50, 90, rand(1.1, 1.8), {
          drag: 0.98, gravity: 60, size: rand(2.0, 2.8)
        });
      }
    }

    if (LN.sfx && !r.silent) LN.sfx.boom(scale);
    document.dispatchEvent(new CustomEvent("ln:firework", { detail: { type: type, color: r.color, scale: scale, x: x, y: y } }));
  }

  function stopFinale() {
    for (var i = 0; i < fx.grandTimers.length; i++) clearTimeout(fx.grandTimers[i]);
    fx.grandTimers = [];
  }

  function finale() {
    stopFinale();
    var plan = [
      [0, 0.50, 0.30, "peony", "gold", 1.25],
      [130, 0.28, 0.24, "ring", "coral", 1.0],
      [270, 0.72, 0.25, "peony", "cyan", 1.1],
      [760, 0.40, 0.20, "willow", "gold", 1.2],
      [920, 0.62, 0.32, "double", "violet", 1.0],
      [1260, 0.17, 0.34, "peony", "ivory", 0.95],
      [1430, 0.83, 0.30, "ring", "cyan", 0.95],
      [1950, 0.50, 0.17, "willow", "gold", 1.35],
      [2160, 0.34, 0.28, "double", "coral", 1.0],
      [2510, 0.67, 0.21, "peony", "pink", 1.15],
      [2860, 0.11, 0.26, "peony", "violet", 0.85],
      [3020, 0.89, 0.24, "heart", "pink", 0.92],
      [3510, 0.26, 0.16, "ring", "gold", 1.05],
      [3690, 0.74, 0.17, "ring", "coral", 1.05],
      [4060, 0.50, 0.28, "heart", "coral", 1.18],
      [4610, 0.40, 0.22, "willow", "gold", 1.15],
      [4810, 0.60, 0.20, "peony", "ivory", 1.05],
      [5260, 0.30, 0.30, "peony", "coral", 0.95],
      [5430, 0.70, 0.30, "peony", "lime", 0.95],
      [6010, 0.50, 0.16, "willow", "gold", 1.45],
      [6610, 0.22, 0.21, "double", "pink", 0.95],
      [6790, 0.78, 0.21, "double", "cyan", 0.95],
      [7410, 0.50, 0.27, "heart", "pink", 1.25],
      [8010, 0.36, 0.22, "peony", "ivory", 0.9],
      [8170, 0.64, 0.22, "peony", "coral", 0.9],
      [8810, 0.50, 0.18, "willow", "gold", 1.5]
    ];
    var compact = isWindow ? (fx.w < 500 ? 0.58 : 0.72) : 1;
    plan.forEach(function (item) {
      var id = setTimeout(function () {
        var xf = 0.5 + (item[1] - 0.5) * compact;
        var yf = 0.5 + (item[2] - 0.5) * compact * (isWindow ? 0.85 : 1) + (isWindow ? 0.02 : 0);
        launch({
          x: fx.w * xf + rand(-6, 6),
          y: clamp(fx.h * yf, 64, fx.h * 0.58),
          type: item[3], color: item[4],
          scale: item[5] * (isWindow ? (fx.w < 500 ? 0.9 : 1.05) : (fx.w < 640 ? 0.88 : 1))
        });
      }, item[0] + 140);
      fx.grandTimers.push(id);
    });
  }

  function startAuto(interval) {
    stopAuto();
    var ms = interval || 950;
    fx.autoTimer = setInterval(function () {
      if (!fx.ready) return;
      var autoPad = isWindow ? (fx.w < 500 ? 0.32 : 0.28) : 0.14;
      launch({
        x: rand(fx.w * autoPad, fx.w * (1 - autoPad)),
        y: rand(fx.h * (isWindow ? 0.36 : 0.15), fx.h * (isWindow ? 0.5 : 0.4)),
        type: randomType(), color: pick(COLOR_KEYS), scale: rand(0.72, 1.02)
      });
    }, ms);
  }
  function stopAuto() {
    if (fx.autoTimer) clearInterval(fx.autoTimer);
    fx.autoTimer = null;
  }
  function clear() {
    stopFinale();
    fx.rockets.length = 0;
    fx.particles.length = 0;
    fx.flashes.length = 0;
    fx.shooting.length = 0;
  }

  function draw(now, dt) {
    if (!fx.ready) return;
    var w = fx.w, h = fx.h;
    ctx.clearRect(0, 0, w, h);

    // 星空
    for (var i = 0; i < fx.stars.length; i++) {
      var st = fx.stars[i];
      var tw = 0.62 + 0.38 * Math.sin(now * 0.001 * st.sp + st.ph);
      var alpha = st.a * tw;
      ctx.fillStyle = "rgba(247,244,238," + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, TAU);
      ctx.fill();
      if (st.big) {
        ctx.strokeStyle = "rgba(255,210,122," + (alpha * 0.55).toFixed(3) + ")";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(st.x - st.r * 4.6, st.y);
        ctx.lineTo(st.x + st.r * 4.6, st.y);
        ctx.moveTo(st.x, st.y - st.r * 4.6);
        ctx.lineTo(st.x, st.y + st.r * 4.6);
        ctx.stroke();
      }
    }

    // 升空
    for (var r = fx.rockets.length - 1; r >= 0; r--) {
      var rk = fx.rockets[r];
      rk.t += dt / rk.dur;
      if (rk.t >= 1) {
        rk.x = rk.tx; rk.y = rk.ty;
        fx.rockets.splice(r, 1);
        explode(rk);
        continue;
      }
      var e = 1 - Math.pow(1 - rk.t, 2.2);
      var prevX = rk.x, prevY = rk.y;
      rk.x = rk.sx + (rk.tx - rk.sx) * e + Math.sin(e * Math.PI) * rk.curve;
      rk.y = rk.sy + (rk.ty - rk.sy) * e;
      rk.px = prevX; rk.py = prevY;
      var trailCount = Math.random() < 0.4 ? 2 : 1;
      for (var tc = 0; tc < trailCount; tc++) {
        if (fx.particles.length < fx.maxParticles) {
          fx.particles.push({
            x: rk.x + rand(-1.2, 1.2), y: rk.y + rand(3, 10), px: rk.x, py: rk.y,
            vx: rand(-16, 16), vy: rand(45, 110), life: rand(0.28, 0.52), maxLife: 0.52,
            hue: 43, sat: 90, light: 78, size: rand(0.8, 1.5), drag: 0.955, gravity: 35,
            twinkle: false, phase: 0, flicker: 0
          });
        }
      }
    }

    // 流星
    if (!reduced() && now > fx.nextShoot && fx.shooting.length < 1) {
      var dir = Math.random() < 0.5 ? 1 : -1;
      fx.shooting.push({
        x: rand(w * 0.15, w * 0.75), y: rand(h * 0.03, h * 0.28),
        vx: dir * rand(520, 760), vy: rand(160, 260), life: 0.95, maxLife: 0.95
      });
      fx.nextShoot = now + rand(6500, 12000);
    }
    for (var sh = fx.shooting.length - 1; sh >= 0; sh--) {
      var ss = fx.shooting[sh];
      ss.life -= dt;
      if (ss.life <= 0) { fx.shooting.splice(sh, 1); continue; }
      ss.x += ss.vx * dt; ss.y += ss.vy * dt;
    }

    // 粒子物理
    for (var p = fx.particles.length - 1; p >= 0; p--) {
      var pt = fx.particles[p];
      pt.life -= dt;
      if (pt.life <= 0 || pt.y > h + 80) { fx.particles.splice(p, 1); continue; }
      pt.px = pt.x; pt.py = pt.y;
      var drag = Math.pow(pt.drag, dt * 60);
      pt.vx *= drag;
      pt.vy = pt.vy * drag + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (var f = fx.flashes.length - 1; f >= 0; f--) {
      fx.flashes[f].life -= dt;
      if (fx.flashes[f].life <= 0) fx.flashes.splice(f, 1);
    }

    // 发光层
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    for (var fi = 0; fi < fx.flashes.length; fi++) {
      var fl = fx.flashes[fi];
      var fk = clamp(fl.life / fl.maxLife, 0, 1);
      var radius = fl.r * (1.25 - 0.25 * fk);
      var grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, radius);
      grad.addColorStop(0, "hsla(" + fl.hue + "," + fl.sat + "%," + fl.light + "%," + (fk * fk * 0.72).toFixed(3) + ")");
      grad.addColorStop(0.4, "hsla(" + fl.hue + "," + fl.sat + "%," + fl.light + "%," + (fk * fk * 0.24).toFixed(3) + ")");
      grad.addColorStop(0.72, "hsla(" + fl.hue + "," + fl.sat + "%," + fl.light + "%," + (fk * fk * 0.08).toFixed(3) + ")");
      grad.addColorStop(1, "hsla(" + fl.hue + "," + fl.sat + "%," + fl.light + "%,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, radius, 0, TAU);
      ctx.fill();
    }

    for (var pi = 0; pi < fx.particles.length; pi++) {
      var pa = fx.particles[pi];
      var k = clamp(pa.life / pa.maxLife, 0, 1);
      var a = Math.pow(k, 0.9);
      if (pa.twinkle && k < 0.55) a *= 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(now * 0.045 + pa.phase));
      if (pa.flicker) a *= 0.7 + 0.3 * Math.sin(now * 0.03 + pa.phase);
      if (a <= 0.012) continue;
      var light = clamp(pa.light + (1 - k) * 8, 0, 97);
      var color = "hsla(" + pa.hue.toFixed(0) + "," + pa.sat + "%," + light.toFixed(0) + "%," + a.toFixed(3) + ")";
      var tailX = pa.x - pa.vx * 0.034;
      var tailY = pa.y - pa.vy * 0.034;
      var dx = pa.x - tailX, dy = pa.y - tailY;
      if (dx * dx + dy * dy < 1.2) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, Math.max(0.8, pa.size * 0.58 * (0.4 + 0.6 * k)), 0, TAU);
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.1, pa.size * (0.45 + 0.55 * k));
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(pa.x, pa.y);
        ctx.stroke();
      }
    }

    // 弹体
    for (var ri = 0; ri < fx.rockets.length; ri++) {
      var rk2 = fx.rockets[ri];
      ctx.strokeStyle = "hsla(43,94%,88%,0.98)";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(rk2.px, rk2.py);
      ctx.lineTo(rk2.x, rk2.y);
      ctx.stroke();
      ctx.fillStyle = "hsla(43,100%,95%,0.98)";
      ctx.beginPath();
      ctx.arc(rk2.x, rk2.y, 2.4, 0, TAU);
      ctx.fill();
    }

    // 流星
    for (var si = 0; si < fx.shooting.length; si++) {
      var sm = fx.shooting[si];
      var sk = clamp(sm.life / sm.maxLife, 0, 1);
      var tX = sm.x - sm.vx * 0.15, tY = sm.y - sm.vy * 0.15;
      var sg = ctx.createLinearGradient(tX, tY, sm.x, sm.y);
      sg.addColorStop(0, "rgba(255,245,220,0)");
      sg.addColorStop(1, "rgba(255,248,232," + (sk * 0.9).toFixed(3) + ")");
      ctx.strokeStyle = sg;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(tX, tY);
      ctx.lineTo(sm.x, sm.y);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
  }

  function loop(now) {
    var dt = clamp((now - fx.lastT) / 1000, 0.001, 0.033);
    fx.lastT = now;
    draw(now, dt);
    window.requestAnimationFrame(loop);
  }

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 140);
  });
  window.addEventListener("load", resize);
  if ("ResizeObserver" in window) {
    var lastW = 0, lastH = 0;
    var ro = new ResizeObserver(function () {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      if (Math.abs(cw - lastW) > 1 || Math.abs(ch - lastH) > 1) {
        lastW = cw;
        lastH = ch;
        resize();
      }
    });
    ro.observe(canvas);
  }

  resize();
  fx.lastT = performance.now();
  window.requestAnimationFrame(loop);

  LN.fx = {
    palette: COLOR_KEYS,
    shells: SHELLS,
    get w() { return fx.w; },
    get h() { return fx.h; },
    get ready() { return fx.ready; },
    launch: launch,
    launchAt: function (x, y, opts) {
      opts = opts || {};
      return launch({
        x: clamp(x, 36, fx.w - 36),
        y: clamp(y, 58, fx.h * 0.64),
        type: opts.type, color: opts.color, scale: opts.scale, silent: opts.silent
      });
    },
    random: function (opts) {
      opts = opts || {};
      return launch({
        x: opts.x !== undefined ? opts.x : rand(fx.w * 0.18, fx.w * 0.82),
        y: opts.y !== undefined ? opts.y : rand(fx.h * 0.18, fx.h * 0.4),
        type: randomType(), color: pick(COLOR_KEYS), scale: opts.scale || rand(0.78, 1.05)
      });
    },
    finale: finale,
    stopFinale: stopFinale,
    startAuto: startAuto,
    stopAuto: stopAuto,
    isAuto: function () { return !!fx.autoTimer; },
    clear: clear
  };
})();
