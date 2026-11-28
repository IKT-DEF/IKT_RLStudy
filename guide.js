/* 科室指南页：guide.html?g=hr | biz */
(function () {
  'use strict';
  var S = window.IKT_SEC, G = window.IKT_GUIDES; if (!S || !G) return;
  var $ = function (q, r) { return (r || document).querySelector(q); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var gid = (location.search.match(/[?&]g=([a-z0-9]+)/) || [])[1]; if (!G[gid]) gid = 'hr';
  var D = G[gid], SEC = S.BY[D.sec], CID = Object.keys(S.COURSES).filter(function (k) { return S.COURSES[k].guide === gid; })[0];
  var TAG = { hr: 'HR', biz: 'BIZ', contest: 'MAP', ai1: 'AI-1', ai2: 'AI-2', ai3: 'AI-3', law: 'LAW' }[gid] || gid.toUpperCase();
  var KEY = 'ikt-guide-v1';
  function st() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function read() { var a = st()[gid]; return Array.isArray(a) ? a : []; }
  function setRead(id, on) { var s = st(), a = Array.isArray(s[gid]) ? s[gid] : []; a = a.filter(function (x) { return x !== id; }); if (on) a.push(id); s[gid] = a; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  function inl(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1 ↗</a>')
      .replace(/\[([^\]]+)\]\(([a-z0-9-]+\.html(?:\?[\w=&-]*)?)\)/g, '<a href="$2">$1 →</a>');
  }
  function rich(t) {
    var blocks = [];
    t = String(t).replace(/```(\w*)\n([\s\S]*?)```/g, function (m, l, c) { blocks.push(c.replace(/\n$/, '')); return '\u0000' + (blocks.length - 1) + '\u0000'; });
    return t.split(/\n{2,}/).map(function (p) {
      p = p.trim(); if (!p) return '';
      var cm = p.match(/^\u0000(\d+)\u0000$/); if (cm) return '<pre class="g-code"><button type="button" class="g-copy" data-copycode="' + cm[1] + '">复制</button><code>' + esc(blocks[+cm[1]]) + '</code></pre>';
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
  $('#g-term').textContent = 'TERMINAL / IKT-' + TAG + '-01';
  $('#g-brand').textContent = '莱茵生命 · ' + SEC.name;
  $('#g-foot').textContent = '莱茵生命 · IKT 学习站 / ' + SEC.name + ' · ' + D.title;
  document.documentElement.style.setProperty('--sc', SEC.c);
  if (gid !== 'hr') { var na = document.querySelector('header nav a[href="index.html#archive"]'); if (na) na.remove(); }
  /* 同科室的其他指南 */
  var sib = Object.keys(S.COURSES).filter(function (k) { var c = S.COURSES[k]; return c.sec === D.sec && k !== CID; });

  function hero() {
    var r = read().length, n = D.sections.length;
    $('#g-top').innerHTML = '<p class="eyebrow">' + esc(D.en) + '</p><h1>' + esc(D.title) + '</h1><p class="intro">' + esc(D.intro) + '</p>' +
      '<p class="g-note">' + esc(D.note) + '</p>' +
      '<div class="g-meter"><span>已读 <b>' + r + '</b> / ' + n + ' 篇</span><i><b style="width:' + (r / n * 100).toFixed(1) + '%"></b></i></div>';
    $('#hdr-progress').textContent = TAG + ' / ' + ('0' + r).slice(-2) + ' · ' + n;
  }
  function toc() {
    var rd = read();
    $('#g-toc').innerHTML = '<p class="g-toc-h">目录 · ' + D.sections.length + ' 篇</p><ol>' + D.sections.map(function (s, i) {
      return '<li class="' + (rd.indexOf(s.id) >= 0 ? 'done' : '') + '"><a href="#' + s.id + '"><span>' + ('0' + (i + 1)).slice(-2) + '</span>' + esc(s.t) + '</a></li>';
    }).join('') + '</ol>' + (gid === 'hr' ? '<a class="g-toc-x" href="index.html#archive">学员档案与存档码 →</a>' : gid === 'biz' ? '<a class="g-toc-x" href="#redline">先看红线清单 →</a>' : '') +
      (sib.length ? '<p class="g-toc-h g-sib-h">同科室</p>' + sib.map(function (k) { var c = S.COURSES[k]; return '<a class="g-sib" href="' + c.href + '">' + esc(c.name) + ' →</a>'; }).join('') : '');
  }
  function body() {
    var rd = read();
    $('#g-body').innerHTML = D.sections.map(function (s, i) {
      var on = rd.indexOf(s.id) >= 0;
      return '<section class="g-sec' + (on ? ' done' : '') + '" id="' + s.id + '"><div class="g-sh"><span class="g-n">' + ('0' + (i + 1)).slice(-2) + '</span><div><p class="g-en">' + esc(s.en) + '</p><h2>' + esc(s.t) + '</h2></div></div>' +
        '<p class="g-lead">' + esc(s.lead) + '</p><div class="g-txt">' + rich(s.body) + '</div>' + (s.widget ? '<div class="g-widget" data-widget="' + s.widget + '"></div>' : '') +
        '<div class="g-ft"><button type="button" class="g-mark" data-mark="' + s.id + '" aria-pressed="' + on + '">' + (on ? '✓ 已读' : '标记为已读') + '</button>' +
        (i < D.sections.length - 1 ? '<a href="#' + D.sections[i + 1].id + '" class="g-next">下一篇：' + esc(D.sections[i + 1].t) + ' ↓</a>' : '<a href="index.html#divisions" class="g-next">回科室总览 →</a>') + '</div></section>';
    }).join('');
  }

  /* ---------- 交互小部件 ---------- */
  var WIDGETS = {
    'law-judge': function (el) {
      var C = window.IKT_LAWCASES; if (!C) return;
      var LB = { ok: '可以做', no: '不可以', ask: '先确认授权' }, ans = {};
      function draw() {
        var n = Object.keys(ans).length, right = Object.keys(ans).filter(function (k) { return ans[k] === C[k].a; }).length;
        el.innerHTML = '<p class="lj-h"><b>情景判断</b><span>已答 ' + n + ' / ' + C.length + (n ? ' · 与参考答案一致 ' + right + ' 题' : '') + '</span>' + (n ? '<button type="button" class="lj-reset">重来</button>' : '') + '</p><ol class="lj">' +
          C.map(function (c, i) {
            var my = ans[i];
            return '<li class="' + (my ? (my === c.a ? 'hit' : 'miss') : '') + '"><p class="lj-s">' + esc(c.s) + '</p><div class="lj-b" role="group" aria-label="第 ' + (i + 1) + ' 题">' +
              ['ok', 'ask', 'no'].map(function (k) { return '<button type="button" data-q="' + i + '" data-a="' + k + '" aria-pressed="' + (my === k) + '" class="lj-' + k + (my && c.a === k ? ' ref' : '') + '">' + LB[k] + '</button>'; }).join('') + '</div>' +
              (my ? '<p class="lj-w"><b>参考答案：' + LB[c.a] + '</b>' + (my === c.a ? '' : '（你选了“' + LB[my] + '”）') + '。' + esc(c.why) + '</p>' : '') + '</li>';
          }).join('') + '</ol>';
      }
      el.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('lj-reset')) { ans = {}; draw(); return; }
        if (b.dataset.q != null) { ans[b.dataset.q] = b.dataset.a; draw(); var li = el.querySelectorAll('.lj > li')[+b.dataset.q]; if (li) li.querySelector('[data-a="' + b.dataset.a + '"]').focus(); }
      });
      draw();
    },
    'contest-table': function (el) {
      var C = window.IKT_CONTEST; if (!C) return;
      var sortBy = 'score', trk = 'all';
      C.list.forEach(function (c) { c.score = Math.round(((c.v * 2 + c.e * 1.5 - c.t - c.d * 0.5) - (2 + 1.5 - 5 - 2.5)) / ((10 + 7.5 - 1 - 0.5) - (2 + 1.5 - 5 - 2.5)) * 100); });
      var dots = function (n, cls) { var h = ''; for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return '<span class="ct-dots ' + (cls || '') + '" aria-label="' + n + ' / 5">' + h + '</span>'; };
      function draw() {
        var rows = C.list.filter(function (c) { return trk === 'all' || c.trk === trk; }).slice().sort(function (a, b) {
          if (sortBy === 'v') return b.v - a.v || b.score - a.score; if (sortBy === 'e') return b.e - a.e || b.score - a.score; if (sortBy === 't') return a.t - b.t || b.score - a.score; return b.score - a.score; });
        el.innerHTML = '<div class="ct-ctl"><span>排序</span>' + [['score', '综合推荐'], ['v', '含金量'], ['e', '入门友好'], ['t', '时间成本低']].map(function (x) { return '<button type="button" data-sort="' + x[0] + '" aria-pressed="' + (sortBy === x[0]) + '">' + x[1] + '</button>'; }).join('') +
          '</div><div class="ct-ctl"><span>方向</span><button type="button" data-trk="all" aria-pressed="' + (trk === 'all') + '">全部</button>' + Object.keys(C.tracks).map(function (k) { return '<button type="button" data-trk="' + k + '" aria-pressed="' + (trk === k) + '">' + C.tracks[k] + '</button>'; }).join('') + '</div>' +
          '<div class="ct-wrap"><table class="ct"><thead><tr><th>#</th><th>竞赛</th><th>方向</th><th>综合</th><th>含金量</th><th>难度</th><th>时间成本</th><th>入门友好</th></tr></thead><tbody>' + rows.map(function (c, i) {
            return '<tr><td class="n">' + (i + 1) + '</td><td><details><summary><b>' + esc(c.n) + '</b></summary><p>' + esc(c.note) + '</p><p class="ct-meta">形式：' + esc(c.team) + '　·　时间：' + esc(c.when) + '</p></details></td><td><span class="ct-trk ct-' + c.trk + '">' + C.tracks[c.trk] + '</span></td><td class="ct-score"><b>' + c.score + '</b></td><td>' + dots(c.v, 'v') + '</td><td>' + dots(c.d, 'd') + '</td><td>' + dots(c.t, 't') + '</td><td>' + dots(c.e, 'e') + '</td></tr>';
          }).join('') + '</tbody></table></div><p class="ct-foot">点击竞赛名称展开说明。评分为编者主观参考（1~5），级别认定以本校文件为准。</p>';
      }
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-sort],[data-trk]'); if (!b) return; if (b.dataset.sort) sortBy = b.dataset.sort; if (b.dataset.trk) trk = b.dataset.trk; draw(); });
      draw();
    },
    'contest-route': function (el) {
      var C = window.IKT_CONTEST; if (!C) return;
      var MJ = { auto: '自动化', cs: '计算机科学', sec: '网络安全' }, major = null, pref = null;
      try { major = localStorage.getItem('ikt-major'); } catch (e) {} if (!MJ[major]) major = 'cs';
      function draw() {
        var R = C.routes[pref];
        el.innerHTML = '<div class="ct-ctl"><span>专业</span>' + Object.keys(MJ).map(function (k) { return '<button type="button" data-mj="' + k + '" aria-pressed="' + (major === k) + '">' + MJ[k] + '</button>'; }).join('') + '</div>' +
          '<div class="ct-ctl"><span>我更喜欢</span>' + Object.keys(C.routes).map(function (k) { return '<button type="button" data-pf="' + k + '" aria-pressed="' + (pref === k) + '">' + C.routes[k].name + '</button>'; }).join('') + '</div>' +
          (R ? '<div class="cr"><p class="cr-h"><b>' + MJ[major] + ' × ' + R.name + '</b><small>' + R.en + '</small></p><ol>' + R.steps.map(function (s) { return '<li><span>' + esc(s[0]) + '</span><p>' + esc(s[1]) + '</p></li>'; }).join('') + '</ol><p class="cr-tip">' + esc(R.tip[major]) + '</p>' +
            '<p class="cr-list">这条路线涉及的竞赛：' + C.list.filter(function (c) { return { algo: 'algo', proj: 'soft', hw: 'hw', innov: 'innov', secp: 'sec', math: 'math' }[pref] === c.trk; }).map(function (c) { return esc(c.n); }).join('、') + '</p></div>' : '<p class="cr-empty">选一个你更喜欢的方式，看对应的路线。</p>');
      }
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-mj],[data-pf]'); if (!b) return; if (b.dataset.mj) { major = b.dataset.mj; try { localStorage.setItem('ikt-major', major); } catch (er) {} } if (b.dataset.pf) pref = b.dataset.pf; draw(); });
      draw();
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mark]'); if (b) { var on = b.getAttribute('aria-pressed') !== 'true'; setRead(b.dataset.mark, on);
      b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✓ 已读' : '标记为已读'; b.closest('.g-sec').classList.toggle('done', on); hero(); toc(); spy(); return; }
    var cp = e.target.closest('[data-copycode]'); if (cp) { var code = cp.parentNode.querySelector('code').textContent; try { navigator.clipboard.writeText(code).then(function () { cp.textContent = '已复制'; }); } catch (er) {} return; }
    var j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); var el = document.getElementById(j.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  });
  var tocQ = false;
  function spy() {
    var cur = null; D.sections.forEach(function (s) { var el = document.getElementById(s.id); if (el && el.getBoundingClientRect().top < innerHeight * 0.35) cur = s.id; });
    [].forEach.call(document.querySelectorAll('#g-toc a[href^="#"]'), function (a) { a.classList.toggle('cur', a.getAttribute('href') === '#' + cur); });
  }
  addEventListener('scroll', function () { if (!tocQ) { tocQ = true; requestAnimationFrame(function () { tocQ = false; spy(); }); } }, { passive: true });
  hero(); toc(); body(); spy();
  [].forEach.call(document.querySelectorAll('[data-widget]'), function (el) { var f = WIDGETS[el.dataset.widget]; if (f) f(el); });
  if (location.hash.length > 1) setTimeout(function () { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }, 80);
})();
