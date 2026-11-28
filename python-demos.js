/* IKT · Python 实验台演示库（原创）。结构与 clang-demos.js 相同：
   { id, stage, tab, title, cfg, ctl, prob{d,look}, lang, code(cfg)→行数组, build(cfg)→帧数组, vars(f,cfg), doc, fig{title,hint,draw} } */
(function (root) {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const at = (lines, s, from) => { const i = lines.findIndex((l, k) => k >= (from || 0) && l.includes(s)); if (i < 0) throw new Error('找不到代码行：' + s); return i; };
const ARW = '<defs><marker id="car" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker></defs>';
const box = (x, y, w, h, cls) => '<rect class="cbox ' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>';
const term = (x, y, w, h, lines) => { let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cterm"/>' + tx(x + 12, y + 18, '终端', 'cterm-t', 'start');
  (lines || []).slice(-Math.floor((h - 26) / 18)).forEach((l, k) => { s += tx(x + 12, y + 40 + k * 18, l, /Error|Traceback|错误/.test(l) ? 'cterm-e' : 'cterm-l', 'start'); }); return s; };
const pyrepr = v => Array.isArray(v) ? '[' + v.map(pyrepr).join(', ') + ']' : typeof v === 'string' ? "'" + v + "'" : String(v);
const D = [];

/* ---------- 第 1 课：解释器逐行执行 ---------- */
D.push({
  id: 'interp', stage: 0, tab: '逐行执行', title: '解释器一行一行地读', cfg: { bug: 'none' },
  ctl: [{ k: 'bug', label: '程序里的问题', type: 'select', opts: [['none', '没有错误'], ['indent', '第 4 行多缩进了一格'], ['name', '第 3 行把 name 拼成了 nmae']] }],
  prob: { d: 'Python 不需要先编译成 .exe。解释器先检查整个文件的语法，然后从第一行开始逐行执行。选不同的错误，看看程序在什么时候停下：语法错误一行都不会执行，运行时错误会先执行前面的行。', look: '左边亮起的是正在执行的行，下面是终端里看到的内容。' },
  code: c => ['print("Hello, Python!")', 'name = "Amy"', 'print("你好，" + ' + (c.bug === 'name' ? 'nmae' : 'name') + ')', (c.bug === 'indent' ? '     ' : '') + 'print("再见")'],
  build(c) {
    const F = [{ line: 0, st: 0, out: [], names: [], note: '解释器先把整个文件读一遍，检查语法（缩进、括号、冒号等）。' }];
    if (c.bug === 'indent') {
      F.push({ line: 3, st: 0, err: 1, names: [], out: ['  File "hello.py", line 4', '    print("再见")', 'IndentationError: unexpected indent'], note: '第 4 行前面多了空格，Python 认为缩进不合法。语法检查没通过，所以连第 1 行都没有执行——终端里没有 Hello。' });
      return F;
    }
    F.push({ line: 0, st: 1, out: ['Hello, Python!'], names: [], note: '语法没问题，开始执行第 1 行：print 把字符串输出到终端。' });
    F.push({ line: 1, st: 1, out: ['Hello, Python!'], names: ['name'], note: '第 2 行：创建字符串对象 "Amy"，让名字 name 指向它。' });
    if (c.bug === 'name') {
      F.push({ line: 2, st: 1, err: 1, names: ['name'], out: ['Hello, Python!', 'Traceback (most recent call last):', '  File "hello.py", line 3, in <module>', "NameError: name 'nmae' is not defined"], note: '第 3 行用到 nmae，可是没有任何变量叫这个名字。这是运行时错误：前两行已经执行了，到这里才停下。读 Traceback 先看最后一行。' });
      return F;
    }
    F.push({ line: 2, st: 1, out: ['Hello, Python!', '你好，Amy'], names: ['name'], note: '第 3 行：两个字符串用 + 拼接后输出。' });
    F.push({ line: 3, st: 2, out: ['Hello, Python!', '你好，Amy', '再见'], names: ['name'], note: '最后一行执行完，程序自然结束。' });
    return F;
  },
  vars: f => [['状态', ['检查语法', '执行中', '已结束'][f.st] + (f.err ? '（出错停止）' : '')], ['已定义的名字', f.names.join(', ') || '—'], ['终端行数', f.out.length]],
  doc: { '状态': '解释器当前在做什么', '已定义的名字': '执行到这一步时已经存在的变量', '终端行数': '终端里已经输出了几行' },
  fig: { title: '终端输出', hint: '语法错误：一行都不执行；运行时错误：执行到出错的那一行为止。', draw(f) { return SV(520, 120, term(10, 8, 500, 104, f.out)); } }
});

/* ---------- 第 2 课：名字与对象 ---------- */
D.push({
  id: 'names', stage: 1, tab: '名字与对象', title: 'b = a 之后改 a，b 会变吗', cfg: { kind: 'int' },
  ctl: [{ k: 'kind', label: '对象的类型', type: 'select', opts: [['int', '整数（不可变）'], ['list', '列表（可变）']] }],
  prob: { d: 'Python 的变量是贴在对象上的“名字标签”。b = a 不会复制对象，只是让 b 也指向同一个对象。接下来“修改 a”：整数不能原地修改，只能造一个新对象；列表可以原地修改，两个名字都看得到变化。', look: '左边是名字，右边是内存里的对象，箭头表示“指向”。新创建的对象会高亮。' },
  code: c => c.kind === 'int' ? ['a = 5', 'b = a', 'a = a + 1', 'print(a, b)'] : ['a = [1, 2]', 'b = a', 'a.append(3)', 'print(a, b)'],
  build(c) {
    if (c.kind === 'int') return [
      { line: 0, objs: [['5', 'int']], ptr: { a: 0 }, nw: 0, note: '创建整数对象 5，名字 a 指向它。' },
      { line: 1, objs: [['5', 'int']], ptr: { a: 0, b: 0 }, note: 'b = a：没有新对象，b 和 a 指向同一个 5。' },
      { line: 2, objs: [['5', 'int'], ['6', 'int']], ptr: { a: 1, b: 0 }, nw: 1, note: 'a + 1 算出一个新的整数对象 6，然后把名字 a 移到 6 上。原来的 5 没有被改动，b 仍然指向它。' },
      { line: 3, objs: [['5', 'int'], ['6', 'int']], ptr: { a: 1, b: 0 }, out: '6 5', note: '输出 6 5：b 没有跟着变。' }];
    return [
      { line: 0, objs: [['[1, 2]', 'list']], ptr: { a: 0 }, nw: 0, note: '创建列表对象 [1, 2]，a 指向它。' },
      { line: 1, objs: [['[1, 2]', 'list']], ptr: { a: 0, b: 0 }, note: 'b = a：b 和 a 指向同一个列表，并没有复制。' },
      { line: 2, objs: [['[1, 2, 3]', 'list']], ptr: { a: 0, b: 0 }, nw: 0, note: 'append 在原来的列表对象里加了一个元素，对象还是那一个。' },
      { line: 3, objs: [['[1, 2, 3]', 'list']], ptr: { a: 0, b: 0 }, out: '[1, 2, 3] [1, 2, 3]', note: '两个名字看到的是同一个对象，所以 b 也“变了”。要独立副本，写 b = a.copy()。' }];
  },
  vars: f => [['a 指向', f.objs[f.ptr.a][0]], ['b 指向', f.ptr.b == null ? '（还没有 b）' : f.objs[f.ptr.b][0]], ['同一个对象？', f.ptr.b == null ? '—' : f.ptr.a === f.ptr.b ? '是（a is b）' : '否']],
  doc: { 'a 指向': '名字 a 当前贴在哪个对象上', 'b 指向': '名字 b 当前贴在哪个对象上', '同一个对象？': 'a is b 的结果' },
  fig: { title: '名字与对象', hint: '名字在左，对象在右。赋值改变的是箭头，不是对象。', draw(f) {
    let s = ARW; const ys = { a: 24, b: 84 };
    Object.keys(ys).forEach(n => { if (!(n in f.ptr)) return; s += box(14, ys[n], 50, 34) + tx(39, ys[n] + 22, n, 'cval'); });
    f.objs.forEach((o, k) => { const y = 14 + k * 60; s += box(220, y, 140, 44, f.nw === k ? 'new' : '') + tx(290, y + 20, o[0], 'cval sm') + tx(290, y + 37, o[1], 'caddr'); });
    Object.entries(f.ptr).forEach(([n, k]) => { s += '<path class="carrow" d="M66 ' + (ys[n] + 17) + ' L216 ' + (36 + k * 60) + '" marker-end="url(#car)"/>'; });
    if (f.out) s += tx(14, 150, '输出：' + f.out, 'fbest', 'start');
    return SV(400, 160, s);
  } }
});

/* ---------- 第 3 课：range 与 for ---------- */
D.push({
  id: 'range', stage: 2, tab: 'range 取值', title: 'range(start, stop, step) 生成哪些数', cfg: { a: 1, b: 10, st: 2 },
  ctl: [{ k: 'a', label: 'start', min: -5, max: 10 }, { k: 'b', label: 'stop（不包含）', min: -5, max: 15 }, { k: 'st', label: 'step', min: -3, max: 4 }],
  prob: { d: 'for 循环每一圈从 range 里取下一个数赋给 i。range 包含 start、不包含 stop；step 为负时倒着数。step 不能是 0。', look: '数轴上亮起的是本圈 i 的值，下面累积的是 total。' },
  code: c => ['total = 0', 'for i in range(' + c.a + ', ' + c.b + ', ' + c.st + '):', '    total += i', 'print(total)'],
  build(c) {
    if (c.st === 0) return [{ line: 1, seq: [], total: 0, err: 1, note: 'ValueError: range() arg 3 must not be zero——步长为 0 会永远停在原地，Python 直接报错。' }];
    const seq = []; for (let i = c.a; c.st > 0 ? i < c.b : i > c.b; i += c.st) { seq.push(i); if (seq.length > 40) break; }
    const F = [{ line: 0, seq, k: -1, total: 0, note: 'range(' + c.a + ', ' + c.b + ', ' + c.st + ') 会依次给出：' + (seq.length ? seq.join(', ') : '（空，一个数都没有）') + '。' }]; let t = 0;
    seq.forEach((v, k) => { F.push({ line: 1, seq, k, total: t, note: '第 ' + (k + 1) + ' 圈：i = ' + v + '。' }); t += v; F.push({ line: 2, seq, k, total: t, note: 'total += ' + v + '，total = ' + t + '。' }); });
    F.push({ line: 3, seq, k: -1, total: t, out: String(t), note: seq.length ? 'range 取完了，循环结束，输出 ' + t + '。' : 'range 是空的，循环体一次都没执行。检查一下 start、stop 和 step 的方向是否一致。' });
    return F;
  },
  vars: f => [['i', f.k >= 0 ? f.seq[f.k] : '—'], ['total', f.total], ['range 长度', f.seq.length]],
  doc: { i: '本圈从 range 里取出的数', total: '累加结果', 'range 长度': '循环体一共会执行几次' },
  fig: { title: 'range 生成的序列', hint: 'stop 本身永远不会出现在序列里。', draw(f) {
    let s = ''; if (f.err) return SV(400, 60, tx(10, 34, 'ValueError：step 不能为 0', 'cterm-e', 'start'));
    f.seq.slice(0, 16).forEach((v, k) => { s += box(8 + k * 34, 14, 30, 30, k === f.k ? 'hot' : k < f.k || f.k < 0 && f.out ? 'ok' : '') + tx(23 + k * 34, 34, v, 'cval sm'); });
    if (f.seq.length > 16) s += tx(8 + 16 * 34, 34, '…', 'fl', 'start');
    s += tx(8, 70, 'total = ' + f.total, 'fbest', 'start');
    return SV(Math.max(320, 20 + Math.min(17, f.seq.length) * 34), 80, s);
  } }
});

/* ---------- 第 4 课：列表的别名与副本 ---------- */
D.push({
  id: 'alias', stage: 3, tab: '列表副本', title: 'b = a 和 b = a.copy()', cfg: { mode: 'alias' },
  ctl: [{ k: 'mode', label: '第 2 行怎么写', type: 'select', opts: [['alias', 'b = a（同一个列表）'], ['copy', 'b = a.copy()（复制一份）'], ['sort', 'b = sorted(a)（新列表）']] }],
  prob: { d: '想“备份”一个列表再修改，最常见的错误是写 b = a。三种写法分别得到什么？之后对 b 排序并追加元素，a 会不会被影响？', look: '每个列表画成一排格子。两个名字指向同一排格子时，改一个两个都变。' },
  code: c => ['a = [3, 1, 2]', c.mode === 'alias' ? 'b = a' : c.mode === 'copy' ? 'b = a.copy()' : 'b = sorted(a)', 'b.sort()', 'b.append(9)', 'print(a)', 'print(b)'],
  build(c) {
    const same = c.mode === 'alias'; let A = [3, 1, 2], B = same ? A : c.mode === 'copy' ? A.slice() : A.slice().sort((x, y) => x - y);
    const snap = (line, note, extra) => Object.assign({ line, a: A.slice(), b: B.slice(), same, note }, extra || {});
    const F = [{ line: 0, a: A.slice(), b: null, same: false, note: '创建列表 [3, 1, 2]。' }];
    F.push(snap(1, same ? 'b = a：b 只是第二个名字，指向同一个列表。' : c.mode === 'copy' ? 'a.copy() 创建了一个内容相同的新列表。' : 'sorted(a) 返回一个排好序的新列表，a 本身不变。'));
    B.sort((x, y) => x - y); F.push(snap(2, 'b.sort() 原地排序。' + (same ? '因为是同一个列表，a 也变成了有序的。' : 'a 不受影响。')));
    B.push(9); F.push(snap(3, 'b.append(9)。' + (same ? 'a 里也多了 9。' : '')));
    F.push(snap(4, '', { out: [pyrepr(A)] })); F[F.length - 1].note = 'a = ' + pyrepr(A) + (same ? '——原始数据被“误伤”了。' : '——原始数据保持不变。');
    F.push(snap(5, 'b = ' + pyrepr(B) + '。', { out: [pyrepr(A), pyrepr(B)] }));
    return F;
  },
  vars: f => [['a', pyrepr(f.a)], ['b', f.b ? pyrepr(f.b) : '—'], ['a is b', f.b ? (f.same ? 'True' : 'False') : '—']],
  doc: { a: '原始列表', b: '“备份”列表', 'a is b': '两个名字是否指向同一个对象' },
  fig: { title: '列表对象', hint: '同一个对象只画一排格子。', draw(f) {
    let s = ARW; const row = (y, arr) => arr.map((v, k) => box(120 + k * 40, y, 36, 32) + tx(138 + k * 40, y + 21, v, 'cval sm')).join('');
    s += box(14, 20, 40, 30) + tx(34, 40, 'a', 'cval') + row(18, f.a) + '<path class="carrow" d="M56 35 L116 34" marker-end="url(#car)"/>';
    if (f.b) { s += box(14, 82, 40, 30) + tx(34, 102, 'b', 'cval');
      s += f.same ? '<path class="carrow" d="M56 96 L116 44" marker-end="url(#car)"/>' : row(80, f.b) + '<path class="carrow" d="M56 97 L116 96" marker-end="url(#car)"/>'; }
    return SV(360, 124, s);
  } }
});

/* ---------- 第 5 课：字典计数 ---------- */
D.push({
  id: 'count', stage: 4, tab: '字典计数', title: '用字典统计单词出现次数', cfg: { s: 'the cat and the hat' },
  ctl: [{ k: 's', label: '输入的一行文字（最多 10 个单词）', type: 'text' }],
  prob: { d: '字典把“键”映射到“值”。统计次数的套路：遇到一个单词，就把它对应的值加 1；第一次遇到时，get(w, 0) 给出默认值 0。', look: '右边的表就是字典：每一行是一个键值对，刚更新的那一行高亮。' },
  code: () => ['cnt = {}', 'for w in line.lower().split():', '    cnt[w] = cnt.get(w, 0) + 1', 'print(cnt)'],
  build(c) {
    const ws = String(c.s || '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 10), d = new Map();
    const F = [{ line: 0, d: [], w: null, note: '创建空字典 cnt。' }];
    ws.forEach(w => { const old = d.get(w); F.push({ line: 1, d: [...d], w, note: '取出单词 "' + w + '"。' });
      d.set(w, (old || 0) + 1); F.push({ line: 2, d: [...d], w, hot: w, note: old ? '"' + w + '" 已经在字典里，值从 ' + old + ' 变成 ' + (old + 1) + '。' : '"' + w + '" 第一次出现，get 返回默认值 0，加 1 后存入。' }); });
    F.push({ line: 3, d: [...d], w: null, note: ws.length ? '一共 ' + ws.length + ' 个单词，' + d.size + ' 个不同的单词。字典按插入顺序保存。' : '没有单词，字典是空的。' });
    return F;
  },
  vars: f => [['w', f.w ? '"' + f.w + '"' : '—'], ['len(cnt)', f.d.length], ['cnt[w]', f.w ? (new Map(f.d).get(f.w) ?? '（还没有）') : '—']],
  doc: { w: '本圈取出的单词', 'len(cnt)': '字典里不同键的个数', 'cnt[w]': '当前单词的计数' },
  fig: { title: '字典 cnt', hint: '键不能重复；同一个键再次出现时，只更新它的值。', draw(f) {
    let s = tx(20, 18, '键', 'fl', 'start') + tx(160, 18, '值', 'fl', 'start');
    f.d.forEach(([k, v], i) => { const y = 26 + i * 30, cls = k === f.hot ? 'hot' : ''; s += box(14, y, 130, 26, cls) + tx(24, y + 18, '"' + k + '"', 'cval sm', 'start') + box(150, y, 60, 26, cls) + tx(180, y + 18, v, 'cval sm'); });
    if (!f.d.length) s += tx(20, 46, '{ }', 'cval', 'start');
    return SV(240, 36 + Math.max(1, f.d.length) * 30, s);
  } }
});

/* ---------- 第 6 课：函数调用与局部变量 ---------- */
D.push({
  id: 'frame', stage: 5, tab: '函数与作用域', title: '调用函数时发生了什么', cfg: { n: 3 },
  ctl: [{ k: 'n', label: '列表里有几个分数', min: 1, max: 5 }],
  prob: { d: '调用函数时，Python 为它创建一个新的“帧”，参数和函数里新建的变量都放在这里（局部变量）。函数 return 后，这个帧就消失了，外面看不到 total。', look: '左边是全局帧，右边是函数 avg 的帧。函数结束时右边的帧会变灰。' },
  code: () => ['def avg(nums):', '    total = sum(nums)', '    return total / len(nums)', '', 'scores = [...]', 'r = avg(scores)', 'print(round(r, 1))'],
  build(c) {
    const sc = [88, 95, 58, 72, 90].slice(0, c.n), tot = sc.reduce((a, b) => a + b, 0), r = tot / sc.length, L = pyrepr(sc);
    return [
      { line: 0, g: { avg: 'function' }, loc: null, note: 'def 不会执行函数体，只是创建一个函数对象，名字 avg 指向它。' },
      { line: 4, g: { avg: 'function', scores: L }, loc: null, note: '创建列表 scores = ' + L + '。' },
      { line: 5, g: { avg: 'function', scores: L }, loc: { nums: L }, note: '调用 avg(scores)：新建一个帧，参数 nums 指向和 scores 同一个列表。' },
      { line: 1, g: { avg: 'function', scores: L }, loc: { nums: L, total: tot }, note: 'total 是在函数里赋值的，所以是局部变量，只存在于 avg 的帧里。' },
      { line: 2, g: { avg: 'function', scores: L }, loc: { nums: L, total: tot }, ret: r, note: '计算 ' + tot + ' / ' + sc.length + ' = ' + r.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '，return 把这个值交回给调用的地方。' },
      { line: 5, g: { avg: 'function', scores: L, r: Math.round(r * 1e4) / 1e4 }, loc: { nums: L, total: tot }, dead: 1, note: '函数结束，帧被销毁，nums 和 total 都不存在了。返回值赋给全局变量 r。在这里写 print(total) 会得到 NameError。' },
      { line: 6, g: { avg: 'function', scores: L, r: Math.round(r * 1e4) / 1e4 }, loc: null, out: String(Math.round(r * 10) / 10), note: '输出保留 1 位小数的平均分。' }];
  },
  vars: f => [['全局变量', Object.keys(f.g).join(', ')], ['局部变量', f.loc && !f.dead ? Object.keys(f.loc).join(', ') : '（无）'], ['返回值', f.ret != null ? String(Math.round(f.ret * 1e4) / 1e4) : '—']],
  doc: { '全局变量': '在模块最外层定义的名字', '局部变量': '只在当前函数调用期间存在的名字', '返回值': 'return 交回给调用者的值' },
  fig: { title: '帧（frame）', hint: '每次调用都有自己的一组局部变量，互不干扰。', draw(f) {
    const fr = (x, title, obj, dead) => { let s = '<rect class="cbox ' + (dead ? 'dead' : '') + '" x="' + x + '" y="10" width="230" height="' + (30 + Object.keys(obj).length * 26) + '" rx="6"/>' + tx(x + 12, 28, title, 'cname', 'start');
      Object.entries(obj).forEach(([k, v], i) => { s += tx(x + 12, 52 + i * 26, k, 'cval sm', 'start') + tx(x + 218, 52 + i * 26, v, 'caddr', 'end'); }); return s; };
    let s = fr(10, '全局帧', f.g); if (f.loc) s += fr(260, 'avg 的帧', f.loc, f.dead);
    if (f.out) s += tx(10, 150, '输出：' + f.out, 'fbest', 'start');
    return SV(500, 160, s);
  } }
});

/* ---------- 第 7 课：一行文本的清洗 ---------- */
D.push({
  id: 'split', stage: 6, tab: '字符串处理', title: 'strip → split → 类型转换', cfg: { s: '  Amy, 95 ,88\n' },
  ctl: [{ k: 's', label: '文件里读到的一行（\\n 表示换行符）', type: 'text' }],
  prob: { d: '从文件里读到的每一行都是字符串，末尾通常带着换行符，字段之间可能还有多余的空格。把它变成可以计算的数据，要经过几步处理。', look: '每一步下面是当前的结果，引号里的内容就是字符串的真实样子（· 表示空格，↵ 表示换行符）。' },
  code: () => ['line = f.readline()', 'line = line.strip()', 'parts = line.split(",")', 'name = parts[0].strip()', 'nums = [int(p) for p in parts[1:]]', 'print(name, sum(nums))'],
  build(c) {
    const raw = String(c.s ?? '').replace(/\\n/g, '\n'), vis = s => "'" + s.replace(/ /g, '·').replace(/\n/g, '↵') + "'";
    const st = raw.trim(), parts = st.split(','), name = (parts[0] || '').trim();
    const F = [{ line: 0, v: vis(raw), note: '读到的原始字符串，长度 ' + raw.length + '，注意首尾的空格和换行符。' },
      { line: 1, v: vis(st), note: 'strip() 去掉首尾的空白字符（空格、换行、Tab），中间的不动。' },
      { line: 2, v: '[' + parts.map(vis).join(', ') + ']', note: 'split(",") 按逗号切开，得到 ' + parts.length + ' 个字符串组成的列表。字段两边可能还有空格。' },
      { line: 3, v: vis(name), note: '取第 0 个字段，再 strip 一次，得到名字。' }];
    const bad = parts.slice(1).find(p => !/^\s*[-+]?\d+\s*$/.test(p));
    if (bad !== undefined) { F.push({ line: 4, v: 'ValueError', err: 1, note: "int(" + vis(bad) + ") 失败：ValueError: invalid literal for int()。真实数据里常见，下一课用 try/except 处理。（int() 能容忍两边的空格，但不能有其他字符。）" }); return F; }
    const nums = parts.slice(1).map(p => parseInt(p, 10));
    F.push({ line: 4, v: pyrepr(nums), note: 'int() 把每个字段转成整数，两边的空格会被自动忽略。' });
    F.push({ line: 5, v: name + ' ' + nums.reduce((a, b) => a + b, 0), out: 1, note: '现在可以计算了。' });
    return F;
  },
  vars: f => [['当前结果', f.v], ['出错', f.err ? '是' : '否']],
  doc: { '当前结果': '这一行代码执行后得到的值', '出错': '类型转换是否失败' },
  fig: { title: '处理过程', hint: '字符串方法都返回新字符串，原来的不变。', draw(f) {
    return SV(520, 70, box(10, 12, 500, 44, f.err ? 'dead' : f.out ? 'ok' : 'hot') + tx(24, 40, f.v, f.err ? 'cterm-e' : 'cval sm', 'start'));
  } }
});

/* ---------- 第 8 课：try / except 的走向 ---------- */
D.push({
  id: 'trycatch', stage: 7, tab: '异常的走向', title: '输入不同，程序走哪条路', cfg: { s: 'abc' },
  ctl: [{ k: 's', label: '用户输入', type: 'select', opts: [['abc', 'abc'], ['120', '120'], ['85', '85']] }],
  prob: { d: 'try 里的代码一旦抛出异常，后面的行立即跳过，转到匹配的 except。自己检查出不合法的值时，可以用 raise 主动抛出异常。', look: '执行过的行会在左边标出次数。注意出错之后 try 里剩下的行没有执行。' },
  code: () => ['try:', '    s = int(input("分数："))', '    if not 0 <= s <= 100:', '        raise ValueError("范围")', '    print("有效分数：", s)', 'except ValueError as e:', '    print("输入无效：", e)', 'print("结束")'],
  build(c) {
    const F = [{ line: 0, path: 'try', note: '进入 try 块。' }];
    if (c.s === 'abc') {
      F.push({ line: 1, path: '异常', ex: "invalid literal for int() with base 10: 'abc'", note: 'int("abc") 失败，抛出 ValueError。try 里剩下的三行都被跳过。' });
      F.push({ line: 5, path: 'except', ex: "invalid literal for int() with base 10: 'abc'", note: '异常类型匹配 ValueError，进入 except，e 是异常对象。' });
      F.push({ line: 6, path: 'except', out: '输入无效： invalid literal …', note: '打印提示。程序没有崩溃。' });
    } else {
      const s = +c.s;
      F.push({ line: 1, path: 'try', s, note: '转换成功，s = ' + s + '。' });
      F.push({ line: 2, path: 'try', s, note: '检查范围：0 <= ' + s + ' <= 100 ' + (s <= 100 ? '成立，不进 if。' : '不成立。') });
      if (s > 100) {
        F.push({ line: 3, path: '异常', s, ex: '范围', note: 'raise 主动抛出 ValueError("范围")，和 int() 出错走的是同一条路。' });
        F.push({ line: 5, path: 'except', s, ex: '范围', note: '进入 except。' });
        F.push({ line: 6, path: 'except', s, out: '输入无效： 范围', note: '打印提示。' });
      } else F.push({ line: 4, path: 'try', s, out: '有效分数： ' + s, note: '没有异常，except 整块被跳过。' });
    }
    F.push({ line: 7, path: '之后', s: F[F.length - 1].s, out: F[F.length - 1].out, note: '无论走哪条路，try/except 结束后都继续执行后面的代码。' });
    return F;
  },
  vars: f => [['所在位置', f.path], ['s', f.s ?? '（未赋值）'], ['异常信息', f.ex || '—']],
  doc: { '所在位置': '正在执行 try 块、except 块还是之后的代码', s: '转换得到的整数；转换失败时没有被赋值', '异常信息': '异常对象 e 里的说明文字' },
  fig: { title: '两条路', hint: '正常路径：try 走到底；异常路径：从出错的地方跳到 except。', draw(f) {
    const P = [['try', 20], ['异常', 140], ['except', 260], ['之后', 380]]; let s = ARW;
    P.forEach(([n, x], k) => { s += box(x, 20, 100, 36, f.path === n ? (n === '异常' ? 'dead' : 'hot') : '') + tx(x + 50, 43, n, 'cval sm'); if (k < 3) s += '<path class="carrow" d="M' + (x + 102) + ' 38 L' + (x + 136) + ' 38" marker-end="url(#car)"/>'; });
    s += '<path class="carrow" d="M70 58 Q250 110 428 58" marker-end="url(#car)" fill="none"/>' + tx(250, 104, '没有异常：跳过 except', 'caddr');
    if (f.out) s += tx(20, 132, '输出：' + f.out, 'fbest', 'start');
    return SV(500, 142, s);
  } }
});

/* ---------- 第 9 课：两个对象，各自的状态 ---------- */
D.push({
  id: 'objects', stage: 8, tab: '类与对象', title: '同一个类，两个账户', cfg: { amt: 150 },
  ctl: [{ k: 'amt', label: 'Amy 取款金额', min: 0, max: 200 }],
  prob: { d: '类是模板，对象是按模板造出来的实例。每个对象有自己的属性（self.balance），调用方法时，self 就是“点”前面的那个对象。', look: '两个对象各画一个框。调用方法时，被调用的那个对象高亮。' },
  code: c => ['a = Account("Amy", 100)', 'b = Account("Bob")', 'a.deposit(80)', 'ok = a.withdraw(' + c.amt + ')', 'print(a.balance, b.balance)'],
  build(c) {
    let A = 100; const F = [{ line: 0, A, B: null, hot: 'a', note: '调用 __init__：self 是新对象，self.owner = "Amy"，self.balance = 100。' }];
    F.push({ line: 1, A, B: 0, hot: 'b', note: 'Bob 没有传余额，使用默认值 0。这是另一个独立的对象。' });
    A += 80; F.push({ line: 2, A, B: 0, hot: 'a', note: 'a.deposit(80) 相当于 Account.deposit(a, 80)：self 就是 a，只改 a 的余额。' });
    const ok = c.amt <= A; if (ok) A -= c.amt;
    F.push({ line: 3, A, B: 0, hot: 'a', ok, note: ok ? '余额足够，取出 ' + c.amt + '，返回 True。' : '余额 ' + A + ' 不足 ' + c.amt + '，方法返回 False，余额不变。' });
    F.push({ line: 4, A, B: 0, ok, out: A + ' 0', note: 'b 的余额始终是 0，没有受到 a 的任何影响。' });
    return F;
  },
  vars: f => [['a.balance', f.A], ['b.balance', f.B ?? '（还没有 b）'], ['ok', f.ok == null ? '—' : f.ok ? 'True' : 'False']],
  doc: { 'a.balance': 'Amy 账户对象自己的属性', 'b.balance': 'Bob 账户对象自己的属性', ok: 'withdraw 的返回值' },
  fig: { title: '对象', hint: '属性属于对象；方法属于类，通过 self 找到对象。', draw(f) {
    const ob = (x, nm, owner, bal, hot) => box(x, 14, 180, 76, hot ? 'hot' : '') + tx(x + 12, 34, nm + ' : Account', 'cname', 'start') + tx(x + 12, 58, 'owner = "' + owner + '"', 'cval sm', 'start') + tx(x + 12, 80, 'balance = ' + bal, 'cval sm', 'start');
    let s = ob(10, 'a', 'Amy', f.A, f.hot === 'a'); if (f.B != null) s += ob(210, 'b', 'Bob', f.B, f.hot === 'b');
    if (f.out) s += tx(10, 116, '输出：' + f.out, 'fbest', 'start');
    return SV(400, 126, s);
  } }
});

/* ---------- 第 10 课：import 去哪里找 ---------- */
D.push({
  id: 'import', stage: 9, tab: 'import 与环境', title: 'import requests 去哪里找', cfg: { env: 'venv' },
  ctl: [{ k: 'env', label: '情况', type: 'select', opts: [['venv', '在 .venv 里 pip install 并在 .venv 里运行'], ['wrong', '装进了 .venv，却用系统 Python 运行'], ['shadow', '自己的文件起名叫 requests.py']] }],
  prob: { d: 'import 会按 sys.path 的顺序一个目录一个目录地找模块，找到第一个就停。很多“明明装了却导入失败”，原因都在这里。', look: '从上到下是查找顺序，亮起的是正在查找的位置。' },
  code: c => ['# 终端：' + (c.env === 'wrong' ? 'python main.py      # 系统 Python' : '.venv 激活后：python main.py'), 'import requests', 'r = requests.get(url, timeout=10)'],
  build(c) {
    const P = c.env === 'wrong' ? ['脚本所在目录', '标准库', '系统 site-packages'] : ['脚本所在目录', '标准库', '.venv/site-packages'];
    const F = [{ line: 0, P, k: -1, note: c.env === 'wrong' ? '用的是系统 Python，它的 sys.path 里没有 .venv。' : '使用 .venv 里的解释器，sys.path 包含 .venv/site-packages。' }];
    if (c.env === 'shadow') {
      F.push({ line: 1, P, k: 0, hit: 0, note: '在脚本所在目录找到了 requests.py——那是你自己写的文件！它排在第一位，真正的 requests 库就被“遮住”了。' });
      F.push({ line: 2, P, k: 0, hit: 0, err: "AttributeError: module 'requests' has no attribute 'get'", note: '你的 requests.py 里没有 get，于是报 AttributeError。解决：文件改名，并删除同目录下的 __pycache__。' });
      return F;
    }
    F.push({ line: 1, P, k: 0, note: '先找脚本所在目录：没有。' });
    F.push({ line: 1, P, k: 1, note: '再找标准库：requests 不是标准库模块，没有。' });
    if (c.env === 'wrong') { F.push({ line: 1, P, k: 2, err: "ModuleNotFoundError: No module named 'requests'", note: '系统 site-packages 里也没有——它装在 .venv 里。解决：激活 .venv 再运行，或者在编辑器里选择 .venv 的解释器。' }); return F; }
    F.push({ line: 1, P, k: 2, hit: 2, note: '在 .venv/site-packages 里找到了，导入成功。' });
    F.push({ line: 2, P, k: 2, hit: 2, note: '现在可以使用 requests.get 了。' });
    return F;
  },
  vars: f => [['正在查找', f.k >= 0 ? f.P[f.k] : '—'], ['结果', f.err ? '失败' : f.hit != null ? '找到：' + f.P[f.hit] : '查找中']],
  doc: { '正在查找': 'sys.path 中当前检查的目录', '结果': '是否找到了名为 requests 的模块' },
  fig: { title: 'sys.path 查找顺序', hint: '找到第一个同名模块就停止，不会继续往下找。', draw(f) {
    let s = ''; f.P.forEach((p, k) => { s += box(10, 10 + k * 40, 260, 32, k === f.hit ? (f.err ? 'dead' : 'ok') : k === f.k ? (f.err ? 'dead' : 'hot') : '') + tx(22, 31 + k * 40, (k + 1) + '. ' + p, 'cval sm', 'start'); });
    if (f.err) s += tx(10, 146, f.err, 'cterm-e', 'start');
    return SV(520, 156, s);
  } }
});

/* ---------- 第 11 课：礼貌的爬虫时间线 ---------- */
D.push({
  id: 'crawl', stage: 10, tab: '爬虫时间线', title: '先问 robots，再慢慢请求', cfg: { n: 4, ban: false, rl: false },
  ctl: [{ k: 'n', label: '计划抓取的页数', min: 1, max: 6 }, { k: 'ban', label: 'robots.txt 禁止 /page/3/ 及之后', type: 'toggle' }, { k: 'rl', label: '服务器在第 2 页之后返回 429', type: 'toggle' }],
  prob: { d: '这是合规爬虫的标准流程：先读 robots.txt，每次请求前检查是否允许，检查状态码，解析，然后停顿。被禁止或者被限流时，正确的做法是停下或放慢，而不是想办法绕过。', look: '横轴是时间（秒）。每个方块是一次请求，颜色表示结果；方块之间的空隙是 time.sleep。' },
  code: c => ['rp.read()   # 读取 robots.txt', 'for page in range(1, ' + (c.n + 1) + '):', '    if not rp.can_fetch(UA, url): break', '    r = requests.get(url, timeout=10)', '    if r.status_code == 429: break', '    items += parse(r.text)', '    time.sleep(1.5)'],
  build(c) {
    let t = 0; const ev = [{ t: 0, w: 0.8, lab: 'robots', st: 'ok' }]; t = 0.8;
    const F = [{ line: 0, ev: ev.slice(), t, got: 0, note: '先请求 /robots.txt，了解网站允许访问哪些路径。' }]; let got = 0;
    for (let p = 1; p <= c.n; p++) {
      if (c.ban && p >= 3) { F.push({ line: 2, ev: ev.slice(), t, got, stop: '/page/' + p + '/ 被 robots.txt 禁止', note: 'can_fetch 返回 False：网站不希望爬虫访问这个路径。遵守规则，停止。' }); break; }
      F.push({ line: 2, ev: ev.slice(), t, got, note: '第 ' + p + ' 页：robots.txt 允许访问。' });
      if (c.rl && p === 3) { ev.push({ t, w: 0.6, lab: '429', st: 'bad' }); t += 0.6; F.push({ line: 4, ev: ev.slice(), t, got, stop: '429 Too Many Requests', note: '服务器说“请求太频繁”。合规的做法是停下来，过一段时间再用更低的频率访问——不要换 IP、换 UA 去绕过。' }); break; }
      ev.push({ t, w: 0.6, lab: 'p' + p, st: 'ok' }); t += 0.6; got += 10;
      F.push({ line: 5, ev: ev.slice(), t, got, note: '状态码 200，解析出 10 条名言，累计 ' + got + ' 条。' });
      if (p < c.n) { t += 1.5; F.push({ line: 6, ev: ev.slice(), t, got, note: '停顿 1.5 秒再请求下一页，避免给服务器造成压力。' }); }
    }
    const L = F[F.length - 1]; F.push({ line: 6, ev: ev.slice(), t: L.t, got: L.got, stop: L.stop, note: '结束：共请求 ' + (ev.length) + ' 次，用时约 ' + L.t.toFixed(1) + ' 秒，得到 ' + L.got + ' 条数据。' + (L.stop ? '停止原因：' + L.stop + '。' : '') });
    return F;
  },
  vars: f => [['已用时间', f.t.toFixed(1) + ' 秒'], ['请求次数', f.ev.length], ['已获取条数', f.got], ['停止原因', f.stop || '—']],
  doc: { '已用时间': '从开始到现在的时间（示意）', '请求次数': '包括 robots.txt 在内发出的请求数', '已获取条数': '解析得到的数据条数', '停止原因': '因规则或限流而提前停止的原因' },
  fig: { title: '请求时间线', hint: '方块之间的空隙就是礼貌的停顿。', draw(f) {
    const sc = 48, T = Math.max(8, Math.ceil(f.t)); let s = '<path class="carrow" d="M10 70 L' + (20 + T * sc) + ' 70"/>';
    for (let k = 0; k <= T; k += 2) s += tx(10 + k * sc, 88, k + 's', 'caddr');
    f.ev.forEach(e => { s += box(10 + e.t * sc, 30, e.w * sc, 34, e.st === 'bad' ? 'dead' : 'ok') + tx(10 + e.t * sc + e.w * sc / 2, 52, e.lab, 'caddr'); });
    if (f.stop) s += tx(10, 18, '停止：' + f.stop, 'cterm-e', 'start');
    return SV(40 + T * sc, 96, s);
  } }
});

/* ---------- 第 12 课：数据清洗流水线 ---------- */
D.push({
  id: 'clean', stage: 11, tab: '数据清洗', title: '一行行读，坏数据跳过并计数', cfg: { rule: 'skip' },
  ctl: [{ k: 'rule', label: '遇到坏数据怎么办', type: 'select', opts: [['skip', '跳过并计数（推荐）'], ['zero', '当作 0 处理'], ['crash', '不处理，直接 float()']] }],
  prob: { d: '真实数据里总有空值和非法值。处理方式不同，统计结果也不同：当作 0 会把平均值拉低，不处理则程序直接崩溃。', look: '每一行数据依次进入流水线：绿色是有效数据，红色是坏数据。右边是实时统计。' },
  code: c => ['for row in csv.DictReader(f):', '    try:', '        t = float(row["temp"])', '    except ValueError:', c.rule === 'zero' ? '        t = 0.0' : c.rule === 'skip' ? '        bad += 1; continue' : '        raise', '    temps.append(t)', 'print(len(temps), bad, sum(temps) / len(temps))'],
  build(c) {
    const raw = [['08:00', '21.5'], ['08:30', '22.0'], ['09:00', ''], ['09:30', '23.5'], ['10:00', '26.0'], ['10:30', 'abc'], ['11:00', '22.0'], ['11:30', '24.0']];
    const temps = [], st = []; let bad = 0; const F = [];
    const avg = () => temps.length ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(2) : '—';
    for (let i = 0; i < raw.length; i++) {
      const v = raw[i][1], ok = v !== '' && !isNaN(+v);
      if (ok) { temps.push(+v); st.push('ok'); F.push({ line: 5, i, st: st.slice(), n: temps.length, bad, avg: avg(), note: raw[i][0] + '：' + v + ' 有效，加入列表。' }); continue; }
      if (c.rule === 'crash') { st.push('bad'); F.push({ line: 2, i, st: st.slice(), n: temps.length, bad, avg: avg(), err: 1, note: "float('" + v + "') 抛出 ValueError，except 里又原样抛出，程序在第 " + (i + 1) + ' 行数据处崩溃，前面的统计全部白做。' }); return F; }
      st.push('bad');
      if (c.rule === 'zero') { temps.push(0); F.push({ line: 4, i, st: st.slice(), n: temps.length, bad, avg: avg(), note: raw[i][0] + '：“' + v + '”不是数字，被当成 0.0——但温度并不是 0 度，平均值被拉低了。' }); }
      else { bad++; F.push({ line: 4, i, st: st.slice(), n: temps.length, bad, avg: avg(), note: raw[i][0] + '：“' + v + '”不是数字，跳过并计数（bad = ' + bad + '）。' }); }
    }
    F.push({ line: 6, i: -1, st, n: temps.length, bad, avg: avg(), out: temps.length + ' ' + bad + ' ' + avg(), note: c.rule === 'skip' ? '有效 6 条，跳过 2 条，平均 23.17 ℃，和真实情况一致，报告里也能说明数据质量。' : '平均值变成了 ' + avg() + ' ℃，比真实值低了不少，而且看不出有数据出了问题。' });
    return F;
  },
  vars: f => [['有效条数', f.n], ['跳过条数', f.bad], ['当前平均值', f.avg]],
  doc: { '有效条数': 'temps 列表的长度', '跳过条数': '变量 bad 的值', '当前平均值': '到目前为止 temps 的平均值' },
  fig: { title: '数据流', hint: '先检查数据，再做统计。', draw(f) {
    const raw = ['21.5', '22.0', '(空)', '23.5', '26.0', 'abc', '22.0', '24.0']; let s = '';
    raw.forEach((v, k) => { const st = f.st[k]; s += box(10 + k * 56, 14, 50, 32, k === f.i ? 'hot' : st === 'ok' ? 'ok' : st === 'bad' ? 'dead' : '') + tx(35 + k * 56, 35, v, 'cval sm'); });
    s += tx(10, 70, '有效 ' + f.n + ' 条　跳过 ' + f.bad + ' 条　平均 ' + f.avg, f.err ? 'cterm-e' : 'fbest', 'start');
    return SV(470, 80, s);
  } }
});

/* ---------- 首页小动画：列表推导式 ---------- */
root.MCU_HERO = function (bx, cap, active) {
  let i = 0; const a = [3, 8, 1, 6, 4];
  const draw = () => { const k = i % (a.length + 1); let s = '';
    a.forEach((v, j) => { s += '<rect class="cbox ' + (j === k ? 'hot' : '') + '" x="' + (10 + j * 60) + '" y="10" width="52" height="34" rx="4"/><text x="' + (36 + j * 60) + '" y="32" class="cval" text-anchor="middle">' + v + '</text>';
      if (j < k) s += '<rect class="cbox ok" x="' + (10 + j * 60) + '" y="56" width="52" height="34" rx="4"/><text x="' + (36 + j * 60) + '" y="78" class="cval" text-anchor="middle">' + v * v + '</text>'; });
    bx.innerHTML = SV(320, 96, s); cap.textContent = 'squares = [x * x for x in a]' + (k < a.length ? '    # x = ' + a[k] : '    # 完成'); };
  draw(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i++; draw(); }, 900);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
