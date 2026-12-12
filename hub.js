/* 总辖构件科 · 首页：科室图、专业路线、学员档案 */
(function () {
  'use strict';
  var S = window.IKT_SEC; if (!S) return;
  var $ = function (q, r) { return (r || document).querySelector(q); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var MAJ = { auto: '自动化', cs: '计科', sec: '网安' };
  function bar(p) { var r = p[1] ? p[0] / p[1] : 0; return '<span class="pbar"><i style="width:' + (r * 100).toFixed(1) + '%"></i></span>'; }

  /* ---------- 首屏：统计 + 继续学习 ---------- */
  function stats() {
    var open = S.SECTIONS.filter(function (s) { return s.kind === 'learn' && s.status === 'open'; }).length;
    var learn = S.SECTIONS.filter(function (s) { return s.kind === 'learn'; }).length;
    var a = 0, b = 0, ids = Object.keys(S.COURSES).filter(function (id) { return !S.COURSES[id].guide; });
    ids.forEach(function (id) { var p = S.courseProg(id); a += p[0]; b += p[1]; });
    var gs = Object.keys(S.COURSES).length - ids.length;
    $('#hub-stats').innerHTML = '<div><dt>开放的学习科室</dt><dd>' + open + '<small> / ' + learn + '</small></dd></div><div><dt>开放课程</dt><dd>' + ids.length + '<small> 门 · ' + b + ' 课时 · 另有 ' + gs + ' 份指南</small></dd></div><div><dt>你的进度</dt><dd>' + Math.round(a / b * 100) + '<small>%</small></dd></div>';
    $('#hdr-progress').textContent = 'HUB / ' + ('0' + a).slice(-2);
    var last = null; try { last = localStorage.getItem('ikt-last'); } catch (e) {}
    var c = S.COURSES[last], el = $('#hh-continue');
    quick(last);
    // 上次学的是 ORDER 里的课程：已在下方直达条里标“继续”，这里不再重复；指南等其他条目仍用这个链接
    if (c && (S.ORDER || []).indexOf(last) >= 0) { el.hidden = true; return; }
    if (c) { var p = S.courseProg(last); el.hidden = false; el.href = c.href; el.innerHTML = '继续：' + esc(c.name) + ' <em>' + p[0] + ' / ' + p[1] + ' ' + c.unit + '</em>'; }
  }

  /* ---------- 首屏：开放课程直达条（按 IKT_SEC.ORDER；上次学的排第一并标“继续”） ---------- */
  function quick(last) {
    var box = $('#hh-quick'); if (!box) return;
    var ids = (S.ORDER || []).filter(function (id) { return S.COURSES[id]; });
    if (!ids.length) { box.hidden = true; return; }
    var rank = {}; ids.forEach(function (id, i) { rank[id] = i; });
    if (rank[last] !== undefined) ids = [last].concat(ids.filter(function (id) { return id !== last; }));
    box.innerHTML = '<p class="hq-h"><span>开放课程</span><small>' + (rank[last] !== undefined ? '上次学的排在最前 · 其余按推荐顺序' : '按推荐顺序 · 点卡片直接进入') + '</small></p><div class="hq-list">' +
      ids.map(function (id) {
        var c = S.COURSES[id], p = S.courseProg(id), sec = S.BY[c.sec], cur = id === last;
        return '<a class="hq-c' + (cur ? ' cur' : '') + '" href="' + c.href + '" style="--sc:' + (sec ? sec.c : '#1d2124') + '">' +
          '<span class="hq-n">' + (cur ? '<b>继续</b>' : '') + ('0' + (rank[id] + 1)).slice(-2) + '<i>' + (SHORT[c.sec] || '') + '</i></span>' +
          '<strong>' + esc(c.name) + '</strong>' + bar(p) + '<em>' + p[0] + ' / ' + p[1] + ' ' + c.unit + '</em></a>';
      }).join('') + '</div><a class="hq-all" href="#divisions" data-jump="divisions">全部科室与指南 ↓</a>';
    box.hidden = false;
  }

  /* ---------- 首屏：科室图（圆环） ---------- */
  var SHORT = { struct: '结构', energy: '能量', arts: '源石技艺', eco: '生态', eng: '工程', def: '防卫', expl: '考察', biz: '商务', hr: '人事' };
  function map() {
    var ring = S.SECTIONS.filter(function (s) { return s.id !== 'hub'; }), W = 420, cx = 210, cy = 210, R = 148;
    var nodes = ring.map(function (s, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / ring.length, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      var lx = cx + (R + 34) * Math.cos(a), ly = cy + (R + 34) * Math.sin(a), anc = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
      var open = s.status === 'open';
      return '<a href="#sec-' + s.id + '" class="mn' + (open ? ' on' : '') + '" data-sec="' + s.id + '" style="--sc:' + s.c + '"><title>' + s.name + (open ? '（开放）' : '（筹建中）') + '</title>' +
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="sp"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (open ? 11 : 8) + '" class="dot"/>' +
        (open ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="18" class="halo"/>' : '') +
        '<text x="' + (lx + (anc === 'start' ? -12 : anc === 'end' ? 12 : 0)).toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + anc + '">' + SHORT[s.id] + '</text></a>';
    }).join('');
    $('#hub-map').innerHTML = '<svg viewBox="-30 -10 ' + (W + 60) + ' ' + (W + 20) + '" role="img" aria-label="十个科室示意图：中心是总辖构件科，外圈九个科室，亮起的已开放">' +
      '<defs><radialGradient id="hm-g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#c5d23e" stop-opacity=".28"/><stop offset="1" stop-color="#c5d23e" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R + 2) + '" class="rg"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (R - 46) + '" class="rg2"/>' +
      '<g class="sweep">' + (matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : '<animateTransform attributeName="transform" type="rotate" from="0 ' + cx + ' ' + cy + '" to="360 ' + cx + ' ' + cy + '" dur="9s" repeatCount="indefinite"/>') + '<path d="M' + cx + ' ' + cy + ' L' + cx + ' ' + (cy - R) + ' A' + R + ' ' + R + ' 0 0 1 ' + (cx + R * Math.sin(Math.PI / 5)).toFixed(1) + ' ' + (cy - R * Math.cos(Math.PI / 5)).toFixed(1) + ' Z" fill="url(#hm-g)"/></g>' +
      nodes + '<circle cx="' + cx + '" cy="' + cy + '" r="40" class="core"/><text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" class="ct">总辖构件科</text><text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" class="ce">HUB · YOU ARE HERE</text></svg>' +
      '<p class="hm-cap"><span><i class="k on"></i>开放</span><span><i class="k"></i>筹建中</span><span>点击科室跳到介绍</span></p>';
  }

  /* ---------- 科室卡片 ---------- */
  function ccLine(s) {
    if (!s.contract) return '';
    if (S.unlocked(s.id)) return '<p class="dv-cc on"><span>危机合约</span><a href="contract.html?d=' + s.id + '">权限已登记 · 进入终端 →</a></p>';
    return '<p class="dv-cc" title="完成本科室课程后会下发一串权限码"><span>危机合约</span><b>▒▒▒▒▒▒▒▒</b><em>权限未登记</em></p>';
  }
  function card(s) {
    var open = s.status === 'open', hub = s.id === 'hub';
    var tags = s.majors.map(function (m) { return '<i class="mj mj-' + m + '">' + MAJ[m] + '</i>'; }).join('');
    var courses = s.courses.map(function (id) {
      var c = S.COURSES[id], p = S.courseProg(id);
      return '<a class="dv-c" href="' + c.href + '"><b>' + esc(c.name) + '</b>' + bar(p) + '<em>' + p[0] + ' / ' + p[1] + ' ' + c.unit + '</em></a>';
    }).join('');
    var plan = s.plan.length ? '<p class="dv-plan"><span>' + (s.courses.length ? '后续计划' : '计划内容') + '</span>' + s.plan.map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</p>' : '';
    var st = hub ? '<span class="dv-st here">你在这里</span>' : open ? '<span class="dv-st open">开放</span>' : '<span class="dv-st">筹建中</span>';
    var extra = s.id === 'hr' ? '<a class="dv-c" href="#archive" data-jump="archive"><b>学员档案与存档码</b><em>本页下方 ↓</em></a>' : hub ? '<a class="dv-c" href="#route" data-jump="route"><b>专业路线规划</b><em>本页下方 ↓</em></a>' : '';
    return '<article class="dv' + (hub ? ' dv-hub' : '') + (open ? ' is-open' : '') + '" id="sec-' + s.id + '" style="--sc:' + s.c + '" data-sec="' + s.id + '">' +
      '<div class="dv-h"><div><h3>' + s.name + '</h3><small>' + s.en + '</small></div>' + st + '</div>' +
      '<dl class="dv-ann"><div><dt>设定职能</dt><dd>' + esc(s.lore) + '</dd></div><div><dt>本站职能</dt><dd>' + esc(s.role) + '</dd></div><div><dt>为何对应</dt><dd>' + esc(s.why) + '</dd></div><div><dt>适合谁</dt><dd>' + (tags ? '<span class="mjs">' + tags + '</span>' : '') + esc(s.who) + '</dd></div></dl>' +
      (courses || extra ? '<div class="dv-cs">' + courses + extra + '</div>' : '') + plan + ccLine(s) + '</article>';
  }
  function org() {
    var hub = S.BY.hub, learn = S.SECTIONS.filter(function (s) { return s.kind === 'learn'; }), sup = S.SECTIONS.filter(function (s) { return s.kind === 'support'; });
    $('#org').innerHTML = card(hub) +
      '<div class="org-g"><h3 class="org-t"><span>学习科室</span><small>' + learn.length + ' 个 · 每个科室负责一类专业知识</small></h3><div class="org-grid">' + learn.map(card).join('') + '</div></div>' +
      '<div class="org-g"><h3 class="org-t"><span>支援科室</span><small>' + sup.length + ' 个 · 资料、竞赛与档案</small></h3><div class="org-grid">' + sup.map(card).join('') + '</div></div>';
  }

  /* ---------- 专业路线 ---------- */
  var MK = 'ikt-major', major = null; try { major = localStorage.getItem(MK); } catch (e) {}
  function picker() {
    $('#major-pick').innerHTML = Object.keys(S.MAJORS).map(function (k) {
      var M = S.MAJORS[k]; return '<button type="button" data-major="' + k + '" aria-pressed="' + (k === major) + '"><b>' + M.name + '</b><small>' + M.en + '</small></button>';
    }).join('') + '<button type="button" class="mp-clear" data-major="">清除选择</button>';
  }
  function route() {
    picker();
    var out = $('#route-out'), M = S.MAJORS[major];
    document.body.classList.toggle('route-on', !!M);
    if (M) document.body.setAttribute('data-major', major); else document.body.removeAttribute('data-major');
    [].forEach.call(document.querySelectorAll('.dv, .mn'), function (el) { el.classList.remove('hl'); });
    if (!M) { out.innerHTML = '<p class="ro-empty">还没有选专业。选一个，这里会列出建议的学习顺序。</p>'; return; }
    var used = {};
    out.innerHTML = '<p class="ro-note">' + esc(M.note) + '</p><ol class="ro-steps">' + M.steps.map(function (st, i) {
      var sec = S.BY[st.sec]; used[st.sec] = 1;
      var cs = [].concat(st.course || []), items = st.items.map(function (name, j) {
        var id = cs[j] !== undefined ? cs[j] : null, c = id && S.COURSES[id];
        if (c) { var p = S.courseProg(id); return '<a class="ro-i open" href="' + c.href + '">' + esc(name) + ' <em>' + p[0] + '/' + p[1] + '</em></a>'; }
        return '<span class="ro-i">' + esc(name) + ' <em>筹建中</em></span>';
      }).join('');
      return '<li style="--sc:' + sec.c + '"><span class="ro-n">' + ('0' + (i + 1)).slice(-2) + '</span><div><p class="ro-h"><a href="#sec-' + sec.id + '" class="ro-sec">' + sec.name + '</a>' + esc(st.t) + '</p><p class="ro-items">' + items + '</p></div></li>';
    }).join('') + '</ol>';
    Object.keys(used).forEach(function (id) { [].forEach.call(document.querySelectorAll('[data-sec="' + id + '"]'), function (el) { el.classList.add('hl'); }); });
    var h = S.BY.hub; [].forEach.call(document.querySelectorAll('[data-sec="hub"]'), function (el) { el.classList.add('hl'); }); void h;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-major]'); if (!b) return;
    major = b.dataset.major || null; try { major ? localStorage.setItem(MK, major) : localStorage.removeItem(MK); } catch (er) {}
    route();
  });

  /* ---------- 学员档案 ---------- */
  function arch() {
    var rows = Object.keys(S.COURSES).map(function (id) {
      var c = S.COURSES[id], p = S.courseProg(id), sec = S.BY[c.sec];
      return '<tr><td><i class="sw" style="--sc:' + sec.c + '"></i>' + sec.name + '</td><td><a href="' + c.href + '">' + esc(c.name) + '</a></td><td>' + bar(p) + '</td><td class="num">' + p[0] + ' / ' + p[1] + ' ' + c.unit + '</td></tr>';
    }).join('');
    var codes = S.SECTIONS.filter(function (s) { return s.contract; }).map(function (s) {
      var done = S.sectionDone(s.id), un = S.unlocked(s.id);
      return '<li style="--sc:' + s.c + '"><b>' + s.name + '</b>' + (done ? '<code>' + esc(S.codeFor(s.id)) + '</code>' : '<span class="redact">▒▒-▒▒▒-▒▒▒▒-▒▒▒▒</span>') +
        '<small>' + (un ? '已登记 · <a href="contract.html?d=' + s.id + '">进入终端 →</a>' : done ? '已下发：在本科室课程页最上方的终端编号处输入' : '下发条件：' + esc(s.contract.rule)) + '</small></li>';
    }).join('');
    $('#arch').innerHTML =
      '<div class="ar-card ar-prog"><h3>进度总表</h3><table><thead><tr><th>科室</th><th>课程</th><th>进度</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h3 class="ar-sub">合约权限码</h3><ul class="ar-codes">' + codes + '</ul></div>' +
      '<div class="ar-card ar-io"><h3>存档码</h3>' +
      '<p>存档码把本站在这台设备上的全部记录（各课进度、答题记录、动手任务勾选、合约进度和偏好设置）打包成一串文字。它不含姓名、账号或任何个人信息。</p>' +
      '<div class="row"><button type="button" class="primary" id="ar-make">生成存档码 <span>↗</span></button><button type="button" id="ar-file">下载存档文件 .json</button></div>' +
      '<div id="ar-out" hidden><textarea id="ar-code" readonly rows="4" aria-label="存档码"></textarea><div class="row"><button type="button" id="ar-copy">复制存档码</button><span class="subtle" id="ar-len"></span></div></div>' +
      '<h3 class="ar-sub">导入存档</h3><p>把存档码粘贴到下面，或选择之前下载的 .json 文件。导入会覆盖这台设备上的同名记录。</p>' +
      '<textarea id="ar-in" rows="3" placeholder="IKT1:……" aria-label="粘贴存档码"></textarea>' +
      '<div class="row"><button type="button" id="ar-check">检查存档</button><label class="ar-filepick">选择文件<input type="file" id="ar-pick" accept=".json,application/json,.txt"></label></div>' +
      '<div id="ar-msg" class="ar-msg" role="status" aria-live="polite"></div>' +
      '<p class="ar-note">以后如果接入云同步，存档格式里已经预留了同步字段；现有存档码会继续可用。</p></div>';
    var pending = null;
    $('#ar-make').onclick = function () { var c = S.archive.exportCode(); $('#ar-out').hidden = false; $('#ar-code').value = c; $('#ar-len').textContent = '共 ' + c.length + ' 个字符 · 末尾 8 位是校验码，复制时不要漏掉'; $('#ar-code').select(); };
    $('#ar-copy').onclick = function () { var t = $('#ar-code'); t.select(); try { navigator.clipboard.writeText(t.value).then(function () { $('#ar-copy').textContent = '已复制'; }); } catch (e) { document.execCommand('copy'); } };
    $('#ar-file').onclick = function () { S.archive.download(); };
    function check(text) {
      var r = S.archive.parse(text), m = $('#ar-msg');
      if (!r.ok) { pending = null; m.className = 'ar-msg bad'; m.textContent = r.msg; return; }
      pending = r; var when = r.data.at ? new Date(r.data.at) : null;
      m.className = 'ar-msg ok';
      m.innerHTML = '存档有效：' + (when && !isNaN(when) ? '生成于 ' + when.toLocaleString() + '，' : '') + '包含 ' + r.keys.length + ' 项记录。<div class="row"><button type="button" class="primary" id="ar-apply">确认导入并刷新 <span>↗</span></button><button type="button" id="ar-cancel">取消</button></div>';
      $('#ar-apply').onclick = function () { var n = S.archive.apply(pending); m.textContent = '已写入 ' + n + ' 项记录，正在刷新……'; setTimeout(function () { location.reload(); }, 500); };
      $('#ar-cancel').onclick = function () { pending = null; m.textContent = ''; m.className = 'ar-msg'; };
    }
    $('#ar-check').onclick = function () { check($('#ar-in').value); };
    $('#ar-pick').onchange = function () { var f = this.files[0]; if (!f) return; if (f.size > 2e6) { $('#ar-msg').className = 'ar-msg bad'; $('#ar-msg').textContent = '文件太大，不像是 IKT 存档。'; return; } var rd = new FileReader(); rd.onload = function () { $('#ar-in').value = String(rd.result).slice(0, 2e6); check(rd.result); }; rd.readAsText(f); };
  }

  /* ---------- 页内导航 ---------- */
  function jump(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-jump]'); if (!b) return; e.preventDefault(); jump(b.dataset.jump); history.replaceState(null, '', '#' + b.dataset.jump); });
  function spy() {
    var navs = [].slice.call(document.querySelectorAll('header nav [data-jump]')), q = false;
    function upd() {
      q = false; var best = 'divisions';
      navs.forEach(function (b) { var el = document.getElementById(b.dataset.jump); if (el && el.getBoundingClientRect().top < innerHeight * 0.4) best = b.dataset.jump; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) best = navs[navs.length - 1].dataset.jump;
      navs.forEach(function (b) { var on = b.dataset.jump === best; if (b.classList.contains('active') !== on) b.classList.toggle('active', on); });
    }
    addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  /* ---------- 3D 档案界面 ---------- */
  var b3 = $('#hub-3d');
  if (b3) b3.onclick = function () { try { localStorage.setItem('ikt-home-mode', '3d'); } catch (e) {} location.href = 'index.html'; };
  // 从课程页返回（?file=课程）：滚到这门课所在的科室卡片
  var back = (location.search.match(/[?&]file=([a-z0-9]+)/) || [])[1];
  if (back && S.COURSES[back] && !location.hash) setTimeout(function () { var el = document.getElementById('sec-' + S.COURSES[back].sec); if (el) el.scrollIntoView({ block: 'center' }); }, 80);
  // 三维首页的面板指定了专业（#route=auto）
  var rm = location.hash.match(/^#route=(auto|cs|sec)$/);
  if (rm) { major = rm[1]; try { localStorage.setItem(MK, major); } catch (e) {} location.hash = '#route'; }

  $('#about-disclaim').textContent = S.DISCLAIMER;
  stats(); map(); org(); route(); arch(); spy();
  window.addEventListener('storage', function () { stats(); org(); route(); arch(); });
  if (location.hash.length > 1) setTimeout(function () { jump(location.hash.slice(1)); }, 60);
})();
