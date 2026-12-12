/* IKT 交互反馈层（PCB 单元与算法单元共用）
   · 分支切换器：页头里的“当前分支”按钮 + 分支树面板，取代原来的跨单元文字链接
   · 分支转场：上下两扇深色闸门合拢 → 跳转 → 新页面里再打开
   · 按压回弹、点击涟漪、导航滑块、对错反馈
   · 原创合成音效（Web Audio，无音频文件），与载入动画共用开关 */
(function () {
  'use strict';
  var SKEY = 'ikt-boot-sound', SHIFT = 'ikt-shift';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var soundOn = true; try { soundOn = localStorage.getItem(SKEY) !== 'off'; } catch (e) {}
  var page = (function () {
    if (/guide(?:\.html)?\/?$/.test(location.pathname) && window.IKT_SEC) return window.IKT_SEC.page;
    var m = location.pathname.match(/(algo|c51|stm32|pcb|clang|python|web|linalg)(?:\.html)?\/?$/); return m ? m[1] : 'hub'; })();

  /* ================= 科室 / 课程数据（来自 ikt-sections.js） ================= */
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var SEC = window.IKT_SEC;
  var BRANCHES = (function () {
    if (!SEC) return [{ key: 'hub', name: '总辖构件科', en: 'GENERAL', c: '#1d2124', items: [{ id: 'hub', name: '科室总览', en: 'ALL DIVISIONS', href: 'index.html', tag: 'OPEN', d: '' }] }];
    var out = [{ key: 'hub', name: '总辖构件科', en: 'GENERAL CONSTRUCT', c: '#1d2124', items: [
      { id: 'hub', name: '科室总览', en: 'ALL DIVISIONS', href: 'index.html', tag: 'HUB', d: '十个科室的职能、专业路线规划、学员档案与存档码。' }] }];
    var building = [];
    SEC.SECTIONS.forEach(function (s) {
      if (s.id === 'hub') return;
      if (s.courses.length) out.push({ key: s.id, name: s.name, en: s.en.replace(/ DIV\.$/, ''), c: s.c, items: s.courses.map(function (id) {
        var c = SEC.COURSES[id]; return { id: id, name: c.name, en: c.en, href: c.href, tag: 'OPEN', d: c.d, prog: function () { return SEC.courseProg(id); } };
      }) });
      else building.push({ id: 'sec-' + s.id, name: s.name, en: s.en.replace(/ DIV\.$/, ''), href: 'index.html#sec-' + s.id, tag: '筹建中', d: s.role });
    });
    if (building.length) out.push({ key: 'building', name: '筹建中的科室', en: 'UNDER CONSTRUCTION', c: '#8b8f88', items: building });
    return out;
  })();
  function leafById(id) { var r = null; BRANCHES.forEach(function (b) { b.items.forEach(function (x) { if (x.id === id) r = { leaf: x, br: b }; }); }); return r; }

  /* ================= 音频核心：一个 AudioContext，两条总线（音效 / 背景音乐） ================= */
  var MKEY = 'ikt-music';
  var musicOn = true; try { musicOn = localStorage.getItem(MKEY) !== 'off' && localStorage.getItem(SKEY) !== 'off-all'; } catch (e) {}
  var A = null;
  function core() {
    if (!A) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { var c = new AC(), comp = c.createDynamicsCompressor(), sfx = c.createGain(), mus = c.createGain();
      comp.threshold.value = -14; comp.ratio.value = 3; sfx.gain.value = 1.0; mus.gain.value = 0; sfx.connect(comp); mus.connect(comp); comp.connect(c.destination);
      var len = c.sampleRate | 0, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A = { c: c, m: sfx, mus: mus, nb: nb }; } catch (e) { return null; } }
    return A;
  }
  function ctx() { if (!soundOn) return null; var X = core(); if (X && X.c.state === 'suspended') X.c.resume(); return X; }
  function tone(type, f, a, peak, r, when, to) {
    var X = ctx(); if (!X) return; var c = X.c, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + r);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
    o.connect(g); g.connect(X.m); o.start(t); o.stop(t + a + r + 0.05);
  }
  function hiss(f0, f1, a, peak, r, q, when, type) {
    var X = ctx(); if (!X) return; var c = X.c, t = c.currentTime + (when || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = X.nb; s.loopStart = Math.random() * 0.5; f.type = type || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + r);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
    s.connect(f); f.connect(g); g.connect(X.m); s.start(t, Math.random() * 0.5); s.stop(t + a + r + 0.05);
  }
  var lastHover = 0;
  var SFX = {
    keyDown: function () { hiss(4200, 2600, 0.001, 0.16, 0.035, 0.9, 0, 'highpass'); tone('sine', 210, 0.002, 0.2, 0.07, 0, 95); tone('triangle', 1900, 0.001, 0.05, 0.03); },
    keyUp: function () { hiss(5200, 3800, 0.001, 0.07, 0.025, 1, 0, 'highpass'); tone('sine', 320, 0.001, 0.07, 0.04, 0, 200); },
    keyDark: function () { hiss(3000, 1800, 0.001, 0.15, 0.04, 0.9, 0, 'highpass'); tone('sine', 150, 0.002, 0.28, 0.1, 0, 70); tone('sine', 880, 0.002, 0.05, 0.12); },
    chip: function () { hiss(5600, 3400, 0.001, 0.1, 0.025, 1, 0, 'highpass'); tone('sine', 1500, 0.002, 0.07, 0.05, 0, 1100); },
    tap: function () { tone('sine', 1250, 0.003, 0.11, 0.07, 0, 820); hiss(5000, 2500, 0.002, 0.03, 0.03, 2); },
    tapPrimary: function () { SFX.keyDark(); },
    hover: function () { var n = performance.now(); if (n - lastHover < 70) return; lastHover = n; tone('sine', 2400, 0.002, 0.03, 0.035); },
    on: function () { tone('sine', 880, 0.003, 0.12, 0.07); tone('sine', 1320, 0.003, 0.12, 0.09, 0.055); },
    off: function () { tone('sine', 1100, 0.003, 0.1, 0.07); tone('sine', 740, 0.003, 0.1, 0.09, 0.05); },
    swish: function () { hiss(700, 2600, 0.05, 0.08, 0.22, 1.4); tone('sine', 420, 0.01, 0.05, 0.15, 0, 620); },
    step: function () { tone('triangle', 1650, 0.002, 0.07, 0.05); },
    open: function () { hiss(400, 1800, 0.06, 0.09, 0.25, 1.2); tone('sine', 520, 0.02, 0.09, 0.25, 0, 780); },
    close: function () { hiss(1800, 500, 0.03, 0.07, 0.2, 1.2); },
    ok: function () { tone('sine', 784, 0.004, 0.2, 0.22); tone('sine', 1175, 0.004, 0.18, 0.35, 0.09); tone('triangle', 1568, 0.004, 0.05, 0.4, 0.09); },
    bad: function () { tone('triangle', 330, 0.004, 0.18, 0.18, 0, 290); tone('triangle', 247, 0.004, 0.16, 0.26, 0.11, 220); },
    shift: function () { hiss(300, 2400, 0.25, 0.14, 0.35, 1.2); tone('sine', 150, 0.3, 0.25, 0.35, 0.22, 55); tone('sine', 98, 0.01, 0.32, 0.5, 0.58, 50); },
    denied: function () { tone('square', 220, 0.003, 0.05, 0.08); tone('square', 220, 0.003, 0.05, 0.08, 0.11); }
  };
  function play(n) { if (soundOn && SFX[n]) try { SFX[n](); } catch (e) {} }

  /* ================= 到达转场（页面一开始就盖住，避免闪一下） ================= */
  var shiftEl = document.createElement('div'); shiftEl.id = 'ikt-shift'; shiftEl.setAttribute('aria-hidden', 'true');
  shiftEl.innerHTML = '<div class="sh t"></div><div class="sh b"></div><div class="lab"><img src="rhine-logo.svg" alt=""><small>DIVISION TRANSFER</small><strong></strong><span></span></div>';
  (document.body || document.documentElement).appendChild(shiftEl);
  function setLabel(id) { var L = leafById(id); if (!L) return; shiftEl.querySelector('strong').textContent = L.leaf.id === 'hub' ? '总辖构件科 · 科室总览' : /^sec-/.test(L.leaf.id) ? L.leaf.name + ' · 科室介绍' : L.br.name + ' · ' + L.leaf.name; shiftEl.querySelector('span').textContent = L.br.en + ' / ' + L.leaf.en; }
  var arriving = null; try { arriving = sessionStorage.getItem(SHIFT); sessionStorage.removeItem(SHIFT); } catch (e) {}
  if (arriving && !reduce) {
    setLabel(arriving); shiftEl.className = 'close hold';
    var openUp = function () { shiftEl.classList.remove('hold'); void shiftEl.offsetWidth; setTimeout(function () { shiftEl.classList.remove('close'); }, 260); };
    if (document.readyState === 'complete') openUp(); else window.addEventListener('load', openUp); setTimeout(openUp, 1800);
  }
  function go(id) {
    var L = leafById(id); if (!L || !L.leaf.href) return;
    closePanel(true);
    if (reduce) { location.href = L.leaf.href; return; }
    var href = L.leaf.href;
    // 从课程页回首页：带上课程键，三维首页会把这份档案“归位”
    if (id === 'hub' && page !== 'hub' && SEC && SEC.COURSES[page]) href = 'index.html?file=' + page;
    play('shift');
    if (window.IKT_TRANSIT) { window.IKT_TRANSIT.go(href); return; }   // 档案式切换（boot.js）
    setLabel(id); shiftEl.className = 'close';
    try { sessionStorage.setItem(SHIFT, id); } catch (e) {}
    setTimeout(function () { location.href = href; }, 820);
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) shiftEl.className = ''; });   // 浏览器“后退”回来时不要卡在合拢状态

  /* ================= 页头组件 ================= */
  var panel, scrim, btn, sndBtn, ink;
  function progHTML(x) { if (!x.prog) return ''; var p = x.prog(); return '<span class="pg"><i><b style="--p:' + (p[0] / p[1] * 100).toFixed(1) + '%"></b></i>' + p[0] + ' / ' + p[1] + '</span>'; }
  function renderPanel() {
    var i = 0;
    panel.innerHTML = '<div class="br-head"><h2>选择科室与课程<small>RHINE LAB · IKT / DIVISIONS</small></h2><p>开放的课程可以随时切换，进度各自保存在本机；灰色的科室正在筹建，可以在科室总览里看它们以后讲什么。</p></div>' +
      '<div class="br-tree"><div class="br-root"><img src="rhine-logo.svg" alt=""><span>IKT<br>ROOT</span></div><div class="br-groups">' +
      BRANCHES.map(function (b, k) {
        return '<section class="br-group br-g-' + b.key + '" style="--dl:' + (k * 0.12) + 's"><h3>' + b.name + '<small>' + b.en + '</small></h3><div class="br-leaves">' +
          b.items.map(function (x) {
            var cur = x.id === page, open = !!x.href;
            return '<button type="button" class="br-leaf' + (cur ? ' cur' : '') + '" style="--i:' + (i++) + ';--br-c:' + b.c + '" data-leaf="' + x.id + '"' + (open ? '' : ' aria-disabled="true"') + '>' +
              '<span class="t">' + x.name + '<em>' + (cur ? 'CURRENT' : x.tag) + '</em></span><span class="en">' + x.en + '</span><span class="d">' + x.d + '</span>' + progHTML(x) + '</button>';
          }).join('') + '</div></section>';
      }).join('') + '</div></div><div class="br-foot"><span>ESC 关闭 · ↑↓ 选择</span><span>莱茵生命 · IKT 学习站</span></div>';
  }
  function openPanel() {
    renderPanel();
    var h = document.querySelector('header'); if (h) panel.style.setProperty('--br-top', Math.max(8, h.getBoundingClientRect().bottom + 8) + 'px');
    panel.classList.add('on'); scrim.classList.add('on'); btn.setAttribute('aria-expanded', 'true'); play('open');
    var f = panel.querySelector('.br-leaf:not([aria-disabled]):not(.cur)') || panel.querySelector('.br-leaf'); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function closePanel(silent) {
    if (!panel || !panel.classList.contains('on')) return;
    panel.classList.remove('on'); scrim.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); if (!silent) { play('close'); btn.focus({ preventScroll: true }); }
  }
  function moveInk() {
    var nav = document.querySelector('header nav'); if (!nav || !ink) return;
    var a = nav.querySelector('button.active'); if (!a) { if (ink.classList.contains('on')) ink.classList.remove('on'); return; }
    ink.style.width = (a.offsetWidth - 24) + 'px'; ink.style.transform = 'translateX(' + (a.offsetLeft + 12) + 'px)'; if (!ink.classList.contains('on')) ink.classList.add('on');
  }
  function mount() {
    var header = document.querySelector('header'); if (!header) return;
    var cur = leafById(page);
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'br-btn'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    btn.style.setProperty('--br-c', cur.br.c); btn.title = '切换科室 / 课程';
    btn.innerHTML = '<span class="br-dot"></span><span class="br-k">' + cur.br.en + '</span><b>' + cur.leaf.name + '</b><span class="br-car"></span>';
    var brand = header.querySelector('.brand'); brand.insertAdjacentElement('afterend', btn);
    scrim = document.createElement('div'); scrim.className = 'br-scrim';
    panel = document.createElement('div'); panel.className = 'br-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '选择科室与课程');
    document.body.appendChild(scrim); document.body.appendChild(panel);
    btn.addEventListener('click', function () { panel.classList.contains('on') ? closePanel() : openPanel(); });
    scrim.addEventListener('click', function () { closePanel(); });
    panel.addEventListener('click', function (e) {
      var l = e.target.closest('.br-leaf'); if (!l) return;
      if (l.getAttribute('aria-disabled') === 'true') { play('denied'); l.classList.remove('fx-shake'); void l.offsetWidth; l.classList.add('fx-shake'); return; }
      if (l.dataset.leaf === page) { closePanel(); return; }
      go(l.dataset.leaf);
    });
    panel.addEventListener('keydown', function (e) {
      var ls = [].slice.call(panel.querySelectorAll('.br-leaf')), k = ls.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); ls[(k + 1) % ls.length].focus(); play('hover'); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); ls[(k - 1 + ls.length) % ls.length].focus(); play('hover'); }
      if (e.key === 'Tab') { e.preventDefault(); ls[(k + (e.shiftKey ? -1 : 1) + ls.length) % ls.length].focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('on')) closePanel(); });

    sndBtn = document.createElement('button'); sndBtn.type = 'button'; sndBtn.className = 'fx-snd';
    sndBtn.innerHTML = '<span class="eq"><i></i><i></i><i></i></span><span class="lbl"></span>';
    var setSnd = function () { sndBtn.classList.toggle('off', !soundOn); sndBtn.querySelector('.lbl').textContent = soundOn ? 'SOUND' : 'MUTE'; sndBtn.setAttribute('aria-label', soundOn ? '关闭界面音效' : '开启界面音效'); sndBtn.setAttribute('aria-pressed', String(soundOn)); };
    setSnd();
    sndBtn.addEventListener('click', function () { soundOn = !soundOn; try { localStorage.setItem(SKEY, soundOn ? 'on' : 'off'); } catch (e) {} setSnd(); if (soundOn) play('on'); });
    var ed = header.querySelector('.edition'); if (ed) ed.insertAdjacentElement('beforebegin', sndBtn); else header.appendChild(sndBtn);

    var nav = header.querySelector('nav');
    if (nav && !reduce) {
      ink = document.createElement('span'); ink.className = 'fx-ink'; nav.appendChild(ink); nav.classList.add('fx-ink-on');
      new MutationObserver(function (ms) { if (ms.some(function (m) { return m.target !== ink; })) moveInk(); }).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });
      window.addEventListener('resize', moveInk); setTimeout(moveInk, 50); if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);
    }
    // 页面里其他指向另一个单元的链接（页脚等）也走转场
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      var h = a.getAttribute('href').replace(/^\.\//, ''), id = null;
      if (/^(index|hub)\.html$/.test(h)) id = 'hub';
      else BRANCHES.forEach(function (b) { b.items.forEach(function (x) { if (x.href === h && !/#/.test(h)) id = x.id; }); });
      if (id && id !== page) { e.preventDefault(); go(id); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  /* ================= 全局按压反馈 ================= */
  var PRESS = 'button, [role=tab], a.nav-out, .fx-press, summary';
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(PRESS); if (!el || el.disabled || el.closest('#ikt-boot')) return;
    if (!reduce && el.tagName === 'BUTTON' && !el.classList.contains('br-leaf')) {
      var cs = getComputedStyle(el); if (cs.position === 'static') el.style.position = 'relative';
      var r = el.getBoundingClientRect(), wrap = el.querySelector(':scope > .fx-rip');
      if (!wrap) { wrap = document.createElement('span'); wrap.className = 'fx-rip'; el.appendChild(wrap); }
      var s = Math.max(r.width, r.height) * 2.2, i = document.createElement('i');
      i.style.cssText = '--s:' + s + 'px;--x:' + (e.clientX - r.left) + 'px;--y:' + (e.clientY - r.top) + 'px';
      wrap.appendChild(i); setTimeout(function () { i.remove(); }, 650);
    }
    if (el.matches('header nav [data-view]')) { if (!el.classList.contains('active')) play('swish'); else play('tap'); }
    else if (el.classList.contains('k3')) { play(el.classList.contains('primary') ? 'keyDark' : 'keyDown'); el.classList.add('k-down'); pressed = el; }
    else if (el.classList.contains('k3s')) play('chip');
    else if (!el.matches('.fx-snd, .fx-mus, .br-btn, .br-leaf')) play('tap');
  }, { passive: true });
  var pressed = null;
  function release() { if (!pressed) return; pressed.classList.remove('k-down'); if (!pressed.classList.contains('primary')) play('keyUp'); pressed = null; }
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', function () { if (pressed) pressed.classList.remove('k-down'); pressed = null; }, { passive: true });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('k3') && !e.repeat) play(e.target.classList.contains('primary') ? 'keyDark' : 'keyDown'); });

  /* ================= 给按钮分类：主按键 .k3 / 标签键 .k3s ================= */
  var SKIP = 'header *, .kc, .term, .link, .linkish, .copy, [role=tab], #lesson-nav button, li > button, .unit-card, .kmap-stage-btn, .animation-toggle, .br-leaf, .br-btn, .fx-snd, .fx-mus, .bk-skip, .bk-enter, .bk-quiet, .bk-sound, .drawer-close, [data-close]';
  var CHIP = '.chip, .drill-controls button, .lab-stages button, #algo-filter button, .chips button';
  function tag(root) {
    [].forEach.call((root || document).querySelectorAll('main button, dialog button'), function (b) {
      if (b.classList.contains('k3') || b.classList.contains('k3s') || b.dataset.k3 === 'no') return;
      if (b.matches(SKIP)) { b.dataset.k3 = 'no'; return; }
      b.classList.add(b.matches(CHIP) ? 'k3s' : 'k3');
    });
  }
  var tagQueued = false;
  function queueTag() { if (tagQueued) return; tagQueued = true; requestAnimationFrame(function () { tagQueued = false; tag(); }); }
  function startTagging() { tag(); new MutationObserver(queueTag).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTagging); else startTagging();
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var el = e.target.closest && e.target.closest('header nav button, .br-leaf:not([aria-disabled]), .br-btn, .lab-stages button, [data-lab]');
    if (el && !el.contains(e.relatedTarget)) play('hover');
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (t.type === 'checkbox') play(t.checked ? 'on' : 'off'); else if (t.type === 'radio') play('step');
  });

  /* ================= 背景音乐：原创生成式氛围乐 =================
     思路参考样例网站的三层结构（氛围铺底 / 铃音动机 / 低频脉冲），但旋律与和声由程序实时生成：
     D 大调，四个和弦循环（Dmaj9 → Bm11 → Gmaj7♯11 → Asus2），每个和弦 8 秒；
     低频脉冲每 2.9 秒一次；铃音从五声音阶里随机游走，带回声。 */
  var M = { on: false, timer: 0, next: 0, chord: 0, pulseAt: 0, bellAt: 0, last: 9, voices: [], bus: null };
  var CH = [[50, 57, 64, 66, 73], [47, 54, 57, 62, 64], [43, 50, 54, 59, 61], [45, 52, 57, 59, 64]];   // MIDI 音高
  var ROOT = [38, 35, 31, 33], PENTA = [74, 76, 78, 81, 83, 86, 88];
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  function musicGraph() {
    var X = core(); if (!X) return null;
    if (!M.bus) {
      var c = X.c, lp = c.createBiquadFilter(), dl = c.createDelay(1.5), fb = c.createGain(), wet = c.createGain(), dlf = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(X.mus);
      dl.delayTime.value = 0.545; fb.gain.value = 0.38; dlf.type = 'lowpass'; dlf.frequency.value = 2200; wet.gain.value = 0.5;
      dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wet); wet.connect(X.mus);
      var air = c.createBufferSource(), af = c.createBiquadFilter(), ag = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      air.buffer = X.nb; air.loop = true; af.type = 'bandpass'; af.frequency.value = 900; af.Q.value = 0.6; ag.gain.value = 0.012;
      lfo.frequency.value = 0.05; lg.gain.value = 500; lfo.connect(lg); lg.connect(af.frequency);
      air.connect(af); af.connect(ag); ag.connect(X.mus); air.start(); lfo.start();
      M.bus = { pad: lp, echo: dl };
    }
    return X;
  }
  function padChord(X, t, notes, dur) {
    var c = X.c;
    notes.forEach(function (n, k) {
      [-6, 6].forEach(function (det) {
        var o = c.createOscillator(), g = c.createGain(); o.type = k < 2 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det;
        var pk = (k < 2 ? 0.05 : 0.016);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 3); g.gain.setValueAtTime(pk, t + dur - 1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 3.5);
        o.connect(g); g.connect(M.bus.pad); o.start(t); o.stop(t + dur + 3.6);
      });
    });
  }
  function pulse(X, t, root) {
    var c = X.c, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz(root) * 1.02, t); o.frequency.exponentialRampToValueAtTime(hz(root), t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g); g.connect(X.mus); o.start(t); o.stop(t + 1.7);
  }
  function bell(X, t, m, v) {
    var c = X.c, f = hz(m);
    [[1, 0.075], [2.76, 0.018], [5.4, 0.006]].forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p[1] * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + (p[0] === 1 ? 2.6 : 0.9));
      o.connect(g); g.connect(X.mus); g.connect(M.bus.echo); o.start(t); o.stop(t + 2.7);
    });
  }
  function schedule() {
    var X = A; if (!X || !M.on) return; var now = X.c.currentTime, ahead = now + 0.6;
    while (M.next < ahead) { padChord(X, M.next, CH[M.chord % 4], 8); M.chordStart = M.next; M.curRoot = ROOT[M.chord % 4]; M.chord++; M.next += 8; }
    while (M.pulseAt < ahead) { pulse(X, M.pulseAt, M.curRoot || 38); M.pulseAt += 2.9; }
    while (M.bellAt < ahead) {
      if (Math.random() < 0.55) {
        M.last = Math.max(0, Math.min(PENTA.length - 1, M.last + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0]));
        bell(X, M.bellAt, PENTA[M.last], 0.7 + Math.random() * 0.5);
        if (Math.random() < 0.25) bell(X, M.bellAt + 0.36, PENTA[Math.max(0, M.last - 1)], 0.5);
      }
      M.bellAt += 1.45;
    }
  }
  function musicStart() {
    if (!musicOn || M.on || document.hidden) return;
    var X = musicGraph(); if (!X) return;
    if (X.c.state === 'suspended') { X.c.resume(); if (X.c.state === 'suspended') { waitGesture(); } }
    M.on = true; var t = X.c.currentTime + 0.1;
    M.next = t; M.pulseAt = t + 1.2; M.bellAt = t + 4;
    X.mus.gain.cancelScheduledValues(t); X.mus.gain.setValueAtTime(Math.max(0.0001, X.mus.gain.value), t); X.mus.gain.linearRampToValueAtTime(0.9, t + 5);
    clearInterval(M.timer); M.timer = setInterval(schedule, 200); schedule();
    setMusUI();
  }
  function musicStop(fade) {
    if (!M.on || !A) { M.on = false; setMusUI(); return; }
    var t = A.c.currentTime; A.mus.gain.cancelScheduledValues(t); A.mus.gain.setValueAtTime(A.mus.gain.value, t); A.mus.gain.linearRampToValueAtTime(0, t + (fade || 1.2));
    M.on = false; clearInterval(M.timer); setMusUI();
  }
  var gestureArmed = false;
  function waitGesture() {
    if (gestureArmed) return; gestureArmed = true;
    var go2 = function () { gestureArmed = false; ['pointerdown', 'keydown'].forEach(function (ev) { document.removeEventListener(ev, go2, true); });
      if (A && A.c.state === 'suspended') A.c.resume(); if (musicOn && !M.on) musicStart(); };
    ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, go2, true); });
  }
  var musBtn = null;
  function setMusUI() { if (!musBtn) return; musBtn.classList.toggle('off', !musicOn); musBtn.classList.toggle('playing', M.on); musBtn.querySelector('.lbl').textContent = musicOn ? 'BGM' : 'BGM OFF'; musBtn.setAttribute('aria-pressed', String(musicOn)); musBtn.setAttribute('aria-label', musicOn ? '关闭背景音乐' : '开启背景音乐'); }
  function mountMusic() {
    var header = document.querySelector('header'); if (!header) return;
    musBtn = document.createElement('button'); musBtn.type = 'button'; musBtn.className = 'fx-mus';
    musBtn.innerHTML = '<span class="disc"><i></i></span><span class="lbl"></span>';
    var snd = header.querySelector('.fx-snd'); if (snd) snd.insertAdjacentElement('beforebegin', musBtn); else header.appendChild(musBtn);
    musBtn.addEventListener('click', function () {
      musicOn = !musicOn; try { localStorage.setItem(MKEY, musicOn ? 'on' : 'off'); } catch (e) {}
      if (musicOn) { core(); if (A.c.state === 'suspended') A.c.resume(); musicStart(); } else musicStop(0.8);
      setMusUI();
    });
    setMusUI();
  }
  // 载入动画结束后开始；没有载入动画时（同一会话再次打开）尝试直接播放，被浏览器拦下就等第一次点击
  var bootActive = !!document.getElementById('ikt-boot');
  var embedded = /[?&]embed=1\b/.test(location.search);   // 三维首页里的面板：配乐由三维首页负责
  window.addEventListener('ikt:booted', function () { if (embedded) return; try { musicOn = localStorage.getItem(MKEY) !== 'off'; } catch (e) {} setMusUI(); musicStart(); });
  function autoStart() { if (embedded) return; if (bootActive && document.getElementById('ikt-boot')) return; if (musicOn) { core(); musicStart(); } }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (M.on) { musicStop(0.4); M.paused = true; } } else if (M.paused) { M.paused = false; musicStart(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mountMusic(); setTimeout(autoStart, 300); }); else { mountMusic(); setTimeout(autoStart, 300); }

  /* ================= 对外接口：对错与单步 ================= */
  function flash(el, cls) { if (!el || reduce) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, 600); }
  window.IKTfx = {
    play: play, musicStart: musicStart, musicStop: musicStop,
    ok: function (el) { play('ok'); flash(el, 'fx-pop'); },
    bad: function (el) { play('bad'); flash(el, 'fx-shake'); },
    step: function () { play('step'); }
  };
})();
