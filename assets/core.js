/* ==========================================================================
   LAST NIGHT 2027 · core.js
   公共交互：导航、Toast、彩纸、倒计时、音乐播放器（3 首实时合成 BGM）、音效
   ========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var TAU = Math.PI * 2;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var pad2 = function (n) { return n < 10 ? "0" + n : String(n); };
  var wait = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };

  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var reducedMotion = !!motionQuery.matches;
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", function (e) { reducedMotion = e.matches; });
  else if (motionQuery.addListener) motionQuery.addListener(function (e) { reducedMotion = e.matches; });

  var storage = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (err) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (err) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem(key); } catch (err) { /* ignore */ }
    }
  };

  var LN = window.LN = window.LN || {};
  LN.reducedMotion = function () { return reducedMotion; };
  LN.utils = { $: $, $$: $$, TAU: TAU, clamp: clamp, rand: rand, pick: pick, pad2: pad2, wait: wait, storage: storage };

  /* ======================================================================
     轻提示 / 彩纸 / 复制
     ====================================================================== */
  var toastEl = null;
  var toastTimer = null;
  function showToast(msg, duration) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-visible"); }, duration || 2600);
  }
  LN.toast = showToast;

  var confettiLayer = null;
  var CONFETTI_COLORS = ["#ffd27a", "#ff6b4a", "#ff4fa3", "#8b6cff", "#37d7f5", "#d7ff5f", "#f7f4ee"];
  function burstConfetti(x, y, opts) {
    if (!confettiLayer) return;
    opts = opts || {};
    var count = opts.count || 32;
    var spread = opts.spread || 280;
    var colors = opts.colors || CONFETTI_COLORS;
    var originX = x === undefined ? window.innerWidth / 2 : x;
    var originY = y === undefined ? window.innerHeight * 0.42 : y;
    for (var i = 0; i < count; i++) {
      var piece = document.createElement("i");
      piece.className = "confetti-piece" + (Math.random() < 0.38 ? " is-round" : "");
      var angle = rand(-Math.PI, 0) + rand(-0.38, 0.38);
      var dist = rand(spread * 0.32, spread);
      var mx = Math.cos(angle) * dist * 0.78;
      var my = Math.sin(angle) * dist * 0.78;
      var tx = Math.cos(angle) * dist + rand(-54, 54);
      var ty = Math.sin(angle) * dist + rand(150, 330);
      var size = rand(5, 10);
      piece.style.left = originX + "px";
      piece.style.top = originY + "px";
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.width = size.toFixed(1) + "px";
      piece.style.height = (Math.random() < 0.32 ? size : size * rand(1.3, 2)).toFixed(1) + "px";
      piece.style.setProperty("--mx", mx.toFixed(1) + "px");
      piece.style.setProperty("--my", my.toFixed(1) + "px");
      piece.style.setProperty("--tx", tx.toFixed(1) + "px");
      piece.style.setProperty("--ty", ty.toFixed(1) + "px");
      piece.style.setProperty("--rot", rand(-680, 680).toFixed(0) + "deg");
      piece.style.setProperty("--delay", rand(0, 0.07).toFixed(2) + "s");
      piece.style.setProperty("--dur", rand(1.05, 1.6).toFixed(2) + "s");
      confettiLayer.appendChild(piece);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1900);
      })(piece);
    }
  }
  LN.confetti = burstConfetti;

  function copyText(text) {
    return new Promise(function (resolve) {
      var fallback = function () {
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          ta.style.top = "0";
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand("copy");
          ta.remove();
          resolve(ok);
        } catch (err) { resolve(false); }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }).catch(fallback);
      } else {
        fallback();
      }
    });
  }
  LN.copyText = copyText;

  /* ======================================================================
     WebAudio：3 首原创 BGM + 音效
     ====================================================================== */
  var TRACK_DEFS = [
    { name: "Midnight Drive", bpm: 118, style: "Nu-Disco", color: "#ffd27a", desc: "复古合成器与四拍鼓点，适合倒数前热身。" },
    { name: "Glass Disco", bpm: 124, style: "French House", color: "#ff4fa3", desc: "滤波器扫过霓虹，像在玻璃舞池里转圈。" },
    { name: "Afterglow", bpm: 104, style: "Dream Pop", color: "#8b6cff", desc: "零点之后的余温，适合慢慢晃着回家。" }
  ];
  var MUSIC_KEY = "ln_music_v1";
  var savedMusic = storage.get(MUSIC_KEY, null);
  var currentTrack = 0;
  var wantPlaying = false;
  var everPlayed = false;
  var volume = 0.72;
  if (savedMusic && typeof savedMusic === "object") {
    if (typeof savedMusic.index === "number") currentTrack = clamp(Math.floor(savedMusic.index), 0, TRACK_DEFS.length - 1);
    wantPlaying = !!savedMusic.playing;
    everPlayed = wantPlaying || !!savedMusic.started;
    if (typeof savedMusic.volume === "number") volume = clamp(savedMusic.volume, 0, 1);
  }

  var ctx = null;
  var master = null;
  var comp = null;
  var musicBus = null;
  var sfxBus = null;
  var revIn = null;
  var delayIn = null;
  var delayNode = null;
  var noiseBuf = null;
  var playing = false;
  var pendingResume = false;
  var session = null;
  var step = 0;
  var nextTime = 0;
  var stepDur = 0.12;
  var schedTimer = null;
  var playLock = false;

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.24;
      master = ctx.createGain();
      master.gain.value = volume * 0.9;
      comp.connect(master);
      master.connect(ctx.destination);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.92;
      musicBus.connect(comp);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(comp);

      var nLen = Math.floor(ctx.sampleRate * 2);
      noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      var nd = noiseBuf.getChannelData(0);
      for (var i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

      var conv = ctx.createConvolver();
      var rLen = Math.floor(ctx.sampleRate * 2.4);
      var rBuf = ctx.createBuffer(2, rLen, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var rd = rBuf.getChannelData(ch);
        for (var j = 0; j < rLen; j++) rd[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / rLen, 2.8);
      }
      conv.buffer = rBuf;
      revIn = ctx.createGain();
      revIn.gain.value = 1;
      var revOut = ctx.createGain();
      revOut.gain.value = 0.32;
      revIn.connect(conv);
      conv.connect(revOut);
      revOut.connect(comp);

      delayIn = ctx.createGain();
      delayIn.gain.value = 1;
      delayNode = ctx.createDelay(1.5);
      delayNode.delayTime.value = 0.36;
      var fb = ctx.createGain();
      fb.gain.value = 0.3;
      var delayOut = ctx.createGain();
      delayOut.gain.value = 0.26;
      delayIn.connect(delayNode);
      delayNode.connect(fb);
      fb.connect(delayNode);
      delayNode.connect(delayOut);
      delayOut.connect(comp);

      return ctx;
    } catch (err) {
      ctx = null;
      return null;
    }
  }

  function sendRev(node, amt) {
    if (!revIn) return;
    var g = ctx.createGain();
    g.gain.value = amt;
    node.connect(g);
    g.connect(revIn);
  }
  function sendDelay(node, amt) {
    if (!delayIn) return;
    var g = ctx.createGain();
    g.gain.value = amt;
    node.connect(g);
    g.connect(delayIn);
  }
  function noiseSource() {
    var s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    return s;
  }

  /* ---------- 鼓组 ---------- */
  function kick(t, out, vol) {
    vol = vol || 0.92;
    var o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(148, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.36);
    var s = noiseSource();
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1600;
    var cg = ctx.createGain();
    cg.gain.setValueAtTime(0.1 * vol, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
    s.connect(hp);
    hp.connect(cg);
    cg.connect(out);
    s.start(t);
    s.stop(t + 0.04);
  }
  function clap(t, out, vol) {
    vol = vol || 0.34;
    var s = noiseSource();
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1250;
    bp.Q.value = 0.9;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    s.connect(bp);
    bp.connect(g);
    g.connect(out);
    sendRev(g, 0.2);
    s.start(t);
    s.stop(t + 0.25);
  }
  function rim(t, out, vol) {
    vol = vol || 0.24;
    var o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(1750, t);
    o.frequency.exponentialRampToValueAtTime(1050, t + 0.035);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g);
    g.connect(out);
    sendRev(g, 0.22);
    o.start(t);
    o.stop(t + 0.09);
    var s = noiseSource();
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2200;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.45, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    sendRev(ng, 0.18);
    s.start(t);
    s.stop(t + 0.07);
  }
  function hat(t, out, open, vol) {
    vol = vol || 0.1;
    var s = noiseSource();
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7800;
    var g = ctx.createGain();
    var dec = open ? 0.16 : 0.035;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    s.connect(hp);
    hp.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + dec + 0.02);
  }
  function shaker(t, out, vol) {
    vol = vol || 0.045;
    var s = noiseSource();
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 5200;
    bp.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(bp);
    bp.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + 0.08);
  }
  function crash(t, out, vol) {
    vol = vol || 0.1;
    var s = noiseSource();
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 5600;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    s.connect(hp);
    hp.connect(g);
    g.connect(out);
    sendRev(g, 0.35);
    s.start(t);
    s.stop(t + 1.2);
  }

  /* ---------- 旋律乐器 ---------- */
  function bass(t, out, midi, dur, opts) {
    opts = opts || {};
    var f = midiToFreq(midi);
    var cutoff = opts.cutoff || 720;
    var flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.Q.value = 3;
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(150, cutoff * 0.32), t + Math.max(0.08, Math.min(dur, 0.28)));
    var g = ctx.createGain();
    var v = opts.vol || 0.23;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.setValueAtTime(v * 0.82, t + Math.max(0.025, dur * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
    var o = ctx.createOscillator();
    o.type = opts.wave || "sawtooth";
    o.frequency.value = f;
    var sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = f;
    var subG = ctx.createGain();
    subG.gain.value = 0.7;
    o.connect(flt);
    flt.connect(g);
    sub.connect(subG);
    subG.connect(g);
    g.connect(out);
    var end = t + dur + 0.12;
    o.start(t); sub.start(t); o.stop(end); sub.stop(end);
  }
  function pad(t, out, notes, dur, opts) {
    opts = opts || {};
    var v = opts.vol || 0.03;
    var attack = opts.attack || 0.3;
    var release = opts.release || 0.5;
    var flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = opts.cutoff || 1250;
    flt.Q.value = 0.5;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.setValueAtTime(v, t + Math.max(attack + 0.01, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    flt.connect(g);
    g.connect(out);
    sendRev(g, opts.rev === undefined ? 0.34 : opts.rev);
    var end = t + dur + release + 0.1;
    notes.forEach(function (m) {
      var f = midiToFreq(m);
      [-6, 6].forEach(function (det) {
        var o = ctx.createOscillator();
        o.type = opts.wave || "sawtooth";
        o.frequency.value = f;
        o.detune.value = det;
        var og = ctx.createGain();
        og.gain.value = 0.5 / notes.length;
        o.connect(og);
        og.connect(flt);
        o.start(t);
        o.stop(end);
      });
    });
  }
  function stab(t, out, notes, dur, opts) {
    opts = opts || {};
    var cutoff = opts.cutoff || 1900;
    var flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.Q.value = 1.2;
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(380, cutoff * 0.32), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.055, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    flt.connect(g);
    g.connect(out);
    sendRev(g, opts.rev === undefined ? 0.22 : opts.rev);
    sendDelay(g, opts.delay === undefined ? 0.1 : opts.delay);
    var end = t + dur + 0.12;
    notes.forEach(function (m) {
      var f = midiToFreq(m);
      [-7, 7].forEach(function (det) {
        var o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.detune.value = det;
        var og = ctx.createGain();
        og.gain.value = 0.5 / notes.length;
        o.connect(og);
        og.connect(flt);
        o.start(t);
        o.stop(end);
      });
    });
  }
  function pluck(t, out, midi, dur, opts) {
    opts = opts || {};
    var f = midiToFreq(midi);
    var flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(opts.cutoff || 2700, t);
    flt.frequency.exponentialRampToValueAtTime(750, t + dur + 0.1);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.06, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    var o = ctx.createOscillator();
    o.type = opts.wave || "triangle";
    o.frequency.value = f;
    var o2 = ctx.createOscillator();
    o2.type = "sawtooth";
    o2.frequency.value = f;
    var g2 = ctx.createGain();
    g2.gain.value = 0.2;
    o.connect(flt);
    o2.connect(g2);
    g2.connect(flt);
    flt.connect(g);
    g.connect(out);
    sendRev(g, opts.rev === undefined ? 0.22 : opts.rev);
    sendDelay(g, opts.delay === undefined ? 0.22 : opts.delay);
    var end = t + dur + 0.16;
    o.start(t); o2.start(t); o.stop(end); o2.stop(end);
  }
  function lead(t, out, midi, dur, opts) {
    opts = opts || {};
    var f = midiToFreq(midi);
    var cutoff = opts.cutoff || 2300;
    var flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.Q.value = 1;
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(600, cutoff * 0.45), t + Math.min(dur, 0.5));
    var g = ctx.createGain();
    var v = opts.vol || 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.02);
    g.gain.setValueAtTime(v * 0.78, t + Math.max(0.035, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    var o = ctx.createOscillator();
    o.type = opts.wave || "sawtooth";
    o.frequency.value = f;
    var o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = f * 1.005;
    var g2 = ctx.createGain();
    g2.gain.value = 0.45;
    o.connect(flt);
    o2.connect(g2);
    g2.connect(flt);
    flt.connect(g);
    g.connect(out);
    sendRev(g, opts.rev === undefined ? 0.28 : opts.rev);
    sendDelay(g, opts.delay === undefined ? 0.26 : opts.delay);
    var end = t + dur + 0.16;
    o.start(t); o2.start(t); o.stop(end); o2.stop(end);
  }
  function bell(t, out, midi, dur, opts) {
    opts = opts || {};
    var f = midiToFreq(midi);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.055, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = f;
    var o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = f * 2.01;
    var g2 = ctx.createGain(); g2.gain.value = 0.26;
    var o3 = ctx.createOscillator(); o3.type = "sine"; o3.frequency.value = f * 3.02;
    var g3 = ctx.createGain(); g3.gain.value = 0.09;
    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    g.connect(out);
    sendRev(g, opts.rev === undefined ? 0.42 : opts.rev);
    sendDelay(g, opts.delay === undefined ? 0.3 : opts.delay);
    var end = t + dur + 0.06;
    o1.start(t); o2.start(t); o3.start(t); o1.stop(end); o2.stop(end); o3.stop(end);
  }

  /* ---------- 曲目编排 ---------- */
  function buildLeadMap(list) {
    var map = {};
    list.forEach(function (n) { map[n.s] = n; });
    return map;
  }

  // 01 Midnight Drive · 118 BPM · A minor (Am7 – Fmaj7 – Cmaj7 – G6)
  var MD = {
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 60, 64, 71], [55, 59, 62, 64]],
    roots: [45, 41, 36, 43],
    bassPat: [0, null, 0, 12, null, 0, 7, 0, 0, null, 0, 12, 7, null, 12, 7],
    arpPat: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2],
    lead: buildLeadMap([
      { s: 0, m: 76, d: 3 }, { s: 4, m: 74, d: 2 }, { s: 6, m: 72, d: 2 }, { s: 10, m: 69, d: 4 },
      { s: 16, m: 72, d: 2 }, { s: 18, m: 76, d: 2 }, { s: 20, m: 77, d: 3 }, { s: 24, m: 76, d: 4 }, { s: 30, m: 72, d: 2 },
      { s: 32, m: 79, d: 3 }, { s: 36, m: 76, d: 2 }, { s: 38, m: 74, d: 2 }, { s: 42, m: 71, d: 4 },
      { s: 48, m: 74, d: 2 }, { s: 50, m: 76, d: 2 }, { s: 52, m: 74, d: 3 }, { s: 56, m: 71, d: 2 }, { s: 60, m: 69, d: 2 }, { s: 62, m: 71, d: 2 }
    ])
  };
  function seqMidnightDrive(s, bar, t, dt, out, phrase) {
    var chord = MD.chords[bar];
    var root = MD.roots[bar];
    if (s % 4 === 0) kick(t, out, 0.95);
    if (s === 4 || s === 12) clap(t, out, 0.34);
    if (s % 4 === 2) hat(t, out, true, 0.125);
    else hat(t, out, false, s % 2 === 0 ? 0.075 : 0.048);
    if (s % 2 === 0) shaker(t, out, 0.04);
    var b = MD.bassPat[s];
    if (b !== null) bass(t, out, root + b, dt * (s === 6 || s === 14 ? 2.3 : 1.45), { cutoff: 780, vol: 0.23, wave: "sawtooth" });
    if (s === 0) pad(t, out, chord, dt * 15.6, { vol: 0.028, cutoff: 1250, attack: 0.24, release: 0.45, wave: "sawtooth", rev: 0.3 });
    if (s === 2 || s === 6 || s === 10 || s === 14) stab(t, out, chord, dt * 1.15, { vol: 0.042, cutoff: 2050, rev: 0.2, delay: 0.12 });
    pluck(t, out, chord[MD.arpPat[s]] + 12, dt * 1.25, { vol: s % 4 === 0 ? 0.058 : 0.042, cutoff: 2600, wave: "triangle", rev: 0.2, delay: 0.2 });
    var ln = MD.lead[s + bar * 16];
    if (ln) lead(t, out, ln.m, dt * ln.d, { vol: 0.05, cutoff: 2350, wave: "sawtooth", rev: 0.3, delay: 0.27 });
    if (bar === 0 && s === 0) crash(t, out, 0.09);
    if (bar === 3 && s === 14) kick(t, out, 0.62);
    if (bar === 3 && (s === 13 || s === 15)) clap(t, out, 0.2);
    if (phrase === 1 && bar === 1 && s === 8) crash(t, out, 0.055);
  }

  // 02 Glass Disco · 124 BPM · D minor (Dm9 – Bbmaj7 – Fmaj7 – Cadd9)
  var GD = {
    chords: [[62, 65, 69, 72, 76], [58, 62, 65, 69], [57, 60, 65, 69], [60, 62, 64, 67]],
    roots: [38, 46, 41, 36],
    bassPat: [0, 0, null, 0, 12, null, 0, null, 0, 7, null, 0, 12, 0, null, 7],
    arpPat: [0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 2, 4, 3, 1],
    lead: buildLeadMap([
      { s: 2, m: 69, d: 2 }, { s: 4, m: 72, d: 2 }, { s: 6, m: 74, d: 4 }, { s: 12, m: 72, d: 2 }, { s: 14, m: 69, d: 2 },
      { s: 16, m: 65, d: 2 }, { s: 18, m: 69, d: 2 }, { s: 20, m: 70, d: 3 }, { s: 24, m: 69, d: 4 }, { s: 30, m: 65, d: 2 },
      { s: 32, m: 69, d: 2 }, { s: 34, m: 72, d: 2 }, { s: 36, m: 76, d: 3 }, { s: 40, m: 72, d: 4 }, { s: 46, m: 69, d: 2 },
      { s: 48, m: 67, d: 2 }, { s: 50, m: 72, d: 2 }, { s: 52, m: 74, d: 4 }, { s: 58, m: 76, d: 4 }, { s: 62, m: 74, d: 2 }
    ])
  };
  function seqGlassDisco(s, bar, t, dt, out, phrase) {
    var chord = GD.chords[bar];
    var root = GD.roots[bar];
    if (s % 4 === 0) kick(t, out, 0.96);
    if (s === 4 || s === 12) clap(t, out, 0.36);
    if (s % 4 === 2) hat(t, out, true, 0.13);
    else hat(t, out, false, s % 2 === 0 ? 0.07 : 0.045);
    shaker(t, out, s % 2 === 0 ? 0.05 : 0.03);
    var b = GD.bassPat[s];
    if (b !== null) bass(t, out, root + b, dt * (s === 3 || s === 11 ? 1.1 : 1.35), { cutoff: 860, vol: 0.24, wave: "sawtooth" });
    if (s === 0) pad(t, out, chord, dt * 15.6, { vol: 0.024, cutoff: 1450, attack: 0.2, release: 0.4, wave: "sawtooth", rev: 0.28 });
    if (s === 0 || s === 3 || s === 6 || s === 10 || s === 13) {
      var cut = phrase === 0 ? 2000 : 2500;
      stab(t, out, chord, dt * (s === 0 ? 1.6 : 1.15), { vol: 0.05, cutoff: cut, rev: 0.22, delay: 0.1 });
    }
    var arpIdx = GD.arpPat[s] % chord.length;
    pluck(t, out, chord[arpIdx] + 12, dt * 1.1, { vol: s % 4 === 0 ? 0.05 : 0.036, cutoff: 3100, wave: "triangle", rev: 0.18, delay: 0.18 });
    var ln = GD.lead[s + bar * 16];
    if (ln) lead(t, out, ln.m, dt * ln.d, { vol: 0.046, cutoff: 2500, wave: "sawtooth", rev: 0.3, delay: 0.26 });
    if (bar === 0 && s === 0) crash(t, out, 0.085);
    if (bar === 3 && s === 14) kick(t, out, 0.6);
    if (bar === 3 && (s === 13 || s === 15)) clap(t, out, 0.2);
    if (phrase === 1 && bar === 2 && s === 8) crash(t, out, 0.05);
  }

  // 03 Afterglow · 104 BPM · C major (Fmaj7 – G6 – Am7 – Em7)
  var AG = {
    chords: [[53, 57, 60, 64], [55, 59, 62, 64], [57, 60, 64, 67], [52, 55, 59, 62]],
    roots: [41, 43, 45, 40],
    bassPat: [0, null, null, 0, null, null, 7, null, 0, null, null, 0, null, 12, null, 7],
    arpPat: [0, 1, 2, 3, 2, 1, 2, 1],
    bell: buildLeadMap([
      { s: 0, m: 76, d: 4 }, { s: 6, m: 79, d: 4 }, { s: 12, m: 77, d: 4 },
      { s: 16, m: 74, d: 4 }, { s: 22, m: 76, d: 4 }, { s: 28, m: 79, d: 6 },
      { s: 32, m: 81, d: 4 }, { s: 38, m: 79, d: 4 }, { s: 44, m: 76, d: 4 },
      { s: 48, m: 74, d: 4 }, { s: 54, m: 71, d: 4 }, { s: 60, m: 74, d: 6 }
    ])
  };
  function seqAfterglow(s, bar, t, dt, out, phrase) {
    var chord = AG.chords[bar];
    var root = AG.roots[bar];
    if (s % 4 === 0) kick(t, out, 0.62);
    if (s === 4 || s === 12) rim(t, out, 0.25);
    if (s % 2 === 0) hat(t, out, false, 0.055);
    if (s === 6 || s === 14) hat(t, out, true, 0.085);
    shaker(t, out, s % 2 === 0 ? 0.036 : 0.024);
    var b = AG.bassPat[s];
    if (b !== null) bass(t, out, root + b, dt * 2.4, { cutoff: 540, vol: 0.24, wave: "triangle" });
    if (s === 0) pad(t, out, chord, dt * 15.8, { vol: 0.042, cutoff: 1500, attack: 0.42, release: 0.7, wave: "triangle", rev: 0.4 });
    if (s % 2 === 0) {
      var arpIdx = AG.arpPat[s / 2] % chord.length;
      pluck(t, out, chord[arpIdx] + 12, dt * 2.1, { vol: s % 4 === 0 ? 0.045 : 0.034, cutoff: 2500, wave: "triangle", rev: 0.3, delay: 0.3 });
    }
    var bl = AG.bell[s + bar * 16];
    if (bl) bell(t, out, bl.m, dt * bl.d * 1.5, { vol: 0.062, rev: 0.46, delay: 0.32 });
    if (bar === 0 && s === 0) crash(t, out, 0.05);
    if (bar === 2 && s === 0 && phrase === 1) bell(t, out, 88, dt * 7, { vol: 0.032, rev: 0.5, delay: 0.4 });
  }

  var TRACK_FNS = [seqMidnightDrive, seqGlassDisco, seqAfterglow];

  function emitMusic() {
    document.dispatchEvent(new CustomEvent("ln:music", {
      detail: {
        index: currentTrack,
        playing: playing,
        pending: pendingResume,
        wantPlaying: wantPlaying,
        volume: volume,
        track: TRACK_DEFS[currentTrack]
      }
    }));
  }
  function saveMusic() {
    storage.set(MUSIC_KEY, { index: currentTrack, playing: wantPlaying, volume: volume, started: everPlayed || playing });
  }

  function fadeSession(oldSession) {
    if (!ctx || !oldSession) return;
    try {
      oldSession.gain.cancelScheduledValues(ctx.currentTime);
      oldSession.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.045);
    } catch (err) { /* ignore */ }
    setTimeout(function () {
      try { oldSession.disconnect(); } catch (err) { /* ignore */ }
    }, 700);
  }

  function scheduler() {
    if (!ctx || !playing) return;
    if (nextTime < ctx.currentTime - 0.15) nextTime = ctx.currentTime + 0.06;
    var guard = 0;
    while (nextTime < ctx.currentTime + 0.12 && guard < 16) {
      var s = step % 16;
      var bar = Math.floor(step / 16) % 4;
      var phrase = Math.floor(step / 64) % 2;
      try { TRACK_FNS[currentTrack](s, bar, nextTime, stepDur, session, phrase); } catch (err) { /* ignore single voice error */ }
      step++;
      nextTime += stepDur;
      guard++;
    }
  }

  function startScheduler(resetStep) {
    if (!ctx) return;
    if (resetStep) step = 0;
    stepDur = 60 / TRACK_DEFS[currentTrack].bpm / 4;
    if (delayNode) {
      try { delayNode.delayTime.setTargetAtTime(stepDur * 3, ctx.currentTime, 0.06); } catch (err) { /* ignore */ }
    }
    if (session) fadeSession(session);
    session = ctx.createGain();
    session.gain.value = 1;
    session.connect(musicBus);
    nextTime = ctx.currentTime + 0.08;
    clearInterval(schedTimer);
    schedTimer = setInterval(scheduler, 25);
    scheduler();
  }

  function stopScheduler() {
    clearInterval(schedTimer);
    schedTimer = null;
    if (session) {
      fadeSession(session);
      session = null;
    }
  }

  function startPlaying() {
    if (!ctx) return;
    playing = true;
    pendingResume = false;
    everPlayed = true;
    wantPlaying = true;
    startScheduler(false);
    saveMusic();
    emitMusic();
  }

  function userPlay(index) {
    var c = ensureCtx();
    if (!c) return false;
    if (c.state === "suspended") { try { c.resume(); } catch (err) { /* ignore */ } }
    if (typeof index === "number" && index >= 0 && index < TRACK_DEFS.length) {
      if (index !== currentTrack) {
        currentTrack = index;
        step = 0;
        playing = true;
        pendingResume = false;
        everPlayed = true;
        wantPlaying = true;
        startScheduler(true);
        saveMusic();
        emitMusic();
        return true;
      }
    }
    if (!playing) {
      startPlaying();
    } else {
      emitMusic();
    }
    return true;
  }

  function userPause() {
    playing = false;
    pendingResume = false;
    wantPlaying = false;
    stopScheduler();
    saveMusic();
    emitMusic();
  }

  function userToggle() {
    if (playing) userPause();
    else userPlay(currentTrack);
  }

  function userNext() {
    userPlay((currentTrack + 1) % TRACK_DEFS.length);
  }

  function setVolume(v) {
    volume = clamp(Number(v) / 100, 0, 1);
    if (ctx && master) {
      try { master.gain.setTargetAtTime(volume * 0.9, ctx.currentTime, 0.04); } catch (err) { master.gain.value = volume * 0.9; }
    }
    saveMusic();
    emitMusic();
  }

  function attemptAutoResume() {
    if (!wantPlaying) return;
    var c = ensureCtx();
    if (!c) return;
    pendingResume = true;
    emitMusic();
    var finish = function () {
      if (!wantPlaying || playing) return;
      if (ctx && ctx.state === "running") {
        playing = true;
        pendingResume = false;
        everPlayed = true;
        startScheduler(false);
        saveMusic();
        emitMusic();
      }
    };
    try {
      c.resume().then(finish).catch(function () { /* wait for gesture */ });
    } catch (err) { /* ignore */ }
    setTimeout(finish, 220);
    var unlock = function () {
      if (!wantPlaying || playing) return;
      var c2 = ensureCtx();
      if (!c2) return;
      try { c2.resume().then(finish).catch(function () {}); } catch (err) { /* ignore */ }
    };
    document.addEventListener("pointerdown", unlock, { capture: true });
    document.addEventListener("keydown", unlock, { capture: true });
    document.addEventListener("touchstart", unlock, { capture: true, passive: true });
  }

  /* ---------- 音效 SFX ---------- */
  function sfxReady() {
    var c = ensureCtx();
    if (!c) return null;
    if (c.state === "suspended") { try { c.resume(); } catch (err) { /* ignore */ } }
    return c;
  }
  function sfxTone(freq, dur, vol, type, when, dest) {
    if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  var SFX = {
    click: function () {
      var c = sfxReady(); if (!c) return;
      sfxTone(720, 0.05, 0.05, "sine");
    },
    tick: function () {
      var c = sfxReady(); if (!c) return;
      sfxTone(1280, 0.03, 0.055, "square");
    },
    pop: function () {
      var c = sfxReady(); if (!c) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(480, t);
      o.frequency.exponentialRampToValueAtTime(920, t + 0.08);
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.2);
    },
    win: function () {
      var c = sfxReady(); if (!c) return;
      [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) {
        if (!ctx) return;
        var t = ctx.currentTime + i * 0.09;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.11 - i * 0.012, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        [1, 2.01].forEach(function (mult, k) {
          var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * mult;
          var og = ctx.createGain(); og.gain.value = k === 0 ? 1 : 0.22;
          o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.15);
        });
        g.connect(sfxBus);
        sendRev(g, 0.4);
      });
    },
    whoosh: function () {
      var c = sfxReady(); if (!c) return;
      try {
        var t = ctx.currentTime;
        var s = noiseSource();
        var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.3;
        bp.frequency.setValueAtTime(320, t);
        bp.frequency.exponentialRampToValueAtTime(1700, t + 0.5);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.055, t + 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
        s.connect(bp); bp.connect(g); g.connect(sfxBus); sendRev(g, 0.12);
        s.start(t); s.stop(t + 0.62);
      } catch (err) { /* ignore */ }
    },
    boom: function (scale) {
      var c = sfxReady(); if (!c) return;
      scale = scale || 1;
      var now = performance.now();
      SFX._booms = (SFX._booms || []).filter(function (t) { return now - t < 110; });
      if (SFX._booms.length >= 2) return;
      SFX._booms.push(now);
      try {
        var t = ctx.currentTime;
        var o = ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(98, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.36);
        var og = ctx.createGain();
        og.gain.setValueAtTime(0.16 * scale, t);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
        o.connect(og); og.connect(sfxBus); o.start(t); o.stop(t + 0.6);
        var s = noiseSource();
        var lp = ctx.createBiquadFilter(); lp.type = "lowpass";
        lp.frequency.setValueAtTime(1700, t);
        lp.frequency.exponentialRampToValueAtTime(230, t + 0.5);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.1 * scale, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
        s.connect(lp); lp.connect(g); g.connect(sfxBus); sendRev(g, 0.2);
        s.start(t); s.stop(t + 0.8);
      } catch (err) { /* ignore */ }
    }
  };
  LN.sfx = SFX;
  LN.music = {
    tracks: TRACK_DEFS,
    play: userPlay,
    pause: userPause,
    toggle: userToggle,
    next: userNext,
    select: userPlay,
    setVolume: setVolume,
    getState: function () {
      return { index: currentTrack, playing: playing, pending: pendingResume, wantPlaying: wantPlaying, volume: volume, track: TRACK_DEFS[currentTrack] };
    }
  };

  /* ======================================================================
     音乐播放器 Dock + 移动菜单 + 弹层节点
     ====================================================================== */
  var dock = null;
  var playlistEl = null;
  var musicToggleBtn = null;
  var musicInfoBtn = null;
  var musicTitleEl = null;
  var musicStateEl = null;
  var musicCountEl = null;
  var musicNextBtn = null;
  var musicVolumeEl = null;
  var playlistOpen = false;

  function trackRowHTML(t, i) {
    return '<button class="playlist-item" type="button" data-track="' + i + '">' +
      '<span class="playlist-item__no">0' + (i + 1) + '</span>' +
      '<span class="playlist-item__main"><strong>' + t.name + '</strong><small>' + t.bpm + ' BPM · ' + t.style + '</small></span>' +
      '<span class="playlist-item__eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</button>';
  }

  function buildDock() {
    dock = document.createElement("div");
    dock.className = "music-dock";
    dock.id = "musicDock";
    dock.dataset.state = "idle";
    dock.innerHTML =
      '<div class="music-dock__list" id="playlist" aria-label="今晚歌单">' +
        '<div class="playlist-head"><span>LAST NIGHT RADIO</span><small>3 首原创 BGM · 实时合成</small></div>' +
        TRACK_DEFS.map(trackRowHTML).join("") +
      '</div>' +
      '<button class="music-btn music-btn--play" id="musicToggle" type="button" aria-label="播放背景音乐" aria-pressed="false">' +
        '<svg class="ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>' +
        '<svg class="ico-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>' +
      '</button>' +
      '<button class="music-info" id="musicInfo" type="button" aria-label="展开歌单" aria-expanded="false">' +
        '<span class="music-info__eyebrow"><i class="music-info__dot" aria-hidden="true"></i><span id="musicStateLabel">BGM OFF · 点击播放</span></span>' +
        '<span class="music-info__title" id="musicTitle">Midnight Drive</span>' +
      '</button>' +
      '<div class="music-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<span class="music-count" id="musicCount">01 / 03</span>' +
      '<button class="music-btn music-btn--ghost" id="musicNext" type="button" aria-label="下一首">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5 14 12l-8 6.5v-13ZM16 5.5h2v13h-2z" fill="currentColor"/></svg>' +
      '</button>' +
      '<label class="music-volume" aria-label="音量">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Z" fill="currentColor"/></svg>' +
        '<input type="range" id="musicVolume" min="0" max="100" step="1" value="' + Math.round(volume * 100) + '" aria-label="背景音乐音量">' +
      '</label>';
    document.body.appendChild(dock);

    playlistEl = $("#playlist", dock);
    musicToggleBtn = $("#musicToggle", dock);
    musicInfoBtn = $("#musicInfo", dock);
    musicTitleEl = $("#musicTitle", dock);
    musicStateEl = $("#musicStateLabel", dock);
    musicCountEl = $("#musicCount", dock);
    musicNextBtn = $("#musicNext", dock);
    musicVolumeEl = $("#musicVolume", dock);

    musicToggleBtn.addEventListener("click", function () { SFX.click(); userToggle(); });
    musicNextBtn.addEventListener("click", function () { SFX.click(); userNext(); });
    musicInfoBtn.addEventListener("click", function (e) { e.stopPropagation(); togglePlaylist(); });
    musicVolumeEl.addEventListener("input", function () { setVolume(musicVolumeEl.value); });
    $$(".playlist-item", dock).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-track"));
        SFX.click();
        userPlay(idx);
      });
    });
    document.addEventListener("click", function (e) {
      if (playlistOpen && dock && !dock.contains(e.target)) togglePlaylist(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && playlistOpen) togglePlaylist(false);
    });
    renderDock();
  }

  function togglePlaylist(force) {
    if (!playlistEl || !musicInfoBtn) return;
    playlistOpen = force === undefined ? !playlistOpen : !!force;
    playlistEl.classList.toggle("is-open", playlistOpen);
    musicInfoBtn.setAttribute("aria-expanded", String(playlistOpen));
    dock.classList.toggle("is-list-open", playlistOpen);
    document.body.classList.toggle("playlist-open", playlistOpen);
  }

  function renderDock() {
    if (!dock) return;
    var state = playing ? "playing" : (pendingResume ? "pending" : "idle");
    dock.dataset.state = state;
    var track = TRACK_DEFS[currentTrack];
    if (musicTitleEl) musicTitleEl.textContent = track.name;
    if (musicCountEl) musicCountEl.textContent = "0" + (currentTrack + 1) + " / 0" + TRACK_DEFS.length;
    if (musicStateEl) {
      musicStateEl.textContent = playing ? "NOW PLAYING" : (pendingResume ? "点击继续播放" : (everPlayed ? "PAUSED · 点击继续" : "BGM OFF · 点击播放"));
    }
    if (musicToggleBtn) {
      musicToggleBtn.setAttribute("aria-pressed", String(playing));
      musicToggleBtn.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
    }
    if (musicVolumeEl && document.activeElement !== musicVolumeEl) {
      musicVolumeEl.value = String(Math.round(volume * 100));
    }
    $$(".playlist-item", dock).forEach(function (btn) {
      var idx = Number(btn.getAttribute("data-track"));
      btn.classList.toggle("is-active", idx === currentTrack);
      btn.classList.toggle("is-playing", idx === currentTrack && playing);
      btn.setAttribute("aria-current", idx === currentTrack ? "true" : "false");
    });
  }

  document.addEventListener("ln:music", renderDock);

  function buildMobileMenu() {
    var nav = $(".main-nav");
    if (!nav) return;
    var links = $$("a", nav).map(function (a) {
      return '<a class="mobile-menu__link' + (a.classList.contains("is-active") ? " is-active" : "") + '" href="' + a.getAttribute("href") + '"><span class="mobile-menu__no">0' + ($$("a", nav).indexOf(a) + 1) + '</span><span>' + a.textContent + '</span><span class="mobile-menu__arrow" aria-hidden="true">↗</span></a>';
    }).join("");
    var menu = document.createElement("div");
    menu.className = "mobile-menu";
    menu.id = "mobileMenu";
    menu.setAttribute("aria-hidden", "true");
    menu.innerHTML =
      '<div class="mobile-menu__inner">' +
        '<nav class="mobile-menu__nav" aria-label="移动端导航">' + links + '</nav>' +
        '<div class="mobile-menu__foot"><span>LAST NIGHT 2027</span><span>2026.12.31 · SEE YOU AT MIDNIGHT</span></div>' +
      '</div>';
    document.body.appendChild(menu);
    var btn = $("#menuBtn");
    var setOpen = function (open) {
      document.body.classList.toggle("menu-open", open);
      document.body.classList.toggle("no-scroll", open);
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      if (btn) {
        btn.setAttribute("aria-expanded", String(open));
        btn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
      }
    };
    if (btn) btn.addEventListener("click", function () { SFX.click(); setOpen(!document.body.classList.contains("menu-open")); });
    $$(".mobile-menu__link", menu).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) setOpen(false);
    });
  }

  function buildOverlays() {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.id = "toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);

    confettiLayer = document.createElement("div");
    confettiLayer.className = "confetti-layer";
    confettiLayer.id = "confettiLayer";
    confettiLayer.setAttribute("aria-hidden", "true");
    document.body.appendChild(confettiLayer);
  }

  /* ======================================================================
     头部滚动 / 进度条 / 出现动画 / 倒计时
     ====================================================================== */
  function initHeader() {
    var header = $("#siteHeader");
    var progress = $("#scrollProgress");
    var onScroll = function () {
      var y = window.pageYOffset || doc.scrollTop || 0;
      if (header) header.classList.toggle("is-scrolled", y > 18);
      if (progress) {
        var max = doc.scrollHeight - window.innerHeight;
        progress.style.width = (max > 0 ? clamp(y / max, 0, 1) * 100 : 0).toFixed(2) + "%";
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initReveal() {
    var els = $$(".reveal");
    if ("IntersectionObserver" in window && !reducedMotion) {
      var io = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(function (el) { el.classList.add("is-visible"); });
    }
    // 首屏标题遮罩入场
    var lines = $$(".hero__title .line");
    if (lines.length) {
      window.requestAnimationFrame(function () {
        lines.forEach(function (line, i) {
          setTimeout(function () { line.classList.add("is-in"); }, 100 + i * 110);
        });
      });
    }
  }

  var TARGET = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  var YEAR_START = new Date(2026, 0, 1, 0, 0, 0, 0).getTime();

  function initCountdown() {
    var els = {
      days: $("#cdDays"), hours: $("#cdHours"), minutes: $("#cdMinutes"), seconds: $("#cdSeconds"),
      label: $("#clockLabel"), note: $("#clockNote"), progressLabel: $("#progressLabel"),
      progressText: $("#yearProgressText"), progressBar: $("#yearProgressBar"), progress: $("#yearProgress"),
      countdown: $("#countdown"), body: document.body
    };
    if (!els.days) return;
    var last = { d: "", h: "", m: "", s: "" };
    var applied = false;

    function applyNewYear() {
      if (applied) return;
      applied = true;
      els.body.classList.add("is-newyear");
      if (els.label) els.label.textContent = "2027 IS LIVE";
      if (els.note) els.note.textContent = "2027 已上线，派对继续。";
      if (els.progressLabel) els.progressLabel.textContent = "2026 → 2027";
      if (els.progressBar) els.progressBar.style.width = "100%";
      if (els.progressText) els.progressText.textContent = "100.00%";
      if (els.progress) els.progress.setAttribute("aria-valuenow", "100");
      document.dispatchEvent(new CustomEvent("ln:newyear"));
    }

    function setNum(el, key, val) {
      if (last[key] !== val) { last[key] = val; el.textContent = val; }
    }

    function tick() {
      var now = Date.now();
      var remaining = TARGET - now;
      var isPast = remaining <= 0;
      var totalSec = Math.max(0, Math.ceil(remaining / 1000));
      var d = Math.floor(totalSec / 86400);
      var h = Math.floor(totalSec / 3600) % 24;
      var m = Math.floor(totalSec / 60) % 60;
      var s = totalSec % 60;
      var prevS = last.s;
      setNum(els.days, "d", d < 100 ? pad2(d) : String(d));
      setNum(els.hours, "h", pad2(h));
      setNum(els.minutes, "m", pad2(m));
      setNum(els.seconds, "s", pad2(s));
      if (!reducedMotion && prevS !== "" && prevS !== last.s && !isPast) {
        els.seconds.classList.remove("is-ticking");
        void els.seconds.offsetWidth;
        els.seconds.classList.add("is-ticking");
      }
      if (els.countdown) {
        els.countdown.setAttribute("aria-label", isPast ? "2027 年已经到来" : "距离 2027 年还有 " + d + " 天 " + h + " 小时 " + m + " 分 " + s + " 秒");
      }
      if (isPast) {
        applyNewYear();
      } else {
        var pct = clamp(((now - YEAR_START) / (TARGET - YEAR_START)) * 100, 0, 100);
        var shown = Math.min(pct, 99.99);
        if (els.progressBar) els.progressBar.style.width = shown.toFixed(2) + "%";
        if (els.progressText) els.progressText.textContent = shown.toFixed(2) + "%";
        if (els.progress) els.progress.setAttribute("aria-valuenow", String(Math.min(100, Math.round(pct))));
      }
    }
    tick();
    setInterval(tick, 250);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  }

  function initMidnightWatch() {
    var initialPast = Date.now() >= TARGET;
    if (initialPast) return;
    var fired = false;
    var timer = setInterval(function () {
      if (fired) return;
      if (Date.now() >= TARGET) {
        fired = true;
        clearInterval(timer);
        document.dispatchEvent(new CustomEvent("ln:midnight"));
        if (document.body.getAttribute("data-page") !== "home") {
          showToast("2027 已到来 · 新年快乐", 4200);
          burstConfetti(window.innerWidth / 2, window.innerHeight * 0.35, { count: reducedMotion ? 16 : 46, spread: 340 });
          SFX.win();
        }
      }
    }, 250);
  }

  /* ======================================================================
     启动
     ====================================================================== */
  function init() {
    buildOverlays();
    buildDock();
    buildMobileMenu();
    initHeader();
    initReveal();
    initCountdown();
    initMidnightWatch();
    attemptAutoResume();
    LN.ready = true;
    document.dispatchEvent(new CustomEvent("ln:ready"));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
