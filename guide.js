/* 科室指南页：guide.html?g=hr | biz */
(function () {
  'use strict';
  var S = window.IKT_SEC, G = window.IKT_GUIDES; if (!S || !G) return;
  var $ = function (q, r) { return (r || document).querySelector(q); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var gid = /[?&]g=biz\b/.test(location.search) ? 'biz' : 'hr', D = G[gid], SEC = S.BY[D.sec], CID = gid === 'biz' ? 'bizguide' : 'hrguide';
  var KEY = 'ikt-guide-v1';
  function st() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function read() { var a = st()[gid]; return Array.isArray(a) ? a : []; }
  function setRead(id, on) { var s = st(), a = Array.isArray(s[gid]) ? s[gid] : []; a = a.filter(function (x) { return x !== id; }); if (on) a.push(id); s[gid] = a; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  function inl(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1 ↗</a>');
  }
  function rich(t) {
    return String(t).split(/\n{2,}/).map(function (p) {
      p = p.trim(); if (!p) return '';
      var lines = p.split('\n'), lead = '';
      var m = lines[0].match(/^【([^】]+)】(.*)$/);
      if (m) { lead = '<h4>' + esc(m[1]) + '</h4>'; lines[0] = m[2]; if (!lines[0].trim()) lines.shift(); }
      if (/^> /.test(p)) return '<p class="g-tip">' + inl(p.replace(/^> /, '')) + '</p>';
      if (/^出处|^官网/.test(p)) return '<p class="g-src">' + inl(p) + '</p>';
      if (lines.length && lines.every(function (l) { return /^- /.test(l); })) return lead + '<ul>' + lines.map(function (l) { return '<li>' + inl(l.slice(2)) + '</li>'; }).join('') + '</ul>';
      var text = [], list = [];
      lines.forEach(function (l) { if (/^- /.test(l)) list.push('<li>' + inl(l.slice(2)) + '</li>'); else text.push(inl(l)); });
      return lead + (text.join('').trim() ? '<p>' + text.join('<br>') + '</p>' : '') + (list.length ? '<ul>' + list.join('') + '</ul>' : '');
    }).join('');
  }

  document.title = D.title + ' · ' + SEC.name + ' · 莱茵生命 · IKT 学习站';
  $('#g-sys').textContent = 'RHINE LAB · ' + SEC.en;
  $('#g-term').textContent = 'TERMINAL / IKT-' + (gid === 'biz' ? 'BIZ' : 'HR') + '-01';
  $('#g-brand').textContent = '莱茵生命 · ' + SEC.name;
  $('#g-foot').textContent = '莱茵生命 · IKT 学习站 / ' + SEC.name + ' · ' + D.title;
  document.documentElement.style.setProperty('--sc', SEC.c);
  if (gid === 'biz') { var na = document.querySelector('header nav a[href="index.html#archive"]'); if (na) na.remove(); }

  function hero() {
    var r = read().length, n = D.sections.length;
    $('#g-top').innerHTML = '<p class="eyebrow">' + esc(D.en) + '</p><h1>' + esc(D.title) + '</h1><p class="intro">' + esc(D.intro) + '</p>' +
      '<p class="g-note">' + esc(D.note) + '</p>' +
      '<div class="g-meter"><span>已读 <b>' + r + '</b> / ' + n + ' 篇</span><i><b style="width:' + (r / n * 100).toFixed(1) + '%"></b></i></div>';
    $('#hdr-progress').textContent = (gid === 'biz' ? 'BIZ' : 'HR') + ' / ' + ('0' + r).slice(-2) + ' · ' + n;
  }
  function toc() {
    var rd = read();
    $('#g-toc').innerHTML = '<p class="g-toc-h">目录 · ' + D.sections.length + ' 篇</p><ol>' + D.sections.map(function (s, i) {
      return '<li class="' + (rd.indexOf(s.id) >= 0 ? 'done' : '') + '"><a href="#' + s.id + '"><span>' + ('0' + (i + 1)).slice(-2) + '</span>' + esc(s.t) + '</a></li>';
    }).join('') + '</ol>' + (gid === 'hr' ? '<a class="g-toc-x" href="index.html#archive">学员档案与存档码 →</a>' : '<a class="g-toc-x" href="#redline">先看红线清单 →</a>');
  }
  function body() {
    var rd = read();
    $('#g-body').innerHTML = D.sections.map(function (s, i) {
      var on = rd.indexOf(s.id) >= 0;
      return '<section class="g-sec' + (on ? ' done' : '') + '" id="' + s.id + '"><div class="g-sh"><span class="g-n">' + ('0' + (i + 1)).slice(-2) + '</span><div><p class="g-en">' + esc(s.en) + '</p><h2>' + esc(s.t) + '</h2></div></div>' +
        '<p class="g-lead">' + esc(s.lead) + '</p><div class="g-txt">' + rich(s.body) + '</div>' +
        '<div class="g-ft"><button type="button" class="g-mark" data-mark="' + s.id + '" aria-pressed="' + on + '">' + (on ? '✓ 已读' : '标记为已读') + '</button>' +
        (i < D.sections.length - 1 ? '<a href="#' + D.sections[i + 1].id + '" class="g-next">下一篇：' + esc(D.sections[i + 1].t) + ' ↓</a>' : '<a href="index.html#divisions" class="g-next">回科室总览 →</a>') + '</div></section>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mark]'); if (b) { var on = b.getAttribute('aria-pressed') !== 'true'; setRead(b.dataset.mark, on);
      b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✓ 已读' : '标记为已读'; b.closest('.g-sec').classList.toggle('done', on); hero(); toc(); spy(); return; }
    var j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); var el = document.getElementById(j.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  });
  var tocQ = false;
  function spy() {
    var cur = null; D.sections.forEach(function (s) { var el = document.getElementById(s.id); if (el && el.getBoundingClientRect().top < innerHeight * 0.35) cur = s.id; });
    [].forEach.call(document.querySelectorAll('#g-toc a[href^="#"]'), function (a) { a.classList.toggle('cur', a.getAttribute('href') === '#' + cur); });
  }
  addEventListener('scroll', function () { if (!tocQ) { tocQ = true; requestAnimationFrame(function () { tocQ = false; spy(); }); } }, { passive: true });
  hero(); toc(); body(); spy();
  if (location.hash.length > 1) setTimeout(function () { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }, 80);
})();
