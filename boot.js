/* IKT 档案式页面切换（v3，取代旧版开场动画）
   · 离开：档案牌从下方升起盖住页面，对角解密线扫过，然后跳转。
   · 到达：页面一开始就被同一张档案牌盖住（不闪白），载入后对角线收束，档案牌由磨砂变清晰、斜切退场。
   · 直接打开课程页（没有经过切换）时，每个浏览器会话播放一次同样的到达动画，作为简短开场。
   · 首页的完整开场由 archive3d/（三维档案）负责；本文件只管页面之间的切换。
   对外接口：window.IKT_TRANSIT.go(href, label) / labelFor(href) / play() */
(function () {
  'use strict';
  var KEY = 'ikt-transit', SEEN = 'ikt-transit-seen';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;
  var embed = /[?&]embed=1\b/.test(location.search);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pageId() {
    var p = location.pathname;
    if (/guide(?:\.html)?\/?$/.test(p)) { var g = (location.search.match(/[?&]g=([a-z0-9]+)/) || [])[1] || 'hr'; return 'guide.html?g=' + g; }
    var m = p.match(/([a-z0-9]+)\.html$/); return m ? m[1] + '.html' : 'index.html';
  }
  /** 由链接推出档案牌上的文字（课程名、科室、颜色、进度）。 */
  function labelFor(href) {
    var S = window.IKT_SEC, h = String(href || '').replace(/^\.\//, '').replace(/#.*$/, '');
    var base = h.replace(/\?(?!g=).*$/, '');
    if (S) {
      for (var k in S.COURSES) {
        var c = S.COURSES[k];
        if (c.href === base || c.href === h) {
          var s = S.BY[c.sec], p = S.courseProg(k);
          return { key: k, title: c.name, en: c.en, sec: s.name, color: s.c, kind: c.guide ? 'GUIDE' : 'COURSE', prog: p, unit: c.unit };
        }
      }
    }
    if (/^(index|hub)\.html/.test(h) || h === '' || h === './') return { key: 'hub', title: '科室总览', en: 'GENERAL CONSTRUCT DIV.', sec: '总辖构件科', color: '#c5d23e', kind: 'HUB', back: true };
    if (/^contract\.html/.test(h)) return { key: 'contract', title: '危机合约', en: 'CONTINGENCY CONTRACT', sec: '总辖构件科', color: '#b5492f', kind: 'CONTRACT' };
    return { key: h, title: document.title.split('·').pop().trim(), en: 'INTERNAL DATABASE', sec: '莱茵生命 · IKT', color: '#71949b', kind: 'FILE' };
  }

  /* ---------- 档案牌 ---------- */
  var root = document.createElement('div');
  root.id = 'ikt-transit'; root.setAttribute('aria-hidden', 'true');
  function paint(L, mode) {
    var p = L.prog, pct = p && p[1] ? Math.round(p[0] / p[1] * 100) : null;
    root.style.setProperty('--tc', L.color || '#71949b');
    root.innerHTML =
      '<div class="tr-bg"></div>' +
      '<div class="tr-card">' +
        '<div class="tr-top"><span>IKT DATABASE · ' + esc(L.sec) + '</span><b>' + esc(L.kind || 'FILE') + '</b></div>' +
        '<h2>' + esc(L.en) + '</h2>' +
        '<p class="tr-cn">' + esc(L.title) + '</p>' +
        '<div class="tr-foot"><strong>' + esc(L.id ? 'NO.' + String(L.id).replace(/^X-/, '') : 'FILE') + '</strong>' +
          (pct === null ? '' : '<span class="tr-prog"><i style="width:' + pct + '%"></i></span><em>' + p[0] + ' / ' + p[1] + ' ' + esc(L.unit || '') + '</em>') +
        '</div>' +
        '<svg class="tr-lines" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="-20" y1="120" x2="60" y2="-20"/><line x1="40" y1="120" x2="120" y2="-20"/></svg>' +
      '</div>' +
      '<p class="tr-status"><i></i><span>' + (mode === 'out' ? (L.back ? 'RETURNING TO ARCHIVE' : 'ACCESSING FILE') : 'FILE DECRYPTED') + '</span></p>' +
      '<p class="tr-mark">POWERED BY <b>RHINE LAB</b> · 莱茵生命 IKT 学习站</p>';
  }
  function mount() { if (!root.parentNode) (document.body || html).appendChild(root); }

  /* ---------- 离开 ---------- */
  var leaving = false;
  function go(href, label) {
    if (leaving) return; leaving = true;
    var L = label || labelFor(href);
    if (L.back && !label) {   // 回首页：档案牌上写的是正在归位的这门课
      var cur = labelFor(pageId());
      if (cur.kind === 'COURSE' || cur.kind === 'GUIDE') { cur.back = true; L = cur; }
    }
    if (embed) {   // 在三维首页的面板里：让外层页面去跳转
      try { if (parent !== window && parent.IKT_TRANSIT) { leaving = false; parent.IKT_TRANSIT.go(href, L); return; } } catch (e) {}
      location.href = href; return;
    }
    if (reduce) { location.href = href; return; }
    try { sessionStorage.setItem(KEY, JSON.stringify({ L: L, t: Date.now() })); } catch (e) {}
    paint(L, 'out'); mount();
    root.className = 'out';
    void root.offsetWidth; root.classList.add('run');
    setTimeout(function () { location.href = href; }, 720);
  }

  /* ---------- 到达 ---------- */
  var arriving = null;
  try { arriving = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) {}
  if (arriving && Date.now() - arriving.t > 10000) arriving = null;
  var first = false;
  try { first = !sessionStorage.getItem(SEEN); sessionStorage.setItem(SEEN, '1'); } catch (e) {}
  var isHome3d = !!document.querySelector('meta[name="ikt-home"]');
  var L0 = arriving ? arriving.L : (first && !isHome3d && !embed ? labelFor(pageId()) : null);
  if (L0 && !reduce && !isHome3d) {
    paint(L0, 'in'); root.className = 'in hold';
    if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
    html.classList.add('transit-lock');
    var opened = false;
    var open = function () {
      if (opened) return; opened = true; mount();
      setTimeout(function () {
        root.classList.remove('hold'); void root.offsetWidth; root.classList.add('run');
        html.classList.remove('transit-lock');
        setTimeout(function () { root.className = ''; root.innerHTML = ''; try { window.dispatchEvent(new Event('ikt:booted')); } catch (e) {} }, 1100);
      }, arriving ? 120 : 420);
    };
    if (document.readyState === 'complete') open(); else window.addEventListener('load', open);
    setTimeout(open, 2500);
  }
  // 浏览器“后退”回来时不要卡在盖住的状态
  window.addEventListener('pageshow', function (e) { if (e.persisted) { root.className = ''; leaving = false; html.classList.remove('transit-lock'); } });

  window.IKT_TRANSIT = { go: go, labelFor: labelFor, page: pageId };
})();
