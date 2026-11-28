/* IKT · STM32 实验台演示库（原创）。结构同 c51-demos.js：
   { id, stage, tab, title, cfg, ctl, prob, code(cfg), build(cfg)→frames, vars, doc, fig{title,hint,draw} } */
(function (root) {
'use strict';
const M$ = t => '$' + t + '$';   /* 说明文字里的算式用 LaTeX，页面上由 KaTeX 排版 */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const hex2 = v => '0x' + (v & 255).toString(16).toUpperCase().padStart(2, '0');
const hex = (v, n) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(n || 8, '0');
const at = (lines, s) => { const i = lines.findIndex(l => l.includes(s)); if (i < 0) throw new Error('找不到代码行：' + s); return i; };
const MHz = v => (Math.round(v * 1000) / 1000) + ' MHz';
const ARW = '<defs><marker id="ar2" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker><marker id="ag2" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8a7a52"/></marker></defs>';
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
  (o.ticks || []).forEach(t => { s += tx(X(t), H - 6, (o.fmt ? o.fmt(t) : t) + (o.unit || ''), 'fl'); });
  return SV(W, H, s);
}
const D = [];

/* ---------- 第 1 课：CubeMX 生成的 main() ---------- */
D.push({
  id: 'boot32', stage: 0, tab: 'main() 的初始化顺序', title: '上电后 main 做了什么', cfg: {},
  prob: { d: 'CubeMX 生成的 main() 在进入 while(1) 之前，按固定顺序做三件事：初始化 HAL 库（顺带把 SysTick 设成 1 ms）、配置时钟树（从内部 8 MHz 切到 72 MHz）、初始化用到的外设（这里是 PC13）。单步看每一句之后，芯片内部哪些东西被“打开”了。', look: '右侧方框里灰色表示没有时钟、还不能用；亮起来表示已经工作。注意 GPIOC 是在 MX_GPIO_Init 里才被打开时钟的。' },
  code: () => ['int main(void)', '{', '  HAL_Init();', '  SystemClock_Config();', '  MX_GPIO_Init();', '', '  /* USER CODE BEGIN 2 */', '  /* USER CODE END 2 */', '', '  while (1)', '  {', '    HAL_GPIO_TogglePin(LED_GPIO_Port, LED_Pin);', '    HAL_Delay(500);', '  }', '}'],
  build() {
    const c = this.code(), F = [];
    F.push({ line: 0, sys: 8, src: 'HSI', tick: 0, gpio: 0, led: 1, ms: 0, note: '复位后，芯片默认用内部 8 MHz 的 HSI 当系统时钟，所有外设的时钟都是关着的。' });
    F.push({ line: at(c, 'HAL_Init'), sys: 8, src: 'HSI', tick: 1, gpio: 0, led: 1, ms: 0, note: 'HAL_Init：设置中断优先级分组，并把 SysTick 设成每 1 ms 中断一次。从这一刻起 HAL_GetTick 开始计数。' });
    F.push({ line: at(c, 'SystemClock_Config'), sys: 72, src: 'HSE×9', tick: 1, gpio: 0, led: 1, ms: 2, note: 'SystemClock_Config：打开外部 8 MHz 晶振，等它稳定后用 PLL 倍频 9 倍，把系统时钟切换到 72 MHz；APB1 = 36 MHz，APB2 = 72 MHz。SysTick 按新频率重新设置，仍然是 1 ms。' });
    F.push({ line: at(c, 'MX_GPIO_Init'), sys: 72, src: 'HSE×9', tick: 1, gpio: 1, led: 1, ms: 2, note: 'MX_GPIO_Init：先打开 GPIOC 的时钟，再把 PC13 设成推挽输出，初始电平按 CubeMX 里的设置（这里是高电平，LED 灭）。' });
    let led = 1, ms = 2;
    for (let k = 0; k < 4; k++) {
      led = 1 - led; F.push({ line: at(c, 'TogglePin'), sys: 72, src: 'HSE×9', tick: 1, gpio: 1, led, ms, note: '翻转 PC13：LED ' + (led ? '灭' : '亮') + '。' });
      ms += 500; F.push({ line: at(c, 'HAL_Delay'), sys: 72, src: 'HSE×9', tick: 1, gpio: 1, led, ms, note: 'HAL_Delay(500)：等 SysTick 数过 500 次 1 ms 中断。现在 HAL_GetTick() ≈ ' + ms + '。' });
    }
    return F;
  },
  vars: f => [['SYSCLK', f.sys + ' MHz'], ['时钟源', f.src], ['HAL_GetTick()', f.tick ? f.ms : '—'], ['PC13', f.gpio ? (f.led ? '1（灭）' : '0（亮）') : '未初始化']],
  doc: { SYSCLK: '系统时钟频率，CPU 每秒执行的时钟周期数', '时钟源': '系统时钟来自哪里：内部 HSI 还是外部晶振经 PLL 倍频', 'HAL_GetTick()': '上电后经过的毫秒数，由 SysTick 中断累加', PC13: '板载 LED 引脚的电平' },
  fig: { title: '芯片内部：谁已经开始工作', hint: '灰色：没有时钟或还没配置；彩色：已经在工作。', draw(f) {
    let s = '';
    const box = (x, y, w, t1, t2, on, cls) => '<g class="mblk' + (on ? ' on' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="52" rx="6"/>' + tx(x + w / 2, y + 22, t1, 'fst1') + tx(x + w / 2, y + 40, t2, 'fst2') + '</g>';
    s += box(10, 14, 160, 'Cortex-M3 内核', f.sys + ' MHz', true) + box(190, 14, 160, 'SysTick', f.tick ? '每 1 ms 中断' : '未启动', f.tick) + box(370, 14, 160, '时钟源', f.src, f.sys > 8);
    s += box(10, 92, 160, 'APB2 总线', f.sys > 8 ? '72 MHz' : '8 MHz', true) + box(190, 92, 160, 'GPIOC', f.gpio ? '时钟已开 · PC13 输出' : '时钟关闭', f.gpio) + box(370, 92, 160, '板载 LED', f.gpio ? (f.led ? '灭' : '亮') : '—', f.gpio && !f.led);
    s += '<path class="fpath' + (f.gpio ? ' on' : '') + '" d="M170 118 H190"/><path class="fpath' + (f.gpio ? ' on' : '') + '" d="M350 118 H370"/>';
    return SV(540, 160, s);
  } }
});

/* ---------- 第 2 课：推挽与开漏 ---------- */
D.push({
  id: 'gpio', stage: 1, tab: '推挽 / 开漏', title: '输出级的两个开关管', cfg: { mode: 'pp', pull: true },
  ctl: [{ k: 'mode', label: '输出模式', type: 'select', opts: [['pp', '推挽输出 GPIO_MODE_OUTPUT_PP'], ['od', '开漏输出 GPIO_MODE_OUTPUT_OD']] }, { k: 'pull', label: '引脚外接上拉电阻（4.7 kΩ 到 3.3 V）', type: 'toggle' }],
  prob: { d: 'GPIO 的输出级有上下两个开关管。推挽输出时两个管轮流导通；开漏输出时上管永远不用，输出 1 等于“松手”，引脚电平交给外部上拉电阻决定。程序依次输出 1、0、1，看两种模式下引脚上的电压。', look: '图里导通的管子是实心的。开漏模式下关掉“外接上拉”，再看输出 1 时引脚是什么状态。', hw: 'PA0 → 外部电路（上拉电阻可选）' },
  code: c => ['// CubeMX：PA0 设为 ' + (c.mode === 'pp' ? 'GPIO_Output，Push Pull' : 'GPIO_Output，Open Drain'), 'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_SET);', 'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_RESET);', 'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_SET);'],
  build(c) {
    const F = [], v = [1, 0, 1];
    F.push({ line: 0, out: null, bsrr: null, note: c.mode === 'pp' ? '推挽输出：上管（P-MOS）接 3.3 V，下管（N-MOS）接地，两个都会用到。' : '开漏输出：只有下管工作，上管始终关断。' });
    v.forEach((b, k) => {
      const bsrr = b ? 1 : 1 << 16;
      let pin, note;
      if (c.mode === 'pp') { pin = b ? '3.3 V' : '0 V'; note = b ? '输出 1：上管导通、下管关断，引脚被“推”到 3.3 V。BSRR 写入 ' + hex(bsrr) + '（第 0 位，置位）。' : '输出 0：下管导通、上管关断，引脚被“拉”到地。BSRR 写入 ' + hex(bsrr) + '（第 16 位，复位）。'; }
      else { pin = b ? (c.pull ? '3.3 V（靠上拉）' : '悬空（高阻）') : '0 V'; note = b ? '输出 1：下管关断，引脚和内部断开（高阻态）。' + (c.pull ? '外部上拉电阻把它拉到 3.3 V。' : '没有上拉，引脚是悬空的，电平不确定——用万用表量可能是任何值。') : '输出 0：下管导通，引脚接地。开漏也能输出强低电平。'; }
      F.push({ line: 1 + k, out: b, bsrr, pin, note });
    });
    return F;
  },
  vars: (f, c) => [['写入的值', f.out == null ? '—' : f.out], ['BSRR', f.bsrr == null ? '—' : hex(f.bsrr)], ['上管', f.out == null ? '—' : c.mode === 'pp' && f.out ? '导通' : '关断'], ['下管', f.out == null ? '—' : f.out === 0 ? '导通' : '关断'], ['引脚电压', f.pin || '—']],
  doc: { '写入的值': 'HAL_GPIO_WritePin 的第三个参数：SET = 1，RESET = 0', BSRR: '实际写进置位/复位寄存器的值：低 16 位置位，高 16 位复位', '上管': 'P-MOS，导通时把引脚接到 3.3 V（开漏模式下永远关断）', '下管': 'N-MOS，导通时把引脚接到地', '引脚电压': '引脚上实际的电平' },
  fig: { title: 'GPIO 输出级', hint: '实心的开关管表示导通。红色箭头是电流方向。', draw(f, c) {
    let s = ARW; const pOn = c.mode === 'pp' && f.out === 1, nOn = f.out === 0;
    s += tx(110, 18, '3.3 V', 'fpin') + '<line class="mrail" x1="60" x2="160" y1="24" y2="24"/>' + tx(110, 232, 'GND', 'fpin') + '<line class="mwire" x1="60" x2="160" y1="214" y2="214"/>';
    s += '<line class="mwire" x1="110" x2="110" y1="24" y2="56"/><rect class="creg' + (pOn ? ' on' : '') + '" x="86" y="56" width="48" height="34" rx="4"' + (c.mode === 'od' ? ' style="opacity:.35"' : '') + '/>' + tx(110, 78, 'P-MOS', pOn ? 'fpin fon' : 'fpin');
    s += '<line class="mwire" x1="110" x2="110" y1="90" y2="148"/><rect class="creg' + (nOn ? ' on' : '') + '" x="86" y="148" width="48" height="34" rx="4"/>' + tx(110, 170, 'N-MOS', nOn ? 'fpin fon' : 'fpin') + '<line class="mwire" x1="110" x2="110" y1="182" y2="214"/>';
    s += '<line class="mwire" x1="110" x2="300" y1="119" y2="119"/><circle cx="300" cy="119" r="7" class="mres"/>' + tx(300, 146, 'PA0', 'fpin') + tx(300, 166, f.pin || '', 'fbest');
    if (c.mode === 'od' && c.pull) s += '<line class="mrail" x1="380" x2="440" y1="24" y2="24"/>' + tx(410, 18, '3.3 V', 'fpin') + '<rect class="mres" x="403" y="34" width="14" height="44" rx="2"/>' + tx(450, 60, '上拉 4.7k', 'fl', 'start') + '<path class="mwire" d="M410 24 V34 M410 78 V119 H307" fill="none"/>';
    if (pOn) s += '<path class="mcur" d="M124 30 V110 H280" marker-end="url(#ar2)" fill="none"/>';
    if (nOn) s += '<path class="mcur" d="M280 128 H124 V206" marker-end="url(#ar2)" fill="none"/>';
    if (c.mode === 'od' && c.pull && f.out === 1) s += '<path class="mcur" d="M418 30 V112 H310" marker-end="url(#ar2)" fill="none"/>';
    s += '<rect class="mblk" x="40" y="40" width="0" height="0"/>' + tx(20, 240, c.mode === 'pp' ? '推挽：高低电平都由芯片“主动”输出' : '开漏：芯片只会“拉低”，高电平靠外部上拉', 'fl', 'start');
    return SV(540, 250, s);
  } }
});

/* ---------- 第 3 课：输入模式 ---------- */
D.push({
  id: 'input', stage: 2, tab: '浮空 / 上拉 / 下拉', title: '按键没按时读到什么', cfg: { pull: 'up' },
  ctl: [{ k: 'pull', label: '输入模式（按键另一端接 GND）', type: 'select', opts: [['up', '上拉 GPIO_PULLUP'], ['down', '下拉 GPIO_PULLDOWN'], ['none', '浮空 GPIO_NOPULL']] }],
  prob: { d: '按键一端接 PB1、一端接 GND。程序每隔一段时间用 HAL_GPIO_ReadPin 读一次 PB1：先没按、再按住、再松开。切换输入模式，看哪种模式下“按下”和“没按”能被可靠地区分。', look: '“没按”时引脚上只连着内部电阻：上拉时被拉到 1，下拉时被拉到 0，浮空时什么都没连，读到的值会乱跳。', hw: 'KEY1：PB1 —— 按键 —— GND' },
  code: c => ['// CubeMX：PB1 = GPIO_Input，Pull = ' + ({ up: 'Pull-up', down: 'Pull-down', none: 'No pull-up and no pull-down' })[c.pull], 'while (1)', '{', '  s = HAL_GPIO_ReadPin(KEY1_GPIO_Port, KEY1_Pin);', '  HAL_Delay(100);', '}'],
  build(c) {
    const F = [], seq = [0, 0, 0, 1, 1, 1, 0, 0, 0], rnd = [1, 0, 1, 1, 0, 0, 1, 0, 1];
    seq.forEach((pr, k) => {
      let v, why;
      if (pr) { v = 0; why = '按下：引脚经按键直接接地，读到 0。' + (c.pull === 'down' ? '可是没按的时候也是 0——按与不按分不出来！' : ''); }
      else if (c.pull === 'up') { v = 1; why = '没按：内部上拉电阻把引脚拉到 3.3 V，读到 1。'; }
      else if (c.pull === 'down') { v = 0; why = '没按：内部下拉电阻把引脚拉到地，读到 0。'; }
      else { v = rnd[k]; why = '没按：引脚悬空，像一根天线，受周围干扰随机读到 ' + v + '。'; }
      F.push({ line: 3, pr, v, k, note: (k === 3 ? '此刻按下了 KEY1。' : k === 6 ? '此刻松开了。' : '') + why });
      F.push({ line: 4, pr, v, k, note: '等 100 ms 再读下一次。' });
    });
    return F;
  },
  vars: f => [['按键', f.pr ? '按下' : '没按'], ['s', f.v + (f.v ? '（GPIO_PIN_SET）' : '（GPIO_PIN_RESET）')], ['第几次读', f.k + 1]],
  doc: { '按键': '此刻按键的真实状态', s: 'HAL_GPIO_ReadPin 读到的电平', '第几次读': '主循环第几次读取引脚' },
  fig: { title: '内部电阻与读到的值', hint: '上方是引脚内部的电阻接法；下方是每一次读取的结果，竖线是当前这一次。', draw(f, c, F) {
    let s = '';
    s += '<line class="mrail" x1="30" x2="150" y1="20" y2="20"/>' + tx(90, 14, '3.3 V', 'fpin');
    if (c.pull === 'up') s += '<rect class="mres" x="83" y="28" width="14" height="40" rx="2"/>' + tx(108, 52, '上拉 ~40k', 'fl', 'start') + '<line class="mwire" x1="90" x2="90" y1="20" y2="28"/><line class="mwire" x1="90" x2="90" y1="68" y2="96"/>';
    if (c.pull === 'down') s += '<rect class="mres" x="83" y="124" width="14" height="40" rx="2"/>' + tx(108, 148, '下拉 ~40k', 'fl', 'start') + '<line class="mwire" x1="90" x2="90" y1="96" y2="124"/><line class="mwire" x1="90" x2="90" y1="164" y2="186"/>';
    s += '<circle cx="90" cy="96" r="6" class="mres"/>' + tx(66, 100, 'PB1', 'fpin', 'end') + '<line class="mwire" x1="96" x2="200" y1="96" y2="96"/>';
    s += '<line class="mwire" x1="200" x2="' + (f.pr ? 236 : 230) + '" y1="96" y2="' + (f.pr ? 96 : 80) + '"/><line class="mwire" x1="240" x2="280" y1="96" y2="96"/><line class="mwire" x1="280" x2="280" y1="96" y2="186"/>' + tx(220, 72, f.pr ? '按下' : '松开', 'fl');
    s += '<line class="mwire" x1="30" x2="300" y1="186" y2="186"/>' + tx(290, 200, 'GND', 'fpin');
    const fi = F.indexOf(f), reads = F.filter((x, i) => i % 2 === 0 && i <= fi);
    reads.forEach((r, k) => { s += '<rect class="bitbox' + (r.v ? ' one' : '') + '" x="' + (340 + k * 22) + '" y="80" width="20" height="28" rx="2"/>' + tx(351 + k * 22, 99, r.v, 'fcv') + (r.pr ? tx(351 + k * 22, 126, '按', 'fl') : ''); });
    s += tx(340, 66, '每次读到的值', 'fl', 'start');
    return SV(560, 210, s);
  } }
});

/* ---------- 第 4 课：时钟树计算器 ---------- */
D.push({
  id: 'clocktree', stage: 3, tab: '时钟树计算', title: '从 8 MHz 到各条总线', cfg: { src: 'hse', mul: 9, ahb: 1, apb1: 2, apb2: 1, adc: 6 },
  ctl: [{ k: 'src', label: 'PLL 输入', type: 'select', opts: [['hse', 'HSE 8 MHz'], ['hsi', 'HSI/2 = 4 MHz']] }, { k: 'mul', label: 'PLL 倍频 PLLMUL', min: 2, max: 16, fmt: v => '×' + v }, { k: 'ahb', label: 'AHB 分频', type: 'select', num: true, opts: [[1, '/1'], [2, '/2'], [4, '/4']] }, { k: 'apb1', label: 'APB1 分频', type: 'select', num: true, opts: [[1, '/1'], [2, '/2'], [4, '/4']] }, { k: 'apb2', label: 'APB2 分频', type: 'select', num: true, opts: [[1, '/1'], [2, '/2']] }, { k: 'adc', label: 'ADC 分频', type: 'select', num: true, opts: [[2, '/2'], [4, '/4'], [6, '/6'], [8, '/8']] }],
  prob: { d: '沿着时钟树从时钟源走到每一条总线，算出每一级的频率。改上面的倍频和分频，看哪一路超过了上限（会变红）：$f_{\\mathrm{SYSCLK}}\\le72\\,\\mathrm{MHz}$，$f_{\\mathrm{APB1}}\\le36\\,\\mathrm{MHz}$，$f_{\\mathrm{ADC}}\\le14\\,\\mathrm{MHz}$。特别注意 APB1 上的定时器时钟：APB1 分频不为 1 时会自动 $\\times2$。', look: '图里一格一格亮起来的就是这一步算到的地方。最下面一行是 TIM2 实际拿到的时钟——算定时器参数时要用它。' },
  code: c => ['RCC_OscInitStruct.PLL.PLLSource = ' + (c.src === 'hse' ? 'RCC_PLLSOURCE_HSE;' : 'RCC_PLLSOURCE_HSI_DIV2;'), 'RCC_OscInitStruct.PLL.PLLMUL = RCC_PLL_MUL' + c.mul + ';', 'RCC_ClkInitStruct.SYSCLKSource = RCC_SYSCLKSOURCE_PLLCLK;', 'RCC_ClkInitStruct.AHBCLKDivider = RCC_SYSCLK_DIV' + c.ahb + ';', 'RCC_ClkInitStruct.APB1CLKDivider = RCC_HCLK_DIV' + c.apb1 + ';', 'RCC_ClkInitStruct.APB2CLKDivider = RCC_HCLK_DIV' + c.apb2 + ';', 'PeriphClkInit.AdcClockSelection = RCC_ADCPCLK2_DIV' + c.adc + ';'],
  calc(c) { const inF = c.src === 'hse' ? 8 : 4, sys = inF * c.mul, hclk = sys / c.ahb, p1 = hclk / c.apb1, p2 = hclk / c.apb2, t1 = c.apb1 === 1 ? p1 : p1 * 2, adc = p2 / c.adc; return { inF, sys, hclk, p1, p2, t1, adc }; },
  build(c) {
    const v = this.calc(c), F = [], code = this.code(c);
    F.push({ line: 0, upto: 0, v, note: 'PLL 的输入：' + (c.src === 'hse' ? '外部晶振 HSE = 8 MHz。' : '内部 HSI 8 MHz 先 2 分频 = 4 MHz（F103 规定 HSI 进 PLL 前必须除 2）。') });
    F.push({ line: 1, upto: 1, v, note: 'PLL 倍频：' + M$(v.inF + '\\,\\mathrm{MHz}\\times' + c.mul + '=' + v.sys + '\\,\\mathrm{MHz}') + '。' + (v.sys > 72 ? '超过 72 MHz 上限！芯片可能不稳定，CubeMX 会报红。' : '') });
    F.push({ line: 2, upto: 2, v, note: '系统时钟 SYSCLK 选择 PLL 输出：' + v.sys + ' MHz。' });
    F.push({ line: 3, upto: 3, v, note: 'AHB /' + c.ahb + '：HCLK = ' + MHz(v.hclk) + '，供内核、DMA、存储器使用。' });
    F.push({ line: 4, upto: 4, v, note: 'APB1 /' + c.apb1 + '：PCLK1 = ' + MHz(v.p1) + (v.p1 > 36 ? '，超过 36 MHz 上限！' : '。') + ' 挂在 APB1 上的 TIM2～4 时钟 = ' + (c.apb1 === 1 ? 'PCLK1（分频为 1 时不加倍）' : M$('\\mathrm{PCLK1}\\times2')) + ' = ' + MHz(v.t1) + '。' });
    F.push({ line: 5, upto: 5, v, note: 'APB2 /' + c.apb2 + '：PCLK2 = ' + MHz(v.p2) + '，供 GPIO、USART1、ADC、TIM1 使用。' });
    F.push({ line: 6, upto: 6, v, note: 'ADC 时钟 = PCLK2 / ' + c.adc + ' = ' + MHz(v.adc) + (v.adc > 14 ? '，超过 14 MHz 上限！要选更大的分频。' : '，在 14 MHz 以内。') });
    return F;
  },
  vars: f => [['SYSCLK', MHz(f.v.sys)], ['PCLK1', MHz(f.v.p1)], ['TIM2 时钟', MHz(f.v.t1)], ['PCLK2', MHz(f.v.p2)], ['ADC 时钟', MHz(f.v.adc)]],
  doc: { SYSCLK: '系统时钟，上限 72 MHz', PCLK1: 'APB1 总线时钟，上限 36 MHz', 'TIM2 时钟': 'APB1 上定时器实际的计数时钟', PCLK2: 'APB2 总线时钟，上限 72 MHz', 'ADC 时钟': 'ADC 的工作时钟，上限 14 MHz' },
  fig: { title: '时钟树（主干）', hint: '每个方框里是这一级的频率；超过上限的变红。', draw(f, c) {
    const v = f.v; let s = ARW;
    const node = (x, y, w, t1, val, step, lim) => { const on = f.upto >= step, bad = lim && val > lim; return '<g class="mblk' + (on ? ' on' : '') + (bad && on ? ' bad' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="44" rx="6"/>' + tx(x + w / 2, y + 18, t1, 'fst1') + tx(x + w / 2, y + 35, on ? MHz(val) + (lim ? ' ≤ ' + lim : '') : '?', 'fst2' + (bad && on ? ' fhot' : '')) + '</g>'; };
    s += node(8, 10, 112, c.src === 'hse' ? 'HSE' : 'HSI/2', v.inF, 0) + node(134, 10, 112, 'PLL ×' + c.mul, v.sys, 1) + node(260, 10, 120, 'SYSCLK', v.sys, 2, 72) + node(394, 10, 120, 'AHB /' + c.ahb, v.hclk, 3);
    s += node(260, 84, 120, 'APB1 /' + c.apb1, v.p1, 4, 36) + node(394, 84, 120, 'TIM2～4' + (c.apb1 === 1 ? '' : ' ×2'), v.t1, 4);
    s += node(260, 154, 120, 'APB2 /' + c.apb2, v.p2, 5, 72) + node(394, 154, 120, 'ADC /' + c.adc, v.adc, 6, 14);
    const ln = (d, step) => '<path class="fpath' + (f.upto >= step ? ' on' : '') + '" d="' + d + '" marker-end="url(#ag2)"/>';
    s += ln('M120 32 H132', 1) + ln('M246 32 H258', 2) + ln('M380 32 H392', 3) + ln('M454 54 V68 H236 V106 H258', 4) + ln('M236 106 V176 H258', 5) + ln('M380 106 H392', 4) + ln('M380 176 H392', 6);
    s += tx(10, 92, '挂在 APB1 上：', 'fl', 'start') + tx(10, 108, 'TIM2～4、USART2/3、I2C', 'fl', 'start') + tx(10, 162, '挂在 APB2 上：', 'fl', 'start') + tx(10, 178, 'GPIO、USART1、ADC、TIM1', 'fl', 'start');
    return SV(524, 206, s);
  } }
});

/* ---------- 第 5 课：NVIC 抢占 ---------- */
D.push({
  id: 'nvic', stage: 4, tab: '中断优先级与嵌套', title: '谁能打断谁', cfg: { pE: 2, pT: 1 },
  ctl: [{ k: 'pE', label: 'EXTI1（按键）抢占优先级', min: 0, max: 15 }, { k: 'pT', label: 'TIM2 抢占优先级', min: 0, max: 15 }],
  prob: { d: '主循环在运行。第 2 格时按下 KEY1，EXTI1 中断开始执行（它要执行 4 格）；第 4 格时 TIM2 也申请中断。NVIC 比较两者的抢占优先级：数值更小的可以打断正在执行的中断，否则只能排队等。', look: '时间线上看第 4 格发生了什么：TIM2 是“插队进去”了，还是等 EXTI1 做完才轮到它。右边的“栈深度”表示嵌套了几层。' },
  code: () => ['void HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin)   // EXTI1', '{', '  /* 处理按键，约 4 格时间 */', '}', '', 'void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim)   // TIM2', '{', '  /* 处理定时，约 2 格时间 */', '}', '', 'while (1) { /* 主循环 */ }'],
  build(c) {
    const code = this.code(c), F = [], tl = [];
    const preempt = c.pT < c.pE;
    // 时间线：0..12 格
    let ex = 0, tm = 0, tmWait = false;
    for (let t = 0; t < 12; t++) {
      let who = 'main', note = '';
      if (t === 2) note = 'KEY1 按下：EXTI1 申请中断，抢占优先级 ' + c.pE + '。主程序被打断，进入 EXTI 回调。';
      if (t === 4) note = 'TIM2 更新事件：TIM2 申请中断，抢占优先级 ' + c.pT + '。' + (preempt ? c.pT + ' < ' + c.pE + '，TIM2 更紧急，立刻打断正在执行的 EXTI1（嵌套）！' : c.pT === c.pE ? '和 EXTI1 一样，不能打断，只能挂起排队。' : c.pT + ' > ' + c.pE + '，没有 EXTI1 紧急，挂起排队，等 EXTI1 做完。');
      if (t >= 2 && ex < 4) { if (t >= 4 && preempt && tm < 2) { who = 'tim'; tm++; } else { who = 'exti'; ex++; if (t >= 4 && !preempt) tmWait = true; } }
      else if (t >= 4 && tm < 2) { who = 'tim'; tm++; tmWait = false; }
      if (!note) note = who === 'main' ? (t < 2 ? '主循环在运行。' : tl[tl.length - 1] !== 'main' ? '所有中断都处理完了，回到主循环被打断的地方。' : '主循环继续运行。') : who === 'exti' ? (preempt && tm === 2 && ex < 4 ? 'TIM2 处理完，回到 EXTI1 被打断的地方继续。' : 'EXTI1 回调执行中（' + ex + ' / 4）。' + (tmWait ? 'TIM2 在挂起等待。' : '')) : 'TIM2 回调执行中（' + tm + ' / 2）。' + (preempt && ex < 4 ? 'EXTI1 被它打断，暂停在一半。' : '');
      const depth = who === 'main' ? 0 : who === 'tim' && preempt && ex < 4 ? 2 : 1;
      tl.push(who);
      F.push({ line: who === 'main' ? at(code, 'while (1)') : who === 'exti' ? at(code, '处理按键') : at(code, '处理定时'), t, who, depth, tl: tl.slice(), pend: tmWait, note });
    }
    return F;
  },
  vars: f => [['时间', '第 ' + f.t + ' 格'], ['正在执行', { main: '主循环', exti: 'EXTI1 回调', tim: 'TIM2 回调' }[f.who]], ['栈深度', f.depth], ['TIM2 挂起', f.pend ? '是' : '否']],
  doc: { '时间': '时间线上的第几格', '正在执行': 'CPU 此刻在执行哪段代码', '栈深度': '嵌套了几层中断：0 是主循环，2 表示中断里又被另一个中断打断', 'TIM2 挂起': 'TIM2 的中断请求是否在排队等待' },
  fig: { title: '时间线', hint: '三条轨道：主循环、EXTI1、TIM2。每格是一小段时间，深色是 CPU 正在执行的那一条。', draw(f, c) {
    const W = 560, L = 90, cw = (W - L - 10) / 12; let s = '';
    [['main', '主循环'], ['exti', 'EXTI1（' + c.pE + '）'], ['tim', 'TIM2（' + c.pT + '）']].forEach(([k, name], r) => {
      const y = 14 + r * 34; s += tx(L - 8, y + 16, name, 'fl', 'end');
      for (let t = 0; t < 12; t++) { const run = f.tl[t] === k; s += '<rect class="tslot' + (run ? ' done ' + (k === 'main' ? 'nixie' : k === 'exti' ? 'watch' : 'key') : '') + (t === f.t ? ' cur' : '') + '" x="' + (L + t * cw + 1) + '" y="' + y + '" width="' + (cw - 2) + '" height="24" rx="2" style="' + (t > f.t ? 'opacity:.35' : '') + '"/>'; }
    });
    s += tx(L + 2.5 * cw, 126, '↑ KEY1', 'fl') + tx(L + 4.5 * cw, 126, '↑ TIM2', 'fl');
    return SV(W, 134, s);
  } }
});

/* ---------- 第 6 课：时基单元 ---------- */
D.push({
  id: 'timbase', stage: 5, tab: 'PSC / ARR / CNT', title: '计数器的锯齿波', cfg: { psc: 7199, arr: 9999 },
  ctl: [{ k: 'psc', label: 'PSC（预分频）', min: 71, max: 7199, step: 72 }, { k: 'arr', label: 'ARR（自动重装）', min: 999, max: 19999, step: 1000 }],
  prob: { d: 'TIM2 的时钟是 72 MHz。预分频器每数 PSC + 1 个时钟，CNT 加 1；CNT 数到 ARR 后回到 0，产生一次更新事件（中断），回调里翻转 LED。看 3 秒内 CNT 的变化和中断发生的时刻。', look: '锯齿波每“掉下来”一次就是一次更新事件。改 PSC 或 ARR，锯齿变密或变疏，下面的 LED 翻转也跟着变快或变慢。' },
  code: c => ['// CubeMX：TIM2，Prescaler = ' + c.psc + '，Counter Period = ' + c.arr, 'HAL_TIM_Base_Start_IT(&htim2);', '', 'void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim)', '{', '  if (htim->Instance == TIM2)', '    HAL_GPIO_TogglePin(LED_GPIO_Port, LED_Pin);', '}'],
  build(c) {
    const code = this.code(c), fcnt = 72e6 / (c.psc + 1), T = (c.arr + 1) / fcnt, F = [];
    F.push({ line: 0, t: 0, cnt: 0, n: 0, led: 1, T, fcnt, note: '计数频率 ' + M$('=72\\,\\mathrm{MHz}\\div(' + c.psc + '+1)=' + (fcnt >= 1000 ? (fcnt / 1000).toFixed(fcnt % 1000 ? 2 : 0) + '\\,\\mathrm{kHz}' : fcnt.toFixed(1) + '\\,\\mathrm{Hz}')) + '，每格 ' + M$((1e6 / fcnt).toFixed(2) + '\\,\\mu\\mathrm{s}') + '。一个周期 ' + M$((c.arr + 1) + '\\text{ 格}=' + (T * 1000).toFixed(2) + '\\,\\mathrm{ms}') + '，更新频率 ' + M$((1 / T).toFixed(3) + '\\,\\mathrm{Hz}') + '。' });
    F.push({ line: 1, t: 0, cnt: 0, n: 0, led: 1, T, fcnt, note: 'HAL_TIM_Base_Start_IT：计数器开始走，同时打开更新中断。' });
    const span = 3, steps = 24; let n = 0, led = 1, lastN = 0;
    for (let k = 1; k <= steps; k++) {
      const t = span * k / steps, nn = Math.floor(t / T), cnt = Math.round((t / T - nn) * (c.arr + 1)) % (c.arr + 1);
      if (nn > lastN) { const add = nn - lastN; if (add % 2) led = 1 - led; n = nn; lastN = nn; F.push({ line: 6, t, cnt, n, led, T, fcnt, ev: true, note: '第 ' + (t).toFixed(3) + ' 秒：' + (add > 1 ? '这段时间里发生了 ' + add + ' 次' : '发生一次') + '更新事件，进入回调翻转 LED。累计 ' + n + ' 次。' }); }
      else F.push({ line: 1, t, cnt, n, led, T, fcnt, note: '第 ' + t.toFixed(3) + ' 秒：CNT = ' + cnt + '，离 ARR（' + c.arr + '）还差 ' + (c.arr - cnt) + ' 格。' });
    }
    return F;
  },
  vars: f => [['CNT', f.cnt], ['时间', f.t.toFixed(3) + ' s'], ['更新次数', f.n], ['周期', (f.T * 1000).toFixed(2) + ' ms']],
  doc: { CNT: '计数器当前值，0 → ARR 循环', '时间': '从启动开始经过的时间', '更新次数': '已经发生的更新事件（中断）次数', '周期': '$(\\mathrm{PSC}+1)(\\mathrm{ARR}+1)\\div72\\,\\mathrm{MHz}$，两次更新事件之间的时间' },
  fig: { title: 'CNT 随时间变化', hint: '纵轴是 CNT（0 到 ARR），横轴是时间（3 秒）。每次落回 0 是一次更新事件。', draw(f, c, F) {
    const W = 560, L = 50, R = W - 14, Tp = 14, B = 150, X = t => L + (R - L) * t / 3, Y = v => B - (B - Tp) * v / (c.arr + 1);
    let s = '<line class="fax" x1="' + L + '" x2="' + R + '" y1="' + B + '" y2="' + B + '"/>' + tx(L - 6, Tp + 4, 'ARR', 'fl', 'end') + tx(L - 6, B, '0', 'fl', 'end');
    const T = f.T; let d = 'M' + X(0) + ' ' + Y(0), t = 0; const N = Math.min(60, Math.ceil(3 / T));
    for (let k = 0; k < N && t < 3; k++) { const t1 = Math.min(3, t + T); d += ' L' + X(t1) + ' ' + Y((t1 - t) / T * (c.arr + 1) * 0.999) + (t1 < 3 ? ' L' + X(t1) + ' ' + Y(0) : ''); t = t1; }
    s += '<path class="fwave hot" d="' + d + '"/><line class="fcursor" x1="' + X(f.t) + '" x2="' + X(f.t) + '" y1="6" y2="' + B + '"/>';
    [0, 1, 2, 3].forEach(q => { s += tx(X(q), B + 18, q + ' s', 'fl'); });
    s += tx(L, 190, 'LED：' + (f.led ? '灭' : '亮') + '　·　更新频率 ' + (1 / T).toFixed(3) + ' Hz', 'fbest', 'start');
    return SV(W, 200, s);
  } }
});

/* ---------- 第 7 课：PWM ---------- */
D.push({
  id: 'pwm32', stage: 6, tab: 'CNT 与 CCR 比较', title: 'PWM 模式 1', cfg: { mode: 'led', ccr: 300 },
  ctl: [{ k: 'mode', label: '用途', type: 'select', opts: [['led', 'LED：PSC 71，ARR 999（1 kHz）'], ['servo', '舵机：PSC 71，ARR 19999（50 Hz）']] }, { k: 'ccr', label: 'CCR', min: 0, max: 2500, step: 50 }],
  prob: { d: '计数器 CNT 从 0 数到 ARR，周而复始。PWM 模式 1 下，硬件每一格都比较：CNT < CCR 时 PA0 输出高电平，否则输出低电平。CPU 只负责设一次 CCR。', look: '上图的水平虚线是 CCR，锯齿在虚线下方的那段时间，下图的输出就是高电平。舵机模式下看高电平宽度对应的角度。' },
  code: c => ['// CubeMX：TIM2 CH1 PWM mode 1，PSC = 71，ARR = ' + (c.mode === 'led' ? 999 : 19999), 'HAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1);', '__HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, ' + c.ccr + ');', 'while (1) { }   // 之后完全由硬件输出'],
  build(c) {
    const arr = c.mode === 'led' ? 999 : 19999, ccr = Math.min(c.ccr, arr + 1), us = arr + 1, F = [];
    const duty = ccr / (arr + 1);
    F.push({ line: 0, arr, ccr, cnt: 0, out: 0, note: 'PSC = 71：每格 1 μs。ARR = ' + arr + '：一个周期 ' + us + ' μs（' + (1e6 / us) + ' Hz）。' });
    F.push({ line: 1, arr, ccr: 0, cnt: 0, out: 0, note: '启动 PWM 输出，PA0 交给 TIM2 的通道 1 驱动。' });
    F.push({ line: 2, arr, ccr, cnt: 0, out: ccr > 0 ? 1 : 0, note: M$('\\mathrm{CCR}=' + ccr) + '：占空比 ' + M$('=' + ccr + '\\div' + (arr + 1) + '=' + (duty * 100).toFixed(1) + '\\%') + (c.mode === 'servo' ? '，高电平 ' + (ccr / 1000).toFixed(2) + ' ms → 舵机约 ' + Math.max(0, Math.min(180, Math.round((ccr - 500) / 2000 * 180))) + '°。' : '。') });
    const pts = [0.1, 0.25, ccr / (arr + 1) - 0.01, ccr / (arr + 1) + 0.01, 0.75, 0.95, 1.05, 1.0 + ccr / (arr + 1) + 0.01, 1.6].filter(p => p >= 0 && p < 2);
    pts.sort((a, b) => a - b).forEach(p => { const cnt = Math.round((p % 1) * (arr + 1)), out = cnt < ccr ? 1 : 0; F.push({ line: 3, arr, ccr, cnt, p, out, note: '第 ' + (p * us).toFixed(0) + ' μs：CNT = ' + cnt + (cnt < ccr ? ' < ' : ' ≥ ') + 'CCR，输出' + (out ? '高' : '低') + '电平。CPU 什么都没做。' }); });
    return F;
  },
  vars: (f, c) => [['ARR', f.arr], ['CCR', f.ccr], ['CNT', f.cnt], ['PA0', f.out ? '高' : '低'], ['占空比', (f.ccr / (f.arr + 1) * 100).toFixed(1) + '%']],
  doc: { ARR: '自动重装值，决定周期（频率）', CCR: '比较值，决定高电平持续几格', CNT: '计数器当前值', PA0: '硬件根据 CNT 和 CCR 的比较结果输出的电平', '占空比': 'CCR ÷ (ARR + 1)' },
  fig: { title: 'CNT 锯齿波、CCR 和输出', hint: '两个周期。虚线是 CCR；锯齿在虚线以下时输出高电平。', draw(f, c) {
    const W = 560, L = 50, R = W - 14, Tp = 10, B = 120, X = p => L + (R - L) * p / 2, Y = v => B - (B - Tp) * v / (f.arr + 1);
    let s = '<line class="fax" x1="' + L + '" x2="' + R + '" y1="' + B + '" y2="' + B + '"/>';
    s += '<path class="fwave" d="M' + X(0) + ' ' + Y(0) + ' L' + X(1) + ' ' + Y(f.arr) + ' L' + X(1) + ' ' + Y(0) + ' L' + X(2) + ' ' + Y(f.arr) + '"/>';
    s += '<line class="flimit" x1="' + L + '" x2="' + R + '" y1="' + Y(f.ccr) + '" y2="' + Y(f.ccr) + '"/>' + tx(R, Y(f.ccr) - 4, 'CCR = ' + f.ccr, 'fwarn', 'end') + tx(L - 6, Tp + 6, 'ARR', 'fl', 'end');
    const d = Math.min(1, f.ccr / (f.arr + 1)), y1 = 150, y0 = 182;
    let w = 'M' + X(0) + ' ' + (d > 0 ? y1 : y0);
    [0, 1].forEach(k => { w += ' L' + X(k) + ' ' + (d > 0 ? y1 : y0) + ' L' + X(k + d) + ' ' + (d > 0 ? y1 : y0) + ' L' + X(k + d) + ' ' + (d < 1 ? y0 : y1) + ' L' + X(k + 1) + ' ' + (d < 1 ? y0 : y1); });
    s += tx(L - 6, 170, 'PA0', 'fpin', 'end') + '<path class="fwave hot" d="' + w + '"/>';
    if (f.p != null) s += '<line class="fcursor" x1="' + X(f.p) + '" x2="' + X(f.p) + '" y1="6" y2="190"/>';
    if (c.mode === 'servo') { const ang = Math.max(0, Math.min(180, (f.ccr - 500) / 2000 * 180)), cx = 500, cy = 250, r = 36, a = Math.PI * (1 - ang / 180); s += '<path class="fpath" d="M' + (cx - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + '"/><line class="fpath on" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r * Math.cos(a)) + '" y2="' + (cy - r * Math.sin(a)) + '"/>' + tx(cx, cy + 18, '舵机 ≈ ' + Math.round(ang) + '°', 'fbest'); }
    else s += tx(L, 222, 'LED 亮度 ≈ ' + (d * 100).toFixed(0) + '%', 'fbest', 'start');
    return SV(W, c.mode === 'servo' ? 276 : 232, s);
  } }
});

/* ---------- 第 8 课：中断接收 ---------- */
D.push({
  id: 'uartrx', stage: 7, tab: '中断接收一个个字节', title: 'Receive_IT 与回调', cfg: { msg: '10', rearm: true },
  ctl: [{ k: 'msg', label: '电脑发送的字符（1 亮 / 0 灭）', type: 'text', max: 6 }, { k: 'rearm', label: '回调里重新调用 HAL_UART_Receive_IT', type: 'toggle' }],
  prob: { d: '程序初始化时登记“接收 1 个字节”。电脑发来的每个字节到达后，USART1 中断 → HAL 把字节存进 rx → 调用 HAL_UART_RxCpltCallback。回调里判断 1 / 0 控制 LED、回显，最后重新登记下一次接收。关掉“重新登记”，看看第二个字节还收不收得到。', look: '下面的字节流里，绿色是被回调处理了的字节，灰色是到了但没人接收（被丢掉）的字节。' },
  code: c => ['HAL_UART_Receive_IT(&huart1, &rx, 1);      // 初始化时登记一次', '', 'void HAL_UART_RxCpltCallback(UART_HandleTypeDef *huart)', '{', '  if (huart->Instance == USART1)', '  {', "    if (rx == '1') HAL_GPIO_WritePin(LED_GPIO_Port, LED_Pin, GPIO_PIN_RESET);", "    if (rx == '0') HAL_GPIO_WritePin(LED_GPIO_Port, LED_Pin, GPIO_PIN_SET);", '    HAL_UART_Transmit(&huart1, &rx, 1, 10);  // 回显', c.rearm ? '    HAL_UART_Receive_IT(&huart1, &rx, 1);    // 重新登记' : '    // （忘了重新登记）', '  }', '}'],
  build(c) {
    const code = this.code(c), msg = (c.msg || '1').split(''), F = []; let armed = true, led = 1, got = [], echo = '';
    F.push({ line: 0, armed, led, got: [], k: -1, echo, note: '登记：接下来收到 1 个字节就通知我。函数立刻返回，主循环照常运行。' });
    msg.forEach((ch, k) => {
      if (!armed) { got.push({ ch, ok: false }); F.push({ line: at(code, 'void HAL_UART_Rx'), armed, led, got: got.slice(), k, echo, lost: true, note: "字节 '" + ch + "' 到达，但没有登记接收：HAL 不会把它交给我们，这个字节被丢掉了（硬件还会报溢出错误）。" }); return; }
      got.push({ ch, ok: true });
      F.push({ line: at(code, 'void HAL_UART_Rx'), armed, led, got: got.slice(), k, echo, note: "字节 '" + ch + "'（" + hex2(ch.charCodeAt(0)) + '）到达：USART1 中断 → HAL 存进 rx → 收满 1 个，调用回调。' });
      armed = false;
      if (ch === '1' || ch === '0') { led = ch === '1' ? 0 : 1; F.push({ line: at(code, ch === '1' ? "rx == '1'" : "rx == '0'"), armed, led, got: got.slice(), k, echo, note: "rx == '" + ch + "'：LED " + (led ? '灭' : '亮') + '。' }); }
      echo += ch; F.push({ line: at(code, '回显'), armed, led, got: got.slice(), k, echo, note: '把收到的字符发回电脑（约 87 μs）。' });
      if (c.rearm) { armed = true; F.push({ line: at(code, '重新登记'), armed, led, got: got.slice(), k, echo, note: '重新登记接收下一个字节。回调结束，回到主循环。' }); }
      else F.push({ line: at(code, '忘了重新登记'), armed, led, got: got.slice(), k, echo, note: '回调结束，但没有重新登记——从现在起再也收不到数据了。' });
    });
    return F;
  },
  vars: f => [['rx', f.k >= 0 ? "'" + f.got[f.k].ch + "'" : '—'], ['已登记接收', f.armed ? '是' : '否'], ['LED', f.led ? '灭' : '亮'], ['回显', f.echo || '（无）']],
  doc: { rx: '最近一次收到的字节', '已登记接收': '是否有一次“接收 1 个字节”的请求在等待', LED: '板载 LED 状态', '回显': '已经发回电脑的字符' },
  fig: { title: '电脑发来的字节', hint: '每个方块是一个字节。绿色：被回调处理；灰色：到达时没有登记接收，被丢弃。', draw(f, c) {
    const msg = (c.msg || '1').split(''); let s = tx(14, 20, '电脑 → PA10（RX）', 'fl', 'start');
    msg.forEach((ch, k) => { const g = f.got[k]; s += '<rect class="bitbox' + (g ? (g.ok ? ' ok' : ' lost') : '') + (k === f.k ? ' cur' : '') + '" x="' + (14 + k * 56) + '" y="30" width="48" height="40" rx="4"/>' + tx(38 + k * 56, 56, "'" + ch + "'", 'fcv'); });
    s += '<rect class="creg' + (f.armed ? ' on' : '') + '" x="14" y="92" width="200" height="34" rx="4"/>' + tx(114, 114, f.armed ? '已登记：等待下一个字节' : '没有登记接收', f.armed ? 'fpin fon' : 'fpin');
    s += '<circle cx="270" cy="109" r="14" class="' + (f.led ? 'mres' : 'mledon') + '"/>' + tx(296, 114, 'LED ' + (f.led ? '灭' : '亮'), 'fl', 'start');
    return SV(Math.max(380, msg.length * 56 + 40), 140, s);
  } }
});

/* ---------- 第 9 课：逐次逼近 ADC ---------- */
D.push({
  id: 'sar', stage: 8, tab: '逐次逼近', title: 'ADC 里的二分查找', cfg: { mv: 1650 },
  ctl: [{ k: 'mv', label: '输入电压', min: 0, max: 3300, step: 10, fmt: v => (v / 1000).toFixed(2) + ' V' }],
  prob: { d: '12 位 ADC 要把 0～3.3 V 的电压变成 0～4095 的数。它从最高位开始逐位试：先假设这一位是 1，用内部 DAC 产生对应的电压和输入比较，输入更大就保留 1，否则改回 0。12 次比较得到结果——这就是在 4096 个数里做二分查找。', look: '上面的长条是“结果可能在的范围”，每一步缩小一半。下面 12 个方格是结果的每一位。' },
  code: () => ['HAL_ADC_Start(&hadc1);', 'HAL_ADC_PollForConversion(&hadc1, 10);   // 硬件内部：12 次比较', 'val = HAL_ADC_GetValue(&hadc1);', 'mv  = val * 3300 / 4095;'],
  build(c) {
    const target = c.mv / 3300 * 4095, F = []; let res = 0, lo = 0, hi = 4095;
    F.push({ line: 0, res, bit: 12, lo, hi, guess: null, note: '启动转换。采样阶段：内部电容充电到输入电压 ' + (c.mv / 1000).toFixed(3) + ' V，然后开始逐次逼近。' });
    for (let b = 11; b >= 0; b--) {
      const g = res | (1 << b), gv = g * 3300 / 4095, keep = target >= g;
      if (keep) { res = g; lo = g; } else hi = g - 1;
      F.push({ line: 1, res, bit: b, lo, hi, guess: g, keep, note: '第 ' + (12 - b) + ' 次：试第 ' + b + ' 位 = 1，DAC 输出 ' + g + ' 对应的 ' + (gv / 1000).toFixed(3) + ' V。输入' + (keep ? '≥ 它，保留 1' : '< 它，改回 0') + '。范围缩小到 ' + lo + '～' + Math.max(lo, hi) + '。' });
    }
    F.push({ line: 2, res, bit: -1, lo: res, hi: res, guess: null, note: '12 次比较完成，结果 val = ' + res + '（二进制 ' + res.toString(2).padStart(12, '0') + '）。' });
    F.push({ line: 3, res, bit: -1, lo: res, hi: res, guess: null, done: true, note: '换算：' + M$(res + '\\times3300\\div4095=' + Math.floor(res * 3300 / 4095) + '\\,\\mathrm{mV}') + '。和输入 ' + c.mv + ' mV 的差别来自 12 位的分辨率（约 0.8 mV 一格）。' });
    return F;
  },
  vars: f => [['正在试第几位', f.bit >= 0 && f.bit < 12 ? f.bit : '—'], ['当前结果', f.res], ['范围', f.lo + '～' + Math.max(f.lo, f.hi)], ['mV', Math.floor(f.res * 3300 / 4095)]],
  doc: { '正在试第几位': '这一次比较确定的是哪一位（11 是最高位）', '当前结果': '已经确定的位组成的数', '范围': '结果还可能落在的区间，每次缩小一半', mV: '当前结果换算成的电压' },
  fig: { title: '范围每一步缩小一半', hint: '长条表示 0～4095，彩色部分是结果还可能在的范围；红线是输入电压对应的位置。', draw(f, c) {
    const W = 560, L = 20, R = W - 20, X = v => L + (R - L) * v / 4096; let s = '';
    s += '<rect class="tbar skip" x="' + L + '" y="20" width="' + (R - L) + '" height="24" rx="3"/><rect class="tbar run" x="' + X(f.lo) + '" y="20" width="' + Math.max(2, X(Math.max(f.lo, f.hi) + 1) - X(f.lo)) + '" height="24" rx="3"/>';
    if (f.guess != null) s += '<line class="fpath on" x1="' + X(f.guess) + '" x2="' + X(f.guess) + '" y1="14" y2="50"/>' + tx(X(f.guess), 64, '试 ' + f.guess, 'fl');
    const tv = c.mv / 3300 * 4095; s += '<line class="fcursor" x1="' + X(tv) + '" x2="' + X(tv) + '" y1="10" y2="54"/>' + tx(L, 84, '0', 'fl', 'start') + tx(R, 84, '4095', 'fl', 'end');
    for (let b = 11; b >= 0; b--) { const k = 11 - b, known = b > f.bit || f.bit < 0, v = (f.res >> b) & 1; s += '<rect class="bitbox' + (known && v ? ' one' : '') + (b === f.bit ? ' cur' : '') + '" x="' + (L + k * 44) + '" y="100" width="40" height="30" rx="3"/>' + tx(L + k * 44 + 20, 120, known ? v : '?', 'fcv') + tx(L + k * 44 + 20, 146, 'b' + b, 'fl'); }
    return SV(W, 156, s);
  } }
});

/* ---------- 第 10 课：ADC + DMA ---------- */
D.push({
  id: 'dmaadc', stage: 9, tab: 'ADC 扫描 + DMA', title: '数据自己搬进数组', cfg: { pot: 2048, light: 1300, circ: true },
  ctl: [{ k: 'pot', label: 'PA4 电位器读数', min: 0, max: 4095, step: 64 }, { k: 'light', label: 'PA5 光敏读数', min: 0, max: 4095, step: 64 }, { k: 'circ', label: 'DMA 循环模式（Circular）', type: 'toggle' }],
  prob: { d: 'ADC 扫描两个通道：先转 IN4（PA4），再转 IN5（PA5），连续模式下转完一轮接着转。每转完一个，ADC 就请求 DMA 把结果从数据寄存器 DR 搬进数组 adc[]：内存地址自增、计数减一，减到 0 后循环模式回到 adc[0]。CPU 全程没有参与。', look: '注意 DR 只有一个，两个通道的结果先后出现在同一个 DR 里——所以外设地址不自增、内存地址自增。关掉循环模式，看看搬完一轮之后数组还会不会更新。' },
  code: () => ['uint16_t adc[2];', 'HAL_ADC_Start_DMA(&hadc1, (uint32_t *)adc, 2);', '', 'while (1)', '{', '  /* 随时读 adc[0]、adc[1]，它们一直是最新值 */', '}'],
  build(c) {
    const F = [], ch = [{ n: 'IN4（PA4）', v: c.pot }, { n: 'IN5（PA5）', v: c.light }]; let buf = [null, null], idx = 0, ndtr = 2, stop = false;
    F.push({ line: 1, buf: buf.slice(), dr: null, idx, ndtr, ch: -1, note: '启动：ADC 开始扫描转换，DMA 准备好：源 = ADC 的 DR，目标 = adc[0]，计数 = 2，半字宽度。' });
    for (let k = 0; k < 8; k++) {
      const cc = k % 2, v = ch[cc].v + (k > 1 ? (k % 3) * 3 - 3 : 0);
      F.push({ line: 5, buf: buf.slice(), dr: v, idx, ndtr, ch: cc, step: 'conv', stop, note: (stop ? 'ADC 还在转换，' : '') + 'ADC 转换完 ' + ch[cc].n + '，结果 ' + v + ' 放进 DR，向 DMA 发请求。' });
      if (stop) { F.push({ line: 5, buf: buf.slice(), dr: v, idx, ndtr: 0, ch: cc, step: 'drop', stop, note: 'DMA 已经停止（普通模式搬完了），没人来取 DR，这个结果被下一个覆盖。数组不再更新！' }); continue; }
      buf[idx] = v; ndtr--;
      F.push({ line: 5, buf: buf.slice(), dr: v, idx, ndtr, ch: cc, step: 'move', note: 'DMA 把 DR 里的 ' + v + ' 搬到 adc[' + idx + ']。内存地址 +2 字节，剩余计数 ' + ndtr + '。CPU 没有参与。' });
      idx++;
      if (ndtr === 0) { if (c.circ) { idx = 0; ndtr = 2; F.push({ line: 5, buf: buf.slice(), dr: v, idx, ndtr, ch: cc, step: 'wrap', note: '计数到 0：循环模式自动回到 adc[0]，计数恢复为 2，继续搬。' }); } else { stop = true; F.push({ line: 5, buf: buf.slice(), dr: v, idx, ndtr, ch: cc, step: 'stop', stop, note: '计数到 0：普通模式下 DMA 停止，产生“传输完成”中断。之后的转换结果不会再进数组。' }); } }
    }
    return F;
  },
  vars: f => [['DR', f.dr == null ? '—' : f.dr], ['adc[0]', f.buf[0] == null ? '—' : f.buf[0]], ['adc[1]', f.buf[1] == null ? '—' : f.buf[1]], ['剩余计数', f.ndtr], ['下一个写到', f.stop ? '（已停止）' : 'adc[' + f.idx + ']']],
  doc: { DR: 'ADC 的数据寄存器，每个通道的结果都先放在这里', 'adc[0]': '电位器（IN4）的最新结果', 'adc[1]': '光敏（IN5）的最新结果', '剩余计数': 'DMA 这一轮还要搬几个', '下一个写到': 'DMA 的目标地址现在指向哪个元素' },
  fig: { title: 'ADC → DR → DMA → 数组', hint: '红色箭头是这一步正在发生的数据流动。', draw(f) {
    let s = ARW; const on = st => f.step === st;
    const box = (x, y, w, t1, t2, hot) => '<g class="mblk' + (hot ? ' on' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="52" rx="6"/>' + tx(x + w / 2, y + 22, t1, 'fst1') + tx(x + w / 2, y + 40, t2, 'fst2') + '</g>';
    s += box(10, 40, 120, 'ADC1 扫描', f.ch >= 0 ? (f.ch ? 'IN5（PA5）' : 'IN4（PA4）') : '待启动', on('conv')) + box(160, 40, 90, 'DR', f.dr == null ? '—' : f.dr, on('conv') || on('move')) + box(280, 40, 100, 'DMA1 CH1', f.stop ? '已停止' : '剩 ' + f.ndtr + ' 个', on('move') || on('wrap'));
    [0, 1].forEach(k => { s += '<rect class="bitbox' + (on('move') && f.idx === k ? ' one' : '') + '" x="' + (410 + k * 64) + '" y="44" width="60" height="44" rx="4"/>' + tx(440 + k * 64, 72, f.buf[k] == null ? '—' : f.buf[k], 'fcv') + tx(440 + k * 64, 106, 'adc[' + k + ']', 'fl'); });
    s += '<path class="fpath' + (on('conv') ? ' on' : '') + '" d="M130 66 H158" marker-end="url(#ag2)"/><path class="fpath' + (on('move') ? ' on' : '') + '" d="M250 66 H278" marker-end="url(#ag2)"/><path class="fpath' + (on('move') ? ' on' : '') + '" d="M380 66 H408" marker-end="url(#ag2)"/>';
    if (on('wrap')) s += '<path class="fpath on" d="M534 96 C534 130 440 130 440 96" marker-end="url(#ag2)"/>' + tx(487, 140, '回到开头', 'fwarn');
    return SV(560, 150, s);
  } }
});

/* ---------- 第 11 课：I2C 发送 ---------- */
D.push({
  id: 'i2c32', stage: 10, tab: 'HAL_I2C_Master_Transmit', title: '一个函数发出的完整时序', cfg: { addr: 0x70 },
  ctl: [{ k: 'addr', label: '传给 HAL 的地址参数', type: 'select', num: true, opts: [[0x70, '0x38 << 1 = 0x70（正确）'], [0x38, '0x38（忘了左移）']] }],
  prob: { d: '调用 HAL_I2C_Master_Transmit(&hi2c1, 地址, {0xAC, 0x33, 0x00}, 3, …) 触发 AHT20 测量。硬件 I2C 依次产生：起始条件 → 地址字节（最低位 0 表示写）→ 等应答 → 3 个数据字节，每个后面等应答 → 停止条件。', look: '看地址字节的 8 位：0x70 是 0111 0000，前 7 位正好是 0x38。选“忘了左移”时，总线上发出的是 0011 1000，前 7 位是 0x1C——没有这个器件，没人应答，函数返回 HAL_ERROR。', hw: 'I2C1：SCL = PB6，SDA = PB7；AHT20 地址 0x38' },
  code: c => ['uint8_t cmd[3] = {0xAC, 0x33, 0x00};', 'st = HAL_I2C_Master_Transmit(&hi2c1, ' + hex2(c.addr) + ', cmd, 3, HAL_MAX_DELAY);', 'if (st != HAL_OK) { /* 没有应答 */ }'],
  build(c) {
    const seq = [{ kind: 'start' }], F = [];
    const byte = (v, name) => { for (let k = 7; k >= 0; k--) seq.push({ kind: 'bit', v: (v >> k) & 1, name, k, byte: v }); };
    const ack = c.addr === 0x70;
    byte(c.addr & 0xFE, '地址 + 写'); seq.push({ kind: 'ack', ok: ack, name: '地址' });
    if (ack) { [0xAC, 0x33, 0x00].forEach((b, i) => { byte(b, '数据 ' + (i + 1)); seq.push({ kind: 'ack', ok: true, name: '数据 ' + (i + 1) }); }); }
    seq.push({ kind: 'stop' });
    seq.forEach((s, i) => {
      const note = s.kind === 'start' ? '硬件产生起始条件：SCL 高时 SDA 拉低。'
        : s.kind === 'stop' ? (ack ? '3 个字节都收到应答，硬件产生停止条件，函数返回 HAL_OK。' : '地址没人应答，硬件产生停止条件，函数返回 HAL_ERROR。')
        : s.kind === 'ack' ? (s.ok ? '第 9 个时钟：AHT20 把 SDA 拉低，应答（ACK）。' : '第 9 个时钟：SDA 保持高电平——非应答（NACK）。总线上没有地址为 0x1C 的器件。')
        : s.name + ' ' + hex2(s.byte) + ' 的第 ' + s.k + ' 位 = ' + s.v + (s.name.startsWith('地址') && s.k === 7 ? '。地址字节 = 7 位地址 + 读写位，前 7 位是 ' + hex2(s.byte >> 1) + '。' : '') + (s.name.startsWith('地址') && s.k === 0 ? '。最低位 0 = 写（HAL 自动填的）。' : '');
      F.push({ line: i === seq.length - 1 ? 2 : 1, i, seq, note });
    });
    return F;
  },
  vars: f => { const s = f.seq[f.i]; return [['阶段', s.kind === 'start' ? '起始' : s.kind === 'stop' ? '停止' : s.kind === 'ack' ? s.name + '的应答' : s.name], ['这一位', s.kind === 'bit' ? s.v : s.kind === 'ack' ? (s.ok ? '0（ACK）' : '1（NACK）') : '—'], ['返回值', f.i === f.seq.length - 1 ? (f.seq.some(x => x.kind === 'ack' && !x.ok) ? 'HAL_ERROR' : 'HAL_OK') : '（进行中）']]; },
  doc: { '阶段': '硬件此刻在发送哪一部分', '这一位': 'SDA 在这个时钟里的值', '返回值': 'HAL_I2C_Master_Transmit 最后的返回值' },
  fig: { title: 'SCL 与 SDA（由硬件 I2C 产生）', hint: '整个时序都由 I2C 外设自动完成，CPU 只调用了一个函数。A = 应答，N = 非应答。', draw(f) {
    const seq = f.seq, n = f.i + 1, scl = [], sda = [], marks = []; let t = 0;
    seq.slice(0, n).forEach((s, k) => {
      if (s.kind === 'start') { scl.push([t, t + 1, 1]); sda.push([t, t + 0.5, 1], [t + 0.5, t + 1, 0]); marks.push({ a: t, b: t + 1, t: 'S', cls: 'seen' }); }
      else if (s.kind === 'stop') { scl.push([t, t + 0.4, 0], [t + 0.4, t + 1, 1]); sda.push([t, t + 0.6, 0], [t + 0.6, t + 1, 1]); marks.push({ a: t, b: t + 1, t: 'P', cls: 'seen' }); }
      else { const v = s.kind === 'ack' ? (s.ok ? 0 : 1) : s.v; scl.push([t, t + 0.5, 0], [t + 0.5, t + 1, 1]); sda.push([t, t + 1, v]); marks.push({ a: t, b: t + 1, t: s.kind === 'ack' ? (s.ok ? 'A' : 'N') : String(v), cls: s.kind === 'ack' ? (s.ok ? 'ack' : 'warn') : k === f.i ? 'cur' : '' }); }
      t += 1;
    });
    scl.push([t, t + 0.01, 1]);
    return wave([{ name: 'SCL', segs: scl }, { name: 'SDA', segs: sda, marks, cls: 'hot' }], Math.max(n + 1, 12), { w: Math.max(560, n * 16 + 100) });
  } }
});

/* ---------- 第 12 课：监测站 ---------- */
D.push({
  id: 'station', stage: 11, tab: '监测站的一分钟', title: '标志驱动 + 带回差的报警', cfg: { thr: 300, mute: 7 },
  ctl: [{ k: 'thr', label: '电位器设的报警温度', min: 250, max: 320, step: 5, fmt: v => (v / 10).toFixed(1) + ' °C' }, { k: 'mute', label: '第几秒电脑发送 mute（0 = 不发）', min: 0, max: 14 }],
  prob: { d: '温度先升高、再回落（预设的一段数据）。TIM2 每秒置一次 tick；主循环看到 tick 就读温度、更新状态机、控制蜂鸣器和 LED、串口上报。高于阈值进入报警；低于阈值 − 0.5 °C 才解除；报警时收到 mute 进入静音。', look: '温度曲线上方的灰带是“回差区”：温度在这里面时，状态保持不变。底部色带是每一秒的状态。' },
  code: () => ['if (tick)', '{', '  tick = 0;', '  /* 读电位器 → thr10；读 AHT20 → t10 */', '  if (state == ST_NORMAL && t10 > thr10) state = ST_ALARM;', '  else if (state != ST_NORMAL && t10 < thr10 - 5) state = ST_NORMAL;', '  /* LED、蜂鸣器、串口上报 */', '}', 'if (cmdReady)', '{', '  if (strncmp(cmd, "mute", 4) == 0 && state == ST_ALARM) state = ST_MUTED;', '}'],
  temps: [262, 271, 283, 294, 301, 304, 302, 299, 297, 296, 298, 294, 288, 279, 270],
  build(c) {
    const code = this.code(c), F = [], T = this.temps; let st = 'N'; const hist = [];
    for (let s = 0; s < T.length; s++) {
      const t = T[s], prev = st;
      F.push({ line: 2, s, t, st, hist: hist.slice(), note: '第 ' + s + ' 秒：TIM2 置 tick，主循环开始一轮采集。温度 ' + (t / 10).toFixed(1) + ' °C，阈值 ' + (c.thr / 10).toFixed(1) + ' °C。' });
      if (st === 'N' && t > c.thr) st = 'A'; else if (st !== 'N' && t < c.thr - 5) st = 'N';
      F.push({ line: st !== prev ? (st === 'A' ? 4 : 5) : 4, s, t, st, hist: hist.slice(), note: st !== prev ? (st === 'A' ? '超过阈值：进入报警，蜂鸣器响、LED 亮。' : '低于 ' + ((c.thr - 5) / 10).toFixed(1) + ' °C：解除报警。') : (st === 'N' ? (t > c.thr - 5 && t <= c.thr ? '在阈值附近但没超过，保持正常。' : '正常。') : t >= c.thr - 5 && t <= c.thr ? '已低于阈值，但还在回差区里（没低于 ' + ((c.thr - 5) / 10).toFixed(1) + ' °C），保持' + (st === 'M' ? '静音' : '报警') + '——这就是回差的作用。' : '仍在' + (st === 'M' ? '静音' : '报警') + '状态。') });
      if (c.mute && s === c.mute) { const before = st; if (st === 'A') st = 'M'; F.push({ line: 10, s, t, st, hist: hist.slice(), note: '电脑发来 mute。' + (before === 'A' ? '当前在报警，进入静音：蜂鸣器关，LED 仍亮。' : '当前不在报警状态，命令被忽略。') }); }
      hist.push({ t, st });
      F[F.length - 1].hist = hist.slice();
    }
    return F;
  },
  vars: (f, c) => [['秒', f.s], ['t10', f.t + '（' + (f.t / 10).toFixed(1) + ' °C）'], ['thr10', c.thr], ['state', { N: 'ST_NORMAL', A: 'ST_ALARM', M: 'ST_MUTED' }[f.st]], ['蜂鸣器', f.st === 'A' ? '响' : '不响']],
  doc: { '秒': '第几次 tick（每秒一次）', t10: '温度 × 10 的整数', thr10: '报警阈值 × 10，由电位器决定', state: '状态机当前的状态', '蜂鸣器': '只在 ST_ALARM 状态下响' },
  fig: { title: '温度、阈值与状态', hint: '红线是阈值，灰带是回差区（阈值 − 0.5 °C 到阈值）。底部色带：灰 = 正常，红 = 报警，黄 = 静音。', draw(f, c) {
    const T = this.temps || [], W = 560, L = 50, R = W - 14, Tp = 14, B = 150, lo = 255, hi = 315, X = s => L + (R - L) * s / 14, Y = v => B - (B - Tp) * (v - lo) / (hi - lo);
    let s = '<rect class="tbar skip" x="' + L + '" y="' + Y(c.thr) + '" width="' + (R - L) + '" height="' + (Y(c.thr - 5) - Y(c.thr)) + '"/>' + '<line class="flimit" x1="' + L + '" x2="' + R + '" y1="' + Y(c.thr) + '" y2="' + Y(c.thr) + '"/>' + tx(R, Y(c.thr) - 4, '阈值 ' + (c.thr / 10).toFixed(1), 'fwarn', 'end');
    const pts = f.hist.map((h, k) => X(k) + ',' + Y(h.t)).join(' ');
    if (f.hist.length > 1) s += '<polyline class="fwave hot" points="' + pts + '"/>';
    f.hist.forEach((h, k) => { s += '<circle cx="' + X(k) + '" cy="' + Y(h.t) + '" r="3" fill="#c5462c"/>' + '<rect x="' + (X(k) - 15) + '" y="' + (B + 12) + '" width="30" height="12" rx="2" fill="' + ({ N: '#d8d3c2', A: '#c5462c', M: '#e8cf7a' })[h.st] + '"/>'; });
    [lo, 270, 290, 310].forEach(v => { s += tx(L - 6, Y(v) + 4, (v / 10).toFixed(0), 'fl', 'end'); });
    s += tx(L, B + 40, '秒：0 → 14', 'fl', 'start');
    return SV(W, 196, s);
  } }
});
// 让 fig.draw 里的 this 指向演示本身（station 用到 temps）
D.forEach(d => { const fn = d.fig.draw; d.fig.draw = function () { return fn.apply(d, arguments); }; });

/* ---------- 首页小动画：PWM 呼吸 ---------- */
root.MCU_HERO = function (box, cap, active) {
  let k = 0;
  const draw = () => {
    const duty = (Math.sin(k / 10 * Math.PI) + 1) / 2, W = 520, L = 40, R = W - 16, X = p => L + (R - L) * p / 3, Yc = v => 110 - 90 * v;
    let s = '';
    for (let q = 0; q < 3; q++) s += '<path class="fwave" d="M' + X(q) + ' ' + Yc(0) + ' L' + X(q + 1) + ' ' + Yc(1) + ' L' + X(q + 1) + ' ' + Yc(0) + '"/>';
    s += '<line class="flimit" x1="' + L + '" x2="' + R + '" y1="' + Yc(duty) + '" y2="' + Yc(duty) + '"/>' + tx(R, Yc(duty) - 5, 'CCR', 'fbest', 'end');
    let w = ''; for (let q = 0; q < 3; q++) w += 'M' + X(q) + ' 150 L' + X(q) + ' 130 L' + X(q + duty) + ' 130 L' + X(q + duty) + ' 150 L' + X(q + 1) + ' 150 ';
    s += '<path class="fwave hot" d="' + w + '"/>' + tx(L - 8, 144, 'PA0', 'fpin', 'end') + tx(L - 8, 64, 'CNT', 'fpin', 'end');
    s += '<circle cx="' + (W - 40) + '" cy="182" r="14" fill="rgba(255,107,61,' + (0.15 + 0.85 * duty).toFixed(2) + ')" stroke="#c5462c"/>';
    box.innerHTML = SV(W, 204, s); cap.textContent = 'CNT < CCR 时输出高电平 · 占空比 ' + Math.round(duty * 100) + '%';
  };
  draw(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; k = (k + 1) % 20; draw(); }, 160);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
