/* IKT · C51 实验台演示库（原创）。每个演示：
   { id, stage(课序号), tab, title, cfg, ctl(可调参数), prob{d,look,hw}, code(cfg)→行数组, build(cfg)→帧数组, vars(f,cfg), doc{变量:用途}, fig{title,hint,draw(f,cfg,F,fi)} }
   帧里的 line 是当前执行到的代码行（从 0 开始），note 是这一步的说明。 */
(function (root) {
'use strict';
const M$ = t => '$' + t + '$';   /* 说明文字里的算式用 LaTeX，页面上由 KaTeX 排版 */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const hex2 = v => '0x' + (v & 255).toString(16).toUpperCase().padStart(2, '0');
const hex4 = v => '0x' + (v & 65535).toString(16).toUpperCase().padStart(4, '0');
const bin8 = v => (v & 255).toString(2).padStart(8, '0');
const binSp = v => bin8(v).slice(0, 4) + ' ' + bin8(v).slice(4);
const at = (lines, s) => { const i = lines.findIndex(l => l.includes(s)); if (i < 0) throw new Error('找不到代码行：' + s); return i; };
const ARW = '<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker><marker id="ag" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8a7a52"/></marker></defs>';

/* 8 颗 LED + P2 位表：p2 为寄存器值（低电平亮） */
function ledRow(p2, o) {
  o = o || {}; const W = 520, x0 = 40, dx = 60; let s = ARW;
  s += tx(14, 22, '+5V', 'fl', 'start') + '<line class="mrail" x1="40" x2="' + (x0 + dx * 7 + 30) + '" y1="28" y2="28"/>';
  for (let k = 0; k < 8; k++) {
    const x = x0 + dx * k + 15, on = !((p2 >> k) & 1), hot = o.hot === k;
    s += '<line class="mwire" x1="' + x + '" x2="' + x + '" y1="28" y2="40"/><rect class="mres" x="' + (x - 5) + '" y="40" width="10" height="22" rx="2"/>' +
      '<line class="mwire" x1="' + x + '" x2="' + x + '" y1="62" y2="72"/>' +
      '<g class="mled' + (on ? ' on' : '') + (hot ? ' hot' : '') + '"><circle cx="' + x + '" cy="88" r="14"/>' + (on ? '<circle class="glow" cx="' + x + '" cy="88" r="22"/>' : '') + '</g>' + tx(x, 92, 'D' + (k + 1), 'fcc' + (on ? ' on' : '')) +
      '<line class="mwire" x1="' + x + '" x2="' + x + '" y1="102" y2="122"/>' +
      '<rect class="mpin' + (on ? ' low' : ' high') + '" x="' + (x - 20) + '" y="122" width="40" height="22" rx="3"/>' + tx(x, 137, 'P2.' + k, 'fpin') +
      tx(x, 166, (p2 >> k) & 1, 'fbit' + (on ? ' z' : '')) + (on && o.flow !== false ? '<path class="mcur" d="M' + (x + 9) + ' 44 V 116" marker-end="url(#ar)"/>' : '');
  }
  s += tx(W - 8, 166, '← 第 0 位', 'fl', 'end') + tx(x0 - 34, 166, '位：', 'fl', 'start');
  const order = [7, 6, 5, 4, 3, 2, 1, 0].map(k => (p2 >> k) & 1).join('');
  s += tx(x0 - 34, 196, 'P2 = ' + order.slice(0, 4) + ' ' + order.slice(4) + '（P2.7 → P2.0）= ' + hex2(p2), 'fbest', 'start');
  return SV(W, 210, s);
}
/* 波形：segs = [[t0, t1, level]], 时间轴 0..T */
function wave(rows, T, o) {
  o = o || {}; const W = o.w || 560, L = 74, R = W - 14, rowH = 46, H = rows.length * rowH + 34, X = t => L + (R - L) * t / T;
  let s = '';
  rows.forEach((r, k) => {
    const y1 = 14 + k * rowH, y0 = y1 + 26; s += tx(L - 8, y1 + 18, r.name, 'fpin', 'end') + '<line class="fgrid" x1="' + L + '" x2="' + R + '" y1="' + y0 + '" y2="' + y0 + '"/>';
    let d = '', last = null;
    r.segs.forEach(([a, b, v]) => { const y = v ? y1 : y0; if (last === null) d += 'M' + X(a) + ' ' + y; else if (last !== v) d += 'L' + X(a) + ' ' + y; d += 'L' + X(b) + ' ' + y; last = v; });
    s += '<path class="fwave' + (r.cls ? ' ' + r.cls : '') + '" d="' + d + '"/>';
    (r.marks || []).forEach(m => { s += '<rect class="fmark ' + (m.cls || '') + '" x="' + X(m.a) + '" y="' + (y1 - 4) + '" width="' + Math.max(1, X(m.b) - X(m.a)) + '" height="34" rx="2"/>' + (m.t ? tx((X(m.a) + X(m.b)) / 2, y1 - 6, m.t, 'fl') : ''); });
  });
  if (o.cursor != null) s += '<line class="fcursor" x1="' + X(o.cursor) + '" x2="' + X(o.cursor) + '" y1="4" y2="' + (H - 22) + '"/>';
  (o.ticks || []).forEach(t => { s += tx(X(t), H - 6, t + (o.unit || ''), 'fl'); });
  return SV(W, H, s);
}
const D = [];

/* ---------- 第 1 课：上电后发生了什么 ---------- */
D.push({
  id: 'boot', stage: 0, tab: '上电与复位', title: '上电 → 复位 → main', cfg: { xtal: 11.0592 },
  ctl: [{ k: 'xtal', label: '晶振频率', type: 'select', num: true, opts: [[11.0592, '11.0592 MHz'], [12, '12 MHz']] }],
  prob: { d: '给最小系统接上 5 V，看芯片从“没电”到开始执行 main 里第一行代码之间发生了什么：晶振开始振荡，复位电路让 RST 保持一段高电平，芯片从程序的第一条指令开始跑，进入 main，最后停在 while(1) 里反复循环。', look: '左边的时间线：RST 高电平期间芯片什么都不执行；RST 变低之后才开始跑程序。右边代码的高亮行会从 main 的第一行走到 while(1)。' },
  code: () => ['#include <REGX52.H>', '', 'void main(void)', '{', '    P2 = 0xFE;      // 只点亮 LED1', '    while (1)', '    {', '    }', '}'],
  build(c) {
    const cyc = 12 / c.xtal; const F = [];
    F.push({ line: -1, ph: 0, t: 0, note: '还没上电：所有引脚都没有电压，晶振也不振荡。' });
    F.push({ line: -1, ph: 1, t: 1, note: '接通 5 V：40 脚得到电源，晶振开始以 ' + c.xtal + ' MHz 振荡，每 ' + (1000 / c.xtal).toFixed(1) + ' 纳秒振一次。' });
    F.push({ line: -1, ph: 2, t: 2, note: '复位电路里的电容正在充电，RST（9 脚）保持高电平。只要 RST 是高电平，芯片就停在“复位”状态，所有寄存器回到默认值：P0～P3 都是 0xFF（LED 全灭）。' });
    F.push({ line: 2, ph: 3, t: 3, note: '电容充满，RST 变成低电平，复位结束。芯片从程序存储器的 0 号地址开始执行，编译器在那里放了一小段启动代码，它做完准备后跳进 main。' });
    F.push({ line: 4, ph: 4, t: 4, p2: 0xFE, note: '执行 `P2 = 0xFE;`：P2.0 变成低电平，LED1 亮。这一句只用了几个机器周期，每个机器周期 ' + M$('=12\\div' + c.xtal + '\\,\\mathrm{MHz}\\approx' + cyc.toFixed(3) + '\\,\\mu\\mathrm{s}') + '。' });
    for (let k = 0; k < 3; k++) F.push({ line: 5, ph: 5, t: 5 + k, p2: 0xFE, loops: k + 1, note: k === 0 ? '进入 while(1)：条件永远成立，循环体是空的，CPU 就在这里一圈一圈地转。P2 保持 0xFE 不变，LED1 一直亮着。' : '第 ' + (k + 1) + ' 圈……只要不断电，就永远在这里循环。' });
    return F;
  },
  vars: (f, c) => [['RST', f.ph >= 3 ? '0（运行）' : f.ph >= 1 ? '1（复位中）' : '—'], ['P2', f.p2 != null ? hex2(f.p2) : f.ph >= 2 ? '0xFF（复位值）' : '—'], ['机器周期', (12 / c.xtal).toFixed(3) + ' μs'], ['循环圈数', f.loops || 0]],
  doc: { RST: '复位引脚。高电平时芯片保持复位，变低后才开始执行程序', P2: 'P2 口寄存器，每一位对应一个引脚的电平', '机器周期': '12T 模式下 CPU 走一步的时间，等于 12 个晶振周期', '循环圈数': 'while(1) 已经转了几圈' },
  fig: { title: '最小系统与上电时序', hint: '上面是最小系统的三块电路：电源、晶振、复位。下面的时间线里，RST 先高后低；它变低以后，芯片才开始执行程序。', draw(f) {
    const W = 540; let s = ARW;
    const blk = (x, y, w, h, t1, t2, on) => '<g class="mblk' + (on ? ' on' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>' + tx(x + w / 2, y + 20, t1, 'fst1') + tx(x + w / 2, y + 37, t2, 'fst2') + '</g>';
    s += blk(10, 14, 150, 48, '电源', '40 脚 +5V · 20 脚 GND', f.ph >= 1) + blk(190, 14, 150, 48, '晶振 ' + (f.ph >= 1 ? '振荡中' : '停止'), '18、19 脚 + 两个电容', f.ph >= 1) + blk(370, 14, 160, 48, '复位电路', '9 脚 RST：电容 + 电阻', f.ph >= 2);
    s += '<rect class="mchip" x="150" y="84" width="240" height="64" rx="6"/>' + tx(270, 110, 'STC89C52RC', 'fst1') + tx(270, 130, f.ph >= 4 ? '正在运行程序' : f.ph >= 2 ? '复位中：等待' : f.ph >= 1 ? '上电' : '无电', 'fst2');
    if (f.ph >= 1) { let d = 'M 196 74'; for (let k = 0; k < 14; k++) d += ' L ' + (196 + k * 10 + 5) + ' ' + (k % 2 ? 74 : 66); s += '<path class="fwave hot" d="' + d + '"/>'; }
    const L = 60, R = W - 20, X = t => L + (R - L) * t / 8, y1 = 180, y0 = 204;
    s += tx(L - 8, y0 - 6, 'RST', 'fpin', 'end') + '<path class="fwave" d="M' + X(0) + ' ' + y0 + ' L' + X(1) + ' ' + y0 + ' L' + X(1) + ' ' + y1 + ' L' + X(3) + ' ' + y1 + ' L' + X(3) + ' ' + y0 + ' L' + X(8) + ' ' + y0 + '"/>';
    s += tx(L - 8, 240, 'P2.0', 'fpin', 'end') + '<path class="fwave cold" d="M' + X(0) + ' 248 L' + X(1) + ' 248 L' + X(1) + ' 224 L' + X(4) + ' 224 L' + X(4) + ' 248 L' + X(8) + ' 248"/>';
    s += '<line class="fcursor" x1="' + X(f.t + 0.5) + '" x2="' + X(f.t + 0.5) + '" y1="170" y2="256"/>' + tx(X(1), 270, '上电', 'fl') + tx(X(3), 270, '复位结束', 'fl') + tx(X(4), 270, 'P2 = 0xFE', 'fl') + tx(X(6.5), 270, 'while(1)', 'fl');
    return SV(W, 280, s);
  } }
});

/* ---------- 第 2 课：点亮 LED ---------- */
D.push({
  id: 'led', stage: 1, tab: 'P2 与 8 颗 LED', title: '往 P2 写一个数', cfg: { v: 0xFE, tog: true },
  ctl: [{ k: 'v', label: 'P2 写入的值', min: 0, max: 255, fmt: v => hex2(v) + ' = ' + binSp(v) }, { k: 'tog', label: '最后再单独翻转 LED1（P2_0 = !P2_0）', type: 'toggle' }],
  prob: { d: '开发板上 8 颗 LED 的阴极接 P2.0～P2.7，阳极经电阻接 5 V。程序先让 8 颗灯全灭，再把一个 8 位的数整体写进 P2，最后（可选）只翻转 LED1。拖动上面的滑块换一个数，看哪几颗灯会亮。', look: '每颗灯下面的 0 / 1 就是 P2 的那一位；写 0 的那一位引脚是低电平，电流（红色箭头）才能从 5 V 流过 LED 进入引脚。', hw: 'D1～D8 阴极接 P2.0～P2.7，阳极经 1 kΩ 接 +5 V' },
  code: c => ['#include <REGX52.H>', '', 'void main(void)', '{', '    P2 = 0xFF;          // 全灭：1111 1111', '    P2 = ' + hex2(c.v) + ';          // ' + binSp(c.v), c.tog ? '    P2_0 = !P2_0;       // 只翻转第 0 位' : '    // （没有单独操作某一位）', '    while (1)', '    {', '    }', '}'],
  build(c) {
    const code = this.code(c), F = [];
    F.push({ line: 2, p2: 0xFF, note: '上电复位后，P2 的默认值是 0xFF：8 个引脚都是高电平，LED 两端没有电压差，全灭。' });
    F.push({ line: 4, p2: 0xFF, note: '`P2 = 0xFF;` 再明确写一次全灭。养成习惯：初始化时把要用的引脚设成确定的状态。' });
    const on = [...Array(8).keys()].filter(k => !((c.v >> k) & 1));
    F.push({ line: 5, p2: c.v, note: '`P2 = ' + hex2(c.v) + ';`：二进制 ' + binSp(c.v) + '。写 0 的位是 ' + (on.length ? on.map(k => 'P2.' + k).join('、') : '（没有）') + '，所以 ' + (on.length ? on.map(k => 'D' + (k + 1)).join('、') + ' 亮' : '8 颗都不亮') + '。' });
    if (c.tog) { const v2 = c.v ^ 1; F.push({ line: 6, p2: v2, hot: 0, note: '`P2_0 = !P2_0;` 只改第 0 位：它原来是 ' + (c.v & 1) + '，取反后是 ' + (v2 & 1) + '，D1 ' + (v2 & 1 ? '灭了' : '亮了') + '。其他 7 位完全不受影响，P2 变成 ' + hex2(v2) + '。' }); }
    F.push({ line: 7, p2: F[F.length - 1].p2, note: '进入 while(1)。P2 写进去的值会一直保持，灯的状态不会再变。' });
    return F;
  },
  vars: f => [['P2', hex2(f.p2)], ['二进制', binSp(f.p2)], ['亮灯数', 8 - bin8(f.p2).split('').filter(x => x === '1').length]],
  doc: { P2: 'P2 口寄存器的值，每一位决定一个引脚的电平', '二进制': '从左到右依次是 P2.7 … P2.0', '亮灯数': '值为 0 的位数，也就是亮着的 LED 个数' },
  fig: { title: 'LED 电路与 P2 的每一位', hint: '每一列从上到下：+5V → 限流电阻 → LED → P2 的一个引脚。引脚为 0（低电平，深色）时 LED 两端有电压差，电流沿红色箭头流过，LED 亮。', draw: f => ledRow(f.p2, { hot: f.hot }) }
});

/* ---------- 第 3 课：流水灯 ---------- */
D.push({
  id: 'flow', stage: 2, tab: '流水灯', title: '移位 + 取反做流水灯', cfg: { mode: 'shift', ms: 200 },
  ctl: [{ k: 'mode', label: '写法', type: 'select', opts: [['shift', '~(0x01 << i)'], ['noinv', '0x01 << i（忘了取反）'], ['rev', '~(0x80 >> i) 反方向'], ['crol', '_crol_ 循环左移']] }, { k: 'ms', label: '每步延时', min: 50, max: 500, step: 50, fmt: v => v + ' ms' }],
  prob: { d: '8 颗灯依次点亮，每次只亮一颗。程序用一个 for 循环，让 i 从 0 走到 7，每一步算出 P2 应该写的值，再延时一段时间。可以切换几种写法，比较算出来的值。', look: '图上面一行是这一步的计算过程：先移位得到“只有一位是 1”的数，再取反得到“只有一位是 0”的数；下面是对应的灯和延时的时间轴。' },
  code(c) {
    const head = ['#include <REGX52.H>', '#include <INTRINS.H>', 'void Delay(unsigned int xms);', '', 'void main(void)', '{'];
    if (c.mode === 'crol') return head.concat(['    unsigned char s = 0xFE;     // 1111 1110', '    while (1)', '    {', '        P2 = s;', '        Delay(' + c.ms + ');', '        s = _crol_(s, 1);       // 循环左移一位', '    }', '}']);
    const expr = c.mode === 'noinv' ? '0x01 << i' : c.mode === 'rev' ? '~(0x80 >> i)' : '~(0x01 << i)';
    return head.concat(['    unsigned char i;', '    while (1)', '    {', '        for (i = 0; i < 8; i++)', '        {', '            P2 = ' + expr + ';', '            Delay(' + c.ms + ');', '        }', '    }', '}']);
  },
  build(c) {
    const code = this.code(c), F = []; let t = 0;
    if (c.mode === 'crol') {
      let s = 0xFE; F.push({ line: at(code, 's = 0xFE'), p2: 0xFF, s, t, note: '准备一个初始图案 s = 0xFE（1111 1110），只有第 0 位是 0。' });
      for (let k = 0; k < 16; k++) {
        F.push({ line: at(code, 'P2 = s'), p2: s, s, t, note: '把 s 送给 P2：' + binSp(s) + '，D' + (bin8(s).split('').reverse().indexOf('0') + 1) + ' 亮。' });
        t += c.ms; F.push({ line: at(code, 'Delay('), p2: s, s, t, note: '等 ' + c.ms + ' ms，让人眼看清这一步。' });
        const ns = ((s << 1) | (s >> 7)) & 255; F.push({ line: at(code, '_crol_(s'), p2: s, s: ns, t, rot: [s, ns], note: '`_crol_(s, 1)`：整体左移一位，最左边移出去的 ' + (s >> 7) + ' 补到最右边：' + binSp(s) + ' → ' + binSp(ns) + '。' }); s = ns;
      }
      return F;
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
      F.push({ line: at(code, 'for (i'), p2: F.length ? F[F.length - 1].p2 : 0xFF, i, t, note: i === 0 ? (r ? '一圈走完，for 循环结束，while(1) 让它重新开始：i 回到 0。' : '进入 for 循环，i 从 0 开始。') : 'i 加 1，变成 ' + i + '，还小于 8，继续。' });
      const sh = c.mode === 'rev' ? 0x80 >> i : 0x01 << i, v = c.mode === 'noinv' ? sh & 255 : ~sh & 255;
      F.push({ line: at(code, 'P2 = '), p2: v, i, sh, t, note: c.mode === 'noinv' ? '`0x01 << ' + i + '` = ' + binSp(sh) + '。忘了取反：只有第 ' + i + ' 位是 1，结果是 D' + (i + 1) + ' 灭、其他 7 颗亮——正好反了。' : '`' + (c.mode === 'rev' ? '0x80 >> ' : '0x01 << ') + i + '` = ' + binSp(sh) + '，取反得 ' + binSp(v) + ' = ' + hex2(v) + '，只有 D' + (c.mode === 'rev' ? 8 - i : i + 1) + ' 亮。' });
      t += c.ms; F.push({ line: at(code, 'Delay('), p2: v, i, sh, t, note: 'Delay(' + c.ms + ')：CPU 空转 ' + c.ms + ' ms，这期间灯保持不变。累计时间 ' + t + ' ms。' });
    }
    return F;
  },
  vars: (f, c) => c.mode === 'crol' ? [['s', hex2(f.s)], ['P2', hex2(f.p2)], ['时间', f.t + ' ms']] : [['i', f.i ?? '—'], ['移位结果', f.sh != null ? binSp(f.sh) : '—'], ['P2', hex2(f.p2)], ['时间', f.t + ' ms']],
  doc: { i: '这一步要点亮第几颗灯（0 表示 D1）', '移位结果': '0x01 << i：只有第 i 位为 1 的数', P2: '写进 P2 的值，0 的位对应的灯亮', s: '当前的 8 位图案，每次循环左移一位', '时间': '从开始到现在经过的时间（只算延时）' },
  fig: { title: '这一步的计算和 8 颗灯', hint: '移位：把 1 挪到第 i 位；取反：把“只有一个 1”变成“只有一个 0”。LED 低电平亮，所以真正写进 P2 的是取反后的值。', draw(f, c) {
    let top = '';
    if (f.sh != null) top = '<p class="fig-cap mono">' + (c.mode === 'rev' ? '0x80 >> ' : '0x01 << ') + f.i + ' = ' + binSp(f.sh) + (c.mode === 'noinv' ? '　（没有取反，直接送给 P2）' : '　→　取反 ~ → ' + binSp(f.p2)) + '</p>';
    else if (f.rot) top = '<p class="fig-cap mono">_crol_：' + binSp(f.rot[0]) + ' → ' + binSp(f.rot[1]) + '（最高位绕到最低位）</p>';
    return top + ledRow(f.p2, { flow: false });
  } }
});

/* ---------- 第 4 课：按键抖动 ---------- */
function bounceSig(bounce) {
  // 返回 P3.1 电平随时间（ms）变化的分段：20ms 按下，80ms 松开
  if (!bounce) return [[0, 20, 1], [20, 80, 0], [80, 130, 1]];
  return [[0, 20, 1], [20, 21, 0], [21, 22, 1], [22, 23.5, 0], [23.5, 24.5, 1], [24.5, 25, 0], [25, 26, 1], [26, 80, 0], [80, 81, 1], [81, 82, 0], [82, 130, 1]];
}
const lvAt = (segs, t) => { for (const [a, b, v] of segs) if (t >= a && t < b) return v; return 1; };
const nextChange = (segs, t, want) => { for (const [a, b, v] of segs) { if (b <= t) continue; if (v === want) return Math.max(a, t); } return 130; };
D.push({
  id: 'key', stage: 3, tab: '按键抖动与消抖', title: '一次按下，翻转几次？', cfg: { bounce: true, deb: true },
  ctl: [{ k: 'bounce', label: '机械触点有抖动', type: 'toggle' }, { k: 'deb', label: '程序里做了消抖（Delay(20) + 等待松手）', type: 'toggle' }],
  prob: { d: '在第 20 ms 按下 K1、第 80 ms 松开。真实的按键按下和松开时都会弹跳几毫秒。程序每次检测到“按下”就让 LED1 翻转一次。分别打开、关闭“抖动”和“消抖”，看 LED1 最后翻转了几次。', look: '上面的波形是 P3.1 的真实电平，竖线是 CPU 此刻正在执行的时间点；下面是 LED1 的状态。没有消抖时，抖动里的每一次低电平都会被当成一次按下。', hw: 'K1 接 P3.1 与 GND，引脚内部上拉' },
  code: c => c.deb ? ['while (1)', '{', '    if (P3_1 == 0)          // 看到低电平', '    {', '        Delay(20);          // 跳过按下时的抖动', '        while (P3_1 == 0);  // 等待松手', '        Delay(20);          // 跳过松手时的抖动', '        P2_0 = !P2_0;       // 松手后翻转一次', '    }', '}']
    : ['while (1)', '{', '    if (P3_1 == 0)          // 看到低电平', '    {', '        P2_0 = !P2_0;       // 立刻翻转', '        while (P3_1 == 0);  // 等待“松手”', '    }', '}'],
  build(c) {
    const code = this.code(c), sig = bounceSig(c.bounce), F = []; let t = 0, led = 1, n = 0, guard = 0;
    const L_if = at(code, 'if (P3_1'), L_t = at(code, 'P2_0 = !P2_0'), L_w = at(code, 'while (P3_1');
    F.push({ line: L_if, t: 0, led, n, note: '主循环不停地检查 P3.1。没按时它是 1，条件不成立，一圈一圈地空转。' });
    while (t < 128 && guard++ < 60) {
      const tp = nextChange(sig, t, 0); if (tp >= 128) break; t = tp;
      F.push({ line: L_if, t, led, n, note: '第 ' + t + ' ms：读到 P3.1 = 0，条件成立，进入 if。' + (c.bounce && t > 20 && t < 30 ? '（其实这是抖动里的又一次低电平）' : c.bounce && t > 80 ? '（这是松手时的抖动！）' : '') });
      if (c.deb) {
        t += 20; F.push({ line: at(code, 'Delay(20);          // 跳过按下'), t, led, n, note: 'Delay(20)：等 20 ms。这期间抖动全部过去了，现在是第 ' + t + ' ms，电平是稳定的 ' + lvAt(sig, t) + '。' });
        const tr = nextChange(sig, t, 1); F.push({ line: L_w, t: tr, led, n, note: 'while (P3_1 == 0) 一直等到第 ' + tr + ' ms 读到 1 才退出。' + (c.bounce ? '注意：松手时的第一次弹起就会让它退出。' : '') });
        t = tr + 20; F.push({ line: at(code, 'Delay(20);          // 跳过松手'), t, led, n, note: '再等 20 ms，松手时的抖动也过去了。现在第 ' + t + ' ms，电平稳定为 1。' });
        led = 1 - led; n++; F.push({ line: L_t, t, led, n, note: '翻转 LED1，第 ' + n + ' 次。回到循环开头，P3.1 已经稳定是 1，不会再误触发。' });
      } else {
        led = 1 - led; n++; F.push({ line: L_t, t, led, n, note: '立刻翻转 LED1：第 ' + n + ' 次。' });
        const tr = nextChange(sig, t, 1); t = tr; F.push({ line: L_w, t, led, n, note: '等待“松手”：第 ' + t + ' ms 读到 1 就退出了。' + (c.bounce && t < 30 ? '可手指根本没松开，这只是触点弹起来了一下！' : '') });
      }
    }
    F.push({ line: L_if, t: 128, led, n, done: true, note: '整个过程结束。LED1 一共翻转了 ' + n + ' 次，最后' + (led ? '是灭的' : '是亮的') + '。' + (n === 1 ? '按一次、翻转一次，正确。' : n % 2 === 0 ? '翻转了偶数次，看起来就像“按了没反应”。' : '翻转了 ' + n + ' 次，看起来像是按了好几下。') });
    return F;
  },
  vars: (f, c) => [['时间', f.t + ' ms'], ['P3_1', lvAt(bounceSig(c.bounce), f.t)], ['LED1', f.led ? '灭（P2_0=1）' : '亮（P2_0=0）'], ['翻转次数', f.n]],
  doc: { '时间': '从开始到现在的毫秒数（竖线所在的位置）', P3_1: '此刻按键引脚的电平：1 没按，0 按下', LED1: 'P2_0 的值和 LED1 的状态', '翻转次数': '程序认为“按了一次”的次数' },
  fig: { title: 'P3.1 的波形和 LED1', hint: '红色竖线是 CPU 现在执行到的时间。按下（20 ms）和松开（80 ms）附近的细密跳变就是抖动。', draw(f, c) {
    const sig = bounceSig(c.bounce);
    return wave([{ name: 'P3.1', segs: sig, marks: c.bounce ? [{ a: 20, b: 26, t: '按下抖动', cls: 'warn' }, { a: 80, b: 82, t: '松手抖动', cls: 'warn' }] : [] }], 130, { cursor: f.t, ticks: [0, 20, 40, 60, 80, 100, 120], unit: 'ms' }) + '<p class="fig-cap">LED1：<b class="' + (f.led ? '' : 'on') + '">' + (f.led ? '灭' : '亮') + '</b>　·　已翻转 ' + f.n + ' 次</p>';
  } }
});

/* ---------- 第 5 课：数码管动态扫描 ---------- */
const SEG = [0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F, 0x00, 0x40];
function digit(x, y, code, cls) {
  const P = { a: [6, 0, 22, 4], b: [28, 4, 4, 22], c: [28, 30, 4, 22], d: [6, 52, 22, 4], e: [2, 30, 4, 22], f: [2, 4, 4, 22], g: [6, 26, 22, 4] };
  let s = '<g class="dg ' + (cls || '') + '" transform="translate(' + x + ' ' + y + ')">';
  'abcdefg'.split('').forEach((k, b) => { const p = P[k], on = (code >> b) & 1; s += '<rect class="sg' + (on ? ' on' : '') + '" x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" rx="1.5"/>'; });
  return s + '<circle class="sg' + ((code >> 7) & 1 ? ' on' : '') + '" cx="36" cy="54" r="2.5"/></g>';
}
D.push({
  id: 'seg', stage: 4, tab: '动态扫描', title: '8 位数码管轮流点亮', cfg: { txt: '12345678', clr: true },
  ctl: [{ k: 'txt', label: '要显示的 8 位数字', type: 'text', max: 8 }, { k: 'clr', label: '换位前先清段码（消影）', type: 'toggle' }],
  prob: { d: '8 位数码管的段码线全连在一起接 P0，位选由 74HC138 选出。程序依次调用 Nixie(1, …) 到 Nixie(8, …)，每次只点亮一位。实验台把时间放慢了几十万倍，你能看清：任何时刻真正亮着的只有一位。', look: '下面的数码管里，实色的是“此刻真的在亮”的那一位，半透明的是人眼还残留着的印象。关掉“消影”后注意看：换位的瞬间，上一位的数字会在新的一位上闪一下。', hw: 'P0 → 74HC245 → 段码 a～dp；P2.2/P2.3/P2.4 → 74HC138 A/B/C → 8 位共阴公共端' },
  code: c => ['void Nixie(unsigned char pos, unsigned char num)', '{', '    P2 = (P2 & 0xE3) | ((8 - pos) << 2);  // 选位', '    P0 = SegTab[num];                     // 送段码', '    Delay(1);                             // 亮 1 ms', c.clr ? '    P0 = 0x00;                            // 消影' : '    // （没有消影）', '}', '', 'while (1)', '{', '    for (i = 1; i <= 8; i++) Nixie(i, num[i]);', '}'],
  build(c) {
    const code = this.code(c), digs = (c.txt.replace(/\D/g, '') + '00000000').slice(0, 8).split('').map(Number), F = []; let p0 = 0, sel = -1;
    const last = Array(9).fill(-99);
    for (let r = 0; r < 2; r++) for (let pos = 1; pos <= 8; pos++) {
      const lit = [...last];
      F.push({ line: at(code, 'Nixie(i, num'), pos, p0, sel, last: lit, note: '调用 Nixie(' + pos + ', ' + digs[pos - 1] + ')。' });
      sel = pos; const ghost = p0 && !c.clr && pos > 1 || (p0 && !c.clr && r > 0);
      F.push({ line: at(code, '选位'), pos, p0, sel, ghost: ghost ? p0 : 0, last: [...last], note: '选位：从左数第 ' + pos + ' 位接 Y' + (8 - pos) + '，C B A = ' + (8 - pos).toString(2).padStart(3, '0') + '。' + (ghost ? '此时 P0 还是上一位的段码 ' + hex2(p0) + '，它会在第 ' + pos + ' 位上亮一下——这就是鬼影。' : c.clr ? 'P0 已经被清零，这一位暂时什么都不亮。' : '') });
      p0 = SEG[digs[pos - 1]]; last[pos] = F.length;
      F.push({ line: at(code, '送段码'), pos, p0, sel, last: [...last], note: '送段码：数字 ' + digs[pos - 1] + ' 的段码是 ' + hex2(p0) + '，第 ' + pos + ' 位显示 ' + digs[pos - 1] + '。' });
      F.push({ line: at(code, 'Delay(1)'), pos, p0, sel, last: [...last], note: '保持 1 ms。这一毫秒里只有第 ' + pos + ' 位在亮，其他 7 位都是灭的。' });
      if (c.clr) { p0 = 0; F.push({ line: at(code, '消影'), pos, p0, sel, last: [...last], note: 'P0 = 0x00：先把段码清掉，再去换下一位，避免鬼影。' }); }
    }
    F.push({ line: at(code, 'Nixie(i, num'), pos: 1, p0, sel, last: [...last], done: true, note: '扫完两圈。真实速度下一圈只要 8 ms，每秒 125 圈，你看到的是 8 位同时亮着的 ' + digs.join('') + '。' });
    return F;
  },
  vars: f => [['pos', f.pos], ['P0（段码）', hex2(f.p0)], ['138 输入 CBA', f.sel > 0 ? (8 - f.sel).toString(2).padStart(3, '0') : '—'], ['选中', f.sel > 0 ? 'Y' + (8 - f.sel) : '—']],
  doc: { pos: '正在显示从左数第几位', 'P0（段码）': '送到所有数码管段码线上的值', '138 输入 CBA': 'P2.4、P2.3、P2.2 三位组成的二进制数', '选中': '74HC138 输出为低电平的那一根，对应这一位数码管' },
  fig: { title: '8 位数码管（时间放慢了）', hint: '实色：此刻正在亮的位；半透明：刚亮过、人眼还记得的位。真实速度下所有位都像一直亮着。', draw(f, c, F, fi) {
    let s = '';
    for (let p = 1; p <= 8; p++) {
      const x = 14 + (p - 1) * 50, cur = p === f.sel, age = f.last ? fi - f.last[p] : 99;
      let code = 0, cls = 'off';
      if (cur && f.p0) { code = f.p0; cls = 'lit'; } else if (cur && f.ghost) { code = f.ghost; cls = 'ghost'; } else if (age < 14 && age >= 0) { code = SEG[+(c.txt.replace(/\D/g, '') + '00000000')[p - 1]]; cls = 'fade'; }
      s += '<rect class="dbox' + (cur ? ' cur' : '') + '" x="' + (x - 6) + '" y="6" width="46" height="72" rx="4"/>' + digit(x, 14, code, cls) + tx(x + 17, 96, 'Y' + (8 - p), 'fl' + (cur ? ' fhot' : ''));
    }
    s += tx(14, 122, '138：C B A = ' + (f.sel > 0 ? (8 - f.sel).toString(2).padStart(3, '0').split('').join(' ') + '  →  Y' + (8 - f.sel) + ' 为低电平，选中第 ' + f.sel + ' 位' : '—'), 'fbest', 'start');
    s += tx(14, 144, 'P0 = ' + hex2(f.p0) + ' = ' + binSp(f.p0) + '（dp g f e d c b a）', 'fl', 'start');
    return SV(420, 156, s);
  } }
});

/* ---------- 第 6 课：矩阵键盘 ---------- */
D.push({
  id: 'matrix', stage: 5, tab: '矩阵键盘扫描', title: '逐列拉低，读 4 根行线', cfg: { key: 7 },
  ctl: [{ k: 'key', label: '按住的按键（0 = 没按）', min: 0, max: 16, fmt: v => v ? 'S' + v + '（第 ' + (Math.ceil(v / 4)) + ' 行第 ' + ((v - 1) % 4 + 1) + ' 列）' : '没按' }],
  prob: { d: '16 个按键排成 4 行 4 列，行线接 P1.7～P1.4，列线接 P1.3～P1.0，行线有上拉。MatrixKey() 依次只把一根列线拉低，再检查 4 根行线：哪根行线被拉成 0，就知道是哪一行、哪一列的按键按下了。', look: '图里红色的线是低电平。被拉低的列上，如果有按键按下，就会把它所在的行线也拉低；别的列都是高电平，按了也不影响行线。', hw: 'P1.7～P1.4 → 第 1～4 行；P1.3～P1.0 → 第 1～4 列' },
  code: () => ['for (col = 0; col < 4; col++)', '{', '    P1 = ColMask[col];                  // 只拉低这一列', '    for (row = 0; row < 4; row++)', '    {', '        if ((P1 & RowBit[row]) == 0)    // 这一行被拉低？', '        {', '            /* 消抖、等松手 */', '            num = row * 4 + col + 1;', '        }', '    }', '}', 'P1 = 0xFF;', 'return num;'],
  build(c) {
    const code = this.code(c), F = [], kr = c.key ? Math.floor((c.key - 1) / 4) : -1, kc = c.key ? (c.key - 1) % 4 : -1; let num = 0;
    const MASK = [0xF7, 0xFB, 0xFD, 0xFE];
    for (let col = 0; col < 4; col++) {
      let p1 = MASK[col]; if (col === kc) p1 &= ~(0x80 >> kr) & 255;
      F.push({ line: at(code, 'P1 = ColMask'), col, row: -1, p1, num, note: '第 ' + (col + 1) + ' 列：P1 = ' + hex2(MASK[col]) + '（' + binSp(MASK[col]) + '），只有 P1.' + (3 - col) + ' 是 0。' + (col === kc ? '这一列上的 S' + c.key + ' 正被按着，它把第 ' + (kr + 1) + ' 行（P1.' + (7 - kr) + '）也拉成了 0。' : '') });
      for (let row = 0; row < 4; row++) {
        const hit = col === kc && row === kr;
        F.push({ line: at(code, 'RowBit[row]) == 0'), col, row, p1, num, note: '检查第 ' + (row + 1) + ' 行（P1.' + (7 - row) + '）：' + (hit ? '是 0！' : '是 1，这一行这一列的键没按。') });
        if (hit) { num = row * 4 + col + 1; F.push({ line: at(code, 'num = row'), col, row, p1, num, note: M$('\\mathrm{num}=' + row + '\\times4+' + col + '+1=' + num) + '。（真实程序这里还要消抖、等松手）' }); }
      }
    }
    F.push({ line: at(code, 'P1 = 0xFF'), col: -1, row: -1, p1: 0xFF, num, note: '4 列都扫完了，恢复 P1 = 0xFF。' });
    F.push({ line: at(code, 'return num'), col: -1, row: -1, p1: 0xFF, num, done: true, note: '返回 ' + num + (num ? '：按下的是 S' + num + '。' : '：没有按键。') });
    return F;
  },
  vars: f => [['col', f.col >= 0 ? f.col : '—'], ['row', f.row >= 0 ? f.row : '—'], ['P1', hex2(f.p1) + ' = ' + binSp(f.p1)], ['num', f.num]],
  doc: { col: '正在扫描第几列（从 0 开始）', row: '正在检查第几行（从 0 开始）', P1: '高 4 位是行线，低 4 位是列线', num: '找到的按键编号，0 表示还没找到' },
  fig: { title: '4 × 4 矩阵键盘', hint: '竖线是列线，横线是行线，红色表示低电平。被按下的键用实心标出。', draw(f, c) {
    let s = ''; const x0 = 90, y0 = 30, d = 62;
    for (let r = 0; r < 4; r++) { const low = !((f.p1 >> (7 - r)) & 1); s += '<line class="mline' + (low ? ' low' : '') + '" x1="' + (x0 - 40) + '" x2="' + (x0 + d * 3 + 30) + '" y1="' + (y0 + r * d) + '" y2="' + (y0 + r * d) + '"/>' + tx(x0 - 46, y0 + r * d + 4, 'P1.' + (7 - r) + ' 行' + (r + 1), 'fpin' + (f.row === r ? ' fhot' : ''), 'end'); }
    for (let col = 0; col < 4; col++) { const low = !((f.p1 >> (3 - col)) & 1); s += '<line class="mline' + (low ? ' low' : '') + '" x1="' + (x0 + col * d) + '" x2="' + (x0 + col * d) + '" y1="' + (y0 - 20) + '" y2="' + (y0 + d * 3 + 20) + '"/>' + tx(x0 + col * d, y0 + d * 3 + 40, 'P1.' + (3 - col), 'fpin' + (f.col === col ? ' fhot' : '')); }
    for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) { const n = r * 4 + col + 1, pr = n === c.key; s += '<rect class="mkey' + (pr ? ' on' : '') + (f.row === r && f.col === col ? ' cur' : '') + '" x="' + (x0 + col * d - 16) + '" y="' + (y0 + r * d - 16) + '" width="32" height="32" rx="6"/>' + tx(x0 + col * d, y0 + r * d + 4, 'S' + n, 'fcc' + (pr ? ' on' : '')); }
    return SV(380, 270, s);
  } }
});

/* ---------- 第 7 课：外部中断 ---------- */
D.push({
  id: 'exti', stage: 6, tab: '外部中断', title: '按下 K3，跳进中断再跳回来', cfg: { at: 5 },
  ctl: [{ k: 'at', label: '在主循环的第几步按下 K3', min: 1, max: 12 }],
  prob: { d: '主循环里跑流水灯（LED2～LED8），每步 200 ms。K3 接 P3.2（INT0），设成下降沿触发。不管主循环执行到哪一行，K3 按下的瞬间，CPU 都会先保存返回地址、跳进 Int0_ISR 翻转 LED1，然后回到原来那一行接着执行。', look: '中间的时间线有两条轨道：主程序和中断。注意“保存返回地址”和“取回返回地址”这两步，以及中断返回后高亮行回到了哪里。', hw: 'K3 接 P3.2（INT0）与 GND' },
  code: () => ['void main(void)', '{', '    IT0 = 1; EX0 = 1; EA = 1;   // 下降沿、允许 INT0、总开关', '    while (1)', '    {', '        for (i = 1; i < 8; i++)', '        {', '            P2 = (P2 & 0x01) | (~(0x01 << i) & 0xFE);', '            Delay(200);', '        }', '    }', '}', '', 'void Int0_ISR(void) interrupt 0', '{', '    P2_0 = !P2_0;               // LED1 翻转', '}'],
  build(c) {
    const code = this.code(c), F = []; let p2 = 0xFF, i = 1, stepN = 0, isrDone = false, lane = 'main', stack = null;
    F.push({ line: at(code, 'IT0 = 1'), p2, i: 0, lane, stack, ie0: 0, note: '初始化：IT0 = 1 选下降沿触发，EX0 = 1 打开外部中断 0，EA = 1 打开总开关。' });
    let guard = 0;
    while (stepN < 16 && guard++ < 60) {
      const lines = [at(code, 'for (i = 1'), at(code, 'P2 = (P2 & 0x01)'), at(code, 'Delay(200)')];
      for (const ln of lines) {
        stepN++;
        if (ln === lines[1]) p2 = (p2 & 1) | (~(1 << i) & 0xFE) & 255;
        F.push({ line: ln, p2, i, lane: 'main', stack: null, ie0: 0, note: ln === lines[0] ? 'for 循环：i = ' + i + '。' : ln === lines[1] ? '流水灯走到 D' + (i + 1) + '，LED1（第 0 位）保持原样。' : 'Delay(200)：CPU 在空转。' });
        if (stepN === c.at && !isrDone) {
          isrDone = true; const back = ln;
          F.push({ line: ln, p2, i, lane: 'main', stack: null, ie0: 1, edge: true, note: '此刻按下 K3！P3.2 出现下降沿，硬件立刻把 IE0 置 1，申请中断。EA、EX0 都是 1，中断被允许。' });
          F.push({ line: at(code, 'interrupt 0'), p2, i, lane: 'isr', stack: back, ie0: 0, note: 'CPU 执行完当前这条指令，把“回来时要执行的地址”（第 ' + (back + 1) + ' 行这里）压进栈，然后跳到 0 号中断的入口——Int0_ISR。IE0 由硬件自动清零。' });
          p2 ^= 1; F.push({ line: at(code, 'P2_0 = !P2_0'), p2, i, lane: 'isr', stack: back, ie0: 0, note: 'LED1 翻转：现在' + (p2 & 1 ? '灭' : '亮') + '。中断函数只做这一件事。' });
          F.push({ line: at(code, 'P2_0 = !P2_0') + 1, p2, i, lane: 'isr', stack: back, ie0: 0, note: '中断函数结束，执行“中断返回”：从栈里取回刚才保存的地址。' });
          F.push({ line: back, p2, i, lane: 'main', stack: null, ie0: 0, ret: true, note: '回到第 ' + (back + 1) + ' 行，从被打断的地方继续。主程序完全不知道自己被打断过，流水灯接着走。' });
        }
      }
      i = i >= 7 ? 1 : i + 1;
    }
    return F;
  },
  vars: f => [['正在执行', f.lane === 'isr' ? '中断服务函数' : '主程序'], ['IE0', f.ie0], ['栈里的返回地址', f.stack != null ? '第 ' + (f.stack + 1) + ' 行' : '（空）'], ['P2', hex2(f.p2)]],
  doc: { '正在执行': 'CPU 此刻在主程序还是在中断函数里', IE0: '外部中断 0 的请求标志，下降沿时硬件置 1，进入中断时硬件清零', '栈里的返回地址': '响应中断时 CPU 保存的“回来以后从哪继续”', P2: 'LED 的状态：第 0 位是 LED1，其余是流水灯' },
  fig: { title: '主程序与中断', hint: '上面的 8 颗灯：D1 由中断控制，D2～D8 是流水灯。下面两条轨道表示 CPU 此刻在哪里。', draw(f) {
    const p = '<div class="lane"><span class="' + (f.lane === 'main' ? 'on' : '') + '">主程序 main</span><span class="' + (f.lane === 'isr' ? 'on isr' : '') + '">中断 Int0_ISR</span>' + (f.stack != null ? '<span class="stk">栈：返回第 ' + (f.stack + 1) + ' 行</span>' : '') + (f.edge ? '<span class="edge">K3 下降沿 → IE0 = 1</span>' : '') + '</div>';
    return p + ledRow(f.p2, { flow: false, hot: f.lane === 'isr' ? 0 : undefined });
  } }
});

/* ---------- 第 8 课：定时器 ---------- */
D.push({
  id: 'timer', stage: 7, tab: '定时器计数与溢出', title: '从初值数到 65536', cfg: { ms: 1, xtal: 11.0592 },
  ctl: [{ k: 'ms', label: '定时时间', min: 1, max: 70, fmt: v => v + ' ms' }, { k: 'xtal', label: '晶振', type: 'select', num: true, opts: [[11.0592, '11.0592 MHz'], [12, '12 MHz']] }],
  prob: { d: '定时器 0 设成模式 1（16 位）。它从初值开始，每个机器周期加 1，数到 65535 再加 1 时溢出，TF0 置 1 并进入中断。中断里重装初值，再让 count 加 1，数到 500 次翻转一次 LED。改变定时时间和晶振，看初值怎么算。', look: '上面的长条是 16 位计数器：灰色部分是“跳过不数”的（初值之前），彩色部分是真正要数的次数。下面是 TH0 和 TL0 两个字节：TL0 每满 256 就向 TH0 进 1。' },
  code(c) { const n = Math.round(c.ms * 1000 / (12 / c.xtal)), iv = 65536 - n; return ['void Timer0_Init(void)', '{', '    TMOD &= 0xF0;', '    TMOD |= 0x01;           // 模式 1：16 位', '    TH0 = ' + hex2(iv >> 8) + ';             // 初值 ' + hex4(iv), '    TL0 = ' + hex2(iv) + ';', '    ET0 = 1; EA = 1;', '    TR0 = 1;                // 开始计数', '}', '', 'void Timer0_ISR(void) interrupt 1', '{', '    TH0 = ' + hex2(iv >> 8) + '; TL0 = ' + hex2(iv) + ';  // 重装', '    count++;', '    if (count >= 500) { count = 0; P2_0 = !P2_0; }', '}']; },
  build(c) {
    const code = this.code(c), cyc = 12 / c.xtal, n = Math.round(c.ms * 1000 / cyc), iv = 65536 - n, F = [];
    const base = { n, iv, cyc };
    if (n > 65536) return [Object.assign({ line: 0, cnt: 0, count: 0, note: '定时 ' + c.ms + ' ms 需要数 ' + n + ' 次，超过了 16 位计数器的 65536，一次溢出做不到。改小定时时间，或者在中断里多数几次。' }, base)];
    F.push(Object.assign({ line: at(code, 'TMOD |= 0x01'), cnt: 0, count: 0, note: 'TMOD 低 4 位设为 0001：定时器 0 工作在模式 1，TH0 和 TL0 组成一个 16 位计数器。' }, base));
    F.push(Object.assign({ line: at(code, 'TH0 = '), cnt: iv & 0xFF00, count: 0, note: '要数多少次？' + M$(c.ms + '\\,\\mathrm{ms}\\div' + cyc.toFixed(4) + '\\,\\mu\\mathrm{s}=' + (c.ms * 1000 / cyc).toFixed(1)) + '，取 ' + n + ' 次。初值 ' + M$('=65536-' + n + '=' + iv + '=\\mathrm{' + hex4(iv) + '}') + '。高 8 位 ' + hex2(iv >> 8) + ' 给 TH0。' }, base));
    F.push(Object.assign({ line: at(code, 'TL0 = '), cnt: iv, count: 0, note: '低 8 位 ' + hex2(iv) + ' 给 TL0。现在计数器 = ' + iv + '，离溢出还差 ' + n + '。' }, base));
    F.push(Object.assign({ line: at(code, 'ET0 = 1'), cnt: iv, count: 0, note: '打开定时器 0 的中断（ET0）和总中断（EA）。' }, base));
    F.push(Object.assign({ line: at(code, 'TR0 = 1'), cnt: iv, count: 0, run: true, note: 'TR0 = 1，定时器开始计数。从现在起，它每 ' + cyc.toFixed(3) + ' μs 自己加 1，CPU 可以去做别的事。' }, base));
    const snaps = [Math.min(65535, iv + 255 - (iv & 255)), Math.min(65535, iv + 256 - (iv & 255)), Math.round((iv + 65535) / 2), 65535];
    snaps.forEach((v, k) => F.push(Object.assign({ line: at(code, 'TR0 = 1'), cnt: v, count: 0, run: true, note: k === 0 ? 'TL0 数到 0xFF 了（计数器 = ' + hex4(v) + '）。' : k === 1 ? 'TL0 再加 1 变回 0x00，向 TH0 进 1：TH0 变成 ' + hex2(v >> 8) + '。就像秒针转一圈，分针走一格。' : k === 2 ? '过了一半：已经数了 ' + (v - iv) + ' 次，约 ' + ((v - iv) * cyc / 1000).toFixed(3) + ' ms。' : '数到 65535（0xFFFF）了，再加 1 就要溢出。' }, base)));
    for (let k = 1; k <= 3; k++) {
      F.push(Object.assign({ line: at(code, 'interrupt 1'), cnt: 0, count: k - 1, tf: 1, note: '第 ' + k + ' 次溢出！计数器从 0xFFFF 变成 0x0000，TF0 = 1，CPU 跳进 Timer0_ISR。此时距离上一次刚好 ' + c.ms + ' ms（实际 ' + (n * cyc / 1000).toFixed(4) + ' ms）。' }, base));
      F.push(Object.assign({ line: at(code, '// 重装'), cnt: iv, count: k - 1, note: '模式 1 不会自动重装：马上把初值写回 TH0、TL0，否则下一次要从 0 数满 65536 次。' }, base));
      F.push(Object.assign({ line: at(code, 'count++'), cnt: iv + 3, count: k, note: 'count = ' + k + '。' + (k < 3 ? '中断返回，定时器继续自己数。' : '') }, base));
    }
    F.push(Object.assign({ line: at(code, 'count++'), cnt: iv + 3, count: 499, skip: true, note: '……（中间省略）……第 499 次中断，count = 499，累计 ' + (499 * c.ms) + ' ms。' }, base));
    F.push(Object.assign({ line: at(code, 'if (count >= 500)'), cnt: iv + 3, count: 500, led: true, note: '第 500 次：count 达到 500，清零并翻转 LED1。从启动到现在 ' + (500 * n * cyc / 1e6).toFixed(4) + ' 秒。' }, base));
    return F;
  },
  vars: f => [['计数值', hex4(f.cnt) + ' = ' + f.cnt], ['TH0', hex2(f.cnt >> 8)], ['TL0', hex2(f.cnt)], ['还差', f.cnt ? 65536 - f.cnt : '—'], ['count', f.count]],
  doc: { '计数值': 'TH0 和 TL0 合起来的 16 位数', TH0: '计数值的高 8 位', TL0: '计数值的低 8 位，每个机器周期加 1', '还差': '离溢出（65536）还有多少次', count: '中断里数到第几次，到 500 翻转 LED' },
  fig: { title: '16 位计数器', hint: '整条长度代表 0～65535。初值把前面那段“跳过”，只数后面 n 次就溢出。', draw(f) {
    const W = 540, L = 20, R = W - 20, X = v => L + (R - L) * v / 65536; let s = '';
    s += '<rect class="tbar skip" x="' + L + '" y="20" width="' + (X(f.iv) - L) + '" height="26" rx="3"/><rect class="tbar run" x="' + X(f.iv) + '" y="20" width="' + (R - X(f.iv)) + '" height="26" rx="3"/>';
    if (f.cnt >= f.iv) s += '<rect class="tbar done" x="' + X(f.iv) + '" y="20" width="' + (X(f.cnt) - X(f.iv)) + '" height="26" rx="3"/>';
    s += '<line class="fcursor" x1="' + X(f.cnt) + '" x2="' + X(f.cnt) + '" y1="12" y2="54"/>' + tx(L, 70, '0', 'fl', 'start') + tx(X(f.iv), 70, '初值 ' + f.iv, 'fl') + tx(R, 70, '65536 溢出', 'fl', 'end') + tx((X(f.iv) + R) / 2, 38, '要数 ' + f.n + ' 次', 'fw');
    const byte = (x, label, v) => tx(x, 100, label, 'fpin', 'start') + bin8(v).split('').map((b, k) => '<rect class="bitbox' + (b === '1' ? ' one' : '') + '" x="' + (x + k * 22) + '" y="108" width="20" height="24" rx="2"/>' + tx(x + k * 22 + 10, 125, b, 'fcv')).join('') + tx(x + 180, 125, hex2(v), 'fbest', 'start');
    s += byte(20, 'TH0（高 8 位）', f.cnt >> 8) + byte(280, 'TL0（低 8 位）', f.cnt & 255);
    if (f.tf) s += tx(W / 2, 156, 'TF0 = 1 → 进入中断', 'fwarn');
    s += '<rect class="tbar skip" x="20" y="168" width="500" height="12" rx="3"/><rect class="tbar done" x="20" y="168" width="' + 500 * Math.min(1, f.count / 500) + '" height="12" rx="3"/>' + tx(20, 196, '中断次数 count：' + f.count + ' / 500' + (f.led ? '　→　LED1 翻转！' : ''), 'fl', 'start');
    return SV(W, 204, s);
  } }
});

/* ---------- 第 9 课：PWM ---------- */
D.push({
  id: 'pwm', stage: 8, tab: '软件 PWM', title: '比较 cnt 和 duty', cfg: { duty: 30, breathe: false },
  ctl: [{ k: 'duty', label: '占空比 duty', min: 0, max: 100, step: 5, fmt: v => v + ' %' }, { k: 'breathe', label: '呼吸：每个周期 duty 自动 +20', type: 'toggle' }],
  prob: { d: '定时器 0 每 100 μs 进一次中断。中断里 cnt 从 0 数到 99 再回到 0，一圈 100 次就是一个 10 ms 的 PWM 周期。每次比较：cnt < duty 时 LED1 输出 0（亮），否则输出 1（灭）。', look: '波形图上，低电平（LED 亮）占一个周期的比例就是占空比。右边的圆点是人眼看到的平均亮度。打开“呼吸”后，每过一个周期 duty 变大，低电平越来越宽。' },
  code: () => ['void Timer0_ISR(void) interrupt 1     // 每 100 us 一次', '{', '    static unsigned char cnt = 0;', '    cnt++;', '    if (cnt >= 100) cnt = 0;', '    P2_0 = (cnt < duty) ? 0 : 1;', '}'],
  build(c) {
    const code = this.code(c), F = []; let duty = c.duty;
    const pers = c.breathe ? 4 : 2;
    for (let p = 0; p < pers; p++) {
      const keys = [0, 1, Math.max(0, duty - 1), duty, Math.min(99, duty + 1), 99].filter((v, k, a) => v >= 0 && v < 100 && a.indexOf(v) === k).sort((a, b) => a - b);
      keys.forEach(cnt => {
        const out = cnt < duty ? 0 : 1;
        F.push({ line: at(code, 'cnt++'), cnt, duty, per: p, out, note: (cnt === 0 ? '新的一个周期开始（第 ' + (p + 1) + ' 个）。' : '') + 'cnt = ' + cnt + '。' });
        F.push({ line: at(code, 'P2_0 = (cnt'), cnt, duty, per: p, out, note: cnt + (cnt < duty ? ' < ' : ' ≥ ') + duty + '，P2_0 = ' + out + '，LED1 ' + (out ? '灭' : '亮') + '。' + (cnt === duty && duty > 0 ? '从这一格开始，这个周期剩下的时间都是灭的。' : '') });
      });
      if (c.breathe) duty = Math.min(100, duty + 20);
    }
    F.push({ line: at(code, 'cnt++'), cnt: 0, duty, per: pers, out: duty > 0 ? 0 : 1, done: true, note: '平均下来，LED1 每个周期亮 ' + duty + ' % 的时间。100 Hz 的闪烁人眼分辨不出来，看到的就是 ' + duty + ' % 的亮度。' });
    return F;
  },
  vars: f => [['cnt', f.cnt], ['duty', f.duty], ['P2_0', f.out], ['周期', '第 ' + (f.per + 1) + ' 个']],
  doc: { cnt: '一个 PWM 周期里的第几格（0～99），每 100 μs 加 1', duty: '占空比：前 duty 格输出低电平（亮）', P2_0: 'LED1 引脚，0 亮 1 灭', '周期': '当前是第几个 10 ms 周期' },
  fig: { title: 'P2.0 波形（低电平 = 亮）', hint: '每个周期 10 ms，被分成 100 格。竖线是当前的 cnt。', draw(f, c, F) {
    const per = 10, n = Math.max(...F.map(x => x.per)) + 1, segs = []; let d = c.duty;
    for (let p = 0; p < n; p++) { const dd = c.breathe ? Math.min(100, c.duty + 20 * p) : c.duty; const a = p * per, m = a + per * dd / 100; if (dd > 0) segs.push([a, m, 0]); if (dd < 100) segs.push([m, a + per, 1]); }
    const brightness = f.duty / 100;
    return wave([{ name: 'P2.0', segs, cls: 'hot' }], n * per, { cursor: f.per * per + per * f.cnt / 100, ticks: [...Array(n + 1).keys()].map(k => k * per), unit: 'ms' }) + '<p class="fig-cap">人眼看到的亮度：<span class="glowdot" style="--b:' + brightness.toFixed(2) + '"></span> ' + f.duty + ' %</p>';
  } }
});

/* ---------- 第 10 课：串口帧 ---------- */
D.push({
  id: 'uart', stage: 9, tab: '串口发送一个字节', title: '一个字节变成 10 位', cfg: { ch: 'A', baud: 9600 },
  ctl: [{ k: 'ch', label: '要发送的字符', type: 'text', max: 1 }, { k: 'baud', label: '波特率', type: 'select', num: true, opts: [[2400, '2400'], [4800, '4800'], [9600, '9600'], [19200, '19200（需 SMOD = 1）']] }],
  prob: { d: '写 SBUF 之后，串口硬件自动把这个字节按“起始位 + 8 个数据位（低位在前）+ 停止位”的格式一位一位地从 TXD（P3.1）送出去。全部发完后 TI 置 1，程序清掉 TI，再发下一个。', look: '波形上每一格是一位，宽度 = 1 ÷ 波特率。注意数据位的顺序：先发第 0 位（最低位）。' },
  code(c) { const th = c.baud === 19200 ? 0xFD : 256 - Math.round(11059200 / 12 / 32 / c.baud); return ['void UART_Init(void)', '{', '    SCON = 0x50;            // 模式 1，允许接收', c.baud === 19200 ? '    PCON |= 0x80;           // SMOD = 1，波特率加倍' : '    PCON &= 0x7F;           // SMOD = 0', '    TMOD &= 0x0F; TMOD |= 0x20;', '    TH1 = TL1 = ' + hex2(th) + ';      // ' + c.baud + ' 波特率', '    TR1 = 1;', '}', '', 'void UART_SendByte(unsigned char b)', '{', '    SBUF = b;               // 写进去就开始发送', '    while (TI == 0);        // 等这一帧发完', '    TI = 0;', '}']; },
  build(c) {
    const code = this.code(c), ch = (c.ch || 'A')[0], b = ch.charCodeAt(0) & 255, bitT = 1e6 / c.baud, F = [];
    F.push({ line: at(code, 'SCON = 0x50'), k: -1, b, note: 'SCON = 0x50：串口模式 1（10 位一帧，波特率由定时器 1 决定），REN = 1 允许接收。' });
    F.push({ line: at(code, 'TH1 = TL1'), k: -1, b, note: '定时器 1 模式 2，初值 ' + code[at(code, 'TH1 = TL1')].match(/0x\w+/)[0] + '：' + M$('11\\,059\\,200\\div12\\div32\\div(256-' + (256 - (c.baud === 19200 ? 3 : Math.round(11059200 / 384 / c.baud))) + ')' + (c.baud === 19200 ? '\\times2' : '') + '=' + c.baud) + (c.baud === 19200 ? '（×2 来自 SMOD）' : '') + '。每一位持续 ' + M$(bitT.toFixed(1) + '\\,\\mu\\mathrm{s}') + '。' });
    F.push({ line: at(code, 'SBUF = b'), k: -1, b, note: "SBUF = '" + ch + "'：ASCII 码 " + b + ' = ' + hex2(b) + ' = ' + binSp(b) + '。写进 SBUF 的瞬间，硬件开始发送。' });
    F.push({ line: at(code, 'while (TI'), k: 0, b, note: '第 1 位：起始位，TXD 从空闲的 1 拉低到 0。接收方看到这个下降沿就开始计时。' });
    for (let k = 1; k <= 8; k++) F.push({ line: at(code, 'while (TI'), k, b, note: '第 ' + (k + 1) + ' 位：数据位 D' + (k - 1) + ' = ' + ((b >> (k - 1)) & 1) + '。' + (k === 1 ? '先发最低位。' : k === 8 ? '最高位最后发。' : '') });
    F.push({ line: at(code, 'while (TI'), k: 9, b, note: '第 10 位：停止位，TXD 回到 1。整帧用时 ' + M$('10\\times' + bitT.toFixed(1) + '\\,\\mu\\mathrm{s}=' + (bitT * 10 / 1000).toFixed(2) + '\\,\\mathrm{ms}') + '。' });
    F.push({ line: at(code, 'TI = 0'), k: 10, b, ti: 1, note: '发完了，硬件把 TI 置 1，while 退出。软件把 TI 清零，下一个字节才能接着发。' });
    return F;
  },
  vars: f => [['b', hex2(f.b) + ' = ' + binSp(f.b)], ['正在发第几位', f.k < 0 ? '—' : f.k === 0 ? '起始位' : f.k <= 8 ? 'D' + (f.k - 1) : f.k === 9 ? '停止位' : '完成'], ['TI', f.ti ? 1 : 0]],
  doc: { b: '要发送的字节（字符的 ASCII 码）', '正在发第几位': '当前 TXD 线上正在输出的是哪一位', TI: '发送完成标志，一帧发完后硬件置 1，需要软件清零' },
  fig: { title: 'TXD（P3.1）上的波形', hint: '空闲时是高电平。每一格宽度相同 = 1 ÷ 波特率；数据位从 D0（最低位）开始。', draw(f, c) {
    const b = f.b, bits = [0, ...[...Array(8).keys()].map(k => (b >> k) & 1), 1], segs = [[0, 1, 1]];
    const upto = f.k < 0 ? -1 : Math.min(9, f.k);
    bits.forEach((v, k) => { if (k <= upto) segs.push([1 + k, 2 + k, v]); });
    segs.push([1 + upto + 1, 12, 1]);
    const marks = bits.map((v, k) => ({ a: 1 + k, b: 2 + k, t: k === 0 ? '起始' : k === 9 ? '停止' : 'D' + (k - 1), cls: k === f.k ? 'cur' : k <= upto ? 'seen' : '' }));
    const bitT = 1e6 / c.baud;
    return wave([{ name: 'TXD', segs, marks, cls: 'hot' }], 12, { cursor: f.k >= 0 && f.k <= 9 ? 1.5 + f.k : null, ticks: [1, 3, 5, 7, 9, 11], unit: '' }) + '<p class="fig-cap mono">位：' + bits.map((v, k) => k <= upto ? v : '·').join(' ') + '　·　每位 ' + bitT.toFixed(1) + ' μs</p>';
  } }
});

/* ---------- 第 11 课：I2C 写一个字节 ---------- */
D.push({
  id: 'i2c', stage: 10, tab: 'I2C 写 AT24C02', title: '起始 → 地址 → 数据 → 停止', cfg: { addr: 0, dat: 0x5A },
  ctl: [{ k: 'addr', label: '存储地址', min: 0, max: 255, fmt: hex2 }, { k: 'dat', label: '要写的数据', min: 0, max: 255, fmt: hex2 }],
  prob: { d: '往 AT24C02 的某个地址写一个字节：起始条件 → 器件地址 0xA0 → 应答 → 存储地址 → 应答 → 数据 → 应答 → 停止条件。每一位都是“SCL 低时放好 SDA，SCL 拉高让对方读”。', look: 'SDA 波形上，红色段是单片机在控制，青色段是 AT24C02 在控制（应答）。注意起始和停止：它们是 SCL 为高时 SDA 发生变化。', hw: 'SCL = P2.1，SDA = P2.0，两根线都有上拉电阻' },
  code: () => ['void AT24C02_WriteByte(unsigned char addr, unsigned char dat)', '{', '    I2C_Start();', '    I2C_SendByte(0xA0);     // 器件地址 + 写', '    I2C_ReceiveAck();', '    I2C_SendByte(addr);', '    I2C_ReceiveAck();', '    I2C_SendByte(dat);', '    I2C_ReceiveAck();', '    I2C_Stop();', '}'],
  build(c) {
    const code = this.code(c), F = [], seq = [];
    seq.push({ kind: 'start', line: at(code, 'I2C_Start') });
    const byte = (v, ln, name) => { for (let k = 7; k >= 0; k--) seq.push({ kind: 'bit', v: (v >> k) & 1, line: ln, name, k, byte: v }); };
    byte(0xA0, at(code, 'SendByte(0xA0'), '器件地址'); seq.push({ kind: 'ack', line: at(code, 'I2C_ReceiveAck();'), name: '器件地址' });
    byte(c.addr, at(code, 'SendByte(addr'), '存储地址'); seq.push({ kind: 'ack', line: at(code, 'SendByte(addr') + 1, name: '存储地址' });
    byte(c.dat, at(code, 'SendByte(dat'), '数据'); seq.push({ kind: 'ack', line: at(code, 'SendByte(dat') + 1, name: '数据' });
    seq.push({ kind: 'stop', line: at(code, 'I2C_Stop') });
    seq.forEach((s, i) => {
      const note = s.kind === 'start' ? '起始条件：SCL 保持高电平时，SDA 从高拉低。总线上所有器件都知道“要开始通信了”。'
        : s.kind === 'stop' ? '停止条件：SCL 为高时，SDA 从低拉高。AT24C02 收到停止后才开始真正写入（约 5 ms）。'
        : s.kind === 'ack' ? '第 9 个时钟：单片机释放 SDA，AT24C02 把它拉低，表示“' + s.name + '收到了”（应答 ACK = 0）。'
        : s.name + ' ' + hex2(s.byte) + ' 的第 ' + s.k + ' 位 = ' + s.v + (s.k === 7 ? '（先发最高位）' : '') + (s.name === '器件地址' && s.k === 0 ? '。最低位 0 表示“写”。' : '。');
      F.push({ line: s.line, i, seq, note });
    });
    return F;
  },
  vars: f => { const s = f.seq[f.i]; return [['阶段', s.kind === 'start' ? '起始' : s.kind === 'stop' ? '停止' : s.kind === 'ack' ? s.name + '的应答' : s.name], ['SDA 由谁控制', s.kind === 'ack' ? 'AT24C02' : '单片机'], ['这一位', s.kind === 'bit' ? s.v : s.kind === 'ack' ? '0（ACK）' : '—']]; },
  doc: { '阶段': '正在发送的是哪一部分', 'SDA 由谁控制': '应答位由从机控制，其余由主机控制', '这一位': 'SDA 在这个时钟里的值' },
  fig: { title: 'SCL 与 SDA', hint: '每个时钟周期分两半：前半 SCL 低、准备数据；后半 SCL 高、对方读取。红色是主机驱动，青色是从机应答。', draw(f) {
    const seq = f.seq, n = f.i + 1, scl = [], sda = []; let t = 0;
    const marks = [];
    seq.slice(0, n).forEach((s, k) => {
      if (s.kind === 'start') { scl.push([t, t + 1, 1]); sda.push([t, t + 0.5, 1], [t + 0.5, t + 1, 0]); marks.push({ a: t, b: t + 1, t: 'S', cls: 'seen' }); }
      else if (s.kind === 'stop') { scl.push([t, t + 0.4, 0], [t + 0.4, t + 1, 1]); sda.push([t, t + 0.6, 0], [t + 0.6, t + 1, 1]); marks.push({ a: t, b: t + 1, t: 'P', cls: 'seen' }); }
      else { const v = s.kind === 'ack' ? 0 : s.v; scl.push([t, t + 0.5, 0], [t + 0.5, t + 1, 1]); sda.push([t, t + 1, v]); marks.push({ a: t, b: t + 1, t: s.kind === 'ack' ? 'A' : String(v), cls: s.kind === 'ack' ? 'ack' : k === f.i ? 'cur' : '' }); }
      t += 1;
    });
    scl.push([t, t + 0.01, 1]);
    return wave([{ name: 'SCL', segs: scl }, { name: 'SDA', segs: sda, marks, cls: 'hot' }], Math.max(n + 1, 12), { w: Math.max(560, n * 18 + 100) }) + '<p class="fig-cap">S = 起始　P = 停止　A = 应答（从机拉低）　·　已发送 ' + n + ' / ' + seq.length + ' 个时钟</p>';
  } }
});

/* ---------- 第 12 课：时间片 ---------- */
D.push({
  id: 'watch', stage: 11, tab: '1 ms 节拍的时间片', title: '谁在第几个节拍执行', cfg: { press: 23 },
  ctl: [{ k: 'press', label: 'K1 在第几 ms 松手', min: 5, max: 39 }],
  prob: { d: '定时器每 1 ms 中断一次。中断里用三个计数变量分频：每 2 ms 扫一位数码管，每 10 ms 让秒表加 0.01 秒，每 20 ms 检查一次按键。主循环只处理按键事件。', look: '时间线的每一格是 1 ms。三条轨道上的方块表示这个任务在这一毫秒被执行了。按键在某一刻松手，要等到下一个 20 ms 的节拍才会被发现。' },
  code: () => ['void Timer0_ISR(void) interrupt 1   // 每 1 ms', '{', '    TH0 = 0xFC; TL0 = 0x66;', '    if (++t2 >= 2)   { t2 = 0;  Nixie_Loop(); }', '    if (++t10 >= 10) { t10 = 0; Watch_Loop(); }', '    if (++t20 >= 20) { t20 = 0; Key_Loop(); }', '}', '', 'void main(void)', '{', '    while (1)', '    {', '        k = Key();', '        if (k == 1) Running = !Running;', '        /* 填显示缓冲区 */', '    }', '}'],
  build(c) {
    const code = this.code(c), F = []; let cs = 0, running = 0, pos = 0, keySeen = null;
    for (let ms = 1; ms <= 40; ms++) {
      const tasks = []; if (ms % 2 === 0) { tasks.push('nixie'); pos = pos % 8 + 1; } if (ms % 10 === 0) { tasks.push('watch'); if (running) cs++; } if (ms % 20 === 0) tasks.push('key');
      const pressed = ms <= c.press;
      let note = '第 ' + ms + ' ms：中断。' + (tasks.length ? '这一拍执行：' + tasks.map(t => ({ nixie: '扫第 ' + pos + ' 位数码管', watch: '秒表' + (running ? '加 0.01 s' : '（暂停中，不加）'), key: '检查按键' }[t])).join('、') + '。' : '这一拍什么任务都不到期，只重装初值就返回。');
      let line = at(code, 'TH0 = 0xFC');
      if (tasks.includes('key')) { line = at(code, 'Key_Loop'); if (!pressed && keySeen === null && ms > c.press) { keySeen = ms; note += ' 上一次检查时 K1 按着，这一次松开了——记下“K1 按了一次”。'; } else note += pressed ? ' K1 还按着。' : ''; }
      else if (tasks.includes('watch')) line = at(code, 'Watch_Loop'); else if (tasks.includes('nixie')) line = at(code, 'Nixie_Loop');
      F.push({ line, ms, tasks, pos, cs, running, keySeen, note });
      if (keySeen === ms) { running = 1; F.push({ line: at(code, 'Running = !Running'), ms, tasks: [], pos, cs, running, keySeen, main: true, note: '中断返回后，主循环的 Key() 取到了 1：Running 变成 1，秒表开始走。从松手（第 ' + c.press + ' ms）到被发现，延迟了 ' + (ms - c.press) + ' ms，人感觉不到。' }); }
    }
    return F;
  },
  vars: f => [['ms', f.ms], ['Running', f.running], ['秒表', '00-00-' + String(f.cs).padStart(2, '0')], ['正在扫第几位', f.pos || '—']],
  doc: { ms: '从开始算起的第几个 1 ms 中断', Running: '秒表是否在走', '秒表': '分-秒-百分秒', '正在扫第几位': 'Nixie_Loop 每次只扫一位，这是它最近扫的那一位' },
  fig: { title: '40 ms 的时间线', hint: '每一列是一次 1 ms 中断。方块表示这个任务在这一拍执行了。', draw(f, c) {
    const W = 560, L = 84, cw = (W - L - 10) / 40; let s = '';
    const lanes = [['nixie', '扫数码管 /2ms'], ['watch', '秒表 /10ms'], ['key', '按键 /20ms']];
    lanes.forEach(([k, name], r) => { const y = 14 + r * 30; s += tx(L - 6, y + 14, name, 'fl', 'end'); for (let ms = 1; ms <= 40; ms++) { const due = k === 'nixie' ? ms % 2 === 0 : k === 'watch' ? ms % 10 === 0 : ms % 20 === 0; if (!due) continue; s += '<rect class="tslot ' + k + (ms <= f.ms ? ' done' : '') + (ms === f.ms ? ' cur' : '') + '" x="' + (L + (ms - 1) * cw + 1) + '" y="' + y + '" width="' + (cw - 2) + '" height="20" rx="2"/>'; } });
    const yk = 110; s += tx(L - 6, yk + 12, 'K1', 'fl', 'end') + '<rect class="tbar run" x="' + L + '" y="' + yk + '" width="' + (c.press * cw) + '" height="14" rx="2"/>' + tx(L + c.press * cw, yk + 30, '松手', 'fl');
    s += '<line class="fcursor" x1="' + (L + (f.ms - 0.5) * cw) + '" x2="' + (L + (f.ms - 0.5) * cw) + '" y1="6" y2="134"/>';
    [10, 20, 30, 40].forEach(ms => { s += tx(L + (ms - 0.5) * cw, 150, ms + ' ms', 'fl'); });
    return SV(W, 158, s);
  } }
});

/* ---------- 首页小动画：流水灯 ---------- */
root.MCU_HERO = function (box, cap, active) {
  let i = 0; const draw = () => { const v = ~(1 << i) & 255; box.innerHTML = ledRow(v, { flow: true }); cap.textContent = 'P2 = ~(0x01 << ' + i + ') = ' + hex2(v) + '　→　D' + (i + 1) + ' 亮'; };
  draw(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i = (i + 1) % 8; draw(); }, 600);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
