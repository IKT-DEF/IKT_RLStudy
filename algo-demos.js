/* IKT 算法单元 · 实验台演示库
   每个演示：build(cfg) 生成逐帧状态（纯函数，可在 Node 中测试），draw(frame, cfg) 画图。
   帧字段：line 当前代码行；note 说明；guess {q, opts:[[文字, 键]], ans} 先猜再看；stuck 警告；done 结束。 */
(function (root) {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nums = (s, lim, ok = Number.isFinite) => String(s).split(/[,，\s]+/).filter(Boolean).map(Number).filter(ok).map(Math.round).slice(0, lim);
const clamp = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const field = (id, label, val, extra = '') => '<label>' + label + '<input id="' + id + '" value="' + esc(Array.isArray(val) ? val.join(', ') : val) + '"' + extra + '></label>';
const small = (id, label, val, lo, hi) => '<label class="sm">' + label + '<input id="' + id + '" type="number" min="' + lo + '" max="' + hi + '" value="' + val + '"></label>';
const btn = (id, text, primary) => '<button id="' + id + '"' + (primary ? ' class="primary"' : '') + '>' + text + '</button>';
const note = t => '<span class="cfg-text">' + t + '</span>';
// 一行格子：items = [{v, i, c, p}]，v 值，i 下标，c 样式，p 指针文字
const row = (label, items, extra = '') => '<div class="vrow' + (label ? '' : ' nolab') + '">' + (label ? '<span class="vlab">' + label + '</span>' : '') + '<div class="cells fix' + extra + (items.length > 8 ? ' long' : '') + '" style="--n:' + items.length + '">' + items.map(t => '<div class="cell ' + (t.c || '') + '"><b>' + (t.v === undefined || t.v === null ? '·' : esc(t.v)) + '</b>' + (t.i !== undefined ? '<small>' + t.i + '</small>' : '') + (t.p ? '<span class="ptr">' + t.p + '</span>' : '') + '</div>').join('') + '</div></div>';
const legend = list => '<p class="legend">' + list.map(([c, t]) => '<span><span class="sw ' + c + '"></span>' + t + '</span>').join('') + '</p>';
const ptrs = (i, m) => Object.entries(m).filter(([, v]) => v === i).map(([k]) => k).join(' ');
const fmt = n => n >= 1e18 ? '> 10¹⁸' : n >= 1e4 ? (() => { const e = Math.floor(Math.log10(n)), m = n / 10 ** e; return (Math.abs(m - 1) < 0.05 ? '' : m.toFixed(1) + '×') + '10' + String(e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''); })() : String(Math.round(n));
const D = [];
/* 树：演示的“结构图”。节点 {id, p 父节点, label, sub 小字, el 边上文字, side 左0/右1, kind ok|cut|leaf, after 完成后显示的文字}
   帧里可带：tn 当前节点；tq 队列/候选中的节点；tr 这一帧新出现的节点；tf 这一帧完成的节点（可为数组）。 */
function Tree(title, ghost, hint) { this.title = title; this.ghost = ghost; this.hint = hint; this.nodes = []; }
Tree.prototype.add = function (p, label, o) { this.nodes.push(Object.assign({ id: this.nodes.length, p: p, label: String(label) }, o || {})); return this.nodes.length - 1; };

/* ================= 第 1 步 · 擂台法 ================= */
const MAX0 = [72, 88, 65, 91, 79, 85, 60, 77], MAXNEG = [-5, -3, -8, -2, -7];
D.push({
  id: 'max', stage: 0, tab: '擂台法 · 求最大值', cfg: { a: MAX0.slice(), zero: false },
  title: c => c.zero ? '错误写法 · best = 0' : '擂台法 · O(n)',
  code: c => [c.zero ? 'int best = 0;              // 错：0 不在名单里' : 'int best = a[0];           // 第一个人先当擂主', c.zero ? 'for (int i = 0; i < n; i++)' : 'for (int i = 1; i < n; i++)', '    if (a[i] > best)       // 挑战者更高？', '        best = a[i];       // 换擂主', 'cout << best;'],
  config: c => field('cfg-a', '分数（逗号分隔，最多 12 个）', c.a) + btn('cfg-zero', c.zero ? '改回 best = a[0]' : '试试错误写法：best = 0 + 全负数据', !c.zero),
  input(id, v, c) { if (id === 'cfg-a') { const a = nums(v, 12); if (a.length) c.a = a; return true; } },
  act(id, c) { if (id === 'cfg-zero') { c.zero = !c.zero; c.a = (c.zero ? MAXNEG : MAX0).slice(); return true; } },
  build(c) {
    const a = c.a, F = []; let best = c.zero ? 0 : a[0], bi = c.zero ? -1 : 0, cmp = 0;
    F.push({ line: 0, i: -1, best, bi, cmp, note: c.zero ? 'best 先设成 0。注意：0 并不是名单里的任何一个人。' : 'best = a[0] = ' + a[0] + '，第一个人先站上擂台。' });
    for (let i = c.zero ? 0 : 1; i < a.length; i++) {
      F.push({ line: 1, i, best, bi, cmp, note: 'i = ' + i + '：a[' + i + '] = ' + a[i] + ' 上台挑战。' });
      cmp++; const win = a[i] > best, g = { q: '挑战者 a[' + i + '] = ' + a[i] + '，擂主 best = ' + best + '。擂主要换吗？', opts: [['换：best = a[i]', 'y'], ['不换', 'n']], ans: win ? 'y' : 'n' };
      if (win) { best = a[i]; bi = i; F.push({ line: 3, i, best, bi, cmp, guess: g, note: a[i] + ' 比擂主高，换人：best = ' + best + '。' }); }
      else F.push({ line: 2, i, best, bi, cmp, guess: g, note: a[i] + ' ≤ ' + best + '，挑战失败，擂主不变。' });
    }
    const real = Math.max(...a);
    F.push({ line: 4, i: -1, best, bi, cmp, done: true, stuck: best !== real, note: best === real ? '输出 ' + best + '。比较了 ' + cmp + ' 次，每人只上台一次，复杂度 O(n)。' : '输出 ' + best + '，可名单里最高的是 ' + real + '。全是负数时没人能打败 0——样例全是正数时根本发现不了这个错。' });
    return F;
  },
  draw: (f, c) => row('a', c.a.map((v, i) => ({ v, i, c: (i === f.bi ? 'hit' : f.i >= 0 && i < f.i ? 'out' : '') + (i === f.i ? ' mid' : ''), p: i === f.i ? 'i' : '' }))) + legend([['hit', '擂主 best'], ['mid', '正在挑战'], ['out', '已比过']]),
  vars: f => [['i', f.i >= 0 ? f.i : '—'], ['best', f.best]], count: f => '比较次数 <b>' + f.cmp + '</b>'
});

/* ================= 第 2 步 · 复杂度 ================= */
const CX_N = [10, 100, 1000, 1e4, 1e5, 1e6];
const CX_ROWS = [['O(log n)', 'logn', n => Math.ceil(Math.log2(n))], ['O(n)', 'n', n => n], ['O(n log n)', 'nlogn', n => n * Math.log2(n)], ['O(n²)', 'n2', n => n * n], ['O(2ⁿ)', '2n', n => n > 60 ? 1e19 : 2 ** n]];
const verdict = ops => ops <= 1e7 ? ['ok', '安全'] : ops <= 1e8 ? ['warn', '勉强'] : ['bad', '超时'];
D.push({
  id: 'cx', stage: 1, tab: '复杂度 · n 变大会怎样', cfg: {},
  title: () => '查重：两种写法',
  code: () => ['// 写法一：两两比较，约 n²/2 次', 'for (int i = 0; i < n; i++)', '    for (int j = i + 1; j < n; j++)', '        if (a[i] == a[j]) found = true;', '// 写法二：排序后只看相邻，约 n log n 次', 'sort(a, a + n);', 'for (int i = 1; i < n; i++)', '    if (a[i] == a[i - 1]) found = true;'],
  config: () => note('评测机 1 秒约 10⁸ 次简单运算（经验值）。每一步把 n 放大 10 倍。'),
  build() {
    const F = [{ line: 0, k: -1, note: '同一个查重问题，两种写法。下面每一步把名单扩大 10 倍，看操作次数怎么涨。' }];
    CX_N.forEach((n, k) => {
      const one = n * (n - 1) / 2, two = n * Math.log2(n) + n, bad = one > 1e8;
      F.push({ line: bad ? 1 : 5, k, n, one, two, guess: k >= 2 ? { q: 'n = ' + fmt(n) + '，写法一约 ' + fmt(one) + ' 次。1 秒内能跑完吗？', opts: [['能', 'y'], ['不能，会 TLE', 'n']], ans: bad ? 'n' : 'y' } : null,
        stuck: bad, note: 'n = ' + fmt(n) + '：写法一约 ' + fmt(one) + ' 次，' + (bad ? '远超 10⁸，会超时（TLE）。' : '没问题。') + '写法二约 ' + fmt(two) + ' 次。' });
    });
    F.push({ line: 5, k: CX_N.length - 1, n: 1e6, one: 1e6 * (1e6 - 1) / 2, two: 1e6 * Math.log2(1e6) + 1e6, done: true, note: '结论：n = 10⁶ 时写法一约 5×10¹¹ 次，要跑几十分钟；写法二约 2×10⁷ 次，0.1 秒级。看到 n ≤ 10⁵ 以上，就别写两重循环。' });
    return F;
  },
  draw(f) {
    if (f.k < 0) return '<p class="cfg-text">点“单步执行”开始。</p>';
    const n = CX_N[f.k], top = Math.log10(1e19);
    return '<div class="cx-n">n = <b>' + fmt(n) + '</b></div><div class="cx">' + CX_ROWS.map(([name, , g]) => { const ops = g(n), [cls, t] = verdict(ops), w = Math.max(2, Math.log10(Math.max(ops, 1)) / top * 100); return '<div class="cx-row ' + cls + '"><span class="cx-name">' + name + '</span><span class="cx-bar"><i style="width:' + w.toFixed(1) + '%"></i><em class="cx-line" title="10⁸"></em></span><span class="cx-ops">' + fmt(ops) + '</span><span class="cx-v">' + t + '</span></div>'; }).join('') + '</div>' + legend([['ok', '≤ 10⁷ 安全'], ['warn', '≤ 10⁸ 勉强'], ['bad', '> 10⁸ 超时']]) + '<p class="subtle">竖线是 10⁸，横轴按数量级（对数刻度）画。写法一是 O(n²)，写法二是 O(n log n)。</p>';
  },
  vars: f => [['n', f.k >= 0 ? fmt(CX_N[f.k]) : '—'], ['写法一', f.one ? fmt(f.one) : '—'], ['写法二', f.two ? fmt(f.two) : '—']], count: () => ''
});

/* ================= 第 3 步 · 二分 ================= */
const BS0 = [2, 5, 5, 8, 11, 13, 13, 13, 17, 20, 24, 29, 31, 36, 40, 45];
const arrCfg = c => field('cfg-a', '数组（会自动排序，最多 20 个）', c.a) + small('cfg-x', '查找 x', c.x, -1e9, 1e9) + btn('cfg-rand', '随机一组');
const arrInput = (id, v, c) => { if (id === 'cfg-a') { const a = nums(v, 20).sort((p, q) => p - q); if (a.length) c.a = a; return true; } if (id === 'cfg-x') { c.x = clamp(v, -1e9, 1e9, c.x); return true; } };
const arrRand = (id, c) => { if (id !== 'cfg-rand') return; const n = 12 + Math.floor(Math.random() * 5), a = []; let v = Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) { v += Math.floor(Math.random() * 4); a.push(v); } c.a = a; c.x = a[Math.floor(Math.random() * n)] + (Math.random() < 0.25 ? 1 : 0); return true; };
const bsCells = (f, a, colored) => row('', a.map((v, i) => ({ v, i, c: (colored ? (i < f.l ? 'red' : i > f.r ? 'blue' : '') : (i < f.l || i > f.r ? 'out' : '')) + (i === f.m ? ' mid' : '') + (f.hit === i ? ' hit' : ''), p: ptrs(i, { L: f.l, M: f.m, R: f.r }) })));
D.push({
  id: 'lb', stage: 2, tab: '二分查找 · 第一个 ≥ x', cfg: { a: BS0.slice(), x: 13 },
  title: () => 'lower_bound · 闭区间',
  code: () => ['int l = 0, r = n - 1;', 'while (l <= r) {', '    int mid = l + (r - l) / 2;', '    if (a[mid] >= x) r = mid - 1;', '    else             l = mid + 1;', '}', 'return l;   // 第一个 >= x'],
  config: arrCfg, input: arrInput, act: arrRand,
  build(c) {
    const { a, x } = c, F = []; let l = 0, r = a.length - 1, cmp = 0;
    const T = new Tree('二分的路线：每比较一次，就排除一半', false, '每个方块是一次比较。走向左边表示 a[mid] ≥ x（答案在左半），走向右边表示 a[mid] < x；灰色方块是被一次排除掉的那一半。树有几层，就比较了几次。');
    let tn = null, side = 0, el = '';
    F.push({ l, r, m: -1, line: 0, cmp, tn, note: '初始化：整个数组都是“未确定”的白色区域。' });
    while (true) {
      F.push({ l, r, m: -1, line: 1, cmp, tn, note: l <= r ? 'l ≤ r，区间不为空，继续。' : 'l > r，区间为空，循环结束。' });
      if (l > r) break;
      const m = l + ((r - l) >> 1);
      tn = T.add(tn === null ? -1 : tn, 'mid = ' + m, { sub: 'a[' + m + '] = ' + a[m], el, side });
      F.push({ l, r, m, line: 2, cmp, tn, tr: [tn], note: 'mid = ' + l + ' + (' + r + ' − ' + l + ') / 2 = ' + m + '，a[mid] = ' + a[m] + '。' });
      cmp++; const blue = a[m] >= x, g = { q: 'a[mid] = ' + a[m] + '，x = ' + x + '。下一步？', opts: [['r = mid − 1（mid 是蓝色）', 'b'], ['l = mid + 1（mid 是红色）', 'r']], ans: blue ? 'b' : 'r' };
      const stub = blue ? T.add(tn, '[' + m + ', ' + r + '] 都 ≥ x', { kind: 'cut', side: 1, el: '排除' }) : T.add(tn, '[' + l + ', ' + m + '] 都 < x', { kind: 'cut', side: 0, el: '排除' });
      side = blue ? 0 : 1; el = blue ? '≥ x 往左' : '< x 往右';
      F.push({ l, r, m, line: blue ? 3 : 4, cmp, guess: g, tn, tr: [stub], note: blue ? (a[m] === x ? 'a[mid] 正好等于 ' + x + '，但它不一定是第一个 ' + x + '（左边可能还有），所以不能停：mid 是蓝色，r = mid − 1 = ' + (m - 1) + '，继续往左找。“找到就返回”的写法会在这里直接返回 ' + m + '，对比第二个标签页。' : a[m] + ' ≥ ' + x + '，mid 是蓝色，r = mid − 1 = ' + (m - 1) + '。') : a[m] + ' < ' + x + '，mid 是红色，l = mid + 1 = ' + (m + 1) + '。' });
      if (blue) r = m - 1; else l = m + 1;
    }
    const fin = T.add(tn === null ? -1 : tn, 'return ' + l, { kind: 'ok', side, el, sub: l < a.length ? 'a[' + l + '] = ' + a[l] : '全部 < x' });
    F.push({ l, r, m: -1, line: 6, cmp, done: true, tn: fin, tr: [fin], tf: fin, hit: l < a.length ? l : -1, note: 'return l = ' + l + (l < a.length ? '：a[' + l + '] = ' + a[l] + ' 是第一个 ≥ ' + x + ' 的数。二分比较了 ' + cmp + ' 次，顺序查找要比较 ' + (l + 1) + ' 次。' : '：所有数都 < ' + x + '，返回 n。用 a[l] 之前要先判断 l < n。') });
    F.tree = T; return F;
  },
  draw: (f, c) => bsCells(f, c.a, true) + legend([['red', '已确认 < x'], ['blue', '已确认 ≥ x'], ['', '未确定']]),
  vars: f => [['l', f.l], ['r', f.r], ['mid', f.m >= 0 ? f.m : '—']], count: f => '比较次数 <b>' + f.cmp + '</b>'
});
D.push({
  id: 'eq', stage: 2, tab: '对比 · 找到就返回', cfg: { a: BS0.slice(), x: 13 },
  title: () => '普通二分 · 找到就返回',
  code: () => ['int l = 0, r = n - 1;', 'while (l <= r) {', '    int mid = l + (r - l) / 2;', '    if (a[mid] == x) return mid;   // 找到就返回', '    if (a[mid] < x) l = mid + 1;', '    else            r = mid - 1;', '}', 'return -1;   // 没有 x'],
  config: arrCfg, input: arrInput, act: arrRand,
  build(c) {
    const { a, x } = c, F = []; let l = 0, r = a.length - 1, cmp = 0;
    const first = a.indexOf(x);
    const T = new Tree('二分的路线：碰到 x 就停', false, '每个方块是一次比较。a[mid] < x 往右走，a[mid] > x 往左走，a[mid] == x 就在这里停下。灰色方块是被排除的一半。'); F.tree = T;
    let tn = null, side = 0, el = '';
    F.push({ l, r, m: -1, line: 0, cmp, tn, note: '这是课本上最常见的写法：只要碰到 x 就返回。它能回答“有没有 x”，但回答不了“第一个 x 在哪”。' });
    while (true) {
      F.push({ l, r, m: -1, line: 1, cmp, tn, note: l <= r ? '区间不为空，继续。' : '区间为空，没找到。' }); if (l > r) break;
      const m = l + ((r - l) >> 1); cmp++;
      tn = T.add(tn === null ? -1 : tn, 'mid = ' + m, { sub: 'a[' + m + '] = ' + a[m], el, side });
      F.push({ l, r, m, line: 2, cmp, tn, tr: [tn], note: 'mid = ' + m + '，a[mid] = ' + a[m] + '。' });
      if (a[m] === x) {
        T.nodes[tn].kind = 'ok'; T.nodes[tn].after = '找到，返回 ' + m;
        F.push({ l, r, m, line: 3, cmp, done: true, hit: m, tn, tf: tn, stuck: first !== m, guess: { q: 'a[mid] = ' + a[m] + ' 正好等于 x。这个写法会怎么做？', opts: [['直接返回 mid = ' + m, 'y'], ['继续往左找', 'n']], ans: 'y' },
          note: '返回 ' + m + '。' + (first !== m ? '可 ' + x + ' 第一次出现在下标 ' + first + '——P2249 要的是第一次出现的位置，这样写会 WA。第一个标签页的 lower_bound 写法会返回 ' + first + '。' : '这次碰巧就是第一个 ' + x + '，但换一组数据就不一定了。') });
        return F;
      }
      const go = a[m] < x, stub = go ? T.add(tn, '[' + l + ', ' + m + '] 都 < x', { kind: 'cut', side: 0, el: '排除' }) : T.add(tn, '[' + m + ', ' + r + '] 都 > x', { kind: 'cut', side: 1, el: '排除' });
      side = go ? 1 : 0; el = go ? '< x 往右' : '> x 往左';
      F.push({ l, r, m, line: go ? 4 : 5, cmp, tn, tr: [stub], note: go ? a[m] + ' < ' + x + '，l = ' + (m + 1) + '。' : a[m] + ' > ' + x + '，r = ' + (m - 1) + '。' });
      if (go) l = m + 1; else r = m - 1;
    }
    const fin = T.add(tn === null ? -1 : tn, 'return −1', { kind: 'cut', side, el, sub: '没有 x' });
    F.push({ l, r, m: -1, line: 7, cmp, done: true, tn: fin, tr: [fin], tf: fin, note: '返回 −1：数组里没有 ' + x + '。' });
    return F;
  },
  draw: (f, c) => bsCells(f, c.a, false) + legend([['out', '已排除'], ['hit', '返回的位置']]),
  vars: f => [['l', f.l], ['r', f.r], ['mid', f.m >= 0 ? f.m : '—']], count: f => '比较次数 <b>' + f.cmp + '</b>'
});
D.push({
  id: 'bug', stage: 2, tab: '易错版 · 死循环', cfg: { a: [1, 3, 5, 7], x: 5, fixed: false },
  title: c => c.fixed ? '修正版 · 向上取整' : '易错版',
  code: c => ['// 想找最后一个 <= x 的位置', 'int l = 0, r = n - 1;', 'while (l < r) {', c.fixed ? '    int mid = (l + r + 1) / 2;  // 向上取整' : '    int mid = (l + r) / 2;      // 向下取整', '    if (a[mid] <= x) l = mid;', '    else             r = mid - 1;', '}'],
  config: c => note('数组 [1, 3, 5, 7]，找最后一个 ≤ 5 的位置。左边代码是常见的错误写法。') + btn('cfg-fix', c.fixed ? '改回错误写法' : '修好它：mid = (l + r + 1) / 2', !c.fixed),
  act(id, c) { if (id === 'cfg-fix') { c.fixed = !c.fixed; return true; } },
  build(c) {
    const { a, x, fixed } = c, F = [], seen = new Set(); let l = 0, r = a.length - 1, n = 0;
    const T = new Tree('每一轮的区间', false, '每个方块是一轮循环，写着这一轮的区间 [l, r] 和 mid。正常情况下区间一轮比一轮小，树一层层往下长；如果某一轮和上一轮的区间完全一样，就再也走不出去了。'); F.tree = T;
    let tn = null, side = 1, el = '';
    F.push({ l, r, m: -1, line: 1, tn, note: '初始化 l = 0, r = ' + r + '。目标：最后一个 ≤ ' + x + ' 的位置。' });
    while (l < r && n < 12) {
      const key = l + ',' + r; if (seen.has(key)) { const z = T.add(tn, '又是 [' + l + ', ' + r + ']', { kind: 'cut', sub: '死循环', side, el }); F.push({ l, r, m: -1, line: 2, stuck: true, done: true, tn: z, tr: [z], tf: z, note: '⚠ 区间 [' + l + ', ' + r + '] 和上一轮完全一样，再也不会变了——死循环，提交会 TLE。原因：mid 向下取整等于 l，而 l = mid 没有让 l 前进。' }); return F; }
      seen.add(key); n++;
      const m = fixed ? (l + r + 1) >> 1 : (l + r) >> 1;
      tn = T.add(tn === null ? -1 : tn, '[' + l + ', ' + r + ']', { sub: 'mid = ' + m, side, el });
      F.push({ l, r, m, line: 3, tn, tr: [tn], note: 'mid = (' + l + ' + ' + r + (fixed ? ' + 1' : '') + ') / 2 = ' + m + '，a[mid] = ' + a[m] + '。' });
      const ok = a[m] <= x; if (ok) l = m; else r = m - 1;
      side = ok ? 1 : 0; el = ok ? 'l = mid' : 'r = mid − 1';
      F.push({ l, r, m, line: ok ? 4 : 5, tn, guess: { q: 'a[mid] = ' + a[m] + '，x = ' + x + '。下一步？', opts: [['l = mid', 'l'], ['r = mid − 1', 'r']], ans: ok ? 'l' : 'r' }, note: ok ? a[m] + ' ≤ ' + x + '，l = mid = ' + m + '。' : a[m] + ' > ' + x + '，r = mid − 1 = ' + r + '。' });
    }
    const fin = T.add(tn === null ? -1 : tn, '答案 ' + l, { kind: 'ok', sub: 'a[' + l + '] = ' + a[l], side, el });
    F.push({ l, r, m: -1, line: 6, done: true, hit: l, tn: fin, tr: [fin], tf: fin, note: '循环结束：答案下标 ' + l + '（a[' + l + '] = ' + a[l] + '）。' + (fixed ? '改成向上取整后，区间每轮都在缩小。' : '') });
    return F;
  },
  draw: (f, c) => bsCells(f, c.a, false) + legend([['out', '已排除'], ['', '仍在区间 [l, r] 内']]),
  vars: f => [['l', f.l], ['r', f.r], ['mid', f.m >= 0 ? f.m : '—']], count: () => ''
});
D.push({
  id: 'ans', stage: 2, tab: '二分答案 · 砍树', cfg: { h: [20, 15, 10, 17], M: 7 },
  title: () => '二分答案 · 砍树 P1873',
  code: () => ['int l = 0, r = maxH;', 'while (l <= r) {', '    int mid = l + (r - l) / 2;', '    if (ok(mid)) l = mid + 1;   // 木材够', '    else         r = mid - 1;   // 不够', '}', 'cout << r;   // 最后一个 ok 的高度'],
  config: c => field('cfg-h', '树高（逗号分隔，最多 10 棵）', c.h) + small('cfg-m', '需要木材 M', c.M, 1, 1e6) + note('洛谷 P1873 样例'),
  input(id, v, c) {
    if (id === 'cfg-h') { const h = nums(v, 10, n => Number.isFinite(n) && n > 0); if (h.length) c.h = h; }
    if (id === 'cfg-m') c.M = clamp(v, 1, 1e6, c.M);
    c.M = Math.min(c.M, c.h.reduce((p, q) => p + q, 0)); return true;
  },
  build(c) {
    const { h, M } = c, wood = H => h.reduce((s, v) => s + Math.max(0, v - H), 0), F = []; let l = 0, r = Math.max(...h);
    const T = new Tree('猜答案的路线：每猜一次，排除一半的高度', false, '每个方块是一次猜测：猜锯片高度 H，算出能砍多少木材。够了就往右（试更高的），不够就往左（试更低的）；灰色方块是不用再试的那一半。'); F.tree = T;
    let tn = null, side = 0, el = '';
    F.push({ l, r, m: -1, line: 0, tn, note: '答案范围：锯片高度在 [0, ' + r + '] 之间，需要至少 ' + M + ' 米木材。' });
    while (true) {
      F.push({ l, r, m: -1, line: 1, tn, note: l <= r ? '区间 [' + l + ', ' + r + '] 不为空，继续猜。' : '区间为空，结束。' }); if (l > r) break;
      const m = l + ((r - l) >> 1), w = wood(m), ok = w >= M;
      tn = T.add(tn === null ? -1 : tn, 'H = ' + m, { sub: '木材 ' + w + (ok ? ' 够' : ' 不够'), side, el });
      F.push({ l, r, m, w, line: 2, tn, tr: [tn], note: '猜锯片高度 H = ' + m + '，能砍下 ' + w + ' 米木材。' });
      const stub = ok ? T.add(tn, 'H ≤ ' + m + ' 都够', { kind: 'cut', side: 0, el: '不用再试' }) : T.add(tn, 'H ≥ ' + m + ' 都不够', { kind: 'cut', side: 1, el: '不用再试' });
      side = ok ? 1 : 0; el = ok ? '够了，往高试' : '不够，往低试';
      F.push({ l, r, m, w, line: ok ? 3 : 4, tn, tr: [stub], guess: { q: '锯片放在 H = ' + m + '，木材 ' + w + ' 米，需要 ' + M + ' 米。下一步？', opts: [['l = mid + 1（够了，抬高）', 'u'], ['r = mid − 1（不够，降低）', 'd']], ans: ok ? 'u' : 'd' }, note: ok ? w + ' ≥ ' + M + '，够了，还能再抬高：l = ' + (m + 1) + '。' : w + ' < ' + M + '，不够，必须降低：r = ' + (m - 1) + '。' });
      if (ok) l = m + 1; else r = m - 1;
    }
    const fin = T.add(tn === null ? -1 : tn, '答案 H = ' + r, { kind: 'ok', sub: '木材 ' + wood(r), side, el });
    F.push({ l, r, m: r, w: wood(r), line: 6, done: true, tn: fin, tr: [fin], tf: fin, note: '答案 H = ' + r + '：砍下 ' + wood(r) + ' 米 ≥ ' + M + '；再高 1 米只剩 ' + wood(r + 1) + ' 米，就不够了。' });
    return F;
  },
  draw(f, c) {
    const { h, M } = c, mx = Math.max(...h), H = f.m >= 0 ? f.m : null;
    return '<div class="trees" style="--max:' + mx + '">' + h.map(v => '<div class="tree" style="--h:' + v + '"><i class="cut" style="--c:' + (H === null ? 0 : Math.max(0, v - H)) + '"></i><small>' + v + '</small></div>').join('') + (H !== null ? '<div class="saw" style="--y:' + H + '"><span>H = ' + H + '</span></div>' : '') + '</div><div class="range-bar"><span>答案区间</span><b>[' + f.l + ', ' + f.r + ']</b>' + (f.w !== undefined ? '<span>木材 ' + f.w + ' / ' + M + '</span>' : '') + '</div>';
  },
  vars: f => [['l', f.l], ['r', f.r], ['mid', f.m >= 0 ? f.m : '—']], count: () => ''
});

/* ================= 第 4 步 · 归并排序 ================= */
D.push({
  id: 'merge', stage: 3, tab: '归并排序 · 数逆序对', cfg: { a: [5, 2, 7, 1, 8, 3, 6, 4] },
  title: () => '归并排序 · O(n log n)',
  code: () => ['void msort(int l, int r) {', '    if (l >= r) return;', '    int mid = (l + r) / 2;', '    msort(l, mid); msort(mid + 1, r);', '    int i = l, j = mid + 1, k = l;', '    while (i <= mid && j <= r)', '        if (a[i] <= a[j]) t[k++] = a[i++];', '        else { cnt += mid - i + 1; t[k++] = a[j++]; }', '    while (i <= mid) t[k++] = a[i++];', '    while (j <= r)   t[k++] = a[j++];', '    for (k = l; k <= r; k++) a[k] = t[k];', '}'],
  config: c => field('cfg-a', '数组（最多 10 个）', c.a) + btn('cfg-rand', '随机一组'),
  input(id, v, c) { if (id === 'cfg-a') { const a = nums(v, 10); if (a.length) c.a = a; return true; } },
  act(id, c) { if (id === 'cfg-rand') { const n = 6 + Math.floor(Math.random() * 4); c.a = Array.from({ length: n }, () => Math.floor(Math.random() * 20)); return true; } },
  build(c) {
    const a = c.a.slice(), n = a.length, t = Array(n).fill(null), F = []; let cnt = 0;
    const snap = (o) => F.push(Object.assign({ a: a.slice(), t: t.slice(), cnt, l: -1, r: -1, mid: -1, i: -1, j: -1, k: -1 }, o));
    const T = new Tree('递归树：先一路拆到单个数，再一层层合并回来', true, '每个方块是一次 msort(l, r) 调用，写着这一段原来的数。DFS 顺序：先走到最左边的叶子，合并完一段（变绿，显示排好的结果）才回到上一层。'); F.tree = T;
    const TN = {};
    const mk = (l, r, p) => { const id = T.add(p, c.a.slice(l, r + 1).join(' '), { sub: '[' + l + ', ' + r + ']', after: c.a.slice(l, r + 1).sort((x, y) => x - y).join(' ') }); TN[l + ',' + r] = id; if (l < r) { const m = (l + r) >> 1; mk(l, m, id); mk(m + 1, r, id); } };
    if (n) mk(0, n - 1, -1);
    snap({ line: 0, note: '先把数组一分为二，各自排好，再把两个有序的半边“合并”。合并时顺便数逆序对：右边的数先被放下时，左边还没放的数都比它大。' });
    const ms = (l, r) => {
      if (l >= r) { if (l === r) snap({ line: 1, l, r, tn: TN[l + ',' + r], tf: TN[l + ',' + r], note: 'msort(' + l + ', ' + r + ')：只有一个数 ' + a[l] + '，本身就是有序的，直接返回上一层。' }); return; }
      const mid = (l + r) >> 1, tn = TN[l + ',' + r];
      snap({ line: 2, l, r, mid, tn, note: '拆分 [' + l + ', ' + r + '] → [' + l + ', ' + mid + '] 和 [' + (mid + 1) + ', ' + r + ']。' });
      ms(l, mid); ms(mid + 1, r);
      let i = l, j = mid + 1, k = l; for (let q = l; q <= r; q++) t[q] = null;
      snap({ tn, line: 4, l, r, mid, i, j, k, note: '合并：左半 [' + a.slice(l, mid + 1).join(', ') + '] 和右半 [' + a.slice(mid + 1, r + 1).join(', ') + '] 都已有序。' });
      while (i <= mid && j <= r) {
        const left = a[i] <= a[j], g = { q: 'a[i] = ' + a[i] + '，a[j] = ' + a[j] + '。先放哪个？', opts: [['左边的 a[i]', 'L'], ['右边的 a[j]', 'R']], ans: left ? 'L' : 'R' };
        if (left) { t[k++] = a[i++]; snap({ tn, line: 6, l, r, mid, i, j, k, guess: g, take: k - 1, note: a[i - 1] + ' ≤ ' + a[j] + '，放左边的 ' + a[i - 1] + '。（相等先放左边，排序是稳定的。）' }); }
        else { const add = mid - i + 1; cnt += add; t[k++] = a[j++]; snap({ tn, line: 7, l, r, mid, i, j, k, guess: g, take: k - 1, note: a[i] + ' > ' + a[j - 1] + '，放右边的 ' + a[j - 1] + '。左边还剩 ' + add + ' 个数（' + a.slice(i, mid + 1).join(', ') + '）都比它大，逆序对 +' + add + '。' }); }
      }
      if (i <= mid) { while (i <= mid) t[k++] = a[i++]; snap({ tn, line: 8, l, r, mid, i, j, k, note: '右半已放完，左半剩下的直接接到后面。' }); }
      if (j <= r) { while (j <= r) t[k++] = a[j++]; snap({ tn, line: 9, l, r, mid, i, j, k, note: '左半已放完，右半剩下的直接接到后面。' }); }
      for (let q = l; q <= r; q++) a[q] = t[q];
      snap({ line: 10, l, r, mid, tn, tf: tn, note: '抄回原数组：[' + l + ', ' + r + '] 现在是 [' + a.slice(l, r + 1).join(', ') + ']。' });
      for (let q = l; q <= r; q++) t[q] = null;
    };
    ms(0, n - 1);
    let brute = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) brute += c.a[p] > c.a[q];
    snap({ line: 11, done: true, note: '排序完成：[' + a.join(', ') + ']，逆序对共 ' + cnt + ' 个（两两比较验证也是 ' + brute + ' 个）。每层合并总共 O(n)，一共约 log₂n 层。' });
    return F;
  },
  draw(f) {
    const inSeg = q => f.l >= 0 && q >= f.l && q <= f.r;
    return row('a', f.a.map((v, q) => ({ v, i: q, c: !inSeg(q) && f.l >= 0 ? 'out' : inSeg(q) && f.mid >= 0 ? (q <= f.mid ? 'red' : 'blue') : '', p: ptrs(q, { i: f.i >= 0 && f.i <= f.mid ? f.i : -9, j: f.j >= 0 && f.j <= f.r ? f.j : -9 }) }))) +
      row('t', f.t.map((v, q) => ({ v, c: v === null ? 'empty' : q === f.take ? 'hit' : 'hl' }))) + legend([['red', '左半'], ['blue', '右半'], ['hl', '已放进 t'], ['hit', '刚放下']]);
  },
  vars: f => [['i', f.i >= 0 ? f.i : '—'], ['j', f.j >= 0 ? f.j : '—'], ['cnt', f.cnt]], count: f => '逆序对 <b>' + f.cnt + '</b>'
});

/* ================= 第 5 步 · 前缀和与差分 ================= */
D.push({
  id: 'pre', stage: 4, tab: '前缀和 · 区间求和', cfg: { a: [3, 1, 4, 1, 5, 9, 2, 6], l: 3, r: 6 },
  title: () => '前缀和 · 预处理 O(n)，每次询问 O(1)',
  code: () => ['s[0] = 0;', 'for (int i = 1; i <= n; i++)', '    s[i] = s[i - 1] + a[i];', '// 询问 a[l] + ... + a[r]', 'cout << s[r] - s[l - 1];'],
  config: c => field('cfg-a', 'a[1..n]（最多 12 个）', c.a) + small('cfg-l', 'l', c.l, 1, c.a.length) + small('cfg-r', 'r', c.r, 1, c.a.length),
  input(id, v, c) {
    if (id === 'cfg-a') { const a = nums(v, 12); if (a.length) c.a = a; }
    if (id === 'cfg-l') c.l = clamp(v, 1, c.a.length, 1); if (id === 'cfg-r') c.r = clamp(v, 1, c.a.length, c.a.length);
    c.l = Math.min(c.l, c.a.length); c.r = Math.min(Math.max(c.r, c.l), c.a.length); return true;
  },
  build(c) {
    const a = [null, ...c.a], n = c.a.length, s = Array(n + 1).fill(null), F = [], { l, r } = c; s[0] = 0;
    F.push({ s: s.slice(), i: 0, line: 0, note: 's[i] 表示 a[1] + a[2] + … + a[i]。s[0] = 0 是“一个都不加”。下标从 1 开始，就是为了让 s[l − 1] 不越界。' });
    for (let i = 1; i <= n; i++) { s[i] = s[i - 1] + a[i]; F.push({ s: s.slice(), i, line: 2, note: 's[' + i + '] = s[' + (i - 1) + '] + a[' + i + '] = ' + s[i - 1] + ' + ' + a[i] + ' = ' + s[i] + '。' }); }
    let sum = 0; for (let i = l; i <= r; i++) sum += a[i];
    F.push({ s: s.slice(), i: -1, q: true, line: 3, note: '询问 a[' + l + '] + … + a[' + r + ']。暴力要加 ' + (r - l + 1) + ' 个数；有了 s，只要一次减法。' });
    F.push({ s: s.slice(), i: -1, q: true, ans: true, line: 4, done: true, guess: { q: 'a[' + l + '..' + r + '] 的和 = s[' + r + '] 减去哪一项？', opts: [['s[' + (l - 1) + ']', 'a'], ['s[' + l + ']', 'b'], ['s[' + (r - 1) + ']', 'c']], ans: 'a' }, note: 's[' + r + '] − s[' + (l - 1) + '] = ' + s[r] + ' − ' + s[l - 1] + ' = ' + (s[r] - s[l - 1]) + '，和逐个相加的 ' + sum + ' 一样。s[' + r + '] 是前 ' + r + ' 个的和，减掉前 ' + (l - 1) + ' 个，剩下的正好是第 ' + l + '～' + r + ' 个。' });
    return F;
  },
  draw(f, c) {
    const { l, r } = c, n = c.a.length;
    return row('a', [{ v: '—', i: 0, c: 'empty' }, ...c.a.map((v, k) => ({ v, i: k + 1, c: (f.q && k + 1 >= l && k + 1 <= r ? 'hl' : '') + (k + 1 === f.i ? ' mid' : '') }))]) +
      row('s', f.s.map((v, k) => ({ v, i: k, c: v === null ? 'empty' : f.ans && k === r ? 'hit' : f.ans && k === l - 1 ? 'red' : k === f.i ? 'mid' : '', p: f.ans && k === r ? 's[r]' : f.ans && k === l - 1 ? 's[l−1]' : '' }))) + legend([['hl', '要求和的区间'], ['hit', 's[r]'], ['red', 's[l − 1]']]) + (n ? '' : '');
  },
  vars: (f, c) => [['i', f.i >= 0 ? f.i : '—'], ['l', c.l], ['r', c.r]], count: (f, c) => f.ans ? '答案 <b>' + (f.s[c.r] - f.s[c.l - 1]) + '</b>' : ''
});
D.push({
  id: 'diff', stage: 4, tab: '差分 · 区间加', cfg: { a: [3, 1, 4, 1, 5, 9, 2, 6], ops: [[2, 5, 3], [4, 8, 2], [1, 3, -1]] },
  title: () => '差分 · 每次区间修改 O(1)',
  code: () => ['for (int i = 1; i <= n; i++) d[i] = a[i] - a[i - 1];', '// 区间 [x, y] 每个数加 z：只改两个点', 'd[x] += z;', 'd[y + 1] -= z;', '// 全部改完，做一遍前缀和还原出 a', 'for (int i = 1; i <= n; i++) a[i] = a[i - 1] + d[i];'],
  config: c => field('cfg-a', 'a[1..n]（最多 10 个）', c.a) + field('cfg-ops', '操作 x y z（分号分隔）', c.ops.map(o => o.join(' ')).join('; ')),
  input(id, v, c) {
    if (id === 'cfg-a') { const a = nums(v, 10); if (a.length) c.a = a; }
    if (id === 'cfg-ops') { const ops = String(v).split(/[;；]/).map(s => nums(s, 3)).filter(o => o.length === 3).slice(0, 4); if (ops.length) c.ops = ops; }
    const n = c.a.length; c.ops = c.ops.map(([x, y, z]) => { x = Math.max(1, Math.min(n, x)); y = Math.max(x, Math.min(n, y)); return [x, y, z]; }); return true;
  },
  build(c) {
    const n = c.a.length, a = [0, ...c.a], d = Array(n + 2).fill(0), F = [], ref = a.slice(); let touched = 0, brute = 0;
    for (let i = 1; i <= n; i++) d[i] = a[i] - a[i - 1];
    const snap = o => F.push(Object.assign({ d: d.slice(), out: null, mark: [] }, o));
    snap({ line: 0, note: 'd[i] = a[i] − a[i−1]：相邻两数的“落差”。a 是 d 的前缀和，所以改 d 的一个点，会影响 a 从这个点往后的所有数。' });
    c.ops.forEach(([x, y, z]) => {
      for (let i = x; i <= y; i++) ref[i] += z; brute += y - x + 1;
      snap({ line: 1, op: [x, y, z], note: '操作：a[' + x + '..' + y + '] 每个数加 ' + z + '。暴力要改 ' + (y - x + 1) + ' 个数。' });
      d[x] += z; touched++;
      snap({ line: 2, op: [x, y, z], mark: [x], guess: { q: '区间 [' + x + ', ' + y + '] 加 ' + z + '，d 里需要改哪些位置？', opts: [['d[' + x + '] 和 d[' + (y + 1) + ']', 'a'], ['d[' + x + '] 到 d[' + y + '] 每一个', 'b'], ['d[' + (x - 1) + '] 和 d[' + y + ']', 'c']], ans: 'a' }, note: 'd[' + x + '] += ' + z + '：从第 ' + x + ' 个起，后面每个数都被抬高了 ' + z + '。' });
      d[y + 1] -= z; touched++;
      snap({ line: 3, op: [x, y, z], mark: [x, y + 1], note: 'd[' + (y + 1) + '] −= ' + z + '：从第 ' + (y + 1) + ' 个起再抵消回来，所以只有 [' + x + ', ' + y + '] 真的变了。' + (y + 1 > n ? '（y + 1 = ' + (y + 1) + ' 超出 n，数组要多开一格。）' : '') });
    });
    const out = Array(n + 1).fill(null); out[0] = 0;
    for (let i = 1; i <= n; i++) { out[i] = out[i - 1] + d[i]; snap({ line: 5, out: out.slice(), i, note: 'a[' + i + '] = a[' + (i - 1) + '] + d[' + i + '] = ' + out[i - 1] + ' + ' + d[i] + ' = ' + out[i] + (out[i] === ref[i] ? '' : '（不对！）') + '。' }); }
    F[F.length - 1].done = true; F[F.length - 1].note += '全部还原完毕，和逐个修改的结果一致。差分改了 ' + touched + ' 个点，暴力改了 ' + brute + ' 个数。';
    return F;
  },
  draw(f, c) {
    const n = c.a.length, op = f.op;
    return row('原 a', c.a.map((v, k) => ({ v, i: k + 1, c: op && k + 1 >= op[0] && k + 1 <= op[1] ? 'hl' : '' }))) +
      row('d', f.d.slice(1, n + 2).map((v, k) => ({ v, i: k + 1, c: (f.mark.includes(k + 1) ? 'hit' : '') + (k + 1 === f.i ? ' mid' : '') + (k === n ? ' extra' : '') }))) +
      (f.out ? row('新 a', f.out.slice(1).map((v, k) => ({ v, i: k + 1, c: v === null ? 'empty' : k + 1 === f.i ? 'mid' : 'ok' }))) : '') +
      legend([['hl', '本次要加的区间'], ['hit', '刚改过的 d'], ['ok', '已还原']]) + (op ? '<p class="subtle">当前操作：[' + op[0] + ', ' + op[1] + '] 加 ' + op[2] + '</p>' : '');
  },
  vars: f => [['x', f.op ? f.op[0] : '—'], ['y', f.op ? f.op[1] : '—'], ['z', f.op ? f.op[2] : '—']], count: () => ''
});

/* ================= 第 6 步 · 双指针 ================= */
D.push({
  id: 'win', stage: 5, tab: '滑动窗口 · 逛画展', cfg: { a: [2, 5, 3, 1, 3, 2, 4, 1, 1, 5, 4, 3], m: 5 },
  title: () => '双指针 · P1638 逛画展',
  code: () => ['for (int r = 1, l = 1; r <= n; r++) {', '    if (cnt[a[r]]++ == 0) kinds++;     // 右端进窗口', '    while (kinds == m) {               // 画家到齐了', '        if (r - l < best) best = r - l;  // 记下更短的', '        if (--cnt[a[l]] == 0) kinds--;   // 左端出窗口', '        l++;', '    }', '}'],
  config: c => field('cfg-a', '每幅画的画家编号（最多 16 个）', c.a) + small('cfg-m', '画家数 m', c.m, 1, 6),
  input(id, v, c) {
    if (id === 'cfg-a') { const a = nums(v, 16, x => Number.isFinite(x) && x >= 1 && x <= 6); if (a.length) c.a = a; }
    if (id === 'cfg-m') c.m = clamp(v, 1, 6, c.m);
    c.a = c.a.map(x => Math.min(x, c.m)); for (let k = 1; k <= c.m; k++) if (!c.a.includes(k)) c.a.push(k); c.a = c.a.slice(0, 16); return true;
  },
  build(c) {
    const a = [0, ...c.a], n = c.a.length, m = c.m, cnt = Array(m + 1).fill(0), F = []; let kinds = 0, l = 1, best = [0, n + 1];
    const snap = o => F.push(Object.assign({ l, kinds, cnt: cnt.slice(), best: best.slice() }, o));
    snap({ r: 0, line: 0, note: '要找一段最短的连续区间，m = ' + m + ' 位画家的画都至少有一幅。暴力枚举所有区间是 O(n²)；双指针中 l 和 r 都只往右走，总共 O(n)。' });
    for (let r = 1; r <= n; r++) {
      const isNew = cnt[a[r]]++ === 0; if (isNew) kinds++;
      const full = kinds === m;
      snap({ r, line: 1, guess: { q: '窗口 [' + l + ', ' + r + '] 里现在有 ' + kinds + ' 位画家（共 ' + m + ' 位）。接下来？', opts: [['收缩左端：l++', 's'], ['继续扩展右端：r++', 'g']], ans: full ? 's' : 'g' }, note: 'r = ' + r + '：画家 ' + a[r] + ' 进窗口' + (isNew ? '，是新面孔，kinds = ' + kinds : '，已经有了') + '。' + (full ? '' : '还没到齐，r 继续右移。') });
      while (kinds === m) {
        if (r - l < best[1] - best[0]) { best = [l, r]; snap({ r, line: 3, note: '画家到齐！[' + l + ', ' + r + '] 长度 ' + (r - l + 1) + '，是目前最短的，记下来。' }); }
        else snap({ r, line: 3, note: '[' + l + ', ' + r + '] 也到齐了，但不比记下的更短。' });
        const out = a[l]; if (--cnt[out] === 0) kinds--; l++;
        snap({ r, line: 4, note: '左端的画家 ' + out + ' 出窗口，l = ' + l + '。' + (cnt[out] === 0 ? '窗口里没有画家 ' + out + ' 了，kinds = ' + kinds + '，不再收缩。' : '窗口里还有画家 ' + out + '，继续收缩。') });
      }
    }
    snap({ r: n, line: 7, done: true, note: '答案：[' + best[0] + ', ' + best[1] + ']，长度 ' + (best[1] - best[0] + 1) + '。r 走了 ' + n + ' 步，l 也最多走 ' + n + ' 步，所以是 O(n)。' });
    return F;
  },
  draw(f, c) {
    const won = f.best[1] <= c.a.length;
    return row('a', c.a.map((v, k) => { const i = k + 1, inW = i >= f.l && i <= f.r; return { v, i, c: (inW ? 'win' : '') + (won && i >= f.best[0] && i <= f.best[1] ? ' best' : '') + (i === f.r && f.line === 1 ? ' mid' : ''), p: ptrs(i, { l: f.l <= f.r ? f.l : -9, r: f.r }) }; })) +
      row('cnt', f.cnt.slice(1).map((v, k) => ({ v, i: '画家 ' + (k + 1), c: v ? 'ok' : 'empty' })), ' wide') + legend([['win', '当前窗口 [l, r]'], ['best', '目前最短答案'], ['ok', '窗口里有这位画家']]);
  },
  vars: f => [['l', f.l], ['r', f.r], ['kinds', f.kinds]], count: (f, c) => f.best[1] <= c.a.length ? '最短 <b>' + (f.best[1] - f.best[0] + 1) + '</b>：[' + f.best[0] + ', ' + f.best[1] + ']' : '还没找到'
});

/* ================= 第 7 步 · DFS ================= */
D.push({
  id: 'perm', stage: 6, tab: '全排列 · 回溯', cfg: { n: 3 },
  title: () => 'DFS · P1706 全排列',
  code: () => ['void dfs(int k) {                 // 决定第 k 个位置', '    if (k > n) { print(path); return; }', '    for (int i = 1; i <= n; i++)', '        if (!used[i]) {', '            used[i] = true; path[k] = i;', '            dfs(k + 1);', '            used[i] = false;      // 回溯：撤销选择', '        }', '}'],
  config: c => small('cfg-n', 'n（1～4）', c.n, 1, 4) + note('n = 3 时有 3! = 6 个排列；n = 4 有 24 个，帧数较多。'),
  input(id, v, c) { if (id === 'cfg-n') { c.n = clamp(v, 1, 4, 3); return true; } },
  build(c) {
    const n = c.n, used = Array(n + 1).fill(false), path = Array(n + 1).fill(null), out = [], stack = [], F = [];
    const T = new Tree('DFS 搜索树：第 k 层决定第 k 个位置放什么', true, '从“开始”出发，每往下一层就决定一个位置；走到最底层（叶子）得到一个完整的排列并输出，然后退回上一层换一个数。方块左上角的数字是访问顺序：先深后广。'); F.tree = T;
    const root = T.add(-1, '开始', { sub: 'dfs(1)' }), KID = {};
    const grow = (nd, k, pre) => { for (let i = 1; i <= n; i++) if (!pre.includes(i)) { const q = pre.concat([i]); const id = T.add(nd, i, { sub: '第 ' + k + ' 位', kind: k === n ? 'leaf' : '', after: k === n ? q.join(' ') : undefined }); KID[nd + ',' + i] = id; if (k < n) grow(id, k + 1, q); } };
    grow(root, 1, []);
    const snap = o => F.push(Object.assign({ used: used.slice(), path: path.slice(), out: out.slice(), stack: stack.slice() }, o));
    const dfs = (k, nd) => {
      stack.push(k);
      if (k > n) { out.push(path.slice(1).join(' ')); snap({ k, line: 1, tn: nd, tf: nd, note: 'k = ' + k + ' > n，n 个位置都放好了：输出 ' + path.slice(1).join(' ') + '，然后返回上一层。' }); stack.pop(); return; }
      snap({ k, line: 0, tn: nd, note: '进入 dfs(' + k + ')：要决定第 ' + k + ' 个位置放哪个数。' });
      for (let i = 1; i <= n; i++) if (!used[i]) {
        const opts = []; for (let q = 1; q <= n; q++) opts.push([String(q), String(q)]);
        used[i] = true; path[k] = i;
        snap({ k, line: 4, pick: i, tn: KID[nd + ',' + i], guess: { q: 'path = [' + path.slice(1, k).map(String).concat(['?']).join(', ') + ']，第 ' + k + ' 个位置接下来放几？', opts, ans: String(i) }, note: '第 ' + k + ' 个位置放 ' + i + '（' + i + ' 还没用过），标记 used[' + i + '] = true。' });
        dfs(k + 1, KID[nd + ',' + i]);
        used[i] = false; path[k] = null;
        snap({ k, line: 6, pick: i, tn: nd, note: '从 dfs(' + (k + 1) + ') 回来了：撤销第 ' + k + ' 个位置的 ' + i + '，used[' + i + '] = false，接着试下一个数。' });
      }
      stack.pop();
    };
    dfs(1, root);
    snap({ k: 0, line: 8, done: true, tn: root, note: '全部输出完毕，共 ' + out.length + ' 个排列（' + n + '! = ' + out.length + '）。“选 → 递归 → 撤销”这三步就是回溯的全部。' });
    return F;
  },
  draw(f, c) {
    const n = c.n;
    return row('path', f.path.slice(1).map((v, k) => ({ v, i: '第 ' + (k + 1) + ' 位', c: (k + 1 === f.k ? 'mid' : '') + (v === null ? ' empty' : ' hl') })), ' wide') +
      row('used', Array.from({ length: n }, (_, k) => ({ v: k + 1, c: f.used[k + 1] ? 'red' : '', i: f.used[k + 1] ? '用过' : '可用' }))) +
      '<div class="stack"><span class="vlab">调用栈</span>' + (f.stack.length ? f.stack.map(k => '<code>dfs(' + k + ')</code>').join('<i>›</i>') : '<code>—</code>') + '</div>' +
      '<div class="outs"><span class="vlab">已输出</span>' + (f.out.length ? f.out.map((s, k) => '<code' + (k === f.out.length - 1 && f.line === 1 ? ' class="new"' : '') + '>' + s + '</code>').join('') : '<code>—</code>') + '</div>';
  },
  vars: f => [['k', f.k || '—'], ['深度', f.stack.length]], count: f => '已输出 <b>' + f.out.length + '</b> 个'
});

/* ================= 第 8 步 · BFS ================= */
const KN = [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]];
D.push({
  id: 'bfs', stage: 7, tab: '马的遍历 · 一层层扩散', cfg: { n: 5, m: 5, x: 1, y: 1 },
  title: () => 'BFS · P1443 马的遍历',
  code: () => ['q.push({x, y}); d[x][y] = 0;', 'while (!q.empty()) {', '    auto [cx, cy] = q.front(); q.pop();', '    for (int k = 0; k < 8; k++) {', '        int nx = cx + dx[k], ny = cy + dy[k];', '        if (出界 || d[nx][ny] != -1) continue;', '        d[nx][ny] = d[cx][cy] + 1; q.push({nx, ny});', '    }', '}'],
  config: c => small('cfg-n', '行 n', c.n, 2, 8) + small('cfg-m', '列 m', c.m, 2, 8) + small('cfg-x', '起点行', c.x, 1, c.n) + small('cfg-y', '起点列', c.y, 1, c.m),
  input(id, v, c) { const k = id.slice(4); if (k === 'n' || k === 'm') c[k] = clamp(v, 2, 8, 5); if (k === 'x') c.x = clamp(v, 1, c.n, 1); if (k === 'y') c.y = clamp(v, 1, c.m, 1); c.x = Math.min(c.x, c.n); c.y = Math.min(c.y, c.m); return true; },
  build(c) {
    const { n, m, x, y } = c, d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(-1)), q = [], F = []; let head = 0;
    const snap = o => F.push(Object.assign({ d: d.map(r => r.slice()), q: q.slice(head), cur: null, fresh: [], tq: q.slice(head).map(p => ID[p]) }, o));
    const T = new Tree('BFS 树：第 k 层就是“第 k 步才能跳到”的格子', false, '每个格子第一次被发现时，就挂在“发现它的那个格子”下面。BFS 一层一层地处理：同一层的全部处理完，才轮到下一层。方块左上角的数字是出队顺序，青色边框是正在队列里排队的格子。'); F.tree = T;
    const ID = {}; ID[[x, y]] = T.add(-1, '(' + x + ',' + y + ')', { sub: '起点 d=0' });
    q.push([x, y]); d[x][y] = 0;
    snap({ line: 0, tr: [ID[[x, y]]], note: '起点 (' + x + ', ' + y + ') 入队，距离 0。队列保证：先进去的点距离小，先出来。' });
    while (head < q.length) {
      const [cx, cy] = q[head++], fresh = [];
      snap({ line: 2, cur: [cx, cy], tn: ID[[cx, cy]], note: '队首 (' + cx + ', ' + cy + ') 出队，它的距离是 ' + d[cx][cy] + '。' });
      for (const [dx, dy] of KN) { const nx = cx + dx, ny = cy + dy; if (nx < 1 || nx > n || ny < 1 || ny > m || d[nx][ny] !== -1) continue; d[nx][ny] = d[cx][cy] + 1; q.push([nx, ny]); fresh.push([nx, ny]); ID[[nx, ny]] = T.add(ID[[cx, cy]], '(' + nx + ',' + ny + ')', { sub: 'd=' + d[nx][ny] }); }
      snap({ line: 6, cur: [cx, cy], fresh, tn: ID[[cx, cy]], tr: fresh.map(p => ID[p]), guess: fresh.length ? { q: '从距离 ' + d[cx][cy] + ' 的 (' + cx + ', ' + cy + ') 跳一步，新发现的格子距离是？', opts: [[String(d[cx][cy]), 'a'], [String(d[cx][cy] + 1), 'b'], [String(d[cx][cy] + 2), 'c']], ans: 'b' } : null, note: fresh.length ? '8 个方向里，有 ' + fresh.length + ' 个格子第一次被走到：' + fresh.map(p => '(' + p + ')').join(' ') + '，距离都记为 ' + (d[cx][cy] + 1) + ' 并入队。第一次到达时的步数就是最少步数。' : '8 个方向不是出界就是已经走过，没有新格子。' });
    }
    let un = 0; for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) if (d[i][j] < 0) un++;
    snap({ line: 8, done: true, tn: null, note: '队列空了，BFS 结束。每个格子只入队一次，复杂度 O(nm)。' + (un ? '有 ' + un + ' 个格子走不到，按题目要求输出 −1。' : '') });
    return F;
  },
  draw(f, c) {
    const { n, m } = c, isF = (i, j) => f.fresh.some(p => p[0] === i && p[1] === j);
    let h = '<div class="grid-viz" style="--c:' + m + '">';
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const v = f.d[i][j], cur = f.cur && f.cur[0] === i && f.cur[1] === j; h += '<div class="g ' + (cur ? 'mid' : isF(i, j) ? 'hit' : v === 0 ? 'start' : v > 0 ? 'lv' + Math.min(v, 6) : '') + '">' + (v >= 0 ? v : (f.done ? '−1' : '')) + '</div>'; }
    return h + '</div><div class="queue"><span class="vlab">队列</span>' + (f.q.length ? f.q.slice(0, 14).map(p => '<code>(' + p + ')</code>').join('') + (f.q.length > 14 ? '<code>… 共 ' + f.q.length + '</code>' : '') : '<code>空</code>') + '</div>' + legend([['mid', '正在出队'], ['hit', '刚发现'], ['lv2', '已确定距离（颜色越深越远）']]);
  },
  vars: f => [['当前', f.cur ? '(' + f.cur + ')' : '—'], ['队长', f.q.length]], count: f => { let k = 0; f.d.forEach(r => r.forEach(v => { if (v >= 0) k++; })); return '已到达 <b>' + k + '</b> 格'; }
});

/* ================= 第 9 步 · 贪心 ================= */
const SEG0 = [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [8, 11], [8, 12], [2, 14], [12, 16]];
D.push({
  id: 'greedy', stage: 8, tab: '活动安排 · 最早结束', cfg: { seg: SEG0.map(s => s.slice()) },
  title: () => '贪心 · P1803 线段覆盖',
  code: () => ['sort(seg, seg + n, cmp);          // 按结束时间从早到晚', 'int cnt = 0, end = 0;', 'for (int i = 0; i < n; i++)', '    if (seg[i].s >= end) {           // 和已选的不冲突', '        cnt++; end = seg[i].e;       // 参加，更新结束时间', '    }'],
  config: c => field('cfg-seg', '比赛 开始-结束（逗号分隔）', c.seg.map(s => s.join('-')).join(', ')) + btn('cfg-rand', '随机一组'),
  input(id, v, c) { if (id === 'cfg-seg') { const s = String(v).split(/[,，;\s]+/).map(t => t.split(/[-~—]/).map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite) && p[0] >= 0 && p[1] > p[0] && p[1] <= 40).slice(0, 12); if (s.length) c.seg = s; return true; } },
  act(id, c) { if (id === 'cfg-rand') { c.seg = Array.from({ length: 9 }, () => { const s = Math.floor(Math.random() * 14); return [s, s + 1 + Math.floor(Math.random() * 5)]; }); return true; } },
  build(c) {
    const raw = c.seg.map((s, k) => ({ s: s[0], e: s[1], id: k + 1 })), F = [], st = raw.map(() => '');
    F.push({ list: raw, st: st.slice(), i: -1, end: null, cnt: 0, line: 0, note: '要选尽量多场互不重叠的比赛。直觉“选最短的”“选最早开始的”都会出错；正确的贪心是：先选结束最早的，给后面留下最多时间。' });
    const list = raw.slice().sort((p, q) => p.e - q.e || p.s - q.s); let end = 0, cnt = 0;
    F.push({ list, st: st.slice(), i: -1, end, cnt, line: 0, note: '按结束时间从早到晚排好序。' });
    list.forEach((g, i) => {
      const ok = g.s >= end, q = { q: '比赛 [' + g.s + ', ' + g.e + ')，已选的比赛占用到 ' + end + '。能参加吗？', opts: [['能，参加', 'y'], ['不能，冲突', 'n']], ans: ok ? 'y' : 'n' };
      if (ok) { st[i] = 'take'; cnt++; const old = end; end = g.e; F.push({ list, st: st.slice(), i, end, cnt, line: 4, guess: q, note: '开始 ' + g.s + ' ≥ ' + old + '，不冲突：参加，end 更新为 ' + end + '。' }); }
      else { st[i] = 'skip'; F.push({ list, st: st.slice(), i, end, cnt, line: 3, guess: q, note: '开始 ' + g.s + ' < ' + end + '，和已选的冲突，跳过。' }); }
    });
    F.push({ list, st: st.slice(), i: -1, end, cnt, line: 5, done: true, note: '最多参加 ' + cnt + ' 场。为什么对：最早结束的那场，换成任何别的第一场都不会让后面多出时间，所以先选它不会吃亏。' });
    return F;
  },
  draw(f) {
    const mx = Math.max(...f.list.map(g => g.e), 1);
    return '<div class="tl" style="--mx:' + mx + '">' + f.list.map((g, i) => '<div class="tl-row ' + (f.st[i] || '') + (i === f.i ? ' cur' : '') + '"><span class="tl-id">#' + g.id + '</span><span class="tl-track"><i style="left:' + (g.s / mx * 100) + '%;width:' + ((g.e - g.s) / mx * 100) + '%">' + g.s + '–' + g.e + '</i>' + (f.end !== null && i === f.i ? '' : '') + '</span></div>').join('') + (f.end !== null ? '<div class="tl-end" style="left:calc(52px + (100% - 52px) * ' + (f.end / mx) + ')"><span>end = ' + f.end + '</span></div>' : '') + '</div>' + legend([['take', '参加'], ['skip', '冲突跳过'], ['mid', '正在判断']]);
  },
  vars: f => [['i', f.i >= 0 ? f.i : '—'], ['end', f.end ?? '—'], ['cnt', f.cnt]], count: f => '已参加 <b>' + f.cnt + '</b> 场'
});

/* ================= 第 10 步 · 动态规划 ================= */
const KN0 = [[2, 3], [3, 4], [4, 5], [5, 6]];
D.push({
  id: 'knap', stage: 9, tab: '0/1 背包 · 采药', cfg: { T: 10, items: KN0.map(x => x.slice()), fwd: false },
  title: c => c.fwd ? '错误写法 · 正着枚举' : '0/1 背包 · P1048 采药',
  code: c => ['// dp[j]：总时间不超过 j 时，能采到的最大价值', 'for (int i = 1; i <= m; i++)', c.fwd ? '    for (int j = w[i]; j <= T; j++)    // 正着：错！' : '    for (int j = T; j >= w[i]; j--)    // 倒着枚举', '        dp[j] = max(dp[j], dp[j - w[i]] + v[i]);', 'cout << dp[T];'],
  config: c => small('cfg-T', '总时间 T', c.T, 1, 14) + field('cfg-items', '草药 时间:价值（逗号分隔）', c.items.map(x => x.join(':')).join(', ')) + btn('cfg-fwd', c.fwd ? '改回倒着枚举' : '试试正着枚举（错误）', !c.fwd),
  input(id, v, c) {
    if (id === 'cfg-T') c.T = clamp(v, 1, 14, 10);
    if (id === 'cfg-items') { const it = String(v).split(/[,，;\s]+/).map(t => t.split(/[:：]/).map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite) && p[0] >= 1 && p[0] <= 14 && p[1] >= 0).slice(0, 5); if (it.length) c.items = it; }
    return true;
  },
  act(id, c) { if (id === 'cfg-fwd') { c.fwd = !c.fwd; return true; } },
  build(c) {
    const { T, items, fwd } = c, dp = Array(T + 1).fill(0), F = [];
    const snap = o => F.push(Object.assign({ dp: dp.slice(), i: -1, j: -1 }, o));
    snap({ line: 0, note: 'dp 一开始全是 0：什么都不采，价值 0。每株草药只有“采”或“不采”两种选择，所以叫 0/1 背包。' });
    items.forEach(([w, v], i) => {
      const round = new Set();
      snap({ i, line: 1, note: '考虑第 ' + (i + 1) + ' 株草药：时间 ' + w + '，价值 ' + v + '。' + (fwd ? '这次 j 从小往大枚举。' : 'j 从大往小枚举。') });
      const js = []; if (fwd) for (let j = w; j <= T; j++) js.push(j); else for (let j = T; j >= w; j--) js.push(j);
      for (const j of js) {
        const keep = dp[j], take = dp[j - w] + v, reuse = round.has(j - w), better = take > keep;
        if (better) { dp[j] = take; round.add(j); }
        snap({ i, j, from: j - w, line: 3, upd: better, reuse: reuse && better, stuck: reuse && better, guess: { q: 'dp[' + j + ']：不采 = ' + keep + '，采 = dp[' + (j - w) + '] + ' + v + ' = ' + take + '。取哪个？', opts: [['不采', 'k'], ['采', 't']], ans: better ? 't' : 'k' },
          note: 'dp[' + j + '] = max(不采 ' + keep + ', 采 dp[' + (j - w) + '] + ' + v + ' = ' + take + ') = ' + dp[j] + '。' + (reuse && better ? '⚠ dp[' + (j - w) + '] 这一轮已经采过第 ' + (i + 1) + ' 株了，这里又采一次，同一株草药被拿了两次！' : '') });
      }
    });
    let best = 0; const m = items.length; for (let s = 0; s < 1 << m; s++) { let tw = 0, tv = 0; for (let k = 0; k < m; k++) if (s >> k & 1) { tw += items[k][0]; tv += items[k][1]; } if (tw <= T) best = Math.max(best, tv); }
    snap({ line: 4, done: true, stuck: dp[T] !== best, note: '答案 dp[' + T + '] = ' + dp[T] + '。' + (dp[T] === best ? '枚举所有采法验证，最大价值确实是 ' + best + '。倒着枚举时，dp[j − w] 还是“上一株”的结果，所以每株最多用一次。' : '可每株只能采一次时，最大价值是 ' + best + '。正着枚举让同一株被重复采——这其实是“完全背包”的写法。') });
    return F;
  },
  draw(f, c) {
    return row('草药', c.items.map(([w, v], k) => ({ v: w + ':' + v, i: '#' + (k + 1), c: k === f.i ? 'mid' : k < f.i || f.done ? 'out' : '' })), ' wide') +
      row('dp', f.dp.map((v, j) => ({ v, i: j, c: (j === f.j ? (f.reuse ? 'bad' : f.upd ? 'hit' : 'mid') : j === f.from ? 'hl' : ''), p: j === f.j ? 'j' : j === f.from ? 'j−w' : '' }))) + legend([['mid', 'dp[j]'], ['hl', 'dp[j − w]'], ['hit', '变大了']]);
  },
  vars: (f, c) => [['i', f.i >= 0 ? f.i + 1 : '—'], ['j', f.j >= 0 ? f.j : '—'], ['dp[T]', f.dp[c.T]]], count: () => ''
});

/* ---------- 第 10 步 · 选或不选的决策树（为什么需要 DP） ---------- */
D.push({
  id: 'ktree', stage: 9, tab: '决策树 · 为什么要 DP', cfg: { T: 8, items: [[2, 3], [3, 4], [4, 5], [5, 6]] },
  title: () => '暴力 DFS · 每株采或不采',
  code: () => ['int best = 0;', 'void dfs(int i, int t, int s) {   // 考虑第 i 株，还剩 t 分钟，已得价值 s', '    if (i > m) { best = max(best, s); return; }', '    dfs(i + 1, t, s);                       // 不采第 i 株', '    if (t >= w[i])', '        dfs(i + 1, t - w[i], s + v[i]);     // 采第 i 株', '}'],
  config: c => small('cfg-T', '总时间 T', c.T, 1, 12) + field('cfg-items', '草药 时间:价值（最多 4 株）', c.items.map(x => x.join(':')).join(', ')),
  input(id, v, c) {
    if (id === 'cfg-T') c.T = clamp(v, 1, 12, 8);
    if (id === 'cfg-items') { const it = String(v).split(/[,，;\s]+/).map(t => t.split(/[:：]/).map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite) && p[0] >= 1 && p[0] <= 12 && p[1] >= 0).slice(0, 4); if (it.length) c.items = it; }
    return true;
  },
  build(c) {
    const { T: TT, items } = c, m = items.length, F = [], seenState = new Map(); let best = 0, calls = 0, dups = 0;
    const T = new Tree('决策树：每一层决定一株草药“采”还是“不采”', true, '从根出发，往左是不采、往右是采；方块里是“还剩几分钟 / 已得价值”。走到最底层就是一种完整的采法。虚线黄框表示“第 i 层、剩余时间相同”的状态以前出现过——暴力会把它下面的整棵子树再算一遍，DP 只算一次，这就是 DP 快的原因。'); F.tree = T;
    const mk = (p, i, t, s, side, el) => { const key = i + ',' + t, dup = seenState.has(key); if (!dup) seenState.set(key, 1); else dups++; const id = T.add(p, '剩 ' + t + ' / 值 ' + s, { sub: i > m ? '采法结束' : '第 ' + i + ' 株', side, el, kind: i > m ? 'leaf' : '', dup, after: i > m ? '价值 ' + s : undefined }); if (i <= m) { mk(id, i + 1, t, s, 0, '不采 #' + i); if (t >= items[i - 1][0]) mk(id, i + 1, t - items[i - 1][0], s + items[i - 1][1], 1, '采 #' + i); else T.add(id, '采不了', { kind: 'cut', side: 1, el: '时间不够', sub: '需要 ' + items[i - 1][0] + ' 分钟' }); } return id; };
    const root = mk(-1, 1, TT, 0, 0, '');
    const kids = id => T.nodes.filter(n => n.p === id);
    const snap = o => F.push(Object.assign({ best, calls }, o));
    snap({ line: 0, tn: null, note: '先用最笨的办法：每株草药都试“采”和“不采”两种，m 株就有 2^m 种采法。下面把这个过程画成一棵树。' });
    const dfs = id => {
      const nd = T.nodes[id]; calls++;
      const [t, s] = nd.label.match(/\d+/g).map(Number), i = (nd.sub.match(/\d+/) || [m + 1])[0] * 1;
      if (nd.kind === 'leaf') { const better = s > best; best = Math.max(best, s); snap({ line: 2, tn: id, tf: id, note: '所有草药都决定完了：这种采法价值 ' + s + '。' + (better ? '比之前都好，best = ' + s + '。' : 'best 仍是 ' + best + '。') }); return; }
      snap({ line: 1, tn: id, note: 'dfs(' + i + ', ' + t + ', ' + s + ')：考虑第 ' + i + ' 株（时间 ' + items[i - 1][0] + '，价值 ' + items[i - 1][1] + '），还剩 ' + t + ' 分钟。' + (nd.dup ? '⚠ “第 ' + i + ' 株、剩 ' + t + ' 分钟”这个状态之前已经出现过，下面的计算会重复一遍。' : '') });
      const [L, R] = [kids(id).find(k => k.side === 0), kids(id).find(k => k.side === 1)];
      snap({ line: 3, tn: id, note: '先试“不采第 ' + i + ' 株”，时间和价值都不变，进入下一层。' }); dfs(L.id);
      const can = R.kind !== 'cut';
      snap({ line: 4, tn: id, guess: { q: '还剩 ' + t + ' 分钟，第 ' + i + ' 株要 ' + items[i - 1][0] + ' 分钟。能采吗？', opts: [['能', 'y'], ['不能', 'n']], ans: can ? 'y' : 'n' }, note: can ? '时间够，再试“采第 ' + i + ' 株”：剩 ' + (t - items[i - 1][0]) + ' 分钟，价值 ' + (s + items[i - 1][1]) + '。' : '时间不够，采不了，这一枝直接剪掉。' });
      if (can) dfs(R.id); else snap({ line: 4, tn: R.id, tf: R.id, note: '剪枝：第 ' + i + ' 株需要 ' + items[i - 1][0] + ' 分钟，只剩 ' + t + ' 分钟。' });
      snap({ line: 6, tn: id, tf: id, note: '第 ' + i + ' 株的两种选择都试完了，返回上一层。' });
    };
    dfs(root);
    snap({ line: 6, done: true, tn: root, note: '最大价值 best = ' + best + '。暴力一共调用了 ' + calls + ' 次 dfs，其中 ' + dups + ' 次是重复的状态（第 i 株、剩余时间都相同）。m = 100 时调用次数会到 2^100；而 DP 的表只有 m × (T + 1) 格，每个状态只算一次。' });
    return F;
  },
  draw(f, c) {
    return row('草药', c.items.map(([w, v], k) => ({ v: w + ':' + v, i: '#' + (k + 1) })), ' wide') + '<div class="range-bar"><span>目前最好</span><b>best = ' + f.best + '</b><span>已调用 dfs ' + f.calls + ' 次</span></div>';
  },
  vars: f => [['best', f.best], ['调用次数', f.calls]], count: () => ''
});

/* ---------- 第 10 步 · 多重背包（二进制拆分） ---------- */
D.push({
  id: 'mknap', stage: 9, tab: '多重背包 · 二进制拆分', cfg: { W: 12, items: [[3, 2, 5], [5, 3, 2]] },
  title: () => '多重背包 · 二进制拆分 P1776',
  code: () => ['// 第 i 种：每件价值 v、重量 w，共 m 件', 'for (int i = 1; i <= n; i++)', '    for (int k = 1; m > 0; k *= 2) {      // 1、2、4……件一捆', '        int c = min(k, m); m -= c;          // 这一捆打 c 件', '        int cw = c * w, cv = c * v;          // 一捆的重量和价值', '        for (int j = W; j >= cw; j--)        // 当作 0/1 物品，倒着', '            dp[j] = max(dp[j], dp[j - cw] + cv);', '    }', 'cout << dp[W];'],
  config: c => small('cfg-W', '载重 W', c.W, 1, 16) + field('cfg-items', '宝物 价值:重量:件数（逗号分隔）', c.items.map(x => x.join(':')).join(', ')),
  input(id, v, c) {
    if (id === 'cfg-W') c.W = clamp(v, 1, 16, 12);
    if (id === 'cfg-items') { const it = String(v).split(/[,，;\s]+/).map(t => t.split(/[:：]/).map(Number)).filter(p => p.length === 3 && p.every(Number.isFinite) && p[0] >= 0 && p[1] >= 1 && p[1] <= 16 && p[2] >= 1 && p[2] <= 9).slice(0, 3); if (it.length) c.items = it; }
    return true;
  },
  build(c) {
    const { W, items } = c, dp = Array(W + 1).fill(0), F = [], packs = [];
    const snap = o => F.push(Object.assign({ dp: dp.slice(), packs: packs.map(p => Object.assign({}, p)), i: -1, j: -1, from: -1, pk: -1 }, o));
    const T = new Tree('拆分树：每种宝物被打成哪几捆', false, '根下面是每一种宝物，再下面是它被拆成的“捆”（1、2、4……件）。之后的 DP 只处理这些捆，每捆当作一件 0/1 物品。'); F.tree = T;
    const troot = T.add(-1, '载重 ' + W, { sub: items.length + ' 种宝物' }), KD = [];
    snap({ line: 0, note: '每种宝物有好几件。一件件拆成 0/1 背包太慢，所以按 1、2、4、8……件打成“捆”，每捆当作一件 0/1 物品。' });
    items.forEach(([v, w, m0], i) => {
      let m = m0; const sizes = [];
      KD[i] = T.add(troot, '第 ' + (i + 1) + ' 种 ×' + m0, { sub: '价值 ' + v + ' 重 ' + w });
      snap({ i, line: 1, tn: KD[i], tr: [KD[i]], note: '第 ' + (i + 1) + ' 种：每件价值 ' + v + '、重量 ' + w + '，共 ' + m0 + ' 件。' });
      for (let k = 1; m > 0; k *= 2) {
        const cc = Math.min(k, m); m -= cc; sizes.push(cc);
        packs.push({ i, c: cc, cw: cc * w, cv: cc * v });
        const pk = packs.length - 1, tb = T.add(KD[i], cc + ' 件', { sub: '重 ' + cc * w + ' 值 ' + cc * v, kind: 'leaf' });
        snap({ i, pk, line: 3, tn: tb, tr: [tb], guess: { q: '还剩 ' + (m + cc) + ' 件，这次按规则该打 ' + k + ' 件一捆。实际这一捆有几件？', opts: [[String(k) + ' 件', String(k)], [String(m + cc) + ' 件（全部）', String(m + cc)]].filter((o, x, a) => a.findIndex(y => y[1] === o[1]) === x), ans: String(cc) },
          note: '打一捆：' + cc + ' 件' + (cc < k ? '（剩下不够 ' + k + ' 件，就把剩下的全打进来）' : '') + '，还剩 ' + m + ' 件。已打的捆：' + sizes.join('、') + '。' });
        snap({ i, pk, line: 4, tn: tb, note: '这一捆重 ' + cc + ' × ' + w + ' = ' + cc * w + '，价值 ' + cc + ' × ' + v + ' = ' + cc * v + '。接下来把它当作一件 0/1 物品，倒着枚举载重。' });
        for (let j = W; j >= cc * w; j--) {
          const keep = dp[j], take = dp[j - cc * w] + cc * v, better = take > keep;
          if (better) dp[j] = take;
          snap({ i, pk, j, from: j - cc * w, line: 6, upd: better, tn: tb, tf: j === cc * w ? tb : undefined, guess: { q: 'dp[' + j + ']：不拿这一捆 = ' + keep + '，拿 = dp[' + (j - cc * w) + '] + ' + cc * v + ' = ' + take + '。取哪个？', opts: [['不拿', 'k'], ['拿', 't']], ans: better ? 't' : 'k' }, note: 'dp[' + j + '] = max(' + keep + ', dp[' + (j - cc * w) + '] + ' + cc * v + ' = ' + take + ') = ' + dp[j] + '。' });
        }
      }
      snap({ i, line: 7, tn: KD[i], tf: KD[i], note: '第 ' + (i + 1) + ' 种拆成了 ' + sizes.join(' + ') + ' = ' + m0 + ' 件。用这几捆能凑出 0～' + m0 + ' 之间任意件数，而且不会超过 ' + m0 + ' 件。' });
    });
    let best = Array(W + 1).fill(0);
    items.forEach(([v, w, m]) => { const nb = best.slice(); for (let j = 0; j <= W; j++) for (let t = 1; t <= m && t * w <= j; t++) nb[j] = Math.max(nb[j], best[j - t * w] + t * v); best = nb; });
    snap({ line: 8, done: true, tn: troot, tf: troot, stuck: dp[W] !== best[W], note: '答案 dp[' + W + '] = ' + dp[W] + '。逐件枚举每种拿几件来验证，最大价值也是 ' + best[W] + '。一共只处理了 ' + packs.length + ' 捆，而不是 ' + items.reduce((a, x) => a + x[2], 0) + ' 件。' });
    return F;
  },
  draw(f, c) {
    return row('捆', f.packs.length ? f.packs.map((p, k) => ({ v: p.c + '件', i: '#' + (p.i + 1) + ' ' + p.cw + ':' + p.cv, c: k === f.pk ? 'mid' : 'out' })) : [{ v: '—', i: '还没打捆' }], ' wide') +
      row('dp', f.dp.map((v, j) => ({ v, i: j, c: (j === f.j ? (f.upd ? 'hit' : 'mid') : j === f.from ? 'hl' : ''), p: j === f.j ? 'j' : j === f.from ? 'j−cw' : '' }))) + legend([['mid', '当前这一捆 / dp[j]'], ['hl', 'dp[j − cw]'], ['hit', '变大了']]);
  },
  vars: (f, c) => [['第几种', f.i >= 0 ? f.i + 1 : '—'], ['j', f.j >= 0 ? f.j : '—'], ['dp[W]', f.dp[c.W]]], count: f => '已打 ' + f.packs.length + ' 捆'
});

/* ================= 第 11 步 · 最短路 ================= */
const GN = [[60, 120], [170, 200], [190, 110], [330, 180], [350, 45], [170, 30]].map(([x, y]) => [x * 1.15 + 20, y + 14]);
const GE = [[1, 2, 7], [1, 3, 9], [1, 6, 14], [2, 3, 10], [2, 4, 15], [3, 4, 11], [3, 6, 2], [4, 5, 6], [5, 6, 9]];
D.push({
  id: 'dij', stage: 10, tab: 'Dijkstra · 最短路', cfg: { s: 1 },
  title: () => 'Dijkstra · 堆优化 P4779',
  code: () => ['d[s] = 0; pq.push({0, s});', 'while (!pq.empty()) {', '    auto [du, u] = pq.top(); pq.pop();  // 最近的点', '    if (vis[u]) continue; vis[u] = true;', '    for (auto [v, w] : g[u])', '        if (d[u] + w < d[v]) {            // 松弛', '            d[v] = d[u] + w; pq.push({d[v], v});', '        }', '}'],
  config: c => small('cfg-s', '起点 s', c.s, 1, 6) + note('无向图：每条边在代码里存两次（u→v 和 v→u）。'),
  input(id, v, c) { if (id === 'cfg-s') { c.s = clamp(v, 1, 6, 1); return true; } },
  build(c) {
    const n = 6, INF = Infinity, d = Array(n + 1).fill(INF), vis = Array(n + 1).fill(false), g = Array.from({ length: n + 1 }, () => []), pq = [], F = [];
    GE.forEach(([u, v, w]) => { g[u].push([v, w]); g[v].push([u, w]); });
    const snap = o => F.push(Object.assign({ d: d.slice(), vis: vis.slice(), pq: pq.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), u: 0, e: null }, o));
    const T = new Tree('最短路树：每确定一个点，就把它挂在“让它变近”的那个点下面', false, '一个点被确定（弹出堆、标记 vis）时才出现在树上，它的父亲是最后一次成功松弛它的点。从根沿着树往下走，就是到每个点的最短路线；方块左上角的数字是确定的顺序。'); F.tree = T;
    const pred = Array(n + 1).fill(0), PW = Array(n + 1).fill(0), TID = {};
    d[c.s] = 0; pq.push([0, c.s]);
    snap({ line: 0, note: '起点 ' + c.s + ' 的距离是 0，其余都是 ∞。堆里放 (距离, 点)，每次弹出距离最小的。' });
    while (pq.length) {
      pq.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const cand = [...new Set(pq.map(p => p[1]))].sort((p, q) => p - q), top = pq[0];
      const [du, u] = pq.shift();
      snap({ u, line: 2, guess: cand.length > 1 ? { q: '堆里有 ' + pq.concat([top]).sort((p, q) => p[0] - q[0]).map(p => '(' + p[0] + ', ' + p[1] + ')').join(' ') + '。下一个弹出的是哪个点？', opts: cand.map(k => ['点 ' + k, String(k)]), ans: String(u) } : null, note: '弹出堆顶 (' + du + ', ' + u + ')：点 ' + u + ' 是堆里最近的。' });
      if (vis[u]) { snap({ u, line: 3, tn: TID[u], note: '点 ' + u + ' 已经确定过了，这是一个过期的旧记录（后来找到过更短的路），跳过。' }); continue; }
      vis[u] = true;
      TID[u] = T.add(pred[u] ? TID[pred[u]] : -1, '点 ' + u, { sub: 'd = ' + d[u], el: pred[u] ? '边权 ' + PW[u] : '' });
      snap({ u, line: 3, tn: TID[u], tr: [TID[u]], note: '标记点 ' + u + ' 已确定：d[' + u + '] = ' + d[u] + '。所有边权非负，以后不可能再找到更短的路。' });
      for (const [v, w] of g[u]) {
        if (vis[v]) continue;
        const nd = d[u] + w, better = nd < d[v], old = d[v];
        if (better) { d[v] = nd; pq.push([nd, v]); pred[v] = u; PW[v] = w; }
        snap({ u, tn: TID[u], e: [u, v], upd: better, line: better ? 6 : 5, note: '看边 ' + u + '–' + v + '（权 ' + w + '）：d[' + u + '] + ' + w + ' = ' + nd + (better ? ' < ' + (old === INF ? '∞' : old) + '，更新 d[' + v + '] = ' + nd + ' 并入堆。' : ' ≥ ' + old + '，不更新。') });
      }
    }
    snap({ line: 8, done: true, tn: null, note: '堆空了。从 ' + c.s + ' 出发的最短距离：' + d.slice(1).map((x, k) => (k + 1) + '→' + x).join('，') + '。复杂度 O((n + m) log m)。' });
    return F;
  },
  draw(f) {
    const P = k => GN[k - 1], on = e => f.e && ((f.e[0] === e[0] && f.e[1] === e[1]) || (f.e[0] === e[1] && f.e[1] === e[0]));
    let s = '<svg class="graph" viewBox="0 0 460 260" role="img" aria-label="带权无向图">';
    GE.forEach(e => { const [a, b] = [P(e[0]), P(e[1])], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; s += '<line class="ge' + (on(e) ? (f.upd ? ' upd' : ' look') : '') + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/><text class="gw" x="' + mx + '" y="' + (my - 5) + '">' + e[2] + '</text>'; });
    GN.forEach(([x, y], k) => { const id = k + 1, d = f.d[id]; s += '<g class="gn' + (f.vis[id] ? ' vis' : '') + (id === f.u ? ' cur' : '') + '"><circle cx="' + x + '" cy="' + y + '" r="17"/><text x="' + x + '" y="' + (y + 5) + '">' + id + '</text><text class="gd" x="' + x + '" y="' + (y + 36) + '">' + (d === Infinity ? '∞' : d) + '</text></g>'; });
    return s + '</svg><div class="queue"><span class="vlab">堆</span>' + (f.pq.length ? f.pq.map(p => '<code>(' + p[0] + ', ' + p[1] + ')</code>').join('') : '<code>空</code>') + '</div>' + legend([['mid', '正在处理'], ['hit', '已确定'], ['hl', '正在松弛的边']]);
  },
  vars: f => [['u', f.u || '—'], ['d[u]', f.u ? f.d[f.u] : '—'], ['堆大小', f.pq.length]], count: f => '已确定 <b>' + f.vis.filter(Boolean).length + '</b> / 6 个点'
});

/* ================= 第 12 步 · 数论 ================= */
D.push({
  id: 'sieve', stage: 11, tab: '筛质数', cfg: { N: 60, lin: false },
  title: c => c.lin ? '线性筛（欧拉筛）· O(n)' : '埃氏筛 · O(n log log n)',
  code: c => c.lin ? ['for (int i = 2; i <= n; i++) {', '    if (!comp[i]) primes.push_back(i);', '    for (int p : primes) {', '        if (1LL * i * p > n) break;', '        comp[i * p] = true;     // 用最小质因子 p 划掉', '        if (i % p == 0) break;  // 再往后 p 就不是最小的了', '    }', '}'] : ['for (int i = 2; i <= n; i++)', '    if (!comp[i]) {                      // 没被划掉：质数', '        primes.push_back(i);', '        for (long long j = 1LL * i * i; j <= n; j += i)', '            comp[j] = true;              // 划掉 i 的倍数', '    }'],
  config: c => small('cfg-N', 'n（10～100）', c.N, 10, 100) + btn('cfg-lin', c.lin ? '换成埃氏筛' : '换成线性筛', false) + note('格子右下角的小数字：被划掉了几次。'),
  input(id, v, c) { if (id === 'cfg-N') { c.N = clamp(v, 10, 100, 60); return true; } },
  act(id, c) { if (id === 'cfg-lin') { c.lin = !c.lin; return true; } },
  build(c) {
    const n = c.N, comp = Array(n + 1).fill(false), hits = Array(n + 1).fill(0), pr = [], F = []; let marks = 0;
    const snap = o => F.push(Object.assign({ comp: comp.slice(), hits: hits.slice(), pr: pr.slice(), marks, i: -1, now: [] }, o));
    snap({ line: 0, note: c.lin ? '线性筛：每个合数只被它的最小质因子划掉一次，所以总共只划 “合数个数” 次。' : '埃氏筛：找到一个质数，就把它的倍数全部划掉。一个合数可能被它的多个质因子重复划。' });
    for (let i = 2; i <= n; i++) {
      if (!c.lin) {
        if (comp[i]) continue; pr.push(i);
        if (i * i > n) { continue; }
        const now = []; for (let j = i * i; j <= n; j += i) { if (comp[j]) hits[j]++; else { comp[j] = true; hits[j] = 1; } now.push(j); marks++; }
        snap({ i, now, line: 4, note: i + ' 没被划掉，是质数。从 ' + i + '² = ' + i * i + ' 开始划掉它的倍数：' + now.join(' ') + '。（更小的倍数已经被更小的质数划过了。）' });
      } else {
        const isP = !comp[i]; if (isP) pr.push(i);
        const now = []; let why = '';
        for (const p of pr) { if (i * p > n) { why = i + ' × ' + p + ' > n，停。'; break; } comp[i * p] = true; hits[i * p]++; marks++; now.push(i * p); if (i % p === 0) { why = i + ' 能被 ' + p + ' 整除，停：再往后 ' + i + ' × 下一个质数 的最小质因子是 ' + p + '，轮不到这里划。'; break; } }
        if (now.length || isP) snap({ i, now, line: now.length ? 4 : 1, note: (isP ? i + ' 是质数，加入表。' : i + ' 是合数。') + (now.length ? '划掉 ' + now.join(' ') + '。' : '') + why });
      }
    }
    const cps = comp.filter(Boolean).length;
    snap({ line: 0, done: true, note: '共 ' + pr.length + ' 个质数，' + cps + ' 个合数。一共划了 ' + marks + ' 次' + (marks > cps ? '，有 ' + (marks - cps) + ' 次是重复划。' : '，每个合数正好一次。') + 'P3383 的 n 达到 10⁸，用线性筛。' });
    return F;
  },
  draw(f, c) {
    let h = '<div class="sieve">';
    for (let k = 2; k <= c.N; k++) h += '<div class="sv ' + (k === f.i ? 'mid' : f.now.includes(k) ? 'hl' : f.comp[k] ? 'out' : f.pr.includes(k) ? 'hit' : '') + '">' + k + (f.hits[k] ? '<sub>' + f.hits[k] + '</sub>' : '') + '</div>';
    return h + '</div>' + legend([['hit', '已确认的质数'], ['mid', '当前 i'], ['hl', '这一步划掉的'], ['out', '合数']]);
  },
  vars: f => [['i', f.i >= 0 ? f.i : '—'], ['质数', f.pr.length], ['划掉次数', f.marks]], count: () => ''
});
D.push({
  id: 'qpow', stage: 11, tab: '快速幂', cfg: { a: 3, b: 13, p: 1000 },
  title: () => '快速幂 · O(log b)',
  code: () => ['long long r = 1;', 'while (b) {', '    if (b & 1) r = r * a % p;  // 这一位是 1：乘上当前的 a', '    a = a * a % p;             // a → a², a⁴, a⁸ …', '    b >>= 1;                   // 看下一位', '}', 'cout << r;'],
  config: c => small('cfg-a', '底数 a', c.a, 0, 1e4) + small('cfg-b', '指数 b', c.b, 0, 1e5) + small('cfg-p', '模数 p', c.p, 2, 1e5),
  input(id, v, c) { const k = id.slice(4); c[k] = clamp(v, k === 'p' ? 2 : 0, k === 'b' ? 1e5 : k === 'p' ? 1e5 : 1e4, c[k]); return true; },
  build(c) {
    const { p } = c, bits = c.b.toString(2), F = []; let a = c.a % p, b = c.b, r = 1 % p, k = 0, used = [];
    const T = new Tree('拆分树：' + c.a + '^' + c.b + ' 拆成二进制每一位对应的乘方', true, '根是要算的 ' + c.a + '^' + c.b + '。下面每个方块对应 b 的一个二进制位（从最低位开始）：这一位是 1，就把它乘进答案（变绿）；是 0 就跳过（变灰）。'); F.tree = T;
    const root = T.add(-1, c.a + '^' + c.b, { sub: 'b = ' + bits + '₂' }), BK = [];
    bits.split('').reverse().forEach((bit, q) => { BK.push(T.add(root, c.a + '^' + (2 ** q), { sub: '第 ' + q + ' 位 = ' + bit, kind: bit === '1' ? 'ok' : 'cut', after: bit === '1' ? '乘进 r' : '跳过', el: bit === '1' ? '×' : '' })); });
    F.push({ r, a, b, k: -1, used: [], line: 0, tn: root, note: c.a + '^' + c.b + '：把 ' + c.b + ' 写成二进制 ' + bits + '。' + c.a + '^' + c.b + ' = 每个为 1 的位对应的 ' + c.a + '^(2^k) 相乘。只需约 ' + bits.length + ' 轮，而不是乘 ' + c.b + ' 次。' });
    while (b) {
      const one = b & 1;
      if (one) { r = r * a % p; used.push(k); }
      F.push({ r, a, b, k, used: used.slice(), line: 2, tn: BK[k], tf: BK[k], guess: { q: '现在看第 ' + k + ' 位（b = ' + b + '，二进制末位是？）。r 要乘上 a 吗？', opts: [['要，这一位是 1', 'y'], ['不要，这一位是 0', 'n']], ans: one ? 'y' : 'n' }, note: '第 ' + k + ' 位是 ' + one + '。' + (one ? 'r = r × ' + c.a + '^' + (2 ** k) + ' mod ' + p + ' = ' + r + '。' : 'r 不变。') });
      a = a * a % p; b >>= 1; k++;
      F.push({ r, a, b, k, used: used.slice(), line: 4, tn: BK[k - 1], note: 'a 自己平方，变成 ' + c.a + '^' + (2 ** k) + ' mod ' + p + ' = ' + a + '；b 右移一位变成 ' + b + '。' });
    }
    let slow = 1 % p; for (let q = 0; q < c.b; q++) slow = slow * (c.a % p) % p;
    T.nodes[root].after = '= ' + r; F.push({ r, a, b, k, used: used.slice(), line: 6, done: true, tn: root, tf: root, note: c.a + '^' + c.b + ' mod ' + p + ' = ' + r + '（逐次相乘验证也是 ' + slow + '）。P1226 的输出格式是 a^b mod p=s，注意中间结果要用 long long。' });
    return F;
  },
  draw(f, c) {
    const bits = c.b.toString(2).split('').reverse();
    return row('b 的二进制', bits.map((v, k) => ({ v, i: '2^' + k, c: (k === f.k && f.line === 2 ? 'mid' : '') + (f.used.includes(k) ? ' hit' : k < f.k || (k === f.k && f.line !== 2) ? ' out' : '') })).reverse(), ' wide') + legend([['hit', '这一位乘进了 r'], ['mid', '正在看的位']]);
  },
  vars: f => [['r', f.r], ['a', f.a], ['b', f.b]], count: f => '已处理 <b>' + Math.max(0, f.k) + '</b> 位'
});
D.push({
  id: 'gcd', stage: 11, tab: '最大公约数', cfg: { a: 48, b: 18 },
  title: () => '欧几里得算法 · O(log)',
  code: () => ['int gcd(int a, int b) {', '    if (b == 0) return a;', '    return gcd(b, a % b);   // gcd(a, b) = gcd(b, a mod b)', '}'],
  config: c => small('cfg-a', 'a', c.a, 0, 1e9) + small('cfg-b', 'b', c.b, 0, 1e9),
  input(id, v, c) { const k = id.slice(4); c[k] = clamp(v, 0, 1e9, c[k]); if (!c.a && !c.b) c.a = 1; return true; },
  build(c) {
    let a = c.a, b = c.b; const F = [], hist = [];
    const T = new Tree('递归调用链：gcd 一层层调用自己，直到 b = 0', true, '每个方块是一次 gcd(a, b) 调用，它会调用下一层 gcd(b, a mod b)。最底层 b = 0 时返回 a，这个值再一层层原样传回最上面（全部变绿）。'); F.tree = T;
    const CH = []; { let x = a, y = b, pr = -1; while (true) { pr = T.add(pr, 'gcd(' + x + ', ' + y + ')', { sub: y ? x + ' mod ' + y + ' = ' + (x % y) : 'b = 0，返回 ' + x, el: CH.length ? '调用' : '' }); CH.push(pr); if (!y) break; const z = x % y; x = y; y = z; } }
    CH.forEach(id => { T.nodes[id].after = '= ' + T.nodes[CH[CH.length - 1]].label.match(/\((\d+)/)[1]; });
    F.push({ hist: [], line: 0, tn: CH[0], note: '“a 和 b 的公约数”和“b 和 a mod b 的公约数”完全相同，所以可以不断把大数换成余数，数越变越小。' });
    while (b) { const r = a % b; hist.push([a, b, r]); F.push({ hist: hist.slice(), line: 2, tn: CH[hist.length - 1], guess: { q: 'gcd(' + a + ', ' + b + ') 下一步变成？', opts: [['gcd(' + b + ', ' + r + ')', 'y'], ['gcd(' + b + ', ' + (a - b) + ')', 'n']], ans: 'y' }, note: a + ' = ' + Math.floor(a / b) + ' × ' + b + ' + ' + r + '，所以 gcd(' + a + ', ' + b + ') = gcd(' + b + ', ' + r + ')。' }); a = b; b = r; }
    F.push({ hist: hist.slice(), line: 1, done: true, g: a, tn: CH[CH.length - 1], tf: CH.slice(), note: 'b = 0，返回 ' + a + '。gcd(' + c.a + ', ' + c.b + ') = ' + a + '，只用了 ' + hist.length + ' 步。' + (a ? '最小公倍数 = a / gcd × b = ' + (c.a / a * c.b) + '（先除后乘防溢出）。' : '') });
    return F;
  },
  draw: f => '<table class="gcd-t"><tr><th>a</th><th>b</th><th>a mod b</th></tr>' + f.hist.map((h, k) => '<tr' + (k === f.hist.length - 1 && !f.done ? ' class="cur"' : '') + '><td>' + h[0] + '</td><td>' + h[1] + '</td><td>' + h[2] + '</td></tr>').join('') + (f.done ? '<tr class="fin"><td colspan="3">gcd = ' + f.g + '</td></tr>' : '') + '</table>',
  vars: f => [['步数', f.hist.length]], count: () => ''
});

/* ================= 语法 1 · 输入输出：读到哪里了 ================= */
const IO_MODES = {
  eof: { name: '读到文件末尾', input: '1 5\n10 20', code: ['int a, b;', 'while (cin >> a >> b) {      // 读到两个数才进循环', '    cout << a + b << endl;', '}', 'return 0;'] },
  count: { name: '先给组数 n', input: '2\n1 5\n10 20', code: ['int n, a, b;', 'cin >> n;                     // 先读组数', 'while (n--) {                 // 做 n 次', '    cin >> a >> b;', '    cout << a + b << endl;', '}'] },
  zero: { name: '读到 0 0 结束', input: '1 5\n10 20\n0 0', code: ['int a, b;', 'while (cin >> a >> b) {', '    if (a == 0 && b == 0) break;   // 结束标志', '    cout << a + b << endl;', '}'] }
};
D.push({
  id: 'io', stage: 12, tab: '输入输出 · 多组数据', cfg: { mode: 'eof', input: IO_MODES.eof.input },
  title: c => 'cin 读数据 · ' + IO_MODES[c.mode].name,
  code: c => IO_MODES[c.mode].code,
  config: c => '<label>输入数据（模拟评测机给的输入）<textarea id="cfg-input" rows="3">' + esc(c.input) + '</textarea></label>' + Object.keys(IO_MODES).map(k => btn('cfg-m-' + k, IO_MODES[k].name, c.mode === k)).join(''),
  input(id, v, c) { if (id === 'cfg-input') { c.input = String(v).slice(0, 120); return true; } },
  act(id, c) { if (id.indexOf('cfg-m-') === 0) { c.mode = id.slice(6); c.input = IO_MODES[c.mode].input; return true; } },
  build(c) {
    const tok = c.input.split(/\s+/).filter(Boolean).slice(0, 24), F = [], out = []; let p = 0;
    const v = { a: '?', b: '?', n: '?' };
    const snap = o => F.push(Object.assign({ p, out: out.slice(), v: Object.assign({}, v), tok }, o));
    const read = name => { if (p >= tok.length || !/^-?\d+$/.test(tok[p])) return false; v[name] = +tok[p++]; return true; };
    snap({ line: 0, note: '评测机把输入数据交给程序，像一条传送带。cin 每次从当前位置取走一个数，指针往后移。' });
    if (c.mode === 'count') {
      read('n'); snap({ line: 1, note: '读走第一个数：n = ' + v.n + '，表示后面有 ' + v.n + ' 组。' });
      let n = v.n;
      for (let g = 0; g < 50; g++) {
        const go = n > 0; snap({ line: 2, guess: { q: '现在 n = ' + n + '，while (n--) 还会进入循环吗？', opts: [['会', 'y'], ['不会，结束', 'n']], ans: go ? 'y' : 'n' }, note: go ? 'n = ' + n + ' 不是 0，进入循环；判断完 n 再减 1，变成 ' + (n - 1) + '。' : 'n = 0，条件为假，循环结束。（n 再减成 −1，但已经不重要了。）' });
        if (!go) break; n--; v.n = n;
        const ok = read('a') && read('b');
        snap({ line: 3, note: ok ? '读走两个数：a = ' + v.a + '，b = ' + v.b + '。' : '数据不够了！组数和实际数据对不上时，程序会读到错误的值。' });
        if (!ok) break;
        out.push(String(v.a + v.b)); snap({ line: 4, note: '输出 ' + v.a + ' + ' + v.b + ' = ' + (v.a + v.b) + '，换行。' });
      }
    } else {
      for (let g = 0; g < 50; g++) {
        const left = tok.length - p, ok = left >= 2;
        snap({ line: 1, guess: { q: '指针后面还剩 ' + left + ' 个数。这次 cin >> a >> b 能读成功吗？', opts: [['能，进入循环', 'y'], ['不能，循环结束', 'n']], ans: ok ? 'y' : 'n' }, note: ok ? '还有数据，尝试读两个数……' : '已经没有足够的数据了：cin 读失败，变成“假”，while 循环结束。这就是“读到文件末尾（EOF）”。' });
        if (!ok) break;
        read('a'); read('b');
        snap({ line: 1, note: '读成功：a = ' + v.a + '，b = ' + v.b + '。cin >> a >> b 整体为“真”，进入循环。' });
        if (c.mode === 'zero') {
          const end = v.a === 0 && v.b === 0;
          snap({ line: 2, guess: { q: 'a = ' + v.a + '，b = ' + v.b + '。会 break 吗？', opts: [['会，结束', 'y'], ['不会，继续', 'n']], ans: end ? 'y' : 'n' }, note: end ? '读到了结束标志 0 0：break 跳出循环，这一组不输出。' : '不是 0 0，继续往下。' });
          if (end) break;
        }
        out.push(String(v.a + v.b)); snap({ line: c.mode === 'zero' ? 3 : 2, note: '输出 ' + (v.a + v.b) + '。' });
      }
    }
    snap({ line: IO_MODES[c.mode].code.length - 1, done: true, note: '程序结束，共输出 ' + out.length + ' 行。三种多组输入写法：读到 EOF、先给组数、读到结束标志——读题时先看清是哪一种。' });
    return F;
  },
  draw: f => row('输入', f.tok.map((t, k) => ({ v: t, i: k + 1, c: k < f.p ? 'out' : k === f.p ? 'mid' : '', p: k === f.p ? '▼' : '' }))) +
    '<div class="io-out"><span class="vlab">输出</span><pre>' + (f.out.length ? esc(f.out.join('\n')) : '（还没有输出）') + '</pre></div>' + legend([['out', '已读走'], ['mid', '下一个要读的']]),
  vars: (f, c) => (c.mode === 'count' ? [['n', f.v.n]] : []).concat([['a', f.v.a], ['b', f.v.b]]), count: f => '已输出 <b>' + f.out.length + '</b> 行'
});

/* ================= 语法 2 · 表达式与类型 ================= */
const EXPR = [
  ['7 / 2', '3', 'int / int 是整除：小数部分直接扔掉，不是四舍五入。', ['3', '3.5', '4']],
  ['7 % 2', '1', '% 是取余：7 除以 2 余 1。常用来判断奇偶：x % 2 == 1。', ['1', '3', '3.5']],
  ['-7 / 2', '-3', '整除向 0 取整：−3.5 变成 −3，不是 −4。', ['-3', '-4', '-3.5']],
  ['7.0 / 2', '3.5', '只要有一边是小数（double），就做小数除法。', ['3.5', '3', '4']],
  ['4 / 3 * 3.1415927', '3.14159', '先算 4 / 3 = 1（整除！），再乘 π。HDU 2002 求球体积的经典错误。', ['3.14159', '4.18879', '1']],
  ['4.0 / 3 * 3.1415927', '4.18879', '写成 4.0 就对了。', ['4.18879', '3.14159', '1.33333']],
  ['(double)7 / 2', '3.5', '(double) 把 7 先转成 7.0，叫“强制类型转换”。', ['3.5', '3', '7']],
  ['2147483647 + 1', '-2147483648', 'int 最大约 2.1×10⁹，再加 1 就“溢出”成负数（严格说是未定义行为）。', ['-2147483648', '2147483648', '0']],
  ['2147483647LL + 1', '2147483648', 'long long 能存到约 9.2×10¹⁸。数字后面加 LL 表示它是 long long。', ['2147483648', '-2147483648', '0']],
  ["'A' + 1", '66', "char 本质上是一个整数：'A' 的 ASCII 码是 65。", ['66', 'B', 'A1']],
  ["(char)('A' + 1)", 'B', '把 66 转回 char，就是字母 B。', ['B', '66', 'A']]
];
D.push({
  id: 'expr', stage: 13, tab: '表达式 · 整除与溢出', cfg: {},
  title: () => '这些表达式的结果是多少？',
  code: () => EXPR.map(e => 'cout << ' + e[0] + ';').concat(['// 打开“先猜再看”，先自己算']),
  config: () => note('每一步计算一个表达式。整数除法、取余、类型转换和溢出，是新手最常踩的坑。'),
  build() {
    const F = [{ line: EXPR.length, k: -1, note: '左边每一行都是一个表达式。单步执行，看电脑算出来的结果。' }];
    EXPR.forEach((e, k) => {
      const o3 = e[3].map(o => [o, o]), opts = o3.slice(k % 3).concat(o3.slice(0, k % 3));   // 轮换顺序，正确答案不总在第一个
      F.push({ line: k, k, guess: { q: 'cout << ' + e[0] + ' 输出什么？', opts, ans: e[1] }, stuck: k === 4 || k === 7, note: '结果：' + e[1] + '。' + e[2] });
    });
    F[F.length - 1].done = true;
    return F;
  },
  draw(f) {
    const done = EXPR.slice(0, f.k + 1);
    return '<table class="gcd-t expr-t"><tr><th>表达式</th><th>结果</th><th>类型</th></tr>' + EXPR.map((e, k) => {
      const ty = /\.|double/.test(e[0]) ? 'double' : /LL/.test(e[0]) ? 'long long' : /\(char\)/.test(e[0]) ? 'char' : 'int';
      return '<tr' + (k === f.k ? ' class="cur"' : '') + '><td><code>' + esc(e[0]) + '</code></td><td>' + (k <= f.k ? '<b>' + esc(e[1]) + '</b>' : '?') + '</td><td>' + (k <= f.k ? ty : '') + '</td></tr>';
    }).join('') + '</table>' + (done.length ? '' : '');
  },
  vars: f => [['第几个', f.k >= 0 ? f.k + 1 : '—']], count: () => ''
});

/* ================= 语法 3 · 条件判断 ================= */
const GRADES = [['t < 0 || t > 100', 'Score is error!'], ['t >= 90', 'A'], ['t >= 80', 'B'], ['t >= 70', 'C'], ['t >= 60', 'D'], ['（其余）', 'E']];
D.push({
  id: 'cond', stage: 14, tab: 'if-else · 成绩转换', cfg: { ts: [56, 67, 100, 123, 90, 89] },
  title: () => 'if / else if 级联 · HDU 2004',
  code: () => ['cin >> t;', 'if (t < 0 || t > 100) cout << "Score is error!";', 'else if (t >= 90) cout << "A";', 'else if (t >= 80) cout << "B";', 'else if (t >= 70) cout << "C";', 'else if (t >= 60) cout << "D";', 'else cout << "E";'],
  config: c => field('cfg-ts', '要转换的成绩（逗号分隔）', c.ts),
  input(id, v, c) { if (id === 'cfg-ts') { const a = nums(v, 10); if (a.length) c.ts = a; return true; } },
  build(c) {
    const F = [], out = [];
    F.push({ line: 0, t: null, k: -1, out: [], note: '级联 if：从上往下逐个判断，第一个成立的分支执行后，后面的都跳过。' });
    c.ts.forEach(t => {
      F.push({ line: 0, t, k: -1, out: out.slice(), note: '读入 t = ' + t + '。' });
      const test = [t < 0 || t > 100, t >= 90, t >= 80, t >= 70, t >= 60, true];
      let hit = test.indexOf(true);
      for (let k = 0; k <= hit; k++) {
        const opts = GRADES.map(g => [g[1], g[1]]);
        F.push({ line: k + 1, t, k, hit: k === hit ? hit : -1, out: out.slice(), guess: k === 0 ? { q: 't = ' + t + '，会输出什么？', opts, ans: GRADES[hit][1] } : null,
          note: k < hit ? '条件 ' + GRADES[k][0] + ' 不成立（' + t + '），继续看下一个 else if。' : (k === 5 ? '前面都不成立，执行最后的 else：' : '条件 ' + GRADES[k][0] + ' 成立！') + '输出 ' + GRADES[k][1] + '，后面的分支全部跳过。' + (k >= 2 && k <= 4 ? '这里不用写 t < ' + (100 - (k - 1) * 10) + '——能走到这一行，说明上面的条件都不成立。' : '') });
      }
      out.push(GRADES[hit][1]); F[F.length - 1].out = out.slice();
    });
    F.push({ line: 6, t: null, k: -1, out: out.slice(), done: true, note: '全部转换完毕。注意判断顺序：先排除非法输入，再从高分往低分判断。' });
    return F;
  },
  draw(f) {
    const band = [[0, 60, 'E'], [60, 70, 'D'], [70, 80, 'C'], [80, 90, 'B'], [90, 101, 'A']];
    const pos = f.t === null ? null : Math.max(-6, Math.min(106, f.t));
    return '<div class="gbar">' + band.map(([a, b, g]) => '<span style="left:' + a + '%;width:' + (b - a) + '%">' + g + '</span>').join('') + (pos !== null ? '<i class="gpin' + (f.t < 0 || f.t > 100 ? ' bad' : '') + '" style="left:' + (pos < 0 ? -2 : pos > 100 ? 100 : pos) + '%"><b>' + f.t + '</b></i>' : '') + '</div><div class="gtick">' + [0, 60, 70, 80, 90, 100].map(v => '<span style="left:' + v + '%">' + v + '</span>').join('') + '</div>' +
      '<ul class="conds">' + GRADES.map((g, k) => '<li class="' + (k < f.k || (k === f.k && f.hit !== k) ? 'no' : k === f.hit ? 'yes' : '') + '"><code>' + (k === 5 ? 'else' : g[0]) + '</code><span>→ ' + g[1] + '</span></li>').join('') + '</ul>' +
      '<div class="io-out"><span class="vlab">输出</span><pre>' + (f.out.length ? esc(f.out.join('\n')) : '（还没有输出）') + '</pre></div>';
  },
  vars: f => [['t', f.t === null ? '—' : f.t]], count: () => ''
});

/* ================= 语法 4 · for 循环 ================= */
D.push({
  id: 'loop', stage: 15, tab: 'for 循环 · 累加', cfg: { n: 5, bug: false },
  title: c => c.bug ? '错误写法 · i < n' : 'for 循环四个部分',
  code: c => ['int sum = 0;', 'for (int i = 1;  ' + (c.bug ? 'i < n; ' : 'i <= n;') + '  i++)   // 初始化; 条件; 更新', '    sum += i;                    // 循环体', 'cout << sum;'],
  config: c => small('cfg-n', 'n', c.n, 0, 12) + btn('cfg-bug', c.bug ? '改回 i <= n' : '试试写成 i < n', !c.bug),
  input(id, v, c) { if (id === 'cfg-n') { c.n = clamp(v, 0, 12, 5); return true; } },
  act(id, c) { if (id === 'cfg-bug') { c.bug = !c.bug; return true; } },
  build(c) {
    const n = c.n, F = [], hist = []; let sum = 0, i = null;
    F.push({ line: 0, i, sum, hist: [], note: 'sum 是“累加器”，先清零。不清零的话，它的初值是随机的垃圾值。' });
    i = 1; F.push({ line: 1, i, sum, hist: [], ph: 'init', note: '①初始化：int i = 1，只执行一次。' });
    for (let g = 0; g < 30; g++) {
      const ok = c.bug ? i < n : i <= n;
      F.push({ line: 1, i, sum, hist: hist.slice(), ph: 'cond', guess: { q: 'i = ' + i + '，n = ' + n + '。条件 ' + (c.bug ? 'i < n' : 'i <= n') + ' 成立吗？', opts: [['成立，执行循环体', 'y'], ['不成立，结束循环', 'n']], ans: ok ? 'y' : 'n' }, note: '②判断条件：' + i + (c.bug ? ' < ' : ' <= ') + n + ' ' + (ok ? '成立，进入循环体。' : '不成立，循环结束。') });
      if (!ok) break;
      sum += i; hist.push([i, sum]);
      F.push({ line: 2, i, sum, hist: hist.slice(), ph: 'body', note: '③循环体：sum += i，sum = ' + (sum - i) + ' + ' + i + ' = ' + sum + '。' });
      i++; F.push({ line: 1, i, sum, hist: hist.slice(), ph: 'step', note: '④更新：i++，i 变成 ' + i + '。然后回到②再判断。' });
    }
    const real = n * (n + 1) / 2;
    F.push({ line: 3, i, sum, hist: hist.slice(), done: true, stuck: sum !== real, note: '输出 ' + sum + '。' + (sum === real ? '1 + 2 + … + ' + n + ' = ' + real + '，循环体执行了 ' + n + ' 次。' : '少加了最后一个 ' + n + '！正确答案是 ' + real + '。边界写成 < 还是 <=，要对照“从几到几”仔细想。') });
    return F;
  },
  draw(f, c) {
    const ph = ['init', 'cond', 'body', 'step'], nm = ['① 初始化', '② 判断条件', '③ 循环体', '④ 更新'];
    return '<div class="phases">' + ph.map((p, k) => '<span class="' + (f.ph === p ? 'on' : '') + '">' + nm[k] + '</span>').join('<i>→</i>') + '</div>' +
      row('i', Array.from({ length: c.n + 1 }, (_, k) => ({ v: k + 1, c: f.hist.some(h => h[0] === k + 1) ? 'ok' : k + 1 === f.i ? 'mid' : '' })), ' wide') +
      '<table class="gcd-t"><tr><th>第几次</th><th>i</th><th>sum</th></tr>' + f.hist.map((h, k) => '<tr' + (k === f.hist.length - 1 && f.ph === 'body' ? ' class="cur"' : '') + '><td>' + (k + 1) + '</td><td>' + h[0] + '</td><td>' + h[1] + '</td></tr>').join('') + '</table>';
  },
  vars: f => [['i', f.i === null ? '—' : f.i], ['sum', f.sum]], count: f => '循环体执行了 <b>' + f.hist.length + '</b> 次'
});

/* ================= 语法 5 · 字符与字符串 ================= */
D.push({
  id: 'ascii', stage: 16, tab: '字符串 · 数数字', cfg: { s: 'a1B2 c3!' },
  title: () => '遍历字符串 · HDU 2017',
  code: () => ['string s = "…";                 // 要统计的字符串', 'int cnt = 0;', 'for (int i = 0; i < s.size(); i++)   // 下标从 0 到 size−1', "    if (s[i] >= '0' && s[i] <= '9')  // 按 ASCII 码比较", '        cnt++;', 'cout << cnt;'],
  config: c => field('cfg-s', '字符串（最多 16 个字符）', c.s),
  input(id, v, c) { if (id === 'cfg-s') { c.s = String(v).slice(0, 16) || 'a1'; return true; } },
  build(c) {
    const s = c.s, F = []; let cnt = 0;
    F.push({ line: 0, i: -1, cnt, note: '字符串就是一排字符，每个字符在电脑里存的是一个整数（ASCII 码）。s[i] 取第 i 个字符，下标从 0 开始。' });
    for (let i = 0; i < s.length; i++) {
      const ch = s[i], code = ch.charCodeAt(0), dig = ch >= '0' && ch <= '9';
      F.push({ line: 2, i, cnt, note: 'i = ' + i + '：s[' + i + "] = '" + ch + "'，ASCII 码 " + code + '。' });
      if (dig) cnt++;
      F.push({ line: dig ? 4 : 3, i, cnt, hit: dig, guess: { q: "s[" + i + "] = '" + ch + "'（ASCII " + code + '）是数字字符吗？', opts: [['是', 'y'], ['不是', 'n']], ans: dig ? 'y' : 'n' }, note: dig ? "'0' 的码是 48，'9' 是 57；" + code + ' 在中间，是数字，cnt = ' + cnt + '。' : code + ' 不在 48～57 之间，不是数字。' });
    }
    F.push({ line: 5, i: -1, cnt, done: true, note: '输出 ' + cnt + '。注意：s.size() 是 ' + s.length + '，最后一个下标是 ' + (s.length - 1) + '；写成 i <= s.size() 会越界。' });
    return F;
  },
  draw: (f, c) => row('s[i]', c.s.split('').map((ch, k) => ({ v: ch === ' ' ? '␣' : ch, i: k, c: (k < f.i ? (/[0-9]/.test(ch) ? 'ok' : 'out') : k === f.i ? (f.hit ? 'hit' : 'mid') : ''), p: k === f.i ? 'i' : '' }))) +
    row('ASCII', c.s.split('').map((ch, k) => ({ v: ch.charCodeAt(0), c: k === f.i ? 'mid' : '' }))) +
    '<p class="subtle">数字字符 \'0\'～\'9\' 的 ASCII 码是 48～57；大写字母 65～90；小写字母 97～122。所以 ch - \'0\' 能把字符 \'7\' 变成整数 7。</p>' + legend([['ok', '是数字'], ['out', '不是数字'], ['mid', '正在看']]),
  vars: f => [['i', f.i >= 0 ? f.i : '—'], ['cnt', f.cnt]], count: () => ''
});

/* ================= 语法 6 · 函数调用 ================= */
D.push({
  id: 'func', stage: 17, tab: '函数 · 调用与返回', cfg: { xs: [9, 7, 1, 25] },
  title: () => '函数：调用、参数、返回值',
  code: () => ['bool isPrime(int x) {             // 参数 x 是一份“复印件”', '    if (x < 2) return false;', '    for (int d = 2; d * d <= x; d++)', '        if (x % d == 0) return false;   // 找到因子，立刻返回', '    return true;', '}', 'int main() {', '    for (int n : {…})', '        cout << isPrime(n);           // 调用函数，拿到返回值', '}'],
  config: c => field('cfg-xs', '要判断的数（逗号分隔，最多 6 个，≤ 200）', c.xs),
  input(id, v, c) { if (id === 'cfg-xs') { const a = nums(v, 6, x => Number.isFinite(x) && x >= 0 && x <= 200); if (a.length) c.xs = a; return true; } },
  build(c) {
    const F = [], out = [];
    const snap = o => F.push(Object.assign({ out: out.slice() }, o));
    const T = new Tree('调用树：main 依次调用 isPrime', true, '根是 main，下面每个方块是一次 isPrime(n) 调用。进入函数时走到它的方块，return 之后带着返回值（显示在方块里）回到 main。'); F.tree = T;
    const root = T.add(-1, 'main()', { sub: '程序入口' }), CALL = c.xs.map(n => { let ok = n >= 2; for (let d = 2; d * d <= n && ok; d++) if (n % d === 0) ok = false; return T.add(root, 'isPrime(' + n + ')', { sub: 'x = ' + n, kind: ok ? 'ok' : 'cut', after: '返回 ' + ok, el: '调用' }); });
    snap({ line: 6, stack: ['main'], tn: root, note: '程序总是从 main 开始执行。' });
    c.xs.forEach((n, ci) => { const tc = CALL[ci];
      let x = n, res = true;
      const isP = (() => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; })();
      snap({ line: 8, stack: ['main'], n, tn: root, guess: { q: 'isPrime(' + n + ') 会返回什么？', opts: [['true（是素数）', 't'], ['false（不是）', 'f']], ans: isP ? 't' : 'f' }, note: 'main 调用 isPrime(' + n + ')：暂停 main，跳进函数。' });
      snap({ line: 0, stack: ['main', 'isPrime'], n, x, tn: tc, note: '进入函数：参数 x = ' + x + '。这是把 n 的值复制了一份，在函数里改 x 不会影响 main 里的 n。' });
      if (x < 2) { res = false; snap({ line: 1, stack: ['main', 'isPrime'], n, x, ret: false, tn: tc, tf: tc, note: x + ' < 2，return false：函数立刻结束，带着 false 回到 main。' }); }
      else {
        let d = 2;
        for (; d * d <= x; d++) {
          if (x % d === 0) { res = false; snap({ line: 3, stack: ['main', 'isPrime'], n, x, d, ret: false, tn: tc, tf: tc, note: 'd = ' + d + '：' + x + ' % ' + d + ' == 0，找到因子，return false。后面的 d 都不用试了。' }); break; }
          snap({ line: 2, stack: ['main', 'isPrime'], n, x, d, tn: tc, note: 'd = ' + d + '：' + x + ' % ' + d + ' = ' + (x % d) + '，不整除，试下一个。' });
        }
        if (res) snap({ line: 4, stack: ['main', 'isPrime'], n, x, d, ret: true, tn: tc, tf: tc, note: (d * d > x ? 'd = ' + d + '，d × d = ' + d * d + ' > ' + x + '，' : '') + '没找到因子，return true。' });
      }
      out.push(n + ' → ' + (res ? 'true' : 'false'));
      snap({ line: 8, stack: ['main'], n, tn: root, note: '回到 main：isPrime(' + n + ') 的值是 ' + res + '，输出它。函数里的 x、d 已经消失了。' });
    });
    snap({ line: 9, stack: [], done: true, tn: root, tf: root, note: '全部判断完毕。把重复用到的判断写成函数，main 就短而清楚——这是写长程序的第一条习惯。' });
    return F;
  },
  draw: f => '<div class="stack-viz">' + (f.stack.length ? f.stack.map((s, k) => '<div class="frame' + (k === f.stack.length - 1 ? ' top' : '') + '"><b>' + s + (s === 'isPrime' ? '(' + f.x + ')' : '()') + '</b><span>' + (s === 'main' ? 'n = ' + (f.n ?? '—') : 'x = ' + f.x + (f.d !== undefined ? '，d = ' + f.d : '') + (f.ret !== undefined ? '　→ return ' + f.ret : '')) + '</span></div>').reverse().join('') : '<div class="frame"><b>程序结束</b></div>') + '</div><p class="subtle">调用栈：上面是正在执行的函数，下面是在等它返回的函数。</p>' +
    '<div class="io-out"><span class="vlab">输出</span><pre>' + (f.out.length ? esc(f.out.join('\n')) : '（还没有输出）') + '</pre></div>',
  vars: f => [['n', f.n ?? '—'], ['x', f.x ?? '—'], ['d', f.d ?? '—']], count: () => ''
});


/* ================= 图示：没有树结构的演示，用图把过程画出来 ================= */
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, anchor) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (anchor || 'middle') + '">' + esc(s) + '</text>';
const PAL = ['#c5462c', '#4e7f86', '#b08d3c', '#5d8a4c', '#7a5c9e', '#2f4d52', '#c98a2b', '#8a8a80'];
// 柱状图：vals 数组，opts: {cls(k), lab(k), top(k), base}
function bars(vals, W, H, o) {
  o = o || {}; const n = vals.length, pad = 34, bw = Math.min(56, (W - pad - 10) / Math.max(n, 1)), lo = Math.min(0, ...vals.filter(Number.isFinite)), hi = Math.max(1, ...vals.filter(Number.isFinite)), y = v => 16 + (H - 46) * (hi - v) / (hi - lo || 1), y0 = y(0);
  let s = '<line class="fax" x1="' + (pad - 6) + '" x2="' + (pad + bw * n + 4) + '" y1="' + y0 + '" y2="' + y0 + '"/>';
  vals.forEach((v, k) => { if (!Number.isFinite(v)) { s += '<rect class="fb ghost" x="' + (pad + k * bw + 4) + '" y="' + (y0 - 18) + '" width="' + (bw - 8) + '" height="18"/>'; return; } const x = pad + k * bw + 4, yy = Math.min(y(v), y0), h = Math.max(1.5, Math.abs(y(v) - y0)); s += '<rect class="fb ' + (o.cls ? o.cls(k) : '') + '" x="' + x + '" y="' + yy + '" width="' + (bw - 8) + '" height="' + h + '" rx="2"/>' + tx(x + (bw - 8) / 2, v >= 0 ? yy - 4 : yy + h + 12, (o.top ? o.top(k) : v), 'fv'); if (o.lab) s += tx(x + (bw - 8) / 2, H - 6, o.lab(k), 'fl'); });
  return { s, x: k => pad + k * bw + 4 + (bw - 8) / 2, y, y0, bw, pad };
}
const FIG = {
  max: { title: '擂台变化图', hint: '每根柱子是一个人的分数。金色柱子是当前擂主，黑框是正在上台挑战的人；红色阶梯线是“到目前为止的最高分 best”，它只会上升、不会下降。', draw(f, c) {
    const a = c.a, W = Math.max(360, a.length * 48 + 60), H = 230, cur = f.done ? a.length : f.i;
    const B = bars(a, W, H, { cls: k => (k === f.bi ? 'gold' : '') + (k === f.i ? ' cur' : '') + (cur >= 0 && k > cur ? ' ghost' : f.i === -1 && !f.done && k > 0 ? ' ghost' : ''), lab: k => 'a[' + k + ']' });
    let s = B.s, best = c.zero ? 0 : a[0], pts = [];
    const last = f.done ? a.length - 1 : Math.max(0, f.i);
    for (let k = 0; k <= last; k++) { if (k > 0 || c.zero) best = Math.max(best, a[k]); pts.push([B.x(k) - B.bw / 2 + 4, B.y(best)], [B.x(k) + B.bw / 2 - 4, B.y(best)]); }
    if (pts.length) s += '<polyline class="fstep" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' + tx(pts[pts.length - 1][0] + 4, pts[pts.length - 1][1] - 6, 'best = ' + f.best, 'fbest', 'end');
    if (f.bi >= 0) s += tx(B.x(f.bi), B.y(a[f.bi]) - 18, '♛ 擂主', 'fcrown');
    else s += '<line class="fzero" x1="' + B.pad + '" x2="' + (W - 10) + '" y1="' + B.y(0) + '" y2="' + B.y(0) + '"/>' + tx(W - 12, B.y(0) - 6, 'best = 0（名单里没有这个人）', 'fwarn', 'end');
    return SV(W, H, s);
  } },
  cx: { title: '运算次数随 n 增长的曲线', hint: '横轴是 n，纵轴是要做的比较次数（都按 10 倍一格画）。红色是两两比较 n²/2，青色是先排序 n·log n；虚线是 1 秒大约能做的 10⁸ 次。红线越过虚线，就会超时。', draw(f, c, F) {
    const pts = F.filter((g, q) => g.n && Number.isFinite(g.one) && !(q && F[q - 1].n === g.n)), W = 540, H = 250, L = 52, R = W - 44, T = 14, Bm = H - 34;
    const lx = Math.log10, xs = pts.map(g => lx(g.n)), x0 = Math.min(...xs), x1 = Math.max(...xs), X = n => L + (R - L) * (lx(n) - x0) / (x1 - x0 || 1), Y = v => Bm - (Bm - T) * Math.min(lx(Math.max(v, 1)), 12) / 12;
    let s = '';
    for (let e = 0; e <= 12; e += 2) s += '<line class="fgrid" x1="' + L + '" x2="' + R + '" y1="' + Y(10 ** e) + '" y2="' + Y(10 ** e) + '"/>' + tx(L - 6, Y(10 ** e) + 4, '10^' + e, 'fl', 'end');
    s += '<line class="flimit" x1="' + L + '" x2="' + R + '" y1="' + Y(1e8) + '" y2="' + Y(1e8) + '"/>' + tx(R, Y(1e8) - 5, '1 秒 ≈ 10^8 次', 'fwarn', 'end');
    const upto = F.indexOf(f), shown = pts.filter(g => F.indexOf(g) <= upto || g.n === f.n);
    const line = (key, cls) => shown.length ? '<polyline class="' + cls + '" points="' + shown.map(g => X(g.n) + ',' + Y(g[key])).join(' ') + '"/>' + shown.map(g => '<circle class="' + cls + 'd" cx="' + X(g.n) + '" cy="' + Y(g[key]) + '" r="' + (g === f ? 5 : 3) + '"/>').join('') : '';
    s += line('one', 'fl1') + line('two', 'fl2');
    pts.forEach(g => { s += tx(X(g.n), H - 10, 'n=' + (g.n >= 1e4 ? '10^' + Math.round(lx(g.n)) : g.n), 'fl'); });
    if (f.n) { const rt = X(f.n) > W - 170, ax = X(f.n) + (rt ? -8 : 8), an = rt ? 'end' : 'start'; s += tx(ax, Y(f.one) - 10, 'n²/2 ≈ ' + Math.round(f.one).toExponential(1), 'fv1', an) + tx(ax, Y(f.two) + 18, 'n log n ≈ ' + Math.round(f.two).toExponential(1), 'fv2', an); }
    return SV(W, H, s);
  } },
  pre: { title: '前缀和就是“累计高度”', hint: '上面的小柱子是原数组 a，下面的大柱子是前缀和 s（从开头一路累加）。s 每一格 = 前一格 + 这一个 a。询问 [l, r] 时，只要拿 s[r] 减去 s[l − 1]，中间那一段的和就出来了。', draw(f, c) {
    const a = c.a, n = a.length, W = Math.max(380, (n + 1) * 46 + 50), H1 = 120, H2 = 210, q = f.q;
    const A = bars([null].concat(a).map((v, k) => k ? v : NaN), W, H1, { cls: k => (q && k >= c.l && k <= c.r ? 'blue' : '') + (k === f.i ? ' cur' : ''), lab: k => k ? 'a[' + k + ']' : '' });
    const S = bars(f.s.map(v => v === null ? NaN : v), W, H2, { cls: k => (q && k === c.r ? 'blue' : q && k === c.l - 1 ? 'red' : '') + (k === f.i ? ' cur' : ''), lab: k => 's[' + k + ']' });
    let s2 = S.s; if (q) { const xr = S.x(c.r), xl = S.x(c.l - 1), yr = S.y(f.s[c.r]), yl = S.y(f.s[c.l - 1]); s2 += '<line class="fbr" x1="' + (xr + 22) + '" x2="' + (xr + 22) + '" y1="' + yr + '" y2="' + yl + '"/><line class="fdash" x1="' + xl + '" x2="' + (xr + 22) + '" y1="' + yl + '" y2="' + yl + '"/>' + tx(xr + 26, (yr + yl) / 2 + 4, 's[' + c.r + '] − s[' + (c.l - 1) + '] = ' + (f.s[c.r] - f.s[c.l - 1]), 'fbest', 'start'); }
    return '<p class="fig-cap">原数组 a</p>' + SV(W, H1, A.s) + '<p class="fig-cap">前缀和 s</p>' + SV(W + 120, H2, s2);
  } },
  diff: { title: '差分 = 相邻两根柱子的高度差', hint: '柱子是“现在的数组”（由差分数组一路累加得到），柱子之间的小箭头是差分 d[i]：往上是正、往下是负。给 [x, y] 区间加 z，只会改变两处高度差：x 左边那一步和 y 右边那一步（红色）。', draw(f, c) {
    const n = c.a.length, cur = []; let acc = 0; for (let i = 1; i <= n; i++) { acc += f.d[i]; cur.push(acc); }
    const W = Math.max(400, n * 52 + 60), H = 240, op = f.op;
    const B = bars(cur, W, H, { cls: k => op && k + 1 >= op[0] && k + 1 <= op[1] ? 'blue' : '', lab: k => 'a[' + (k + 1) + ']' });
    let s = B.s;
    for (let i = 1; i <= n + 1; i++) { const dv = f.d[i]; if (dv === undefined) continue; const xL = i === 1 ? B.pad - 4 : B.x(i - 2), yL = i === 1 ? B.y0 : B.y(cur[i - 2]), yR = i <= n ? B.y(cur[i - 1]) : B.y0, xm = i === 1 ? B.pad - 2 : (i <= n ? B.x(i - 1) - B.bw / 2 + 2 : B.x(n - 1) + B.bw / 2); const hot = (f.mark || []).includes(i); if (dv !== 0 || hot) s += '<line class="farr' + (hot ? ' hot' : '') + '" x1="' + xm + '" x2="' + xm + '" y1="' + yL + '" y2="' + yR + '" marker-end="url(#fa' + (hot ? 'h' : '') + ')"/>' + tx(xm + 3, (yL + yR) / 2 + 4, (dv > 0 ? '+' : '') + dv, hot ? 'fwarn' : 'fl', 'start'); }
    const defs = '<defs><marker id="fa" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8a7a52"/></marker><marker id="fah" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker></defs>';
    return SV(W + 30, H, defs + s) + (op ? '<p class="fig-cap">这次操作：第 ' + op[0] + '～' + op[1] + ' 个都加 ' + op[2] + '，只改了 d[' + op[0] + '] 和 d[' + (op[1] + 1) + ']。</p>' : '');
  } },
  win: { title: '窗口在画上滑动，右边统计每位画家有几幅', hint: '上面每个色块是一幅画，颜色代表画家；方框是当前窗口 [l, r]，金色底线是目前找到的最短答案。下面的柱子是窗口里每位画家的画有几幅：全部柱子都不为 0，画家就到齐了。', draw(f, c) {
    const a = c.a, n = a.length, m = c.m, bw = 34, W = Math.max(420, n * bw + 40), H = 96;
    let s = '';
    a.forEach((v, k) => { const i = k + 1, x = 20 + k * bw; s += '<rect class="fblk" x="' + x + '" y="26" width="' + (bw - 4) + '" height="30" rx="3" fill="' + PAL[(v - 1) % PAL.length] + '" opacity="' + (i >= f.l && i <= f.r ? 1 : .35) + '"/>' + tx(x + (bw - 4) / 2, 46, v, 'fw') + tx(x + (bw - 4) / 2, 72, i, 'fl'); });
    if (f.l <= f.r) s += '<rect class="fwin" x="' + (20 + (f.l - 1) * bw - 3) + '" y="20" width="' + ((f.r - f.l + 1) * bw + 2) + '" height="42" rx="5"/>' + tx(20 + (f.l - 1) * bw, 14, 'l', 'fv', 'start') + tx(20 + f.r * bw - 4, 14, 'r', 'fv', 'end');
    if (f.best[1] <= n) s += '<line class="fbestl" x1="' + (20 + (f.best[0] - 1) * bw) + '" x2="' + (20 + f.best[1] * bw - 4) + '" y1="84" y2="84"/>' + tx(20 + f.best[1] * bw, 88, '最短 [' + f.best[0] + ', ' + f.best[1] + ']', 'fbest', 'start');
    const C = bars(f.cnt.slice(1), Math.max(300, m * 56 + 50), 150, { cls: k => f.cnt[k + 1] ? '' : 'red', lab: k => '画家 ' + (k + 1) });
    return SV(W + 90, H, s) + '<p class="fig-cap">窗口里每位画家的作品数：' + f.kinds + ' / ' + m + ' 位到齐</p>' + SV(Math.max(300, m * 56 + 50), 150, C.s);
  } },
  knap: { title: '把一维 dp 展开成二维表', hint: '第 i 行表示“考虑完前 i 株草药”时的 dp。一维写法其实只存一行，在这一行上原地更新：倒着枚举 j 时，dp[j − w] 还是上一行的旧值（向上斜的箭头），所以每株只用一次。切到“正着枚举”，箭头会指向同一行已经更新过的格子——同一株被拿了两次。', draw(f, c, F) {
    const T = c.T, m = c.items.length, rows = [Array(T + 1).fill(0)];
    for (let ii = 0; ii < m; ii++) { const fr = F.filter(g => g.i === ii && g.line === 3); const lastF = fr[fr.length - 1]; if (ii < f.i || (f.done && lastF)) rows.push(lastF ? lastF.dp : rows[rows.length - 1]); else if (ii === f.i) { rows.push(f.dp); break; } }
    if (f.done) { const g = F.filter(x => x.line === 3); rows.length = 1; for (let ii = 0; ii < m; ii++) { const fr = g.filter(x => x.i === ii); rows.push(fr.length ? fr[fr.length - 1].dp : rows[rows.length - 1]); } }
    const cw = 34, ch = 28, L = 78, Tp = 26, W = L + (T + 1) * cw + 20, H = Tp + (m + 1) * ch + 20;
    let s = ''; for (let j = 0; j <= T; j++) s += tx(L + j * cw + cw / 2, 16, 'j=' + j, 'fl');
    for (let r = 0; r <= m; r++) { s += tx(L - 6, Tp + r * ch + 18, r ? '第 ' + r + ' 株 ' + c.items[r - 1].join(':') : '一株都不考虑', 'fl', 'end'); const row = rows[r]; for (let j = 0; j <= T; j++) { const isCur = r === f.i + 1 && j === f.j, isFrom = f.j >= 0 && r === f.i + (c.fwd && f.reuse ? 1 : 0) && j === f.from, isKeep = f.j >= 0 && r === f.i && j === f.j; const pending = r === f.i + 1 && !f.done && (c.fwd ? j > f.j : j < f.j) && j >= c.items[f.i][0]; s += '<rect class="fcell' + (row ? '' : ' ghost') + (isCur ? (f.upd ? ' hit' : ' cur') : '') + (isFrom ? ' from' : '') + (isKeep ? ' keep' : '') + (pending ? ' pend' : '') + '" x="' + (L + j * cw + 1) + '" y="' + (Tp + r * ch + 1) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" rx="3"/>' + (row && !pending ? tx(L + j * cw + cw / 2, Tp + r * ch + 18, row[j], 'fcv' + (isCur ? ' on' : '')) : ''); } }
    if (f.j >= 0 && f.i >= 0) { const r = f.i + 1, cx = L + f.j * cw + cw / 2, cy = Tp + r * ch + 2, fr = c.fwd && f.reuse ? r : r - 1; s += '<path class="farc" d="M' + (L + f.from * cw + cw / 2) + ' ' + (Tp + fr * ch + (fr === r ? 2 : ch - 2)) + 'Q' + ((L + f.from * cw + cx) / 2) + ' ' + (Tp + r * ch - 14) + ' ' + cx + ' ' + cy + '" marker-end="url(#fk)"/><path class="farc keep" d="M' + cx + ' ' + (Tp + (r - 1) * ch + ch - 2) + 'L' + cx + ' ' + cy + '" marker-end="url(#fk2)"/>'; }
    const defs = '<defs><marker id="fk" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker><marker id="fk2" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#4e7f86"/></marker></defs>';
    return SV(W, H, defs + s) + '<p class="fig-cap"><span class="key k-from"></span>采：dp[j − w] + v　<span class="key k-keep"></span>不采：dp[j]　<span class="key k-pend"></span>这一行还没更新到的格子</p>';
  } },
  loop: { title: 'for 循环的四个部分怎样转圈', hint: '① 初始化只做一次；之后每一圈都是 ② 判断 → ③ 循环体 → ④ 更新，再回到 ②。② 不成立时离开循环。下面的柱子是每一圈结束后 sum 的值。', draw(f, c) {
    const W = 460, H = 210, cond = c.bug ? 'i < n' : 'i <= n', ph = f.line === 3 || f.done ? 'end' : f.ph || (f.line === 0 ? 'start' : '');
    const box = (key, x, y, w, t1, t2) => '<g class="fstage' + (ph === key ? ' on' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="44" rx="8"/>' + tx(x + w / 2, y + 19, t1, 'fst1') + tx(x + w / 2, y + 36, t2, 'fst2') + '</g>';
    let s = '<defs><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8a7a52"/></marker></defs>';
    s += box('init', 14, 20, 110, '① 初始化', 'i = 1') + box('cond', 175, 20, 110, '② 判断', cond + (f.i != null ? '（i=' + f.i + '）' : '')) + box('body', 298, 92, 150, '③ 循环体', 'sum += i（sum=' + f.sum + '）') + box('step', 175, 156, 110, '④ 更新', 'i++') + box('end', 14, 128, 110, '离开循环', 'cout << sum');
    s += '<path class="fflow" d="M124 42H175" marker-end="url(#fl)"/><path class="fflow" d="M285 42C330 42 373 50 373 92" marker-end="url(#fl)"/><path class="fflow" d="M373 136C373 170 330 178 285 178" marker-end="url(#fl)"/><path class="fflow" d="M230 156V64" marker-end="url(#fl)"/><path class="fflow no" d="M175 50C130 70 100 100 70 128" marker-end="url(#fl)"/>' + tx(120, 92, '不成立', 'fwarn') + tx(318, 60, '成立', 'fl');
    const hist = f.hist || [], n = c.n; let hb = ''; const mx = Math.max(1, n * (n + 1) / 2);
    hist.forEach(([i, sm], k) => { const h = 70 * sm / mx; hb += '<rect class="fb blue" x="' + (20 + k * 34) + '" y="' + (80 - h) + '" width="26" height="' + h + '" rx="2"/>' + tx(33 + k * 34, 76 - h, sm, 'fv') + tx(33 + k * 34, 96, 'i=' + i, 'fl'); });
    return SV(W, H, s) + '<p class="fig-cap">每一圈结束后的 sum</p>' + SV(Math.max(300, n * 34 + 40), 104, hb || tx(150, 50, '还没有执行循环体', 'fl'));
  } },
  ascii: { title: '每个字符在 ASCII 数轴上的位置', hint: '字符在电脑里就是一个整数。数轴上标出了三段：数字 \'0\'～\'9\' 是 48～57，大写字母 65～90，小写字母 97～122。判断 s[i] 是不是数字，就是看它的编号有没有落在 48～57 这一段。', draw(f, c) {
    const s0 = c.s, W = 580, H = 156, X = v => 20 + (W - 40) * v / 128;
    let s = '<line class="fax" x1="20" x2="' + (W - 20) + '" y1="100" y2="100"/>';
    [[48, 57, '数字 48–57', 'r-d'], [65, 90, '大写 65–90', 'r-u'], [97, 122, '小写 97–122', 'r-l']].forEach(([a, b, t, cl]) => { s += '<rect class="frange ' + cl + '" x="' + X(a) + '" y="92" width="' + (X(b) - X(a)) + '" height="16" rx="3"/>' + tx((X(a) + X(b)) / 2, 124, t, 'fl'); });
    for (let v = 0; v <= 128; v += 16) s += tx(X(v), 148, v, 'fl');
    const lvls = [], LV = [...s0].map(ch => { const x = X(ch.charCodeAt(0)); let L = 0; while ((lvls[L] || []).some(q => Math.abs(q - x) < 30)) L++; (lvls[L] = lvls[L] || []).push(x); return L + 1; }), off = Math.max(0, Math.max(0, ...LV) * 22 - 66);
    [...s0].forEach((ch, k) => { const v = ch.charCodeAt(0), lv = LV[k], y = 84 - lv * 22, cur = k === f.i, dig = ch >= '0' && ch <= '9', seen = f.done || k < f.i || (k === f.i && f.line >= 3); s += '<line class="fpin' + (cur ? ' cur' : '') + '" x1="' + X(v) + '" x2="' + X(v) + '" y1="' + (y + 10) + '" y2="100"/><g class="fchar' + (cur ? ' cur' : '') + (seen && dig ? ' dig' : '') + (k > f.i && !f.done ? ' later' : '') + '"><rect x="' + (X(v) - 14) + '" y="' + (y - 8) + '" width="28" height="18" rx="4"/>' + tx(X(v), y + 5, ch === ' ' ? '空格' : ch, 'fcc') + '</g>' + (cur ? tx(X(v) + (X(v) > W - 170 ? -18 : 18), y + 5, "'" + ch + "' = " + v + (dig ? '，是数字' : '，不是数字'), 'fbest', X(v) > W - 170 ? 'end' : 'start') : ''); });
    return SV(W, H + off, '<g transform="translate(0 ' + off + ')">' + s + '</g>');
  } },
  io: { title: '输入就像一条纸带，cin 一格一格往后读', hint: '纸带上是输入里的每个数（空格、换行都只是分隔）。箭头指着下一次 cin 要读的位置；读到纸带末尾（文件结束）时 cin 失败，while 循环就停下。', draw(f, c) {
    const tok = f.tok || [], W = Math.max(420, (tok.length + 1) * 62 + 60), H = 170;
    let s = '';
    tok.forEach((t, k) => { const x = 20 + k * 62; s += '<rect class="ftape' + (k < f.p ? ' used' : '') + '" x="' + x + '" y="30" width="56" height="34" rx="3"/>' + tx(x + 28, 52, t, 'fcv'); });
    const xe = 20 + tok.length * 62; s += '<rect class="ftape eof" x="' + xe + '" y="30" width="56" height="34" rx="3"/>' + tx(xe + 28, 52, 'EOF', 'fwarn');
    const xp = 20 + Math.min(f.p, tok.length) * 62 + 28; s += '<path class="fptr" d="M' + xp + ' 92L' + xp + ' 70" marker-end="url(#fp)"/>' + tx(xp, 108, f.p >= tok.length ? '读到末尾了' : '下一次从这里读', 'fbest');
    const vars = Object.entries(f.v || {}).filter(([k, v]) => v !== '?' || k !== 'n');
    vars.forEach(([k, v], q) => { const x = 20 + q * 90; s += '<rect class="fvar" x="' + x + '" y="124" width="80" height="34" rx="5"/>' + tx(x + 40, 146, k + ' = ' + v, 'fcv'); });
    const defs = '<defs><marker id="fp" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker></defs>';
    return SV(W, H, defs + s) + '<p class="fig-cap">已输出：' + ((f.out || []).length ? esc(f.out.join(' | ')) : '（还没有）') + '</p>';
  } }
};
D.forEach(d => { if (FIG[d.id]) d.fig = FIG[d.id]; });

/* 成绩转换：把 if / else if 链画成一棵判断树（每个成绩从根走一遍） */
(function () {
  const d = D.find(x => x.id === 'cond'); if (!d) return; const ob = d.build;
  d.build = c => {
    const F = ob(c), T = new Tree('判断树：if / else if 从上往下一个个问', true, '每个菱形问题问一次：成立就走右边（输出结果），不成立就往左下继续问下一个。一个成绩只会走到一个结果。'); F.tree = T;
    const Q = ['t < 0 || t > 100 ?', 't >= 90 ?', 't >= 80 ?', 't >= 70 ?', 't >= 60 ?'], OUT = ['Score is error!', 'A', 'B', 'C', 'D'], qid = [], oid = [];
    let p = -1; Q.forEach((q, k) => { qid[k] = T.add(p, q, { sub: '第 ' + (k + 1) + ' 个判断', el: k ? '否' : '', side: 0 }); oid[k] = T.add(qid[k], OUT[k], { kind: 'ok', el: '是', side: 1, sub: '输出' }); p = qid[k]; });
    oid[5] = T.add(p, 'E', { kind: 'ok', el: '否', side: 0, sub: '最后的 else' });
    let lastT = null;
    F.forEach(f => { if (f.t !== lastT && f.t !== null && f.t !== undefined) { f.treset = true; lastT = f.t; } if (f.k >= 0 && f.k <= 4 && (f.hit === -1 || f.hit === undefined)) f.tn = qid[f.k]; if (f.hit >= 0) { f.tn = oid[f.hit]; f.tf = oid[f.hit]; } if (f.line === 0) f.tn = null; });
    return F;
  };
})();

/* 表达式：每个表达式画成一棵“表达式树”，从下往上算，节点旁写出类型 */
(function () {
  const d = D.find(x => x.id === 'expr'); if (!d) return; const ob = d.build;
  const E = (label, type, val, kids, warn) => ({ label, type, val, kids: kids || [], warn });
  const TREES = [
    E('/', 'int', '3', [E('7', 'int', '7'), E('2', 'int', '2')], true),
    E('%', 'int', '1', [E('7', 'int', '7'), E('2', 'int', '2')]),
    E('/', 'int', '-3', [E('-7', 'int', '-7'), E('2', 'int', '2')], true),
    E('/', 'double', '3.5', [E('7.0', 'double', '7.0'), E('2', 'int → double', '2.0')]),
    E('*', 'double', '3.14159', [E('/', 'int', '1', [E('4', 'int', '4'), E('3', 'int', '3')], true), E('3.1415927', 'double', 'π')]),
    E('*', 'double', '4.18879', [E('/', 'double', '1.33333', [E('4.0', 'double', '4.0'), E('3', 'int → double', '3.0')]), E('3.1415927', 'double', 'π')]),
    E('/', 'double', '3.5', [E('(double)', 'double', '7.0', [E('7', 'int', '7')]), E('2', 'int → double', '2.0')]),
    E('+', 'int', '-2147483648', [E('2147483647', 'int', 'int 最大值'), E('1', 'int', '1')], true),
    E('+', 'long long', '2147483648', [E('2147483647LL', 'long long', ''), E('1', 'int → long long', '1')]),
    E('+', 'int', '66', [E("'A'", 'char → int', '65'), E('1', 'int', '1')]),
    E('(char)', 'char', "'B'", [E('+', 'int', '66', [E("'A'", 'char → int', '65'), E('1', 'int', '1')])])
  ];
  d.build = c => {
    const F = ob(c);
    F.forEach(f => {
      if (!(f.k >= 0 && f.k < TREES.length)) return;
      const T = new Tree('表达式树：' + EXPR[f.k][0], false, '先算下面的叶子，再算上面的运算符（圆圈里的数字就是计算顺序）。每个方块下面写着这一步结果的类型：两边都是 int 时做整数运算；只要有一边是 double，另一边会先被转成 double。黄色虚线框是最容易出错的那一步。'), all = [];
      const add = (e, p, side) => { const id = T.add(p, e.label, { sub: e.type, after: (e.val ? '= ' + e.val + '（' + e.type.split('→').pop().trim() + '）' : e.type), dup: !!e.warn, side }); all.push(id); e.kids.forEach((k, q) => add(k, id, q)); return id; };
      const root = add(TREES[f.k], -1, 0), post = []; (function po(id) { T.nodes.filter(n => n.p === id).forEach(n => po(n.id)); post.push(id); })(root);
      f.tree = T; f.tn = root; f.tv = post; f.tr = all; f.tf = all;
    });
    return F;
  };
})();

root.ALGO_DEMOS = D;
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
