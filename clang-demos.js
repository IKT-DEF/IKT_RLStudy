/* IKT · C 语言实验台演示库（原创）。结构与 c51-demos.js 相同：
   { id, stage, tab, title, cfg, ctl, prob{d,look,hw}, code(cfg)→行数组, build(cfg)→帧数组, vars(f,cfg), doc, fig{title,hint,draw} } */
(function (root) {
'use strict';
const M$ = t => '$' + t + '$';   /* 说明文字里的算式用 LaTeX，页面上由 KaTeX 排版 */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const at = (lines, s, from) => { const i = lines.findIndex((l, k) => k >= (from || 0) && l.includes(s)); if (i < 0) throw new Error('找不到代码行：' + s); return i; };
const ARW = '<defs><marker id="car" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker></defs>';
const hexA = a => '0x' + a.toString(16).toUpperCase();
/* 一个内存格子：名字在上，值在中，地址在下 */
function cell(x, y, w, name, val, addr, cls) {
  return '<rect class="cbox ' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="40" rx="4"/>' +
    (name != null ? tx(x + w / 2, y - 7, name, 'cname') : '') + tx(x + w / 2, y + 26, val, 'cval') + (addr != null ? tx(x + w / 2, y + 56, addr, 'caddr') : '');
}
const D = [];

/* ---------- 第 1 课：源代码 → 可执行程序 → 运行 ---------- */
D.push({
  id: 'pipeline', stage: 0, tab: '编译流水线', title: '从 hello.c 到屏幕上的字', cfg: { bug: false },
  ctl: [{ k: 'bug', label: '故意删掉第 5 行的分号', type: 'toggle' }],
  prob: { d: '点“编译运行”之后，源代码依次经过预处理、编译、链接，变成可执行程序，再由操作系统运行。打开开关，看看少了一个分号时流水线在哪一步停下。', look: '上面四个方块是流水线的四个阶段，亮起的是当前阶段；下面是终端窗口里看到的内容。' },
  code: c => ['#include <stdio.h>', '', 'int main(void)', '{', '    printf("Hello, C!\\n")' + (c.bug ? '' : ';'), '    printf("这是我的第一个程序。\\n");', '    return 0;', '}'],
  build(c) {
    const F = [];
    F.push({ line: 0, st: 0, out: [], note: '预处理：`#include <stdio.h>` 被替换成 stdio.h 文件的内容，printf 的声明就这样“贴”进了你的代码。' });
    if (c.bug) {
      F.push({ line: 4, st: 1, err: true, out: ['hello.c: In function \'main\':', 'hello.c:5:28: error: expected \';\' before \'printf\''], note: '编译：编译器读到第 6 行开头的 printf 时，才发现第 5 行没有结束，于是报错“第 5 行缺少分号”。流水线到此停止，不会生成可执行程序。' });
      return F;
    }
    F.push({ line: 2, st: 1, out: [], note: '编译：把 C 代码翻译成机器指令，生成目标文件（.o / .obj）。语法检查就发生在这一步，这次没有错误。' });
    F.push({ line: 4, st: 2, out: [], note: '链接：目标文件里只“提到”了 printf，它真正的代码在标准库里。链接器把两者拼起来，得到 hello.exe。' });
    F.push({ line: 2, st: 3, out: [], note: '运行：操作系统把 hello.exe 装进内存，从 main 的第一行开始执行。' });
    F.push({ line: 4, st: 3, out: ['Hello, C!'], note: '执行第一个 printf：屏幕上出现一行字，`\\n` 让光标换到下一行。' });
    F.push({ line: 5, st: 3, out: ['Hello, C!', '这是我的第一个程序。'], note: '执行第二个 printf。' });
    F.push({ line: 6, st: 4, out: ['Hello, C!', '这是我的第一个程序。', '', '进程已结束，返回值 0'], note: '`return 0;` 结束 main，程序退出，返回值 0 表示正常结束。' });
    return F;
  },
  vars: f => [['阶段', ['预处理', '编译', '链接', '运行', '已结束'][f.st]], ['可执行文件', f.st >= 2 && !f.err ? 'hello.exe' : '（尚未生成）'], ['错误', f.err ? '1 个' : '无']],
  doc: { '阶段': '流水线当前所在的步骤', '可执行文件': '链接成功后才会生成', '错误': '编译器报告的错误数' },
  fig: { title: '编译流水线与终端输出', hint: '四个阶段从左到右依次进行，任何一步出错，后面的步骤都不会发生。', draw(f) {
    const W = 560, names = [['预处理', '#include 展开'], ['编译', '翻译成机器码'], ['链接', '拼上标准库'], ['运行', '从 main 开始']];
    let s = ARW;
    names.forEach((n, k) => { const x = 10 + k * 138, on = f.st === k || (k === 3 && f.st === 4), bad = f.err && k === f.st;
      s += '<g class="mblk' + (on ? ' on' : '') + (bad ? ' bad' : '') + '"><rect x="' + x + '" y="10" width="118" height="50" rx="6"/>' + tx(x + 59, 31, n[0], 'fst1') + tx(x + 59, 49, n[1], 'fst2') + '</g>';
      if (k < 3) s += '<path class="carrow" d="M' + (x + 120) + ' 35 L' + (x + 136) + ' 35" marker-end="url(#car)"/>'; });
    s += '<rect x="10" y="80" width="' + (W - 20) + '" height="120" rx="6" class="cterm"/>' + tx(22, 100, '终端', 'cterm-t', 'start');
    (f.out || []).forEach((l, k) => { s += tx(22, 124 + k * 20, l, /error/.test(l) ? 'cterm-e' : 'cterm-l', 'start'); });
    return SV(W, 210, s);
  } }
});

/* ---------- 第 2 课：变量、输入输出与溢出 ---------- */
D.push({
  id: 'io', stage: 1, tab: '变量与溢出', title: '读入两个数，求和与平均', cfg: { a: 3, b: 8, big: false },
  ctl: [{ k: 'a', label: '输入的第一个数 a', min: -20, max: 20 }, { k: 'b', label: '输入的第二个数 b', min: -20, max: 20 }, { k: 'big', label: '改成 a = 2147483647（int 最大值）、b = 1', type: 'toggle' }],
  prob: { d: '程序声明变量、读入两个整数，算出和与平均数。打开开关，让 a 等于 int 能表示的最大值，再加 1，看看会发生什么。', look: '每个格子是一个变量：上面是名字，中间是值，下面是它在内存里的地址（示意）。值刚被改写的格子会高亮。' },
  code: c => ['int a, b;', 'scanf("%d %d", &a, &b);', 'int sum = a + b;', 'double avg = (a + b) / 2.0;', 'printf("和 = %d\\n", sum);', 'printf("平均 = %.2f\\n", avg);'],
  build(c) {
    const a = c.big ? 2147483647 : c.a, b = c.big ? 1 : c.b, wrap = v => ((v + 2147483648) % 4294967296 + 4294967296) % 4294967296 - 2147483648;
    const sum = wrap(a + b), avg = (wrap(a + b)) / 2.0, F = [];
    F.push({ line: 0, v: { a: '?', b: '?' }, hot: ['a', 'b'], note: '声明 a 和 b：各占 4 个字节。还没赋值，里面是之前残留的“垃圾值”，用问号表示。' });
    F.push({ line: 1, v: { a, b }, hot: ['a', 'b'], note: 'scanf 按 `%d %d` 读入两个整数，通过地址 &a、&b 把值写进去。' });
    F.push({ line: 2, v: { a, b, sum }, hot: ['sum'], note: c.big ? '2147483647 + 1 超出了 int 的范围（溢出），结果变成了 ' + sum + '。C 标准把有符号溢出定为“未定义行为”，这里展示的是常见机器上实际得到的结果——无论如何都是错的。要用 long long。' : 'a + b = ' + (a + b) + '，存进新变量 sum。' });
    F.push({ line: 3, v: { a, b, sum, avg: avg.toFixed(2) }, hot: ['avg'], note: '除以 2.0（小数），int 先转成 double 再相除，结果保留小数：' + avg.toFixed(2) + '。如果写成 / 2，就会变成整数除法。' });
    F.push({ line: 4, v: { a, b, sum, avg: avg.toFixed(2) }, out: '和 = ' + sum, note: 'printf 用 %d 输出整数。' });
    F.push({ line: 5, v: { a, b, sum, avg: avg.toFixed(2) }, out: '平均 = ' + avg.toFixed(2), note: '%.2f 输出保留两位小数的 double。' });
    return F;
  },
  vars: f => Object.entries(f.v).map(([k, v]) => [k, String(v)]),
  doc: { a: 'int，4 字节', b: 'int，4 字节', sum: 'int，可能溢出', avg: 'double，8 字节' },
  fig: { title: '变量在内存里', hint: '每个变量都有名字、值和地址。int 占 4 字节，double 占 8 字节，所以地址的间隔不一样。', draw(f) {
    const W = 540, names = ['a', 'b', 'sum', 'avg'], addr = [0x7ffc10, 0x7ffc14, 0x7ffc18, 0x7ffc20];
    let s = '';
    names.forEach((n, k) => { if (!(n in f.v)) return; s += cell(14 + k * 130, 26, n === 'avg' ? 120 : 110, n + (n === 'avg' ? ' (double)' : ' (int)'), f.v[n], hexA(addr[k]), (f.hot || []).includes(n) ? 'hot' : ''); });
    if (f.out) s += tx(14, 120, '屏幕输出：' + f.out, 'fbest', 'start');
    return SV(W, 132, s);
  } }
});

/* ---------- 第 3 课：拆数位 ---------- */
D.push({
  id: 'digits', stage: 2, tab: '整数除法与取模', title: '/ 和 % 拆出每一位', cfg: { n: 472 },
  ctl: [{ k: 'n', label: '输入的三位数 n', min: 100, max: 999 }],
  prob: { d: '整数除法 `/` 会去掉小数部分，取模 `%` 得到余数。两者配合，就能把一个整数的每一位拆出来。', look: '每一步把正在计算的表达式和它的结果写出来，注意 `/` 和 `%` 从左往右依次计算。' },
  code: () => ['int n;', 'scanf("%d", &n);', 'int h = n / 100;', 'int t = n / 10 % 10;', 'int u = n % 10;', 'printf("%d %d %d\\n", h, t, u);'],
  build(c) {
    const n = c.n, h = Math.trunc(n / 100), t1 = Math.trunc(n / 10), t = t1 % 10, u = n % 10;
    return [
      { line: 1, v: { n }, steps: [], note: '读入 n = ' + n + '。' },
      { line: 2, v: { n, h }, steps: [[n + ' / 100', h, '整数除法，舍掉 .' + String(n % 100).padStart(2, '0')]], note: n + ' / 100 = ' + h + '：两个整数相除，结果只保留整数部分，得到百位。' },
      { line: 3, v: { n, h, t }, steps: [[n + ' / 100', h, ''], [n + ' / 10', t1, '先算左边的 /'], [t1 + ' % 10', t, '再取个位']], note: '`/` 和 `%` 优先级相同，从左往右：先 ' + n + ' / 10 = ' + t1 + '，再 ' + t1 + ' % 10 = ' + t + '，得到十位。' },
      { line: 4, v: { n, h, t, u }, steps: [[n + ' / 100', h, ''], [n + ' / 10 % 10', t, ''], [n + ' % 10', u, '余数就是个位']], note: n + ' % 10 = ' + u + '：除以 10 的余数就是个位。' },
      { line: 5, v: { n, h, t, u }, steps: [[n + ' / 100', h, ''], [n + ' / 10 % 10', t, ''], [n + ' % 10', u, '']], out: h + ' ' + t + ' ' + u, note: '输出三位数字。数字和是 ' + (h + t + u) + '。' }
    ];
  },
  vars: f => Object.entries(f.v).map(([k, v]) => [k, String(v)]),
  doc: { n: '输入的三位数', h: '百位', t: '十位', u: '个位' },
  fig: { title: '表达式求值', hint: '左边是表达式，右边是结果。整数运算不会产生小数。', draw(f) {
    let s = ''; const W = 520;
    f.steps.forEach((st, k) => { const y = 16 + k * 44; s += '<rect class="cbox' + (k === f.steps.length - 1 ? ' hot' : '') + '" x="10" y="' + y + '" width="220" height="34" rx="4"/>' + tx(120, y + 22, st[0], 'cval') + tx(250, y + 22, '=', 'cval') + '<rect class="cbox ok" x="270" y="' + y + '" width="70" height="34" rx="4"/>' + tx(305, y + 22, st[1], 'cval') + tx(352, y + 22, st[2], 'fl', 'start'); });
    if (f.out) s += tx(10, 16 + 3 * 44 + 10, '屏幕输出：' + f.out, 'fbest', 'start');
    return SV(W, 16 + 3 * 44 + 24, s);
  } }
});

/* ---------- 第 4 课：if-else if 链 ---------- */
D.push({
  id: 'branch', stage: 3, tab: '分支走向', title: '分数走进哪个分支', cfg: { s: 75 },
  ctl: [{ k: 's', label: '输入的分数 s', min: -10, max: 110 }],
  prob: { d: '程序从上到下依次检查条件，第一个成立的分支执行，后面的全部跳过。拖动分数，看程序检查了几个条件、最后进了哪个分支。', look: '每一行是一个条件：灰色是没检查到的，✗ 是检查过但不成立，✓ 是成立并执行的那个分支。' },
  code: () => ['scanf("%d", &s);', 'if (s < 0 || s > 100) {', '    printf("输入有误\\n");', '} else if (s >= 90) {', '    printf("A\\n");', '} else if (s >= 80) {', '    printf("B\\n");', '} else if (s >= 70) {', '    printf("C\\n");', '} else if (s >= 60) {', '    printf("D\\n");', '} else {', '    printf("E\\n");', '}'],
  build(c) {
    const s = c.s, conds = [['s < 0 || s > 100', s < 0 || s > 100, '输入有误', 1], ['s >= 90', s >= 90, 'A', 3], ['s >= 80', s >= 80, 'B', 5], ['s >= 70', s >= 70, 'C', 7], ['s >= 60', s >= 60, 'D', 9], ['else', true, 'E', 11]];
    const F = [{ line: 0, res: [], note: '读入 s = ' + s + '。' }], res = [];
    for (const [cond, ok, out, line] of conds) {
      res.push(ok ? 1 : 0);
      F.push({ line, res: res.slice(), note: cond === 'else' ? '前面的条件都不成立，进入 else。' : '检查 `' + cond + '`：' + (ok ? '成立。' : '不成立，继续检查下一个。') });
      if (ok) { F.push({ line: line + 1, res: res.slice(), out, note: '执行这个分支，输出 ' + out + '。后面的条件不再检查，直接跳到整个 if 结构的末尾。' }); break; }
    }
    return F;
  },
  vars: (f, c) => [['s', c.s], ['检查了几个条件', f.res.length], ['输出', f.out || '—']],
  doc: { s: '输入的分数', '检查了几个条件': '第一个成立的条件之后，剩下的都被跳过', '输出': '最终执行的那个分支打印的内容' },
  fig: { title: '条件检查顺序', hint: '从上往下，遇到第一个 ✓ 就停。', draw(f) {
    const L = ['s < 0 || s > 100 → 输入有误', 's >= 90 → A', 's >= 80 → B', 's >= 70 → C', 's >= 60 → D', 'else → E']; let s = '';
    L.forEach((t, k) => { const st = f.res[k], y = 10 + k * 34, cls = st === undefined ? '' : st ? 'ok' : 'dead';
      s += '<rect class="cbox ' + cls + '" x="10" y="' + y + '" width="300" height="28" rx="4"/>' + tx(22, y + 19, t, 'cval sm', 'start') + tx(330, y + 19, st === undefined ? '' : st ? '✓' : '✗', st ? 'fbest' : 'fl', 'start'); });
    if (f.out) s += tx(360, 120, '输出：' + f.out, 'fbest', 'start');
    return SV(480, 216, s);
  } }
});

/* ---------- 第 5 课：循环与 continue ---------- */
D.push({
  id: 'loop', stage: 4, tab: '循环一圈圈走', title: '求和循环里的 continue', cfg: { n: 10 },
  ctl: [{ k: 'n', label: 'n', min: 1, max: 16 }],
  prob: { d: '循环变量 i 从 1 走到 n。偶数和 3 的倍数用 continue 跳过，其余的累加进 sum。看每一圈执行了哪几行。', look: '下面的表格每一列是一圈：i 的值、这一圈做了什么、sum 变成了多少。' },
  code: () => ['long long sum = 0;', 'for (int i = 1; i <= n; i++) {', '    if (i % 2 == 0) continue;', '    if (i % 3 == 0) continue;', '    sum += i;', '}', 'printf("%lld\\n", sum);'],
  build(c) {
    const F = [{ line: 0, i: 0, sum: 0, hist: [], note: '累加器 sum 在循环外面设为 0。' }], hist = []; let sum = 0;
    for (let i = 1; i <= c.n; i++) {
      F.push({ line: 1, i, sum, hist: hist.slice(), note: '检查 i <= n：' + i + ' <= ' + c.n + ' 成立，进入第 ' + i + ' 圈。' });
      if (i % 2 === 0) { hist.push([i, '偶数跳过', sum]); F.push({ line: 2, i, sum, hist: hist.slice(), note: i + ' 是偶数，continue：跳过下面的语句，直接去 i++。' }); continue; }
      F.push({ line: 2, i, sum, hist: hist.slice(), note: i + ' 是奇数，继续往下。' });
      if (i % 3 === 0) { hist.push([i, '3 的倍数跳过', sum]); F.push({ line: 3, i, sum, hist: hist.slice(), note: i + ' 是 3 的倍数，continue。' }); continue; }
      sum += i; hist.push([i, '加上 ' + i, sum]);
      F.push({ line: 4, i, sum, hist: hist.slice(), note: 'sum += ' + i + '，sum 变成 ' + sum + '。' });
    }
    F.push({ line: 1, i: c.n + 1, sum, hist: hist.slice(), note: 'i 变成 ' + (c.n + 1) + '，i <= n 不成立，循环结束。' });
    F.push({ line: 6, i: c.n + 1, sum, hist: hist.slice(), out: String(sum), note: '输出 sum = ' + sum + '。' });
    return F;
  },
  vars: f => [['i', f.i || '—'], ['sum', f.sum], ['已走圈数', f.hist.length]],
  doc: { i: '循环变量', sum: '累加器', '已走圈数': '循环体开始执行过几次' },
  fig: { title: '每一圈做了什么', hint: '红色是被 continue 跳过的圈，绿色是累加了的圈。', draw(f) {
    let s = ''; const w = 34;
    f.hist.forEach(([i, act, sum], k) => { const x = 8 + k * w, skip = /跳过/.test(act);
      s += '<rect class="cbox ' + (skip ? 'dead' : 'ok') + '" x="' + x + '" y="20" width="' + (w - 4) + '" height="26" rx="3"/>' + tx(x + (w - 4) / 2, 38, i, 'cval sm') + tx(x + (w - 4) / 2, 64, skip ? '跳' : '+', skip ? 'fl' : 'fbest') + tx(x + (w - 4) / 2, 86, sum, 'caddr'); });
    s += tx(8, 12, 'i', 'fl', 'start') + tx(8, 104, '下面一行：这一圈结束后的 sum', 'fl', 'start');
    return SV(Math.max(300, 16 + f.hist.length * w), 112, s);
  } }
});

/* ---------- 第 6 课：冒泡排序 ---------- */
D.push({
  id: 'bubble', stage: 5, tab: '冒泡排序', title: '相邻比较，大的往后冒', cfg: { arr: '5 2 9 1 7' },
  ctl: [{ k: 'arr', label: '数组（空格分隔，最多 8 个）', type: 'text' }],
  prob: { d: '每一轮从左到右比较相邻的两个数，前面的大就交换。一轮结束，这一轮里最大的数就到了最后面。', look: '柱子的高度是数值。黄色是正在比较的两个，红色是刚交换的，深色是已经排好的部分。' },
  code: () => ['for (int r = 0; r < n - 1; r++) {', '    int swapped = 0;', '    for (int j = 0; j < n - 1 - r; j++) {', '        if (a[j] > a[j + 1]) {', '            int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;', '            swapped = 1;', '        }', '    }', '    if (!swapped) break;', '}'],
  build(c) {
    const a = String(c.arr).split(/[\s,，]+/).map(Number).filter(x => isFinite(x)).slice(0, 8); if (a.length < 2) a.push(3, 1);
    const n = a.length, F = []; let done = n;
    for (let r = 0; r < n - 1; r++) {
      let sw = 0; F.push({ line: 1, a: a.slice(), done, r, note: '第 ' + (r + 1) + ' 轮开始。后面 ' + r + ' 个已经排好，只比较前 ' + (n - r) + ' 个。' });
      for (let j = 0; j < n - 1 - r; j++) {
        F.push({ line: 3, a: a.slice(), cmp: [j, j + 1], done, r, note: '比较 a[' + j + ']=' + a[j] + ' 和 a[' + (j + 1) + ']=' + a[j + 1] + '：' + (a[j] > a[j + 1] ? '前面大，要交换。' : '顺序正确，不动。') });
        if (a[j] > a[j + 1]) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; sw = 1; F.push({ line: 4, a: a.slice(), swp: [j, j + 1], done, r, note: '交换后：' + a.join(' ') }); }
      }
      done = n - 1 - r;
      F.push({ line: 8, a: a.slice(), done, r, note: '第 ' + (r + 1) + ' 轮结束，' + a[done] + ' 到了最终位置。' + (sw ? '' : '这一轮一次都没交换，说明已经有序，break 提前结束。') });
      if (!sw) break;
    }
    F.push({ line: 9, a: a.slice(), done: 0, note: '排序完成：' + a.join(' ') });
    return F;
  },
  vars: f => [['数组', f.a.join(' ')], ['轮次 r', f.r ?? '—'], ['已排好', f.a.length - f.done + ' 个']],
  doc: { '数组': '当前数组内容', '轮次 r': '外层循环变量', '已排好': '末尾已经到达最终位置的元素个数' },
  fig: { title: '数组的柱状图', hint: '每根柱子下面的小字是下标。', draw(f) {
    const mx = Math.max(...f.a.map(Math.abs), 1), W = 40 + f.a.length * 56; let s = '';
    f.a.forEach((v, k) => { const h = 20 + 110 * Math.abs(v) / mx, x = 20 + k * 56, cls = (f.swp || []).includes(k) ? 'swp' : (f.cmp || []).includes(k) ? 'cmp' : k >= f.done ? 'done' : '';
      s += '<rect class="cbar ' + cls + '" x="' + x + '" y="' + (140 - h) + '" width="40" height="' + h + '" rx="3"/>' + tx(x + 20, 134 - h, v, 'cval') + tx(x + 20, 158, '[' + k + ']', 'caddr'); });
    return SV(W, 166, s);
  } }
});

/* ---------- 第 7 课：递归与调用栈 ---------- */
D.push({
  id: 'recur', stage: 6, tab: '递归调用栈', title: 'fact(n) 一层层压栈、一层层返回', cfg: { n: 4 },
  ctl: [{ k: 'n', label: 'n', min: 0, max: 7 }],
  prob: { d: '每调用一次 fact，就在调用栈上压一层，保存这一层自己的 n。到达出口 n == 0 后，再从最上面一层开始依次返回、相乘。', look: '右边是调用栈，最上面是正在执行的那一层；每层里写着它的 n 和返回值。' },
  code: () => ['int fact(int n)', '{', '    if (n == 0) return 1;', '    return n * fact(n - 1);', '}', '', 'int main(void)', '{', '    printf("%d\\n", fact(N));', '}'],
  build(c) {
    const F = [], stack = [];
    F.push({ line: 8, st: [], note: 'main 调用 fact(' + c.n + ')。' });
    for (let k = c.n; k >= 0; k--) {
      stack.push({ n: k }); F.push({ line: 2, st: stack.map(x => Object.assign({}, x)), note: '进入 fact(' + k + ')，压入一层栈帧。检查 n == 0：' + (k === 0 ? '成立，这是递归出口。' : '不成立。') });
      if (k > 0) F.push({ line: 3, st: stack.map(x => Object.assign({}, x)), note: '要算 ' + k + ' * fact(' + (k - 1) + ')，先调用 fact(' + (k - 1) + ')，这一层暂停等待。' });
    }
    let v = 1; stack[stack.length - 1].ret = 1;
    F.push({ line: 2, st: stack.map(x => Object.assign({}, x)), note: 'fact(0) 返回 1。' });
    while (stack.length > 1) {
      stack.pop(); const top = stack[stack.length - 1]; v = v * top.n; top.ret = v;
      F.push({ line: 3, st: stack.map(x => Object.assign({}, x)), note: '回到 fact(' + top.n + ')：' + top.n + ' * ' + (v / top.n) + ' = ' + v + '，返回 ' + v + '，这一层出栈。' });
    }
    F.push({ line: 8, st: [], out: String(v), note: '回到 main，输出 ' + v + '。一共压过 ' + (c.n + 1) + ' 层栈帧。' });
    return F;
  },
  vars: f => [['栈深度', f.st.length], ['栈顶的 n', f.st.length ? f.st[f.st.length - 1].n : '—'], ['输出', f.out || '—']],
  doc: { '栈深度': '当前有几层 fact 还没返回', '栈顶的 n': '正在执行的那一层自己的参数 n', '输出': 'main 最后打印的结果' },
  fig: { title: '调用栈', hint: '新调用压在上面；返回时从上面弹出。', draw(f) {
    let s = ''; const H = 30 + 9 * 32;
    s += '<rect class="cbox" x="20" y="' + (H - 34) + '" width="200" height="28" rx="4"/>' + tx(120, H - 15, 'main', 'cval sm');
    f.st.forEach((fr, k) => { const y = H - 34 - (k + 1) * 32, top = k === f.st.length - 1;
      s += '<rect class="cbox ' + (top ? 'hot' : '') + '" x="20" y="' + y + '" width="200" height="28" rx="4"/>' + tx(120, y + 19, 'fact(n = ' + fr.n + ')' + (fr.ret != null ? '  → ' + fr.ret : ''), 'cval sm'); });
    if (f.out) s += tx(240, H - 15, '输出 ' + f.out, 'fbest', 'start');
    return SV(360, H, s);
  } }
});

/* ---------- 第 8 课：指针与 swap ---------- */
D.push({
  id: 'swap', stage: 7, tab: '指针与 swap', title: '传值和传地址的区别', cfg: { mode: 'good' },
  ctl: [{ k: 'mode', label: '调用哪个版本', type: 'select', opts: [['good', 'swap(&x, &y)：传地址'], ['bad', 'swap_bad(x, y)：传值']] }],
  prob: { d: 'main 里有 x = 1、y = 2。传值版本拿到的是拷贝，交换的是拷贝；传地址版本拿到的是 x、y 的地址，通过 *p、*q 改的是 x、y 本身。', look: '下面一排是 main 的变量，上面一排是函数自己的变量；红色箭头表示“指针指向哪里”。' },
  code: c => c.mode === 'good' ? ['void swap(int *p, int *q)', '{', '    int t = *p;', '    *p = *q;', '    *q = t;', '}', 'int x = 1, y = 2;', 'swap(&x, &y);', 'printf("%d %d\\n", x, y);'] : ['void swap_bad(int a, int b)', '{', '    int t = a;', '    a = b;', '    b = t;', '}', 'int x = 1, y = 2;', 'swap_bad(x, y);', 'printf("%d %d\\n", x, y);'],
  build(c) {
    const g = c.mode === 'good', F = [];
    F.push({ line: 6, m: { x: 1, y: 2 }, fn: null, note: 'main 里 x = 1，地址 0x100；y = 2，地址 0x104。' });
    if (g) {
      F.push({ line: 7, m: { x: 1, y: 2 }, fn: { p: '0x100', q: '0x104' }, ptr: 1, note: '调用 swap(&x, &y)：把 x、y 的地址复制给 p、q。p 指向 x，q 指向 y。' });
      F.push({ line: 2, m: { x: 1, y: 2 }, fn: { p: '0x100', q: '0x104', t: 1 }, ptr: 1, hot: 't', note: 't = *p：*p 就是 x，t 得到 1。' });
      F.push({ line: 3, m: { x: 2, y: 2 }, fn: { p: '0x100', q: '0x104', t: 1 }, ptr: 1, hot: 'x', note: '*p = *q：把 y 的值写进 x。注意被改的是 main 里的 x！' });
      F.push({ line: 4, m: { x: 2, y: 1 }, fn: { p: '0x100', q: '0x104', t: 1 }, ptr: 1, hot: 'y', note: '*q = t：把 1 写进 y。' });
      F.push({ line: 8, m: { x: 2, y: 1 }, fn: null, out: '2 1', note: '函数结束，p、q、t 消失，但 x、y 已经被改掉了。输出 2 1。' });
    } else {
      F.push({ line: 7, m: { x: 1, y: 2 }, fn: { a: 1, b: 2 }, note: '调用 swap_bad(x, y)：把 x、y 的值复制给 a、b。a、b 是独立的新变量。' });
      F.push({ line: 2, m: { x: 1, y: 2 }, fn: { a: 1, b: 2, t: 1 }, hot: 't', note: 't = a。' });
      F.push({ line: 3, m: { x: 1, y: 2 }, fn: { a: 2, b: 2, t: 1 }, hot: 'a', note: 'a = b：改的是拷贝 a，x 没有变。' });
      F.push({ line: 4, m: { x: 1, y: 2 }, fn: { a: 2, b: 1, t: 1 }, hot: 'b', note: 'b = t：a、b 交换了，但 x、y 纹丝不动。' });
      F.push({ line: 8, m: { x: 1, y: 2 }, fn: null, out: '1 2', note: '函数结束，拷贝消失。输出仍然是 1 2——交换失败。' });
    }
    return F;
  },
  vars: f => [['x', f.m.x], ['y', f.m.y]].concat(f.fn ? Object.entries(f.fn) : []),
  doc: { x: 'main 的变量，地址 0x100', y: 'main 的变量，地址 0x104', p: '指针，存 x 的地址', q: '指针，存 y 的地址', a: 'x 的拷贝', b: 'y 的拷贝', t: '临时变量' },
  fig: { title: '内存与指针', hint: '上排是函数的变量，下排是 main 的变量。', draw(f) {
    let s = ARW; const W = 520;
    s += tx(10, 128, 'main', 'fl', 'start') + cell(70, 112, 90, 'x', f.m.x, '0x100', f.hot === 'x' ? 'hot' : '') + cell(190, 112, 90, 'y', f.m.y, '0x104', f.hot === 'y' ? 'hot' : '');
    if (f.fn) { s += tx(10, 36, '函数', 'fl', 'start'); let k = 0; for (const [n, v] of Object.entries(f.fn)) { const x = 70 + k * 120; s += cell(x, 20, 100, n, v, null, f.hot === n ? 'hot' : ''); if (f.ptr && (n === 'p' || n === 'q')) { const tx2 = n === 'p' ? 115 : 235; s += '<path class="carrow" d="M' + (x + 50) + ' 62 C ' + (x + 50) + ' 90, ' + tx2 + ' 80, ' + tx2 + ' 104" marker-end="url(#car)"/>'; } k++; } }
    if (f.out) s += tx(320, 136, '输出：' + f.out, 'fbest', 'start');
    return SV(W, 176, s);
  } }
});

/* ---------- 第 9 课：字符串与 '\0' ---------- */
D.push({
  id: 'strlen', stage: 8, tab: '字符串与 \\0', title: 'strlen 数到 \\0 为止', cfg: { s: 'C lang' },
  ctl: [{ k: 's', label: '字符串内容（最多 12 个字符）', type: 'text' }],
  prob: { d: '字符串就是一个 char 数组，最后多放一个 \\0 表示结束。strlen 从第一个字符开始数，数到 \\0 就停。', look: '每个格子是一个字节：上面是下标，中间是字符，下面是它的 ASCII 码。最后一格是 \\0。' },
  code: () => ['char s[] = "...";', 'int len = 0;', 'while (s[len] != \'\\0\')', '    len++;', 'printf("%d\\n", len);'],
  build(c) {
    const str = String(c.s).slice(0, 12), F = [{ line: 0, i: -1, len: 0, s: str, note: '数组 s 有 ' + (str.length + 1) + ' 个字节：' + str.length + ' 个字符加上结尾的 \\0。sizeof(s) = ' + (str.length + 1) + '。' }];
    F.push({ line: 1, i: -1, len: 0, s: str, note: 'len 从 0 开始。' });
    for (let k = 0; k <= str.length; k++) {
      F.push({ line: 2, i: k, len: k, s: str, note: 's[' + k + '] 是 ' + (k < str.length ? "'" + str[k] + "'，不是 \\0，继续。" : '\\0，循环结束。') });
      if (k < str.length) F.push({ line: 3, i: k, len: k + 1, s: str, note: 'len 变成 ' + (k + 1) + '。' });
    }
    F.push({ line: 4, i: str.length, len: str.length, s: str, out: String(str.length), note: '输出 ' + str.length + '。strlen 不算 \\0，所以比 sizeof 少 1。' });
    return F;
  },
  vars: f => [['len', f.len], ['正在看的下标', f.i < 0 ? '—' : f.i]],
  doc: { len: '已经数过的字符个数', '正在看的下标': '循环正在检查 s 的第几个字节' },
  fig: { title: '字符数组在内存里', hint: '最后一个格子是值为 0 的 \\0，所有字符串函数都靠它判断结尾。', draw(f) {
    const cells = f.s.split('').concat(['\\0']), w = 40; let s = '';
    cells.forEach((ch, k) => { const x = 8 + k * w, cls = k === f.i ? 'hot' : k === cells.length - 1 ? 'new' : k < f.len ? 'ok' : '';
      s += tx(x + (w - 4) / 2, 14, k, 'caddr') + '<rect class="cbox ' + cls + '" x="' + x + '" y="20" width="' + (w - 4) + '" height="34" rx="3"/>' + tx(x + (w - 4) / 2, 42, ch === ' ' ? '␣' : ch, 'cval') + tx(x + (w - 4) / 2, 70, ch === '\\0' ? 0 : ch.charCodeAt(0), 'caddr'); });
    return SV(Math.max(320, 16 + cells.length * w), 80, s);
  } }
});

/* ---------- 第 10 课：结构体数组排序 ---------- */
D.push({
  id: 'qsort', stage: 9, tab: '结构体排序', title: '比较函数决定谁在前', cfg: { rule: 'score' },
  ctl: [{ k: 'rule', label: '排序规则', type: 'select', opts: [['score', '成绩高的在前，同分学号小的在前'], ['id', '学号从小到大']] }],
  prob: { d: '四个学生的结构体存在数组里。排序时每次拿出两个，交给比较函数判断谁该在前，然后整块结构体一起移动。这里用插入排序演示“比较 + 移动”的过程，qsort 内部的算法更快，但比较函数的用法完全一样。', look: '每张卡片是一个结构体（学号、姓名、成绩），黄色是正在比较的两个。' },
  code: c => c.rule === 'score' ? ['int cmp(const void *pa, const void *pb)', '{', '    const Student *a = pa, *b = pb;', '    if (a->score != b->score)', '        return (a->score < b->score) - (a->score > b->score);', '    return (a->id > b->id) - (a->id < b->id);', '}', 'qsort(s, n, sizeof(Student), cmp);'] : ['int cmp(const void *pa, const void *pb)', '{', '    const Student *a = pa, *b = pb;', '    return (a->id > b->id) - (a->id < b->id);', '}', '', '', 'qsort(s, n, sizeof(Student), cmp);'],
  build(c) {
    const a = [{ id: 3, name: 'Cat', score: 90 }, { id: 1, name: 'Amy', score: 85 }, { id: 4, name: 'Dan', score: 95 }, { id: 2, name: 'Bob', score: 90 }];
    const cmp = (x, y) => c.rule === 'score' ? (x.score !== y.score ? (x.score < y.score) - (x.score > y.score) : (x.id > y.id) - (x.id < y.id)) : (x.id > y.id) - (x.id < y.id);
    const F = [{ line: 7, a: a.slice(), note: '调用 qsort。比较函数返回负数表示第一个应该排在前面。' }];
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        const r = cmp(a[j - 1], a[j]);
        F.push({ line: c.rule === 'score' ? (a[j - 1].score !== a[j].score ? 4 : 5) : 3, a: a.slice(), cmp: [j - 1, j], note: '比较 ' + a[j - 1].name + '(' + a[j - 1].score + ') 和 ' + a[j].name + '(' + a[j].score + ')：cmp 返回 ' + r + '，' + (r > 0 ? '后者应该在前，交换。' : '顺序正确。') });
        if (r > 0) { const t = a[j]; a[j] = a[j - 1]; a[j - 1] = t; j--; } else break;
      }
    }
    F.push({ line: 7, a: a.slice(), note: '排序完成：' + a.map(x => x.name).join(' → ') });
    return F;
  },
  vars: f => [['顺序', f.a.map(x => x.name).join(' ')]],
  doc: { '顺序': '当前数组里结构体的排列' },
  fig: { title: '结构体数组', hint: '每张卡片在内存里是连续的一整块，排序时整块移动。', draw(f) {
    let s = '';
    f.a.forEach((st, k) => { const x = 8 + k * 120, hot = (f.cmp || []).includes(k);
      s += '<rect class="cbox ' + (hot ? 'cmpc' : '') + '" x="' + x + '" y="10" width="110" height="74" rx="6"/>' + tx(x + 55, 32, st.name, 'cval') + tx(x + 55, 52, 'id = ' + st.id, 'caddr') + tx(x + 55, 70, 'score = ' + st.score, 'caddr') + tx(x + 55, 100, 's[' + k + ']', 'caddr'); });
    return SV(500, 108, s);
  } }
});

/* ---------- 第 11 课：malloc 与 free ---------- */
D.push({
  id: 'heap', stage: 10, tab: '栈与堆', title: 'malloc 在堆上分一块内存', cfg: { n: 4 },
  ctl: [{ k: 'n', label: 'n', min: 1, max: 8 }],
  prob: { d: '局部变量 n、指针 p 放在栈上；malloc 在堆上分出一块能放 n 个 int 的内存，把它的首地址交给 p。free 之后，这块内存还给系统，p 却还记着旧地址。', look: '左边是栈，右边是堆。红色箭头是 p 指向的位置；虚线格子是已经释放的内存。' },
  code: () => ['int n = N;', 'int *p = malloc(n * sizeof(int));', 'for (int i = 0; i < n; i++)', '    p[i] = i * i;', 'free(p);', 'p = NULL;'],
  build(c) {
    const F = [{ line: 0, n: c.n, p: '?', heap: null, note: 'n = ' + c.n + '，放在栈上。' }];
    F.push({ line: 1, n: c.n, p: '0x5000', heap: Array(c.n).fill('?'), note: 'malloc 申请 ' + M$(c.n + '\\times4=' + c.n * 4) + ' 字节，返回首地址 0x5000，存进 p。新内存里的值是不确定的。' });
    const h = Array(c.n).fill('?');
    for (let i = 0; i < c.n; i++) { h[i] = i * i; F.push({ line: 3, n: c.n, p: '0x5000', heap: h.slice(), hot: i, note: 'p[' + i + '] = ' + i * i + '，写进堆上的第 ' + i + ' 格。' }); }
    F.push({ line: 4, n: c.n, p: '0x5000', heap: h.slice(), freed: true, note: 'free(p)：这块内存还给系统。但 p 里仍然是 0x5000——它成了“悬空指针”，再用它读写就是错误。' });
    F.push({ line: 5, n: c.n, p: 'NULL', heap: h.slice(), freed: true, note: 'p = NULL：把指针清空，以后误用时更容易发现。' });
    return F;
  },
  vars: f => [['n', f.n], ['p', f.p], ['堆内存', f.heap ? (f.freed ? '已释放' : f.heap.length * 4 + ' 字节') : '—']],
  doc: { n: '要申请的元素个数，局部变量在栈上', p: '指针变量本身在栈上，它的值是堆内存的地址', '堆内存': 'malloc 申请到的空间，free 后归还' },
  fig: { title: '栈和堆', hint: '栈上的变量随函数结束自动消失；堆上的内存要 free 才会归还。', draw(f) {
    let s = ARW; s += tx(60, 16, '栈', 'fl') + tx(320, 16, '堆', 'fl');
    s += cell(20, 40, 80, 'n', f.n, null) + cell(20, 112, 80, 'p', f.p, null, f.p === 'NULL' ? 'dead' : '');
    if (f.heap) { f.heap.forEach((v, k) => { const x = 160 + k * 46; s += '<rect class="cbox ' + (f.freed ? 'dead' : k === f.hot ? 'hot' : 'new') + '" x="' + x + '" y="112" width="42" height="40" rx="3"/>' + tx(x + 21, 138, v, 'cval sm') + tx(x + 21, 168, '[' + k + ']', 'caddr'); });
      s += tx(160, 104, '0x5000', 'caddr', 'start'); if (f.p !== 'NULL') s += '<path class="carrow" d="M102 132 L156 132" marker-end="url(#car)"/>'; }
    return SV(160 + Math.max(4, f.heap ? f.heap.length : 4) * 46 + 10, 180, s);
  } }
});

/* ---------- 第 12 课：vector 的扩容 ---------- */
D.push({
  id: 'vector', stage: 11, tab: 'vector 扩容', title: 'push_back 和容量翻倍', cfg: { n: 9 },
  ctl: [{ k: 'n', label: '一共 push_back 几次', min: 1, max: 16 }],
  prob: { d: 'vector 内部有一块连续内存，容量（capacity）用完时，会申请一块更大的（这里按常见实现演示为翻倍），把旧元素搬过去，再释放旧的。所以 push_back 平均下来很快，偶尔会有一次“搬家”。', look: '格子总数是容量，深色的是已经存了元素的格子。发生“搬家”的那一步会高亮。不同编译器的扩容倍数可能不同。' },
  lang: 'C++',
  code: () => ['vector<int> v;', 'for (int i = 1; i <= N; i++) {', '    v.push_back(i);', '}', 'cout << v.size() << " " << v.capacity();'],
  build(c) {
    const F = [{ line: 0, size: 0, cap: 0, moves: 0, note: '空的 vector：size = 0，capacity = 0。' }]; let cap = 0, moves = 0;
    for (let i = 1; i <= c.n; i++) {
      let grew = false; if (i > cap) { moves += i - 1; cap = cap ? cap * 2 : 1; grew = true; }
      F.push({ line: 2, size: i, cap, moves, grew, note: grew ? '第 ' + i + ' 个元素放不下了：申请容量 ' + cap + ' 的新内存，把旧的 ' + (i - 1) + ' 个元素搬过去，再放入 ' + i + '。' : '还有空位，直接放入 ' + i + '。' });
    }
    F.push({ line: 4, size: c.n, cap, moves, out: c.n + ' ' + cap, note: '最后 size = ' + c.n + '，capacity = ' + cap + '。一共搬运了 ' + moves + ' 次元素，平均每次 push_back 不到 ' + (Math.ceil(moves / c.n) + 1) + ' 次操作。' });
    return F;
  },
  vars: f => [['size', f.size], ['capacity', f.cap], ['累计搬运次数', f.moves]],
  doc: { size: '已经存放的元素个数', capacity: '当前这块内存最多能放几个', '累计搬运次数': '扩容时复制旧元素的总次数' },
  fig: { title: 'vector 的内存', hint: '容量不够时整块“搬家”。', draw(f) {
    let s = ''; const w = 28;
    for (let k = 0; k < f.cap; k++) { const x = 8 + k * w; s += '<rect class="cbox ' + (k < f.size ? (f.grew ? 'hot' : 'ok') : '') + '" x="' + x + '" y="20" width="' + (w - 3) + '" height="30" rx="3"/>' + (k < f.size ? tx(x + (w - 3) / 2, 40, k + 1, 'cval sm') : ''); }
    s += tx(8, 70, 'size = ' + f.size + '　capacity = ' + f.cap, 'fl', 'start');
    return SV(Math.max(320, 16 + f.cap * w), 80, s);
  } }
});

/* ---------- 首页小动画：变量格子 ---------- */
root.MCU_HERO = function (box, cap, active) {
  let i = 0; const a = [5, 2, 9, 1, 7];
  const draw = () => { const k = i % 4; let s = ''; a.forEach((v, j) => { s += '<rect class="cbox ' + (j === k || j === k + 1 ? 'hot' : '') + '" x="' + (10 + j * 60) + '" y="20" width="52" height="40" rx="4"/>' + '<text x="' + (36 + j * 60) + '" y="46" class="cval" text-anchor="middle">' + v + '</text><text x="' + (36 + j * 60) + '" y="78" class="caddr" text-anchor="middle">a[' + j + ']</text>'; });
    box.innerHTML = SV(320, 90, s); cap.textContent = 'if (a[' + k + '] > a[' + (k + 1) + ']) swap(&a[' + k + '], &a[' + (k + 1) + ']);';
    if (a[k] > a[k + 1]) { const t = a[k]; a[k] = a[k + 1]; a[k + 1] = t; } if (k === 3 && a.every((v, j) => !j || a[j - 1] <= v)) { a.splice(0, 5, 5, 2, 9, 1, 7); } };
  draw(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i++; draw(); }, 900);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
