/* 危机合约终端 */
(function () {
  'use strict';
  var S = window.IKT_SEC, D = window.CC_DATA; if (!S || !D) return;
  var $ = function (q, r) { return (r || document).querySelector(q); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var sid = (new URLSearchParams(location.search).get('d') || '').replace(/[^a-z]/g, '');
  var SEC = S.BY[sid], DATA = D[sid];
  $('#cc-disc').textContent = S.DISCLAIMER;
  /* 离开终端：走退出转场 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('#cc-back, a[data-out]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); S.ccShift('out', SEC ? sid : 'hub', a.getAttribute('href'), a.dataset.label || '科室总览');
  });

  /* ---------- 文本渲染 ---------- */
  function inl(t) {
    return esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/【([^】]+)】/g, '<b class="lead">$1</b>');
  }
  function hl(code) {
    var KW = /\b(int|long|unsigned|double|char|void|const|return|for|while|if|else|continue|break|auto|typedef|struct|string|vector|pair|tuple|array|priority_queue|using|namespace|include|sizeof|static|true|false)\b/g;
    return code.split('\n').map(function (line) {
      var m = line.match(/^(.*?)(\/\/.*|\/\*.*)$/), body = m ? m[1] : line, com = m ? m[2] : '';
      var h = esc(body).replace(/(&quot;[^&]*?&quot;|"[^"]*")/g, '<i class="s">$1</i>').replace(KW, '<i class="k">$1</i>').replace(/^(\s*#\w+)/, '<i class="p">$1</i>');
      return h + (com ? '<i class="c">' + esc(com) + '</i>' : '');
    }).join('\n');
  }
  function rich(t) {
    var blocks = [], s = String(t).replace(/```(\w*)\n([\s\S]*?)```/g, function (_, l, c) { blocks.push(c.replace(/\n$/, '')); return '\u0000' + (blocks.length - 1) + '\u0000'; });
    return s.split(/\n{2,}/).map(function (p) {
      p = p.trim(); if (!p) return '';
      var cm = p.match(/^\u0000(\d+)\u0000([\s\S]*)$/);
      if (cm) return '<pre class="cc-code">' + hl(blocks[+cm[1]]) + '</pre>' + (cm[2].trim() ? '<p>' + inl(cm[2].trim()) + '</p>' : '');
      var lines = p.split('\n');
      if (lines.every(function (l) { return /^- /.test(l); })) return '<ul>' + lines.map(function (l) { return '<li>' + inl(l.slice(2)) + '</li>'; }).join('') + '</ul>';
      return '<p>' + lines.map(inl).join('<br>') + '</p>';
    }).join('');
  }

  /* ---------- 状态 ---------- */
  function st() { return S.cc(); }
  function key(c) { return sid + '/' + c.id; }
  function hintN(c) { return st().hint[key(c)] || 0; }
  function solved(c) { return !!st().solved[key(c)]; }
  function eff(c) { return Math.max(0, c.risk - (hintN(c) ? 1 : 0)); }
  function score() { return DATA.list.reduce(function (a, c) { return a + (solved(c) ? eff(c) : 0); }, 0); }
  var MAX = 0; if (DATA) MAX = DATA.list.reduce(function (a, c) { return a + c.risk; }, 0);
  function rank(sc) {
    var R = [[0, '见习观察员', 'OBSERVER'], [4, '外勤研究员', 'FIELD RESEARCHER'], [9, '主任研究员', 'LEAD RESEARCHER'], [14, '科室特许研究员', 'DIVISION CLEARANCE'], [MAX, '满风险 · 总辖特许', 'MAXIMUM RISK']];
    var r = R[0]; R.forEach(function (x) { if (sc >= x[0]) r = x; }); return r;
  }
  function dec(e) { try { var b = atob(e), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return JSON.parse(new TextDecoder().decode(u).split('').reverse().join('')); } catch (er) { return null; } }
  function check(f, raw) {
    var A = dec(f.e); if (!A) return false; var v = String(raw || '').trim();
    if (f.k === 'int') {
      v = v.replace(/[\s,，_]/g, '');
      var n; try { if (/^0x[0-9a-f]+$/i.test(v)) n = BigInt(v).toString(); else if (/^[+-]?\d+$/.test(v)) n = BigInt(v.replace(/^\+/, '')).toString(); else return false; } catch (er) { return false; }
      return n === String(A.a) || A.alt.indexOf(n) >= 0;
    }
    v = v.replace(/[\s,，]/g, '').replace(/[^0-9eE.+\-]/g, ''); var x = parseFloat(v); if (!isFinite(x)) return false;
    return Math.abs(x - A.a) <= Math.max(A.abs, A.rel * Math.abs(A.a)) + 1e-12;
  }

  /* ---------- 拒绝访问 ---------- */
  function denied(msg) {
    document.body.classList.add('cc-denied');
    $('#cc-main').innerHTML = '<section class="cc-deny"><p class="cc-k">ACCESS DENIED · 权限未登记</p><h1>' + esc(msg.h) + '</h1><p>' + msg.p + '</p><div class="cc-row">' + msg.btn + '<a class="cc-btn ghost" href="index.html" data-out data-label="科室总览">回科室总览</a></div></section>';
    [].forEach.call(document.querySelectorAll('[data-term]'), function (b) { b.onclick = function () { S.openTerm(b.dataset.term); }; });
  }
  if (!SEC || !DATA) {
    var opts = S.SECTIONS.filter(function (s) { return s.contract; });
    denied({ h: '没有指定科室。', p: '目前开放危机合约的科室：' + opts.map(function (s) { return esc(s.name); }).join('、') + '。', btn: opts.map(function (s) { return '<a class="cc-btn" href="contract.html?d=' + s.id + '">' + esc(s.name) + '</a>'; }).join('') });
    return;
  }
  document.title = DATA.title + ' · 莱茵生命 · IKT 学习站';
  var back = S.COURSES[(function () { try { return localStorage.getItem('ikt-last'); } catch (e) { return ''; } })()];
  $('#cc-back').href = back && back.sec === sid ? back.href : 'index.html#sec-' + sid;
  $('#cc-back').dataset.label = back && back.sec === sid ? SEC.name + ' · ' + back.name : '科室总览 · ' + SEC.name;
  document.documentElement.style.setProperty('--sc', SEC.c);
  if (!S.unlocked(sid)) {
    denied({ h: '这台终端不对你开放。', p: '完成' + esc(SEC.name) + '的课程（' + esc(SEC.contract.rule) + '）后，系统会下发一串合约权限码；也可以申请资格审查，答对一道题直接登记。', btn: '<button class="cc-btn" type="button" data-term="' + sid + '">打开终端</button>' });
    return;
  }

  /* ---------- 主界面 ---------- */
  var other = S.SECTIONS.filter(function (s) { return s.contract && s.id !== sid && S.unlocked(s.id); });
  $('#cc-sw').innerHTML = other.map(function (s) { return '<a href="contract.html?d=' + s.id + '">切到 ' + esc(s.name) + ' →</a>'; }).join('');
  function pips(n, max, cls) { var h = ''; for (var i = 0; i < max; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="pips ' + (cls || '') + '">' + h + '</span>'; }
  function render() {
    var sc = score(), r = rank(sc), nSolved = DATA.list.filter(solved).length;
    $('#cc-main').innerHTML =
      '<section class="cc-hero"><div class="cc-hl"><p class="cc-k">' + esc(DATA.en) + '</p><h1>' + esc(DATA.title) + '</h1><p class="cc-intro">' + esc(DATA.intro) + '</p>' +
      '<ul class="cc-rules">' + DATA.rules.map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>' + (DATA.gen ? '<div class="cc-gen"><p class="cc-k">统一数据生成器 · GENERATOR</p>' + rich(DATA.gen) + '</div>' : '') + '</div>' +
      '<div class="cc-meter"><p class="cc-k">当前风险 · RISK</p><p class="cc-big"><b>' + ('0' + sc).slice(-2) + '</b><small>/ ' + MAX + '</small></p>' +
      '<p class="cc-rank"><b>' + r[1] + '</b><small>' + r[2] + '</small></p>' +
      '<div class="cc-bar"><i style="width:' + (sc / MAX * 100).toFixed(1) + '%"></i></div>' +
      '<p class="cc-stat"><span>已完成 ' + nSolved + ' / ' + DATA.list.length + '</span><span>借用情报 ' + DATA.list.filter(function (c) { return hintN(c) > 0; }).length + '</span></p>' +
      '<ol class="cc-ladder">' + [[4, '外勤研究员'], [9, '主任研究员'], [14, '科室特许研究员'], [MAX, '满风险 · 总辖特许']].map(function (x) { return '<li class="' + (sc >= x[0] ? 'on' : '') + '"><span>' + x[0] + '</span>' + x[1] + '</li>'; }).join('') + '</ol></div></section>' +
      '<section class="cc-list"><h2 class="cc-h2"><span>合约列表</span><small>CONTRACTS · ' + DATA.list.length + '</small></h2><div class="cc-grid">' + DATA.list.map(function (c, i) {
        var ok = solved(c), h = hintN(c) > 0;
        return '<button type="button" class="cc-card r' + c.risk + (ok ? ' done' : '') + '" data-open="' + c.id + '" style="--i:' + i + '">' +
          '<span class="cc-cid">' + c.id + '</span><span class="cc-name">' + esc(c.name) + '</span>' + pips(c.risk, 3) +
          '<span class="cc-brief">' + esc(c.brief) + '</span><span class="cc-tags">' + c.tags.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</span>' +
          '<span class="cc-state">' + (ok ? (h ? '已完成 · 借用情报 · 风险 ' + eff(c) : '已完成 · 风险 ' + c.risk) : '待接取 · 风险 ' + c.risk) + '</span></button>';
      }).join('') + '</div></section>';
  }

  /* ---------- 合约详情 ---------- */
  var modal = $('#cc-modal'), sheet = $('.cc-sheet', modal), lastFocus = null, cur = null;
  function open(id, push) {
    var c = DATA.list.filter(function (x) { return x.id === id; })[0]; if (!c) return; cur = c;
    lastFocus = document.activeElement; fill(); modal.hidden = false; document.body.classList.add('cc-lock');
    requestAnimationFrame(function () { modal.classList.add('on'); sheet.focus(); });
    if (push !== false) history.replaceState(null, '', '#' + id);
  }
  function close() {
    modal.classList.remove('on'); document.body.classList.remove('cc-lock'); cur = null;
    setTimeout(function () { if (!modal.classList.contains('on')) modal.hidden = true; }, 220);
    history.replaceState(null, '', location.pathname + location.search); render(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    else { var b = document.querySelector('[data-open]'); if (b) b.focus(); }
  }
  function fill() {
    var c = cur, ok = solved(c), n = hintN(c);
    sheet.innerHTML = '<div class="cc-m-top"><span class="cc-cid">' + c.id + '</span><span class="cc-k">' + esc(DATA.en) + '</span><button type="button" class="cc-x" data-close aria-label="关闭">ESC</button></div>' +
      '<h2 id="cc-m-title">' + esc(c.name) + pips(c.risk, 3) + '</h2><p class="cc-tags">' + c.tags.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</p>' +
      '<div class="cc-body">' + rich(c.body) + '</div>' +
      '<form class="cc-form" autocomplete="off" novalidate>' + c.f.map(function (f, i) {
        return '<label><span>' + esc(f.l) + (f.u ? ' <em>' + esc(f.u) + '</em>' : '') + '</span><input name="f' + i + '" inputmode="' + (f.k === 'int' ? 'text' : 'decimal') + '" spellcheck="false"' + (ok ? ' disabled placeholder="已完成"' : '') + '><i class="mk" aria-hidden="true"></i></label>';
      }).join('') + (ok ? '' : '<button type="submit" class="cc-btn">提交结果</button>') + '<p class="cc-msg" role="status" aria-live="polite">' + (ok ? '合约已完成。' : '') + '</p></form>' +
      '<div class="cc-hints"><p class="cc-k">情报 · INTEL ' + (n ? '<em>已借用：本合约风险 −1</em>' : '<em>借用任何一条，本合约风险 −1</em>') + '</p>' + c.hints.map(function (h, i) {
        return i < n ? '<div class="cc-hint on"><b>情报 ' + (i + 1) + '</b>' + rich(h) + '</div>' : (i === n ? '<button type="button" class="cc-hint-btn" data-hint>借用情报 ' + (i + 1) + '</button>' : '<div class="cc-hint lock">情报 ' + (i + 1) + ' · 需先借用上一条</div>');
      }).join('') + '</div>' +
      (ok ? '<div class="cc-know"><p class="cc-k">知识归档 · ARCHIVE</p>' + rich(c.know) + '</div><div class="cc-ref"><div class="cc-ref-h"><span class="cc-k">参考实现 · ' + c.lang + '</span><button type="button" class="cc-btn ghost sm" data-copy>复制代码</button></div><pre class="cc-code">' + hl(c.code) + '</pre></div>'
          : '<div class="cc-know lock"><p class="cc-k">知识归档 · ARCHIVE</p><p>提交正确后解锁：这道题背后的原理、常见变形与参考实现。</p></div>');
    var form = $('.cc-form', sheet);
    form.onsubmit = function (e) {
      e.preventDefault(); if (solved(c)) return;
      var all = true, any = false;
      c.f.forEach(function (f, i) { var inp = form['f' + i], v = inp.value; if (v.trim()) any = true; var good = check(f, v); all = all && good; inp.parentNode.classList.toggle('good', good && !!v.trim()); inp.parentNode.classList.toggle('bad', !good && !!v.trim()); });
      var msg = $('.cc-msg', form);
      if (!any) { msg.textContent = '先填结果。'; return; }
      if (all) {
        var s = st(); s.solved[key(c)] = Date.now(); S.ccSave(s);
        msg.className = 'cc-msg ok'; msg.textContent = '结果正确。合约完成，风险 +' + eff(c) + '。';
        sheet.classList.add('flash'); setTimeout(function () { fill(); sheet.classList.remove('flash'); $('.cc-know', sheet).scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 900);
      } else {
        var s2 = st(); s2.tries = s2.tries || {}; s2.tries[key(c)] = (s2.tries[key(c)] || 0) + 1; S.ccSave(s2);
        msg.className = 'cc-msg bad'; msg.textContent = c.f.length > 1 ? '有结果不对（标红的那一项）。检查单位、取整方式和数据生成顺序。' : '结果不对。检查数据生成顺序、溢出和边界。';
        sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake');
      }
    };
    var hb = $('[data-hint]', sheet); if (hb) hb.onclick = function () { var s = st(); s.hint[key(c)] = (s.hint[key(c)] || 0) + 1; S.ccSave(s); var y = sheet.scrollTop; fill(); sheet.scrollTop = y; };
    var cp = $('[data-copy]', sheet); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(c.code).then(function () { cp.textContent = '已复制'; }); } catch (e) {} };
    $('[data-close]', sheet).onclick = close;
  }
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { var f = [].slice.call(sheet.querySelectorAll('button:not([disabled]),input:not([disabled])')); if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  $('#cc-main').addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); });

  render();
  document.body.classList.add('cc-in');
  if (location.hash.length > 1) open(decodeURIComponent(location.hash.slice(1)), false);
})();
