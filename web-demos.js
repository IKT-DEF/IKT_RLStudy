/* IKT · 前端开发实验台演示库（原创）。结构与 clang-demos.js 相同：
   { id, stage, tab, title, cfg, ctl, prob{d,look}, lang, code(cfg)→行数组, build(cfg)→帧数组, vars(f,cfg), doc, fig{title,hint,draw} } */
(function (root) {
'use strict';
const M$ = t => '$' + t + '$';   /* 说明文字里的算式用 LaTeX，页面上由 KaTeX 排版 */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (w, h, body) => '<svg class="fig-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + body + '</svg>';
const tx = (x, y, s, cls, a) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + ' text-anchor="' + (a || 'middle') + '">' + esc(s) + '</text>';
const ARW = '<defs><marker id="car" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c5462c"/></marker></defs>';
const box = (x, y, w, h, cls) => '<rect class="cbox ' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>';
const term = (x, y, w, h, lines, title) => { let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cterm"/>' + tx(x + 12, y + 18, title || '控制台', 'cterm-t', 'start');
  (lines || []).slice(-Math.floor((h - 26) / 18)).forEach((l, k) => { s += tx(x + 12, y + 40 + k * 18, l, /Error|错误|null|⚠/.test(l) ? 'cterm-e' : 'cterm-l', 'start'); }); return s; };
const D = [];

/* ---------- 第 1 课：从网址到页面 ---------- */
D.push({
  id: 'render', stage: 0, tab: '从网址到页面', title: '浏览器显示网页的几个阶段', cfg: { head: false },
  ctl: [{ k: 'head', label: '把 script 放进 head（不加 defer）', type: 'toggle' }],
  prob: { d: '浏览器拿到 HTML 后边读边建 DOM 树，遇到 CSS 就去请求并计算样式，遇到普通的 script 会暂停解析、先运行脚本。打开开关，看看脚本运行得太早会发生什么。', look: '上面一排是阶段，亮起的是当前阶段；下面左边是已经建好的 DOM，右边是控制台。' },
  lang: 'HTML',
  code: c => c.head ? ['<head>', '  <link rel="stylesheet" href="style.css">', '  <script src="app.js"></script>', '</head>', '<body>', '  <h1 id="title">你好</h1>', '</body>'] : ['<head>', '  <link rel="stylesheet" href="style.css">', '</head>', '<body>', '  <h1 id="title">你好</h1>', '  <script src="app.js"></script>', '</body>'],
  build(c) {
    const S = ['请求 HTML', '解析 DOM', '加载 CSS', '运行 JS', '布局', '绘制'], F = [];
    F.push({ line: 0, st: 0, dom: [], log: [], note: '输入网址回车：先通过 DNS 找到服务器地址，再请求 HTML 文件。' });
    F.push({ line: 0, st: 1, dom: ['html', 'head'], log: [], note: '开始逐行解析 HTML，建立 DOM 树。' });
    F.push({ line: 1, st: 2, dom: ['html', 'head', 'link'], log: [], note: '遇到 link：请求 style.css。CSS 下载完之前，浏览器不会把页面画出来，避免先显示无样式的页面再闪一下。' });
    if (c.head) {
      F.push({ line: 2, st: 3, dom: ['html', 'head', 'link', 'script'], log: ['app.js：查找 #title …', 'null', "TypeError: Cannot set properties of null"], err: 1, note: '遇到普通 script：暂停解析，下载并运行 app.js。此时 body 还没被解析，h1 不存在，querySelector("#title") 返回 null，接着访问它的属性就报错了。修复：把 script 移到 body 末尾，或者加 defer。' });
      F.push({ line: 5, st: 1, dom: ['html', 'head', 'link', 'script', 'body', 'h1'], log: ['app.js：查找 #title …', 'null', "TypeError: Cannot set properties of null"], err: 1, note: '脚本结束后继续解析，h1 现在才出现——已经晚了。' });
    } else {
      F.push({ line: 4, st: 1, dom: ['html', 'head', 'link', 'body', 'h1'], log: [], note: '解析 body，h1 加入 DOM 树。' });
      F.push({ line: 5, st: 3, dom: ['html', 'head', 'link', 'body', 'h1', 'script'], log: ['app.js：查找 #title …', '找到 <h1>，修改文字'], note: '脚本在 body 末尾，运行时 h1 已经存在，querySelector 能找到它。' });
    }
    F.push({ line: 6, st: 4, dom: F[F.length - 1].dom, log: F[F.length - 1].log, err: F[F.length - 1].err, note: '布局：根据 DOM 和 CSS 计算每个元素的位置和大小。' });
    F.push({ line: 6, st: 5, dom: F[F.length - 1].dom, log: F[F.length - 1].log, err: F[F.length - 1].err, done: 1, note: '绘制：把计算结果画到屏幕上，页面出现了。' });
    F.forEach(f => { f.S = S; });
    return F;
  },
  vars: f => [['阶段', f.S[f.st]], ['DOM 节点数', f.dom.length], ['JS 报错', f.err ? '有' : '无']],
  doc: { '阶段': '浏览器当前在做的事', 'DOM 节点数': '目前已经解析出来的元素个数', 'JS 报错': '控制台里是否出现了红色错误' },
  fig: { title: '渲染流程', hint: '普通 script 会阻塞解析；放在 body 末尾或加 defer，就能保证运行时元素已经存在。', draw(f) {
    let s = ARW; f.S.forEach((n, k) => { const x = 8 + k * 92; s += box(x, 8, 82, 32, k === f.st ? (f.err && k === 3 ? 'dead' : 'hot') : k < f.st || f.done ? 'ok' : '') + tx(x + 41, 29, n, 'cval sm'); if (k < 5) s += '<path class="carrow" d="M' + (x + 83) + ' 24 L' + (x + 91) + ' 24" marker-end="url(#car)"/>'; });
    f.dom.forEach((n, k) => { const d = n === 'html' ? 0 : ['head', 'body'].includes(n) ? 1 : 2; s += tx(14 + d * 18, 70 + k * 18, '<' + n + '>', 'cval sm', 'start'); });
    s += term(200, 54, 350, 130, f.log);
    return SV(560, 190, s);
  } }
});

/* ---------- 第 2 课：HTML → DOM 树 ---------- */
D.push({
  id: 'domtree', stage: 1, tab: 'DOM 树', title: '标签怎样变成一棵树', cfg: { bad: false },
  ctl: [{ k: 'bad', label: '把 </li> 都删掉（标签不闭合）', type: 'toggle' }],
  prob: { d: '浏览器按开始标签和结束标签确定父子关系：在一个元素的开始和结束标签之间的，都是它的子孙。省略某些结束标签时，浏览器会按规则自动补全——有时补出来的结果和你想的不一样，所以最好每个标签都写完整。', look: '右边是逐行建立的 DOM 树，新加入的节点高亮，缩进表示层级。' },
  lang: 'HTML',
  code: c => ['<main>', '  <h2>技能</h2>', '  <ul>', '    <li>C 语言' + (c.bad ? '' : '</li>'), '    <li>Python' + (c.bad ? '' : '</li>'), '  </ul>', '  <p>持续更新中</p>', '</main>'],
  build(c) {
    const T = [], F = [], add = (name, d, line, note) => { T.push([name, d]); F.push({ line, T: T.slice(), hot: T.length - 1, note }); };
    add('main', 0, 0, 'main 成为根节点（这里省略了 html 和 body）。');
    add('h2「技能」', 1, 1, 'h2 在 main 里面，是 main 的子节点；文字“技能”是 h2 的文本子节点。');
    add('ul', 1, 2, 'ul 也是 main 的子节点，和 h2 是兄弟。');
    add('li「C 语言」', 2, 3, c.bad ? 'li 没写结束标签。浏览器先把它当作仍然打开的元素。' : 'li 是 ul 的子节点。');
    add('li「Python」', 2, 4, c.bad ? '遇到新的 li 时，浏览器按规则自动结束上一个 li，所以两个 li 仍然是兄弟。li 的结束标签可以省略是 HTML 的特例，大多数元素不行。' : '第二个 li，和上一个是兄弟节点。');
    F.push({ line: 5, T: T.slice(), hot: -1, note: c.bad ? '遇到 </ul>，浏览器自动结束仍然打开的 li，再结束 ul。结果和完整写法一样——但别依赖这种自动补全。' : 'ul 结束。' });
    add('p「持续更新中」', 1, 6, 'p 回到 main 这一层，和 h2、ul 是兄弟。');
    F.push({ line: 7, T: T.slice(), hot: -1, note: 'DOM 树完成：main 有 3 个子节点，ul 有 2 个子节点。在开发者工具的元素面板里看到的就是这棵树。' });
    return F;
  },
  vars: f => [['节点数', f.T.length], ['最新节点', f.hot >= 0 ? f.T[f.hot][0] : '—'], ['层级', f.hot >= 0 ? f.T[f.hot][1] : '—']],
  doc: { '节点数': '已经建立的元素节点个数', '最新节点': '刚刚加入树中的节点', '层级': '0 是根节点，数字越大嵌套越深' },
  fig: { title: 'DOM 树', hint: '缩进相同的节点是兄弟，往右缩进一层的是子节点。', draw(f) {
    let s = ''; f.T.forEach(([n, d], k) => { const x = 14 + d * 40, y = 10 + k * 34; s += box(x, y, 170, 26, k === f.hot ? 'new' : '') + tx(x + 10, y + 18, n, 'cval sm', 'start');
      if (d > 0) { let pk = k - 1; while (pk >= 0 && f.T[pk][1] >= d) pk--; if (pk >= 0) s += '<path class="carrow" d="M' + (x - 20) + ' ' + (10 + pk * 34 + 26) + ' L' + (x - 20) + ' ' + (y + 13) + ' L' + x + ' ' + (y + 13) + '" fill="none"/>'; } });
    return SV(300, 20 + Math.max(1, f.T.length) * 34, s);
  } }
});

/* ---------- 第 3 课：盒模型 ---------- */
D.push({
  id: 'boxmodel', stage: 2, tab: '盒模型', title: '这个盒子到底多宽', cfg: { pd: 20, bd: 5, mg: 16, bb: false },
  ctl: [{ k: 'pd', label: 'padding', min: 0, max: 40 }, { k: 'bd', label: 'border', min: 0, max: 12 }, { k: 'mg', label: 'margin', min: 0, max: 40 }, { k: 'bb', label: 'box-sizing: border-box', type: 'toggle' }],
  prob: { d: '同样写了 width: 200px，盒子实际占多宽，取决于 box-sizing。默认的 content-box 里 width 只是内容的宽度，padding 和 border 还要另外加上；border-box 则把它们都算进 width 里。', look: '图中由内到外：绿色是内容，红框以内、绿色以外是 padding 和 border，虚线框是 margin 的边界。下面标出了各部分的宽度。' },
  lang: 'CSS',
  code: c => ['.box {', c.bb ? '  box-sizing: border-box;' : '  /* box-sizing: content-box;（默认） */', '  width: 200px;', '  padding: ' + c.pd + 'px;', '  border: ' + c.bd + 'px solid;', '  margin: ' + c.mg + 'px;', '}'],
  build(c) {
    const inner = c.bb ? Math.max(0, 200 - 2 * c.pd - 2 * c.bd) : 200, border = inner + 2 * c.pd + 2 * c.bd, outer = border + 2 * c.mg;
    const F = [{ line: 1, k: 0, inner, border, outer, note: c.bb ? 'border-box：接下来写的 width 是“边框盒”的宽度。' : '默认 content-box：接下来写的 width 只是内容区的宽度。' },
      { line: 2, k: 1, inner, border, outer, note: 'width: 200px → ' + (c.bb ? '边框盒宽 200px，内容区要扣掉 padding 和 border。' : '内容区宽 200px。') },
      { line: 3, k: 2, inner, border, outer, note: 'padding 左右各 ' + c.pd + 'px。' + (c.bb ? '内容区被压缩。' : '盒子变宽 ' + 2 * c.pd + 'px。') },
      { line: 4, k: 3, inner, border, outer, note: 'border 左右各 ' + c.bd + 'px。看得见的盒子宽 ' + border + 'px。' },
      { line: 5, k: 4, inner, border, outer, note: 'margin 左右各 ' + c.mg + 'px：透明，只负责和别的元素拉开距离。占用的总宽度 ' + outer + 'px。' }];
    if (c.bb && 2 * c.pd + 2 * c.bd > 200) F[4].note += ' 注意：padding 和 border 已经超过 200px，内容区被压到 0。';
    return F;
  },
  vars: f => [['内容宽', f.inner + 'px'], ['可见宽（含边框）', f.border + 'px'], ['占用总宽', f.outer + 'px']],
  doc: { '内容宽': '文字和图片实际能用的宽度', '可见宽（含边框）': '能看到的盒子宽度，开发者工具里显示的元素宽度', '占用总宽': '加上 margin 后在布局中占据的宽度' },
  fig: { title: '盒模型', hint: '默认 content-box 下，padding 和 border 会让盒子比 width 更宽。', draw(f) {
    const sc = 1.3, ox = 10, oy = 10, H = 150, mg = (f.outer - f.border) / 2, bdpd = (f.border - f.inner) / 2;
    let s = '<rect x="' + ox + '" y="' + oy + '" width="' + f.outer * sc + '" height="' + H + '" rx="4" fill="none" stroke="#c5462c" stroke-dasharray="4 3"/>';
    const bx = ox + mg * sc, by = oy + Math.min(mg * sc, 30);
    s += '<rect class="cbox' + (f.k >= 2 ? ' hot' : '') + '" x="' + bx + '" y="' + by + '" width="' + f.border * sc + '" height="' + (H - 2 * (by - oy)) + '" rx="2"/>';
    const ix = bx + bdpd * sc, iy = by + Math.min(bdpd * sc, 30), ih = Math.max(14, H - 2 * (iy - oy));
    s += '<rect class="cbox ok" x="' + ix + '" y="' + iy + '" width="' + Math.max(1, f.inner * sc) + '" height="' + ih + '" rx="2"/>' + tx(ix + f.inner * sc / 2, iy + ih / 2 + 5, '内容 ' + f.inner, 'cval sm');
    s += tx(ox, oy + H + 24, '总宽 ' + f.outer + ' = 外边距 ' + 2 * mg + ' + 可见宽 ' + f.border + '（其中内容 ' + f.inner + '）', 'caddr', 'start');
    return SV(Math.max(380, f.outer * sc + 20), H + 40, s);
  } }
});

/* ---------- 第 4 课：Flex 对齐 ---------- */
D.push({
  id: 'flex', stage: 3, tab: 'Flex 对齐', title: '主轴、交叉轴与三个方块', cfg: { dir: 'row', jc: 'space-between', ai: 'center' },
  ctl: [{ k: 'dir', label: 'flex-direction', type: 'select', opts: [['row', 'row（横向）'], ['column', 'column（纵向）']] },
    { k: 'jc', label: 'justify-content（主轴）', type: 'select', opts: [['flex-start', 'flex-start'], ['center', 'center'], ['flex-end', 'flex-end'], ['space-between', 'space-between'], ['space-around', 'space-around']] },
    { k: 'ai', label: 'align-items（交叉轴）', type: 'select', opts: [['stretch', 'stretch'], ['flex-start', 'flex-start'], ['center', 'center'], ['flex-end', 'flex-end']] }],
  prob: { d: '单步执行，看每加一条属性，三个方块的位置怎么变。特别注意：把 flex-direction 改成 column 后，justify-content 和 align-items 管的方向对调了。', look: '容器下方（纵向时在右侧）的红色箭头表示主轴方向，和它垂直的就是交叉轴。' },
  lang: 'CSS',
  code: c => ['.box {', '  display: flex;', '  flex-direction: ' + c.dir + ';', '  justify-content: ' + c.jc + ';', '  align-items: ' + c.ai + ';', '}'],
  build(c) {
    const CW = 320, CH = 170, W = [60, 90, 50], H = [40, 70, 30];
    function lay(flex, dir, jc, ai) {
      if (!flex) { let y = 0; return W.map((w, i) => { const r = { x: 0, y, w: CW, h: H[i] }; y += H[i]; return r; }); }
      const row = dir === 'row', M = row ? CW : CH, C = row ? CH : CW, ms = row ? W : H, cs = row ? H : W;
      const free = M - ms.reduce((a, b) => a + b, 0); let start = 0, gap = 0;
      if (jc === 'center') start = free / 2; else if (jc === 'flex-end') start = free; else if (jc === 'space-between') gap = free / 2; else if (jc === 'space-around') { gap = free / 3; start = gap / 2; }
      let p = start; return ms.map((m, i) => { const cz = ai === 'stretch' ? C : cs[i], co = ai === 'center' ? (C - cz) / 2 : ai === 'flex-end' ? C - cz : 0; const r = row ? { x: p, y: co, w: m, h: cz } : { x: co, y: p, w: cz, h: m }; p += m + gap; return r; });
    }
    return [
      { line: 0, R: lay(false), dir: null, note: '还没设置 display: flex：三个 div 是块级元素，各占一整行，从上往下排。' },
      { line: 1, R: lay(true, 'row', 'flex-start', 'stretch'), dir: 'row', note: 'display: flex：子元素变成弹性项目，默认沿横向主轴排成一行，并在交叉轴方向拉伸（stretch）到容器高度。' },
      { line: 2, R: lay(true, c.dir, 'flex-start', 'stretch'), dir: c.dir, note: c.dir === 'row' ? '主轴是横向（默认值）。' : '主轴变成纵向：项目从上往下排，交叉轴变成了横向。' },
      { line: 3, R: lay(true, c.dir, c.jc, 'stretch'), dir: c.dir, note: 'justify-content: ' + c.jc + ' 控制项目在主轴（' + (c.dir === 'row' ? '横向' : '纵向') + '）上的分布。' },
      { line: 4, R: lay(true, c.dir, c.jc, c.ai), dir: c.dir, note: 'align-items: ' + c.ai + ' 控制项目在交叉轴（' + (c.dir === 'row' ? '纵向' : '横向') + '）上的对齐。' + (c.ai === 'stretch' ? '拉伸时项目会填满交叉轴方向。' : '') }];
  },
  vars: f => [['主轴', f.dir ? (f.dir === 'row' ? '横向 →' : '纵向 ↓') : '（不是弹性容器）'], ['方块 1 位置', Math.round(f.R[0].x) + ', ' + Math.round(f.R[0].y)]],
  doc: { '主轴': 'flex-direction 决定的排列方向', '方块 1 位置': '第一个方块左上角相对容器的坐标（px）' },
  fig: { title: '弹性容器', hint: 'justify-content 管主轴，align-items 管交叉轴。', draw(f) {
    const ox = 14, oy = 14; let s = ARW + '<rect x="' + ox + '" y="' + oy + '" width="320" height="170" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/>';
    if (f.dir) s += f.dir === 'row' ? '<path class="carrow" d="M' + ox + ' ' + (oy + 186) + ' L' + (ox + 316) + ' ' + (oy + 186) + '" marker-end="url(#car)"/>' + tx(ox + 330, oy + 190, '主轴', 'caddr', 'start') : '<path class="carrow" d="M' + (ox + 330) + ' ' + oy + ' L' + (ox + 330) + ' ' + (oy + 166) + '" marker-end="url(#car)"/>' + tx(ox + 338, oy + 90, '主轴', 'caddr', 'start');
    f.R.forEach((r, i) => { s += box(ox + r.x, oy + r.y, r.w, r.h, ['hot', 'ok', 'new'][i]) + tx(ox + r.x + r.w / 2, oy + r.y + r.h / 2 + 5, i + 1, 'cval sm'); });
    return SV(400, 214, s);
  } }
});

/* ---------- 第 5 课：Grid 列宽计算 ---------- */
D.push({
  id: 'grid', stage: 4, tab: 'Grid 列宽', title: 'fr、固定宽度与自动列数', cfg: { tpl: 'fr3', w: 520, span: true },
  ctl: [{ k: 'tpl', label: 'grid-template-columns', type: 'select', opts: [['fr3', 'repeat(3, 1fr)'], ['fix', '120px 1fr 2fr'], ['auto', 'repeat(auto-fill, minmax(120px, 1fr))']] }, { k: 'w', label: '容器宽度（px）', min: 260, max: 640 }, { k: 'span', label: '第 1 个格子 grid-column: span 2', type: 'toggle' }],
  prob: { d: 'Grid 先确定每一列有多宽，再把子元素依次放进格子。fr 分的是“扣掉固定宽度和间距之后剩下的空间”；auto-fill 会根据容器宽度自动决定放几列。', look: '上面的标尺是计算出的列宽；下面是 7 个子元素按顺序自动放置的结果。' },
  lang: 'CSS',
  code: c => ['.wall {', '  display: grid;', '  grid-template-columns: ' + { fr3: 'repeat(3, 1fr)', fix: '120px 1fr 2fr', auto: 'repeat(auto-fill, minmax(120px, 1fr))' }[c.tpl] + ';', '  gap: 10px;', '}', c.span ? '.wall > :first-child { grid-column: span 2; }' : '/* 所有格子都只占 1 列 */'],
  build(c) {
    const W = c.w, g = 10; let cols, why;
    if (c.tpl === 'fr3') { const fr = (W - 2 * g) / 3; cols = [fr, fr, fr]; why = '扣掉 2 个间距 ' + 2 * g + 'px，剩下 ' + (W - 2 * g) + 'px 平分成 3 份，每列 ' + fr.toFixed(1) + 'px。'; }
    else if (c.tpl === 'fix') { const rest = W - 120 - 2 * g, fr = rest / 3; cols = [120, fr, 2 * fr]; why = '先扣掉固定的 120px 和 2 个间距，剩下 ' + rest + 'px 按 1:2 分：' + fr.toFixed(1) + 'px 和 ' + (2 * fr).toFixed(1) + 'px。' + (rest < 0 ? '剩余空间不够，fr 列会被压到 0。' : ''); if (rest < 0) cols = [120, 0, 0]; }
    else { const n = Math.max(1, Math.floor((W + g) / (120 + g))), cw = (W - g * (n - 1)) / n; cols = Array(n).fill(cw); why = '每列至少 120px：' + M$('\\lfloor(' + W + '+10)\\div(120+10)\\rfloor') + '，能放 ' + n + ' 列；多出的空间平分，每列 ' + cw.toFixed(1) + 'px。'; }
    const n = cols.length, occ = [], P = []; const sp = c.span ? Math.min(2, n) : 1;
    let r = 0, col = 0;
    for (let i = 0; i < 7; i++) { const s = i === 0 ? sp : 1;
      for (;;) { if (col + s > n) { r++; col = 0; continue; } let ok = true; for (let k = 0; k < s; k++) if ((occ[r] || [])[col + k]) ok = false; if (ok) break; col++; }
      for (let k = 0; k < s; k++) { occ[r] = occ[r] || []; occ[r][col + k] = 1; } P.push({ r, c: col, s }); col += s; }
    const F = [{ line: 1, cols: null, P: [], W, note: 'display: grid：先要确定列的定义。' },
      { line: 2, cols, P: [], W, note: why },
      { line: 3, cols, P: [], W, note: '列与列之间留 10px 的间距（gap），间距不属于任何一列。' }];
    P.forEach((p, i) => F.push({ line: i === 0 ? 5 : 4, cols, P: P.slice(0, i + 1), W, hot: i, note: '第 ' + (i + 1) + ' 个子元素放在第 ' + (p.r + 1) + ' 行、第 ' + (p.c + 1) + ' 列' + (p.s > 1 ? '，横跨 ' + p.s + ' 列。' : '。') + (i === 1 && sp > 1 ? '它排在“精选”之后的空位里。' : '') }));
    return F;
  },
  vars: f => [['列数', f.cols ? f.cols.length : '—'], ['每列宽度', f.cols ? f.cols.map(x => Math.round(x)).join(' / ') : '—'], ['已放置', f.P.length + ' / 7']],
  doc: { '列数': 'grid-template-columns 计算出的列数', '每列宽度': '每一列的实际宽度（px，取整）', '已放置': '已经自动放进格子的子元素个数' },
  fig: { title: '网格', hint: '列宽 = (容器宽 − 固定宽度 − 间距) 按 fr 比例分配。', draw(f) {
    const sc = 0.62, ox = 10; let s = '<rect x="' + ox + '" y="8" width="' + f.W * sc + '" height="10" fill="currentColor" opacity=".08"/>';
    if (!f.cols) return SV(420, 40, s);
    const xs = []; let x = 0; f.cols.forEach(w => { xs.push(x); x += w + 10; });
    f.cols.forEach((w, k) => { s += '<rect class="cbar cmp" x="' + (ox + xs[k] * sc) + '" y="8" width="' + Math.max(1, w * sc) + '" height="10"/>'; });
    f.P.forEach((p, i) => { const x0 = xs[p.c], w = xs[p.c + p.s - 1] + f.cols[p.c + p.s - 1] - x0; s += box(ox + x0 * sc, 28 + p.r * 40, Math.max(2, w * sc), 32, i === f.hot ? 'hot' : i === 0 && p.s > 1 ? 'new' : 'ok') + tx(ox + (x0 + w / 2) * sc, 49 + p.r * 40, i === 0 ? '精选' : i + 1, 'cval sm'); });
    const rows = f.P.length ? Math.max(...f.P.map(p => p.r)) + 1 : 0;
    return SV(Math.max(420, f.W * sc + 20), 36 + Math.max(1, rows) * 40, s);
  } }
});

/* ---------- 第 6 课：媒体查询 ---------- */
D.push({
  id: 'media', stage: 5, tab: '媒体查询', title: '屏幕多宽时切换成两栏', cfg: { w: 390, vp: true },
  ctl: [{ k: 'w', label: '设备屏幕宽度（px）', min: 320, max: 1200 }, { k: 'vp', label: '写了 viewport 的 meta 标签', type: 'toggle' }],
  prob: { d: '浏览器拿到屏幕宽度后，检查每个媒体查询的条件是否成立。手机上如果没有写 viewport 的 meta 标签，浏览器会假装屏幕有 980px 宽，排好版之后再整体缩小——媒体查询也就按 980px 判断了。', look: '左边是浏览器用来排版的“布局宽度”，右边是页面在这台设备上的样子。' },
  lang: 'HTML',
  code: () => ['<meta name="viewport" content="width=device-width, initial-scale=1">', '<style>', '  .layout { display: grid; gap: 16px; }', '  @media (min-width: 760px) {', '    .layout { grid-template-columns: 1fr 260px; }', '  }', '</style>'],
  build(c) {
    const mobile = c.w < 980, lw = c.vp || !mobile ? c.w : 980, two = lw >= 760, scale = c.w / lw;
    return [
      { line: 0, lw, two: false, scale: 1, st: 0, note: c.vp ? 'viewport 设置为 device-width：布局宽度 = 设备宽度 ' + c.w + 'px。' : (mobile ? '没有 viewport 设置：手机浏览器按 980px 的布局宽度排版。' : '没有 viewport 设置，但这是宽屏设备，布局宽度就是窗口宽度。') },
      { line: 2, lw, two: false, scale, st: 1, note: '默认样式（移动优先）：单列布局。' },
      { line: 3, lw, two, scale, st: 2, note: '检查 (min-width: 760px)：布局宽度 ' + lw + 'px ' + (two ? '≥ 760，条件成立。' : '< 760，条件不成立，里面的样式不生效。') },
      { line: two ? 4 : 5, lw, two, scale, st: 3, note: (two ? '切换成两栏：正文在左、侧栏在右。' : '保持单列：侧栏在正文下面。') + (scale < 1 ? ' 最后按 ' + c.w + ' ÷ ' + lw + ' ≈ ' + scale.toFixed(2) + ' 整体缩小显示——字会小得看不清，这就是忘写 viewport 的后果。' : '') }];
  },
  vars: f => [['布局宽度', f.lw + 'px'], ['媒体查询', f.st >= 2 ? (f.two ? '成立' : '不成立') : '未检查'], ['缩放', f.scale < 1 ? '×' + f.scale.toFixed(2) : '无']],
  doc: { '布局宽度': '浏览器排版时使用的宽度，媒体查询按它判断', '媒体查询': 'min-width: 760px 是否成立', '缩放': '排好版后是否被整体缩小显示' },
  fig: { title: '设备上的页面', hint: '断点按内容决定；手机页面一定要写 viewport。', draw(f) {
    const dw = Math.min(360, Math.max(120, f.lw * f.scale * 0.3)), ox = 10, oy = 10, lw = dw / f.scale; let s = '<rect x="' + ox + '" y="' + oy + '" width="' + dw + '" height="170" rx="8" fill="none" stroke="currentColor" stroke-opacity=".4"/>';
    const k = dw / lw, pad = 8 * k + 2, h1 = Math.max(6, 18 * k);
    s += '<rect class="cbox hot" x="' + (ox + pad) + '" y="' + (oy + pad) + '" width="' + (dw * 0.7) + '" height="' + h1 + '"/>';
    if (f.st >= 1) { if (f.two && f.st >= 3) { const sw = Math.min(dw * 0.35, 260 / lw * dw); s += box(ox + pad, oy + pad * 2 + h1, Math.max(10, dw - 3 * pad - sw), 110 * Math.min(1, k + .4), 'ok') + box(ox + dw - pad - sw, oy + pad * 2 + h1, sw, 110 * Math.min(1, k + .4), 'new'); }
      else { s += box(ox + pad, oy + pad * 2 + h1, dw - 2 * pad, 60 * Math.min(1, k + .4), 'ok') + box(ox + pad, oy + pad * 3 + h1 + 60 * Math.min(1, k + .4), dw - 2 * pad, 40 * Math.min(1, k + .4), 'new'); } }
    s += tx(ox + dw + 16, 40, '设备宽 ' + Math.round(f.lw * f.scale) + 'px', 'fl', 'start') + tx(ox + dw + 16, 62, '布局宽 ' + f.lw + 'px', 'fl', 'start');
    return SV(ox + dw + 160, 190, s);
  } }
});

/* ---------- 第 7 课：map / filter / reduce ---------- */
D.push({
  id: 'arrays', stage: 6, tab: '数组方法链', title: 'map → filter → reduce', cfg: { arr: '58 92 77 45 81' },
  ctl: [{ k: 'arr', label: '原始分数（空格分隔，最多 8 个）', type: 'text' }],
  prob: { d: '每个数组方法都返回一个新数组（reduce 返回一个值），原数组不变。这里先给每人加 5 分（不超过 100），再挑出及格的，最后求和。', look: '每一行是一个中间结果，当前正在处理的元素高亮。' },
  code: () => ['const raw = [...];', 'const curved = raw.map(x => Math.min(100, x + 5));', 'const passed = curved.filter(x => x >= 60);', 'const sum = passed.reduce((s, x) => s + x, 0);', 'console.log(passed.length, sum);'],
  build(c) {
    const raw = String(c.arr || '').split(/[\s,，]+/).filter(Boolean).map(Number).filter(n => !isNaN(n)).slice(0, 8);
    const F = [{ line: 0, rows: [['raw', raw]], note: '原始数组 [' + raw.join(', ') + ']。' }], cur = [];
    raw.forEach((x, i) => { cur.push(Math.min(100, x + 5)); F.push({ line: 1, rows: [['raw', raw], ['curved', cur.slice()]], hi: [0, i], note: 'map：' + x + ' → Math.min(100, ' + (x + 5) + ') = ' + cur[i] + '。' }); });
    const pass = [];
    cur.forEach((x, i) => { const ok = x >= 60; if (ok) pass.push(x); F.push({ line: 2, rows: [['raw', raw], ['curved', cur], ['passed', pass.slice()]], hi: [1, i], note: 'filter：' + x + (ok ? ' ≥ 60，保留。' : ' < 60，丢掉。') }); });
    let s = 0; pass.forEach((x, i) => { s += x; F.push({ line: 3, rows: [['raw', raw], ['curved', cur], ['passed', pass]], hi: [2, i], acc: s, note: 'reduce：累加器 s = ' + (s - x) + ' + ' + x + ' = ' + s + '。' }); });
    F.push({ line: 4, rows: [['raw', raw], ['curved', cur], ['passed', pass]], acc: s, out: pass.length + ' ' + s, note: '输出 ' + pass.length + ' ' + s + '。注意 raw 始终没有被修改。' });
    return F;
  },
  vars: f => [['当前数组', f.rows[f.rows.length - 1][0]], ['累加器 s', f.acc ?? '—'], ['输出', f.out || '—']],
  doc: { '当前数组': '这一步正在生成的数组', '累加器 s': 'reduce 每一步累积的结果', '输出': 'console.log 打印的内容' },
  fig: { title: '中间结果', hint: '方法链的每一步都产生新数组。', draw(f) {
    let s = ''; f.rows.forEach(([n, a], r) => { s += tx(10, 32 + r * 44, n, 'cname', 'start'); a.forEach((v, k) => { s += box(80 + k * 46, 12 + r * 44, 40, 32, f.hi && f.hi[0] === r && f.hi[1] === k ? 'hot' : r === 2 ? 'ok' : '') + tx(100 + k * 46, 33 + r * 44, v, 'cval sm'); }); });
    if (f.acc != null) s += tx(10, 26 + 3 * 44, 's = ' + f.acc, 'fbest', 'start');
    return SV(470, 40 + 3 * 44, s);
  } }
});

/* ---------- 第 8 课：事件冒泡 ---------- */
D.push({
  id: 'bubble', stage: 7, tab: '事件冒泡', title: '一次点击，经过哪些元素', cfg: { tgt: 'btn', stop: false },
  ctl: [{ k: 'tgt', label: '点击的位置', type: 'select', opts: [['btn', '“删除”按钮'], ['span', '条目文字'], ['ul', '列表空白处']] }, { k: 'stop', label: '在 li 的监听器里调用 e.stopPropagation()', type: 'toggle' }],
  prob: { d: '点击发生后，事件先送到被点击的元素（e.target），然后一层层传给父元素，这就是冒泡。在父元素 ul 上监听，就能处理所有子元素的点击——事件委托。stopPropagation 会让冒泡在当前元素停下。', look: '从内到外是 button → li → ul → body，亮起的是事件当前到达的元素。' },
  code: () => ['li.addEventListener("click", e => {', '  // e.stopPropagation();', '  console.log("li 收到");', '});', 'ul.addEventListener("click", e => {', '  console.log("ul 收到，target =", e.target.tagName);', '});'],
  build(c) {
    const chain = c.tgt === 'btn' ? ['button', 'li', 'ul', 'body'] : c.tgt === 'span' ? ['span', 'li', 'ul', 'body'] : ['ul', 'body'];
    const tg = chain[0].toUpperCase(), F = [{ line: 0, at: 0, chain, log: [], note: '点击了 ' + chain[0] + '，它就是 e.target。事件从这里开始往外冒泡。' }]; const log = [];
    for (let i = 1; i < chain.length; i++) {
      const el = chain[i];
      if (el === 'li') { log.push('li 收到'); F.push({ line: 2, at: i, chain, log: log.slice(), note: '冒泡到 li，li 的监听器运行。' }); if (c.stop) { F.push({ line: 1, at: i, chain, log: log.slice(), stopped: 1, note: 'stopPropagation()：冒泡到此为止，ul 和 body 都收不到这次点击了。事件委托就失效了——不要随手阻止冒泡。' }); return F; } }
      else if (el === 'ul') { log.push('ul 收到，target = ' + tg); F.push({ line: 5, at: i, chain, log: log.slice(), note: '冒泡到 ul。e.target 仍然是最初被点击的 ' + chain[0] + '，所以 ul 可以判断用户点的是哪一项。' }); }
      else F.push({ line: 6, at: i, chain, log: log.slice(), note: '继续冒泡到 body，然后是 html、document——这些元素上没有监听器，什么也不发生。' });
    }
    return F;
  },
  vars: f => [['e.target', f.chain[0]], ['当前到达', f.chain[f.at]], ['冒泡', f.stopped ? '已停止' : '进行中']],
  doc: { 'e.target': '最初被点击的元素，冒泡过程中不变', '当前到达': '事件此刻所在的元素（e.currentTarget）', '冒泡': '是否被 stopPropagation 中止' },
  fig: { title: '冒泡路径', hint: '事件从里往外传，同一次点击可以被多个祖先元素处理。', draw(f) {
    const all = ['body', 'ul', 'li', f.chain[0] === 'span' ? 'span' : 'button']; let s = '';
    all.forEach((n, d) => { const inChain = f.chain.indexOf(n), x = 10 + d * 34, y = 10 + d * 26, w = 300 - d * 68, h = 150 - d * 40; if (w < 60) return;
      s += '<rect class="cbox ' + (inChain === f.at ? (f.stopped ? 'dead' : 'hot') : inChain >= 0 && inChain < f.at ? 'ok' : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>' + tx(x + 8, y + 16, n, 'cname', 'start'); });
    s += term(330, 10, 220, 150, f.log);
    return SV(560, 170, s);
  } }
});

/* ---------- 第 9 课：表单校验顺序 ---------- */
D.push({
  id: 'validate', stage: 8, tab: '表单校验', title: '提交时，规则一条条检查', cfg: { case: 'sid' },
  ctl: [{ k: 'case', label: '填写情况', type: 'select', opts: [['empty', '姓名没填'], ['sid', '学号只有 5 位'], ['email', '邮箱少了 @'], ['pw', '两次密码不一致'], ['ok', '全部正确']] }],
  prob: { d: '点“提交”后，浏览器按顺序检查每个字段的内置规则（required、pattern、type="email"……），自定义规则由 JS 用 setCustomValidity 设置。遇到第一个不合格的字段，就停下来显示提示，表单不会提交。', look: '每一行是一个字段，✓ 通过，✗ 不通过，灰色是还没检查到。' },
  lang: 'HTML',
  code: () => ['<input name="name" required>', '<input name="sid" required pattern="\\d{10}">', '<input name="email" type="email" required>', '<input name="pw" type="password" minlength="8">', '<input id="pw2" type="password">  <!-- JS：两次是否一致 -->', 'form.reportValidity()'],
  build(c) {
    const fields = [['姓名', c.case === 'empty' ? '' : '小明', c.case !== 'empty', '请填写此字段'], ['学号', c.case === 'sid' ? '12345' : '2025000001', c.case !== 'sid', '请与所请求的格式保持一致（10 位数字）'], ['邮箱', c.case === 'email' ? 'ming.example.com' : 'ming@example.com', c.case !== 'email', '请在电子邮件地址中包括“@”'], ['密码', '••••••••', true, ''], ['确认密码', c.case === 'pw' ? '•••••••x' : '••••••••', c.case !== 'pw', '两次输入的密码不一致（setCustomValidity）']];
    const F = [], res = [];
    for (let i = 0; i < fields.length; i++) { res.push(fields[i][2] ? 1 : 0); F.push({ line: i, res: res.slice(), fields, msg: fields[i][2] ? '' : fields[i][3], note: fields[i][0] + '：“' + fields[i][1] + '” ' + (fields[i][2] ? '通过。' : '不通过，提示“' + fields[i][3] + '”。后面的字段不再检查，焦点移到这里。') }); if (!fields[i][2]) break; }
    const ok = res.every(Boolean) && res.length === fields.length;
    F.push({ line: 5, res: res.slice(), fields, msg: F[F.length - 1].msg, done: ok, note: ok ? 'reportValidity() 返回 true：全部通过，执行提交后的逻辑。别忘了服务器端还要再校验一次。' : 'reportValidity() 返回 false：提交被阻止。' });
    return F;
  },
  vars: f => [['已检查', f.res.length + ' / 5'], ['结果', f.done ? '可以提交' : f.res.includes(0) ? '有错误' : '检查中'], ['提示', f.msg || '—']],
  doc: { '已检查': '已经检查过的字段数', '结果': '表单最终能否提交', '提示': '浏览器显示给用户的错误信息' },
  fig: { title: '字段检查', hint: '能用 HTML 属性表达的规则，就交给浏览器检查。', draw(f) {
    let s = ''; f.fields.forEach((fl, k) => { const st = f.res[k], y = 8 + k * 32; s += box(10, y, 360, 26, st === undefined ? '' : st ? 'ok' : 'dead') + tx(20, y + 18, fl[0] + '：' + fl[1], 'cval sm', 'start') + tx(390, y + 18, st === undefined ? '' : st ? '✓' : '✗', st ? 'fbest' : 'fl', 'start'); });
    return SV(420, 172, s);
  } }
});

/* ---------- 第 10 课：await 的执行顺序 ---------- */
D.push({
  id: 'async', stage: 9, tab: '异步时间线', title: 'A、B、C、D 按什么顺序打印', cfg: { fail: false, ms: 300 },
  ctl: [{ k: 'ms', label: '网络耗时（毫秒）', min: 50, max: 1500 }, { k: 'fail', label: '服务器返回 404', type: 'toggle' }],
  prob: { d: 'await 只会暂停它所在的 async 函数，不会冻结整个页面。函数暂停期间，外面的代码继续执行；数据回来后，函数才从 await 的下一行接着运行。', look: '下面的时间线：上面一行是主线程在执行的代码，下面一行是网络请求。右边是控制台的打印顺序。' },
  code: () => ['async function load() {', '  console.log("B 开始请求");', '  const res = await fetch("courses.json");', '  if (!res.ok) throw new Error(res.status);', '  console.log("C 数据到了");', '}', 'console.log("A");', 'load().catch(e => console.log("E 出错", e.message));', 'console.log("D 页面继续响应");'],
  build(c) {
    const F = [], log = [], push = (line, t, note, net) => F.push({ line, t, log: log.slice(), net, note });
    log.push('A'); push(6, 0, '先执行 load 外面的第一行，打印 A。');
    push(7, 1, '调用 load()，进入函数。');
    log.push('B 开始请求'); push(1, 2, '打印 B。');
    push(2, 3, '发出请求，遇到 await：load 在这里暂停，把控制权交还给调用者。', 1);
    log.push('D 页面继续响应'); push(8, 4, 'load 外面的代码继续执行，打印 D。这段时间里页面可以正常滚动、点击。', 1);
    push(2, 5, '等待网络……（' + c.ms + ' 毫秒）', 1);
    if (c.fail) { push(3, 6, '响应到了，状态码 404。fetch 并不会因为 404 抛出异常，需要自己检查 res.ok。', 2); log.push('E 出错 404'); push(7, 7, 'throw 之后 load 返回的 Promise 失败，进入 .catch，打印 E。'); }
    else { push(3, 6, '响应到了，res.ok 为 true。load 从 await 的下一行继续。', 2); log.push('C 数据到了'); push(4, 7, '打印 C——它比 D 晚，尽管在代码里写在 D 前面。'); }
    return F;
  },
  vars: f => [['打印顺序', f.log.map(l => l[0]).join(' → ')], ['网络', f.net === 1 ? '请求中' : f.net === 2 ? '已返回' : '—'], ['步骤', f.t + 1]],
  doc: { '打印顺序': '控制台里已经打印的内容的首字母', '网络': '这一步网络请求的状态', '步骤': '时间线上的第几步' },
  fig: { title: '时间线', hint: '主线程从不“干等”：await 期间可以执行别的代码。', draw(f) {
    let s = tx(10, 26, '主线程', 'fl', 'start') + tx(10, 76, '网络', 'fl', 'start'); const lbl = ['A', 'load()', 'B', 'await', 'D', '…', '响应', f.log.length && /E/.test(f.log[f.log.length - 1]) ? 'E' : 'C'];
    for (let k = 0; k <= f.t; k++) { if (k === 5 || k === 6) continue; s += box(70 + k * 50, 10, 44, 26, k === f.t ? 'hot' : 'ok') + tx(92 + k * 50, 28, lbl[k], 'cval sm'); }
    if (f.t >= 3) s += '<rect class="cbox new" x="' + (70 + 3 * 50) + '" y="60" width="' + (Math.min(f.t, 6) - 3) * 50 + '" height="26" rx="4"/>' + tx(70 + 3 * 50 + 8, 78, f.t >= 6 ? '请求完成' : '请求中…', 'caddr', 'start');
    s += term(10, 100, 480, 96, f.log);
    return SV(500, 202, s);
  } }
});

/* ---------- 第 11 课：状态、localStorage 与刷新 ---------- */
D.push({
  id: 'storage', stage: 10, tab: '状态与存储', title: '刷新之后，数据还在吗', cfg: { save: true },
  ctl: [{ k: 'save', label: '每次修改后调用 save()', type: 'toggle' }],
  prob: { d: '页面里的 JS 变量（状态）只存在于内存中，刷新页面就会重置；localStorage 保存在浏览器里，刷新后还在，但清除站点数据后也会消失。跟着操作序列看两边的变化。', look: '左边是内存里的 notes 数组，右边是 localStorage 里保存的字符串。' },
  code: () => ['let notes = load();          // JSON.parse(localStorage...) ?? []', 'notes.unshift({ text });     // 用户添加便签', 'save();                      // localStorage.setItem(KEY, JSON.stringify(notes))', 'render();', '// —— 用户刷新页面 ——', '// —— 用户清除了站点数据 ——'],
  build(c) {
    let mem = [], ls = null; const F = [], snap = (line, note, act) => F.push({ line, mem: mem.slice(), ls, act, note });
    snap(0, '第一次打开：localStorage 里没有数据，getItem 返回 null，load() 回退为空数组。', '打开页面');
    for (const t of ['买书', '交作业']) { mem.unshift(t); snap(1, '添加“' + t + '”：先修改内存里的状态。', '添加'); if (c.save) { ls = JSON.stringify(mem.map(x => ({ text: x }))); snap(2, 'save()：把数组转成 JSON 字符串存进 localStorage。', '保存'); } snap(3, 'render()：根据状态重新生成页面。', '渲染'); }
    mem = ls ? JSON.parse(ls).map(o => o.text) : []; snap(4, c.save ? '刷新：所有 JS 重新运行，内存清空；load() 从 localStorage 读回字符串，再 JSON.parse 成数组——便签都回来了。' : '刷新：内存清空，而 localStorage 里什么都没有，便签全部丢失。', '刷新');
    ls = null; snap(5, '清除站点数据：localStorage 被清空。内存里的数组暂时还在（页面还开着）。', '清除数据');
    mem = []; snap(4, '再刷新一次：两边都空了。重要的数据要提供导出，或者保存到服务器。', '刷新');
    return F;
  },
  vars: f => [['操作', f.act], ['内存 notes', f.mem.length + ' 条'], ['localStorage', f.ls == null ? 'null' : f.ls.length + ' 个字符']],
  doc: { '操作': '这一步发生的事', '内存 notes': 'JS 变量中的便签数，刷新后重置', 'localStorage': '浏览器中保存的字符串长度' },
  fig: { title: '内存与 localStorage', hint: 'localStorage 只能存字符串，所以要 JSON.stringify / JSON.parse。', draw(f) {
    let s = tx(10, 18, '内存（notes 数组）', 'cname', 'start') + tx(250, 18, 'localStorage["ikt-notes"]', 'cname', 'start');
    f.mem.forEach((t, k) => { s += box(10, 28 + k * 34, 200, 28, 'ok') + tx(20, 47 + k * 34, '{ text: "' + t + '" }', 'cval sm', 'start'); });
    if (!f.mem.length) s += tx(10, 48, '[ ]', 'cval', 'start');
    const str = f.ls == null ? 'null' : f.ls; s += box(250, 28, 300, 62, f.ls == null ? 'dead' : 'new');
    for (let i = 0; i * 34 < str.length && i < 3; i++) s += tx(260, 48 + i * 16, str.slice(i * 34, i * 34 + 34), 'caddr', 'start');
    return SV(560, 104, s);
  } }
});

/* ---------- 第 12 课：从提交到上线 ---------- */
D.push({
  id: 'git', stage: 11, tab: 'Git 与部署', title: 'add → commit → push → 上线', cfg: { ignore: true },
  ctl: [{ k: 'ignore', label: '.gitignore 里写了 .env', type: 'toggle' }],
  prob: { d: 'Git 有三个区域：工作区（你正在编辑的文件）、暂存区（git add 之后，准备提交的文件）、仓库（git commit 之后，永久记录的版本）。push 把本地仓库同步到 GitHub，GitHub Pages 再把文件发布成网站。文件夹里有一个保存 API Key 的 .env 文件——看看 .gitignore 能不能挡住它。', look: '每一列是一个区域，文件从左往右移动；红色的是不应该公开的文件。' },
  lang: 'Shell',
  code: () => ['echo ".env" >> .gitignore', 'git add .', 'git status', 'git commit -m "first version"', 'git push -u origin main', '# GitHub Pages 自动发布'],
  build(c) {
    const files = ['index.html', 'style.css', 'app.js', '.env'], tracked = c.ignore ? files.slice(0, 3) : files;
    const F = [{ line: 0, col: { wk: files, st: [], repo: [], gh: [] }, note: c.ignore ? '.gitignore 里写上 .env：Git 会假装看不见这个文件。' : '（假设你忘了写 .gitignore）' }];
    F.push({ line: 1, col: { wk: files, st: tracked, repo: [], gh: [] }, note: 'git add .：把改动放进暂存区。' + (c.ignore ? '.env 被忽略，没有进来。' : '.env 也被加进来了！') });
    F.push({ line: 2, col: { wk: files, st: tracked, repo: [], gh: [] }, warn: !c.ignore, note: c.ignore ? 'git status：确认要提交的只有三个网页文件。' : 'git status 的列表里出现了 .env——这是最后的拦截机会。应该先 git rm --cached .env，再把它写进 .gitignore。' });
    F.push({ line: 3, col: { wk: files, st: [], repo: tracked, gh: [] }, warn: !c.ignore, note: 'git commit：暂存区的内容成为一个永久版本。' });
    F.push({ line: 4, col: { wk: files, st: [], repo: tracked, gh: tracked }, warn: !c.ignore, note: 'git push：本地仓库同步到 GitHub。' + (c.ignore ? '' : '公开仓库里的 .env 任何人都能看到。即使之后删除，它也还在提交历史里——必须立刻到服务商那里作废这个 Key，换一个新的。') });
    F.push({ line: 5, col: { wk: files, st: [], repo: tracked, gh: tracked, web: 1 }, warn: !c.ignore, note: 'GitHub Pages 把仓库里的文件发布成网站，得到一个 https 网址。' });
    return F;
  },
  vars: f => [['暂存区', f.col.st.length + ' 个文件'], ['GitHub 上', f.col.gh.length + ' 个文件'], ['密钥泄露', f.col.gh.includes('.env') ? '是' : '否']],
  doc: { '暂存区': 'git add 之后、commit 之前的文件', 'GitHub 上': '已经推送到远程仓库的文件', '密钥泄露': '.env 是否出现在公开仓库中' },
  fig: { title: 'Git 的区域', hint: '提交前看一眼 git status，是防止泄露密钥最简单的办法。', draw(f) {
    const C = [['工作区', 'wk'], ['暂存区', 'st'], ['本地仓库', 'repo'], ['GitHub', 'gh']]; let s = ARW;
    C.forEach(([n, k], i) => { const x = 10 + i * 136; s += tx(x + 60, 18, n, 'cname'); f.col[k].forEach((fn, j) => { s += box(x, 28 + j * 30, 120, 24, fn === '.env' ? 'dead' : 'ok') + tx(x + 60, 45 + j * 30, fn, 'cval sm'); }); if (i < 3) s += '<path class="carrow" d="M' + (x + 124) + ' 80 L' + (x + 132) + ' 80" marker-end="url(#car)"/>'; });
    if (f.col.web) s += tx(10, 166, '已发布：https://你的用户名.github.io/my-site/', 'fbest', 'start');
    if (f.warn) s += tx(10, 186, '⚠ .env 将被公开', 'cterm-e', 'start');
    return SV(560, 196, s);
  } }
});

/* ---------- 首页小动画：Flex 对齐循环 ---------- */
root.MCU_HERO = function (bx, cap, active) {
  let i = 0; const J = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'], W = [50, 70, 40];
  const draw = () => { const jc = J[i % J.length], free = 300 - 160; let st = 0, gap = 0;
    if (jc === 'center') st = free / 2; else if (jc === 'flex-end') st = free; else if (jc === 'space-between') gap = free / 2; else if (jc === 'space-around') { gap = free / 3; st = gap / 2; }
    let x = st, s = '<rect x="10" y="10" width="300" height="60" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/>';
    W.forEach((w, k) => { s += '<rect class="cbox ' + ['hot', 'ok', 'new'][k] + '" x="' + (10 + x) + '" y="20" width="' + w + '" height="40" rx="4"/>'; x += w + gap; });
    bx.innerHTML = SV(320, 80, s); cap.textContent = '.box { display: flex; justify-content: ' + jc + '; }'; };
  draw(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || !active()) return; i++; draw(); }, 1300);
};
root.MCU_DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
