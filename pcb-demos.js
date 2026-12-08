/* IKT · PCB 设计实验台演示库（原创）。结构与 linalg-demos.js 相同：
   { id, stage, tab, title, cfg, ctl, prob{d,look}, lang:'math', code(cfg)→步骤行, build(cfg)→帧数组, vars(f,cfg), doc, fig{title,hint,draw} }
   图都画在浅色底上：铜用 .pcu，基板 .pfr4，阻焊 .pmask，文字 .ptx。 */
(function (root) {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg pcbfig" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img"><rect class="pbg" x="0" y="0" width="' + w + '" height="' + h + '" rx="6"/>' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '" class="ptx ' + (cls || '') + '" text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const rect = (x, y, w, h, cls, rx) => '<rect class="' + cls + '" x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>';
const line = (x1, y1, x2, y2, cls) => '<line class="' + cls + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
const pl = (pts, cls) => '<polyline class="' + cls + '" points="' + pts.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
const dot = (x, y, cls, r) => '<circle class="' + (cls || 'pnode') + '" cx="' + x + '" cy="' + y + '" r="' + (r || 3) + '"/>';
const M$ = t => '$' + t + '$';
const D = [];

/* ---------- 数值与单位 ---------- */
const sig = (v, d) => { if (!isFinite(v)) return '∞'; const r = +v.toPrecision(d || 3); return String(Object.is(r, -0) ? 0 : r); };
const fx = (v, d) => { const r = +(+v).toFixed(d == null ? 2 : d); return String(Object.is(r, -0) ? 0 : r); };
/* 带前缀的单位：q(0.00394,'A') → 3.94\,\mathrm{mA}；qt 是画图用的纯文本 */
function pre(v, u) {
  const a = Math.abs(v);
  if (u === '\\Omega') return a >= 1e6 ? [1e-6, 'M'] : a >= 1e3 ? [1e-3, 'k'] : [1, ''];
  return a === 0 || a >= 1 ? [1, ''] : a >= 1e-3 ? [1e3, 'm'] : a >= 1e-6 ? [1e6, 'μ'] : a >= 1e-9 ? [1e9, 'n'] : [1e12, 'p'];
}
function q(v, u, d) {
  const [k, p] = pre(v, u), n = sig(v * k, d || 3);
  if (u === '\\Omega') return n + '\\,' + (p ? '\\mathrm{' + p + '\\Omega}' : '\\Omega');
  return n + '\\,' + (p === 'μ' ? '\\mu\\mathrm{' + u + '}' : '\\mathrm{' + p + u + '}');
}
const qq = (v, u, d) => M$(q(v, u, d));
function qt(v, u, d) { const [k, p] = pre(v, u); return sig(v * k, d || 3) + ' ' + p + (u === '\\Omega' ? 'Ω' : u); }
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
const E96 = [100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976];
function series(S, v) { const e = Math.floor(Math.log10(v)) - Math.round(Math.log10(S[0])); const base = Math.pow(10, e); const all = []; for (const m of [base / 10, base, base * 10]) for (const s of S) all.push(+(s * m).toPrecision(4)); return all.sort((a, b) => a - b); }
const ceilIn = (S, v) => series(S, v).find(x => x >= v * (1 - 1e-9));
const nearIn = (S, v) => series(S, v).reduce((b, x) => Math.abs(Math.log(x / v)) < Math.abs(Math.log(b / v)) ? x : b);
const around = (S, v) => { const a = series(S, v), i = a.findIndex(x => x >= v * (1 - 1e-9)); return a.slice(Math.max(0, i - 2), i + 3); };

/* ---------- 原理图小部件 ---------- */
function resH(x, y, w, cls) { return line(x, y, x + 8, y, 'pw') + rect(x + 8, y - 6, w - 16, 12, 'pres ' + (cls || ''), 2) + line(x + w - 8, y, x + w, y, 'pw'); }
function resV(x, y, h, cls) { return line(x, y, x, y + 8, 'pw') + rect(x - 6, y + 8, 12, h - 16, 'pres ' + (cls || ''), 2) + line(x, y + h - 8, x, y + h, 'pw'); }
function diodeV(x, y, h, on, cls) {   /* 阳极在上，阴极在下 */
  const m = y + h / 2;
  return line(x, y, x, m - 8, 'pw') + '<polygon class="pdio ' + (on ? 'on ' : '') + (cls || '') + '" points="' + (x - 8) + ',' + (m - 8) + ' ' + (x + 8) + ',' + (m - 8) + ' ' + x + ',' + (m + 6) + '"/>' + line(x - 8, m + 6, x + 8, m + 6, 'pw thick') + line(x, m + 6, x, y + h, 'pw') +
    (on ? '<path class="pray" d="M' + (x + 11) + ' ' + (m - 4) + 'l8 -6M' + (x + 12) + ' ' + (m + 3) + 'l8 -6"/>' : '');
}
const gnd = (x, y) => line(x, y, x, y + 6, 'pw') + line(x - 9, y + 6, x + 9, y + 6, 'pw thick') + line(x - 5, y + 10, x + 5, y + 10, 'pw') + line(x - 2, y + 14, x + 2, y + 14, 'pw');
const rail = (x, y, s) => line(x - 12, y, x + 12, y, 'pw thick') + tx(x, y - 6, s, 'sm b');
const tag = (x, y, s, cls, a) => tx(x, y, s, 'sm ' + (cls || ''), a || 'start');
function stageRow(x, y, names, cur, st) {   /* 一排流程方框：st[i] = 'ok' | 'bad' | 'warn' | '' */
  let s = ''; const w = 66, g = 8;
  names.forEach((n, i) => {
    const X = x + i * (w + g), c = (i === cur ? ' on' : '') + (st && st[i] ? ' ' + st[i] : '');
    s += '<g class="pst' + c + '">' + rect(X, y, w, 40, 'pstb', 4) + tx(X + w / 2, y + 17, n[0], 'b') + tx(X + w / 2, y + 32, n[1], 'xs mut') + '</g>';
    if (i < names.length - 1) s += line(X + w, y + 20, X + w + g, y + 20, 'pw');
  });
  return s;
}

/* ===================================================================
   第 1 课：从需求到成品，错误在哪一步暴露
   =================================================================== */
const FLOW = [['需求', '一句话'], ['电路', '算参数'], ['原理图', 'ERC'], ['PCB', 'DRC'], ['文件', 'Gerber'], ['实物', '上电']];
const FLOWERR = {
  none: { at: -1, seen: -1, t: '没有错误' },
  value: { at: 1, seen: 5, t: '电阻写成 $33\\,\\Omega$（应为 $330\\,\\Omega$）' },
  loop: { at: 2, seen: 2, t: 'LED 阴极没接到 GND（漏了返回路径）' },
  clear: { at: 3, seen: 3, t: '两根不同网络的线间距只有 $0.1\\,\\mathrm{mm}$' },
  polar: { at: 3, seen: 5, t: 'LED 封装的焊盘编号和实物极性相反' }
};
D.push({
  id: 'flow', stage: 0, tab: '从需求到成品', title: '错误在哪一步暴露', cfg: { err: 'value' },
  ctl: [{ k: 'err', label: '放进一个错误', type: 'select', opts: [['none', '不放错误'], ['value', '电阻值写错'], ['loop', '漏接返回路径'], ['clear', '两根线靠得太近'], ['polar', 'LED 封装极性反了']] }],
  prob: { d: '做一块最简单的电源指示灯板：USB 的 $5\\,\\mathrm V$ 经过 $330\\,\\Omega$ 电阻点亮一颗红色 LED。从需求一路走到实物，每一步都做这一步该做的检查。选一种错误放进去，看它在哪一步被发现，发现得越晚，改起来越贵。', look: '上面六个方框是流程，黑底的是当前这一步，红框表示在这一步发现了错误。下面是这块板子的电路，右边变量表里有“改起来要花多少”。' },
  lang: 'math',
  code: () => ['① 需求：插上 USB，LED 亮起表示有电', '② 电路：$R=(5-2)\\div I$，取 $330\\,\\Omega$', '③ 原理图：画连接，运行电气检查（ERC）', '④ PCB：布局布线，运行规则检查（DRC）', '⑤ 文件：导出 Gerber、钻孔、BOM 交给板厂', '⑥ 实物：焊接、上电、测量'],
  build(c) {
    const E = FLOWERR[c.err], F = [];
    const cost = ['改一句话', '改一个数字', '改原理图', '改 PCB', '重新出文件', '飞线或重新打板'];
    for (let i = 0; i < 6; i++) {
      let res = 'ok', note = '';
      const caught = i === E.seen, hidden = E.at >= 0 && i >= E.at && i < E.seen;
      if (i === 0) note = '需求：插上 USB，LED 亮起来表示有电。电源 $5\\,\\mathrm V$，红色 LED 压降约 $2\\,\\mathrm V$。';
      if (i === 1) note = c.err === 'value' ? '算出 $R=(5-2)\\div0.009\\approx330\\,\\Omega$，可是记到原理图上时写成了 $33\\,\\Omega$。**这一步没有任何工具会报错。**' : '算出 $R=(5-2)\\div0.009\\approx330\\,\\Omega$，电流约 $9.1\\,\\mathrm{mA}$。';
      if (i === 2) note = c.err === 'loop' ? 'ERC 报告：**D1 第 2 脚（阴极）没有连接**。回路断了，在这里改一根线就行。' : c.err === 'value' ? 'ERC 通过。它只检查“有没有接”，不检查 $33\\,\\Omega$ 对不对。' : 'ERC 通过：每只引脚都接上了，没有两个输出顶在一起。';
      if (i === 3) note = c.err === 'clear' ? 'DRC 报告：**间距 $0.10\\,\\mathrm{mm}$ 小于规则 $0.15\\,\\mathrm{mm}$**。把线挪开再查一次。' : c.err === 'polar' ? 'DRC 通过。封装里阴极分到了 1 号焊盘，实物却是 2 号脚为阴极，**几何上一切正常，DRC 看不出来**。' : 'DRC 通过：间距、线宽、孔径都满足规则，所有飞线都连成了铜。';
      if (i === 4) note = 'Gerber 和钻孔文件导出成功。文件忠实地记录了 PCB 上的图形，' + (hidden ? '**错误也一起被记录了下来**。' : '包括所有已经检查过的修改。');
      if (i === 5) note = c.err === 'value' ? '上电：LED 电流 $(5-2)\\div33\\approx91\\,\\mathrm{mA}$，远超 $20\\,\\mathrm{mA}$，**LED 很快烧毁**。要换电阻，板子已经做好了。' : c.err === 'polar' ? '上电：**LED 不亮**。量一下发现 LED 反向偏置，只能把它拆下来转个方向焊，或者重新打板。' : '上电：LED 亮了，电流约 $9.1\\,\\mathrm{mA}$。';
      if (caught) res = 'bad'; else if (hidden) res = 'hide';
      F.push({ line: i, i, res, note, cost: caught ? cost[i] : '—', found: E.seen >= 0 && i >= E.seen });
    }
    return F;
  },
  vars: (f, c) => { const E = FLOWERR[c.err]; return [['当前步骤', FLOW[f.i][0] + ' · ' + FLOW[f.i][1]], ['放进的错误', E.t], ['错误埋在', E.at < 0 ? '—' : FLOW[E.at][0]], ['这一步的检查', f.res === 'bad' ? '发现错误' : f.res === 'hide' ? '通过（但错误还在）' : '通过'], ['修改代价', f.cost]]; },
  doc: { '当前步骤': '流程里的第几步，以及这一步做的检查', '放进的错误': '在上面下拉框里选的那种错误', '错误埋在': '错误是在哪一步写进设计的', '这一步的检查': '这一步的工具或测量能否发现它', '修改代价': '在发现它的那一步修改需要做什么' },
  fig: { title: '设计流程与电路', hint: '黑底：当前步骤 · 红框：在这一步发现 · 灰色斜纹：错误还藏着', draw(f, c) {
    const E = FLOWERR[c.err], st = FLOW.map((_, i) => i > f.i ? '' : i === E.seen ? 'bad' : (E.at >= 0 && i >= E.at && i < E.seen) ? 'hide' : 'ok');
    let s = stageRow(12, 14, FLOW, f.i, st);
    /* 电路 */
    const ox = 70, oy = 96, broke = c.err === 'loop' && f.i === 2, rev = c.err === 'polar' && f.i >= 5, burn = c.err === 'value' && f.i >= 5;
    const lit = f.i >= 5 && !rev && !burn;
    s += rail(ox, oy, '+5V') + line(ox, oy, ox, oy + 8, 'pw') + resV(ox, oy + 8, 56, c.err === 'value' && f.i >= 1 ? 'bad' : '') + tag(ox + 12, oy + 40, 'R1 ' + (c.err === 'value' && f.i >= 1 ? '33 Ω' : '330 Ω'), c.err === 'value' && f.i >= 1 ? 'hot' : '');
    s += diodeV(ox, oy + 64, 52, lit, burn ? 'bad' : rev ? 'bad' : '') + tag(ox + 14, oy + 96, rev ? 'D1（装反）' : burn ? 'D1（烧毁）' : 'D1 红色', rev || burn ? 'hot' : '');
    s += broke ? line(ox, oy + 116, ox, oy + 124, 'pw') + tx(ox + 30, oy + 132, '× 断开', 'sm hot') : line(ox, oy + 116, ox, oy + 126, 'pw') + gnd(ox, oy + 126);
    if (lit) s += '<path class="pcur" d="M' + (ox - 16) + ' ' + (oy + 10) + 'v120"/>' + tx(ox - 22, oy + 70, '9.1 mA', 'sm ok', 'end');
    if (burn) s += tx(ox - 22, oy + 70, '91 mA', 'sm hot', 'end');
    /* 板子示意 */
    const bx = 230, by = 96;
    s += rect(bx, by, 220, 140, 'pmaskbd', 8) + tx(bx + 110, by + 16, f.i >= 3 ? 'PCB 顶层' : 'PCB（未布线）', 'sm mut');
    s += rect(bx + 30, by + 50, 14, 10, 'pcu') + rect(bx + 62, by + 50, 14, 10, 'pcu') + tx(bx + 53, by + 44, 'R1', 'xs');
    s += rect(bx + 130, by + 50, 14, 10, 'pcu') + rect(bx + 162, by + 50, 14, 10, 'pcu') + tx(bx + 153, by + 44, 'D1', 'xs');
    s += tx(c.err === 'polar' && f.i >= 3 ? bx + 137 : bx + 169, by + 75, '1', 'xs mut') + tx(c.err === 'polar' && f.i >= 3 ? bx + 169 : bx + 137, by + 75, '2', 'xs mut');
    s += rect(bx + 16, by + 104, 30, 18, 'pcu') + tx(bx + 31, by + 135, 'USB', 'xs');
    if (f.i >= 3) {
      s += pl([[bx + 37, by + 55], [bx + 37, by + 30], [bx + 22, by + 30], [bx + 22, by + 104]], 'ptr');
      s += pl([[bx + 76, by + 55], [bx + 130, by + 55]], 'ptr');
      s += pl([[bx + 176, by + 55], [bx + 200, by + 55], [bx + 200, by + 128], [bx + 46, by + 128], [bx + 46, by + 116]], 'ptr');
      if (c.err === 'clear' && f.i === 3) s += pl([[bx + 70, by + 86], [bx + 190, by + 86]], 'ptr b') + rect(bx + 120, by + 80, 30, 12, 'pdrc', 2) + tx(bx + 135, by + 103, '0.10 mm', 'xs hot');
    }
    return SV(472, 250, s);
  } }
});

/* ===================================================================
   第 2 课：两根线怎样交叉
   =================================================================== */
const VIAM = {
  single: '同一层直接交叉', novia: '换到底层，但没打过孔', via: '换到底层，两端各打一个过孔', bad: '过孔打在 VCC 的铜上'
};
D.push({
  id: 'via', stage: 1, tab: '两根线交叉', title: '过孔与换层', cfg: { mode: 'single' },
  ctl: [{ k: 'mode', label: 'SIG 怎样穿过 VCC', type: 'select', opts: Object.entries(VIAM) }],
  prob: { d: '板上有两根不同网络的线：VCC 从左到右横穿板子，SIG 要从上面的焊盘走到下面的焊盘，必须和 VCC 交叉。选一种走法，看俯视图和剖面图，再做一次连通检查：SIG 的两端是否连通？SIG 和 VCC 有没有短路？', look: '左边是俯视图：顶层铜是橙色，底层铜是蓝绿色，过孔是带黑点的圆。右边是交叉处的剖面：上下两层铜中间夹着绝缘的基板。' },
  lang: 'math',
  code: () => ['① 顶层画 VCC：从左焊盘到右焊盘', '② 画 SIG：从上焊盘出发', '③ SIG 经过 VCC 所在的位置', '④ 看交叉处的剖面', '⑤ 连通检查：SIG 两端是否连通', '⑥ 短路检查：SIG 与 VCC 是否相通'],
  build(c) {
    const m = c.mode, F = [];
    const open = m === 'novia', short = m === 'single' || m === 'bad';
    F.push({ line: 0, st: 0, note: '顶层画一根 VCC，从左边的焊盘一直通到右边。' });
    F.push({ line: 1, st: 1, note: 'SIG 从上面的焊盘出发，要到下面的焊盘去，路上必须越过 VCC。' });
    F.push({ line: 2, st: 2, note: m === 'single' ? 'SIG 也画在**顶层**，直接从 VCC 上面压过去。两块铜在同一层相碰，就连成了一块。' : m === 'novia' ? 'SIG 在交叉前切到**底层**，过了交叉点再切回顶层。但切换的地方**没有放过孔**，只是线换了颜色。' : m === 'via' ? 'SIG 在交叉前打一个过孔到**底层**，从 VCC 下面穿过去，再打一个过孔回到顶层。' : 'SIG 打过孔换到底层，可是第一个过孔**正好落在 VCC 的铜上**。过孔会穿透每一层。' });
    F.push({ line: 3, st: 3, note: m === 'single' ? '剖面：顶层只有一块铜，VCC 和 SIG 已经是同一块。' : m === 'novia' ? '剖面：顶层的 VCC 和底层的 SIG 之间隔着基板，互不相通；但 SIG 的顶层段和底层段之间**也隔着基板**。' : m === 'via' ? '剖面：顶层 VCC、底层 SIG 之间隔着约 $1.6\\,\\mathrm{mm}$ 的基板，互相绝缘。过孔孔壁镀铜，只连通 SIG 自己的上下两段。' : '剖面：过孔的铜壁从顶层一直通到底层，顶层那一圈正好压在 VCC 上，把 VCC 和 SIG 连在了一起。' });
    F.push({ line: 4, st: 4, open, note: open ? 'SIG 的上焊盘和下焊盘**不连通**：顶层段和底层段之间没有导电通道。软件里会留着一根飞线，DRC 报“未连接”。' : 'SIG 的上焊盘和下焊盘连通。' });
    F.push({ line: 5, st: 5, open, short, note: short ? '**SIG 和 VCC 短路**。上电后 SIG 被钉在电源电压上，它连接的芯片引脚可能被损坏。DRC 会报“不同网络的铜重叠”。' : open ? 'SIG 和 VCC 没有短路，但 SIG 本身是断的，电路照样不工作。' : 'SIG 与 VCC 互相绝缘，SIG 两端连通。**这才是正确的“立交”**。' });
    return F;
  },
  vars: (f, c) => [['走法', VIAM[c.mode]], ['SIG 两端连通', f.st < 4 ? '—' : f.open ? '否' : '是'], ['SIG 与 VCC 短路', f.st < 5 ? '—' : f.short ? '是' : '否'], ['过孔数', c.mode === 'via' || c.mode === 'bad' ? '2' : '0'], ['结论', f.st < 5 ? '—' : f.short ? '短路，必须改' : f.open ? '断路，必须改' : '正确']],
  doc: { '走法': 'SIG 越过 VCC 的方式', 'SIG 两端连通': '上焊盘到下焊盘有没有连续的导电路径', 'SIG 与 VCC 短路': '两个不同网络的铜有没有接触', '过孔数': '孔壁镀铜的小孔，把不同层的同一网络连起来', '结论': '这种走法能不能用' },
  fig: { title: '俯视图与剖面', hint: '橙色：顶层铜 · 蓝绿：底层铜 · 圆：过孔', draw(f, c) {
    const m = c.mode; let s = '';
    const X0 = 14, Y0 = 26;
    s += rect(X0, Y0, 200, 190, 'pboard', 6) + tx(X0 + 100, Y0 - 8, '俯视图', 'sm mut');
    const vy = Y0 + 95;
    s += rect(X0 + 12, vy - 9, 20, 18, 'pcu') + rect(X0 + 168, vy - 9, 20, 18, 'pcu') + tx(X0 + 22, vy + 26, 'VCC', 'xs');
    s += pl([[X0 + 32, vy], [X0 + 168, vy]], 'ptr w');
    const sx = X0 + 100;
    s += rect(sx - 9, Y0 + 12, 18, 18, 'pcu') + rect(sx - 9, Y0 + 160, 18, 18, 'pcu') + tx(sx + 30, Y0 + 25, 'SIG', 'xs');
    if (f.st >= 1) s += pl([[sx, Y0 + 30], [sx, Y0 + 55]], 'ptr');
    if (f.st >= 2) {
      if (m === 'single') s += pl([[sx, Y0 + 55], [sx, Y0 + 160]], 'ptr');
      else {
        const v1 = m === 'bad' ? vy : vy - 34, v2 = vy + 34;
        s += pl([[sx, Y0 + 55], [sx, v1]], 'ptr') + pl([[sx, v1], [sx, v2]], 'ptr b') + pl([[sx, v2], [sx, Y0 + 160]], 'ptr');
        if (m !== 'novia') s += dot(sx, v1, 'pvia', 7) + dot(sx, v1, 'pdrill', 2.6) + dot(sx, v2, 'pvia', 7) + dot(sx, v2, 'pdrill', 2.6);
        else s += dot(sx, v1, 'pgap', 5) + dot(sx, v2, 'pgap', 5);
      }
    }
    if (f.st >= 5 && f.short) s += '<circle class="pshort" cx="' + sx + '" cy="' + vy + '" r="16"/>';
    if (f.st >= 4 && f.open) s += tx(sx + 18, vy - 30, '断', 'sm hot', 'start') + tx(sx + 18, vy + 40, '断', 'sm hot', 'start');
    /* 剖面 */
    const cx = 236, cy = 70, W = 220;
    s += tx(cx + W / 2, Y0 - 8, '交叉处剖面', 'sm mut');
    if (f.st >= 3) {
      s += rect(cx, cy + 14, W, 52, 'pfr4') + tx(cx + W / 2, cy + 45, 'FR-4 基板（绝缘）', 'xs mut');
      s += rect(cx + 10, cy + 4, W - 20, 10, 'pcu') + tx(cx + 14, cy - 2, '顶层 VCC', 'xs', 'start');
      if (m === 'single') s += rect(cx + 95, cy - 2, 30, 16, 'pcu hot') + tx(cx + W - 10, cy - 2, 'SIG 压在 VCC 上', 'xs hot', 'end');
      else {
        s += rect(cx + 20, cy + 66, W - 40, 10, 'pcub') + tx(cx + 24, cy + 92, '底层 SIG', 'xs', 'start');
        if (m === 'bad') s += rect(cx + 103, cy + 4, 14, 72, 'pcu hot') + rect(cx + 107, cy + 4, 6, 72, 'pdrillr') + tx(cx + W - 10, cy + 92, '过孔连通了两层', 'xs hot', 'end');
        else s += tx(cx + W - 10, cy + 92, '上下隔开，互不相通', 'xs ok', 'end');
      }
      if (m === 'via' || m === 'novia') {
        const yy = cy + 118; s += tx(cx + W / 2, yy - 8, 'SIG 换层处剖面', 'xs mut');
        s += rect(cx + 40, yy + 10, 140, 40, 'pfr4') + rect(cx + 40, yy, 60, 10, 'pcu') + rect(cx + 120, yy + 50, 60, 10, 'pcub');
        if (m === 'via') s += rect(cx + 100, yy, 20, 60, 'pcu') + rect(cx + 106, yy, 8, 60, 'pdrillr') + tx(cx + 196, yy + 34, '孔壁镀铜', 'xs ok', 'start');
        else s += tx(cx + 196, yy + 34, '中间是绝缘的', 'xs hot', 'start');
      }
    }
    return SV(472, 236, s);
  } }
});

/* ===================================================================
   第 3 课：读元件标记
   =================================================================== */
const COLORS = ['黑', '棕', '红', '橙', '黄', '绿', '蓝', '紫', '灰', '白'];
const CHEX = ['#1d1e22', '#7a4a26', '#c5462c', '#e07a2c', '#e8c34a', '#4f8a4c', '#3d6fa8', '#7d5aa6', '#8a877b', '#f7f4ec'];
const CODES = {
  b4: { k: 'band', t: '色环电阻 · 棕 黑 橙 金', bands: [1, 0, 3, 'g'], dig: 2, base: 'Ω' },
  b5: { k: 'band', t: '色环电阻 · 棕 黑 黑 红 棕', bands: [1, 0, 0, 2, 'b'], dig: 3, base: 'Ω' },
  b4b: { k: 'band', t: '色环电阻 · 黄 紫 棕 金', bands: [4, 7, 1, 'g'], dig: 2, base: 'Ω' },
  r472: { k: 'smd', t: '贴片电阻 · 472', code: '472', base: 'Ω' },
  r104: { k: 'smd', t: '贴片电阻 · 104', code: '104', base: 'Ω' },
  r5112: { k: 'smd', t: '贴片电阻 · 5112', code: '5112', base: 'Ω' },
  r4r7: { k: 'r', t: '贴片电阻 · 4R7', code: '4R7', base: 'Ω' },
  c104: { k: 'smd', t: '陶瓷电容 · 104', code: '104', base: 'pF' },
  c226: { k: 'smd', t: '钽电容 · 226', code: '226', base: 'pF' },
  l331: { k: 'smd', t: '电感 · 331', code: '331', base: 'μH' },
  l4r7: { k: 'r', t: '电感 · 4R7', code: '4R7', base: 'μH' }
};
const baseTex = b => b === 'Ω' ? '\\Omega' : b === 'pF' ? '\\mathrm{pF}' : '\\mu\\mathrm H';
function codeValue(c) {
  if (c.k === 'band') { const d = c.bands.slice(0, c.dig).join(''), m = c.bands[c.dig]; return { d: +d, m, v: +d * Math.pow(10, m), tol: c.bands[c.dig + 1] === 'g' ? '\\pm5\\%' : c.bands[c.dig + 1] === 'b' ? '\\pm1\\%' : '\\pm10\\%' }; }
  if (c.k === 'r') { const v = parseFloat(c.code.replace('R', '.')); return { d: c.code.replace('R', '.'), m: null, v, tol: '' }; }
  const d = +c.code.slice(0, -1), m = +c.code.slice(-1); return { d, m, v: d * Math.pow(10, m), tol: '' };
}
function niceVal(v, base) {
  if (base === 'Ω') return q(v, '\\Omega');
  if (base === 'pF') { const F = v * 1e-12; return v >= 1e6 ? sig(v / 1e6) + '\\,\\mu\\mathrm F' : v >= 1e3 ? sig(v / 1e3) + '\\,\\mathrm{nF}' : sig(v) + '\\,\\mathrm{pF}'; }
  return v >= 1000 ? sig(v / 1000) + '\\,\\mathrm{mH}' : sig(v) + '\\,\\mu\\mathrm H';
}
D.push({
  id: 'mark', stage: 2, tab: '读元件标记', title: '有效数字 × 倍率 × 基础单位', cfg: { c: 'r104' },
  ctl: [{ k: 'c', label: '元件标记', type: 'select', opts: Object.entries(CODES).map(([k, v]) => [k, v.t]) }],
  prob: { d: '电阻、电容、电感的数值标记用的是同一套读法：**有效数字 × 10 的几次方，再接上这种元件的基础单位**。选一个标记，一步一步拆开。试着先选“贴片电阻 · 104”，再选“陶瓷电容 · 104”，对比两个结果。', look: '图上方是元件的样子，下面三个格子是拆出来的有效数字、倍率和基础单位。变量表里有换算成常用单位后的结果。' },
  lang: 'math',
  code: c => { const C = CODES[c.c]; return C.k === 'band' ? ['① 找误差环（金、银或离得稍远的那一环），从另一头读', '② 前 ' + C.dig + ' 环是有效数字', '③ 第 ' + (C.dig + 1) + ' 环是倍率 $10^m$', '④ 数值 $=$ 有效数字 $\\times10^m\\ \\Omega$', '⑤ 最后一环是误差', '⑥ 换成常用单位'] : C.k === 'r' ? ['① 认出元件种类，确定基础单位', '② 字母 R 代表小数点', '③ 读出数值', '④ 接上基础单位', '⑤ 核对还要查的参数'] : ['① 认出元件种类，确定基础单位', '② 前 ' + (C.code.length - 1) + ' 位是有效数字', '③ 最后一位 $m$：后面补 $m$ 个 0', '④ 数值 $=$ 有效数字 $\\times10^m$', '⑤ 换成常用单位', '⑥ 核对还要查的参数']; },
  build(c) {
    const C = CODES[c.c], V = codeValue(C), F = [], bt = baseTex(C.base), nv = niceVal(V.v, C.base);
    const kind = C.base === 'Ω' ? '电阻' : C.base === 'pF' ? '电容' : '电感';
    const more = C.base === 'Ω' ? '额定功率、精度和封装' : C.base === 'pF' ? '耐压、介质类型' + (C.t.includes('钽') ? '和**极性**（钽电容有极性）' : '') : '额定电流、饱和电流和直流电阻';
    if (C.k === 'band') {
      F.push({ line: 0, st: 0, note: '误差环是' + (C.bands[C.dig + 1] === 'g' ? '金色' : '棕色') + '，在右端，所以从左往右读。' });
      F.push({ line: 1, st: 1, note: '前 ' + C.dig + ' 环：' + C.bands.slice(0, C.dig).map(b => COLORS[b] + ' ' + b).join('、') + '，有效数字是 ' + M$(V.d) + '。' });
      F.push({ line: 2, st: 2, note: '第 ' + (C.dig + 1) + ' 环是' + COLORS[V.m] + '色，代表 ' + V.m + '，倍率 ' + M$('10^{' + V.m + '}') + '。' });
      F.push({ line: 3, st: 3, note: M$(V.d + '\\times10^{' + V.m + '}=' + V.v + '\\,\\Omega') + '。' });
      F.push({ line: 4, st: 4, note: '误差环' + (C.bands[C.dig + 1] === 'g' ? '金色 ' + M$('\\pm5\\%') : '棕色 ' + M$('\\pm1\\%')) + '。实际阻值在 ' + M$(q(V.v * (C.bands[C.dig + 1] === 'g' ? 0.95 : 0.99), '\\Omega') + '\\sim' + q(V.v * (C.bands[C.dig + 1] === 'g' ? 1.05 : 1.01), '\\Omega')) + ' 之间都算合格。' });
      F.push({ line: 5, st: 5, note: '结果 ' + M$(nv) + '。' + (C.dig === 3 ? '五环电阻多一位有效数字，常见于 ' + M$('\\pm1\\%') + ' 的精密电阻。' : '') });
    } else if (C.k === 'r') {
      F.push({ line: 0, st: 0, note: '这是' + kind + '，数字标记的基础单位是 ' + M$(bt) + '。' });
      F.push({ line: 1, st: 1, note: '数值小于 10 时，用字母 R 代替小数点：' + C.code + ' 读作 ' + V.d + '。' });
      F.push({ line: 2, st: 2, note: '数值是 ' + M$(V.d) + '。' });
      F.push({ line: 3, st: 3, note: '接上基础单位：' + M$(nv) + '。' });
      F.push({ line: 4, st: 4, note: '数值只是第一步，' + kind + '还要核对' + more + '。' });
    } else {
      F.push({ line: 0, st: 0, note: '这是' + kind + '。三位数字码的基础单位：电阻是 ' + M$('\\Omega') + '，电容是 ' + M$('\\mathrm{pF}') + '，电感是 ' + M$('\\mu\\mathrm H') + '。这里用 ' + M$(bt) + '。' });
      F.push({ line: 1, st: 1, note: '前 ' + (C.code.length - 1) + ' 位 ' + C.code.slice(0, -1) + ' 是有效数字。' });
      F.push({ line: 2, st: 2, note: '最后一位是 ' + V.m + '，表示后面补 ' + V.m + ' 个 0，倍率 ' + M$('10^{' + V.m + '}') + '。' });
      F.push({ line: 3, st: 3, note: M$(V.d + '\\times10^{' + V.m + '}=' + V.v.toLocaleString('en').replace(/,/g, '\\,') + '\\,' + bt) + '。' });
      F.push({ line: 4, st: 4, note: '换成常用单位：' + M$(nv) + (C.base === 'pF' && V.v >= 1e5 && V.v < 1e6 ? '，也就是 ' + M$(sig(V.v / 1e6) + '\\,\\mu\\mathrm F') : '') + '。' + (C.code === '104' ? (C.base === 'Ω' ? '同样印着 104 的陶瓷电容是 ' + M$('100\\,\\mathrm{nF}') + '，因为基础单位不同。' : '同样印着 104 的贴片电阻是 ' + M$('100\\,\\mathrm{k\\Omega}') + '，因为基础单位不同。') : '') });
      F.push({ line: 5, st: 5, note: '数值只是第一步，' + kind + '还要核对' + more + '。' });
    }
    F.forEach(x => { x.V = V; x.nv = nv; x.C = C; });
    return F;
  },
  vars: f => [['元件', f.C.t.split(' · ')[0]], ['标记', f.C.k === 'band' ? f.C.bands.slice(0, -1).map(b => COLORS[b]).join(' ') + ' ' + (f.C.bands[f.C.bands.length - 1] === 'g' ? '金' : '棕') : f.C.code], ['有效数字', f.st >= 1 ? String(f.V.d) : '—'], ['倍率', f.st >= 2 && f.V.m != null ? M$('10^{' + f.V.m + '}') : f.st >= 2 ? '—（R 记法）' : '—'], ['数值', f.st >= 3 ? M$(f.nv) : '—']],
  doc: { '元件': '电阻、电容还是电感，决定基础单位', '标记': '印在元件上的色环或数字', '有效数字': '标记里代表数值本身的那几位', '倍率': '10 的几次方，也就是有效数字后面补几个 0', '数值': '换成常用单位后的结果' },
  fig: { title: '元件与它的标记', hint: '有效数字 × 倍率 × 基础单位', draw(f) {
    const C = f.C, V = f.V; let s = '';
    if (C.k === 'band') {
      s += line(40, 60, 110, 60, 'pleg') + line(330, 60, 400, 60, 'pleg') + rect(110, 34, 220, 52, 'pbody', 22);
      const n = C.bands.length, xs = C.bands.map((b, i) => i < n - 1 ? 140 + i * 34 : 300);
      C.bands.forEach((b, i) => { const col = b === 'g' ? '#c9a646' : b === 'b' ? CHEX[1] : CHEX[b]; const on = (i < C.dig && f.st >= 1) || (i === C.dig && f.st >= 2) || (i === n - 1 && f.st >= 4) || f.st === 0 && i === n - 1;
        s += '<rect x="' + (xs[i] - 7) + '" y="34" width="14" height="52" fill="' + col + '" class="pband' + (on ? ' on' : '') + '"/>'; if (f.st >= 1) s += tx(xs[i], 104, b === 'g' ? '金' : b === 'b' && i === n - 1 ? '棕' : COLORS[b], 'xs'); });
    } else {
      const isC = C.base === 'pF', isL = C.base === 'μH';
      s += rect(150, 30, 140, 60, isC ? 'pcap' : isL ? 'pind' : 'pchip', 4) + rect(150, 30, 18, 60, 'pterm') + rect(272, 30, 18, 60, 'pterm');
      s += tx(220, 70, C.code, 'big ' + (isC ? '' : 'w'));
    }
    const y = 130, cells = [['有效数字', f.st >= 1 ? String(V.d) : '?'], ['倍率', f.st >= 2 ? (V.m == null ? 'R = 小数点' : '× 10^' + V.m) : '?'], ['基础单位', f.st >= (C.k === 'band' ? 3 : 0) ? C.base : '?']];
    cells.forEach(([h, v], i) => { const X = 40 + i * 132; s += rect(X, y, 118, 46, 'pcell' + (f.st >= i + 1 ? ' on' : ''), 4) + tx(X + 59, y + 16, h, 'xs mut') + tx(X + 59, y + 36, v, 'b'); });
    if (f.st >= 3) s += tx(220, y + 76, '= ' + qt(C.base === 'Ω' ? V.v : C.base === 'pF' ? V.v * 1e-12 : V.v * 1e-6, C.base === 'Ω' ? '\\Omega' : C.base === 'pF' ? 'F' : 'H'), 'big hot');
    return SV(440, 226, s);
  } }
});

/* ===================================================================
   第 4 课：LED 限流电阻
   =================================================================== */
const LEDS = { red: ['红色', 2.0], yellow: ['黄色', 2.1], green: ['绿色（高亮）', 2.9], blue: ['蓝色', 3.0], white: ['白色', 3.1] };
const PKG = { '0402': ['0402', 1 / 16], '0603': ['0603', 1 / 10], '0805': ['0805', 1 / 8] };
D.push({
  id: 'ledr', stage: 3, tab: 'LED 限流电阻', title: '从 KVL 到 E24 标准值', cfg: { vcc: 5, led: 'red', ma: 10, pkg: '0603' },
  ctl: [{ k: 'vcc', label: '电源电压', type: 'select', num: true, opts: [[3.3, '3.3 V'], [5, '5 V'], [12, '12 V']] },
    { k: 'led', label: 'LED 颜色', type: 'select', opts: Object.entries(LEDS).map(([k, v]) => [k, v[0] + '（约 ' + v[1] + ' V）']) },
    { k: 'ma', label: '目标电流', min: 1, max: 25, step: 1, fmt: v => v + ' mA' },
    { k: 'pkg', label: '电阻封装', type: 'select', opts: Object.entries(PKG).map(([k, v]) => [k, v[0] + '（' + (v[1] === 0.1 ? '1/10' : v[1] === 0.125 ? '1/8' : '1/16') + ' W）']) }],
  prob: { d: '电源经过一只电阻点亮一颗 LED。沿回路走一圈：电源电压 = LED 压降 + 电阻压降。由此算出电阻，再到 E24 系列里取一个**不小于计算值**的标准阻值，反算实际电流，最后检查电阻发热和 LED 电流有没有超标。', look: '左边是回路，标着每一段的电压；右边是 E24 系列在计算值附近的几个标准值，红色的是选中的那个。' },
  lang: 'math',
  code: c => ['$U_R=U_{CC}-U_F$', '$R=U_R\\,/\\,I$', '取 E24 中 $\\ge R$ 的最小值', '$I_{\\text{实}}=U_R\\,/\\,R_{E24}$', '$P=I_{\\text{实}}^2R_{E24}$，和封装额定功率比较', 'LED 电流不超过 $20\\,\\mathrm{mA}$（常见指示灯的额定值）'],
  build(c) {
    const Vf = LEDS[c.led][1], Ur = c.vcc - Vf, I = c.ma / 1000, F = [], Pr = PKG[c.pkg][1];
    const base = { Vf, Ur, I };
    F.push(Object.assign({ line: 0, st: 0, note: '沿回路走一圈：' + M$(q(c.vcc, 'V') + '=' + q(Vf, 'V') + '+U_R') + '，电阻要分到 ' + M$('U_R=' + fx(c.vcc) + '-' + fx(Vf, 1) + '=' + fx(Ur) + '\\,\\mathrm V') + '。' + (Ur <= 0.05 ? '**电源电压不比 LED 压降高，LED 点不亮。**换高一点的电源，或者换压降小的 LED。' : Ur < 0.6 ? '电阻只分到很小的电压，LED 压降稍有偏差，电流就会变化很大。' : '') }, base));
    if (Ur <= 0.05) return F;
    const R = Ur / I, Re = ceilIn(E24, R), Ia = Ur / Re, P = Ia * Ia * Re;
    Object.assign(base, { R, Re, Ia, P });
    F.push(Object.assign({ line: 1, st: 1, note: M$('R=' + fx(Ur) + '\\div' + sig(I) + '=' + sig(R, 4) + '\\,\\Omega') + '。电阻只有标准值，这个数多半买不到。' }, base));
    F.push(Object.assign({ line: 2, st: 2, note: (Math.abs(Re - R) < 1e-6 ? 'E24 系列里正好有 ' + M$(q(Re, '\\Omega')) + '。' : 'E24 系列里比 ' + M$(sig(R, 4) + '\\,\\Omega') + ' 大的最小值是 ' + M$(q(Re, '\\Omega')) + '。') + '往大取，电流只会比目标略小，不会超过。' }, base));
    F.push(Object.assign({ line: 3, st: 3, note: '实际电流 ' + M$('I=' + fx(Ur) + '\\div' + sig(Re) + '\\approx' + q(Ia, 'A')) + (Math.abs(Re - R) < 1e-6 ? '，正好等于目标。' : '，比目标 ' + M$(c.ma + '\\,\\mathrm{mA}') + ' 小 ' + fx((1 - Ia / I) * 100, 1) + '%。') }, base));
    const pOk = P <= Pr * 0.5, pWarn = P <= Pr;
    F.push(Object.assign({ line: 4, st: 4, pOk, pWarn, note: M$('P=I^2R=(' + sig(Ia, 3) + ')^2\\times' + sig(Re) + '\\approx' + q(P, 'W')) + '，' + c.pkg + ' 额定 ' + M$(q(Pr, 'W')) + '。' + (pOk ? '不到额定值的一半，可以放心用。' : pWarn ? '**超过额定值的一半**，长期会明显发热，建议换大一号的封装。' : '**超过额定功率**，电阻会过热，必须换封装或重新设计。') }, base));
    const iOk = Ia <= 0.02;
    F.push(Object.assign({ line: 5, st: 5, pOk, pWarn, iOk, note: iOk ? (Ia > 0.01 ? 'LED 电流 ' + M$(q(Ia, 'A')) + ' 在额定范围内。作指示灯其实 ' + M$('1\\sim5\\,\\mathrm{mA}') + ' 就够亮，电池供电时可以再加大电阻。' : 'LED 电流 ' + M$(q(Ia, 'A')) + '，在额定范围内，作指示灯合适。') : '**LED 电流 ' + M$(q(Ia, 'A')) + ' 超过常见的 ' + M$('20\\,\\mathrm{mA}') + ' 额定值**，寿命会大大缩短。' }, base));
    return F;
  },
  vars: (f, c) => [['$U_R$', M$(fx(f.Ur) + '\\,\\mathrm V')], ['$R$（计算）', f.st >= 1 ? M$(sig(f.R, 4) + '\\,\\Omega') : '—'], ['$R$（E24）', f.st >= 2 ? M$(q(f.Re, '\\Omega')) : '—'], ['$I$（实际）', f.st >= 3 ? M$(q(f.Ia, 'A')) : '—'], ['$P_R$', f.st >= 4 ? M$(q(f.P, 'W')) + (f.pOk ? '　✓' : f.pWarn ? '　偏高' : '　超标') : '—']],
  doc: { '$U_R$': '电阻两端的电压', '$R$（计算）': '按目标电流算出的理想阻值', '$R$（E24）': '实际采购的标准阻值', '$I$（实际）': '用标准阻值反算的 LED 电流', '$P_R$': '电阻的发热功率' },
  fig: { title: '回路与 E24 标准值', hint: '电源电压 = LED 压降 + 电阻压降', draw(f, c) {
    let s = ''; const ox = 80, oy = 34, lit = f.st >= 3 && f.Ur > 0.05;
    s += rail(ox, oy, '+' + c.vcc + ' V') + line(ox, oy, ox, oy + 6, 'pw') + resV(ox, oy + 6, 64, f.st >= 4 && !f.pWarn ? 'bad' : '') + diodeV(ox, oy + 70, 60, lit && f.iOk !== false, f.iOk === false ? 'bad' : '') + line(ox, oy + 130, ox, oy + 140, 'pw') + gnd(ox, oy + 140);
    s += tag(ox + 14, oy + 34, f.st >= 2 ? 'R = ' + qt(f.Re, '\\Omega') : 'R = ?', f.st >= 2 ? 'b' : '') + tag(ox + 14, oy + 50, 'U_R = ' + fx(f.Ur) + ' V', 'mut');
    s += tag(ox + 22, oy + 100, LEDS[c.led][0] + ' LED', '') + tag(ox + 22, oy + 116, 'U_F ≈ ' + LEDS[c.led][1] + ' V', 'mut');
    if (f.st >= 3) s += '<path class="pcur" d="M' + (ox - 18) + ' ' + (oy + 10) + 'v126"/>' + tx(ox - 24, oy + 76, qt(f.Ia, 'A'), 'sm ' + (f.iOk === false ? 'hot' : 'ok'), 'end');
    if (f.st >= 2) {
      const vals = around(E24, f.R), X = 230, Y = 50; s += tx(X + 100, Y - 16, 'E24 中计算值附近的标准阻值', 'xs mut');
      vals.forEach((v, i) => { const y = Y + i * 28, on = v === f.Re; s += rect(X + 40, y, 120, 22, 'pcell' + (on ? ' hot' : ''), 3) + tx(X + 100, y + 15, qt(v, '\\Omega'), on ? 'b hot' : ''); });
      const pos = vals.findIndex(v => v >= f.R * (1 - 1e-9)); const yR = Y + pos * 28 - 3;
      s += line(X + 20, yR, X + 180, yR, 'pdash') + tx(X + 186, yR + 4, '计算 ' + sig(f.R, 4) + ' Ω', 'xs hot', 'start');
    }
    return SV(472, 196, s);
  } }
});

/* ===================================================================
   第 5 课：三极管 / MOS 管低端开关
   =================================================================== */
const RBS = [470, 1000, 2200, 4700, 10000, 47000];
D.push({
  id: 'sw', stage: 4, tab: '低端开关', title: '能不能完全导通', cfg: { dev: 'npn', vio: 3.3, il: 100, beta: 100, rb: 1000 },
  ctl: [{ k: 'dev', label: '开关管', type: 'select', opts: [['npn', 'NPN 三极管（如 S8050）'], ['nmos', 'N 沟道 MOS 管（示例参数）']] },
    { k: 'vio', label: 'IO 高电平', type: 'select', num: true, opts: [[1.8, '1.8 V'], [3.3, '3.3 V'], [5, '5 V']] },
    { k: 'il', label: '负载电流', min: 10, max: 500, step: 10, fmt: v => v + ' mA' },
    { k: 'beta', label: 'β 最小值（仅三极管）', type: 'select', num: true, opts: [[50, '50'], [100, '100'], [200, '200']] },
    { k: 'rb', label: '基极电阻（仅三极管）', type: 'select', num: true, opts: RBS.map(r => [r, qt(r, '\\Omega')]) }],
  prob: { d: '负载（比如一个 $5\\,\\mathrm V$ 的蜂鸣器或一串灯）接在 $5\\,\\mathrm V$ 和开关管之间，开关管的另一端接地，单片机 IO 控制它。三极管要看基极电流够不够让它**饱和**；MOS 管要看 IO 电压下**导通电阻有没有保证**。最后算开关管自己的发热。MOS 管用一组示例参数：$U_{GS(th)}=1.0\\sim2.5\\,\\mathrm V$，$U_{GS}=4.5\\,\\mathrm V$ 时 $R_{DS(on)}\\le25\\,\\mathrm{m\\Omega}$，$2.5\\,\\mathrm V$ 时 $\\le40\\,\\mathrm{m\\Omega}$。', look: '图里负载上方是 $5\\,\\mathrm V$，开关管在负载和地之间。电流箭头的粗细代表负载实际拿到的电流。' },
  lang: 'math',
  code: c => c.dev === 'npn' ? ['$I_B=(U_{IO}-0.7)\\,/\\,R_B$', '饱和需要 $I_{B,min}=I_L\\,/\\,\\beta$', '余量 $=I_B\\,/\\,I_{B,min}$', '余量 $\\ge2$：可靠饱和，$U_{CE}\\approx0.2\\,\\mathrm V$', '余量 $<1$：停在放大区，$I_C=\\beta I_B$', '管子发热 $P=U_{CE}\\,I_C$'] : ['$U_{GS}=U_{IO}-0$（源极接地）', '和 $U_{GS(th)}$ 的最大值比较', '查手册：这个 $U_{GS}$ 下 $R_{DS(on)}$ 是否有保证', '取有保证的 $R_{DS(on)}$', '管子发热 $P=I_L^2R_{DS(on)}$', '结论'],
  build(c) {
    const IL = c.il / 1000, F = [], Rl = 5 / IL;
    if (c.dev === 'npn') {
      const Ib = Math.max(0, (c.vio - 0.7) / c.rb), need = IL / c.beta, r = Ib / need;
      const sat = r >= 1, Ic = sat ? IL : c.beta * Ib, Vce = sat ? 0.2 : Math.max(0.2, 5 - Ic * Rl), P = Vce * Ic;
      const b = { Ib, need, r, sat, Ic, Vce, P, IL };
      F.push(Object.assign({ line: 0, st: 0, note: M$('I_B=(' + c.vio + '-0.7)\\div' + c.rb + '\\approx' + q(Ib, 'A')) + '。B-E 结导通时约 ' + M$('0.7\\,\\mathrm V') + '，剩下的电压都落在 ' + M$('R_B') + ' 上。' }, b));
      F.push(Object.assign({ line: 1, st: 1, note: '负载要 ' + M$(q(IL, 'A')) + '，按最小 ' + M$('\\beta=' + c.beta) + ' 算，基极至少要 ' + M$(q(IL, 'A') + '\\div' + c.beta + '=' + q(need, 'A')) + '。' }, b));
      F.push(Object.assign({ line: 2, st: 2, note: '余量 ' + M$(q(Ib, 'A') + '\\div' + q(need, 'A') + '\\approx' + sig(r, 2)) + ' 倍。' }, b));
      if (r >= 2) F.push(Object.assign({ line: 3, st: 3, note: '余量够，即使 ' + M$('\\beta') + ' 偏小也能**可靠饱和**。' + M$('U_{CE}\\approx0.2\\,\\mathrm V') + '，负载拿到几乎全部 ' + M$('5\\,\\mathrm V') + '。' }, b));
      else if (sat) F.push(Object.assign({ line: 3, st: 3, note: '刚好能饱和，但余量不到 2 倍：换一颗 ' + M$('\\beta') + ' 偏小的管子，或者低温时 ' + M$('\\beta') + ' 下降，就可能退出饱和。**建议减小 ' + M$('R_B') + '。**' }, b));
      else F.push(Object.assign({ line: 4, st: 4, note: '**基极电流不够**，三极管停在放大区：' + M$('I_C=\\beta I_B=' + c.beta + '\\times' + q(Ib, 'A') + '\\approx' + q(Ic, 'A')) + '，负载只拿到 ' + fx(Ic / IL * 100, 0) + '% 的电流，' + M$('U_{CE}\\approx' + fx(Vce, 1) + '\\,\\mathrm V') + '。' }, b));
      F.push(Object.assign({ line: 5, st: 5, note: M$('P=' + fx(Vce, 2) + '\\times' + q(Ic, 'A') + '\\approx' + q(P, 'W')) + '。' + (P < 0.15 ? 'SOT-23 封装通常能承受约 ' + M$('0.2\\sim0.3\\,\\mathrm W') + '，没问题。' : P < 0.3 ? '接近 SOT-23 的极限，管子会明显发热。' : '**超过小封装三极管的能力**，会过热损坏。负载电流大时宜换 MOS 管。') }, b));
    } else {
      const Vgs = c.vio, Rds = Vgs >= 4.5 ? 0.025 : Vgs >= 2.5 ? 0.04 : null, P = Rds ? IL * IL * Rds : null;
      const b = { Vgs, Rds, P, IL, mos: 1 };
      F.push(Object.assign({ line: 0, st: 0, note: '源极接地，所以 ' + M$('U_{GS}=' + c.vio + '-0=' + c.vio + '\\,\\mathrm V') + '。如果源极不在地上，就要减去源极电压。' }, b));
      F.push(Object.assign({ line: 1, st: 1, note: Vgs > 2.5 ? M$('U_{GS}=' + Vgs + '\\,\\mathrm V') + ' 高于阈值电压的最大值 ' + M$('2.5\\,\\mathrm V') + '，任何一颗合格的管子都会开始导通。' : '**' + M$('U_{GS}=' + Vgs + '\\,\\mathrm V') + ' 没有超过阈值电压的最大值 ' + M$('2.5\\,\\mathrm V') + '**：阈值偏高的那批管子可能根本不导通。阈值电压只描述“开始出现很小的电流”，不代表能带负载。' }, b));
      F.push(Object.assign({ line: 2, st: 2, note: Rds ? '手册给出了 ' + M$('U_{GS}=' + (Vgs >= 4.5 ? '4.5' : '2.5') + '\\,\\mathrm V') + ' 时的最大导通电阻，' + M$(Vgs + '\\,\\mathrm V') + ' 不低于这个条件，可以用它。' : '手册只给了 ' + M$('4.5\\,\\mathrm V') + ' 和 ' + M$('2.5\\,\\mathrm V') + ' 下的导通电阻，**' + M$(Vgs + '\\,\\mathrm V') + ' 下没有保证**。' }, b));
      F.push(Object.assign({ line: 3, st: 3, note: Rds ? M$('R_{DS(on)}\\le' + Rds * 1000 + '\\,\\mathrm{m\\Omega}') + '（按有保证的最大值算，不按典型值）。' : '没有可用的数值，只能换一颗标明低电压驱动条件的“逻辑电平”MOS 管，或者加一级驱动把栅极电压抬高。' }, b));
      if (Rds) {
        F.push(Object.assign({ line: 4, st: 4, note: M$('P=I^2R=(' + sig(IL) + ')^2\\times' + Rds + '\\approx' + q(P, 'W')) + '。比三极管小得多，因为导通时 D、S 之间只相当于几十毫欧的电阻。' }, b));
        F.push(Object.assign({ line: 5, st: 5, note: '结论：IO 直接驱动这颗 MOS 管可以完全导通，负载拿到 ' + M$(q(IL, 'A')) + '，管子几乎不发热。栅极建议串一个 ' + M$('100\\,\\Omega') + ' 左右的电阻，并在 G、S 之间加 ' + M$('10\\,\\mathrm{k\\Omega}') + ' 下拉，保证上电时 IO 还没初始化也是关断的。' }, b));
      } else F.push(Object.assign({ line: 5, st: 5, note: '结论：**这个 IO 电压不能可靠驱动这颗管子。**' }, b));
    }
    return F;
  },
  vars: (f, c) => f.mos ? [['$U_{GS}$', M$(f.Vgs + '\\,\\mathrm V')], ['$R_{DS(on)}$', f.st >= 3 ? (f.Rds ? M$('\\le' + f.Rds * 1000 + '\\,\\mathrm{m\\Omega}') : '无保证') : '—'], ['负载电流', f.st >= 3 && f.Rds ? M$(q(f.IL, 'A')) : '—'], ['管子发热', f.st >= 4 && f.P != null ? M$(q(f.P, 'W')) : '—']] :
    [['$I_B$', M$(q(f.Ib, 'A'))], ['$I_{B,min}$', f.st >= 1 ? M$(q(f.need, 'A')) : '—'], ['余量', f.st >= 2 ? sig(f.r, 2) + ' 倍' : '—'], ['状态', f.st >= 3 ? (f.sat ? '饱和' : '放大区') : '—'], ['$I_C$', f.st >= 3 ? M$(q(f.Ic, 'A')) : '—'], ['管子发热', f.st >= 5 ? M$(q(f.P, 'W')) : '—']],
  doc: { '$I_B$': '实际流进基极的电流', '$I_{B,min}$': '让负载电流全部流过所需的最小基极电流', '余量': '实际基极电流是最小需要值的几倍，至少 2 倍才可靠', '状态': '饱和（完全导通）还是放大区（半开）', '$I_C$': '负载实际拿到的电流', '管子发热': '开关管自己消耗的功率', '$U_{GS}$': '栅极相对源极的电压', '$R_{DS(on)}$': '按手册有保证的最大值', '负载电流': '负载实际拿到的电流' },
  fig: { title: '低端开关', hint: '负载在上，开关管在负载和地之间', draw(f, c) {
    let s = ''; const x = 220, y = 26;
    s += rail(x, y, '+5 V') + line(x, y, x, y + 10, 'pw') + rect(x - 22, y + 10, 44, 40, 'pload', 4) + tx(x, y + 35, '负载', 'sm') + line(x, y + 50, x, y + 80, 'pw');
    const on = f.mos ? !!f.Rds && f.st >= 3 : f.st >= 3, part = !f.mos && f.st >= 3 && !f.sat;
    if (!f.mos) {
      s += line(x, y + 80, x - 14, y + 94, 'pw') + line(x - 14, y + 88, x - 14, y + 124, 'pw thick') + line(x - 14, y + 118, x, y + 132, 'pw') + '<path class="pw" d="M' + (x - 4) + ' ' + (y + 128) + 'l4 4l-6 1"/>' + line(x, y + 132, x, y + 150, 'pw') + gnd(x, y + 150);
      s += line(x - 14, y + 106, x - 56, y + 106, 'pw') + resH(x - 120, y + 106, 64) + line(x - 120, y + 106, x - 150, y + 106, 'pw') + tx(x - 160, y + 110, 'IO', 'sm b', 'end') + tag(x - 120, y + 94, 'R_B ' + qt(c.rb, '\\Omega'), '') + tag(x + 8, y + 110, 'NPN', 'mut');
      if (f.st >= 0) s += tag(x - 150, y + 128, 'I_B ≈ ' + qt(f.Ib, 'A'), 'ok');
    } else {
      s += line(x, y + 80, x, y + 96, 'pw') + line(x - 6, y + 96, x - 6, y + 128, 'pw thick') + line(x - 14, y + 98, x - 14, y + 126, 'pw thick') + line(x - 6, y + 96, x, y + 96, 'pw') + line(x - 6, y + 128, x, y + 128, 'pw') + line(x, y + 128, x, y + 150, 'pw') + gnd(x, y + 150);
      s += line(x - 14, y + 112, x - 150, y + 112, 'pw') + tx(x - 160, y + 116, 'IO', 'sm b', 'end') + tag(x + 8, y + 116, 'NMOS', 'mut') + tag(x - 140, y + 104, 'U_GS = ' + c.vio + ' V', f.Rds ? 'ok' : 'hot');
    }
    if (on) s += '<path class="pcur' + (part ? ' thin' : '') + '" d="M' + (x + 30) + ' ' + (y + 14) + 'v136"/>' + tx(x + 38, y + 84, qt(f.mos ? f.IL : f.Ic, 'A'), 'sm ' + (part ? 'hot' : 'ok'), 'start');
    if (f.st >= 3) s += tx(x + 38, y + 104, f.mos ? (f.Rds ? '完全导通' : '不能保证导通') : f.sat ? '饱和 U_CE≈0.2 V' : '放大区 U_CE≈' + fx(f.Vce, 1) + ' V', 'sm ' + (on && !part ? 'ok' : 'hot'), 'start');
    return SV(440, 200, s);
  } }
});

/* ===================================================================
   第 6 课：数据手册 · TPS5450 反馈分压
   =================================================================== */
const VREF = 1.221;
D.push({
  id: 'fb', stage: 5, tab: '反馈分压', title: '按手册设定输出电压', cfg: { vout: 5, vin: 12, swap: false },
  ctl: [{ k: 'vout', label: '目标输出', type: 'select', num: true, opts: [[3.3, '3.3 V'], [5, '5 V'], [8.4, '8.4 V（舵机）'], [12, '12 V']] },
    { k: 'vin', label: '输入电压', min: 4, max: 42, step: 0.5, fmt: v => v + ' V' },
    { k: 'swap', label: '把上下两臂电阻焊反', type: 'toggle' }],
  prob: { d: 'TPS5450 让反馈脚电压等于内部基准 $U_{REF}\\approx1.221\\,\\mathrm V$。上臂 $R_1=10\\,\\mathrm{k\\Omega}$ 接输出，下臂 $R_2$ 接地，按 $U_{OUT}=U_{REF}(1+R_1/R_2)$ 设计。算出 $R_2$ 后取 E96 标准值，反算误差；再检查输入电压落在手册的哪个区间。', look: '左边是分压网络和反馈脚；右边是输入电压的数轴：绿色是推荐工作范围 $5.5\\sim36\\,\\mathrm V$，黄色是超出推荐但没超过绝对最大值，红色是绝对最大值 $40\\,\\mathrm V$ 以上。' },
  lang: 'math',
  code: () => ['$R_2=R_1\\cdot U_{REF}\\,/\\,(U_{OUT}-U_{REF})$', '取 E96 中最接近的值', '反算 $U_{OUT}=U_{REF}(1+R_1/R_2)$', '误差 $=(U_{\\text{实}}-U_{\\text{目标}})\\,/\\,U_{\\text{目标}}$', '输入在推荐范围 $5.5\\sim36\\,\\mathrm V$ 内吗？', '降压：$U_{IN}$ 至少要比 $U_{OUT}$ 高一截', '没超过绝对最大值 $40\\,\\mathrm V$ 吧？'],
  build(c) {
    const R1 = 10000, R2 = R1 * VREF / (c.vout - VREF), R2e = nearIn(E96, R2), F = [];
    const top = c.swap ? R2e : R1, bot = c.swap ? R1 : R2e, Vo = VREF * (1 + top / bot), err = (Vo - c.vout) / c.vout;
    const b = { R2, R2e, Vo, err };
    F.push(Object.assign({ line: 0, st: 0, note: M$('R_2=10\\,\\mathrm{k\\Omega}\\times\\dfrac{1.221}{' + c.vout + '-1.221}\\approx' + q(R2, '\\Omega', 4)) + '。' }, b));
    F.push(Object.assign({ line: 1, st: 1, note: 'E96（' + M$('\\pm1\\%') + ' 电阻）里最接近的是 ' + M$(q(R2e, '\\Omega')) + '。反馈电阻决定输出精度，宜用 1% 电阻。' }, b));
    F.push(Object.assign({ line: 2, st: 2, note: c.swap ? '**上下两臂焊反了**：上臂是 ' + M$(q(R2e, '\\Omega')) + '，下臂是 ' + M$('10\\,\\mathrm{k\\Omega}') + '。' + M$('U_{OUT}=1.221\\times(1+' + sig(R2e / 1000) + '/10)\\approx' + fx(Vo) + '\\,\\mathrm V') + '。两只电阻都买对了，输出却完全不对。' : M$('U_{OUT}=1.221\\times(1+10/' + sig(R2e / 1000) + ')\\approx' + fx(Vo, 3) + '\\,\\mathrm V') + '。' }, b));
    F.push(Object.assign({ line: 3, st: 3, note: '误差 ' + M$(fx(err * 100, 2) + '\\%') + '。' + (Math.abs(err) < 0.01 ? '小于 1%，加上电阻本身 1% 的误差和基准电压的误差，一般也在 ' + M$('\\pm3\\%') + ' 以内。' : '**误差太大**，必须检查电阻和焊接。') }, b));
    const rec = c.vin >= 5.5 && c.vin <= 36, abs = c.vin <= 40;
    F.push(Object.assign({ line: 4, st: 4, rec, abs, note: rec ? '输入 ' + M$(c.vin + '\\,\\mathrm V') + ' 在推荐工作范围内。' : c.vin < 5.5 ? '**输入 ' + M$(c.vin + '\\,\\mathrm V') + ' 低于推荐范围的下限 ' + M$('5.5\\,\\mathrm V') + '**，芯片的欠压保护可能让它不启动。' : abs ? '**输入 ' + M$(c.vin + '\\,\\mathrm V') + ' 超出推荐范围**，虽然没到绝对最大值，但手册不保证这时的性能，插拔电源的尖峰还可能越过 ' + M$('40\\,\\mathrm V') + '。' : '超出推荐范围。' }, b));
    const head = c.vin * 0.87 - 0.5 >= c.vout;
    F.push(Object.assign({ line: 5, st: 5, rec, abs, head, note: head ? '降压电路的输出只能比输入低。按手册的最大占空比约 87% 粗估，' + M$(c.vin + '\\,\\mathrm V') + ' 输入最多能输出约 ' + M$(fx(c.vin * 0.87 - 0.5, 1) + '\\,\\mathrm V') + '，够用。' : '**输入太低，降不出 ' + M$(c.vout + '\\,\\mathrm V') + '**：降压芯片的占空比有上限（约 87%），再加上电感和二极管的压降，输入至少要比输出高出一截，大约 ' + M$(fx((c.vout + 0.5) / 0.87, 1) + '\\,\\mathrm V') + ' 以上。' }, b));
    F.push(Object.assign({ line: 6, st: 6, rec, abs, head, note: abs ? (rec && head ? '没超过绝对最大值。**结论：这个设计可以用。**' : '没超过绝对最大值，芯片不会因此损坏，但上面的问题要先解决。') : '**超过绝对最大值 ' + M$('40\\,\\mathrm V') + '，芯片可能永久损坏。**绝对最大值是不能碰的边界，不是工作范围。' }, b));
    return F;
  },
  vars: (f, c) => [['$R_2$（计算）', M$(q(f.R2, '\\Omega', 4))], ['$R_2$（E96）', f.st >= 1 ? M$(q(f.R2e, '\\Omega')) : '—'], ['$U_{OUT}$', f.st >= 2 ? M$(fx(f.Vo, 3) + '\\,\\mathrm V') : '—'], ['误差', f.st >= 3 ? M$(fx(f.err * 100, 2) + '\\%') : '—'], ['输入电压', f.st >= 4 ? (f.rec ? '推荐范围内' : f.abs ? '超出推荐' : '超过绝对最大值') : '—']],
  doc: { '$R_2$（计算）': '按目标输出算出的理想下臂电阻', '$R_2$（E96）': '实际采购的 1% 标准阻值', '$U_{OUT}$': '用标准阻值反算的输出电压', '误差': '实际输出和目标的相对偏差', '输入电压': '落在手册的哪个区间' },
  fig: { title: '反馈分压与输入电压范围', hint: '芯片让 FB 电压等于 1.221 V', draw(f, c) {
    let s = ''; const x = 90, y = 24, top = c.swap ? qt(f.R2e, '\\Omega') : '10 kΩ', bot = c.swap ? '10 kΩ' : (f.st >= 1 ? qt(f.R2e, '\\Omega') : '?');
    s += rail(x, y, 'U_OUT') + line(x, y, x, y + 6, 'pw') + resV(x, y + 6, 54, c.swap && f.st >= 2 ? 'bad' : '') + resV(x, y + 66, 54, c.swap && f.st >= 2 ? 'bad' : '') + line(x, y + 60, x, y + 66, 'pw') + gnd(x, y + 120);
    s += tag(x + 12, y + 36, 'R1 上臂 ' + top, '') + tag(x + 12, y + 96, 'R2 下臂 ' + bot, '') + dot(x, y + 63) + line(x, y + 63, x - 50, y + 63, 'pw') + tx(x - 54, y + 67, 'FB', 'sm b', 'end') + tx(x - 54, y + 82, '1.221 V', 'xs mut', 'end');
    if (f.st >= 2) s += tx(x, y + 156, 'U_OUT ≈ ' + fx(f.Vo, 2) + ' V', 'b ' + (Math.abs(f.err) < 0.01 ? 'ok' : 'hot'));
    /* 数轴 */
    const X0 = 220, X1 = 450, Y = 120, sc = v => X0 + (v - 0) / 45 * (X1 - X0);
    s += tx((X0 + X1) / 2, 40, '输入电压 U_IN', 'xs mut');
    s += rect(sc(5.5), Y - 10, sc(36) - sc(5.5), 20, 'pzone ok') + rect(sc(36), Y - 10, sc(40) - sc(36), 20, 'pzone warn') + rect(sc(40), Y - 10, sc(45) - sc(40), 20, 'pzone bad');
    s += line(X0, Y + 10, X1, Y + 10, 'pw');
    [0, 5.5, 36, 40].forEach(v => { s += line(sc(v), Y + 10, sc(v), Y + 15, 'pw') + tx(sc(v), Y + 27, String(v), 'xs mut'); });
    s += tx(sc(20), Y + 4, '推荐工作', 'xs') + tx(sc(43), Y - 16, '绝对最大', 'xs hot');
    if (f.st >= 4) s += '<path class="pmark" d="M' + sc(Math.min(44.5, c.vin)).toFixed(1) + ' ' + (Y - 14) + 'l-6 -10h12z"/>' + tx(sc(Math.min(44.5, c.vin)), Y - 30, c.vin + ' V', 'sm b');
    if (f.st >= 5) s += line(sc(c.vout), Y + 36, sc(c.vout), Y + 50, 'pdash') + tx(sc(c.vout), Y + 64, 'U_OUT ' + c.vout + ' V', 'xs ' + (f.head ? 'mut' : 'hot'));
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 7 课：KCL / KVL
   =================================================================== */
const RV = [470, 1000, 2200, 4700, 10000];
D.push({
  id: 'kcl', stage: 6, tab: '分压与分流', title: '先算，再用 KCL 和 KVL 核对', cfg: { u: 5, r1: 1000, r2: 2200, r3: 4700 },
  ctl: [{ k: 'u', label: '电源电压', type: 'select', num: true, opts: [[3.3, '3.3 V'], [5, '5 V'], [12, '12 V']] },
    { k: 'r1', label: 'R1', type: 'select', num: true, opts: RV.map(r => [r, qt(r, '\\Omega')]) },
    { k: 'r2', label: 'R2', type: 'select', num: true, opts: RV.map(r => [r, qt(r, '\\Omega')]) },
    { k: 'r3', label: 'R3', type: 'select', num: true, opts: RV.map(r => [r, qt(r, '\\Omega')]) }],
  prob: { d: '电源经过 $R_1$ 到节点 A，A 和地之间并联着 $R_2$、$R_3$。先把并联的两只电阻等效成一只，求出总电流和节点 A 的电压，再求两条支路的电流。最后用两条定律核对：节点 A 流入等于流出（KCL），沿外圈绕一圈电压和为零（KVL）。', look: '图里的数字会随着单步依次出现。最后两步分别在节点 A 和外圈回路上做核对。' },
  lang: 'math',
  code: () => ['$R_{23}=R_2R_3\\,/\\,(R_2+R_3)$', '$I=U\\,/\\,(R_1+R_{23})$', '$U_1=IR_1$', '$U_A=U-U_1$（KVL）', '$I_2=U_A/R_2$，$I_3=U_A/R_3$', 'KCL：$I=I_2+I_3$ ？', 'KVL：$U-U_1-U_A=0$ ？'],
  build(c) {
    const R23 = c.r2 * c.r3 / (c.r2 + c.r3), I = c.u / (c.r1 + R23), U1 = I * c.r1, UA = c.u - U1, I2 = UA / c.r2, I3 = UA / c.r3, b = { R23, I, U1, UA, I2, I3 };
    const k = (v, u) => q(v, u, 3);
    return [
      Object.assign({ line: 0, st: 0, note: '并联等效：' + M$('R_{23}=\\dfrac{' + sig(c.r2) + '\\times' + sig(c.r3) + '}{' + sig(c.r2) + '+' + sig(c.r3) + '}\\approx' + k(R23, '\\Omega')) + '，比 ' + M$('R_2') + '、' + M$('R_3') + ' 都小。' }, b),
      Object.assign({ line: 1, st: 1, note: '总电阻 ' + M$(k(c.r1 + R23, '\\Omega')) + '，总电流 ' + M$('I=' + c.u + '\\div' + sig(c.r1 + R23, 4) + '\\approx' + k(I, 'A')) + '。' }, b),
      Object.assign({ line: 2, st: 2, note: M$('R_1') + ' 上的压降 ' + M$('U_1=' + k(I, 'A') + '\\times' + k(c.r1, '\\Omega') + '\\approx' + k(U1, 'V')) + '。' }, b),
      Object.assign({ line: 3, st: 3, note: '节点 A 的电压 ' + M$('U_A=' + c.u + '-' + sig(U1) + '\\approx' + k(UA, 'V')) + '。这就是串联分压：' + M$('U_A=U\\cdot\\dfrac{R_{23}}{R_1+R_{23}}') + '。' }, b),
      Object.assign({ line: 4, st: 4, note: '两条支路两端都是 ' + M$('U_A') + '：' + M$('I_2\\approx' + k(I2, 'A')) + '，' + M$('I_3\\approx' + k(I3, 'A')) + '。电阻小的那条分到的电流大。' }, b),
      Object.assign({ line: 5, st: 5, note: 'KCL：流入 A 的 ' + M$(k(I, 'A')) + '，流出 ' + M$(k(I2, 'A') + '+' + k(I3, 'A') + '=' + k(I2 + I3, 'A')) + ' ✓' }, b),
      Object.assign({ line: 6, st: 6, note: 'KVL：顺时针绕外圈，' + M$('+' + c.u + '-' + sig(U1) + '-' + sig(UA) + '=' + fx(c.u - U1 - UA, 3)) + ' ✓　两条定律都满足，结果可信。' }, b)
    ];
  },
  vars: (f, c) => [['$R_{23}$', M$(q(f.R23, '\\Omega'))], ['$I$', f.st >= 1 ? M$(q(f.I, 'A')) : '—'], ['$U_1$', f.st >= 2 ? M$(q(f.U1, 'V')) : '—'], ['$U_A$', f.st >= 3 ? M$(q(f.UA, 'V')) : '—'], ['$I_2,\\ I_3$', f.st >= 4 ? M$(q(f.I2, 'A') + ',\\ ' + q(f.I3, 'A')) : '—']],
  doc: { '$R_{23}$': 'R2 与 R3 并联的等效电阻', '$I$': '从电源流出的总电流', '$U_1$': 'R1 两端的电压', '$U_A$': '节点 A 对地的电压', '$I_2,\\ I_3$': '两条并联支路各自的电流' },
  fig: { title: '电路与各处的数值', hint: '节点 A：一进两出', draw(f, c) {
    let s = ''; const L = 60, T = 40, A = 220, B = 340, Bt = 180;
    s += line(L, T, L, Bt, 'pw') + '<circle class="psrc" cx="' + L + '" cy="' + ((T + Bt) / 2) + '" r="16"/>' + tx(L, (T + Bt) / 2 - 3, '+', 'sm b') + tx(L, (T + Bt) / 2 + 11, '−', 'sm b') + tx(L - 22, (T + Bt) / 2 + 4, c.u + ' V', 'sm b', 'end');
    s += line(L, T, 100, T, 'pw') + resH(100, T, 90) + line(190, T, B + 40, T, 'pw') + dot(A, T, 'pnode', 4) + tx(A, T - 10, 'A', 'b');
    s += line(A, T, A, 70, 'pw') + resV(A, 70, 70, '') + line(A, 140, A, Bt, 'pw');
    s += line(B + 40, T, B + 40, 70, 'pw') + resV(B + 40, 70, 70, '') + line(B + 40, 140, B + 40, Bt, 'pw') + line(L, Bt, B + 40, Bt, 'pw') + gnd(A, Bt);
    s += tag(108, T - 12, 'R1 ' + qt(c.r1, '\\Omega'), '') + tag(A + 12, 100, 'R2 ' + qt(c.r2, '\\Omega'), '') + tag(B + 52, 100, 'R3 ' + qt(c.r3, '\\Omega'), '');
    if (f.st >= 1) s += tx(72, T - 10, 'I = ' + qt(f.I, 'A'), 'sm ok', 'start');
    if (f.st >= 2) s += tx(145, T + 24, 'U1 = ' + qt(f.U1, 'V'), 'xs');
    if (f.st >= 3) s += tx(A + 14, T + 22, 'U_A = ' + qt(f.UA, 'V'), 'sm hot', 'start');
    if (f.st >= 4) s += tx(A + 12, 118, 'I2 = ' + qt(f.I2, 'A'), 'xs ok', 'start') + tx(B + 52, 118, 'I3 = ' + qt(f.I3, 'A'), 'xs ok', 'start');
    if (f.st === 5) s += '<circle class="pring" cx="' + A + '" cy="' + T + '" r="18"/>';
    if (f.st >= 6) s += '<rect class="ploop" x="' + (L + 22) + '" y="' + (T + 12) + '" width="' + (A - L - 34) + '" height="' + (Bt - T - 24) + '" rx="10"/>' + '<path class="pw" d="M' + (L + 30) + ' ' + (T + 12) + 'l8 -4v8z"/>';
    return SV(472, 220, s);
  } }
});

/* ===================================================================
   第 8 课：原理图 → 网表
   =================================================================== */
const NETITEMS = [
  ['1', 'wire', 'J1.VBUS', 'U1.IN', ''], ['1', 'label', 'J1.VBUS', 'VBUS', ''], ['1', 'label', 'J1.GND', 'GND', ''], ['1', 'label', 'U1.GND', 'GND', ''],
  ['1', 'label', 'U1.OUT', '3V3', ''], ['1', 'wire', 'U1.OUT', 'C1.1', ''], ['1', 'label', 'C1.2', 'GND', ''],
  ['2', 'label', 'U2.VCC', '3V3', 'typo'], ['2', 'label', 'U2.GND', 'GND', ''], ['2', 'label', 'R1.1', '3V3', ''], ['2', 'wire', 'R1.2', 'D1.A', ''],
  ['2', 'wire', 'D1.K', 'U2.P20', ''], ['2', 'label', 'U2.P20', 'LED_N', '']
];
const PINS = ['J1.VBUS', 'J1.GND', 'U1.IN', 'U1.GND', 'U1.OUT', 'C1.1', 'C1.2', 'U2.VCC', 'U2.GND', 'U2.P20', 'R1.1', 'R1.2', 'D1.A', 'D1.K'];
D.push({
  id: 'net', stage: 7, tab: '原理图到网表', title: '网络标签怎样把引脚连起来', cfg: { err: 'none' },
  ctl: [{ k: 'err', label: '第 2 页单片机电源脚的标签', type: 'select', opts: [['none', '写成 3V3（正确）'], ['typo', '写成 3.3V（差一个字符）']] }],
  prob: { d: '一张小原理图分成两页。第 1 页：USB 插座 J1 经稳压芯片 U1 得到 $3.3\\,\\mathrm V$，C1 是输出电容。第 2 页：单片机 U2，以及一颗接在 3V3 和 IO 之间的指示灯（R1、D1，低电平点亮）。软件把原理图交给 PCB 前，会把每一根导线、每一个网络标签读一遍，把连在一起的引脚合并成网络，得到**网表**。', look: '左边是原理图里的连接，一行一条，黑底是正在读的那一条；右边是到目前为止的网络，每个网络列出它包含的引脚。只有一个引脚的网络标红。' },
  lang: 'math',
  code: () => ['每只引脚先单独算一个网络', '读一根导线：把两端的网络合并', '读一个网络标签：把引脚并入同名网络', '　同名标签跨页也属于同一个网络', '全部读完：得到网表', '检查：只有一个引脚的网络'],
  build(c) {
    const par = {}, name = {}; PINS.forEach(p => par[p] = p);
    const find = x => par[x] === x ? x : (par[x] = find(par[x]));
    const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) { par[b] = a; if (name[b] && !name[a]) name[a] = name[b]; } };
    const snap = () => { const g = {}; PINS.forEach(p => { const r = find(p); (g[r] = g[r] || []).push(p); }); return Object.entries(g).map(([r, ps]) => ({ n: name[r] || '', ps })).filter(x => x.ps.length > 1 || x.n); };
    const F = [{ line: 0, k: -1, nets: [], note: '开始时每只引脚各自是一个网络，共 ' + PINS.length + ' 只引脚。' }];
    NETITEMS.forEach(([pg, t, a, b, flag], k) => {
      const lbl = t === 'label' ? (flag === 'typo' && c.err === 'typo' ? '3.3V' : b) : '';
      let note;
      if (t === 'wire') { uni(a, b); note = '第 ' + pg + ' 页：导线连接 `' + a + '` 和 `' + b + '`，它们合并成同一个网络。'; }
      else { const L = 'L:' + lbl; if (!par[L]) { par[L] = L; name[L] = lbl; } uni(L, a); note = '第 ' + pg + ' 页：`' + a + '` 上有标签 `' + lbl + '`，并入网络 ' + lbl + '。' + (pg === '2' && (lbl === '3V3' || lbl === 'GND') ? '第 1 页已经有同名标签，所以**跨页连到了一起**。' : '') + (lbl === '3.3V' ? '**第 1 页的标签是 3V3，不是 3.3V，软件会把它当成一个新网络。**' : ''); }
      F.push({ line: t === 'wire' ? 1 : pg === '2' && lbl !== 'LED_N' ? 3 : 2, k, nets: snap(), note });
    });
    const nets = snap(), single = nets.filter(n => n.ps.length === 1);
    F.push({ line: 4, k: 99, nets, note: '全部读完，网表里有 ' + nets.length + ' 个网络。没有标签的网络（R1 和 D1 之间那一段）由软件自动命名。PCB 的飞线就是按这张表画出来的。' });
    F.push({ line: 5, k: 99, nets, single, note: single.length ? '**网络 3.3V 只有 `U2.VCC` 一只引脚**，单片机的电源脚实际上是悬空的，而原理图上看起来“已经接了电”。电气检查会报出这一条；把标签改成 3V3 就好了。' : '每个网络都至少有两只引脚，没有悬空的引脚。' });
    return F;
  },
  vars: (f, c) => { const n3 = f.nets.find(n => n.n === '3V3'), g = f.nets.find(n => n.n === 'GND'); return [['已读条目', f.k < 0 ? '0 / ' + NETITEMS.length : Math.min(f.k + 1, NETITEMS.length) + ' / ' + NETITEMS.length], ['网络数', String(f.nets.length)], ['3V3 的引脚', n3 ? n3.ps.filter(p => !p.startsWith('L:')).length + ' 只' : '—'], ['GND 的引脚', g ? g.ps.filter(p => !p.startsWith('L:')).length + ' 只' : '—'], ['单引脚网络', f.single ? (f.single.length ? f.single.map(x => x.n).join('、') : '无') : '—']]; },
  doc: { '已读条目': '已经处理的导线和标签条数', '网络数': '目前合并出的网络个数（不含还没连任何东西的单独引脚）', '3V3 的引脚': '3V3 网络里连了几只引脚', 'GND 的引脚': 'GND 网络里连了几只引脚', '单引脚网络': '只连了一只引脚的网络，通常意味着连线或标签出错' },
  fig: { title: '连接列表与网表', hint: '左：原理图里的连接 · 右：合并出来的网络', draw(f, c) {
    let s = ''; const X = 10, Y = 22;
    s += tx(X + 4, Y - 8, '原理图里的连接', 'xs mut', 'start');
    NETITEMS.forEach(([pg, t, a, b, flag], k) => {
      const y = Y + k * 17, on = k === f.k, lbl = t === 'label' ? (flag === 'typo' && c.err === 'typo' ? '3.3V' : b) : b;
      s += rect(X, y, 210, 15, 'prow' + (on ? ' on' : k < f.k || f.k === 99 ? ' done' : ''), 2) + tx(X + 6, y + 11, 'P' + pg, 'xs mut' + (on ? ' w' : ''), 'start') + tx(X + 30, y + 11, t === 'wire' ? a + ' ── ' + b : a + '  ⟵ ' + lbl, 'xs' + (on ? ' w' : '') + (lbl === '3.3V' ? ' hot' : ''), 'start');
    });
    s += tx(250, Y - 8, '网表（每行一个网络）', 'xs mut', 'start');
    f.nets.slice().sort((p, q2) => (q2.n ? 1 : 0) - (p.n ? 1 : 0) || q2.ps.length - p.ps.length).forEach((n, i) => {
      const y = Y + i * 34, ps = n.ps.filter(p => !p.startsWith('L:')), bad = ps.length <= 1 && f.single;
      s += rect(246, y, 218, 30, 'pnet' + (bad ? ' bad' : ''), 3) + tx(252, y + 12, n.n || 'N$1（自动命名）', 'xs b' + (bad ? ' hot' : ''), 'start') + tx(252, y + 25, ps.join(' ') || '（还没有引脚）', 'xs', 'start');
    });
    return SV(472, 250, s);
  } }
});

/* ===================================================================
   第 9 课：阻焊桥
   =================================================================== */
D.push({
  id: 'mask', stage: 8, tab: '阻焊桥', title: '开窗放大以后，还剩多少绿油', cfg: { pitch: 0.5, pad: 0.3, exp: 0.05 },
  ctl: [{ k: 'pitch', label: '引脚间距', type: 'select', num: true, opts: [[0.4, '0.4 mm'], [0.5, '0.5 mm'], [0.65, '0.65 mm'], [0.8, '0.8 mm'], [1.27, '1.27 mm（SOIC）']] },
    { k: 'pad', label: '焊盘宽度', min: 0.15, max: 0.8, step: 0.05, fmt: v => v + ' mm' },
    { k: 'exp', label: '阻焊每边扩展', type: 'select', num: true, opts: [[0, '0 mm'], [0.025, '0.025 mm'], [0.05, '0.05 mm'], [0.075, '0.075 mm'], [0.1, '0.1 mm']] }],
  prob: { d: '细间距芯片相邻两个焊盘之间，铜的间隙本来就小。阻焊开窗每边还要比焊盘大一圈，两个开窗之间剩下的那条油墨就是**阻焊桥**。它太窄时板厂做不出来，只能把这几个焊盘之间的油墨整片去掉，焊接时更容易连锡。本演示按 $0.1\\,\\mathrm{mm}$ 作为示例工艺下限，实际以板厂为准。', look: '图里橙色是焊盘铜，浅色框是阻焊开窗，两个开窗之间的绿色窄条就是阻焊桥。' },
  lang: 'math',
  code: () => ['铜间隙 $=$ 间距 $-$ 焊盘宽', '开窗宽 $=$ 焊盘宽 $+2\\times$ 扩展', '阻焊桥 $=$ 间距 $-$ 开窗宽', '和板厂的最小阻焊桥比较', '结论'],
  build(c) {
    const gap = c.pitch - c.pad, win = c.pad + 2 * c.exp, br = c.pitch - win, F = [], b = { gap, win, br };
    if (gap <= 0) return [Object.assign({ line: 0, st: 0, bad: 1, note: '**焊盘比间距还宽，两个焊盘已经连在一起了**，把焊盘宽度调小。' }, b)];
    F.push(Object.assign({ line: 0, st: 0, note: '两个焊盘之间铜的间隙 ' + M$(fx(c.pitch) + '-' + fx(c.pad) + '=' + fx(gap) + '\\,\\mathrm{mm}') + '。' + (gap < 0.1 ? '**铜间隙本身已经小于常见工艺下限。**' : '') }, b));
    F.push(Object.assign({ line: 1, st: 1, note: '开窗每边多出 ' + M$(c.exp + '\\,\\mathrm{mm}') + '，开窗宽 ' + M$(fx(c.pad) + '+2\\times' + c.exp + '=' + fx(win, 3) + '\\,\\mathrm{mm}') + '。扩展是为了容忍阻焊印刷的对位误差。' }, b));
    F.push(Object.assign({ line: 2, st: 2, note: '剩下的阻焊桥 ' + M$(fx(c.pitch) + '-' + fx(win, 3) + '=' + fx(br, 3) + '\\,\\mathrm{mm}') + '。' }, b));
    const ok = br >= 0.1 - 1e-9;
    F.push(Object.assign({ line: 3, st: 3, ok, note: ok ? '不小于 ' + M$('0.1\\,\\mathrm{mm}') + '，这条绿油能做出来。' : br > 0 ? '**小于 ' + M$('0.1\\,\\mathrm{mm}') + '**，板厂很可能做不出这条窄绿油，会把开窗连成一片。' : '**开窗已经重叠**，两个焊盘之间没有绿油。' }, b));
    F.push(Object.assign({ line: 4, st: 4, ok, note: ok ? (c.exp === 0 ? '可以，但扩展为 0 时阻焊稍有偏移就会盖住焊盘边缘，一般不建议。' : '结论：参数合理。') : '可以减小焊盘宽度、减小阻焊扩展，或者接受“整片开窗”并在焊接时更小心。细间距芯片通常由板厂按工艺自动处理，下单前看清工艺说明。' }, b));
    return F;
  },
  vars: (f, c) => [['铜间隙', M$(fx(f.gap, 3) + '\\,\\mathrm{mm}')], ['开窗宽', f.st >= 1 ? M$(fx(f.win, 3) + '\\,\\mathrm{mm}') : '—'], ['阻焊桥', f.st >= 2 ? M$(fx(f.br, 3) + '\\,\\mathrm{mm}') : '—'], ['能否加工', f.st >= 3 ? (f.ok ? '能' : '不能') : '—']],
  doc: { '铜间隙': '两个焊盘的铜之间的距离', '开窗宽': '阻焊开窗的宽度，比焊盘宽', '阻焊桥': '两个开窗之间剩下的油墨宽度', '能否加工': '按示例工艺下限 0.1 mm 判断' },
  fig: { title: '两个焊盘与阻焊开窗', hint: '放大约 200 倍', draw(f, c) {
    let s = rect(20, 30, 432, 150, 'pmaskbd', 6); const k = 160, cx = 236, y = 70, h = 70;
    const xs = [cx - c.pitch / 2 * k, cx + c.pitch / 2 * k];
    xs.forEach(x => { if (f.st >= 1) s += rect(x - f.win / 2 * k, y - c.exp * k, f.win * k, h + 2 * c.exp * k, 'pwin'); s += rect(x - c.pad / 2 * k, y, c.pad * k, h, 'pcu'); });
    if (f.st >= 2 && f.br > 0) s += rect(cx - f.br / 2 * k, y - 10, f.br * k, h + 20, f.ok ? 'pbridge' : 'pbridge bad');
    s += tx(cx, 200, f.st >= 2 ? '阻焊桥 ' + fx(f.br, 3) + ' mm' : '铜间隙 ' + fx(f.gap, 3) + ' mm', f.st >= 3 && !f.ok ? 'b hot' : 'b');
    s += tx(xs[0], y + h + 26, '焊盘', 'xs w') + tx(xs[1], y + h + 26, '焊盘', 'xs w');
    return SV(472, 214, s);
  } }
});

/* ===================================================================
   第 10 课：回流与切开的参考平面
   =================================================================== */
D.push({
  id: 'ret', stage: 9, tab: '回流与缝隙', title: '参考平面被切开，回流绕多远', cfg: { h: 1.5, slot: 20, len: 40 },
  ctl: [{ k: 'h', label: '信号到参考平面的距离', type: 'select', num: true, opts: [[1.5, '1.5 mm（1.6 mm 双层板）'], [0.2, '0.2 mm（常见四层板）']] },
    { k: 'slot', label: '平面上缝的长度', min: 0, max: 30, step: 2, fmt: v => v + ' mm' },
    { k: 'len', label: '信号线长度', min: 20, max: 80, step: 10, fmt: v => v + ' mm' }],
  prob: { d: '一根信号线在顶层走，下方是一整片地。高频回流会贴着信号线正下方走，回路面积约等于“线长 × 到平面的距离”。如果平面上切了一条缝、信号线从中间跨过去，回流只好绕到缝的一端。这里用一个粗略模型：绕行额外围出的面积约为 $(\\tfrac{\\text{缝长}}{2})^2$。数字只表示数量级，用来比较。', look: '图是俯视：蓝绿色是地平面，深色长条是缝，橙线是信号，虚线是回流。' },
  lang: 'math',
  code: () => ['完整平面：$A_0=L\\times H$', '缝的一半 $a=$ 缝长 $/2$', '绕行额外面积 $\\approx a^2$', '$A=A_0+a^2$，和 $A_0$ 比较', '回路面积大 → 电感大、辐射强'],
  build(c) {
    const A0 = c.len * c.h, a = c.slot / 2, Ae = a * a, A = A0 + Ae, r = A / A0, b = { A0, a, Ae, A, r };
    return [
      Object.assign({ line: 0, st: 0, note: '平面完整时，回流贴着信号线下方走：' + M$('A_0=' + c.len + '\\times' + c.h + '=' + sig(A0) + '\\,\\mathrm{mm^2}') + '。' + (c.h < 1 ? '四层板的平面离得很近，面积很小。' : '双层板到底层的距离大，面积已经比四层板大好几倍。') }, b),
      Object.assign({ line: 1, st: 1, note: c.slot ? '缝长 ' + M$(c.slot + '\\,\\mathrm{mm}') + '，信号从中间跨过，回流要绕到缝的一端，单程多走约 ' + M$(sig(a) + '\\,\\mathrm{mm}') + '。' : '没有缝，回流不用绕路。' }, b),
      Object.assign({ line: 2, st: 2, note: c.slot ? '绕出去再绕回来，额外围出约 ' + M$(sig(a) + '^2\\approx' + sig(Ae) + '\\,\\mathrm{mm^2}') + '。' : '额外面积为 0。' }, b),
      Object.assign({ line: 3, st: 3, note: '总面积 ' + M$(sig(A) + '\\,\\mathrm{mm^2}') + '，是完整平面时的 ' + M$(sig(r, 2)) + ' 倍。' }, b),
      Object.assign({ line: 4, st: 4, note: r > 2 ? '**回路面积变成了好几倍**：对外辐射和受干扰都更严重，高速信号的边沿也会变差。不要在信号线下方的地上切长缝；必须走线时走短、走直，或者给回流在附近补一个桥接。' : r > 1.2 ? '面积有所增加。缝越长、平面离得越近，缝的影响越显著。' : '影响很小。' }, b)
    ];
  },
  vars: f => [['$A_0$', M$(sig(f.A0) + '\\,\\mathrm{mm^2}')], ['绕行距离', f.st >= 1 ? M$(sig(f.a) + '\\,\\mathrm{mm}') : '—'], ['$A$', f.st >= 3 ? M$(sig(f.A) + '\\,\\mathrm{mm^2}') : '—'], ['倍数', f.st >= 3 ? sig(f.r, 2) + ' 倍' : '—']],
  doc: { '$A_0$': '平面完整时的回路面积', '绕行距离': '回流沿缝多走的单程距离', '$A$': '有缝时的回路面积（粗略模型）', '倍数': '和完整平面相比' },
  fig: { title: '俯视：信号线与下方的地平面', hint: '回流贴着信号线走，遇到缝只能绕开', draw(f, c) {
    let s = rect(20, 20, 432, 170, 'pplane', 6); const k = 4.4, cx = 236, cy = 105, L = c.len * k / 1.0;
    if (c.slot) s += rect(cx - 4, cy - c.slot / 2 * k, 8, c.slot * k, 'pslot');
    s += pl([[cx - L / 2, cy], [cx + L / 2, cy]], 'ptr');
    const yb = cy + 6;
    if (!c.slot || f.st < 1) s += pl([[cx - L / 2, yb], [cx + L / 2, yb]], 'pretn');
    else { const e = cy + c.slot / 2 * k + 6; s += pl([[cx + L / 2, yb], [cx + 10, yb], [cx + 10, e], [cx - 10, e], [cx - 10, yb], [cx - L / 2, yb]], 'pretn'); }
    s += tx(cx - L / 2 - 6, cy + 4, '源', 'xs w', 'end') + tx(cx + L / 2 + 6, cy + 4, '负载', 'xs w', 'start');
    if (f.st >= 3) s += tx(cx, 36, '回路面积 ≈ ' + sig(f.A) + ' mm²（' + sig(f.r, 2) + ' 倍）', 'sm w b');
    return SV(472, 204, s);
  } }
});

/* ===================================================================
   第 11 课：符号引脚 ↔ 封装焊盘
   =================================================================== */
const SYMS = { b1: ['三极管符号 1B 2E 3C', ['B', 'E', 'C']], b2: ['三极管符号 1E 2B 3C', ['E', 'B', 'C']], m1: ['MOS 管符号 1G 2S 3D', ['G', 'S', 'D']] };
const PARTS = { s8050: ['S8050（SOT-23，1B 2E 3C）', ['B', 'E', 'C'], 'npn'], other: ['某型号三极管（SOT-23，1E 2B 3C）', ['E', 'B', 'C'], 'npn'], ao3400: ['AO3400（SOT-23，1G 2S 3D）', ['G', 'S', 'D'], 'mos'] };
const NETOF = { B: 'IO_CTRL', E: 'GND', C: 'LOAD', G: 'IO_CTRL', S: 'GND', D: 'LOAD' };
D.push({
  id: 'pinmap', stage: 10, tab: '引脚对照', title: '编号一致，功能才一致', cfg: { sym: 'b1', part: 's8050' },
  ctl: [{ k: 'sym', label: '原理图里用的符号', type: 'select', opts: Object.entries(SYMS).map(([k, v]) => [k, v[0]]) },
    { k: 'part', label: '实际采购的器件', type: 'select', opts: Object.entries(PARTS).map(([k, v]) => [k, v[0]]) }],
  prob: { d: '一个 SOT-23 开关管做低端开关：控制端接 IO_CTRL，负载端接 LOAD，另一端接 GND。原理图符号决定了“几号引脚接哪个网络”，封装把网络放到几号焊盘上，实物再决定几号焊盘是哪个功能。逐个引脚对照，看三者是否一致。', look: '左边是三个焊盘和它们分到的网络，右边是实物在这个焊盘上的真实功能。不一致的行标红。' },
  lang: 'math',
  code: () => ['符号：引脚 $n$ 属于哪个网络', '封装：焊盘 $n$ 得到同一个网络', '实物：焊盘 $n$ 是什么功能', '逐脚比较：网络是否符合这个功能', '结论'],
  build(c) {
    const S = SYMS[c.sym][1], P = PARTS[c.part][1], F = [];
    const rows = [0, 1, 2].map(i => ({ n: i + 1, net: NETOF[S[i]], fn: P[i], want: NETOF[P[i]] }));
    rows.forEach(r => { r.ok = r.net === r.want; });
    const b = { rows };
    F.push(Object.assign({ line: 0, st: 0, k: -1, note: '符号把引脚 1、2、3 分别接到 ' + rows.map(r => '`' + r.net + '`').join('、') + '。' }, b));
    F.push(Object.assign({ line: 1, st: 1, k: -1, note: '转 PCB 时，软件按编号把网络放到焊盘 1、2、3 上，和符号完全一样。封装本身不知道哪只脚是什么功能。' }, b));
    rows.forEach((r, i) => F.push(Object.assign({ line: 3, st: 2, k: i, note: '焊盘 ' + r.n + '：分到 `' + r.net + '`，实物这只脚是 **' + r.fn + '**，它应当接 `' + r.want + '`。' + (r.ok ? '一致 ✓' : '**不一致**。') }, b)));
    const bad = rows.filter(r => !r.ok);
    F.push(Object.assign({ line: 4, st: 3, k: 9, bad: bad.length, note: !bad.length ? '三只脚全部一致，可以使用。' : PARTS[c.part][2] !== (c.sym === 'm1' ? 'mos' : 'npn') ? '**符号和器件根本不是同一类管子**，电路无法工作。' : '**有 ' + bad.length + ' 只脚接错**：' + bad.map(r => r.fn + ' 接到了 ' + r.net).join('，') + '。原理图看起来完全正确，DRC 也查不出来，只有对照手册才能发现。' }, b));
    return F;
  },
  vars: (f, c) => [['符号', SYMS[c.sym][0]], ['器件', PARTS[c.part][0]], ['已核对', f.st >= 2 ? Math.min(f.k + 1, 3) + ' / 3' : '—'], ['接错的脚', f.st >= 3 ? (f.bad ? f.bad + ' 只' : '无') : '—']],
  doc: { '符号': '原理图里的引脚定义', '器件': '实际买到的型号和它的手册引脚', '已核对': '逐个焊盘对照的进度', '接错的脚': '网络和实物功能不符的焊盘数' },
  fig: { title: '焊盘、网络与实物功能', hint: '编号是唯一的对应关系', draw(f, c) {
    let s = ''; const X = 60, Y = 40;
    s += rect(X, Y + 30, 90, 56, 'pchip', 4) + tx(X + 45, Y + 64, 'SOT-23', 'xs w');
    const pads = [[X + 18, Y + 96], [X + 72, Y + 96], [X + 45, Y + 6]];
    pads.forEach(([x, y], i) => { const r = f.rows[i], on = f.k === i, bad = f.st >= 2 && f.k >= i && !r.ok; s += rect(x - 9, y - 7, 18, 14, 'pcu' + (bad ? ' hot' : '')) + tx(x, y + (i === 2 ? -12 : 26), String(i + 1), 'sm b' + (on ? ' hot' : '')); });
    f.rows.forEach((r, i) => {
      const y = Y + 10 + i * 46, done = f.st >= 2 && f.k >= i, cls = 'pcell' + (done ? (r.ok ? ' on' : ' hot') : '');
      s += tx(220, y + 18, '焊盘 ' + r.n, 'sm b', 'start') + rect(280, y, 80, 28, cls, 3) + tx(320, y + 18, r.net, 'xs') + rect(370, y, 80, 28, cls, 3) + tx(410, y + 18, done ? '实物 ' + r.fn : '?', 'xs');
    });
    s += tx(320, Y - 4, '分到的网络', 'xs mut') + tx(410, Y - 4, '实物功能', 'xs mut');
    return SV(472, 196, s);
  } }
});

/* ===================================================================
   第 12 课：交付文件的版本
   =================================================================== */
const DELIV = { none: '全部重新导出', bom: '改了 R1 的阻值，只重新导出了 Gerber', pkg: '把 R1 从 0603 改成 0805，只重新导出了 BOM' };
D.push({
  id: 'deliver', stage: 11, tab: '交付文件', title: '每份文件回答谁的问题', cfg: { ch: 'bom' },
  ctl: [{ k: 'ch', label: 'v1.0 之后做了什么', type: 'select', opts: Object.entries(DELIV) }],
  prob: { d: '一块板子交给板厂和贴片厂时，要交 Gerber、钻孔、BOM 和坐标文件。它们从不同角度描述**同一版**设计。设计 v1.0 导出过一次，之后改成 v1.1。选一种情况，看最后交出去的文件是否来自同一版。', look: '每行是一份文件：给谁、回答什么问题、来自哪一版。版本不一致的行标红。' },
  lang: 'math',
  code: () => ['Gerber：每层图形 → 制板', '钻孔：孔位和孔径 → 制板', 'BOM：位号与型号 → 采购', '坐标：位置和角度 → 贴片', '检查：全部来自同一版吗？'],
  build(c) {
    const ver = { g: 'v1.1', d: 'v1.1', b: 'v1.1', p: 'v1.1' };
    if (c.ch === 'bom') { ver.d = 'v1.0'; ver.b = 'v1.0'; ver.p = 'v1.0'; }
    if (c.ch === 'pkg') { ver.g = 'v1.0'; ver.d = 'v1.0'; ver.p = 'v1.0'; }
    const keys = ['g', 'd', 'b', 'p'], F = [], b = { ver };
    const notes = { g: 'Gerber 记录铜、阻焊、丝印、板框每一层的图形。', d: '钻孔文件记录每个孔的位置、孔径和是否金属化。', b: 'BOM 告诉采购每个位号买什么型号。', p: '坐标文件告诉贴片机每个元件放在哪、转多少度。' };
    keys.forEach((k, i) => F.push(Object.assign({ line: i, st: i, note: notes[k] + '这份文件来自 **' + ver[k] + '**。' }, b)));
    const mis = keys.filter(k => ver[k] !== 'v1.1');
    F.push(Object.assign({ line: 4, st: 4, mis: mis.length, note: !mis.length ? '四份文件都来自 v1.1，可以下单。' : c.ch === 'bom' ? '**BOM 还是 v1.0**：板子按新图形做，贴片厂却按旧阻值贴，R1 的值是错的。每份文件单独打开看都很正常。' : '**Gerber 和坐标还是 v1.0**：BOM 采购的是 0805 电阻，板上却是 0603 的焊盘，装不上。' }, b));
    return F;
  },
  vars: (f, c) => [['设计当前版本', 'v1.1'], ['变更', DELIV[c.ch]], ['不一致的文件', f.st >= 4 ? (f.mis ? f.mis + ' 份' : '无') : '—']],
  doc: { '设计当前版本': '最后检查过的那一版', '变更': 'v1.0 导出之后做的事', '不一致的文件': '不是来自当前版本的文件数' },
  fig: { title: '交付清单', hint: '同一版设计的四个侧面', draw(f) {
    const rows = [['g', 'Gerber', '制板', '每层长什么样'], ['d', '钻孔', '制板', '哪里打孔、多大'], ['b', 'BOM', '采购', '买什么型号'], ['p', '坐标', '贴片', '放哪、转多少度']];
    let s = tx(40, 28, '文件', 'xs mut', 'start') + tx(130, 28, '给谁', 'xs mut', 'start') + tx(200, 28, '回答的问题', 'xs mut', 'start') + tx(370, 28, '版本', 'xs mut', 'start');
    rows.forEach(([k, n, who, qn], i) => { const y = 38 + i * 38, shown = f.st >= i, bad = shown && f.ver[k] !== 'v1.1' && f.st >= 4;
      s += rect(30, y, 412, 32, 'prow' + (f.st === i ? ' on' : bad ? ' bad' : ''), 3) + tx(40, y + 21, n, 'sm b' + (f.st === i ? ' w' : ''), 'start') + tx(130, y + 21, who, 'sm' + (f.st === i ? ' w' : ''), 'start') + tx(200, y + 21, qn, 'sm' + (f.st === i ? ' w' : ''), 'start') + (shown ? tx(370, y + 21, f.ver[k], 'sm b' + (f.st === i ? ' w' : bad ? ' hot' : ''), 'start') : ''); });
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 13 课：mil / mm 与网格吸附
   =================================================================== */
const GRIDS = { '0.1mm': ['0.1 mm', 0.1], '0.05mm': ['0.05 mm', 0.05], '50mil': ['50 mil', 1.27], '25mil': ['25 mil', 0.635], '10mil': ['10 mil', 0.254] };
D.push({
  id: 'units', stage: 12, tab: 'mil 与网格', title: '网格和元件间距要配套', cfg: { pitch: 2.54, grid: '0.1mm', n: 10 },
  ctl: [{ k: 'pitch', label: '元件引脚间距', type: 'select', num: true, opts: [[2.54, '2.54 mm（排针，100 mil）'], [1.27, '1.27 mm（SOIC，50 mil）'], [0.5, '0.5 mm（细间距芯片）']] },
    { k: 'grid', label: '吸附网格', type: 'select', opts: Object.entries(GRIDS).map(([k, v]) => [k, v[0]]) },
    { k: 'n', label: '引脚个数', min: 2, max: 20, step: 1 }],
  prob: { d: '在网格上一个一个地摆一排焊盘：每个焊盘的理想位置是“间距 × 序号”，但鼠标只能吸附到最近的网格点上。网格和元件间距不配套时，每个焊盘都会偏一点。$1\\,\\mathrm{mil}=0.0254\\,\\mathrm{mm}$。', look: '上面一排是理想位置，下面是吸附后的位置，红色竖线表示偏差。' },
  lang: 'math',
  code: () => ['间距换算：$\\mathrm{mil}=\\mathrm{mm}\\div0.0254$', '第 $i$ 个焊盘的理想位置 $x_i=i\\times p$', '吸附到最近的网格点', '偏差 $=$ 吸附位置 $-$ 理想位置', '最大偏差和焊盘宽度比较'],
  build(c) {
    const g = GRIDS[c.grid][1], xs = [], F = [];
    for (let i = 0; i < c.n; i++) { const x = i * c.pitch, sn = Math.round(x / g + 1e-9) * g; xs.push([x, sn, sn - x]); }
    const mx = Math.max(...xs.map(v => Math.abs(v[2]))), b = { xs, mx, g };
    F.push(Object.assign({ line: 0, st: 0, note: '间距 ' + M$(c.pitch + '\\,\\mathrm{mm}=' + sig(c.pitch / 0.0254, 4) + '\\,\\mathrm{mil}') + '，网格 ' + M$(sig(g, 4) + '\\,\\mathrm{mm}=' + sig(g / 0.0254, 4) + '\\,\\mathrm{mil}') + '。' }, b));
    F.push(Object.assign({ line: 1, st: 1, note: '理想位置：' + M$(xs.slice(0, 4).map(v => fx(v[0], 3)).join(',\\ ') + (c.n > 4 ? ',\\ \\dots' : '')) + '（mm）。' }, b));
    F.push(Object.assign({ line: 2, st: 2, note: '吸附后：' + M$(xs.slice(0, 4).map(v => fx(v[1], 3)).join(',\\ ') + (c.n > 4 ? ',\\ \\dots' : '')) + '。' }, b));
    F.push(Object.assign({ line: 3, st: 3, note: mx < 1e-6 ? '每个焊盘都正好落在网格上，没有偏差。' : '最大偏差 ' + M$(fx(mx * 1000, 0) + '\\,\\mu\\mathrm m') + '，出现在第 ' + (xs.findIndex(v => Math.abs(Math.abs(v[2]) - mx) < 1e-9) + 1) + ' 个焊盘。' }, b));
    F.push(Object.assign({ line: 4, st: 4, note: mx < 1e-6 ? '网格和间距配套。**摆英制间距的元件用 mil 网格，公制元件用 mm 网格。**' : mx < 0.05 ? '偏差不大，但焊盘之间的间距已经不均匀，对排针和插座来说会让插接变紧。换成能整除间距的网格（如 ' + (c.pitch === 0.5 ? '0.05 mm' : '25 或 50 mil') + '）。' : '**偏差已经是焊盘宽度的相当一部分**，元件可能焊不上。换成能整除间距的网格。' }, b));
    return F;
  },
  vars: (f, c) => [['间距', M$(c.pitch + '\\,\\mathrm{mm}=' + sig(c.pitch / 0.0254, 4) + '\\,\\mathrm{mil}')], ['网格', M$(sig(f.g, 4) + '\\,\\mathrm{mm}')], ['最大偏差', f.st >= 3 ? M$(fx(f.mx * 1000, 0) + '\\,\\mu\\mathrm m') : '—']],
  doc: { '间距': '元件相邻引脚的中心距', '网格': '鼠标吸附的间隔', '最大偏差': '吸附位置和理想位置差得最多的一个' },
  fig: { title: '理想位置与吸附位置', hint: '红线：偏差（放大显示）', draw(f, c) {
    let s = ''; const n = c.n, W = 420, k = W / Math.max(c.pitch * (n - 1), 1e-9), X0 = 26;
    s += line(X0, 60, X0 + W, 60, 'pw') + line(X0, 130, X0 + W, 130, 'pw') + tx(X0, 44, '理想', 'xs mut', 'start') + tx(X0, 154, '吸附后', 'xs mut', 'start');
    f.xs.forEach(([x, sn, e]) => { const a = X0 + x * k, bb = X0 + x * k + e * k * 6; s += rect(a - 4, 54, 8, 12, 'pcu'); if (f.st >= 2) s += rect(bb - 4, 124, 8, 12, 'pcu') + (Math.abs(e) > 1e-6 && f.st >= 3 ? line(a, 72, bb, 118, 'pdash') : ''); });
    if (f.st >= 3) s += tx(236, 186, '最大偏差 ' + fx(f.mx * 1000, 0) + ' μm（图中偏差放大 6 倍）', 'sm ' + (f.mx > 1e-6 ? 'hot' : 'ok'));
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 14 课：间距矩阵与 DRC
   =================================================================== */
const PAIRS = { tt: ['导线 - 导线', 0.15], tp: ['导线 - 焊盘', 0.2], pp: ['焊盘 - 焊盘', 0.2], tc: ['导线 - 铺铜', 0.3], vt: ['过孔 - 导线', 0.15] };
D.push({
  id: 'clear', stage: 13, tab: '间距矩阵', title: 'DRC 用哪一格判断', cfg: { pair: 'tp', d: 0.18 },
  ctl: [{ k: 'pair', label: '两个对象（不同网络）', type: 'select', opts: Object.entries(PAIRS).map(([k, v]) => [k, v[0]]) },
    { k: 'd', label: '实际距离', min: 0.05, max: 0.5, step: 0.01, fmt: v => v.toFixed(2) + ' mm' }],
  prob: { d: '间距规则是一张表：行和列都是对象类型，相交的格子是这两类对象之间的最小间距。DRC 先认出是哪两类对象，再查对应的格子。本演示的规则值仅作示例，另外按 $0.127\\,\\mathrm{mm}$（$5\\,\\mathrm{mil}$）作为示例的板厂工艺下限。', look: '左边是间距矩阵，黄色格子是这一对对象用到的规则；右边是两个对象和它们之间的距离。' },
  lang: 'math',
  code: () => ['认出两个对象的类型', '在矩阵里找到对应的格子', '实际距离 $\\ge$ 规则值？', '规则本身不小于工艺下限？', '输出 DRC 结果'],
  build(c) {
    const [nm, rule] = PAIRS[c.pair], ok = c.d >= rule - 1e-9, fab = c.d >= 0.127, b = { rule, ok, fab };
    return [
      Object.assign({ line: 0, st: 0, note: '两个对象：' + nm + '，属于不同网络。' }, b),
      Object.assign({ line: 1, st: 1, note: '矩阵里“' + nm + '”这一格是 ' + M$(rule + '\\,\\mathrm{mm}') + '。注意不同的对象组合规则不同，不能只看全局的那一个数。' }, b),
      Object.assign({ line: 2, st: 2, note: M$(fx(c.d) + (ok ? '\\ge' : '<') + rule) + (ok ? '，满足规则。' : '，**违反规则**。') }, b),
      Object.assign({ line: 3, st: 3, note: '示例规则都不小于工艺下限 ' + M$('0.127\\,\\mathrm{mm}') + '。' + (!fab ? '**而这个距离已经小于工艺下限**，就算把规则改小让 DRC 通过，板厂也做不出来。' : '') }, b),
      Object.assign({ line: 4, st: 4, note: ok ? 'DRC 通过。' : 'DRC 报告：**' + nm + ' 间距 ' + fx(c.d) + ' mm，小于 ' + rule + ' mm**。先在画布上找到这两个对象，把它们挪开，而不是把规则改小。' }, b)
    ];
  },
  vars: (f, c) => [['对象', PAIRS[c.pair][0]], ['规则值', f.st >= 1 ? M$(f.rule + '\\,\\mathrm{mm}') : '—'], ['实际距离', M$(fx(c.d) + '\\,\\mathrm{mm}')], ['DRC', f.st >= 2 ? (f.ok ? '通过' : '报错') : '—']],
  doc: { '对象': '这一对对象的类型', '规则值': '矩阵里对应格子的最小间距', '实际距离': '画布上两个对象之间的距离', 'DRC': '检查结果' },
  fig: { title: '间距矩阵与两个对象', hint: '黄色：本次用到的规则', draw(f, c) {
    const T = ['导线', '焊盘', '过孔', '铺铜'], M = [[0.15, 0.2, 0.15, 0.3], [0.2, 0.2, 0.2, 0.3], [0.15, 0.2, 0.15, 0.3], [0.3, 0.3, 0.3, 0.3]];
    const map = { tt: [0, 0], tp: [0, 1], pp: [1, 1], tc: [0, 3], vt: [2, 0] }, [ri, ci] = map[c.pair];
    let s = ''; const X = 20, Y = 30, w = 46, h = 26;
    T.forEach((t, j) => { s += tx(X + 50 + j * w + w / 2, Y + 16, t, 'xs mut'); s += tx(X + 44, Y + h + j * h + 17, t, 'xs mut', 'end'); });
    M.forEach((r, i) => r.forEach((v, j) => { const on = f.st >= 1 && ((i === ri && j === ci) || (i === ci && j === ri)); s += rect(X + 50 + j * w, Y + h + i * h, w - 2, h - 2, 'pcell' + (on ? ' sel' : ''), 2) + tx(X + 50 + j * w + w / 2, Y + h + i * h + 17, String(v), 'xs'); }));
    const cx = 340, k = 260;
    s += rect(cx - 70, 70, 50, 70, 'pcu') + rect(cx - 20 + c.d * k, 70, 50, 70, c.pair.includes('c') ? 'pcu' : 'pcu') + tx(cx - 45, 160, PAIRS[c.pair][0].split(' - ')[0], 'xs') + tx(cx + 5 + c.d * k, 160, PAIRS[c.pair][0].split(' - ')[1], 'xs');
    s += line(cx - 20, 105, cx - 20 + c.d * k, 105, 'pdash') + tx(cx - 20 + c.d * k / 2, 60, fx(c.d) + ' mm', 'sm b ' + (f.st >= 2 ? (f.ok ? 'ok' : 'hot') : ''));
    return SV(472, 190, s);
  } }
});

/* ===================================================================
   第 15 课：LM358 符号核对
   =================================================================== */
const LM = [['OUT1', 1], ['IN1−', 2], ['IN1+', 3], ['GND', 4], ['IN2+', 5], ['IN2−', 6], ['OUT2', 7], ['VCC', 8]];
D.push({
  id: 'lm358', stage: 14, tab: 'LM358 引脚表', title: '名称写对不够，编号要对', cfg: { err: 'swap' },
  ctl: [{ k: 'err', label: '自画符号的情况', type: 'select', opts: [['none', '全部按手册'], ['swap', 'IN1+ / IN1− 名称对、编号对调'], ['pwr', 'VCC 和 GND 编号对调']] }],
  prob: { d: '自己画的 LM358 符号，逐行和手册核对：**编号**决定接到哪个实物引脚，**名称**只是给人看的。运放 1 接成同相放大器：信号进 IN1+，输出经电阻分压反馈到 IN1−。', look: '表格每行一个物理引脚，左边是符号里写的，右边是手册里这个编号真正的功能。' },
  lang: 'math',
  code: () => ['读符号上的一行：名称、编号', '查手册：这个编号是什么功能', '名称和功能一致？', '全部 8 行核对完', '转到 PCB 后电路实际是什么样'],
  build(c) {
    const sym = LM.map(([n, k]) => [n, k]);
    if (c.err === 'swap') { sym[1] = ['IN1−', 3]; sym[2] = ['IN1+', 2]; }
    if (c.err === 'pwr') { sym[3] = ['GND', 8]; sym[7] = ['VCC', 4]; }
    const rows = sym.map(([n, k]) => ({ n, k, real: LM[k - 1][0] })), F = [];
    rows.forEach(r => { r.ok = r.n === r.real; });
    F.push({ line: 0, st: 0, i: -1, rows, note: '符号上有 8 个引脚。逐行核对。' });
    rows.forEach((r, i) => F.push({ line: 2, st: 1, i, rows, note: '符号写着 `' + r.n + '`，编号 ' + r.k + '；手册里 ' + r.k + ' 脚是 `' + r.real + '`。' + (r.ok ? '✓' : '**不一致**') }));
    const bad = rows.filter(r => !r.ok);
    F.push({ line: 3, st: 2, i: 9, rows, bad: bad.length, note: bad.length ? '有 ' + bad.length + ' 行不一致。' : '8 行全部一致。' });
    F.push({ line: 4, st: 3, i: 9, rows, bad: bad.length, note: c.err === 'swap' ? '原理图上信号进 IN1+、反馈接 IN1−，看起来是同相放大器；板子上信号实际进了**反相输入**，反馈进了**同相输入**，负反馈变成正反馈，输出直接撞到电源轨。ERC 和 DRC 都不会报错。' : c.err === 'pwr' ? '**电源和地接反**：上电后芯片承受反向电压，很可能直接损坏。' : '符号可以放心使用。' });
    return F;
  },
  vars: (f, c) => [['已核对', Math.max(0, Math.min(f.i + 1, 8)) + ' / 8'], ['不一致', f.st >= 2 ? (f.bad ? f.bad + ' 行' : '无') : '—']],
  doc: { '已核对': '已经和手册对照的引脚数', '不一致': '名称和编号对应的手册功能不符的行数' },
  fig: { title: '符号引脚表 ↔ 手册', hint: '编号决定连接，名称只给人看', draw(f) {
    let s = tx(60, 24, '符号名称', 'xs mut') + tx(130, 24, '编号', 'xs mut') + tx(220, 24, '手册里这个编号', 'xs mut');
    f.rows.forEach((r, i) => { const y = 32 + i * 21, done = f.i >= i, on = f.i === i;
      s += rect(20, y, 260, 18, 'prow' + (on ? ' on' : done && !r.ok ? ' bad' : done ? ' done' : ''), 2) + tx(60, y + 13, r.n, 'xs' + (on ? ' w' : '')) + tx(130, y + 13, String(r.k), 'xs b' + (on ? ' w' : '')) + (done ? tx(220, y + 13, r.real, 'xs' + (on ? ' w' : !r.ok ? ' hot' : '')) : ''); });
    /* 运放示意 */
    const x = 330, y = 70, sw = f.st >= 3 && f.rows[1].n !== f.rows[1].real;
    s += '<polygon class="pres" points="' + x + ',' + (y - 30) + ' ' + x + ',' + (y + 30) + ' ' + (x + 60) + ',' + y + '"/>' + tx(x + 8, y - 12, sw ? '−' : '+', 'b') + tx(x + 8, y + 22, sw ? '+' : '−', 'b');
    s += line(x - 30, y - 15, x, y - 15, 'pw') + tx(x - 34, y - 11, '信号', 'xs', 'end') + line(x + 60, y, x + 100, y, 'pw') + pl([[x + 85, y], [x + 85, y + 55], [x - 15, y + 55], [x - 15, y + 15], [x, y + 15]], 'pw') + tx(x + 35, y + 70, '反馈', 'xs mut');
    if (f.st >= 3) s += tx(x + 30, y + 100, sw ? '实际：正反馈，输出饱和' : f.bad ? '电源接反' : '同相放大 ✓', 'sm b ' + (f.bad ? 'hot' : 'ok'));
    return SV(472, 208, s);
  } }
});

/* ===================================================================
   第 16 课：SOIC-8 焊盘坐标
   =================================================================== */
D.push({
  id: 'soic', stage: 15, tab: 'SOIC-8 坐标', title: '用坐标核对脚距、跨距和编号', cfg: { rowc: 5.4, padl: 1.55, view: 'top' },
  ctl: [{ k: 'rowc', label: '两排焊盘中心距', min: 4.4, max: 6.4, step: 0.1, fmt: v => v.toFixed(1) + ' mm' },
    { k: 'padl', label: '焊盘长度', min: 0.8, max: 2.2, step: 0.05, fmt: v => v.toFixed(2) + ' mm' },
    { k: 'view', label: '参照手册的哪张图', type: 'select', opts: [['top', '顶视图（正确）'], ['bottom', '底视图（直接照画，错误）']] }],
  prob: { d: '按 SOIC-8 的典型尺寸画封装：脚距 $1.27\\,\\mathrm{mm}$，本体宽约 $3.9\\,\\mathrm{mm}$，引脚末端跨距约 $6.0\\,\\mathrm{mm}$（具体以所用型号手册为准）。以封装中心为原点，算出 8 个焊盘的中心坐标，检查焊盘是否盖住引脚的焊接面并向外留出余量，编号是否从 1 脚开始逆时针。', look: '灰色是器件本体，细长条是引脚，橙色是焊盘，数字是焊盘编号。' },
  lang: 'math',
  code: () => ['$x$：$\\pm0.635,\\ \\pm1.905$（$=0.5p,\\ 1.5p$）', '$y=\\pm$ 中心距 $/2$', '编号：下排左→右 1–4，上排右→左 5–8', '内缘 $=y-$ 长度$/2$：能盖住引脚根部吗', '外缘 $=y+$ 长度$/2$：比引脚末端多出余量吗', '结论'],
  build(c) {
    const p = 1.27, xs = [-1.5 * p, -0.5 * p, 0.5 * p, 1.5 * p], yb = c.rowc / 2;
    let pads = xs.map((x, i) => ({ n: i + 1, x, y: -yb })).concat(xs.slice().reverse().map((x, i) => ({ n: i + 5, x, y: yb })));
    if (c.view === 'bottom') pads = pads.map(q => ({ n: q.n, x: -q.x, y: q.y }));
    const inner = yb - c.padl / 2, outer = yb + c.padl / 2, F = [], b = { pads, inner, outer };
    const heel = inner <= 2.35, notUnder = inner >= 1.6, toe = outer >= 3.2;
    Object.assign(b, { heel, notUnder, toe });
    F.push(Object.assign({ line: 0, st: 0, note: '一排 4 个焊盘关于中心对称，间隔 1.27：' + M$('x=-1.905,\\ -0.635,\\ 0.635,\\ 1.905') + '。' }, b));
    F.push(Object.assign({ line: 1, st: 1, note: M$('y=\\pm' + fx(yb, 2) + '\\,\\mathrm{mm}') + '。' }, b));
    F.push(Object.assign({ line: 2, st: 2, note: c.view === 'top' ? '顶视图：1 脚在左下，下排 1→4 从左到右，上排 5→8 从右到左（逆时针）。' : '**按底视图直接画**：左右镜像了，1 脚跑到了右下角，4 脚到了左下角。外形完全对称，屏幕上看不出来，但每个编号都对应错了引脚。' }, b));
    F.push(Object.assign({ line: 3, st: 3, note: '焊盘内缘在 ' + M$('|y|=' + fx(inner, 2)) + '。' + (!notUnder ? '**焊盘伸进本体下面太多**，可能和本体下方的其他焊盘或过孔冲突。' : heel ? '能盖住引脚根部（脚跟），焊锡可以在内侧形成焊点。' : '**内缘太靠外**，引脚根部下面没有焊盘。') }, b));
    F.push(Object.assign({ line: 4, st: 4, note: '焊盘外缘在 ' + M$('|y|=' + fx(outer, 2)) + '，引脚末端在约 3.0。' + (toe ? '向外多出 ' + M$(fx(outer - 3, 2) + '\\,\\mathrm{mm}') + '，焊锡可以爬上引脚末端（脚趾）。' : '**外缘没有超出引脚末端**，焊锡没有地方爬，焊点不牢。') }, b));
    const ok = heel && toe && notUnder && c.view === 'top';
    F.push(Object.assign({ line: 5, st: 5, ok, note: ok ? '结论：脚距、跨距、编号都对，可以和符号绑定。' : '结论：**这个封装需要修改**。' + (c.view !== 'top' ? '先把底视图镜像成顶视图再画。' : '') }, b));
    return F;
  },
  vars: (f, c) => [['$y$', M$('\\pm' + fx(c.rowc / 2, 2) + '\\,\\mathrm{mm}')], ['内缘', f.st >= 3 ? M$(fx(f.inner, 2) + '\\,\\mathrm{mm}') + (f.heel && f.notUnder ? ' ✓' : ' ✗') : '—'], ['外缘', f.st >= 4 ? M$(fx(f.outer, 2) + '\\,\\mathrm{mm}') + (f.toe ? ' ✓' : ' ✗') : '—'], ['1 脚位置', f.st >= 2 ? (c.view === 'top' ? '左下 ✓' : '右下 ✗') : '—']],
  doc: { '$y$': '两排焊盘中心的纵坐标', '内缘': '焊盘靠近本体的一端，应能盖住引脚根部', '外缘': '焊盘外端，应超出引脚末端约 0.2 mm', '1 脚位置': '顶视图里 1 号焊盘应在左下' },
  fig: { title: 'SOIC-8 封装（顶视图）', hint: '单位 mm，放大约 26 倍', draw(f, c) {
    let s = ''; const k = 26, cx = 236, cy = 106, X = x => cx + x * k, Y = y => cy - y * k;
    s += rect(X(-2.45), Y(1.95), 4.9 * k, 3.9 * k, 'pbodyic', 3) + '<circle class="pdot" cx="' + X(-2.1) + '" cy="' + Y(-1.55) + '" r="3"/>';
    [-1.905, -0.635, 0.635, 1.905].forEach(x => { [-1, 1].forEach(sg => { s += rect(X(x - 0.2), sg > 0 ? Y(3.0) : Y(-1.95), 0.4 * k, 1.05 * k, 'plead'); }); });
    f.pads.forEach(q => { const sh = f.st >= 1; if (!sh) return; s += rect(X(q.x - 0.3), Y(q.y + c.padl / 2 * (q.y > 0 ? 1 : 1)), 0.6 * k, c.padl * k, 'pcu pad8') + (f.st >= 2 ? tx(X(q.x), Y(q.y) + 4, String(q.n), 'xs b' + (q.n === 1 ? ' hot' : '')) : ''); });
    if (f.st >= 3) s += line(X(-3.4), Y(-3.0), X(3.4), Y(-3.0), 'pdash') + tx(X(3.5), Y(-3.0) + 4, '引脚末端', 'xs mut', 'start');
    return SV(472, 212, s);
  } }
});

/* ===================================================================
   第 17 课：电源预算与 LDO 发热
   =================================================================== */
D.push({
  id: 'budget', stage: 16, tab: '电源预算', title: 'LDO 会不会太烫', cfg: { vin: 5, led8: true, ext: 100, th: 90 },
  ctl: [{ k: 'vin', label: 'LDO 输入电压', type: 'select', num: true, opts: [[5, '5 V（USB）'], [9, '9 V'], [12, '12 V'], [3.7, '3.7 V（锂电池）']] },
    { k: 'led8', label: '8 颗 LED 全亮', type: 'toggle' },
    { k: 'ext', label: '外接模块电流', min: 0, max: 400, step: 20, fmt: v => v + ' mA' },
    { k: 'th', label: '热阻 θJA', type: 'select', num: true, opts: [[60, '60 °C/W（铜皮很大）'], [90, '90 °C/W（常见）'], [130, '130 °C/W（铜皮很小）']] }],
  prob: { d: '51 核心板用一颗 AMS1117-3.3 把输入降到 $3.3\\,\\mathrm V$。把所有负载电流加起来，算 LDO 的发热和温升。主控按 $20\\,\\mathrm{mA}$、电源灯 $2\\,\\mathrm{mA}$、每颗 LED $3\\,\\mathrm{mA}$ 估计；环境温度按 $25\\,^\\circ\\mathrm C$，结温上限按 $125\\,^\\circ\\mathrm C$，压差按至少 $1.3\\,\\mathrm V$（均为示例，以手册为准）。', look: '左边是负载电流的柱状叠加，右边是 LDO 的温度计。' },
  lang: 'math',
  code: () => ['$I=I_{MCU}+I_{\\text{灯}}+I_{LED}+I_{\\text{外}}$', '压差 $U_{IN}-3.3\\ge1.3\\,\\mathrm V$ ？', '$P=(U_{IN}-3.3)\\times I$', '$\\Delta T=P\\times\\theta_{JA}$', '$T_J=25+\\Delta T\\le125\\,^\\circ\\mathrm C$ ？'],
  build(c) {
    const I = (20 + 2 + (c.led8 ? 24 : 0) + c.ext) / 1000, dv = c.vin - 3.3, P = Math.max(0, dv) * I, dT = P * c.th, Tj = 25 + dT, F = [], b = { I, dv, P, dT, Tj };
    F.push(Object.assign({ line: 0, st: 0, note: '总电流 ' + M$('20+2+' + (c.led8 ? 24 : 0) + '+' + c.ext + '=' + sig(I * 1000) + '\\,\\mathrm{mA}') + '。AMS1117 最大能给约 ' + M$('800\\,\\mathrm{mA}') + '，' + (I > 0.8 ? '**已经超出**。' : '电流本身没问题。') }, b));
    if (dv < 1.3) { F.push(Object.assign({ line: 1, st: 1, drop: 1, note: '**压差只有 ' + M$(fx(dv, 1) + '\\,\\mathrm V') + '，不够 ' + M$('1.3\\,\\mathrm V') + '**。输出会跟着输入往下掉，稳不住 ' + M$('3.3\\,\\mathrm V') + '。锂电池供电要选超低压差 LDO（压差约 ' + M$('0.2\\,\\mathrm V') + '）。' }, b)); return F; }
    F.push(Object.assign({ line: 1, st: 1, note: '压差 ' + M$(fx(dv, 1) + '\\,\\mathrm V') + '，够。' }, b));
    F.push(Object.assign({ line: 2, st: 2, note: M$('P=' + fx(dv, 1) + '\\times' + sig(I) + '\\approx' + q(P, 'W')) + '。多出来的电压全部变成热。' }, b));
    F.push(Object.assign({ line: 3, st: 3, note: M$('\\Delta T=' + sig(P) + '\\times' + c.th + '\\approx' + fx(dT, 0) + '\\,^\\circ\\mathrm C') + '。' }, b));
    F.push(Object.assign({ line: 4, st: 4, note: M$('T_J\\approx' + fx(Tj, 0) + '\\,^\\circ\\mathrm C') + '。' + (Tj > 125 ? '**超过结温上限**，LDO 会触发过热保护反复断电。要么减小压差（先用 DCDC 降到 5 V 再 LDO），要么换 DCDC。' : Tj > 85 ? '没超上限，但已经很烫，长期工作寿命会缩短。加大铜皮或减小压差。' : '温度合理。') }, b));
    return F;
  },
  vars: (f, c) => [['总电流', M$(sig(f.I * 1000) + '\\,\\mathrm{mA}')], ['压差', M$(fx(f.dv, 1) + '\\,\\mathrm V')], ['发热', f.st >= 2 ? M$(q(f.P, 'W')) : '—'], ['结温', f.st >= 4 ? M$(fx(f.Tj, 0) + '\\,^\\circ\\mathrm C') : '—']],
  doc: { '总电流': '所有负载电流之和', '压差': '输入减输出，AMS1117 至少要约 1.3 V', '发热': '压差 × 电流', '结温': '环境温度加温升' },
  fig: { title: '负载电流与 LDO 温度', hint: '柱子越高，LDO 越热', draw(f, c) {
    let s = ''; const parts = [['主控', 20], ['电源灯', 2], ['LED', c.led8 ? 24 : 0], ['外接', c.ext]], X = 70, B = 180, k = 140 / Math.max(150, f.I * 1000);
    let y = B, ly = B + 6; parts.forEach(([n, v], i) => { if (!v) return; const h = v * k; s += rect(X, y - h, 60, h, ['pbar a', 'pbar b', 'pbar c', 'pbar d'][i]); ly = Math.min(ly - 14, y - h / 2 + 4); s += tx(X + 70, ly, n + ' ' + v + ' mA', 'xs', 'start'); y -= h; });
    s += line(X - 10, B, X + 70, B, 'pw') + tx(X + 30, B + 16, '合计 ' + sig(f.I * 1000) + ' mA', 'sm b');
    const tx0 = 360, ty = 30, th = 150, T = f.st >= 4 ? Math.min(160, f.Tj) : 25;
    s += rect(tx0, ty, 22, th, 'ptherm', 11) + rect(tx0 + 4, ty + th - (T / 160) * th, 14, (T / 160) * th, T > 125 ? 'pmerc hot' : T > 85 ? 'pmerc warm' : 'pmerc', 7) + line(tx0 - 6, ty + th - 125 / 160 * th, tx0 + 28, ty + th - 125 / 160 * th, 'pdash') + tx(tx0 + 32, ty + th - 125 / 160 * th + 4, '125 °C', 'xs hot', 'start');
    if (f.st >= 4) s += tx(tx0 + 11, ty + th + 18, fx(f.Tj, 0) + ' °C', 'sm b ' + (f.Tj > 125 ? 'hot' : ''));
    if (f.drop) s += tx(tx0 + 11, ty + th + 18, '压差不够', 'sm b hot');
    return SV(472, 210, s);
  } }
});

/* ===================================================================
   第 18 课：复位 RC 与晶振负载电容
   =================================================================== */
D.push({
  id: 'reset', stage: 17, tab: '上电复位', title: 'RST 的高电平维持多久', cfg: { r: 10000, c: 10, th: 0.5 },
  ctl: [{ k: 'r', label: '电阻 R', type: 'select', num: true, opts: [[4700, '4.7 kΩ'], [10000, '10 kΩ'], [47000, '47 kΩ']] },
    { k: 'c', label: '电容 C', type: 'select', num: true, opts: [[0.1, '0.1 μF'], [1, '1 μF'], [4.7, '4.7 μF'], [10, '10 μF'], [22, '22 μF']] },
    { k: 'th', label: '复位阈值（占 VCC 的比例）', type: 'select', num: true, opts: [[0.3, '0.3 VCC'], [0.5, '0.5 VCC（示例）'], [0.7, '0.7 VCC']] }],
  prob: { d: '经典 51 是高电平复位：电容从 VCC 接到 RST，电阻从 RST 接到地。上电瞬间电容电压不能突变，RST 和 VCC 一样高；随后电容充电，RST 按 $U_{CC}e^{-t/RC}$ 下降，降到阈值以下复位结束。复位要维持到电源和晶振都稳定以后，本演示按“至少 $10\\,\\mathrm{ms}$”作为示例目标。', look: '曲线是 RST 电压随时间变化，虚线是阈值，红点是复位结束的时刻。' },
  lang: 'math',
  code: () => ['$\\tau=RC$', '$U_{RST}(t)=U_{CC}\\,e^{-t/\\tau}$', '$t=\\tau\\ln(U_{CC}/U_{th})$', '和需要的复位时间比较'],
  build(c) {
    const tau = c.r * c.c * 1e-6, t = tau * Math.log(1 / c.th), ok = t >= 0.01, b = { tau, t, ok };
    return [
      Object.assign({ line: 0, st: 0, note: M$('\\tau=' + sig(c.r) + '\\times' + c.c + '\\times10^{-6}=' + q(tau, 's')) + '。' }, b),
      Object.assign({ line: 1, st: 1, note: '上电瞬间 RST ' + M$('=U_{CC}') + '；经过一个 ' + M$('\\tau') + ' 降到约 37%，三个 ' + M$('\\tau') + ' 降到约 5%。' }, b),
      Object.assign({ line: 2, st: 2, note: M$('t=' + sig(tau) + '\\times\\ln' + sig(1 / c.th, 3) + '\\approx' + q(t, 's')) + '。' }, b),
      Object.assign({ line: 3, st: 3, note: ok ? '复位维持 ' + M$(q(t, 's')) + '，足够等电源和晶振稳定。' + (t > 1 ? '不过超过 1 秒，按复位键后要等很久程序才开始跑。' : '') : '**只有 ' + M$(q(t, 's')) + '**，电源和晶振可能还没稳定复位就结束了，程序可能跑飞。加大 R 或 C。' }, b)
    ];
  },
  vars: f => [['$\\tau$', M$(q(f.tau, 's'))], ['复位时间', f.st >= 2 ? M$(q(f.t, 's')) : '—'], ['够不够', f.st >= 3 ? (f.ok ? '够' : '不够') : '—']],
  doc: { '$\\tau$': '时间常数 RC', '复位时间': 'RST 保持在阈值以上的时间', '够不够': '按示例目标 10 ms 判断' },
  fig: { title: 'RST 电压随时间下降', hint: '横轴到 4τ', draw(f, c) {
    let s = ''; const X0 = 50, Y0 = 170, W = 380, H = 130, tm = 4 * f.tau, X = t => X0 + t / tm * W, Y = v => Y0 - v * H;
    s += line(X0, Y0, X0 + W, Y0, 'pw') + line(X0, Y0, X0, Y0 - H - 10, 'pw') + tx(X0 - 6, Y(1) + 4, 'VCC', 'xs', 'end') + tx(X0 + W, Y0 + 16, '4τ = ' + qt(tm, 's'), 'xs mut', 'end');
    const pts = []; for (let i = 0; i <= 60; i++) { const t = tm * i / 60; pts.push([X(t).toFixed(1), Y(Math.exp(-t / f.tau)).toFixed(1)]); }
    if (f.st >= 1) s += pl(pts, 'pcurve');
    s += line(X0, Y(c.th), X0 + W, Y(c.th), 'pdash') + tx(X0 + W, Y(c.th) - 6, '阈值', 'xs hot', 'end');
    if (f.st >= 2) s += dot(X(f.t).toFixed(1), Y(c.th).toFixed(1), 'pnode hotd', 5) + tx(X(f.t) + 8, Y(c.th) + 18, 't = ' + qt(f.t, 's'), 'sm b ' + (f.ok ? 'ok' : 'hot'), 'start');
    return SV(472, 200, s);
  } }
});
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
D.push({
  id: 'xtal', stage: 17, tab: '晶振电容', title: '两只电容取多大', cfg: { cl: 20, cs: 5 },
  ctl: [{ k: 'cl', label: '晶体手册的负载电容 CL', type: 'select', num: true, opts: [[12, '12 pF'], [18, '18 pF'], [20, '20 pF']] },
    { k: 'cs', label: '杂散电容 Cs（估计）', min: 2, max: 8, step: 1, fmt: v => v + ' pF' }],
  prob: { d: '晶体两端各接一只电容到地。从晶体看出去，两只电容是串联的，再加上走线和引脚的杂散电容，总和要等于晶体手册规定的负载电容 $C_L$，频率才准。', look: '左边是晶体和两只电容，右边是 E12 标准值，红色是选中的值。' },
  lang: 'math',
  code: () => ['$C_L=\\dfrac{C_1C_2}{C_1+C_2}+C_s$', '取 $C_1=C_2=C$：$C=2(C_L-C_s)$', '选最接近的标准值', '反算实际负载电容'],
  build(c) {
    const C = 2 * (c.cl - c.cs), Ce = nearIn(E12, C), CLa = Ce / 2 + c.cs, b = { C, Ce, CLa };
    return [
      Object.assign({ line: 0, st: 0, note: '两只电容串联后的电容是 ' + M$('\\tfrac{C_1C_2}{C_1+C_2}') + '，加上杂散 ' + M$(c.cs + '\\,\\mathrm{pF}') + '，要等于 ' + M$(c.cl + '\\,\\mathrm{pF}') + '。' }, b),
      Object.assign({ line: 1, st: 1, note: M$('C=2\\times(' + c.cl + '-' + c.cs + ')=' + C + '\\,\\mathrm{pF}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: 'E12 里最接近的是 ' + M$(Ce + '\\,\\mathrm{pF}') + '。' }, b),
      Object.assign({ line: 3, st: 3, note: '实际负载电容 ' + M$(Ce + '/2+' + c.cs + '=' + sig(CLa) + '\\,\\mathrm{pF}') + '，' + (Math.abs(CLa - c.cl) <= 1.5 ? '和要求很接近。' : '和要求差 ' + M$(sig(CLa - c.cl) + '\\,\\mathrm{pF}') + '，频率会有少量偏差。') + (c.cl === 20 && c.cs === 5 ? '这就是很多 51 开发板用 ' + M$('30\\,\\mathrm{pF}') + ' 的原因。' : '') }, b)
    ];
  },
  vars: f => [['$C$（计算）', M$(f.C + '\\,\\mathrm{pF}')], ['$C$（E12）', f.st >= 2 ? M$(f.Ce + '\\,\\mathrm{pF}') : '—'], ['实际 $C_L$', f.st >= 3 ? M$(sig(f.CLa) + '\\,\\mathrm{pF}') : '—']],
  doc: { '$C$（计算）': '每只匹配电容的理想值', '$C$（E12）': '实际采购的标准值', '实际 $C_L$': '用标准值反算的负载电容' },
  fig: { title: '晶体与两只负载电容', hint: '从晶体两端看，两只电容是串联的', draw(f, c) {
    let s = ''; const x = 70, y = 50;
    s += rect(x + 50, y - 14, 40, 28, 'pres', 3) + tx(x + 70, y + 32, '晶体', 'xs') + line(x, y, x + 50, y, 'pw') + line(x + 90, y, x + 140, y, 'pw');
    [x, x + 140].forEach(px => { s += line(px, y, px, y + 40, 'pw') + line(px - 12, y + 40, px + 12, y + 40, 'pw thick') + line(px - 12, y + 48, px + 12, y + 48, 'pw thick') + line(px, y + 48, px, y + 70, 'pw') + gnd(px, y + 70) + tx(px + 16, y + 48, f.st >= 2 ? f.Ce + ' pF' : 'C = ?', 'xs b', 'start'); });
    const vals = around(E12, Math.max(10, f.C)), X = 300; s += tx(X + 60, 24, 'E12 标准值', 'xs mut');
    if (f.st >= 2) vals.forEach((v, i) => { const on = v === f.Ce; s += rect(X + 10, 34 + i * 28, 100, 22, 'pcell' + (on ? ' hot' : ''), 3) + tx(X + 60, 49 + i * 28, v + ' pF', on ? 'b hot' : ''); });
    return SV(472, 190, s);
  } }
});

/* ===================================================================
   第 19 课：上拉电阻
   =================================================================== */
D.push({
  id: 'pullup', stage: 18, tab: '上拉电阻', title: '电流和上升时间之间取值', cfg: { r: 4700, cp: 50, f: 100 },
  ctl: [{ k: 'r', label: '上拉电阻', type: 'select', num: true, opts: [[1000, '1 kΩ'], [2200, '2.2 kΩ'], [4700, '4.7 kΩ'], [10000, '10 kΩ'], [47000, '47 kΩ'], [100000, '100 kΩ']] },
    { k: 'cp', label: '线上电容', type: 'select', num: true, opts: [[20, '20 pF'], [50, '50 pF'], [100, '100 pF'], [200, '200 pF']] },
    { k: 'f', label: '信号频率', type: 'select', num: true, opts: [[10, '10 kHz'], [100, '100 kHz'], [400, '400 kHz']] }],
  prob: { d: 'P0 口是开漏的：输出 0 时晶体管把线拉到地，输出 1 时只是松开，靠上拉电阻把线拉高。电阻太小，拉低时灌进引脚的电流太大；电阻太大，松开后线上电容充电太慢。$U_{CC}=5\\,\\mathrm V$，引脚允许的灌电流按 $6\\,\\mathrm{mA}$（示例，以手册为准），上升时间按不超过周期的十分之一要求。', look: '左边是开漏输出和上拉电阻，右边是一个周期的波形：上升沿的斜坡就是 RC 充电。' },
  lang: 'math',
  code: () => ['拉低时：$I=U_{CC}/R\\le I_{OL}$ ？', '松开时：$t_r\\approx2.2RC$', '周期 $T=1/f$', '$t_r\\le T/10$ ？', '结论'],
  build(c) {
    const I = 5 / c.r, tr = 2.2 * c.r * c.cp * 1e-12, T = 1 / (c.f * 1000), iok = I <= 0.006, tok = tr <= T / 10, b = { I, tr, T, iok, tok };
    return [
      Object.assign({ line: 0, st: 0, note: M$('I=5\\div' + sig(c.r) + '\\approx' + q(I, 'A')) + '。' + (iok ? '不超过 ' + M$('6\\,\\mathrm{mA}') + '。' : '**超过 ' + M$('6\\,\\mathrm{mA}') + '**，低电平可能拉不下来，引脚发热。') }, b),
      Object.assign({ line: 1, st: 1, note: M$('t_r\\approx2.2\\times' + sig(c.r) + '\\times' + c.cp + '\\times10^{-12}\\approx' + q(tr, 's')) + '。' }, b),
      Object.assign({ line: 2, st: 2, note: c.f + ' kHz 的周期是 ' + M$(q(T, 's')) + '，十分之一是 ' + M$(q(T / 10, 's')) + '。' }, b),
      Object.assign({ line: 3, st: 3, note: tok ? '上升时间够快。' : '**上升太慢**，高电平还没升上去下一个边沿就来了，读到的数据会错。' }, b),
      Object.assign({ line: 4, st: 4, note: iok && tok ? '结论：这个电阻在两个限制之间，可以用。' : !iok ? '结论：电阻太小，换大一点。' : '结论：电阻太大（或线上电容太大），换小一点；如果怎么选都不满足，说明频率太高，开漏结构不适合。' }, b)
    ];
  },
  vars: f => [['灌电流', M$(q(f.I, 'A'))], ['$t_r$', f.st >= 1 ? M$(q(f.tr, 's')) : '—'], ['$T/10$', f.st >= 2 ? M$(q(f.T / 10, 's')) : '—'], ['结论', f.st >= 4 ? (f.iok && f.tok ? '可以用' : '要改') : '—']],
  doc: { '灌电流': '引脚拉低时从上拉电阻灌进来的电流', '$t_r$': '10%–90% 上升时间', '$T/10$': '周期的十分之一，上升时间的上限', '结论': '两个限制都满足才可以' },
  fig: { title: '开漏输出与上升沿', hint: '上升沿的斜坡：RC 充电', draw(f, c) {
    let s = ''; const x = 70;
    s += rail(x, 30, '5 V') + line(x, 30, x, 40, 'pw') + resV(x, 40, 50, f.iok ? '' : 'bad') + line(x, 90, x, 110, 'pw') + dot(x, 110) + line(x, 110, x + 40, 110, 'pw') + tx(x + 44, 114, '总线', 'xs', 'start');
    s += line(x, 110, x, 130, 'pw') + rect(x - 14, 130, 28, 26, 'pload', 3) + tx(x, 147, '开关', 'xs') + line(x, 156, x, 166, 'pw') + gnd(x, 166) + tag(x + 10, 66, qt(c.r, '\\Omega'), '');
    const X0 = 190, W = 260, Y1 = 50, Y0 = 150, T = f.T, sc = W / T, kk = 2.2 * 0 + c.r * c.cp * 1e-12;
    s += line(X0, Y0, X0 + W, Y0, 'pw') + tx(X0 - 4, Y1 + 4, '5V', 'xs', 'end') + tx(X0 - 4, Y0 + 4, '0', 'xs', 'end');
    if (f.st >= 1) { const pts = [[X0, Y0], [X0 + W / 2, Y0]]; for (let i = 0; i <= 40; i++) { const t = T / 2 * i / 40, v = 1 - Math.exp(-t / kk); pts.push([+(X0 + W / 2 + t * sc).toFixed(1), +(Y0 - v * (Y0 - Y1)).toFixed(1)]); } s += pl(pts, 'pcurve' + (f.tok ? '' : ' bad')); }
    return SV(472, 196, s);
  } }
});

/* ===================================================================
   第 20 课：去耦电容的距离
   =================================================================== */
D.push({
  id: 'decap', stage: 19, tab: '去耦距离', title: '电容挪远一点，压降大多少', cfg: { d: 2, di: 100 },
  ctl: [{ k: 'd', label: '电容到电源脚的距离', min: 1, max: 20, step: 1, fmt: v => v + ' mm' },
    { k: 'di', label: '芯片瞬间多要的电流（2 ns 内）', type: 'select', num: true, opts: [[50, '50 mA'], [100, '100 mA'], [200, '200 mA']] }],
  prob: { d: '芯片在时钟边沿上瞬间多要一口电流，这口电流从去耦电容出发，经电源线进芯片、再经地线回到电容。回路越长电感越大，$\\Delta U=L\\,\\Delta I/\\Delta t$ 越大。这里用一个粗略模型：回路长度约为“去程 + 回程 + 2 mm”，每毫米约 $1\\,\\mathrm{nH}$。数字只表示数量级。', look: '图里芯片在右，电容在左，橙色回路就是瞬态电流走的路。' },
  lang: 'math',
  code: () => ['回路长度 $\\ell\\approx2d+2\\,\\mathrm{mm}$', '$L\\approx\\ell\\times1\\,\\mathrm{nH/mm}$', '$\\Delta U=L\\,\\Delta I/\\Delta t$', '和 $3.3\\,\\mathrm V$ 的 5% 比较'],
  build(c) {
    const ell = 2 * c.d + 2, L = ell * 1e-9, dU = L * c.di / 1000 / 2e-9, ok = dU <= 0.165, b = { ell, L, dU, ok };
    return [
      Object.assign({ line: 0, st: 0, note: '回路长度约 ' + M$('2\\times' + c.d + '+2=' + ell + '\\,\\mathrm{mm}') + '（电源段和地段都算）。' }, b),
      Object.assign({ line: 1, st: 1, note: '回路电感约 ' + M$(ell + '\\,\\mathrm{nH}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: M$('\\Delta U=' + ell + '\\times10^{-9}\\times\\dfrac{' + (c.di / 1000) + '}{2\\times10^{-9}}\\approx' + fx(dU, 2) + '\\,\\mathrm V') + '。' }, b),
      Object.assign({ line: 3, st: 3, note: ok ? '在 ' + M$('3.3\\,\\mathrm V') + ' 的 5%（' + M$('0.165\\,\\mathrm V') + '）以内。' : '**超过 5%**，芯片电源会在每个时钟边沿上明显跌落，可能误动作。把电容挪到电源脚旁边，地端就近打过孔。' }, b)
    ];
  },
  vars: f => [['回路长度', M$(f.ell + '\\,\\mathrm{mm}')], ['回路电感', f.st >= 1 ? M$(f.ell + '\\,\\mathrm{nH}') : '—'], ['$\\Delta U$', f.st >= 2 ? M$(fx(f.dU, 2) + '\\,\\mathrm V') : '—']],
  doc: { '回路长度': '瞬态电流从电容出发回到电容的路程（粗略）', '回路电感': '按每毫米约 1 nH 估计', '$\\Delta U$': '电源脚上的瞬时压降' },
  fig: { title: '去耦回路', hint: '电容越远，回路越大', draw(f, c) {
    let s = rect(20, 20, 432, 170, 'pmaskbd', 6); const chipx = 330, k = 12, cx = chipx - 20 - c.d * k;
    s += rect(chipx, 60, 90, 90, 'pchip', 4) + tx(chipx + 45, 110, '芯片', 'sm w') + rect(chipx - 12, 70, 12, 12, 'pcu') + tx(chipx - 6, 64, 'VCC', 'xs w') + rect(chipx - 12, 128, 12, 12, 'pcu') + tx(chipx - 6, 156, 'GND', 'xs w');
    s += rect(cx - 8, 92, 16, 26, 'pcap', 2) + tx(cx, 86, 'C', 'xs w');
    s += pl([[cx, 92], [cx, 76], [chipx - 12, 76]], 'ptr') + pl([[cx, 118], [cx, 134], [chipx - 12, 134]], 'ptr');
    if (f.st >= 2) s += tx(236, 178, 'ΔU ≈ ' + fx(f.dU, 2) + ' V', 'sm b ' + (f.ok ? 'ok' : 'hot'));
    s += tx((cx + chipx) / 2, 108, '距离 ' + c.d + ' mm', 'xs w');
    return SV(472, 204, s);
  } }
});

/* ===================================================================
   第 21 课：IPC-2221 线宽
   =================================================================== */
D.push({
  id: 'width', stage: 20, tab: '线宽计算', title: '按电流和温升算线宽', cfg: { i: 1, dt: 10, oz: 1, layer: 'ext', len: 50 },
  ctl: [{ k: 'i', label: '电流', min: 0.1, max: 5, step: 0.1, fmt: v => v.toFixed(1) + ' A' },
    { k: 'dt', label: '允许温升', type: 'select', num: true, opts: [[10, '10 °C'], [20, '20 °C'], [30, '30 °C']] },
    { k: 'oz', label: '铜厚', type: 'select', num: true, opts: [[1, '1 oz（35 μm）'], [2, '2 oz（70 μm）']] },
    { k: 'layer', label: '所在层', type: 'select', opts: [['ext', '外层（顶 / 底层）'], ['int', '内层']] },
    { k: 'len', label: '走线长度', min: 10, max: 200, step: 10, fmt: v => v + ' mm' }],
  prob: { d: 'IPC-2221 的经验公式：$I=k\\,\\Delta T^{0.44}A^{0.725}$，$A$ 是截面积（$\\mathrm{mil}^2$），外层 $k=0.048$，内层 $k=0.024$。先求截面积，再除以铜厚得到线宽；然后按 $R=\\rho L/(wt)$ 算这段线的电阻和压降。公式本身偏保守，用于估算。', look: '图是走线的截面，宽度按比例画；下面是电阻和压降。' },
  lang: 'math',
  code: () => ['$A=\\left(\\dfrac{I}{k\\,\\Delta T^{0.44}}\\right)^{1/0.725}$', '$w=A\\,/\\,t$（$1\\,\\mathrm{oz}=1.37\\,\\mathrm{mil}$）', '换成 mm，取整到 $0.05\\,\\mathrm{mm}$', '$R=\\rho L/(wt)$', '$\\Delta U=IR$，$P=I^2R$'],
  build(c) {
    const k = c.layer === 'ext' ? 0.048 : 0.024, A = Math.pow(c.i / (k * Math.pow(c.dt, 0.44)), 1 / 0.725), tmil = 1.37 * c.oz, wmil = A / tmil, wmm = wmil * 0.0254, wr = Math.max(0.05, Math.ceil(wmm / 0.05 - 0.1) * 0.05);
    const R = 1.72e-8 * c.len * 1e-3 / (wr * 1e-3 * 35e-6 * c.oz), dU = c.i * R, P = c.i * c.i * R, b = { A, wmil, wmm, wr, R, dU, P };
    return [
      Object.assign({ line: 0, st: 0, note: M$('A=\\left(\\dfrac{' + c.i + '}{' + k + '\\times' + c.dt + '^{0.44}}\\right)^{1/0.725}\\approx' + sig(A) + '\\,\\mathrm{mil^2}') + '。' + (c.layer === 'int' ? '内层散热差，' + M$('k') + ' 只有外层的一半。' : '') }, b),
      Object.assign({ line: 1, st: 1, note: '铜厚 ' + M$(fx(tmil, 2) + '\\,\\mathrm{mil}') + '，线宽 ' + M$(sig(A) + '\\div' + fx(tmil, 2) + '\\approx' + sig(wmil) + '\\,\\mathrm{mil}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: M$(sig(wmil) + '\\,\\mathrm{mil}\\approx' + fx(wmm, 3) + '\\,\\mathrm{mm}') + '，取 ' + M$(fx(wr, 2) + '\\,\\mathrm{mm}') + '。' + (wr < 0.15 ? '算出来比工艺常用最小值还细，按 ' + M$('0.15\\sim0.25\\,\\mathrm{mm}') + ' 画即可。' : '') }, b),
      Object.assign({ line: 3, st: 3, note: M$('R=\\dfrac{1.72\\times10^{-8}\\times' + (c.len / 1000) + '}{' + fx(wr / 1000, 5) + '\\times' + (35e-6 * c.oz).toExponential(1).replace('e-', '\\times10^{-') + '}}\\approx' + q(R, '\\Omega')) + '。' }, b),
      Object.assign({ line: 4, st: 4, note: '压降 ' + M$(q(dU, 'V')) + '，线上发热 ' + M$(q(P, 'W')) + '。' + (dU > 0.1 ? '**压降已经超过 ' + M$('0.1\\,\\mathrm V') + '**，对 ' + M$('3.3\\,\\mathrm V') + ' 的电源不可忽略，回来的地线还有同样的压降。加宽、缩短，或用铺铜。' : '压降可以接受。') }, b)
    ];
  },
  vars: f => [['截面积', M$(sig(f.A) + '\\,\\mathrm{mil^2}')], ['线宽', f.st >= 2 ? M$(fx(f.wr, 2) + '\\,\\mathrm{mm}') : '—'], ['电阻', f.st >= 3 ? M$(q(f.R, '\\Omega')) : '—'], ['压降', f.st >= 4 ? M$(q(f.dU, 'V')) : '—']],
  doc: { '截面积': '满足温升要求所需的铜截面', '线宽': '取整后的线宽', '电阻': '这段走线的直流电阻', '压降': '电流流过这段线的电压损失' },
  fig: { title: '走线截面（按比例）', hint: '宽度 × 铜厚 = 截面积', draw(f, c) {
    let s = rect(20, 110, 432, 50, 'pfr4') + tx(236, 145, 'FR-4', 'xs mut'); const k = Math.min(60, 380 / Math.max(f.wr, 0.1));
    if (f.st >= 2) s += rect(236 - f.wr * k / 2, 110 - 8 * c.oz, f.wr * k, 8 * c.oz, 'pcu') + tx(236, 90, fx(f.wr, 2) + ' mm × ' + 35 * c.oz + ' μm', 'sm b');
    if (f.st >= 4) s += tx(236, 186, c.len + ' mm 长：R ≈ ' + qt(f.R, '\\Omega') + '，压降 ≈ ' + qt(f.dU, 'V'), 'sm ' + (f.dU > 0.1 ? 'hot' : 'ok'));
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 22 课：过孔载流
   =================================================================== */
D.push({
  id: 'via2', stage: 21, tab: '过孔载流', title: '大电流换层要几个过孔', cfg: { i: 2, d: 0.3, t: 20 },
  ctl: [{ k: 'i', label: '电流', min: 0.5, max: 5, step: 0.5, fmt: v => v.toFixed(1) + ' A' },
    { k: 'd', label: '孔径', type: 'select', num: true, opts: [[0.2, '0.2 mm'], [0.3, '0.3 mm'], [0.4, '0.4 mm'], [0.5, '0.5 mm']] },
    { k: 't', label: '孔壁镀铜厚度', type: 'select', num: true, opts: [[18, '18 μm'], [20, '20 μm'], [25, '25 μm']] }],
  prob: { d: '过孔导电的只是孔壁上一圈薄铜，截面积约 $\\pi d t$。把它当成一段导线，保守按 IPC-2221 内层公式（$k=0.024$，温升 $10\\,^\\circ\\mathrm C$）估算一个过孔能过多大电流，再算要并联几个。估算值，实际以板厂镀铜厚度为准。', look: '左边是过孔的剖面和孔壁截面，右边是需要并联的过孔。' },
  lang: 'math',
  code: () => ['$A\\approx\\pi d t$', '换成 $\\mathrm{mil^2}$（$1\\,\\mathrm{mm^2}=1550\\,\\mathrm{mil^2}$）', '$I_1=0.024\\times10^{0.44}A^{0.725}$', '$n=\\lceil I/I_1\\rceil$', '单个过孔电阻 $R=\\rho h/A$（$h=1.6\\,\\mathrm{mm}$）'],
  build(c) {
    const A = Math.PI * c.d * c.t / 1000, Am = A * 1550, I1 = 0.024 * Math.pow(10, 0.44) * Math.pow(Am, 0.725), n = Math.ceil(c.i / I1 - 1e-9), R = 1.72e-8 * 1.6e-3 / (A * 1e-6), b = { A, Am, I1, n, R };
    return [
      Object.assign({ line: 0, st: 0, note: M$('A\\approx\\pi\\times' + c.d + '\\times' + (c.t / 1000) + '\\approx' + sig(A) + '\\,\\mathrm{mm^2}') + '，相当于约 ' + M$(fx(A / 0.035, 2) + '\\,\\mathrm{mm}') + ' 宽的 1 oz 走线。' }, b),
      Object.assign({ line: 1, st: 1, note: M$(sig(A) + '\\,\\mathrm{mm^2}\\approx' + sig(Am) + '\\,\\mathrm{mil^2}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: '一个过孔约能过 ' + M$(sig(I1, 2) + '\\,\\mathrm A') + '（保守估计）。' }, b),
      Object.assign({ line: 3, st: 3, note: M$(c.i + '\\div' + sig(I1, 2) + '\\Rightarrow') + ' 至少 **' + n + ' 个**过孔并联' + (n > 1 ? '，再多打一两个留余量。' : '。') }, b),
      Object.assign({ line: 4, st: 4, note: '单个过孔电阻约 ' + M$(q(R, '\\Omega')) + '，' + n + ' 个并联约 ' + M$(q(R / n, '\\Omega')) + '，压降约 ' + M$(q(c.i * R / n, 'V')) + '。' }, b)
    ];
  },
  vars: f => [['截面积', M$(sig(f.A) + '\\,\\mathrm{mm^2}')], ['单个载流', f.st >= 2 ? M$(sig(f.I1, 2) + '\\,\\mathrm A') : '—'], ['需要个数', f.st >= 3 ? f.n + ' 个' : '—'], ['单个电阻', f.st >= 4 ? M$(q(f.R, '\\Omega')) : '—']],
  doc: { '截面积': '孔壁镀铜的导电截面', '单个载流': '按内层公式、温升 10 °C 的保守估计', '需要个数': '并联过孔的最少数量', '单个电阻': '一个过孔从顶层到底层的电阻' },
  fig: { title: '过孔剖面与并联', hint: '导电的只是孔壁那一圈铜', draw(f, c) {
    let s = rect(30, 60, 160, 90, 'pfr4') + rect(30, 52, 160, 8, 'pcu') + rect(30, 150, 160, 8, 'pcub');
    s += rect(100, 52, 20, 106, 'pcu') + rect(104, 52, 12, 106, 'pdrillr') + tx(110, 180, '孔径 ' + c.d + ' mm，壁厚 ' + c.t + ' μm', 'xs');
    if (f.st >= 3) { const n = f.n; for (let i = 0; i < n; i++) { const x = 250 + (i % 5) * 40, y = 70 + Math.floor(i / 5) * 40; s += dot(x, y, 'pvia', 12) + dot(x, y, 'pdrill', 5); } s += tx(330, 186, n + ' 个过孔并联', 'sm b'); }
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 23 课：DRC 能查什么
   =================================================================== */
const DRCI = [['两个不同网络的铜间距 0.1 mm，小于规则 0.15 mm', 1], ['还有一根飞线没有连', 1], ['丝印 R3 压在 R3 的焊盘上', 1], ['过孔孔径 0.15 mm，小于工艺下限', 1], ['排针丝印把 P1.0 写成了 P1.1', 0], ['LED 封装的阴极焊盘和实物相反', 0], ['晶振电容用了 10 pF，晶体要求 20 pF', 0], ['Type-C 插口朝向板内，插头插不进', 0]];
D.push({
  id: 'drc', stage: 22, tab: 'DRC 的边界', title: '零错误之后还要查什么', cfg: {}, ctl: [],
  prob: { d: '一块小板上藏着 8 个问题。DRC 把 PCB 和规则、网表比较，几何问题它能查出来；网表本身错了、文字内容错了、机械方向错了，它会“完美地实现这个错误”。一条一条看，每个问题是 DRC 发现的，还是要靠人。', look: '每行一个问题，绿色是 DRC 能报出的，红色是 DRC 查不出、要人工核对的。' },
  lang: 'math',
  code: () => ['DRC：把每个对象和规则比较', '问题是几何规则违规吗？', '是 → 出现在 DRC 报告里', '否 → 要靠原理图、手册、3D 预览人工核对', '汇总'],
  build() {
    const F = [{ line: 0, st: 0, i: -1, note: '运行 DRC。' }];
    DRCI.forEach(([t, d], i) => F.push({ line: d ? 2 : 3, st: 1, i, note: t + '：' + (d ? '**DRC 能报出**。' : '**DRC 查不出**，要人工核对。') }));
    F.push({ line: 4, st: 2, i: 99, note: '8 个问题里 DRC 只报出了 4 个。所以 DRC 零错误之后，还要对照原理图和手册核对关键网络、每个封装的 1 脚、丝印内容和接口方向。' });
    return F;
  },
  vars: f => [['已检查', Math.max(0, Math.min(f.i + 1, 8)) + ' / 8'], ['DRC 报出', String(DRCI.slice(0, Math.max(0, Math.min(f.i + 1, 8))).filter(x => x[1]).length)], ['要人工发现', String(DRCI.slice(0, Math.max(0, Math.min(f.i + 1, 8))).filter(x => !x[1]).length)]],
  doc: { '已检查': '已经看过的问题数', 'DRC 报出': '出现在 DRC 报告里的问题数', '要人工发现': 'DRC 查不出的问题数' },
  fig: { title: '问题清单', hint: '绿：DRC 报出 · 红：人工核对', draw(f) {
    let s = ''; DRCI.forEach(([t, d], i) => { const y = 16 + i * 24, done = f.i >= i, on = f.i === i;
      s += rect(16, y, 440, 20, 'prow' + (on ? ' on' : done ? (d ? ' done' : ' bad') : ''), 3) + tx(26, y + 14, (i + 1) + '. ' + t, 'xs' + (on ? ' w' : ''), 'start') + (done ? tx(446, y + 14, d ? 'DRC' : '人工', 'xs b ' + (on ? 'w' : d ? 'ok' : 'hot'), 'end') : ''); });
    return SV(472, 214, s);
  } }
});

/* ===================================================================
   第 24 课：差分接收与共模干扰
   =================================================================== */
const BITS = [1, 0, 1, 1, 0, 0, 1, 0];
D.push({
  id: 'diff', stage: 23, tab: '差分抗干扰', title: '相减以后，干扰去哪了', cfg: { n: 0.6, k: 1 },
  ctl: [{ k: 'n', label: '干扰幅度', min: 0, max: 1, step: 0.1, fmt: v => v.toFixed(1) + ' V' },
    { k: 'k', label: 'D− 受到的干扰是 D+ 的', type: 'select', num: true, opts: [[1, '100%（两线紧挨着走）'], [0.5, '50%（两线分开走）'], [0, '0%（只有一根线受干扰）']] }],
  prob: { d: '一对差分线传 8 位数据：发 1 时 D+ $=0.4\\,\\mathrm V$、D− $=0$，发 0 时反过来。一个干扰同时叠加在两根线上，D+ 受到 $n$，D− 受到 $k\\times n$。接收端看 $D_+-D_-$，按 $0$ 为界判断 1 和 0。', look: '上面两条是 D+ 和 D− 各自的电压（带干扰），最下面一条是两者之差。差值跨过虚线就会判错。' },
  lang: 'math',
  code: () => ['$D_+=s_++n(t)$', '$D_-=s_-+k\\,n(t)$', '$D_+-D_-=(s_+-s_-)+(1-k)\\,n(t)$', '按 $0$ 判决，和发送的数据比较'],
  build(c) {
    const nz = i => c.n * Math.sin(i * 1.7 + 0.6) * (i % 2 ? -1 : 1);
    const rows = BITS.map((bt, i) => { const sp = bt ? 0.4 : 0, sm = bt ? 0 : 0.4, n = nz(i), dp = sp + n, dm = sm + c.k * n, d = dp - dm; return { bt, dp, dm, d, rx: d > 0 ? 1 : 0 }; });
    const err = rows.filter(r => r.rx !== r.bt).length, b = { rows, err };
    return [
      Object.assign({ line: 0, st: 0, note: 'D+ 上叠加了干扰，最大约 ' + M$(c.n + '\\,\\mathrm V') + '，比信号本身（' + M$('0.4\\,\\mathrm V') + '）' + (c.n > 0.4 ? '还大。' : '小。') + '只看 D+ 一根线，已经分辨不清 1 和 0。' }, b),
      Object.assign({ line: 1, st: 1, note: 'D− 受到的干扰是 D+ 的 ' + (c.k * 100) + '%。' }, b),
      Object.assign({ line: 2, st: 2, note: '相减后剩下的干扰是 ' + M$('(1-' + c.k + ')n=' + fx(1 - c.k, 1) + 'n') + '。' + (c.k === 1 ? '**干扰完全抵消**，差值只剩信号 ' + M$('\\pm0.4\\,\\mathrm V') + '。' : '两线受到的干扰不一样，相减后**还剩一部分**。') }, b),
      Object.assign({ line: 3, st: 3, note: err ? '**有 ' + err + ' 位判错**。差分的抗干扰能力来自对称：两根线要紧挨着、并行、等长、经过相同的环境。' : '8 位全部正确。' }, b)
    ];
  },
  vars: f => [['剩余干扰系数', fx(1 - (f.k ?? 1), 1)], ['判错位数', f.st >= 3 ? String(f.err) : '—']].slice(f.st >= 0 ? 1 : 0).concat([]),
  doc: { '剩余干扰系数': '差值里残留的干扰比例', '判错位数': '8 位数据中接收端判错的位数' },
  fig: { title: 'D+、D− 与差值', hint: '虚线是判决门限 0', draw(f, c) {
    let s = ''; const X0 = 50, W = 400, bw = W / 8, rows = f.rows;
    const lane = (y0, key, lbl, cls) => { const sc = 22, pts = []; rows.forEach((r, i) => { pts.push([X0 + i * bw, y0 - r[key] * sc]); pts.push([X0 + (i + 1) * bw, y0 - r[key] * sc]); }); return tx(X0 - 6, y0 + 4, lbl, 'xs b', 'end') + line(X0, y0, X0 + W, y0, 'pdash') + pl(pts.map(p => [p[0].toFixed(1), p[1].toFixed(1)]), cls); };
    s += lane(40, 'dp', 'D+', 'pcurve');
    if (f.st >= 1) s += lane(100, 'dm', 'D−', 'pcurve b');
    if (f.st >= 2) s += lane(165, 'd', '差', 'pcurve d');
    rows.forEach((r, i) => { s += tx(X0 + (i + 0.5) * bw, 196, String(r.bt), 'xs mut'); if (f.st >= 3 && r.rx !== r.bt) s += rect(X0 + i * bw + 2, 140, bw - 4, 50, 'pdrc'); });
    return SV(472, 204, s);
  } }
});
/* 修正：vars 写法简化 */
D[D.length - 1].vars = (f, c) => [['剩余干扰系数', fx(1 - c.k, 1)], ['判错位数', f.st >= 3 ? String(f.err) : '—']];

/* ===================================================================
   第 25 课：总线供电 Hub 的电流预算
   =================================================================== */
const DEVS = { none: ['空', 0], mouse: ['鼠标', 100], kbd: ['键盘', 100], udisk: ['U 盘', 200], hdd: ['移动硬盘', 500], phone: ['给手机充电', 500] };
D.push({
  id: 'hubpwr', stage: 24, tab: 'Hub 电流预算', title: '上行口供得起吗', cfg: { p1: 'mouse', p2: 'kbd', p3: 'udisk', p4: 'none', src: 'bus' },
  ctl: ['p1', 'p2', 'p3', 'p4'].map((k, i) => ({ k, label: '下行口 ' + (i + 1), type: 'select', opts: Object.entries(DEVS).map(([a, v]) => [a, v[0] + (v[1] ? '（' + v[1] + ' mA）' : '')]) })).concat([{ k: 'src', label: '供电方式', type: 'select', opts: [['bus', '总线供电（只靠电脑）'], ['self', '自供电（外接 5 V 2 A）']] }]),
  prob: { d: '拓展坞上的 Hub 芯片和指示灯约 $100\\,\\mathrm{mA}$（示例，以芯片手册为准）。总线供电时，所有电流都来自电脑的一个 USB 2.0 口，最多 $500\\,\\mathrm{mA}$；自供电时下行口由外接电源供电。设备电流是典型估计。', look: '柱子是各部分电流叠加，横线是电源能提供的上限。' },
  lang: 'math',
  code: () => ['$I=I_{Hub}+\\sum I_{\\text{设备}}$', '电源上限：总线 $500\\,\\mathrm{mA}$ / 外接 $2000\\,\\mathrm{mA}$', '$I\\le$ 上限？', '每个下行口是否超过它被保证的电流'],
  build(c) {
    const ds = ['p1', 'p2', 'p3', 'p4'].map(k => DEVS[c[k]]), I = 100 + ds.reduce((a, d) => a + d[1], 0), lim = c.src === 'bus' ? 500 : 2000, per = c.src === 'bus' ? 100 : 500;
    const over = ds.filter(d => d[1] > per), ok = I <= lim, b = { I, lim, ok, over: over.length };
    return [
      Object.assign({ line: 0, st: 0, note: '总电流 ' + M$('100+' + ds.map(d => d[1]).join('+') + '=' + I + '\\,\\mathrm{mA}') + '。' }, b),
      Object.assign({ line: 1, st: 1, note: c.src === 'bus' ? '总线供电，上限是电脑一个 USB 2.0 口的 ' + M$('500\\,\\mathrm{mA}') + '。' : '自供电，下行口由外接 ' + M$('2\\,\\mathrm A') + ' 电源供电。' }, b),
      Object.assign({ line: 2, st: 2, note: ok ? '没有超过上限。' : '**超过上限 ' + (I - lim) + ' mA**：电脑端口可能限流、电压下跌，设备识别后掉线或反复重连。' }, b),
      Object.assign({ line: 3, st: 3, note: over.length ? '有 ' + over.length + ' 个设备超过了下行口被保证的 ' + M$(per + '\\,\\mathrm{mA}') + '（' + over.map(d => d[0]).join('、') + '）。' + (c.src === 'bus' ? '总线供电 Hub 的下行口按规范只保证 1 个单位负载。要用移动硬盘或充电，改成自供电。' : '') : '每个设备都在下行口被保证的电流以内。' }, b)
    ];
  },
  vars: f => [['总电流', M$(f.I + '\\,\\mathrm{mA}')], ['上限', f.st >= 1 ? M$(f.lim + '\\,\\mathrm{mA}') : '—'], ['结论', f.st >= 3 ? (f.ok && !f.over ? '可以' : '供不起') : '—']],
  doc: { '总电流': 'Hub 自身加所有下行设备', '上限': '电源能提供的最大电流', '结论': '总电流和每个口都满足才可以' },
  fig: { title: '电流叠加', hint: '横线：电源上限', draw(f, c) {
    let s = ''; const X = 80, B = 180, k = 0.28, items = [['Hub', 100]].concat(['p1', 'p2', 'p3', 'p4'].map((p, i) => ['口' + (i + 1) + ' ' + DEVS[c[p]][0], DEVS[c[p]][1]])); let y = B;
    let ly = B + 6; items.forEach(([n, v], i) => { if (!v) return; const h = v * k; s += rect(X, Math.max(8, y - h), 80, Math.max(0, Math.min(h, y - 8)), ['pbar a', 'pbar b', 'pbar c', 'pbar d', 'pbar a'][i]); ly = Math.max(14, Math.min(ly - 14, y - h / 2 + 4)); s += tx(X + 90, ly, n + ' ' + v + ' mA', 'xs', 'start'); y -= h; });
    s += line(X - 10, B, X + 90, B, 'pw');
    if (f.st >= 1) { const ly = B - Math.min(f.lim * k, 175); s += line(X - 20, ly, X + 260, ly, 'pdash') + tx(X + 262, ly + 4, '上限 ' + f.lim + ' mA', 'xs hot', 'start'); }
    s += tx(X + 40, B + 16, '合计 ' + f.I + ' mA', 'sm b ' + (f.st >= 2 && !f.ok ? 'hot' : ''));
    return SV(472, 204, s);
  } }
});

/* ===================================================================
   第 26 课：插头间距
   =================================================================== */
D.push({
  id: 'gap', stage: 25, tab: '插头间距', title: '四个插头同时插得下吗', cfg: { w: 16, d: 17, g: 2 },
  ctl: [{ k: 'w', label: '插头外壳宽度', min: 10, max: 22, step: 0.5, fmt: v => v + ' mm' },
    { k: 'd', label: '接口中心距', min: 12, max: 26, step: 0.5, fmt: v => v + ' mm' },
    { k: 'g', label: '希望留出的间隙', type: 'select', num: true, opts: [[1, '1 mm'], [2, '2 mm'], [3, '3 mm']] }],
  prob: { d: '4 个下行接口排成一排。插座焊盘放得下不代表插头插得下：线缆插头的外壳比插座宽得多。相邻两个插头之间的间隙等于“中心距 − 外壳宽度”。', look: '深色是插座，浅色框是插上去的插头外壳。重叠或间隙不够的地方标红。' },
  lang: 'math',
  code: () => ['间隙 $=d-W$', '间隙 $\\ge$ 希望值？', '一排总长 $=3d+W$'],
  build(c) {
    const gp = c.d - c.w, ok = gp >= c.g - 1e-9, L = 3 * c.d + c.w, b = { gp, ok, L };
    return [
      Object.assign({ line: 0, st: 0, note: '相邻插头之间的间隙 ' + M$(c.d + '-' + c.w + '=' + fx(gp, 1) + '\\,\\mathrm{mm}') + '。' + (gp < 0 ? '**负数：两个插头外壳重叠了**，不能同时插。' : '') }, b),
      Object.assign({ line: 1, st: 1, note: ok ? '不小于希望的 ' + M$(c.g + '\\,\\mathrm{mm}') + '，插拔时手指也有空间。' : '**小于 ' + M$(c.g + '\\,\\mathrm{mm}') + '**，中心距至少要 ' + M$(c.w + c.g + '\\,\\mathrm{mm}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: '一排接口总共占 ' + M$('3\\times' + c.d + '+' + c.w + '=' + fx(L, 1) + '\\,\\mathrm{mm}') + '，板框至少要这么长。U 盘这类更宽的设备还要再留余量。' }, b)
    ];
  },
  vars: f => [['间隙', M$(fx(f.gp, 1) + '\\,\\mathrm{mm}')], ['够不够', f.st >= 1 ? (f.ok ? '够' : '不够') : '—'], ['总长', f.st >= 2 ? M$(fx(f.L, 1) + '\\,\\mathrm{mm}') : '—']],
  doc: { '间隙': '相邻两个插头外壳之间的距离', '够不够': '和希望留出的间隙比较', '总长': '4 个接口一排占的长度' },
  fig: { title: '俯视：插座与插头外壳', hint: '单位 mm', draw(f, c) {
    let s = rect(20, 120, 432, 70, 'pmaskbd', 4); const k = 400 / Math.max(f.L, 60), X0 = 236 - f.L * k / 2;
    for (let i = 0; i < 4; i++) { const cx = X0 + (c.w / 2 + i * c.d) * k; s += rect(cx - 6 * k, 120, 12 * k, 24, 'pchip', 2) + rect(cx - c.w / 2 * k, 40, c.w * k, 80, 'pplug' + (f.st >= 1 && !f.ok ? ' bad' : ''), 4); }
    s += tx(236, 30, '间隙 ' + fx(f.gp, 1) + ' mm', 'sm b ' + (f.ok ? 'ok' : 'hot'));
    return SV(472, 200, s);
  } }
});

/* ===================================================================
   第 27 课：差分阻抗与对内偏差
   =================================================================== */
D.push({
  id: 'z0', stage: 26, tab: '差分阻抗', title: '线宽、线距、板厚怎样决定 90 Ω', cfg: { h: 1.5, w: 1.1, s: 0.2 },
  ctl: [{ k: 'h', label: '到参考平面的距离 H', type: 'select', num: true, opts: [[1.5, '1.5 mm（1.6 mm 双层板）'], [0.7, '0.7 mm（0.8 mm 双层板）'], [0.2, '0.2 mm（四层板）'], [0.1, '0.1 mm（四层板薄介质）']] },
    { k: 'w', label: '线宽 W', min: 0.1, max: 2, step: 0.05, fmt: v => v.toFixed(2) + ' mm' },
    { k: 's', label: '线距 S', min: 0.1, max: 0.6, step: 0.05, fmt: v => v.toFixed(2) + ' mm' }],
  prob: { d: '用 IPC-2141 的近似公式估算表层微带差分对的阻抗：$Z_0\\approx\\dfrac{87}{\\sqrt{\\varepsilon_r+1.41}}\\ln\\dfrac{5.98H}{0.8W+T}$，$Z_{diff}\\approx2Z_0(1-0.48e^{-0.96S/H})$。FR-4 取 $\\varepsilon_r=4.4$，$1\\,\\mathrm{oz}$ 铜 $T=0.035\\,\\mathrm{mm}$。近似公式只适合估算，下单前用板厂的阻抗计算工具按实际叠层算。', look: '图是差分对的截面：两根铜线、下方的参考平面和中间的介质，按比例画。' },
  lang: 'math',
  code: () => ['$Z_0\\approx\\dfrac{87}{\\sqrt{5.81}}\\ln\\dfrac{5.98H}{0.8W+T}$', '$Z_{diff}\\approx2Z_0\\left(1-0.48e^{-0.96S/H}\\right)$', '和 $90\\,\\Omega\\pm10\\%$ 比较', '要调高还是调低'],
  build(c) {
    const z0 = 87 / Math.sqrt(5.81) * Math.log(5.98 * c.h / (0.8 * c.w + 0.035)), zd = 2 * z0 * (1 - 0.48 * Math.exp(-0.96 * c.s / c.h)), ok = zd >= 81 && zd <= 99, b = { z0, zd, ok };
    return [
      Object.assign({ line: 0, st: 0, note: M$('Z_0\\approx' + fx(z0, 1) + '\\,\\Omega') + '（单根线对平面）。' + (z0 <= 0 ? '**线宽相对 H 太大，近似公式失效。**' : '') }, b),
      Object.assign({ line: 1, st: 1, note: M$('Z_{diff}\\approx' + fx(zd, 1) + '\\,\\Omega') + '。两线越近，互相耦合越强，差分阻抗比 ' + M$('2Z_0') + ' 小得越多。' }, b),
      Object.assign({ line: 2, st: 2, note: ok ? '在 ' + M$('81\\sim99\\,\\Omega') + ' 之内。' : '**不在 ' + M$('81\\sim99\\,\\Omega') + ' 之内**。' }, b),
      Object.assign({ line: 3, st: 3, note: ok ? (c.h >= 1.5 ? '能做到，但注意此时线宽 ' + M$(c.w + '\\,\\mathrm{mm}') + '，USB 芯片引脚间距只有零点几毫米，从引脚引出来很困难。双层板常改用两侧铺地的共面波导，或者用更薄的板。' : '这个叠层下线宽合理。') : zd > 99 ? '阻抗偏高：加宽线、拉近线距，或者让参考平面更近（更薄的板 / 四层板）。' : '阻抗偏低：线窄一点，或者线距大一点。' }, b)
    ];
  },
  vars: f => [['$Z_0$', M$(fx(f.z0, 1) + '\\,\\Omega')], ['$Z_{diff}$', f.st >= 1 ? M$(fx(f.zd, 1) + '\\,\\Omega') : '—'], ['是否合格', f.st >= 2 ? (f.ok ? '合格' : '不合格') : '—']],
  doc: { '$Z_0$': '单根线对参考平面的特性阻抗', '$Z_{diff}$': '差分阻抗，USB 2.0 要求约 90 Ω', '是否合格': '按 ±10% 判断' },
  fig: { title: '差分对截面（按比例）', hint: '两根线、介质、参考平面', draw(f, c) {
    const k = Math.min(70, 300 / Math.max(2 * c.w + c.s, c.h * 1.6)), cx = 236, base = 170;
    let s = rect(20, base, 432, 10, 'pcub') + rect(20, base - c.h * k, 432, c.h * k, 'pfr4') + tx(440, base - 4, '参考平面', 'xs', 'end');
    s += rect(cx - c.s / 2 * k - c.w * k, base - c.h * k - 6, c.w * k, 6, 'pcu') + rect(cx + c.s / 2 * k, base - c.h * k - 6, c.w * k, 6, 'pcu');
    s += tx(cx, base - c.h * k - 16, 'W=' + c.w + '  S=' + c.s + '  H=' + c.h + ' mm', 'xs b');
    if (f.st >= 1) s += tx(cx, 30, 'Z_diff ≈ ' + fx(f.zd, 1) + ' Ω', 'sm b ' + (f.ok ? 'ok' : 'hot'));
    return SV(472, 196, s);
  } }
});
D.push({
  id: 'skew', stage: 26, tab: '长度差', title: '长度差换算成时间差', cfg: { dl: 5, rate: 480 },
  ctl: [{ k: 'dl', label: '两根线的长度差', min: 0, max: 30, step: 0.5, fmt: v => v + ' mm' },
    { k: 'rate', label: '速率', type: 'select', num: true, opts: [[480, 'USB 2.0 高速 480 Mbit/s'], [12, 'USB 全速 12 Mbit/s']] }],
  prob: { d: '信号在 FR-4 表层走线上约每毫米 $6\\,\\mathrm{ps}$。两根线长度差 $\\Delta L$，到达时间差 $\\Delta t\\approx6\\Delta L\\,\\mathrm{ps}$。把它和一位数据的时长比较，就知道等长要求有多严。本演示按“不超过一位的 5%”作为示例目标。', look: '两条波形分别是 D+ 和 D− 到达接收端的时刻，错开的部分就是对内偏差。' },
  lang: 'math',
  code: () => ['$\\Delta t\\approx\\Delta L\\times6\\,\\mathrm{ps/mm}$', '一位时长 $T_b=1/\\text{速率}$', '占比 $=\\Delta t/T_b$', '和 5% 比较'],
  build(c) {
    const dt = c.dl * 6, Tb = 1e6 / c.rate, r = dt / Tb, ok = r <= 0.05, b = { dt, Tb, r, ok };
    return [
      Object.assign({ line: 0, st: 0, note: M$('\\Delta t\\approx' + c.dl + '\\times6=' + sig(dt) + '\\,\\mathrm{ps}') + '。' }, b),
      Object.assign({ line: 1, st: 1, note: c.rate + ' Mbit/s 每一位约 ' + M$(sig(Tb, 4) + '\\,\\mathrm{ps}') + '。' }, b),
      Object.assign({ line: 2, st: 2, note: '偏差占一位的 ' + M$(fx(r * 100, 2) + '\\%') + '。' }, b),
      Object.assign({ line: 3, st: 3, note: ok ? '在 5% 以内。' + (c.dl > 0 && r < 0.02 ? '这么小的偏差没必要绕蛇形线，绕了反而破坏两线的对称。' : '') : '**超过 5%**，在长度差的那一端附近加一小段补偿，或者调整布局让两线自然等长。' }, b)
    ];
  },
  vars: f => [['$\\Delta t$', M$(sig(f.dt) + '\\,\\mathrm{ps}')], ['一位时长', f.st >= 1 ? M$(sig(f.Tb, 4) + '\\,\\mathrm{ps}') : '—'], ['占比', f.st >= 2 ? M$(fx(f.r * 100, 2) + '\\%') : '—']],
  doc: { '$\\Delta t$': '两根线信号到达的时间差', '一位时长': '一位数据持续的时间', '占比': '时间差占一位的比例' },
  fig: { title: '到达接收端的时刻', hint: '错开的部分就是对内偏差', draw(f, c) {
    let s = ''; const X0 = 40, W = 400, Tb = f.Tb, k = W / (2 * Tb), off = f.dt * k;
    const wave = (y, o, cls) => pl([[X0, y + 20], [X0 + 80 + o, y + 20], [X0 + 80 + o, y - 20], [X0 + 80 + o + Tb * k, y - 20], [X0 + 80 + o + Tb * k, y + 20], [X0 + W, y + 20]].map(p => [Math.min(p[0], X0 + W).toFixed(1), p[1]]), cls);
    s += tx(X0 - 6, 64, 'D+', 'xs b', 'end') + wave(60, 0, 'pcurve') + tx(X0 - 6, 134, 'D−', 'xs b', 'end') + wave(130, Math.min(off, W - 100), 'pcurve b');
    if (f.st >= 2) s += rect(X0 + 80, 30, Math.max(1, Math.min(off, W - 100)), 130, 'pskew') + tx(236, 186, 'Δt = ' + sig(f.dt) + ' ps（一位的 ' + fx(f.r * 100, 2) + '%）', 'sm b ' + (f.ok ? 'ok' : 'hot'));
    return SV(472, 196, s);
  } }
});

/* ===================================================================
   第 28 课：底层丝印的镜像
   =================================================================== */
D.push({
  id: 'mirror', stage: 27, tab: '底层丝印', title: '从哪一面看是正的', cfg: { m: 'right' },
  ctl: [{ k: 'm', label: '底层文字的处理', type: 'select', opts: [['right', '保持软件默认（顶视图里是反的）'], ['double', '嫌它反，又镜像了一次']] }],
  prob: { d: 'PCB 软件默认从顶面往下看。底层丝印你是“透过”板子看到的，顶视图里本来就该是左右反的。翻到底面看，它才是正的。看看两种处理在成品板底面上是什么样子。', look: '左边是软件顶视图里看到的样子，右边是成品板翻过来、从底面看到的样子。' },
  lang: 'math',
  code: () => ['顶视图：透过板子看底层', '翻到底面看', '成品板上实际印出来的方向'],
  build(c) {
    const ok = c.m === 'right';
    return [
      { line: 0, st: 0, ok, note: ok ? '顶视图里底层文字是**反的**，这是正常的。' : '为了在顶视图里看着顺眼，把文字又镜像了一次，现在顶视图里是正的。' },
      { line: 1, st: 1, ok, note: ok ? '翻到底面看，文字是正的。' : '翻到底面看，文字**反了**。' },
      { line: 2, st: 2, ok, note: ok ? '成品板底面的字可以正常阅读。检查底层用软件的“翻转视图”，不要去改文字。' : '**成品板底面的字是反的**，拿到板子的人读不了。' }
    ];
  },
  vars: (f, c) => [['顶视图里', c.m === 'right' ? '反的' : '正的'], ['底面看', f.st >= 1 ? (f.ok ? '正的 ✓' : '反的 ✗') : '—']],
  doc: { '顶视图里': '在软件默认视角下看到的样子', '底面看': '成品板翻过来看到的样子' },
  fig: { title: '同一行底层丝印', hint: '左：软件顶视图 · 右：成品板底面', draw(f, c) {
    const T = 'IKT-HUB v1.0', ok = c.m === 'right', topMir = ok, botMir = !ok;
    const box = (x, lbl, mir, show) => rect(x, 50, 190, 100, 'pmaskbd', 6) + tx(x + 95, 40, lbl, 'xs mut') + (show ? '<g transform="translate(' + (x + 95) + ',110)' + (mir ? ' scale(-1,1)' : '') + '"><text class="ptx big w" text-anchor="middle" x="0" y="0">' + T + '</text></g>' : '');
    let s = box(30, '软件顶视图', topMir, true) + box(252, '成品板底面', botMir, f.st >= 1);
    if (f.st >= 2) s += tx(347, 178, ok ? '可以阅读 ✓' : '读不了 ✗', 'sm b ' + (ok ? 'ok' : 'hot'));
    return SV(472, 196, s);
  } }
});

/* ===================================================================
   第 29 课：LDO 散热（AMS1117-3.3，SOT-223）
   =================================================================== */
const LDOTH = { 0: 90, 100: 80, 225: 65, 2500: 55 };
D.push({
  id: 'ldocu', stage: 28, tab: 'LDO 散热', title: '铜皮决定能给多少电流', cfg: { vin: 5, io: 0.5, cu: 100, ta: 25 },
  ctl: [{ k: 'vin', label: '输入电压', type: 'select', num: true, opts: [[4.5, '4.5 V（USB 线上有压降）'], [5, '5 V'], [7.5, '7.5 V'], [12, '12 V']] },
    { k: 'io', label: '负载电流', min: 0.1, max: 1, step: 0.1, fmt: v => v.toFixed(1) + ' A' },
    { k: 'cu', label: '顶层散热铜皮', type: 'select', num: true, opts: [[0, '只有焊盘（约 90 °C/W）'], [100, '100 mm²（80 °C/W）'], [225, '225 mm²（65 °C/W）'], [2500, '2500 mm²（55 °C/W）']] },
    { k: 'ta', label: '环境温度', type: 'select', num: true, opts: [[25, '25 °C'], [40, '40 °C'], [60, '60 °C']] }],
  prob: { d: 'AMS1117-3.3 把输入降到 $3.3\\,\\mathrm V$。按手册检查压差（$0.8\\,\\mathrm A$ 时最大 $1.3\\,\\mathrm V$）和最大输入（$15\\,\\mathrm V$），算出功耗 $P=(U_{IN}-3.3)\\times I$，再用手册的铜皮热阻表算结温，和 $125\\,^\\circ\\mathrm C$ 比。热阻取自 AMS1117 手册：只有焊盘时按 SOT-223 的 $90\\,^\\circ\\mathrm C/\\mathrm W$，其余三档是底层有 $2500\\,\\mathrm{mm^2}$ 铜、改变顶层铜皮时的实测值。最后反过来算：这块铜皮最多能长期给多少电流。', look: '左边是 SOT-223 的焊盘和散热铜皮（俯视），注意散热片和铜皮属于 $3.3\\,\\mathrm V$ 网络；右边是结温温度计。' },
  lang: 'math',
  code: () => ['① 压差 $U_{IN}-3.3\\ge1.3\\,\\mathrm V$ ？', '② 输入没超过绝对最大 $15\\,\\mathrm V$ 吧？', '③ $P=(U_{IN}-3.3)\\times I$', '④ 查热阻 $\\theta_{JA}$（看铜皮面积）', '⑤ $T_J=T_A+P\\,\\theta_{JA}\\le125\\,^\\circ\\mathrm C$ ？', '⑥ 反推：$I_{MAX}=\\dfrac{125-T_A}{\\theta_{JA}(U_{IN}-3.3)}$'],
  build(c) {
    const dv = c.vin - 3.3, th = LDOTH[c.cu], P = dv * c.io, Tj = c.ta + P * th, Im = Math.min(1, (125 - c.ta) / (th * dv)), b = { dv, th, P, Tj, Im }, F = [];
    F.push(Object.assign({ line: 0, st: 0, note: '压差 ' + M$(fx(c.vin, 1) + '-3.3=' + fx(dv, 1) + '\\,\\mathrm V') + '。' + (dv < 1.3 ? '**低于 ' + M$('1.3\\,\\mathrm V') + '**：手册只保证 ' + M$('0.8\\,\\mathrm A') + ' 时压差不超过 ' + M$('1.3\\,\\mathrm V') + '（电流小时压差会小一些）。电流一大，输出就跟着输入往下掉，稳不住 ' + M$('3.3\\,\\mathrm V') + '。' : '够用。') }, b));
    F.push(Object.assign({ line: 1, st: 1, note: M$(fx(c.vin, 1) + '\\,\\mathrm V') + ' 低于绝对最大额定值 ' + M$('15\\,\\mathrm V') + '。' + (c.vin >= 12 ? '能接，但压差大，下面会看到发热。' : '') }, b));
    F.push(Object.assign({ line: 2, st: 2, note: M$('P=' + fx(dv, 1) + '\\times' + fx(c.io, 1) + '=' + fx(P, 2) + '\\,\\mathrm W') + '，全部变成热。' + (P > 1.2 ? '已经超过手册里 SOT-223 稳压指标保证的 ' + M$('1.2\\,\\mathrm W') + '。' : '') }, b));
    F.push(Object.assign({ line: 3, st: 3, note: (c.cu ? '顶层 ' + M$(c.cu + '\\,\\mathrm{mm^2}') + ' 的 ' + M$('3.3\\,\\mathrm V') + ' 铜皮（散热片接的是输出）' : '散热片下面只有焊盘') + '，' + M$('\\theta_{JA}\\approx' + th + '\\,^\\circ\\mathrm C/\\mathrm W') + '。' }, b));
    F.push(Object.assign({ line: 4, st: 4, note: M$('T_J=' + c.ta + '+' + fx(P, 2) + '\\times' + th + '\\approx' + fx(Tj, 0) + '\\,^\\circ\\mathrm C') + '。' + (Tj > 125 ? '**超过 ' + M$('125\\,^\\circ\\mathrm C') + '**，芯片会进入过热保护，输出时有时无。' : Tj > 105 ? '没超上限，但余量很小，长期工作寿命会缩短。' : '温度可以接受。') }, b));
    F.push(Object.assign({ line: 5, st: 5, note: '这块铜皮、这个环境温度下，最多能长期给约 ' + M$(fx(Im, 2) + '\\,\\mathrm A') + (Im >= 1 ? '（已到芯片的 ' + M$('1\\,\\mathrm A') + ' 上限）' : '') + '。' + (c.vin > 6 ? '压差大时，先用 BUCK 降到 ' + M$('5\\,\\mathrm V') + ' 再用 LDO。' : '想给更多电流，就加大 ' + M$('3.3\\,\\mathrm V') + ' 铜皮、打过孔到底层，或者换开关电源。') }, b));
    return F;
  },
  vars: (f, c) => [['压差', M$(fx(f.dv, 1) + '\\,\\mathrm V')], ['功耗', f.st >= 2 ? M$(fx(f.P, 2) + '\\,\\mathrm W') : '—'], ['热阻', f.st >= 3 ? M$(f.th + '\\,^\\circ\\mathrm C/\\mathrm W') : '—'], ['结温', f.st >= 4 ? M$(fx(f.Tj, 0) + '\\,^\\circ\\mathrm C') : '—'], ['最大电流', f.st >= 5 ? M$(fx(f.Im, 2) + '\\,\\mathrm A') : '—']],
  doc: { '压差': '输入减输出，全部降在芯片里', '功耗': '压差 × 电流，全部变成热', '热阻': '每瓦功耗让结温升高多少度，由铜皮决定', '结温': '芯片内部温度，上限 125 °C', '最大电流': '结温刚好到 125 °C 时的电流，不超过芯片的 1 A' },
  fig: { title: 'SOT-223 散热铜皮与结温', hint: '散热片接 VOUT：铜皮要铺 3.3 V 网络，不是 GND', draw(f, c) {
    let s = rect(14, 12, 290, 196, 'pmaskbd', 8);
    if (c.cu && f.st >= 3) { const w = Math.min(272, 100 + Math.sqrt(c.cu) * 3.4), h = Math.min(104, 42 + Math.sqrt(c.cu) * 1.25); s += rect(159 - w / 2, 77 - h / 2, w, h, 'pcu', 4);
      if (c.cu >= 225) for (let k = -2; k <= 2; k++) s += dot(159 + k * 24, 77 - h / 2 + 8, 'pvia', 3.4) + dot(159 + k * 24, 77 - h / 2 + 8, 'pdrill', 1.3); }
    s += tx(24, 203, f.st >= 3 ? (c.cu ? '顶层 3.3 V 铜皮 ' + c.cu + ' mm²' : '只有焊盘，没有额外铜皮') : '', 'xs w', 'start');
    s += rect(114, 58, 90, 36, 'pcu') + tx(159, 76, '散热片 = VOUT', 'xs b') + rect(110, 88, 98, 46, 'pbodyic', 2) + tx(159, 115, 'AMS1117-3.3', 'xs w');
    [['1', 'GND', 124], ['2', 'VOUT', 159], ['3', 'VIN', 194]].forEach(([n, l, x]) => { s += rect(x - 8, 138, 16, 24, 'pcu') + tx(x, 175, n, 'xs w') + tx(x, 188, l, 'xs w'); });
    const tx0 = 380, ty = 28, th = 150, T = f.st >= 4 ? Math.min(200, f.Tj) : c.ta;
    s += rect(tx0, ty, 22, th, 'ptherm', 11) + rect(tx0 + 4, ty + th - (T / 200) * th, 14, (T / 200) * th, T > 125 ? 'pmerc hot' : T > 105 ? 'pmerc warm' : 'pmerc', 7) + line(tx0 - 6, ty + th - 125 / 200 * th, tx0 + 28, ty + th - 125 / 200 * th, 'pdash') + tx(tx0 + 32, ty + th - 125 / 200 * th + 4, '125 °C', 'xs hot', 'start');
    s += tx(tx0 + 11, ty + th + 18, f.st >= 4 ? fx(f.Tj, 0) + ' °C' : '环境 ' + c.ta + ' °C', 'sm b ' + (f.st >= 4 && f.Tj > 125 ? 'hot' : ''));
    if (f.st >= 2) s += tx(330, 214, 'P = ' + fx(f.P, 2) + ' W', 'xs', 'start');
    return SV(472, 222, s);
  } }
});

/* ===================================================================
   第 30 课：BUCK 的电感与二极管（TPS5430）
   =================================================================== */
const BIND = {
  tiny: { n: '0805 小电感', isat: 0.3, irms: 0.25, dcr: 1.0 },
  mid: { n: '饱和 4 A、额定 3 A', isat: 4, irms: 3, dcr: 0.06 },
  big: { n: '饱和 7 A、额定 6.5 A', isat: 7, irms: 6.5, dcr: 0.045 }
};
const diodeUp = (x, y, h) => { const m = y + h / 2; return line(x, y, x, m - 7, 'pw') + '<polygon class="pdio" points="' + (x - 8) + ',' + (m + 7) + ' ' + (x + 8) + ',' + (m + 7) + ' ' + x + ',' + (m - 7) + '"/>' + line(x - 8, m - 7, x + 8, m - 7, 'pw thick') + line(x, m + 7, x, y + h, 'pw'); };
D.push({
  id: 'buckl', stage: 29, tab: 'BUCK 电感', title: '值对了，电流够不够', cfg: { vin: 12, io: 3, ind: 'big' },
  ctl: [{ k: 'vin', label: '输入电压', min: 8, max: 24, step: 1, fmt: v => v + ' V' },
    { k: 'io', label: '负载电流', min: 0.5, max: 3, step: 0.5, fmt: v => v.toFixed(1) + ' A' },
    { k: 'ind', label: '15 μH 电感选哪颗', type: 'select', opts: [['tiny', '0805 小电感（示例：饱和 0.3 A，DCR 1 Ω）'], ['mid', '饱和 4 A、额定 3 A、DCR 60 mΩ（示例）'], ['big', '饱和 7 A、额定 6.5 A、DCR 45 mΩ']] }],
  prob: { d: 'TPS5430 输出 $5\\,\\mathrm V$，开关频率固定 $500\\,\\mathrm{kHz}$，电感按手册取 $15\\,\\mu\\mathrm H$。三颗候选电感的“值”都是 $15\\,\\mu\\mathrm H$，差别在饱和电流、额定电流和 DCR。按手册的公式算纹波和峰值电流，看哪颗扛得住；再算续流二极管要多高的耐压、流过多大电流。占空比按理想值 $D=U_{OUT}/U_{IN}$，二极管压降按 $0.5\\,\\mathrm V$。三颗电感的参数是教学示例，实际以商品页手册为准。', look: '上半部是 BUCK 的主电路：绿色流动线是当前这一步关注的电流路径；下半部是电感电流的三角波，红色虚线是所选电感的饱和电流。' },
  lang: 'math',
  code: () => ['$D\\approx U_{OUT}/U_{IN}$', '$\\Delta I=\\dfrac{U_{OUT}(U_{IN}-U_{OUT})}{U_{IN}\\,L\\,f_{SW}}$', '$I_{PK}=I_{OUT}+\\Delta I/2$', '电感：$I_{SAT}>I_{PK}$？额定电流 $>I_{OUT}$？', '线圈发热 $P_L\\approx I_{OUT}^2\\,DCR$', '二极管：$U_R>U_{IN}+0.5\\,\\mathrm V$，平均电流 $(1-D)\\,I_{OUT}$', '二极管发热 $P_D\\approx0.5\\times(1-D)\\,I_{OUT}$'],
  build(c) {
    const L = 15e-6, fsw = 5e5, Vo = 5, Dt = Vo / c.vin, dI = Vo * (c.vin - Vo) / (c.vin * L * fsw), pk = c.io + dI / 2, K = BIND[c.ind], PL = c.io * c.io * K.dcr, Id = (1 - Dt) * c.io, PD = 0.5 * Id;
    const satOK = K.isat > pk, rmsOK = K.irms >= c.io, mrg = K.isat / pk, b = { Dt, dI, pk, PL, Id, PD, satOK, rmsOK, mrg };
    return [
      Object.assign({ line: 0, st: 0, note: M$('D\\approx5\\div' + c.vin + '\\approx' + fx(Dt * 100, 1) + '\\%') + '：每 ' + M$('2\\,\\mu\\mathrm s') + ' 里开关导通约 ' + M$(fx(2 * Dt, 2) + '\\,\\mu\\mathrm s') + '。手册的最大占空比是 87%，这里远没到。' }, b),
      Object.assign({ line: 1, st: 1, note: M$('\\Delta I=\\dfrac{5\\times' + (c.vin - 5) + '}{' + c.vin + '\\times15\\times10^{-6}\\times5\\times10^{5}}\\approx' + fx(dI, 2) + '\\,\\mathrm A') + '。输入越高，纹波越大。' }, b),
      Object.assign({ line: 2, st: 2, note: M$('I_{PK}=' + fx(c.io, 1) + '+' + fx(dI, 2) + '\\div2\\approx' + fx(pk, 2) + '\\,\\mathrm A') + '。这是电感里最大的瞬时电流。' }, b),
      Object.assign({ line: 3, st: 3, note: K.n + '：饱和 ' + M$(K.isat + '\\,\\mathrm A') + '，额定 ' + M$(K.irms + '\\,\\mathrm A') + '。' + (!satOK ? '**饱和电流远小于峰值**，电感量会骤降，电流冲向芯片的限流值（手册 ' + M$('4\\sim6\\,\\mathrm A') + '），芯片反复限流、输出掉压。' : mrg < 1.4 ? '饱和电流比峰值大，但只有 ' + M$(fx(mrg, 2)) + ' 倍，余量偏小。' : '饱和电流是峰值的 ' + M$(fx(mrg, 1)) + ' 倍，余量充足。') + (rmsOK ? '' : '**额定电流也不够**，线圈会过热。') }, b),
      Object.assign({ line: 4, st: 4, note: M$('P_L\\approx' + fx(c.io, 1) + '^2\\times' + sig(K.dcr) + '\\approx' + fx(PL, 2) + '\\,\\mathrm W') + '。' + (PL > 1 ? '**一颗电感要散这么多热，小封装根本做不到**，会烫到冒烟。' : PL > 0.5 ? '偏热，摸起来明显发烫。' : '可以接受。') }, b),
      Object.assign({ line: 5, st: 5, note: '开关导通时二极管承受约 ' + M$(c.vin + '\\,\\mathrm V') + ' 反压，要求 ' + M$('U_R>' + fx(c.vin + 0.5, 1) + '\\,\\mathrm V') + '，' + M$('40\\,\\mathrm V') + ' 的肖特基有约 ' + M$(fx(40 / c.vin, 1)) + ' 倍余量。平均电流 ' + M$('(1-' + fx(Dt, 2) + ')\\times' + fx(c.io, 1) + '\\approx' + fx(Id, 2) + '\\,\\mathrm A') + '，峰值仍是 ' + M$(fx(pk, 2) + '\\,\\mathrm A') + '。' }, b),
      Object.assign({ line: 6, st: 6, note: M$('P_D\\approx0.5\\times' + fx(Id, 2) + '\\approx' + fx(PD, 2) + '\\,\\mathrm W') + '。输入越高、占空比越小，二极管导通的时间越长，发热越多。普通整流管压降更大、恢复慢，这里不能用。' }, b)
    ];
  },
  vars: f => [['占空比', M$(fx(f.Dt * 100, 1) + '\\%')], ['纹波电流', f.st >= 1 ? M$(fx(f.dI, 2) + '\\,\\mathrm A') : '—'], ['峰值电流', f.st >= 2 ? M$(fx(f.pk, 2) + '\\,\\mathrm A') : '—'], ['电感发热', f.st >= 4 ? M$(fx(f.PL, 2) + '\\,\\mathrm W') : '—'], ['二极管电流', f.st >= 5 ? M$(fx(f.Id, 2) + '\\,\\mathrm A') : '—']],
  doc: { '占空比': '开关导通时间占一个周期的比例', '纹波电流': '电感电流一个周期内上下变化的幅度', '峰值电流': '电感里最大的瞬时电流，必须小于饱和电流', '电感发热': '负载电流在线圈直流电阻上的发热', '二极管电流': '续流二极管的平均电流' },
  fig: { title: 'BUCK 主电路与电感电流', hint: '红色虚线：所选电感的饱和电流 · 灰色虚线：负载电流', draw(f, c) {
    const K = BIND[c.ind], off = f.st >= 5;
    let s = rail(36, 40, c.vin + ' V') + line(36, 40, 70, 40, 'pw') + rect(70, 24, 74, 34, 'psrc', 3) + tx(107, 39, 'TPS5430', 'xs b') + tx(107, 52, '开关', 'xs mut');
    s += line(144, 40, 196, 40, 'pw') + dot(170, 40) + tx(170, 32, 'PH', 'xs b');
    s += rect(196, 33, 70, 14, 'pind', 3) + tx(231, 28, 'L 15 μH', 'xs', 'middle') + line(266, 40, 330, 40, 'pw') + dot(300, 40) + tx(342, 44, '5 V', 'sm b', 'start');
    s += line(300, 40, 300, 62, 'pw') + line(290, 62, 310, 62, 'pw thick') + line(290, 68, 310, 68, 'pw thick') + line(300, 68, 300, 84, 'pw') + gnd(300, 84) + tx(316, 70, 'C', 'xs', 'start');
    s += diodeUp(170, 40, 44) + gnd(170, 84) + tx(184, 66, 'D', 'xs', 'start');
    if (!off) s += '<path class="pcur" d="M50 46H66M148 46H190M200 50H290"/>';
    else s += '<path class="pcur" d="M162 84V52M176 46H190M200 50H290"/>';
    if (f.st >= 1) {
      const X0 = 40, X1 = 440, Y0 = 214, top = Math.max(f.pk, K.isat, c.io) * 1.12, k = 112 / top, y = v => (Y0 - v * k).toFixed(1), T = (X1 - X0) / 3, lo = c.io - f.dI / 2;
      s += line(X0, Y0, X1, Y0, 'pw') + tx(X0 - 4, Y0 + 4, '0', 'xs mut', 'end');
      const pts = []; for (let i = 0; i < 3; i++) { pts.push([X0 + i * T, y(lo)]); pts.push([X0 + i * T + f.Dt * T, y(f.pk)]); } pts.push([X1, y(lo)]);
      s += pl(pts, 'pcurve' + (f.st >= 3 && !f.satOK ? ' bad' : ' b'));
      s += line(X0, y(c.io), X1, y(c.io), 'ploop') + tx(X1, +y(c.io) - 4, '负载 ' + fx(c.io, 1) + ' A', 'xs mut', 'end');
      if (f.st >= 3) s += line(X0, y(K.isat), X1, y(K.isat), 'pdash') + tx(X0 + 4, +y(K.isat) - 4, '饱和 ' + K.isat + ' A', 'xs hot', 'start');
      if (f.st >= 2) s += tx(X0 + f.Dt * T, +y(f.pk) - 6, '峰值 ' + fx(f.pk, 2) + ' A', 'xs b');
    }
    return SV(472, 226, s);
  } }
});

/* ===================================================================
   第 30、31 课：开关回路有多大（BUCK / BOOST 摆法对比）
   =================================================================== */
const LOOPS = {
  buck: {
    good: { t: '输入电容贴 VIN/GND，二极管贴 PH', pts: [[286, 98], [262, 98], [262, 75], [318, 75], [318, 121], [286, 121]], cap: [286, 98, 121], d: [318, 79, 318, 117] },
    far: { t: '输入电容挪到芯片下方约 7 mm', pts: [[286, 150], [276, 150], [276, 98], [262, 98], [262, 75], [318, 75], [318, 180], [286, 180]], cap: [286, 150, 180], d: [318, 79, 318, 117] },
    swap: { t: '二极管放到芯片另一侧', pts: [[286, 98], [262, 98], [262, 75], [272, 75], [272, 40], [110, 40], [110, 178], [286, 178], [286, 121]], cap: [286, 98, 121], d: [110, 64, 110, 104] }
  },
  boost: {
    good: { t: '二极管和输出电容贴 SW/GND', pts: [[138, 132], [80, 132], [80, 98], [138, 98]], cap: [80, 98, 132], d: [94, 132, 128, 132] },
    far: { t: '输出电容挪到 7 mm 外', pts: [[138, 132], [24, 132], [24, 98], [138, 98]], cap: [24, 98, 132], d: [94, 132, 128, 132] },
    swap: { t: '二极管放到芯片另一侧', pts: [[138, 132], [138, 182], [300, 182], [300, 132], [330, 132], [330, 98], [330, 40], [126, 40], [126, 98], [138, 98]], cap: [330, 98, 132], d: [300, 138, 300, 176] }
  }
};
const shoe = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; };
const perim = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + Math.hypot(r[0] - q[0], r[1] - q[1]); }, 0);
function loopDemo(topo) {
  const bk = topo === 'buck', G = LOOPS[topo], base = shoe(G.good.pts) / 64;
  const names = bk ? '输入电容正极 → VIN → 内部开关管 → PH → 二极管阴极 → 二极管阳极 → GND → 输入电容负极' : 'SW → 二极管阳极 → 二极管阴极 → 输出电容正极 → 输出电容负极 → GND → 芯片 GND 脚 → 内部开关管 → SW';
  D.push({
    id: bk ? 'loopbk' : 'loopbst', stage: bk ? 29 : 30, tab: bk ? 'BUCK 开关回路' : 'BOOST 开关回路', title: '换一种摆法，回路面积变多少', cfg: { lay: 'good' },
    ctl: [{ k: 'lay', label: '摆法', type: 'select', opts: Object.entries(G).map(([k, v]) => [k, v.t]) }],
    prob: { d: bk ? 'BUCK（TPS5430）里电流跳变最快的一圈在输入侧：开关导通时电流从输入电容经开关管流出，断开时突然改由二极管接手。回路面积越大，寄生电感越大，开关瞬间的尖峰和辐射越大。俯视图按 $1\\,\\mathrm{mm}=8$ 像素画，用鞋带公式算这一圈围成的面积。三种摆法连接关系完全相同，DRC 都是零错误。' : 'BOOST（LGS6302）里电流跳变最快的一圈在输出侧：开关断开时电感电流突然改走二极管和输出电容。回路面积越大，尖峰和辐射越大。俯视图按 $1\\,\\mathrm{mm}=8$ 像素画，用鞋带公式算这一圈围成的面积。三种摆法连接关系完全相同，DRC 都是零错误。', look: '虚线框住的就是开关回路，面积越小越好。电感和其他元件只画了示意位置。' },
    lang: 'math',
    code: () => ['① 找出电流跳变的那一圈', '② 沿这一圈依次经过哪些焊盘', '③ 面积 $A=\\tfrac12\\left\\lvert\\sum(x_iy_{i+1}-x_{i+1}y_i)\\right\\rvert$', '④ 和推荐摆法比', '⑤ 运行 DRC'],
    build(c) {
      const L = G[c.lay], A = shoe(L.pts) / 64, P = perim(L.pts) / 8, r = A / base, b = { A, P, r };
      return [
        Object.assign({ line: 0, st: 0, note: bk ? 'BUCK 的电感在输出侧，输出电流连续；输入侧的电流一会儿有、一会儿无，这一圈最要紧。' : 'BOOST 的电感在输入侧，输入电流连续；输出侧的二极管电流一会儿有、一会儿无，这一圈最要紧。' }, b),
        Object.assign({ line: 1, st: 1, note: '这一圈是：' + names + '。' }, b),
        Object.assign({ line: 2, st: 2, note: '按俯视图坐标算，回路面积约 ' + M$(fx(A, 0) + '\\,\\mathrm{mm^2}') + '，周长约 ' + M$(fx(P, 0) + '\\,\\mathrm{mm}') + '。' }, b),
        Object.assign({ line: 3, st: 3, note: c.lay === 'good' ? '这就是推荐摆法，后面两种都和它比。' : '是推荐摆法的 ' + M$(fx(r, 1)) + ' 倍。寄生电感大致随面积增大，开关瞬间的尖峰电压 ' + M$('L\\,\\mathrm di/\\mathrm dt') + ' 也跟着变大。' }, b),
        Object.assign({ line: 4, st: 4, note: 'DRC：**0 错误**。' + (c.lay === 'good' ? '' : '连接关系没变、间距也没违规，DRC 看不出回路变大了，只能靠你自己按手册的布局建议检查。') }, b)
      ];
    },
    vars: f => [['回路面积', f.st >= 2 ? M$(fx(f.A, 0) + '\\,\\mathrm{mm^2}') : '—'], ['回路周长', f.st >= 2 ? M$(fx(f.P, 0) + '\\,\\mathrm{mm}') : '—'], ['与推荐摆法之比', f.st >= 3 ? M$(fx(f.r, 1)) : '—'], ['DRC', f.st >= 4 ? '0 错误' : '—']],
    doc: { '回路面积': '开关回路围成的面积，越小越好', '回路周长': '这一圈走线的总长度', '与推荐摆法之比': '面积是推荐摆法的几倍', 'DRC': '规则检查的结果' },
    fig: { title: bk ? 'TPS5430 周围（俯视）' : 'LGS6302 周围（俯视）', hint: bk ? '红色区域：开关回路 · 1 mm = 8 像素 · 输出电容在右侧（图外）' : '红色区域：开关回路 · 1 mm = 8 像素 · 输入电容贴 VIN（图中省略）', draw(f, c) {
      const L = G[c.lay], P = L.pts.concat([L.pts[0]]);
      let s = rect(14, 20, 444, 176, 'pmaskbd', 8);
      if (f.st >= 1) s += pl(P, 'ptr');
      s += rect(150, 60, 100, 100, 'pbodyic', 3) + tx(200, 54, bk ? 'TPS5430' : 'LGS6302（ESOP-8）', 'xs b w');
      const pins = bk ? [['1 BOOT', 'l'], ['2 NC', 'l'], ['3 NC', 'l'], ['4 VSNS', 'l'], ['8 PH', 'r'], ['7 VIN', 'r'], ['6 GND', 'r'], ['5 ENA', 'r']] : [['1 FB', 'l'], ['2 GND', 'l'], ['3 SW', 'l'], ['4 SW', 'l'], ['8 EN', 'r'], ['7 NC', 'r'], ['6 NC', 'r'], ['5 VIN', 'r']];
      pins.forEach(([n, side], k) => { const y = 75 + (k % 4) * 23, l = side === 'l'; s += rect(l ? 138 : 250, y - 4, 12, 8, 'pcu') + tx(l ? 155 : 245, y + 4, n, 'xs w', l ? 'start' : 'end'); });
      const [cx, c1, c2] = L.cap; s += rect(cx - 7, c1 - 4, 14, 8, 'pcu') + rect(cx - 7, c2 - 4, 14, 8, 'pcu') + rect(cx - 5, c1 + 4, 10, c2 - c1 - 8, 'pcap') + tx(cx, c1 - 9, bk ? 'Cin' : 'Cout', 'xs b w');
      const [kx, ky, ax, ay] = L.d, hz = ky === ay;
      s += hz ? rect(Math.min(kx, ax), ky - 7, Math.abs(ax - kx), 14, 'ppart', 2) + rect(kx, ky - 7, 5, 14, 'pdot') + tx((kx + ax) / 2, ky - 11, 'D', 'xs b w') : rect(kx - 7, Math.min(ky, ay), 14, Math.abs(ay - ky), 'ppart', 2) + rect(kx - 7, ky, 14, 5, 'pdot') + tx(kx + 12, (ky + ay) / 2 + 4, 'D', 'xs b w', 'start');
      if (bk) s += rect(360, 148, 46, 26, 'pind', 4) + tx(383, 188, 'L（接 PH）', 'xs w');
      else s += rect(30, 154, 46, 26, 'pind', 4) + tx(53, 190, 'L（VIN→SW）', 'xs w');
      if (f.st >= 1) s += '<polygon class="pskew" points="' + L.pts.map(p => p.join(',')).join(' ') + '"/>' + pl(P, 'ploop');
      if (f.st >= 2) s += tx(446, 40, '面积 ≈ ' + fx(f.A, 0) + ' mm²', 'sm b w', 'end');
      return SV(472, 206, s);
    } }
  });
}
loopDemo('buck');

/* ===================================================================
   第 31 课：BOOST 的输出能力（LGS6302）
   =================================================================== */
D.push({
  id: 'boostcap', stage: 30, tab: 'BOOST 能力', title: '能升多高，能给多少电流', cfg: { vin: 5, vout: 12, rg: 20 },
  ctl: [{ k: 'vin', label: '输入电压', min: 3, max: 12, step: 0.5, fmt: v => v.toFixed(1) + ' V' },
    { k: 'vout', label: '目标输出', type: 'select', num: true, opts: [[9, '9 V'], [12, '12 V'], [24, '24 V']] },
    { k: 'rg', label: '下臂电阻 RG', type: 'select', num: true, opts: [[3.6, '3.6 kΩ'], [10, '10 kΩ'], [20, '20 kΩ'], [30, '30 kΩ'], [47, '47 kΩ']] }],
  prob: { d: 'LGS6302 让 FB 脚等于 $1.2\\,\\mathrm V$：$U_{OUT}=1.2\\times(R_F+R_G)/R_G$，手册要求 $R_G\\le30\\,\\mathrm{k\\Omega}$。先按目标算 $R_F$ 并取 E96 标准值，再算占空比、电感纹波（$L=10\\,\\mu\\mathrm H$，$f_{SW}=1.2\\,\\mathrm{MHz}$），用开关限流（$U_{IN}=5\\,\\mathrm V$ 时最小 $1.5\\,\\mathrm A$）估算最大输出电流，效率按 85%。限流在其他输入电压下也按 $1.5\\,\\mathrm A$ 估，以手册曲线为准。', look: '上面是反馈分压；下面一条是一个开关周期：深色段开关导通、电感电流流到地，浅色段电流流向输出。' },
  lang: 'math',
  code: () => ['$R_F=R_G\\,(U_{OUT}/1.2-1)$，取 E96', '反算 $U_{OUT}=1.2\\,(R_F+R_G)/R_G$', '$D=1-U_{IN}/U_{OUT}\\le85\\%$ ？', '$\\Delta I=U_{IN}D/(L\\,f_{SW})$', '$I_{OUT}\\approx\\eta\\,(1-D)\\,(I_{LIM}-\\Delta I/2)$', '$I_{IN}=U_{OUT}I_{OUT}/(\\eta\\,U_{IN})$', '二极管 $U_R\\ge\\tfrac43U_{OUT}$'],
  build(c) {
    const rg = c.rg * 1000, rf0 = rg * (c.vout / 1.2 - 1), rf = nearIn(E96, rf0), Vo = 1.2 * (rf + rg) / rg, F = [], b = { rf, Vo };
    F.push(Object.assign({ line: 0, st: 0, note: M$('R_F=' + c.rg + '\\,\\mathrm{k\\Omega}\\times(' + c.vout + '/1.2-1)\\approx' + q(rf0, '\\Omega', 4)) + '，E96 取 ' + M$(q(rf, '\\Omega')) + '。' + (c.rg > 30 ? '**' + M$('R_G=' + c.rg + '\\,\\mathrm{k\\Omega}') + ' 超过手册要求的 ' + M$('30\\,\\mathrm{k\\Omega}') + '**，换小一点。' : M$('R_G') + ' 满足 ' + M$('\\le30\\,\\mathrm{k\\Omega}') + '。') }, b));
    F.push(Object.assign({ line: 1, st: 1, note: M$('U_{OUT}=1.2\\times(' + sig(rf / 1000, 4) + '+' + c.rg + ')/' + c.rg + '\\approx' + fx(Vo, 2) + '\\,\\mathrm V') + '。' }, b));
    if (c.vin >= Vo - 0.3) { F.push(Object.assign({ line: 2, st: 2, stop: 1, note: '**输入不低于输出**。BOOST 只能升压，开关停着时输出约等于输入减去二极管压降，稳不到 ' + M$(fx(Vo, 1) + '\\,\\mathrm V') + '。' }, b)); return F; }
    const Dt = 1 - c.vin / Vo, dI = c.vin * Dt / (10e-6 * 1.2e6), Io = 0.85 * (1 - Dt) * (1.5 - dI / 2), Iin = Vo * Io / (0.85 * c.vin);
    Object.assign(b, { Dt, dI, Io, Iin });
    F.push(Object.assign({ line: 2, st: 2, note: M$('D=1-' + fx(c.vin, 1) + '/' + fx(Vo, 2) + '\\approx' + fx(Dt * 100, 1) + '\\%') + '。' + (Dt > 0.85 ? '**超过最大占空比的最小值 85%**，不能保证升到目标电压。' : '在 85% 以内。') }, b));
    F.push(Object.assign({ line: 3, st: 3, note: M$('\\Delta I=' + fx(c.vin, 1) + '\\times' + fx(Dt, 3) + '/(10\\times10^{-6}\\times1.2\\times10^{6})\\approx' + fx(dI, 2) + '\\,\\mathrm A') + '。' }, b));
    F.push(Object.assign({ line: 4, st: 4, note: M$('I_{OUT}\\approx0.85\\times' + fx(1 - Dt, 3) + '\\times(1.5-' + fx(dI / 2, 2) + ')\\approx' + fx(Io, 2) + '\\,\\mathrm A') + '。手册首页的“开关峰值电流 2 A”是电感峰值，不是输出电流。' }, b));
    F.push(Object.assign({ line: 5, st: 5, note: '满载时从输入取 ' + M$(I$(Vo, Io, c.vin) + '\\approx' + fx(Iin, 2) + '\\,\\mathrm A') + '，上一级电源要供得起。' }, b));
    F.push(Object.assign({ line: 6, st: 6, note: '二极管反向耐压至少 ' + M$('\\tfrac43\\times' + fx(Vo, 1) + '\\approx' + fx(Vo * 4 / 3, 1) + '\\,\\mathrm V') + '，电流 ' + M$('\\ge2\\,\\mathrm A') + '（手册推荐）。' + (Vo * 4 / 3 > 60 ? '' : 'SS26（' + M$('60\\,\\mathrm V') + '、' + M$('2\\,\\mathrm A') + '）够用。') }, b));
    return F;
  },
  vars: f => [['上臂 RF', M$(q(f.rf, '\\Omega'))], ['输出电压', f.st >= 1 ? M$(fx(f.Vo, 2) + '\\,\\mathrm V') : '—'], ['占空比', f.st >= 2 && f.Dt != null ? M$(fx(f.Dt * 100, 1) + '\\%') : '—'], ['最大输出电流', f.st >= 4 ? M$(fx(f.Io, 2) + '\\,\\mathrm A') : '—'], ['输入电流', f.st >= 5 ? M$(fx(f.Iin, 2) + '\\,\\mathrm A') : '—']],
  doc: { '上臂 RF': '反馈分压的上臂，接输出', '输出电压': '按所取电阻反算的输出', '占空比': '开关导通时间占一个周期的比例', '最大输出电流': '按最小开关限流 1.5 A、效率 85% 估算', '输入电流': '满载时从输入取的电流' },
  fig: { title: '反馈分压与一个开关周期', hint: '深色：开关导通，电流到地 · 浅色：电流流向输出', draw(f, c) {
    let s = rail(60, 30, 'OUT ' + (f.st >= 1 ? fx(f.Vo, 1) + ' V' : '')) + resV(60, 30, 50) + tag(72, 58, 'RF ' + qt(f.rf, '\\Omega')) + dot(60, 80) + line(60, 80, 120, 80, 'pw') + tx(126, 84, 'FB = 1.2 V', 'xs b', 'start') + resV(60, 80, 50, c.rg > 30 ? 'bad' : '') + tag(72, 108, 'RG ' + c.rg + ' kΩ' + (c.rg > 30 ? '（> 30 kΩ）' : ''), c.rg > 30 ? 'hot' : '') + gnd(60, 130);
    if (f.Dt != null && f.st >= 2) {
      const X0 = 40, W = 400, y = 170;
      s += rect(X0, y, W * f.Dt, 22, 'pbar a') + rect(X0 + W * f.Dt, y, W * (1 - f.Dt), 22, 'pbar d') + tx(X0 + W * f.Dt / 2, y + 15, '导通 ' + fx(f.Dt * 100, 0) + '%', 'xs b') + tx(X0 + W * f.Dt + W * (1 - f.Dt) / 2, y + 15, '流向输出 ' + fx((1 - f.Dt) * 100, 0) + '%', 'xs b');
      s += tx(X0, y - 6, '一个周期 ≈ 0.83 μs', 'xs mut', 'start');
      if (f.st >= 4) s += tx(300, 60, '最大输出 ≈ ' + fx(f.Io, 2) + ' A', 'sm b', 'start') + (f.st >= 5 ? tx(300, 80, '输入电流 ≈ ' + fx(f.Iin, 2) + ' A', 'sm', 'start') : '');
    } else if (f.stop) s += tx(300, 70, '输入 ≥ 输出：不能升压', 'sm b hot', 'start');
    return SV(472, 204, s);
  } }
});
function I$(vo, io, vin) { return '\\dfrac{' + fx(vo, 1) + '\\times' + fx(io, 2) + '}{0.85\\times' + fx(vin, 1) + '}'; }

/* ===================================================================
   第 31 课：使能脚（TPS5430 的 ENA 与 LGS6302 的 EN）
   =================================================================== */
const ENC = {
  tps: { n: 'TPS5430 的 ENA', vin: 12, on: 1.3, off: 0.5, max: 7, float: true },
  lgs: { n: 'LGS6302 的 EN', vin: 5, on: 0.5, off: 0.4, max: 6, float: false }
};
D.push({
  id: 'enpin', stage: 30, tab: '使能脚', title: '悬空、分压，还是接地', cfg: { chip: 'lgs', src: 'v12', ra: 100, rb: 100 },
  ctl: [{ k: 'chip', label: '芯片', type: 'select', opts: [['tps', 'TPS5430（BUCK，输入 12 V）'], ['lgs', 'LGS6302（BOOST，输入 5 V）']] },
    { k: 'src', label: '使能脚怎么接', type: 'select', opts: [['float', '悬空'], ['vin', '从本芯片的输入分压'], ['v12', '从 12 V 分压'], ['rgnd', '只经下臂电阻接地']] },
    { k: 'ra', label: '上臂 RA', type: 'select', num: true, opts: [[10, '10 kΩ'], [100, '100 kΩ'], [1000, '1 MΩ']] },
    { k: 'rb', label: '下臂 RB', type: 'select', num: true, opts: [[10, '10 kΩ'], [100, '100 kΩ'], [1000, '1 MΩ']] }],
  prob: { d: '两颗芯片的使能脚规定不同，数据都来自各自的手册：TPS5430 的 ENA 内部有 $1.5\\,\\mathrm{M\\Omega}$ 上拉，可以悬空，高于 $1.3\\,\\mathrm V$ 工作、低于 $0.5\\,\\mathrm V$ 停止，绝对最大 $7\\,\\mathrm V$，手册写明不要经电阻接地；LGS6302 的 EN 不可悬空，高于 $0.5\\,\\mathrm V$ 启动、低于 $0.4\\,\\mathrm V$ 关机，绝对最大 $6\\,\\mathrm V$，要从 VIN 分压。分压按 $U_{EN}=U\\,R_B/(R_A+R_B)$ 计算，忽略芯片内部上下拉；LGS6302 另按手册 EN 电流上限 $10\\,\\mu\\mathrm A$ 估算最坏情况。', look: '左边是使能脚的接法，右边是电压刻度：灰色是关断区，绿色是开启区，黄色是离绝对最大值不到 20% 的区域，红色是达到或超过绝对最大值。' },
  lang: 'math',
  code: () => ['① 查手册：能否悬空、开启阈值、绝对最大值', '② 这种接法下使能脚是多少伏', '③ 高于开启阈值吗？', '④ 低于绝对最大值、留够余量了吗？', '⑤ 结论'],
  build(c) {
    const K = ENC[c.chip], F = [];
    const src = c.src === 'vin' ? K.vin : c.src === 'v12' ? 12 : 0, Rp = c.ra * c.rb / (c.ra + c.rb);
    let V = null, Vlo = null, how = '', state = '';
    if (c.src === 'float') { how = K.float ? '悬空：内部 ' + M$('1.5\\,\\mathrm{M\\Omega}') + ' 上拉把 ENA 拉高。' : '悬空：LGS6302 内部只有很弱的下拉，EN 的电压不确定。'; state = K.float ? 'ok' : 'bad'; }
    else if (c.src === 'rgnd') { V = 0; how = K.float ? '只有 ' + M$('R_B=' + q(c.rb * 1000, '\\Omega')) +' 接地，和内部 ' + M$('1.5\\,\\mathrm{M\\Omega}') + ' 上拉分压，ENA 只剩上拉电压的 ' + M$(fx(c.rb / (1500 + c.rb) * 100, 1) + '\\%') + '。' : 'EN 经电阻接地，等于一直拉低。'; }
    else { V = src * c.rb / (c.ra + c.rb); Vlo = c.chip === 'lgs' ? Math.max(0, V - 0.01 * Rp) : V; how = '从 ' + M$(src + '\\,\\mathrm V') + ' 分压：' + M$('U_{EN}=' + src + '\\times\\dfrac{' + c.rb + '}{' + c.ra + '+' + c.rb + '}\\approx' + fx(V, 2) + '\\,\\mathrm V') + '。' + (c.chip === 'lgs' && Rp >= 100 ? '分压电阻较大，EN 自己吸的电流（最多 ' + M$('10\\,\\mu\\mathrm A') + '）会让它最低降到约 ' + M$(fx(Vlo, 2) + '\\,\\mathrm V') + '。' : '') + (c.chip === 'tps' && Rp >= 300 ? '电阻和内部 ' + M$('1.5\\,\\mathrm{M\\Omega}') + ' 上拉可比，实际会偏高一点。' : ''); }
    const Vchk = Vlo == null ? V : Vlo;
    F.push({ line: 0, st: 0, note: K.n + '：' + (K.float ? '可以悬空' : '**不可悬空**') + '，开启阈值 ' + M$(K.on + '\\,\\mathrm V') + '，关断阈值 ' + M$(K.off + '\\,\\mathrm V') + '，绝对最大 ' + M$(K.max + '\\,\\mathrm V') + '。' + (c.src === 'vin' && c.chip === 'tps' ? '它的输入本身就是 ' + M$('12\\,\\mathrm V') + '，所以“从输入分压”和“从 12 V 分压”是同一回事。' : ''), V, K });
    F.push({ line: 1, st: 1, note: how, V, K });
    const rgOff = c.src === 'rgnd' && K.float && c.rb >= 1000;
    const on = c.src === 'float' ? K.float : c.src === 'rgnd' ? false : Vchk > K.on;
    F.push({ line: 2, st: 2, note: c.src === 'float' ? (K.float ? '悬空就是常开，手册允许。' : '**状态不确定**：可能开，也可能不开，还可能被干扰误触发。') : c.src === 'rgnd' ? (rgOff ? '外接电阻和内部上拉相当，ENA 停在中间某个电压，**开不开说不准**，手册不建议这样接。' : '**远低于 ' + M$(K.off + '\\,\\mathrm V') + '**，芯片一直关着。' + (K.float ? '手册写明“请勿将该引脚通过电阻器接地”。' : '')) : (on ? M$(fx(Vchk, 2) + '\\,\\mathrm V>' + K.on + '\\,\\mathrm V') + '，能开启。' : '**' + M$(fx(Vchk, 2) + '\\,\\mathrm V') + ' 不够 ' + M$(K.on + '\\,\\mathrm V') + '**，开不起来或开关不可靠。'), V, K });
    let st2 = '';
    if (V != null && V > 0) st2 = V >= K.max ? 'bad' : V > 0.8 * K.max ? 'warn' : 'ok';
    F.push({ line: 3, st: 3, note: V == null || V === 0 ? '没有外加电压，不存在超压问题。' : st2 === 'bad' ? '**' + M$(fx(V, 2) + '\\,\\mathrm V') + ' 达到或超过绝对最大值 ' + M$(K.max + '\\,\\mathrm V') + '**。绝对最大值是“超过就可能损坏”的边界，不是工作点。' : st2 === 'warn' ? M$(fx(V, 2) + '\\,\\mathrm V') + ' 离绝对最大值 ' + M$(K.max + '\\,\\mathrm V') + ' 不到 20%，余量太小，电源一波动就可能顶上去。' : M$(fx(V, 2) + '\\,\\mathrm V') + ' 远低于 ' + M$(K.max + '\\,\\mathrm V') + '，有余量。', V, K, st2 });
    const good = (c.src === 'float' && K.float) || (c.src !== 'float' && c.src !== 'rgnd' && on && st2 === 'ok');
    F.push({ line: 4, st: 4, note: good ? '**这样接可以。**' + (c.chip === 'lgs' ? '常用做法：两只 ' + M$('100\\,\\mathrm{k\\Omega}') + ' 从 ' + M$('5\\,\\mathrm V') + ' 输入分压，得 ' + M$('2.5\\,\\mathrm V') + '。' : '') : '**这样接不行。**' + (c.chip === 'lgs' ? '改成从 ' + M$('5\\,\\mathrm V') + ' 输入分压，两只 ' + M$('100\\,\\mathrm{k\\Omega}') + ' 得 ' + M$('2.5\\,\\mathrm V') + '。' : '常开时直接悬空；要控制就用 IO 拉低，高电平不超过 ' + M$('7\\,\\mathrm V') + '。'), V, K, st2, good });
    return F;
  },
  vars: (f, c) => [['芯片', f.K.n], ['使能电压', f.st >= 1 ? (f.V == null ? (c.src === 'float' ? (f.K.float ? '内部上拉' : '不确定') : '—') : M$(fx(f.V, 2) + '\\,\\mathrm V')) : '—'], ['开启阈值', M$(f.K.on + '\\,\\mathrm V')], ['绝对最大', M$(f.K.max + '\\,\\mathrm V')], ['结论', f.st >= 4 ? (f.good ? '可以' : '不行') : '—']],
  doc: { '芯片': '当前看的是哪颗芯片的使能脚', '使能电压': '这种接法下使能脚上的电压', '开启阈值': '高于它芯片开始工作（手册）', '绝对最大': '超过就可能损坏（手册）', '结论': '这样接是否可靠、安全' },
  fig: { title: '使能脚接法与电压刻度', hint: '红：达到绝对最大 · 黄：离上限不到 20% · 绿：开启区 · 灰：关断区', draw(f, c) {
    const K = f.K, src = c.src === 'vin' ? K.vin : 12;
    let s = '';
    if (c.src === 'vin' || c.src === 'v12') s += rail(70, 26, src + ' V') + resV(70, 26, 54) + tag(82, 56, 'RA ' + qt(c.ra * 1000, '\\Omega')) + dot(70, 80) + resV(70, 80, 54) + tag(82, 110, 'RB ' + qt(c.rb * 1000, '\\Omega')) + gnd(70, 134);
    else if (c.src === 'rgnd') s += dot(70, 80) + resV(70, 80, 54) + tag(82, 110, 'RB ' + qt(c.rb * 1000, '\\Omega')) + gnd(70, 134);
    else s += dot(70, 80) + tx(70, 104, '悬空', 'sm ' + (K.float ? 'ok' : 'hot'));
    s += line(70, 80, 150, 80, 'pw') + rect(150, 56, 90, 50, 'psrc', 3) + tx(195, 76, c.chip === 'tps' ? 'TPS5430' : 'LGS6302', 'xs b') + tx(195, 92, c.chip === 'tps' ? 'ENA（5 脚）' : 'EN（8 脚）', 'xs mut');
    const X = 330, Y0 = 196, H = 176, top = 13, y = v => (Y0 - v / top * H).toFixed(1);
    s += rect(X, y(K.on), 26, H * K.on / top, 'pcell') + rect(X, y(0.8 * K.max), 26, H * (0.8 * K.max - K.on) / top, 'pzone ok') + rect(X, y(K.max), 26, H * 0.2 * K.max / top, 'pzone warn') + rect(X, y(top), 26, H * (top - K.max) / top, 'pzone bad');
    [0, 2, 4, 6, 8, 10, 12].forEach(v => { s += line(X - 4, y(v), X, y(v), 'pw') + tx(X - 7, +y(v) + 4, v + ' V', 'xs mut', 'end'); });
    s += tx(X + 32, +y(K.max) + 4, '绝对最大 ' + K.max + ' V', 'xs hot', 'start') + tx(X + 32, +y(K.on) + 4, '开启 ' + K.on + ' V', 'xs ok', 'start');
    if (f.st >= 1 && f.V != null) { const v = Math.min(top, f.V); s += line(X - 10, y(v), X + 36, y(v), 'pw thick') + dot(X + 13, y(v), f.V >= K.max ? 'pnode hotd' : 'pnode', 5) + tx(X - 12, +y(v) - 6, fx(f.V, 2) + ' V', 'sm b ' + (f.V >= K.max ? 'hot' : ''), 'end'); }
    return SV(472, 210, s);
  } }
});
loopDemo('boost');

/* ---------- 首页小动画：电流沿 LED 回路流动 ---------- */
root.MCU_HERO = function (bx, cap, active) {
  const path = [[40, 30], [210, 30], [210, 118], [40, 118], [40, 30]], seg = [], N = 64; let total = 0;
  for (let k = 0; k < path.length - 1; k++) { const l = Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]); seg.push(l); total += l; }
  const at = t => { let d = t * total; for (let k = 0; k < seg.length; k++) { if (d <= seg[k]) { const r = d / seg[k]; return [path[k][0] + (path[k + 1][0] - path[k][0]) * r, path[k][1] + (path[k + 1][1] - path[k][1]) * r]; } d -= seg[k]; } return path[0]; };
  let i = 0;
  const draw = () => {
    let s = rect(14, 8, 222, 132, 'pmaskbd', 10) + pl(path, 'ptr w');
    s += rect(96, 22, 14, 16, 'pcu') + rect(126, 22, 14, 16, 'pcu') + rect(109, 25, 18, 10, 'ppart', 1) + tx(118, 54, 'R1', 'xs w');
    s += rect(196, 62, 28, 14, 'pcu') + rect(196, 82, 28, 14, 'pcu') + rect(199, 73, 22, 12, 'ppart led', 1) + tx(184, 84, 'D1', 'xs w', 'end');
    s += rect(26, 100, 28, 34, 'pcu') + tx(66, 126, 'USB', 'xs w', 'start');
    s += dot(40, 74, 'pvia', 6) + dot(40, 74, 'pdrill', 2.2) + dot(125, 118, 'pvia', 6) + dot(125, 118, 'pdrill', 2.2);
    for (let k = 0; k < 4; k++) { const p = at(((i / N) + k / 4) % 1); s += dot(p[0].toFixed(1), p[1].toFixed(1), 'pe', 3.2); }
    bx.innerHTML = '<svg class="fig-svg pcbfig" viewBox="0 0 250 148" width="250" height="148" role="img">' + s + '</svg>'; cap.textContent = '电流沿铜线流过 R1 和 D1，再回到地';
  };
  draw(); if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i++; draw(); }, 70);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
