/* IKT · 线性代数实验台演示库（原创）。结构与 clang-demos.js、python-demos.js 相同：
   { id, stage, tab, title, cfg, ctl, prob{d,look}, lang, code(cfg)→行数组, build(cfg)→帧数组, vars(f,cfg), doc, fig{title,hint,draw} }
   坐标平面用 plane() 画，矩阵用 mat() 画，分数用 fr() 精确计算。 */
(function (root) {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEFS = '<defs>' + [['la1', '#c5462c'], ['la2', '#2f6f78'], ['la3', '#1d1e22'], ['la0', '#a9a291']].map(([id, c]) => '<marker id="' + id + '" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="' + c + '"/></marker>').join('') + '</defs>';
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + DEFS + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const box = (x, y, w, h, cls) => '<rect class="cbox ' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + Math.max(0, h) + '" rx="3"/>';
const n2 = v => { const r = Math.round(v * 100) / 100; return String(Object.is(r, -0) ? 0 : r); };
const vs = v => '(' + v.map(n2).join(', ') + ')';
const ng = v => v < 0 ? '(' + n2(v) + ')' : n2(v);   /* 公式里的负数加括号 */
const M$ = t => '$' + t + '$';
const D = [];

/* ---------- 分数 ---------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g + 0, d: d / g }; };
const fsub = (x, y) => fr(x.n * y.d - y.n * x.d, x.d * y.d), fmul = (x, y) => fr(x.n * y.n, x.d * y.d), fdiv = (x, y) => fr(x.n * y.d, x.d * y.n);
const fs = x => x.d === 1 ? String(x.n) : x.n + '/' + x.d;
const ft = x => x.d === 1 ? String(x.n) : (x.n < 0 ? '-' : '') + '\\tfrac{' + Math.abs(x.n) + '}{' + x.d + '}';   /* 分数的 LaTeX 写法 */
const fp = x => x.n < 0 ? '(' + ft(x) + ')' : ft(x);
const F = M => M.map(r => r.map(v => fr(v)));
const cp = M => M.map(r => r.slice());

/* ---------- 坐标平面 ---------- */
function plane(ox, oy, S, R) {
  const k = S / (2 * R), X = x => ox + S / 2 + x * k, Y = y => oy + S / 2 - y * k, id = 'lc' + ox + '_' + oy;
  const P = {
    X, Y, k,
    open() {
      let s = '<clipPath id="' + id + '"><rect x="' + ox + '" y="' + oy + '" width="' + S + '" height="' + S + '"/></clipPath><rect class="lbg" x="' + ox + '" y="' + oy + '" width="' + S + '" height="' + S + '"/><g clip-path="url(#' + id + ')">';
      for (let i = Math.ceil(-R); i <= Math.floor(R); i++) {
        s += '<line class="' + (i ? 'lg' : 'lax') + '" x1="' + X(i).toFixed(1) + '" y1="' + oy + '" x2="' + X(i).toFixed(1) + '" y2="' + (oy + S) + '"/>';
        s += '<line class="' + (i ? 'lg' : 'lax') + '" x1="' + ox + '" y1="' + Y(i).toFixed(1) + '" x2="' + (ox + S) + '" y2="' + Y(i).toFixed(1) + '"/>';
      }
      return s;
    },
    close: () => '</g>',
    line: (a, b, cls) => '<line class="' + cls + '" x1="' + X(a[0]).toFixed(1) + '" y1="' + Y(a[1]).toFixed(1) + '" x2="' + X(b[0]).toFixed(1) + '" y2="' + Y(b[1]).toFixed(1) + '"/>',
    arrow(a, b, n, cls) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-9) return P.dot(a, cls === 'lv1' ? 'hot' : ''); return '<line class="' + cls + '" marker-end="url(#la' + n + ')" x1="' + X(a[0]).toFixed(1) + '" y1="' + Y(a[1]).toFixed(1) + '" x2="' + X(b[0]).toFixed(1) + '" y2="' + Y(b[1]).toFixed(1) + '"/>'; },
    poly: (pts, cls) => '<polygon class="' + cls + '" points="' + pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>',
    path: (pts, cls) => pts.length < 2 ? '' : '<polyline class="' + cls + '" points="' + pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>',
    dot: (p, cls) => '<circle class="lpt ' + (cls || '') + '" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4"/>',
    label(p, s, cls, dx, dy) { const x = X(p[0]) + (dx || 6), y = Math.min(oy + S - 6, Math.max(oy + 14, Y(p[1]) + (dy || -6))), far = x + s.length * 7.5 > ox + S - 4;
      return tx(far ? X(p[0]) - 8 : Math.max(ox + 4, x), y, s, 'ltx ' + (cls || ''), far ? 'end' : 'start'); }
  };
  return P;
}
const mv = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det2 = A => A[0][0] * A[1][1] - A[0][1] * A[1][0];

/* ---------- 矩阵（数表） ---------- */
function mat(x0, y0, M, o) {
  o = o || {}; const w = o.w || 46, h = o.h || 28, rows = M.length, cols = M[0].length, bar = o.bar;
  let s = '';
  M.forEach((row, i) => row.forEach((v, j) => {
    const x = x0 + j * w + (bar != null && j >= bar ? 10 : 0), y = y0 + i * h;
    s += box(x + 2, y + 2, w - 4, h - 4, o.cls ? o.cls(i, j) : '') + tx(x + w / 2, y + h / 2 + 5, typeof v === 'object' ? fs(v) : v, 'cval sm');
  }));
  const W = cols * w + (bar != null ? 10 : 0), H = rows * h;
  s += '<path class="lbr" d="M' + (x0 + 5) + ' ' + y0 + 'h-5v' + H + 'h5M' + (x0 + W - 5) + ' ' + y0 + 'h5v' + H + 'h-5"/>';
  if (bar != null) s += '<line class="lax" x1="' + (x0 + bar * w + 5) + '" y1="' + y0 + '" x2="' + (x0 + bar * w + 5) + '" y2="' + (y0 + H) + '"/>';
  if (o.name) s += tx(x0 + W / 2, y0 - 8, o.name, 'cname');
  return s;
}

/* ---------- 第 1 课：线性组合 ---------- */
D.push({
  id: 'combo', stage: 0, tab: '线性组合', title: 'a·u + b·v 能走到哪里', cfg: { a: 2, b: 1.5 },
  ctl: [{ k: 'a', label: '系数 a', min: -2, max: 2, step: 0.5 }, { k: 'b', label: '系数 b', min: -2, max: 2, step: 0.5 }],
  prob: { d: '固定两个向量 $u=(2,1)$ 和 $v=(-1,1)$。先把 $u$ 拉伸 $a$ 倍，再把 $v$ 拉伸 $b$ 倍接在后面（首尾相接），终点就是线性组合 $au+bv$。拖动两个滑块，看终点能不能到达平面上任何一个地方。', look: '红色是 $au$，蓝色是 $bv$（接在 $au$ 的终点上），黑色是结果 $w$。灰色虚线是 $u$、$v$ 原来的样子。' },
  code: c => { const p = [2 * c.a, c.a], q = [-c.b, c.b], w = [p[0] + q[0], p[1] + q[1]]; return ['$u=(2,1)$', '$v=(-1,1)$', '$au=' + n2(c.a) + '\\cdot(2,1)=' + vs(p) + '$', '$bv=' + n2(c.b) + '\\cdot(-1,1)=' + vs(q) + '$', '$w=au+bv=' + vs(p) + '+' + vs(q) + '$', '$\\phantom{w}=' + vs(w) + '$']; }, lang: 'math',
  build(c) {
    const u = [2, 1], v = [-1, 1], p = [c.a * 2, c.a * 1], q = [-c.b, c.b], w = [p[0] + q[0], p[1] + q[1]];
    return [
      { line: 0, st: 0, u, v, p, q, w, note: 'u = (2, 1)：从原点出发，向右 2、向上 1。' },
      { line: 1, st: 1, u, v, p, q, w, note: '$v=(-1,1)$：向左 1、向上 1。$u$ 和 $v$ 不在一条直线上。' },
      { line: 2, st: 2, u, v, p, q, w, note: M$('au=' + vs(p)) + '：每个分量都乘 ' + M$(n2(c.a)) + '。' + (c.a < 0 ? '系数是负数，方向反过来了。' : c.a === 0 ? '系数为 0，缩成了原点。' : '') },
      { line: 3, st: 3, u, v, p, q, w, note: M$('bv=' + vs(q)) + '，把它的起点放在 $au$ 的终点（首尾相接）。' },
      { line: 4, st: 4, u, v, p, q, w, note: M$('w=au+bv=' + vs(w)) + '。因为 $u$、$v$ 不共线，换不同的 $a$、$b$，$w$ 可以到达平面上的任何一点。' },
      { line: 5, st: 4, u, v, p, q, w, out: 1, note: '输出 ' + vs(w) + '。试试让 w 落在 (0, 3)：需要 a = 1、b = 2。' }];
  },
  vars: f => [['$au$', vs(f.p)], ['$bv$', vs(f.q)], ['$w$', f.st >= 4 ? vs(f.w) : '—']],
  doc: { '$au$': '把 $u$ 的每个分量乘 $a$', '$bv$': '把 $v$ 的每个分量乘 $b$', '$w$': '线性组合 $au+bv$ 的结果' },
  fig: { title: '平面上的线性组合', hint: '首尾相接：先走 a·u，再走 b·v。', draw(f) {
    const P = plane(10, 6, 300, 7); let s = P.open();
    s += P.arrow([0, 0], f.u, 0, 'lv0') + P.arrow([0, 0], f.v, 0, 'lv0');
    if (f.st >= 2) s += P.arrow([0, 0], f.p, 1, 'lv1');
    if (f.st >= 3) s += P.arrow(f.p, [f.p[0] + f.q[0], f.p[1] + f.q[1]], 2, 'lv2');
    if (f.st >= 4) s += P.arrow([0, 0], f.w, 3, 'lv3') + P.dot(f.w, 'hot');
    s += P.label(f.u, 'u') + P.label(f.v, 'v', '', -14);
    s += P.close();
    s += tx(320, 30, 'u = (2, 1)', 'fl', 'start') + tx(320, 48, 'v = (−1, 1)', 'fl', 'start');
    if (f.st >= 4) s += tx(320, 80, 'w = ' + vs(f.w), 'fbest', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 2 课：高斯消元 ---------- */
const SYS = {
  unique: [[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]],
  none: [[1, 1, 1, 2], [1, 2, 3, 4], [2, 3, 4, 7]],
  many: [[1, 1, 1, 2], [1, 2, 3, 4], [2, 3, 4, 6]]
};
D.push({
  id: 'elim', stage: 1, tab: '高斯消元', title: '一列一列地造出 0', cfg: { sys: 'unique' },
  ctl: [{ k: 'sys', label: '方程组', type: 'select', opts: [['unique', '第 2 课的例子（唯一解）'], ['none', '有矛盾方程（无解）'], ['many', '有多余方程（无穷多解）']] }],
  prob: { d: '把方程组写成增广矩阵，然后从第 1 列开始：在这一列选一个非零的主元，用“某行减去主元行的 k 倍”把它下面的数都消成 0，再处理下一列。消元结束后看最后一行，就知道方程组是唯一解、无解还是无穷多解。', look: '黄色格子是当前的主元，红色是正在被消元的那一行，绿色是已经消成 0 的位置。竖线右边是常数列。' },
  code: () => ['对第 $c$ 列（$c=1,2,3$）：', '① 在第 $c$ 行及以下找一个非零数作主元', '　找不到：这一列没有主元，跳到下一列', '　主元不在第 $c$ 行：交换两行', '② 对主元下面的每一行 $r$：', '　$k=a_{rc}\\,/\\,a_{cc}$', '　$r_r\\leftarrow r_r-k\\,r_c$', '消元结束：看最后一行判断解的情况'], lang: 'math',
  build(c) {
    let M = F(SYS[c.sys]); const n = 3, Fr = [];
    const push = (line, extra) => Fr.push(Object.assign({ line, M: cp(M), c: -1, r: -1, k: '—', piv: -1 }, extra));
    push(0, { note: '增广矩阵：每一行是一个方程，竖线右边是常数。从第 1 列开始。' });
    let pr = 0;
    for (let col = 0; col < n && pr < n; col++) {
      let p = -1; for (let r = pr; r < n; r++) if (M[r][col].n !== 0) { p = r; break; }
      if (p < 0) { push(2, { c: col, note: '第 ' + (col + 1) + ' 列从第 ' + (pr + 1) + ' 行往下全是 0，找不到主元，跳过这一列。对应的未知数将是自由未知数。' }); continue; }
      if (p !== pr) { [M[pr], M[p]] = [M[p], M[pr]]; push(3, { c: col, piv: pr, note: '第 ' + (pr + 1) + ' 行这一列是 0，和第 ' + (p + 1) + ' 行交换。' }); }
      else push(1, { c: col, piv: pr, note: '第 ' + (col + 1) + ' 列的主元是 ' + fs(M[pr][col]) + '（第 ' + (pr + 1) + ' 行）。' });
      for (let r = pr + 1; r < n; r++) {
        if (M[r][col].n === 0) continue;
        const k = fdiv(M[r][col], M[pr][col]);
        push(5, { c: col, piv: pr, r, k: fs(k), note: '第 ' + (r + 1) + ' 行这一列是 ' + M$(ft(M[r][col])) + '，倍数 ' + M$('k=' + fp(M[r][col]) + '\\div' + fp(M[pr][col]) + '=' + ft(k)) + '。' });
        M[r] = M[r].map((a, j) => fsub(a, fmul(k, M[pr][j])));
        push(6, { c: col, piv: pr, r, k: fs(k), done: 1, note: M$('r_' + (r + 1) + '-' + fp(k) + 'r_' + (pr + 1)) + '：第 ' + (r + 1) + ' 行减去第 ' + (pr + 1) + ' 行的 ' + M$(ft(k)) + ' 倍，这一列变成 0。' });
      }
      pr++;
    }
    const last = M[n - 1], allz = last.slice(0, n).every(x => x.n === 0);
    const verdict = !allz ? '唯一解' : last[n].n !== 0 ? '无解' : '无穷多解';
    push(7, { end: verdict, note: verdict === '唯一解' ? '每一列都有主元，化成了行阶梯形。从最后一行开始回代：$z=-1$，$y=3$，$x=2$。' : verdict === '无解' ? '最后一行是 ' + M$('(0,\\,0,\\,0\;\\vert\;' + ft(last[n]) + ')') + '，也就是 ' + M$('0=' + ft(last[n])) + '，矛盾，方程组无解。' : '最后一行全是 0（原来的第 3 个方程是前两个的和，是多余的）。只有 2 个主元、3 个未知数，$z$ 可以任意取，有无穷多个解。' });
    return Fr;
  },
  vars: f => [['当前列 $c$', f.c >= 0 ? f.c + 1 : '—'], ['被消的行 $r$', f.r >= 0 ? f.r + 1 : '—'], ['倍数 $k$', f.k], ['结论', f.end || '消元中']],
  doc: { '当前列 $c$': '正在处理第几列（从 1 数）', '被消的行 $r$': '正在把这一行的第 $c$ 列消成 0', '倍数 $k$': '要减去主元行的几倍', '结论': '消元结束后由最后一行判断' },
  fig: { title: '增广矩阵', hint: '每一步只改动一整行，等号两边一起变。', draw(f) {
    const cls = (i, j) => j === f.c && i === f.piv ? 'cmpc' : i === f.r ? (f.done && j === f.c ? 'ok' : 'hot') : '';
    let s = mat(20, 30, f.M, { bar: 3, cls, w: 52 }) + tx(20, 18, '[ A │ b ]', 'cname', 'start');
    ['x', 'y', 'z', 'b'].forEach((t, j) => { s += tx(20 + j * 52 + (j === 3 ? 10 : 0) + 26, 130, t, 'fl'); });
    if (f.end) s += tx(250, 70, f.end, 'fbest', 'start');
    return SV(330, 140, s);
  } }
});

/* ---------- 第 3 课：矩阵乘法 ---------- */
const MM = {
  sq: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]],
  sw: [[[5, 6], [7, 8]], [[1, 2], [3, 4]]],
  rect: [[[1, 0, 2], [-1, 3, 1]], [[3, 1], [2, 1], [1, 0]]]
};
D.push({
  id: 'matmul', stage: 2, tab: '矩阵乘法', title: '每一格都是“行 · 列”', cfg: { ex: 'sq' },
  ctl: [{ k: 'ex', label: '例子', type: 'select', opts: [['sq', 'AB（第 3 课的例子）'], ['sw', 'BA（交换顺序）'], ['rect', '2×3 乘 3×2']] }],
  prob: { d: 'AB 第 i 行第 j 列的数，等于 A 的第 i 行和 B 的第 j 列做点积：对应位置相乘再相加。一格一格地算，看看结果有几行几列；再选“交换顺序”，比较 AB 和 BA。', look: '红色是 A 中参与计算的那一行，蓝色是 B 中的那一列，黄色是结果里正在填的格子。' },
  code: c => { const [A, B] = MM[c.ex]; return ['$A$ 是 $' + A.length + '\\times' + A[0].length + '$，$B$ 是 $' + B.length + '\\times' + B[0].length + '$：中间相同，可以相乘', '$C=AB$ 是 $' + A.length + '\\times' + B[0].length + '$ 矩阵，先空着', '对 $C$ 的每一行 $i$：', '　对每一列 $j$：', '　　$c_{ij}=\\sum_k a_{ik}b_{kj}$', '$C$ 填满了，就是 $AB$']; }, lang: 'math',
  build(c) {
    const [A, B] = MM[c.ex], m = A.length, n = A[0].length, p = B[0].length, C = A.map(() => Array(p).fill(''));
    const Fr = [{ line: 0, i: -1, j: -1, C: C.map(r => r.slice()), expr: '—', note: M$('A') + ' 是 ' + M$(m + '\\times' + n) + '，' + M$('B') + ' 是 ' + M$(n + '\\times' + p) + '。中间的 ' + n + ' 相同，可以相乘，结果是 ' + M$(m + '\\times' + p) + '。' }];
    Fr.push({ line: 1, i: -1, j: -1, C: C.map(r => r.slice()), expr: '—', note: '先准备一个 ' + M$(m + '\\times' + p) + ' 的结果矩阵 $C$。' });
    for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) {
      let sum = 0; const parts = []; for (let k = 0; k < n; k++) { sum += A[i][k] * B[k][j]; parts.push(A[i][k] + '×' + (B[k][j] < 0 ? '(' + B[k][j] + ')' : B[k][j])); }
      C[i][j] = sum;
      Fr.push({ line: 4, i, j, C: C.map(r => r.slice()), expr: parts.join(' + ') + ' = ' + sum, note: M$('c_{' + (i + 1) + (j + 1) + '}') + '：$A$ 的第 ' + (i + 1) + ' 行 $\\cdot$ $B$ 的第 ' + (j + 1) + ' 列 ' + M$('=' + parts.map(t => t.replace('×', '\\times ')).join('+') + '=' + sum) + '。' });
    }
    Fr.push({ line: 5, i: -1, j: -1, C: C.map(r => r.slice()), expr: '—', note: c.ex === 'sw' ? '$BA=\\begin{bmatrix}23&34\\\\31&46\\end{bmatrix}$，而 $AB=\\begin{bmatrix}19&22\\\\43&50\\end{bmatrix}$。交换顺序，结果完全不同：矩阵乘法不满足交换律。' : c.ex === 'rect' ? '$2\\times3$ 乘 $3\\times2$ 得到 $2\\times2$。反过来 $BA$ 是 $3\\times2$ 乘 $2\\times3$，会得到 $3\\times3$，尺寸都不一样。' : '算完了。选“交换顺序”看看 $BA$ 是什么。' });
    return Fr;
  },
  vars: f => [['$i$', f.i >= 0 ? f.i + 1 : '—'], ['$j$', f.j >= 0 ? f.j + 1 : '—'], ['这一格的算式', f.expr]],
  doc: { '$i$': '结果的第几行（从 1 数），也是 $A$ 的第几行', '$j$': '结果的第几列，也是 $B$ 的第几列', '这一格的算式': '行与列对应相乘再相加' },
  fig: { title: 'A × B = C', hint: '行乘列：左边取一行，上面取一列。', draw(f, c) {
    const [A, B] = MM[c.ex], w = 40, n = A[0].length, m = A.length, p = B[0].length;
    const ax = 10, by = 24, ay = by + n * 28 + 14, bx = ax + n * w + 34, cx = bx + p * w + 34;
    let s = mat(ax, ay, A, { w, name: 'A', cls: (i) => i === f.i ? 'hot' : '' });
    s += mat(bx, by, B, { w, name: 'B', cls: (i, j) => j === f.j ? 'new' : '' });
    s += mat(cx, ay, f.C, { w, name: 'C = AB', cls: (i, j) => i === f.i && j === f.j ? 'cmpc' : f.C[i][j] !== '' ? 'ok' : '' });
    s += tx(ax + n * w + 17, ay + m * 14 + 5, '×', 'cval') + tx(bx + p * w + 17, ay + m * 14 + 5, '=', 'cval');
    if (f.i >= 0) s += tx(10, ay + m * 28 + 26, f.expr, 'fbest', 'start');
    return SV(Math.max(cx + p * w + 10, 330), ay + m * 28 + 36, s);
  } }
});

/* ---------- 第 4 课：线性变换 ---------- */
function tmat(c) {
  const k = c.k;
  if (c.kind === 'rot') { const t = k * Math.PI / 180; return [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]]; }
  if (c.kind === 'shear') return [[1, k / 30], [0, 1]];
  if (c.kind === 'scale') return [[1 + k / 60, 0], [0, 1]];
  if (c.kind === 'proj') return [[1, 0], [0, 0]];
  return [[0, 1], [1, 0]];
}
D.push({
  id: 'trans', stage: 3, tab: '线性变换', title: '矩阵把整个平面怎么变', cfg: { kind: 'shear', k: 30 },
  ctl: [{ k: 'kind', label: '变换', type: 'select', opts: [['shear', '剪切'], ['rot', '旋转'], ['scale', '横向缩放'], ['proj', '投影到 x 轴'], ['refl', '关于 y = x 反射']] },
    { k: 'k', label: '参数 t', min: -90, max: 90, step: 15 }],
  prob: { d: '矩阵 $A$ 把 $e_1=(1,0)$ 送到它的第 1 列，把 $e_2=(0,1)$ 送到它的第 2 列，平面上其他每个点都按同样的比例跟着走。所以只要看两列，就知道整个平面被怎样拉伸、旋转或压扁。滑块参数 $t$ 的含义：旋转时是角度（度）；剪切时剪切系数是 $t/30$；横向缩放时倍数是 $1+t/60$；投影和反射不受它影响。', look: '浅色网格是原来的平面，蓝绿色网格是变换后的平面。红色、蓝色箭头是 $e_1$、$e_2$ 的像，绿色区域是单位正方形变成的样子。' },
  code: c => { const A = tmat(c), p = [A[0][0] + 2 * A[0][1], A[1][0] + 2 * A[1][1]]; return ['$A=\\begin{bmatrix}' + n2(A[0][0]) + '&' + n2(A[0][1]) + '\\\\' + n2(A[1][0]) + '&' + n2(A[1][1]) + '\\end{bmatrix}$', '$Ae_1=' + vs([A[0][0], A[1][0]]) + '$（第 1 列）', '$Ae_2=' + vs([A[0][1], A[1][1]]) + '$（第 2 列）', '单位正方形 → 以这两列为边的平行四边形', '$A(1,2)=1\\cdot' + vs([A[0][0], A[1][0]]) + '+2\\cdot' + vs([A[0][1], A[1][1]]) + '=' + vs(p) + '$']; }, lang: 'math',
  build(c) {
    const A = tmat(c), e1 = mv(A, [1, 0]), e2 = mv(A, [0, 1]), p = mv(A, [1, 2]), d = det2(A);
    return [
      { line: 0, st: 0, A, e1, e2, p, d, note: '原来的平面：网格是正方形，e1、e2 是两条坐标轴上的单位向量。' },
      { line: 1, st: 1, A, e1, e2, p, d, note: '$e_1=(1,0)$ 被送到 ' + M$(vs(e1)) + '，正好是 $A$ 的第 1 列。' },
      { line: 2, st: 2, A, e1, e2, p, d, note: '$e_2=(0,1)$ 被送到 ' + M$(vs(e2)) + '，正好是 $A$ 的第 2 列。' },
      { line: 3, st: 3, A, e1, e2, p, d, note: '整张网格跟着变：仍然是平行、等距的直线，原点不动。单位正方形变成了以两列为边的平行四边形' + (Math.abs(d) < 1e-9 ? '——这里被压扁成了一条线段。' : '。') },
      { line: 4, st: 4, A, e1, e2, p, d, note: '点 $(1,2)$ 被送到 ' + M$('1\\cdot' + vs(e1) + '+2\\cdot' + vs(e2) + '=' + vs(p)) + '。“坐标不变，换了一套基向量”就是线性变换。' }];
  },
  vars: f => [['$A$ 的第 1 列', vs(f.e1)], ['$A$ 的第 2 列', vs(f.e2)], ['$(1,2)$ 的像', f.st >= 4 ? vs(f.p) : '—'], ['$\\det A$', n2(f.d)]],
  doc: { '$A$ 的第 1 列': '$e_1=(1,0)$ 变换后的位置', '$A$ 的第 2 列': '$e_2=(0,1)$ 变换后的位置', '$(1,2)$ 的像': '一个普通点变换后的位置', '$\\det A$': '面积放大的倍数（第 5 课）' },
  fig: { title: '变换前后的网格', hint: '只看 e1、e2 去了哪里，就知道整个平面怎么变。', draw(f) {
    const P = plane(10, 6, 300, 3.5); let s = P.open();
    if (f.st >= 3) for (let i = -6; i <= 6; i++) { s += P.line(mv(f.A, [i, -6]), mv(f.A, [i, 6]), 'lgt') + P.line(mv(f.A, [-6, i]), mv(f.A, [6, i]), 'lgt'); }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
    s += P.poly(f.st >= 3 ? sq.map(q => mv(f.A, q)) : sq, 'lpoly');
    s += P.arrow([0, 0], f.st >= 1 ? f.e1 : [1, 0], 1, 'lv1') + P.arrow([0, 0], f.st >= 2 ? f.e2 : [0, 1], 2, 'lv2');
    if (f.st >= 4) s += P.dot(f.p, 'hot');
    s += P.close();
    s += tx(320, 30, 'A =', 'cname', 'start') + mat(320, 40, f.A.map(r => r.map(n2)), { w: 52 });
    if (f.st >= 4) s += tx(320, 130, '红点：(1, 2) 的像', 'fl', 'start') + tx(320, 150, vs(f.p), 'fbest', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 5 课：行列式 ---------- */
D.push({
  id: 'det', stage: 4, tab: '行列式 = 面积', title: '两列张成的平行四边形', cfg: { a: 2, b: 1, c: 0.5, d: 1.5 },
  ctl: [{ k: 'a', label: 'a（第 1 行第 1 列）', min: -3, max: 3, step: 0.5 }, { k: 'b', label: 'b（第 1 行第 2 列）', min: -3, max: 3, step: 0.5 }, { k: 'c', label: 'c（第 2 行第 1 列）', min: -3, max: 3, step: 0.5 }, { k: 'd', label: 'd（第 2 行第 2 列）', min: -3, max: 3, step: 0.5 }],
  prob: { d: '矩阵 $\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}$ 的两列是 $u=(a,c)$ 和 $v=(b,d)$。单位正方形被变成以 $u$、$v$ 为邻边的平行四边形，它的有向面积就是行列式 $ad-bc$。拖动四个数：让 $u$、$v$ 共线，面积变成 0；把 $u$、$v$ 的前后顺序“转反”，面积变成负数。', look: '红色是第 1 列 $u$，蓝色是第 2 列 $v$。绿色区域面积为正；变成红色表示行列式为负（图形翻面了）。' },
  code: c => ['$A=\\begin{bmatrix}' + n2(c.a) + '&' + n2(c.b) + '\\\\' + n2(c.c) + '&' + n2(c.d) + '\\end{bmatrix}$', '$u=(' + n2(c.a) + ',' + n2(c.c) + ')$，$v=(' + n2(c.b) + ',' + n2(c.d) + ')$', '$\\det A=ad-bc=' + n2(c.a * c.d) + '-' + (c.b * c.c < 0 ? '(' + n2(c.b * c.c) + ')' : n2(c.b * c.c)) + '=' + n2(c.a * c.d - c.b * c.c) + '$', '$\\lvert\\det A\\rvert$ 是面积倍数，符号表示是否翻面'], lang: 'math',
  build(c) {
    const u = [c.a, c.c], v = [c.b, c.d], ad = c.a * c.d, bc = c.b * c.c, dt = ad - bc;
    const m = Math.abs(dt) < 1e-9 ? '行列式为 0：$u$ 和 $v$ 共线，平行四边形被压扁成线段，整个平面被压成一条直线。这个矩阵不可逆。' : dt < 0 ? '行列式为负：面积是 ' + n2(-dt) + '，负号表示图形翻了个面（从 $u$ 转到 $v$ 是顺时针方向）。' : '行列式为正：单位正方形的面积 1 被放大到 ' + n2(dt) + '，方向没有翻转。';
    return [
      { line: 0, st: 0, u, v, ad, bc, dt, note: '矩阵 $A$ 的四个数。' },
      { line: 1, st: 1, u, v, ad, bc, dt, note: '两列是 ' + M$('u=' + vs(u)) + '，' + M$('v=' + vs(v)) + '，它们是单位正方形两条边的像。' },
      { line: 2, st: 2, u, v, ad, bc, dt, note: M$('ad-bc=' + n2(c.a) + '\\times' + ng(c.d) + '-' + ng(c.b) + '\\times' + ng(c.c) + '=' + n2(ad) + '-' + ng(bc) + '=' + n2(dt)) + '。' },
      { line: 3, st: 3, u, v, ad, bc, dt, note: m }];
  },
  vars: f => [['第 1 列 $u$', vs(f.u)], ['第 2 列 $v$', vs(f.v)], ['$ad$', n2(f.ad)], ['$bc$', n2(f.bc)], ['$\\det A$', f.st >= 2 ? n2(f.dt) : '—']],
  doc: { '第 1 列 $u$': '$e_1$ 的像', '第 2 列 $v$': '$e_2$ 的像', '$ad$': '主对角线两数之积', '$bc$': '副对角线两数之积', '$\\det A$': '有向面积 $ad-bc$' },
  fig: { title: '有向面积', hint: '行列式 = 平行四边形的面积，带正负号。', draw(f) {
    const P = plane(10, 6, 300, 6.5); let s = P.open();
    if (f.st >= 1) { const w = [f.u[0] + f.v[0], f.u[1] + f.v[1]]; s += P.poly([[0, 0], f.u, w, f.v], 'lpoly' + (f.dt < -1e-9 ? ' neg' : '')); }
    s += P.arrow([0, 0], f.u, 1, 'lv1') + P.arrow([0, 0], f.v, 2, 'lv2') + P.label(f.u, 'u') + P.label(f.v, 'v');
    s += P.close();
    if (f.st >= 2) s += tx(320, 40, 'det = ' + n2(f.dt), 'fbest', 'start');
    if (f.st >= 3) s += tx(320, 62, Math.abs(f.dt) < 1e-9 ? '被压扁了' : f.dt < 0 ? '翻面' : '方向不变', 'fl', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 6 课：求逆矩阵 ---------- */
const INV = { two: [[2, 1], [5, 3]], three: [[1, 2, 3], [0, 1, 4], [5, 6, 0]], sing: [[1, 2], [2, 4]], half: [[1, 2], [3, 4]] };
D.push({
  id: 'inv', stage: 5, tab: '(A │ I) → (I │ A⁻¹)', title: '用行变换求逆矩阵', cfg: { m: 'two' },
  ctl: [{ k: 'm', label: '矩阵 A', type: 'select', opts: [['two', '[[2, 1], [5, 3]]'], ['half', '[[1, 2], [3, 4]]（逆矩阵有分数）'], ['three', '第 6 课的三阶矩阵'], ['sing', '[[1, 2], [2, 4]]（不可逆）']] }],
  prob: { d: '把 $A$ 和单位矩阵 $I$ 并排写成 $(A\\mid I)$，只用初等行变换把左半边化成 $I$，右半边就变成了 $A^{-1}$。每一列分三步：找主元（必要时换行）→ 主元所在行除以主元 → 把这一列其他行都消成 0。如果某一列找不到主元，$A$ 就不可逆。', look: '黄色是主元，红色是正在变化的那一行。竖线左边逐渐变成单位矩阵，右边逐渐变成逆矩阵。' },
  code: () => ['写出 $(A\\mid I)$', '对第 $c$ 列（$c=1,2,\\dots$）：', '① 主元已经是 1：直接做 ③', '　第 $c$ 行及以下全是 0：$A$ 不可逆，停止', '　主元位置是 0：和下面的行交换', '② $r_c\\leftarrow r_c\\,/\\,a_{cc}$，主元变成 1', '③ 对其余每一行 $r$（上面、下面都要）：', '　$r_r\\leftarrow r_r-a_{rc}\\,r_c$', '左边变成 $I$，右边就是 $A^{-1}$'], lang: 'math',
  build(c) {
    const A = INV[c.m], n = A.length; let M = F(A.map((r, i) => r.concat(A.map((_, j) => +(i === j)))));
    const Fr = [], push = (line, x) => Fr.push(Object.assign({ line, M: cp(M), c: -1, piv: -1, r: -1, op: '—' }, x));
    push(0, { note: '把 A 和单位矩阵并排写在一起，左边 ' + n + ' 列是 A，右边 ' + n + ' 列是 I。' });
    for (let col = 0; col < n; col++) {
      let p = -1; for (let r = col; r < n; r++) if (M[r][col].n !== 0) { p = r; break; }
      if (p < 0) { push(3, { c: col, end: '不可逆', note: '第 ' + (col + 1) + ' 列从第 ' + (col + 1) + ' 行往下全是 0，找不到主元。左边不可能化成单位矩阵，$A$ 不可逆（它的行列式为 0）。' }); return Fr; }
      if (p !== col) { [M[col], M[p]] = [M[p], M[col]]; push(4, { c: col, piv: col, r: col, op: M$('r_' + (col + 1) + '\\leftrightarrow r_' + (p + 1)), note: '主元位置是 0，交换第 ' + (col + 1) + ' 行和第 ' + (p + 1) + ' 行。' }); }
      const pv = M[col][col];
      if (!(pv.n === 1 && pv.d === 1)) { M[col] = M[col].map(x => fdiv(x, pv)); push(5, { c: col, piv: col, r: col, op: M$('r_' + (col + 1) + '\\div' + fp(pv)), note: '第 ' + (col + 1) + ' 行除以主元 ' + M$(ft(pv)) + '，让主元变成 1。' }); }
      else push(2, { c: col, piv: col, op: '—', note: '第 ' + (col + 1) + ' 列的主元已经是 1。' });
      for (let r = 0; r < n; r++) {
        if (r === col || M[r][col].n === 0) continue;
        const k = M[r][col];
        M[r] = M[r].map((a, j) => fsub(a, fmul(k, M[col][j])));
        push(7, { c: col, piv: col, r, op: M$('r_' + (r + 1) + '-' + fp(k) + 'r_' + (col + 1)), note: '第 ' + (r + 1) + ' 行减去第 ' + (col + 1) + ' 行的 ' + M$(ft(k)) + ' 倍，第 ' + (col + 1) + ' 列的这个位置变成 0。' });
      }
    }
    push(8, { end: '可逆', note: '左边已经是单位矩阵，右边就是 $A^{-1}$。可以把它和 $A$ 相乘检查是否等于 $I$。' });
    return Fr;
  },
  vars: f => [['当前列', f.c >= 0 ? f.c + 1 : '—'], ['这一步的行变换', f.op], ['结论', f.end || '进行中']],
  doc: { '当前列': '正在把第几列化成单位矩阵的样子', '这一步的行变换': '$r_1$ 表示第 1 行；$r_2-3r_1$ 表示第 2 行减去第 1 行的 3 倍', '结论': '能否把左边化成 $I$' },
  fig: { title: '(A │ I)', hint: '左边变成 I 的同时，右边变成 A⁻¹。', draw(f) {
    const n = f.M.length, w = n === 3 ? 46 : 54;
    let s = mat(10, 28, f.M, { bar: n, w, cls: (i, j) => i === f.piv && j === f.c ? 'cmpc' : i === f.r ? 'hot' : '' });
    s += tx(10 + n * w / 2, 18, 'A → I', 'cname') + tx(20 + n * w * 1.5, 18, 'I → A⁻¹', 'cname');
    if (f.end) s += tx(10, 28 + n * 28 + 24, f.end === '可逆' ? '右半边就是 A⁻¹' : 'A 不可逆', 'fbest', 'start');
    return SV(Math.max(2 * n * w + 30, 300), 28 + n * 28 + 34, s);
  } }
});

/* ---------- 第 7 课：秩与极大无关组 ---------- */
const VS = {
  ex: [[1, 2, -1], [2, 4, -2], [0, 1, 1], [1, 4, 1]],
  ind: [[1, 0, 1], [2, 1, 0], [0, 1, 1]],
  dep: [[1, 2], [2, 1], [3, 3]]
};
D.push({
  id: 'rank', stage: 6, tab: '秩与极大无关组', title: '主元所在的列就是答案', cfg: { set: 'ex' },
  ctl: [{ k: 'set', label: '向量组', type: 'select', opts: [['ex', '第 7 课的 a1 ~ a4'], ['ind', '三个线性无关的三维向量'], ['dep', '平面上的三个向量']] }],
  prob: { d: '把向量作为列排成矩阵，只做初等行变换化成行最简形。有主元的列对应的原向量组成一个极大无关组，主元个数就是秩；没有主元的列，可以从最简形里直接读出它怎样用主元列表示。', look: '每一列上方标着它是哪个向量。黄色是主元，有主元的列标成绿色。' },
  code: () => ['把 $a_1,a_2,\\dots$ 作为列排成矩阵', '当前行从第 1 行开始', '对每一列 $c$：', '　在当前行及以下找一个非零数', '　　找不到：没有主元，$a_c$ 能被前面的列表示', '　　需要时交换两行', '　　主元所在行除以主元，主元变成 1', '　　这一列其余各行都消成 0', '　　（只用行变换，列之间的关系不变）', '　　记下主元列 $a_c$，当前行下移一行', '秩 $=$ 主元个数；主元列 $=$ 极大无关组'], lang: 'math',
  build(c) {
    const vec = VS[c.set], m = vec.length, n = vec[0].length;
    let A = F(vec[0].map((_, i) => vec.map(v => v[i])));
    const Fr = [], piv = [], push = (line, x) => Fr.push(Object.assign({ line, A: cp(A), c: -1, rr: -1, piv: piv.slice() }, x));
    push(0, { note: '把 ' + m + ' 个 ' + n + ' 维向量作为列，排成 ' + M$(n + '\\times' + m) + ' 的矩阵。' });
    let r = 0;
    for (let col = 0; col < m && r < n; col++) {
      let p = -1; for (let i = r; i < n; i++) if (A[i][col].n !== 0) { p = i; break; }
      if (p < 0) { push(4, { c: col, note: '第 ' + (col + 1) + ' 列在第 ' + (r + 1) + ' 行及以下全是 0，没有主元：$a_' + (col + 1) + '$ 可以用前面的主元列表示。' }); continue; }
      if (p !== r) [A[r], A[p]] = [A[p], A[r]];
      const pv = A[r][col]; A[r] = A[r].map(x => fdiv(x, pv));
      for (let i = 0; i < n; i++) { if (i === r || A[i][col].n === 0) continue; const k = A[i][col]; A[i] = A[i].map((a, j) => fsub(a, fmul(k, A[r][j]))); }
      piv.push(col);
      push(9, { c: col, rr: r, note: '第 ' + (col + 1) + ' 列有主元（第 ' + (r + 1) + ' 行）。化成 1，并把这一列其他行都消成 0。$a_' + (col + 1) + '$ 进入极大无关组。' });
      r++;
    }
    for (let col = 0; col < m; col++) if (!piv.includes(col) && !Fr.some(f => f.c === col && f.line === 4)) push(4, { c: col, note: '第 ' + (col + 1) + ' 列没有主元（主元已经用完了所有行）：$a_' + (col + 1) + '$ 可以用主元列表示。' });
    const rel = []; for (let col = 0; col < m; col++) if (!piv.includes(col)) rel.push('a' + (col + 1) + ' = ' + piv.map((pc, i) => fs(A[i][col]) + '·a' + (pc + 1)).join(' + '));
    const relM = []; for (let col = 0; col < m; col++) if (!piv.includes(col)) relM.push(M$('a_' + (col + 1) + '=' + piv.map((pc, i) => fp(A[i][col]) + 'a_' + (pc + 1)).join('+')));
    push(10, { end: 1, rel, note: '秩 ' + M$('=' + piv.length) + '，极大无关组是 ' + M$('\\{' + piv.map(p => 'a_' + (p + 1)).join(',') + '\\}') + '。' + (rel.length ? '从最简形读出：' + relM.join('；') + '。' : '每一列都有主元，向量组线性无关。') });
    return Fr;
  },
  vars: f => [['当前列', f.c >= 0 ? f.c + 1 : '—'], ['已找到的主元列', f.piv.length ? f.piv.map(p => '$a_' + (p + 1) + '$').join('，') : '—'], ['秩', f.end ? f.piv.length : '—']],
  doc: { '当前列': '正在检查哪个向量', '已找到的主元列': '目前确定在极大无关组里的向量', '秩': '主元的个数' },
  fig: { title: '向量组排成的矩阵', hint: '行变换不改变各列之间的关系。', draw(f) {
    const m = f.A[0].length, n = f.A.length, w = 50;
    let s = '';
    for (let j = 0; j < m; j++) s += tx(10 + j * w + w / 2, 20, 'a' + (j + 1), f.piv.includes(j) ? 'fbest' : 'cname');
    s += mat(10, 28, f.A, { w, cls: (i, j) => j === f.c && i === f.rr ? 'cmpc' : f.piv.includes(j) ? 'ok' : j === f.c ? 'hot' : '' });
    (f.rel || []).forEach((t, k) => { s += tx(10, 28 + n * 28 + 22 + k * 18, t, 'fl', 'start'); });
    return SV(Math.max(m * w + 20, 300), 28 + n * 28 + 24 + (f.rel || []).length * 18, s);
  } }
});

/* ---------- 第 8 课：解的结构 ---------- */
D.push({
  id: 'sol', stage: 7, tab: '特解 + 齐次通解', title: '把一条直线平移过去', cfg: { c: 2 },
  ctl: [{ k: 'c', label: '方程 x + 2y = c 中的 c', min: -3, max: 3, step: 1 }],
  prob: { d: '一个方程 $x+2y=c$、两个未知数，$R(A)=1$，有 $2-1=1$ 个自由未知数。齐次方程 $x+2y=0$ 的解是一条过原点的直线，方向是 $\\xi=(-2,1)$；取 $y=0$ 得到一个特解 $\\eta=(c,0)$。通解 $x=\\eta+k\\xi$ 就是把那条直线平移到经过 $\\eta$。', look: '灰色直线是齐次方程的解，红色直线是非齐次方程的解。黑点沿红线移动，每一步 $k$ 增加 1，代入后都等于 $c$。' },
  code: c => ['方程 $x+2y=' + c.c + '$（1 个方程，2 个未知数）', '齐次：$x+2y=0$，令 $y=1$，$\\xi=(-2,1)$', '特解：令 $y=0$，$\\eta=(' + c.c + ',0)$', '取 $k=-2,-1,0,1,2$：', '　$x=\\eta+k\\xi=(' + c.c + '-2k,\\ k)$', '　代入：$(' + c.c + '-2k)+2k=' + c.c + '$，每个都是解'], lang: 'math',
  build(c) {
    const xi = [-2, 1], eta = [c.c, 0], Fr = [];
    Fr.push({ line: 0, st: 0, k: null, x: null, note: '方程 ' + M$('x+2y=' + c.c) + '。未知数 2 个，系数矩阵的秩是 1，所以有 1 个自由未知数，解有无穷多个。' });
    Fr.push({ line: 1, st: 1, k: null, x: null, note: '先解齐次方程 $x+2y=0$：令 $y=1$，得 $x=-2$，基础解系 $\\xi=(-2,1)$。它的所有倍数构成一条过原点的直线。' });
    Fr.push({ line: 2, st: 2, k: null, x: null, note: '再找一个特解：令 $y=0$，得 ' + M$('x=' + c.c) + '，' + M$('\\eta=(' + c.c + ',0)') + '。' });
    [-2, -1, 0, 1, 2].forEach(k => { const x = [eta[0] + k * xi[0], eta[1] + k * xi[1]]; Fr.push({ line: 4, st: 3, k, x, note: M$('k=' + k) + '：' + M$('x=\\eta' + (k < 0 ? '' : '+') + k + '\\xi=' + vs(x)) + '，代入 ' + M$(x[0] + '+2\\times' + ng(x[1]) + '=' + (x[0] + 2 * x[1])) + '。' }); });
    Fr.push({ line: 5, st: 3, k: 2, x: [eta[0] - 4, 2], end: 1, note: c.c === 0 ? '$c=0$ 时方程本身就是齐次的，两条直线重合，特解可以取 $\\eta=0$。' : '所有解组成的红线和灰线平行：非齐次的解集 $=$ 齐次的解集平移 $\\eta$。改变 $c$，红线跟着平移，方向不变。' });
    return Fr;
  },
  vars: f => [['$k$', f.k == null ? '—' : f.k], ['$x$', f.x ? vs(f.x) : '—'], ['代入左边', f.x ? f.x[0] + 2 * f.x[1] : '—']],
  doc: { '$k$': '通解里的任意常数', '$x$': '对应的解 $\\eta+k\\xi$', '代入左边': '$x+2y$ 的值，应该总等于 $c$' },
  fig: { title: '解集的几何形状', hint: '齐次：过原点；非齐次：平移到经过 η。', draw(f, c) {
    const P = plane(10, 6, 300, 5.5); let s = P.open();
    if (f.st >= 1) s += P.line([-12, 6], [12, -6], 'lnull') + P.arrow([0, 0], [-2, 1], 0, 'lv0') + P.label([-2, 1], 'ξ', '', -16);
    if (f.st >= 2) s += P.dot([c.c, 0], 'hot') + P.label([c.c, 0], 'η', '', 6, 16);
    if (f.st >= 3) s += P.line([c.c - 12, 6], [c.c + 12, -6], 'lsol');
    if (f.x) s += P.arrow([c.c, 0], f.x, 3, 'lv3') + P.dot(f.x, '');
    s += P.close();
    s += tx(320, 30, '灰线：x + 2y = 0', 'fl', 'start') + tx(320, 48, '红线：x + 2y = ' + c.c, 'fl', 'start');
    if (f.x) s += tx(320, 80, 'x = ' + vs(f.x), 'fbest', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 9 课：基与坐标 ---------- */
const BAS = { std: [[1, 0], [0, 1]], lec: [[1, 1], [1, -1]], skew: [[2, 1], [1, 2]] };
D.push({
  id: 'coord', stage: 8, tab: '换一组基', title: '同一个点，不同的坐标', cfg: { b: 'lec', px: 4, py: 2 },
  ctl: [{ k: 'b', label: '基', type: 'select', opts: [['std', '标准基 e1、e2'], ['lec', 'b1 = (1, 1)，b2 = (1, −1)'], ['skew', 'b1 = (2, 1)，b2 = (1, 2)']] }, { k: 'px', label: '点 p 的 x', min: -4, max: 4 }, { k: 'py', label: '点 p 的 y', min: -4, max: 4 }],
  prob: { d: '点 $p$ 在基 $b_1,b_2$ 下的坐标 $(c_1,c_2)$，意思是“沿 $b_1$ 走 $c_1$ 倍，再沿 $b_2$ 走 $c_2$ 倍，正好到 $p$”。求它就是解方程组 $Bc=p$（$B$ 的两列是 $b_1$、$b_2$）。换一组基，同一个点的坐标就变了。', look: '蓝绿色斜网格是新基画出的“坐标纸”。红色是 $c_1b_1$，蓝色是接在后面的 $c_2b_2$，终点就是 $p$。' },
  code: c => { const B = BAS[c.b]; return ['$b_1=(' + B[0].join(',') + ')$，$b_2=(' + B[1].join(',') + ')$', '$B=(b_1,b_2)$：两个基向量作为列', '$p=(' + c.px + ',' + c.py + ')$', '解 $c_1b_1+c_2b_2=p$（即 $Bc=p$）', '检查：$c_1b_1+c_2b_2$ 应该等于 $p$']; }, lang: 'math',
  build(c) {
    const [b1, b2] = BAS[c.b], p = [c.px, c.py], dt = b1[0] * b2[1] - b2[0] * b1[1];
    const c1 = (p[0] * b2[1] - b2[0] * p[1]) / dt, c2 = (b1[0] * p[1] - p[0] * b1[1]) / dt, s1 = [c1 * b1[0], c1 * b1[1]];
    const o = { b1, b2, p, c1, c2, s1 };
    return [
      Object.assign({ line: 0, st: 0, note: '新基 ' + M$('b_1=' + vs(b1)) + '，' + M$('b_2=' + vs(b2)) + '。它们不共线，可以当作一套新的“坐标轴”。' }, o),
      Object.assign({ line: 2, st: 1, note: '点 ' + M$('p=' + vs(p)) + '（这是它在标准基下的坐标）。' }, o),
      Object.assign({ line: 3, st: 2, note: '解 $Bc=p$：' + M$('c_1=' + n2(c1)) + '，' + M$('c_2=' + n2(c2)) + '。这就是 $p$ 在新基下的坐标。' }, o),
      Object.assign({ line: 4, st: 3, note: '验证：先沿 $b_1$ 走 ' + M$(n2(c1)) + ' 倍到 ' + M$(vs(s1)) + '，再沿 $b_2$ 走 ' + M$(n2(c2)) + ' 倍，正好到 $p$。斜网格上数格子也能读出这两个数。' }, o)];
  },
  vars: f => [['$b_1$', vs(f.b1)], ['$b_2$', vs(f.b2)], ['$p$', vs(f.p)], ['新坐标 $(c_1,c_2)$', f.st >= 2 ? '(' + n2(f.c1) + ', ' + n2(f.c2) + ')' : '—']],
  doc: { '$b_1$': '新基的第 1 个向量', '$b_2$': '新基的第 2 个向量', '$p$': '要表示的点（标准坐标）', '新坐标 $(c_1,c_2)$': '满足 $c_1b_1+c_2b_2=p$ 的系数' },
  fig: { title: '新基下的坐标纸', hint: '坐标 = 沿每个基向量走几步。', draw(f) {
    const P = plane(10, 6, 300, 5.5); let s = P.open();
    for (let i = -8; i <= 8; i++) { s += P.line([i * f.b1[0] - 9 * f.b2[0], i * f.b1[1] - 9 * f.b2[1]], [i * f.b1[0] + 9 * f.b2[0], i * f.b1[1] + 9 * f.b2[1]], 'lgt') + P.line([i * f.b2[0] - 9 * f.b1[0], i * f.b2[1] - 9 * f.b1[1]], [i * f.b2[0] + 9 * f.b1[0], i * f.b2[1] + 9 * f.b1[1]], 'lgt'); }
    s += P.arrow([0, 0], f.b1, 0, 'lv0') + P.arrow([0, 0], f.b2, 0, 'lv0') + P.label(f.b1, 'b1') + P.label(f.b2, 'b2', '', 6, 14);
    if (f.st >= 3) s += P.arrow([0, 0], f.s1, 1, 'lv1') + P.arrow(f.s1, f.p, 2, 'lv2');
    if (f.st >= 1) s += P.dot(f.p, 'hot') + P.label(f.p, 'p');
    s += P.close();
    if (f.st >= 2) s += tx(320, 40, '新坐标', 'fl', 'start') + tx(320, 60, '(' + n2(f.c1) + ', ' + n2(f.c2) + ')', 'fbest', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 10 课：特征向量 ---------- */
const EM = { a: [[4, 1], [2, 3]], sym: [[2, 1], [1, 2]], rot: [[0, -1], [1, 0]], shear: [[1, 1], [0, 1]] };
function eigDirs(A) {
  const tr = A[0][0] + A[1][1], d = det2(A), disc = tr * tr - 4 * d; if (disc < -1e-12) return [];
  const ls = disc < 1e-12 ? [tr / 2] : [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2];
  return ls.map(l => { const v = Math.abs(A[0][1]) > 1e-12 ? [A[0][1], l - A[0][0]] : Math.abs(A[1][0]) > 1e-12 ? [l - A[1][1], A[1][0]] : (Math.abs(A[0][0] - l) < 1e-12 ? [1, 0] : [0, 1]);
    let t = Math.atan2(v[1], v[0]) * 180 / Math.PI; t = ((t % 180) + 180) % 180; return { l, t }; });
}
D.push({
  id: 'eig', stage: 9, tab: '找特征方向', title: '转一圈，找方向不变的向量', cfg: { m: 'a' },
  ctl: [{ k: 'm', label: '矩阵 A', type: 'select', opts: [['a', '[[4, 1], [2, 3]]（第 10 课的例子）'], ['sym', '[[2, 1], [1, 2]]（对称矩阵）'], ['shear', '[[1, 1], [0, 1]]（剪切）'], ['rot', '[[0, −1], [1, 0]]（旋转 90°）']] }],
  prob: { d: '让单位向量 $v$ 从 $0^\\circ$ 转到 $180^\\circ$，每一步都算出 $Av$。大多数方向上，$Av$ 和 $v$ 不在同一条直线上；在某些特殊方向上，$Av$ 正好是 $v$ 的 $\\lambda$ 倍，这就是特征向量，$\\lambda$ 就是特征值。用叉积 $v_1(Av)_2-v_2(Av)_1$ 是否为 0 来判断是否共线。', look: '红色是单位向量 $v$，黑色是 $Av$。浅色曲线是所有 $Av$ 的终点。找到的特征方向画成绿色直线。' },
  code: () => ['让 $\\theta$ 从 $0^\\circ$ 到 $180^\\circ$，每次加 $15^\\circ$：', '　$v=(\\cos\\theta,\\sin\\theta)$', '　算出 $Av$', '　叉积 $v_1(Av)_2-v_2(Av)_1$', '　叉积 $=0\\iff Av\\parallel v\\iff v$ 是特征向量', '　此时 $Av=\\lambda v$，$\\lambda=v\\cdot Av$'], lang: 'math',
  build(c) {
    const A = EM[c.m], E = eigDirs(A), ang = [];
    for (let t = 0; t < 180; t += 15) ang.push(t);
    E.forEach(e => { if (!ang.some(t => Math.abs(t - e.t) < 1e-6)) ang.push(e.t); });
    ang.sort((a, b) => a - b);
    const Fr = [], found = [];
    ang.forEach(t => {
      const r = t * Math.PI / 180, v = [Math.cos(r), Math.sin(r)], Av = mv(A, v), cr = v[0] * Av[1] - v[1] * Av[0], hit = Math.abs(cr) < 1e-9;
      if (hit) found.push(t);
      Fr.push({ line: hit ? 5 : 3, t, v, Av, cr, hit, lam: hit ? Av[0] * v[0] + Av[1] * v[1] : null, found: found.slice(), note: hit ? M$('\\theta=' + n2(t) + '^\\circ') + '：$Av$ 和 $v$ 共线！特征值 ' + M$('\\lambda=' + n2(Av[0] * v[0] + Av[1] * v[1])) + '，特征向量方向 ' + M$(vs(v)) + '。' : M$('\\theta=' + n2(t) + '^\\circ') + '：叉积 ' + M$('=' + n2(cr)) + '，$Av$ 偏离了 v 的方向。' });
    });
    Fr.push({ line: 0, t: null, v: null, Av: null, cr: null, hit: false, lam: null, found: found.slice(), end: 1, note: E.length === 0 ? '转了半圈都没有找到：旋转 $90^\\circ$ 让每个向量都改变方向，这个矩阵没有实特征值（它的特征值是复数 $\\pm i$）。' : E.length === 1 ? '只找到一个特征方向：剪切只有特征值 1，对应的特征向量只有 $x$ 轴这一条线，所以不能对角化。' : '找到两个特征方向，特征值分别是 ' + E.map(e => n2(e.l)).join(' 和 ') + '。' + (c.m === 'sym' ? '对称矩阵的两个特征方向互相垂直。' : '它们不垂直，但仍然可以作为一组基来对角化 $A$。') });
    return Fr;
  },
  vars: f => [['角度 $\\theta$', f.t == null ? '—' : n2(f.t) + '°'], ['$v$', f.v ? vs(f.v) : '—'], ['$Av$', f.Av ? vs(f.Av) : '—'], ['叉积', f.cr == null ? '—' : n2(f.cr)], ['$\\lambda$', f.lam == null ? '—' : n2(f.lam)]],
  doc: { '角度 $\\theta$': '$v$ 与 $x$ 轴正方向的夹角', '$v$': '当前的单位向量', '$Av$': '$v$ 被 $A$ 变换后的向量', '叉积': '$v_1(Av)_2-v_2(Av)_1$，为 0 表示共线', '$\\lambda$': '共线时 $Av=\\lambda v$ 中的倍数' },
  fig: { title: 'v 与 Av', hint: '方向不变的就是特征向量。', draw(f, c) {
    const A = EM[c.m], P = plane(10, 6, 300, 6); let s = P.open();
    const ring = [], trace = []; for (let i = 0; i <= 72; i++) { const r = i * 5 * Math.PI / 180, v = [Math.cos(r), Math.sin(r)]; ring.push(v); trace.push(mv(A, v)); }
    s += P.path(ring, 'lring') + P.path(trace, 'ltrace');
    f.found.forEach(t => { const r = t * Math.PI / 180; s += P.line([-9 * Math.cos(r), -9 * Math.sin(r)], [9 * Math.cos(r), 9 * Math.sin(r)], 'leig'); });
    if (f.v) s += P.arrow([0, 0], f.Av, 3, 'lv3') + P.arrow([0, 0], f.v, 1, 'lv1');
    s += P.close();
    if (f.lam != null) s += tx(320, 40, 'λ = ' + n2(f.lam), 'fbest', 'start');
    s += tx(320, 70, '已找到 ' + f.found.length + ' 个方向', 'fl', 'start');
    return SV(440, 312, s);
  } }
});

/* ---------- 第 11 课：最小二乘 ---------- */
const PTS = { ex: [[0, 1], [1, 3], [2, 4], [3, 4]], noisy: [[0, 0.5], [1, 1.8], [2, 2.2], [3, 3.9], [4, 4.1]], out: [[0, 1], [1, 3], [2, 4], [3, 4], [4, 0]] };
D.push({
  id: 'lsq', stage: 10, tab: '最小二乘拟合', title: '让残差平方和最小', cfg: { d: 'ex' },
  ctl: [{ k: 'd', label: '数据', type: 'select', opts: [['ex', '第 11 课的 4 个点'], ['noisy', '5 个带误差的点'], ['out', '4 个点 + 1 个离群点']] }],
  prob: { d: '这些点不在一条直线上，方程组 $a+bx_i=y_i$ 没有解。先随手试两条直线，算出它们的残差平方和；再用正规方程 $A^{\\mathrm T}A\\,(a,b)^{\\mathrm T}=A^{\\mathrm T}y$ 求出最小二乘解，它的残差平方和比任何其他直线都小。', look: '竖直的红色短线是残差（实际 $y$ 与直线上 $y$ 的差）。右边记录每条候选直线的残差平方和。' },
  code: () => ['$A$ 的第 1 列全是 1，第 2 列是各点的 $x$', '$A^{\\mathrm T}A=\\begin{bmatrix}n&\\sum x\\\\\\sum x&\\sum x^2\\end{bmatrix}$', '$A^{\\mathrm T}y=(\\sum y,\\ \\sum xy)$', '解正规方程 $A^{\\mathrm T}A\\,(a,b)^{\\mathrm T}=A^{\\mathrm T}y$', '残差平方和 $=\\sum_i(y_i-a-bx_i)^2$'], lang: 'math',
  build(c) {
    const P = PTS[c.d], n = P.length, sx = P.reduce((s, p) => s + p[0], 0), sy = P.reduce((s, p) => s + p[1], 0), sxx = P.reduce((s, p) => s + p[0] * p[0], 0), sxy = P.reduce((s, p) => s + p[0] * p[1], 0);
    const sse = (a, b) => P.reduce((s, p) => s + (p[1] - a - b * p[0]) ** 2, 0), Dt = n * sxx - sx * sx;
    const la = (sy * sxx - sx * sxy) / Dt, lb = (n * sxy - sx * sy) / Dt, f0 = P[0], fl = P[n - 1];
    const h = [sy / n, 0], two = [f0[1] - (fl[1] - f0[1]) / (fl[0] - f0[0]) * f0[0], (fl[1] - f0[1]) / (fl[0] - f0[0])];
    const tried = [];
    const fr0 = { line: 0, ab: null, tried: [], ata: '—', aty: '—', note: n + ' 个点，想找直线 $y=a+bx$。方程组有 ' + n + ' 个方程、2 个未知数，一般没有解。' };
    tried.push(['水平线 y = ' + n2(h[0]), sse(...h)]);
    const fr1 = { line: 4, ab: h, tried: tried.slice(), ata: '—', aty: '—', note: '先试一条水平线（$y$ 等于平均值 ' + n2(h[0]) + '），残差平方和 = ' + n2(sse(...h)) + '。' };
    tried.push(['连接首尾两点', sse(...two)]);
    const fr2 = { line: 4, ab: two, tried: tried.slice(), ata: '—', aty: '—', note: '再试连接第一个点和最后一个点的直线，残差平方和 = ' + n2(sse(...two)) + '。' };
    const ata = '\\begin{bmatrix}' + n + '&' + n2(sx) + '\\\\' + n2(sx) + '&' + n2(sxx) + '\\end{bmatrix}', aty = '(' + n2(sy) + ', ' + n2(sxy) + ')';
    const fr3 = { line: 1, ab: null, tried: tried.slice(), ata, aty: '—', note: '$A^{\\mathrm T}A=\\begin{bmatrix}n&\\sum x\\\\\\sum x&\\sum x^2\\end{bmatrix}$ ' + M$('=' + ata) + '。' };
    const fr4 = { line: 2, ab: null, tried: tried.slice(), ata, aty, note: M$('A^{\\mathrm T}y=(\\sum y,\\ \\sum xy)=' + aty) + '。' };
    const fr5 = { line: 3, ab: [la, lb], tried: tried.slice(), ata, aty, best: 1, note: '解正规方程：' + M$('a=' + n2(la)) + '，' + M$('b=' + n2(lb)) + '。这就是最小二乘直线。' };
    tried.push(['最小二乘', sse(la, lb)]);
    const fr6 = { line: 4, ab: [la, lb], tried: tried.slice(), ata, aty, best: 1, note: '残差平方和 = ' + n2(sse(la, lb)) + '，比前面两条都小。' + (c.d === 'out' ? '注意那个离群点把直线拉低了很多：最小二乘对离群点很敏感。' : '') };
    return [fr0, fr1, fr2, fr3, fr4, fr5, fr6];
  },
  vars: f => [['$a$', f.ab ? n2(f.ab[0]) : '—'], ['$b$', f.ab ? n2(f.ab[1]) : '—'], ['$A^{\\mathrm T}A$', f.ata === '—' ? '—' : M$(f.ata)], ['$A^{\\mathrm T}y$', f.aty === '—' ? '—' : M$(f.aty)]],
  doc: { '$a$': '直线的截距', '$b$': '直线的斜率', '$A^{\\mathrm T}A$': '正规方程左边的 $2\\times2$ 矩阵', '$A^{\\mathrm T}y$': '正规方程右边的向量' },
  fig: { title: '数据点与拟合直线', hint: '残差是竖直方向的差。', draw(f, c) {
    const P = PTS[c.d], X = x => 30 + x * 56, Y = y => 220 - y * 36; let s = '<rect class="lbg" x="20" y="10" width="270" height="230"/>';
    for (let i = 0; i <= 4; i++) s += '<line class="lg" x1="' + X(i) + '" y1="10" x2="' + X(i) + '" y2="240"/>' + tx(X(i), 252, i, 'fl');
    for (let j = 0; j <= 5; j++) s += '<line class="lg" x1="20" y1="' + Y(j) + '" x2="290" y2="' + Y(j) + '"/>' + tx(14, Y(j) + 4, j, 'fl', 'end');
    if (f.ab) { const [a, b] = f.ab; P.forEach(p => { s += '<line class="lres" x1="' + X(p[0]) + '" y1="' + Y(p[1]).toFixed(1) + '" x2="' + X(p[0]) + '" y2="' + Y(a + b * p[0]).toFixed(1) + '"/>'; });
      s += '<line class="' + (f.best ? 'lfit' : 'ltry') + '" x1="' + X(-0.2) + '" y1="' + Y(a - 0.2 * b).toFixed(1) + '" x2="' + X(4.6) + '" y2="' + Y(a + 4.6 * b).toFixed(1) + '"/>'; }
    P.forEach(p => { s += '<circle class="lpt" cx="' + X(p[0]) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4.5"/>'; });
    s = '<clipPath id="lsqc"><rect x="20" y="10" width="270" height="230"/></clipPath>' + s.replace(/(<line class="(?:lfit|ltry|lres)")/g, '$1 clip-path="url(#lsqc)"');
    s += tx(305, 26, '残差平方和', 'cname', 'start');
    f.tried.forEach((t, k) => { s += tx(305, 48 + k * 20, t[0] + '：' + n2(t[1]), k === 2 ? 'fbest' : 'fl', 'start'); });
    return SV(440, 262, s);
  } }
});

/* ---------- 第 12 课：二次型 ---------- */
const QM = { pd: [[2, 1], [1, 2]], tilt: [[3, -1], [-1, 2]], ind: [[1, 2], [2, 1]], diag: [[1, 0], [0, 4]] };
function eigSym(A) {
  const a = A[0][0], b = A[0][1], d = A[1][1], m = (a + d) / 2, r = Math.sqrt(((a - d) / 2) ** 2 + b * b), l1 = m - r, l2 = m + r;
  const v = Math.abs(b) > 1e-12 ? [b, l1 - a] : (a <= d ? [1, 0] : [0, 1]), L = Math.hypot(v[0], v[1]), q1 = [v[0] / L, v[1] / L], q2 = [-q1[1], q1[0]];
  return { l1, l2, q1, q2 };
}
function level(A, sgn) {
  const segs = []; let cur = [];
  for (let i = 0; i <= 360; i += 2) { const t = i * Math.PI / 180, d = [Math.cos(t), Math.sin(t)], q = d[0] * (A[0][0] * d[0] + A[0][1] * d[1]) + d[1] * (A[1][0] * d[0] + A[1][1] * d[1]);
    if (q * sgn > 0.02) { const r = 1 / Math.sqrt(q * sgn); cur.push([r * d[0], r * d[1]]); } else if (cur.length) { segs.push(cur); cur = []; } }
  if (cur.length) segs.push(cur); return segs;
}
D.push({
  id: 'quad', stage: 11, tab: '二次型与主轴', title: '转到主轴方向，交叉项消失', cfg: { m: 'pd' },
  ctl: [{ k: 'm', label: '对称矩阵 A', type: 'select', opts: [['pd', '[[2, 1], [1, 2]]（第 12 课的例子）'], ['tilt', '[[3, −1], [−1, 2]]'], ['diag', '[[1, 0], [0, 4]]（已经是标准形）'], ['ind', '[[1, 2], [2, 1]]（不定）']] }],
  prob: { d: '二次型 $f=x^{\\mathrm T}Ax$ 的等值线 $f=1$（不定时再画 $f=-1$）。求出 $A$ 的特征值和单位特征向量，特征向量就是图形的两条主轴。令 $x=Qy$ 把坐标轴转到主轴方向，$f$ 变成只有平方项的标准形 $\\lambda_1u^2+\\lambda_2v^2$。', look: '左图是原坐标，绿色虚线是特征向量方向（主轴）；右图是转到主轴之后的新坐标，图形变成正放的。实线是 $f=1$，虚线是 $f=-1$。' },
  code: c => { const A = QM[c.m]; return ['$A=\\begin{bmatrix}' + A[0].join('&') + '\\\\' + A[1].join('&') + '\\end{bmatrix}$', '解 $\\det(A-\\lambda I)=0$，得 $\\lambda_1\\le\\lambda_2$', '单位特征向量 $q_1\\perp q_2$，排成正交矩阵 $Q$', '令 $x=Qy$：$f=\\lambda_1u^2+\\lambda_2v^2$', '特征值全为正 $\\iff A$ 正定']; }, lang: 'math',
  build(c) {
    const A = QM[c.m], E = eigSym(A), pd = E.l1 > 1e-9, cf = x => n2(x) === '1' ? '' : n2(x), sf = (E.l1 < 0 ? '-' + cf(-E.l1) : cf(E.l1)) + 'u^2' + (E.l2 < 0 ? '-' + cf(-E.l2) : '+' + cf(E.l2)) + 'v^2';
    const o = { E, sf, pd };
    return [
      Object.assign({ line: 0, st: 0, note: M$('f=' + A[0][0] + 'x^2' + (A[0][1] < 0 ? '-' + (-2 * A[0][1]) : '+' + 2 * A[0][1]) + 'xy+' + A[1][1] + 'y^2') + '。' + (A[0][1] ? '有交叉项 $xy$，所以图形是斜着的。' : '没有交叉项，图形本来就是正放的。') }, o),
      Object.assign({ line: 1, st: 1, note: '特征值 ' + M$('\\lambda_1=' + n2(E.l1)) + '，' + M$('\\lambda_2=' + n2(E.l2)) + '（按从小到大排列）。' }, o),
      Object.assign({ line: 2, st: 2, note: '单位特征向量 ' + vs(E.q1) + ' 和 ' + vs(E.q2) + ' 互相垂直，正好是图形的两条主轴。' }, o),
      Object.assign({ line: 3, st: 3, note: '转到主轴坐标系：' + M$('f=' + sf) + '，交叉项没有了。' + (pd ? '两个系数都为正，$f=1$ 是椭圆，半轴长 $1/\\sqrt{\\lambda}$。' : '系数一正一负，$f=\\pm1$ 是双曲线。') }, o),
      Object.assign({ line: 4, st: 4, note: pd ? '特征值全为正，$A$ 正定：除原点外 $f$ 处处大于 0。' : '有负的特征值，$A$ 不是正定的（是不定的）：有的方向 $f>0$，有的方向 $f<0$。' }, o)];
  },
  vars: f => [['特征值', f.st >= 1 ? n2(f.E.l1) + ', ' + n2(f.E.l2) : '—'], ['主轴', f.st >= 2 ? vs(f.E.q1) + ' 和 ' + vs(f.E.q2) : '—'], ['标准形', f.st >= 3 ? M$(f.sf) : '—'], ['类型', f.st >= 4 ? (f.pd ? '正定' : '不定') : '—']],
  doc: { '特征值': '$A$ 的两个特征值，从小到大', '主轴': '单位特征向量，$Q$ 的两列', '标准形': '在主轴坐标 $(u,v)$ 下的二次型', '类型': '由特征值的正负决定' },
  fig: { title: '等值线 f = ±1', hint: '左：原坐标；右：主轴坐标。', draw(f, c) {
    const A = QM[c.m], L = plane(6, 22, 210, 2), R = plane(224, 22, 210, 2), Dg = [[f.E.l1, 0], [0, f.E.l2]];
    let s = L.open(); level(A, 1).forEach(seg => { s += L.path(seg, 'lcurve'); }); level(A, -1).forEach(seg => { s += L.path(seg, 'lcurve neg'); });
    if (f.st >= 2) s += L.line([-3 * f.E.q1[0], -3 * f.E.q1[1]], [3 * f.E.q1[0], 3 * f.E.q1[1]], 'leig') + L.line([-3 * f.E.q2[0], -3 * f.E.q2[1]], [3 * f.E.q2[0], 3 * f.E.q2[1]], 'leig');
    s += L.close() + tx(111, 14, '原坐标 (x, y)', 'cname');
    if (f.st >= 3) { s += R.open(); level(Dg, 1).forEach(seg => { s += R.path(seg, 'lcurve'); }); level(Dg, -1).forEach(seg => { s += R.path(seg, 'lcurve neg'); }); s += R.close() + tx(329, 14, '主轴坐标 (u, v)', 'cname'); }
    else s += box(224, 22, 210, 210, 'dead') + tx(329, 130, '第 4 步转过来', 'fl');
    return SV(440, 240, s);
  } }
});

/* ---------- 首页小动画：网格在 I 和一个矩阵之间来回变 ---------- */
root.MCU_HERO = function (bx, cap, active) {
  const Ms = [[[1, 0.8], [0, 1]], [[0.7, -0.7], [0.7, 0.7]], [[1.6, 0], [0, 0.6]], [[1, 0.5], [0.5, 1]]], N = 24;
  let i = 0;
  const draw = () => {
    const mi = Math.floor(i / N) % Ms.length, ph = (i % N) / N, t = ph < 0.5 ? ph * 2 : 2 - ph * 2, T = Ms[mi], M = [[1 + (T[0][0] - 1) * t, T[0][1] * t], [T[1][0] * t, 1 + (T[1][1] - 1) * t]];
    const P = plane(10, 4, 140, 2.2); let s = P.open();
    for (let k = -3; k <= 3; k++) s += P.line(mv(M, [k, -3]), mv(M, [k, 3]), 'lgt') + P.line(mv(M, [-3, k]), mv(M, [3, k]), 'lgt');
    s += P.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(q => mv(M, q)), 'lpoly') + P.arrow([0, 0], mv(M, [1, 0]), 1, 'lv1') + P.arrow([0, 0], mv(M, [0, 1]), 2, 'lv2') + P.close();
    s += tx(170, 40, 'A =', 'cname', 'start') + mat(170, 50, T.map(r => r.map(n2)), { w: 44 });
    bx.innerHTML = SV(270, 148, s); cap.textContent = '矩阵的两列 = e1、e2 被送到的位置';
  };
  draw(); if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i++; draw(); }, 90);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
