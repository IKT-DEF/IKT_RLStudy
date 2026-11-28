/* IKT 载入动画 v2
   入口 → 权限校验 → 标志描边 → 身份确认 → 扫描索引 → 欢迎 → 合拢退场
   · 每个浏览器会话只播放一次；网址带 ?intro 强制重播；“跳过”或 Esc 随时结束。
   · 音效全部由 Web Audio 实时合成（无外部音频文件），右上角可开关，选择会记住。 */
(function () {
  'use strict';
  var KEY = 'ikt-boot-seen', SKEY = 'ikt-boot-sound';
  var force = /[?&]intro\b/.test(location.search), seen = false, soundOn = true;
  try { seen = sessionStorage.getItem(KEY) === '1'; soundOn = localStorage.getItem(SKEY) !== 'off'; } catch (e) {}
  if (seen && !force) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 原创合成音效 ================= */
  var A = null;
  function audioInit() {
    if (A || !soundOn) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      var c = new AC(), out = c.createDynamicsCompressor(), master = c.createGain();
      master.gain.value = 0.55; master.connect(out); out.connect(c.destination);
      var len = c.sampleRate * 1.5, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var dl = c.createDelay(); dl.delayTime.value = 0.19; var fb = c.createGain(); fb.gain.value = 0.32; var wet = c.createGain(); wet.gain.value = 0.35;
      dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
      A = { c: c, m: master, noise: nb, echo: dl, hum: null };
    } catch (e) { A = null; }
  }
  function env(g, t, a, peak, r) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r); }
  function tone(type, f, a, peak, r, when, to, echo) {
    if (!A || !soundOn) return; var c = A.c, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + r);
    env(g, t, a, peak, r); o.connect(g); g.connect(A.m); if (echo) g.connect(A.echo); o.start(t); o.stop(t + a + r + 0.05);
  }
  function noise(f0, f1, a, peak, r, q, when) {
    if (!A || !soundOn) return; var c = A.c, t = c.currentTime + (when || 0), s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; bp.type = 'bandpass'; bp.Q.value = q || 1.2; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + a + r);
    env(g, t, a, peak, r); s.connect(bp); bp.connect(g); g.connect(A.m); s.start(t); s.stop(t + a + r + 0.05);
  }
  var lastTick = 0;
  var S = {
    hum: function () {            // 开机低频底噪
      if (!A || !soundOn || A.hum) return; var c = A.c, t = c.currentTime, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 1.6);
      var os = [55, 82.4, 110.3].map(function (f, k) { var o = c.createOscillator(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = f; o.connect(lp); o.start(t); return o; });
      var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.35; lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t);
      lp.connect(g); g.connect(A.m); A.hum = { g: g, os: os.concat([lfo]) };
    },
    humOff: function (dur) { if (!A || !A.hum) return; var t = A.c.currentTime, h = A.hum; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value || 0.05, t); h.g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.8)); h.os.forEach(function (o) { o.stop(t + (dur || 0.8) + 0.1); }); A.hum = null; },
    tick: function () { var n = performance.now(); if (n - lastTick < 38) return; lastTick = n; tone('square', 2200 + Math.random() * 900, 0.002, 0.025, 0.03); },
    enter: function () { tone('sine', 220, 0.01, 0.2, 0.5, 0, 440); noise(400, 4000, 0.05, 0.05, 0.5, 0.8); },
    grant: function () { tone('sine', 987.8, 0.005, 0.13, 0.5, 0, 0, true); tone('sine', 1318.5, 0.005, 0.11, 0.8, 0.11, 0, true); tone('triangle', 659.3, 0.01, 0.05, 0.9, 0.11); },
    sweep: function () { noise(220, 3200, 0.5, 0.06, 0.9, 1.6); tone('sine', 196, 0.4, 0.05, 0.9, 0, 392); },
    pop: function () { tone('sine', 1500, 0.002, 0.09, 0.12, 0, 900); },
    ping: function () { tone('sine', 1760, 0.003, 0.06, 0.35, 0, 0, true); },
    chord: function () { [220, 277.2, 329.6, 440].forEach(function (f, k) { tone('triangle', f, 0.35, 0.045, 2.2, k * 0.05); tone('sine', f * 2, 0.4, 0.015, 1.8, k * 0.05); }); },
    close: function () { tone('sine', 120, 0.01, 0.22, 0.45, 0, 42); noise(3000, 300, 0.02, 0.06, 0.55, 0.7); }
  };

  /* ================= 画面 ================= */
  var SECN = (function () {
    if (/guide(?:\.html)?\/?$/.test(location.pathname)) { var g = (location.search.match(/[?&]g=([a-z0-9]+)/) || [])[1] || 'hr'; return /^ai/.test(g) ? '科学考察科' : g === 'law' ? '防卫科' : g === 'hr' ? '人力资源考察科' : '商务科'; }
    var m = location.pathname.match(/(algo|c51|stm32|pcb|clang|python|web|linalg)(?:\.html)?\/?$/); return !m ? '总辖构件科' : /algo|clang|python/.test(m[1]) ? '结构科' : m[1] === 'linalg' ? '源石技艺应用科' : '工程科'; })();
  var uid = 0;
  var chars = function (t, cls) { var i = 0; return t.split('').map(function (ch) { return '<span class="ch' + (cls ? ' ' + cls : '') + '" style="--i:' + (i++) + '">' + (ch === ' ' ? ' ' : ch) + '</span>'; }).join(''); };
  function logo(label, prep) {
    var id = 'bkm' + (++uid), P = 'M552 266 L409.5219 134.4781 A186 186 0 1 0 409.5219 397.5219 L552 266 L695.4781 134.4781 A186 186 0 1 1 695.4781 397.5219 L552 266 Z';
    var lab = label ? '<small>' + label.split('').map(function (c, k) { return '<span style="--i:' + k + '">' + c + '</span>'; }).join('') + '</small>' : '';
    return '<div class="bk-mark"><svg class="bk-logo' + (prep ? ' prep' : '') + '" viewBox="40 20 1020 500" aria-hidden="true"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="800"><rect x="-100" y="-100" width="1300" height="800" fill="#000"/><path class="mk" d="' + P + '"/></mask></defs>' +
      '<path class="ghost" d="' + P + '"/><path class="ring" d="' + P + '" mask="url(#' + id + ')"/><path class="sign s1" d="M217 240h159v51H217z M272 185h51v159h-51z"/><path class="sign s2" d="M747 242h144v51H747z"/></svg>' + lab + '</div>';
  }
  var ticks = ''; for (var k = 0; k < 72; k++) { var a = k * 5 * Math.PI / 180, big = k % 6 === 0, r1 = big ? 138 : 142; ticks += '<line' + (big ? ' class="big"' : '') + ' x1="' + (160 + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (160 - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (160 + 147 * Math.sin(a)).toFixed(1) + '" y2="' + (160 - 147 * Math.cos(a)).toFixed(1) + '"/>'; }

  var root = document.createElement('div');
  root.id = 'ikt-boot'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '站点载入');
  root.innerHTML =
    '<svg class="bk-deco" viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true"><path d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"/><path class="d2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"/><circle class="d3" cx="1450" cy="648" r="346"/><circle class="d4 thin" cx="1450" cy="648" r="372"/></svg>' +
    '<div class="bk-vig"></div><i class="bk-corner tl"></i><i class="bk-corner tr"></i><i class="bk-corner bl"></i><i class="bk-corner br"></i>' +
    '<div class="bk-gate">' + logo('RHINE·LAB') +
      '<p class="bk-status" aria-live="polite"><span>LOADING</span><b>0%</b></p><div class="bk-bar"><i></i></div>' +
      '<button class="bk-enter" type="button">点击进入<span>→</span></button>' +
      '<button class="bk-quiet" type="button">关闭声音并进入</button><p class="bk-hint">轻触屏幕或按 Enter 开始</p></div>' +
    '<div class="bk-stage" aria-hidden="true">' +
      '<div class="bk-check"><p class="bk-type"></p><p class="bk-verify"><span>VERIFY</span><i></i></p></div>' +
      '<div class="bk-center">' + logo('RHINE·LAB', true) + '</div>' +
      '<p class="bk-id"></p>' +
      '<div class="bk-brand"><h2>' + chars('IKT') + '</h2><p>' + chars('I-KNOWLEDGE-TRACE') + '</p><p class="os">' + chars('LEARNING ') + '<b>' + chars('OS') + '</b></p></div>' +
      '<div class="bk-scan"><div class="bk-sweep"></div><svg viewBox="0 0 320 320">' +
        '<g class="spin-r ticks">' + ticks + '</g><circle class="o draw" cx="160" cy="160" r="150"/><circle class="o dash" cx="160" cy="160" r="124"/>' +
        '<g class="spin"><circle class="hot" cx="160" cy="36" r="4.2"/><circle class="hot" cx="160" cy="284" r="4.2"/></g>' +
        '<circle class="o draw l2" cx="160" cy="160" r="56"/><g class="spin-s"><circle class="o dash" cx="160" cy="160" r="76"/><rect x="157" y="81" width="6" height="6" fill="#292a25"/></g>' +
        '<circle class="sat" cx="78" cy="160" r="17"/><circle class="sat" cx="242" cy="160" r="17"/><path class="o draw l3" d="M95 160H104M216 160H225"/>' +
        '<g class="core"><circle cx="160" cy="160" r="5.5"/><circle cx="144" cy="150" r="2.1"/><circle cx="176" cy="150" r="2.1"/><circle cx="142" cy="168" r="2.1"/><circle cx="178" cy="168" r="2.1"/><circle cx="160" cy="140" r="2.1"/><circle cx="160" cy="180" r="2.1"/></g></svg></div>' +
      '<p class="bk-scan-label"><span class="lbl"></span><b>0%</b></p>' +
      '<div class="bk-welcome"><span class="l1">' + chars('WELCOME TO') + '</span><span class="l2"><span>' + chars('I-KNOWLEDGE-TRACE') + '</span><small>' + SECN + '</small></span><span class="l3">' + chars('LEARNING DATABASE') + '</span>' + logo('') + '</div>' +
      '<p class="bk-foot"><span>' + chars('POWERED BY ') + '<b>' + chars('RHINE LAB') + '</b></span><i></i><em>莱茵生命 · IKT 学习站</em></p>' +
    '</div>' +
    '<div class="bk-hud"><span class="bk-clock"></span><button class="bk-sound" type="button" aria-label="开关声音"><span class="bk-eq"><i></i><i></i><i></i><i></i></span><span class="st"></span></button></div>' +
    '<i class="bk-seam"></i><button class="bk-skip" type="button">跳过<span>→</span></button>';

  var html = document.documentElement;
  html.classList.add('boot-lock');
  (document.body || html).appendChild(root);
  var $ = function (s) { return root.querySelector(s); };
  [].forEach.call(root.querySelectorAll('.bk-deco path, .bk-deco circle'), function (p) { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2); } catch (e) { p.style.setProperty('--len', 4000); } });
  var bar = $('.bk-bar i'), pctEl = $('.bk-status b'), stLbl = $('.bk-status span'), snd = $('.bk-sound');
  var timers = [], done = false, started = false, ready = false;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function setSoundUI() { snd.classList.toggle('off', !soundOn); $('.bk-sound .st').textContent = soundOn ? 'SOUND ON' : 'SOUND OFF'; }
  setSoundUI();
  var clock = $('.bk-clock'), d0 = new Date();
  clock.textContent = 'IKT 3.0 · ' + d0.getFullYear() + '.' + String(d0.getMonth() + 1).padStart(2, '0') + '.' + String(d0.getDate()).padStart(2, '0');

  /* 载入进度：真实等待 load，等待期间缓慢逼近 90% */
  var pct = 0, loaded = document.readyState === 'complete';
  var prog = setInterval(function () {
    var target = loaded ? 100 : 90;
    pct = Math.min(target, pct + Math.max(0.6, (target - pct) * (loaded ? 0.3 : 0.06)));
    bar.style.width = pct + '%'; pctEl.textContent = Math.round(pct) + '%';
    if (pct >= 100) { clearInterval(prog); setReady(); }
  }, 50);
  window.addEventListener('load', function () { loaded = true; });
  later(function () { loaded = true; }, 6000);
  function setReady() { if (ready) return; ready = true; stLbl.textContent = 'INTERNAL DATABASE / READY'; pctEl.textContent = ''; root.classList.add('ready'); }

  /* 乱码解码式打字 */
  var GLYPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/*+<>';
  function decode(el, text, dur, cb, pre) {
    var t0 = performance.now(), n = text.length, shown = -1;
    (function frame(now) {
      if (done) return;
      var p = Math.min(1, (now - t0) / dur), k = Math.floor(p * n), s = '';
      for (var i = 0; i < n; i++) s += i < k || text[i] === ' ' ? text[i] : i < k + 4 ? GLYPH[(Math.random() * GLYPH.length) | 0] : '';
      el.innerHTML = (pre || '') + s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; });
      if (k !== shown) { shown = k; S.tick(); }
      if (p < 1) requestAnimationFrame(frame); else if (cb) cb();
    })(t0);
  }
  function count(el, ms, every) {
    var t0 = performance.now(), last = 0;
    (function f(now) { if (done) return; var p = Math.min(1, (now - t0) / ms), v = Math.round(100 * (1 - Math.pow(1 - p, 2))); el.textContent = v + '%'; if (every && v - last >= every) { last = v; S.ping(); } if (p < 1) requestAnimationFrame(f); })(t0);
  }

  function start(quiet) {
    if (started || !ready) return; started = true;
    if (quiet) { soundOn = false; try { localStorage.setItem(SKEY, 'off'); localStorage.setItem('ikt-music', 'off'); } catch (e) {} setSoundUI(); }
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    audioInit(); S.enter(); S.hum();
    root.classList.add('run');
    if (reduce) { later(finish, 400); return; }
    var t = $('.bk-type');
    later(function () {
      root.classList.add('p1');
      decode(t, 'ACCESS PERMISSION REQUIRED', 900, function () {
        root.classList.add('p1b');
        later(function () { t.classList.add('ok'); decode(t, 'ACCESS PERMISSION GRANTED', 420, S.grant); }, 950);
      }, '<span class="q">&gt; </span>');
    }, 420);
    later(function () { root.classList.remove('p1'); }, 3150);
    later(function () { root.classList.add('p2'); var L = $('.bk-center .bk-logo'); L.classList.remove('prep'); L.classList.add('draw'); S.sweep(); later(S.pop, 1200); later(S.pop, 1360); }, 3450);
    later(function () {
      root.classList.add('p3'); $('.bk-brand').classList.add('on'); $('.bk-foot').classList.add('on');
      later(function () { decode($('.bk-id'), 'ID CONFIRMED : LEARNER', 600); }, 500);
    }, 5250);
    // 每一幕先让上一幕完全退场，再让下一幕进场，避免两层画面叠在一起
    later(function () { root.classList.add('p4'); }, 6900);
    later(function () { S.ping(); decode($('.bk-scan-label .lbl'), 'INDEXING KNOWLEDGE MAP', 700); count($('.bk-scan-label b'), 1400, 25); }, 7300);
    later(function () { root.classList.add('p5'); }, 8900);
    later(function () { $('.bk-welcome').classList.add('on'); S.chord(); }, 9300);
    later(function () { finish(); }, 11050);
  }
  function finish(fast) {
    if (done) return; done = true;
    timers.forEach(clearTimeout); clearInterval(prog);
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    if (!fast) S.close(); S.humOff(fast ? 0.3 : 0.9);
    root.classList.add(fast || reduce ? 'fade' : 'out');
    setTimeout(function () { try { window.dispatchEvent(new Event('ikt:booted')); } catch (e) {} }, fast ? 50 : 500);
    html.classList.remove('boot-lock');
    setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); if (A) try { A.c.close(); } catch (e) {} }, 1300);
  }
  $('.bk-enter').addEventListener('click', function (e) { e.stopPropagation(); start(false); });
  $('.bk-quiet').addEventListener('click', function (e) { e.stopPropagation(); start(true); });
  root.addEventListener('click', function (e) { if (!started && ready && !e.target.closest('button')) start(false); });
  $('.bk-skip').addEventListener('click', function () { finish(true); });
  snd.addEventListener('click', function () {
    soundOn = !soundOn; try { localStorage.setItem(SKEY, soundOn ? 'on' : 'off'); } catch (e) {}
    setSoundUI(); if (soundOn) { audioInit(); if (A && A.c.state === 'suspended') A.c.resume(); S.hum(); } else S.humOff(0.3);
  });
  document.addEventListener('keydown', function onKey(e) {
    if (done) { document.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Escape') finish(true);
    else if ((e.key === 'Enter' || e.key === ' ') && !started && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); start(false); }
  });
})();
