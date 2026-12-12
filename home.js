/* IKT 三维首页的外壳：给 archive3d/app.js 提供 window.IKT_HOME。
   · openPanel：用档案式面板打开 2D 首页（hub.html?embed=1）里的某一节（科室总览 / 专业路线 / 学员档案 / 说明）。
   · go：带档案式过渡跳到课程或指南（boot.js 的 IKT_TRANSIT）。
   · setMode：在 3D 档案界面与 2D 简化版之间切换，选择记在 localStorage（ikt-home-mode）。 */
(function () {
  'use strict';
  var TITLES = { divisions: '科室总览', route: '专业路线', archive: '学员档案 · 存档码', about: '关于本站' };
  var panel = null, frame = null, lastFocus = null;

  function build() {
    panel = document.createElement('section');
    panel.id = 'ikt-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.hidden = true;
    panel.innerHTML =
      '<div class="ip-bar"><button type="button" class="ip-back">← <span>ARCHIVE OVERVIEW</span><small>ESC</small></button>' +
      '<div class="ip-title"><small>GENERAL CONSTRUCT DIV. / 总辖构件科</small><strong></strong></div>' +
      '<a class="ip-open" href="hub.html" target="_blank" rel="noopener">新页面打开 ↗</a></div>' +
      '<div class="ip-body"><iframe title="总辖构件科面板"></iframe><i class="ip-scan"></i></div>';
    document.body.appendChild(panel);
    frame = panel.querySelector('iframe');
    panel.querySelector('.ip-back').onclick = close;
    frame.addEventListener('load', function () {
      panel.classList.add('loaded');
      try {
        frame.contentWindow.document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      } catch (e) {}
    });
  }
  function openPanel(target) {
    if (!panel) build();
    var t = String(target || '#divisions').replace(/^#/, ''), key = t.split('=')[0];
    if (/^sec-/.test(key)) key = 'divisions';
    panel.querySelector('.ip-title strong').textContent = TITLES[key] || '科室总览';
    var src = 'hub.html?embed=1#' + t;
    panel.querySelector('.ip-open').href = 'hub.html#' + t;
    panel.classList.remove('loaded', 'closing');
    frame.src = src;
    lastFocus = document.activeElement;
    panel.hidden = false; void panel.offsetWidth; panel.classList.add('open');
    setTimeout(function () { try { frame.focus(); } catch (e) {} }, 400);
  }
  function close() {
    if (!panel || panel.hidden) return;
    panel.classList.add('closing'); panel.classList.remove('open');
    setTimeout(function () { panel.hidden = true; panel.classList.remove('closing'); frame.src = 'about:blank'; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }, 520);
    if (/^#/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel && !panel.hidden) { e.stopImmediatePropagation(); e.preventDefault(); close(); }
  }, true);

  function go(href, label) {
    if (window.IKT_TRANSIT) {
      var L = window.IKT_TRANSIT.labelFor(href);
      if (label) { L.id = label.id; L.color = label.color || L.color; }
      window.IKT_TRANSIT.go(href, L);
    } else location.href = href;
  }
  function setMode(m) {
    try { localStorage.setItem('ikt-home-mode', m); } catch (e) {}
    location.href = m === '2d' ? 'hub.html' : 'index.html';
  }
  window.IKT_HOME = { openPanel: openPanel, close: close, go: go, setMode: setMode };

  // index.html#archive 之类的链接（来自课程页、科室横幅）：直接打开对应面板
  var h = location.hash;
  if (/^#(archive|route|divisions|about|sec-)/.test(h)) {
    var start = function () { openPanel(h); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})();
