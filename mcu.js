/* IKT 硬件分支 · 单片机单元通用引擎（C51 与 STM32 共用）
   页面先载入 c51-content.js / stm32-content.js（window.MCU）和对应的演示库（window.MCU_DEMOS），再载入本文件。
   讲解、代码、演示都是 IKT 原创；外部视频只链接到原平台。 */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const U = window.MCU, DEMOS = window.MCU_DEMOS || [];
if (!U) return;
const L = U.lessons, CODE = U.code, GLOSS = U.gloss || {}, QUIZ = U.quiz || [], TASKS = U.tasks || [];
/* 界面用词：单片机课程用默认值，编程语言 / 前端课程在内容文件的 meta 里用 word: 键 | 值 覆盖 */
const W = Object.assign({ boardEn: 'BOARD', boardH: '本单元默认的板子', specsH: '芯片参数', pinsH: '本站例程用到的引脚', pinCols: '外设|引脚|说明',
  labCall: '在实验台里单步执行这段程序，看引脚、寄存器和波形怎么变化。', tasksEn: 'HANDS-ON / 上板任务',
  tasksP: '每个任务都写清了要求和验收标准。先自己写、下载到板子上看现象，做不出来再看提示，最后才看参考代码。做完自己打勾，记录保存在本机。',
  taskDone: '我在板子上做出来了', hw: '接线', thinkH: '写这一类程序前，依次问自己这几个问题', ansH: '参考代码（做完再看）', videoH: '配套视频 <small>已打开核对标题、作者与集数；讲法不同可以对照着看</small>' }, U.words || {});
const GTERMS = Object.keys(GLOSS).filter(k => k.length >= 2).sort((a, b) => b.length - a.length);
let TERM_CTX = null;
/* 数学公式：课程 meta 里写了 math: on 时，$…$ 是行内公式、单独成段的 $$…$$ 是行间公式，用 KaTeX 渲染（vendor/katex） */
const MATH = !!(window.MCU && window.MCU.math);
const tex = (t, d) => { try { if (window.katex) return katex.renderToString(t, { throwOnError: false, displayMode: !!d, output: 'html', strict: 'ignore' }); } catch (e) {} return '<code>' + esc(t) + '</code>'; };
const mathSplit = (x, f) => MATH ? String(x ?? '').split(/(\$[^$\n]+\$)/).map((seg, k) => k % 2 ? tex(seg.slice(1, -1)) : f(seg)).join('') : f(x);
/* 行内代码优先：反引号里的 $ 不当公式 */
const codeSplit = (x, f) => String(x ?? '').split(/(`[^`]+`)/).map(seg => seg.length > 1 && seg[0] === '`' && seg.endsWith('`') ? '<code>' + esc(seg.slice(1, -1)) + '</code>' : f(seg)).join('');
const ic = s => codeSplit(s, x => mathSplit(x, esc));
/* 视频卡片：B 站视频的说明里写了 mm:ss 或 h:mm:ss 时，时间点单独成链接（同一分 P，带 t=秒）；卡片改成 div，标题保留整体链接。没有时间点的卡片仍是整张 <a> */
const TS = /(^|[^\d:])((?:\d{1,2}:)?\d{1,2}:\d{2})(?![\d:])/g;
const tsUrl = (u, ts) => { const sec = ts.split(':').reduce((a, x) => a * 60 + +x, 0); const b = String(u).replace(/([?&])t=\d+&?/, '$1').replace(/[?&]$/, ''); return b + (b.includes('?') ? '&' : '?') + 't=' + sec; };
const vcard = v => {
  const head = '<b>' + esc(v.t) + ' ↗</b><small>' + esc(v.a) + (v.d ? ' · ' + esc(v.d) : '') + '</small>';
  const bili = /^https:\/\/www\.bilibili\.com\/video\//.test(v.u || '');
  TS.lastIndex = 0;
  if (!bili || !TS.test(String(v.n || ''))) return '<a class="res" href="' + esc(v.u) + '" target="_blank" rel="noopener">' + head + '<span>' + ic(v.n) + '</span></a>';
  const body = codeSplit(v.n, x => mathSplit(x, t => esc(t).replace(TS, (m, pre, ts) => pre + '<a class="ts" href="' + esc(tsUrl(v.u, ts)) + '" target="_blank" rel="noopener" title="在 B 站从 ' + ts + ' 开始播放">' + ts + '</a>')));
  return '<div class="res res-v"><a class="res-h" href="' + esc(v.u) + '" target="_blank" rel="noopener">' + head + '</a><span>' + body + '</span></div>';
};
const mx = s => mathSplit(s, esc);
const label = i => '第 ' + (i + 1) + ' 课', tag = i => String(i + 1).padStart(2, '0');
/* 选择题每次显示都打乱选项顺序；返回 [选项, 原下标]，单选框的 value 仍是原下标，判分和答题记录不受影响 */
const shuffled = o => { const a = o.map((x, n) => [x, n]); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 存储 ---------- */
const KEY = 'ikt-' + U.id + '-v1';
let rec = { done: [], ans: {}, tasks: [] };
try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && Array.isArray(r.done)) rec = Object.assign(rec, r); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} };
let tt = 0; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400); };

/* ---------- 正文排版：空行分段，“- ”列表，```代码段```，`行内代码`，段首【小标题】 ---------- */
function rich(t) {
  if (!t) return '';
  const wrapTerms = txt => { if (!TERM_CTX) return txt; const hold = []; for (const k of TERM_CTX.list) { if (TERM_CTX.seen.has(k)) continue; const at = txt.indexOf(k); if (at < 0) continue; TERM_CTX.seen.add(k); hold.push('<button type="button" class="term" data-term="' + k + '">' + k + '</button>'); txt = txt.slice(0, at) + '\u0001' + (hold.length - 1) + '\u0002' + txt.slice(at + k.length); } return txt.replace(/\u0001(\d+)\u0002/g, (m, n) => hold[+n]); };
  const LINK = /\[([^\]]+)\]\(((?:https:\/\/|[a-z0-9-]+\.html)[^)\s]*)\)/;
  const plain = seg => wrapTerms(seg).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const linked = seg => seg.split(new RegExp('(' + LINK.source + ')')).reduce((acc, part, k, arr) => {
    if (k % 4 === 0) acc.push(plain(part)); else if (k % 4 === 1) { const h = arr[k + 2]; acc.push(/^https:/.test(h) ? '<a href="' + h + '" target="_blank" rel="noopener">' + arr[k + 1] + '</a>' : '<a class="xlink" href="' + h + '">' + arr[k + 1] + ' ↗</a>'); }
    return acc; }, []).join('');
  const inline0 = x => esc(x).split(/(`[^`]+`)/).map(seg => seg.startsWith('`') && seg.endsWith('`') && seg.length > 1 ? '<code>' + seg.slice(1, -1) + '</code>' : linked(seg)).join('').replace(/^【([^】]+)】/, '<strong class="lead">$1</strong>');
  const inline = x => { const m = String(x).match(/^【([^】]+)】/); const r = m ? String(x).slice(m[0].length) : x; return (m ? '<strong class="lead">' + mx(m[1]) + '</strong>' : '') + codeSplit(String(r).replace(/\*\*([^*`]+)\*\*/g, '\u0003$1\u0004'), seg => mathSplit(seg, t => linked(esc(t)))).replace(/\u0003/g, '<strong>').replace(/\u0004/g, '</strong>'); };
  const out = [];
  for (const blk of String(t).split(/(```[\s\S]*?```)/)) {
    if (blk.startsWith('```')) { out.push('<pre class="mini-code">' + esc(blk.replace(/^```\n?|\n?```$/g, '')) + '</pre>'); continue; }
    for (const par of blk.split(/\n{2,}/)) {
      const vm = par.trim().match(/^!\[([^\]]*)\]\(([a-z0-9/_-]+)\.mp4\)$/i);   /* 动画：![说明](anim/linalg/Combo.mp4)，同名 .jpg 是封面 */
      if (vm) { out.push('<figure class="anim"><video controls playsinline preload="none" poster="' + vm[2] + '.jpg" src="' + vm[2] + '.mp4"></video><figcaption>' + mx(vm[1]) + '</figcaption></figure>'); continue; }
      const im = par.trim().match(/^!\[([^\]]*)\]\(([a-z0-9/_-]+\.(?:svg|png|jpg|webp))\)$/i);   /* 插图：![说明](img/pcb/xxx.svg) 单独成段 */
      if (im) { out.push('<figure class="pic"><a href="' + im[2] + '" target="_blank" rel="noopener" title="在新窗口查看大图"><img src="' + im[2] + '" alt="' + esc(im[1].replace(/\$/g, '')) + '" loading="lazy" decoding="async"></a><figcaption>' + mx(im[1]) + '</figcaption></figure>'); continue; }
      if (MATH && /^\s*\$\$[\s\S]+\$\$\s*$/.test(par)) { out.push('<div class="mathd">' + tex(par.trim().slice(2, -2).trim(), true) + '</div>'); continue; }
      const rows = par.trim().split('\n');
      if (rows.length > 1 && rows.every(r => /^\|.*\|$/.test(r.trim()))) {
        const cells = r => r.trim().slice(1, -1).split('|').map(c => inline(c.trim()));
        const body = rows.filter((r, k) => !(k === 1 && /^[|\s:-]+$/.test(r)));
        out.push('<div class="map-scroll"><table class="rt"><tr>' + cells(body[0]).map(c => '<th>' + c + '</th>').join('') + '</tr>' + body.slice(1).map(r => '<tr>' + cells(r).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>');
        continue;
      }
      let ul = []; const flush = () => { if (ul.length) { out.push('<ul class="gl">' + ul.map(x => '<li>' + x + '</li>').join('') + '</ul>'); ul = []; } };
      for (const line of par.split('\n')) { const r = line.trim(); if (!r) continue; if (r.startsWith('- ')) ul.push(inline(r.slice(2))); else { flush(); out.push('<p>' + inline(r) + '</p>'); } }
      flush();
    }
  }
  return out.join('');
}
const KW = /\b(unsigned|signed|char|int|long|short|void|const|static|volatile|return|while|for|if|else|switch|case|default|break|continue|sbit|sfr|bit|code|xdata|idata|data|interrupt|using|uint8_t|uint16_t|uint32_t|int16_t|int32_t|float|double|struct|typedef|enum|sizeof|extern|define|include|do|goto|bool|true|false|NULL)\b/g;
const KW_CPP = /\b(using|namespace|std|class|public|private|template|typename|auto|new|delete|nullptr|vector|string|map|set|pair|cin|cout|endl|bool|true|false)\b/g;
const KW_PY = /\b(def|return|if|elif|else|for|while|in|not|and|or|is|None|True|False|import|from|as|class|try|except|finally|raise|with|lambda|pass|break|continue|global|yield|print|range|len|self)\b/g;
const KW_JS = /\b(const|let|var|function|return|if|else|for|while|of|in|new|class|this|async|await|try|catch|finally|throw|import|export|from|default|true|false|null|undefined|typeof|document|window|console)\b/g;
/* 按语言高亮：注释、字符串、关键字。先把注释和字符串挖出来占位，免得关键字替换伤到它们 */
function hl(src, lang) {
  lang = String(lang || U.lang || 'C').toLowerCase();
  if (lang === 'math') return mx(src);
  if (lang === 'text') return esc(src);
  const py = /python|py/.test(lang), html = /html/.test(lang) && !/js/.test(lang), css = /^css/.test(lang), js = /javascript|js|json/.test(lang) || (!py && !html && !css && /node/.test(lang)), cpp = /c\+\+|cpp/.test(lang);
  if (/^c\b|keil|c51|hal|arm/.test(lang) && !cpp && !py && !js) return hlC(src);
  const hold = [], put = (cls, t) => '\u0000' + (hold.push('<' + (cls === 'cm' ? 'em' : 'b') + ' class="' + cls + '">' + t + '</' + (cls === 'cm' ? 'em' : 'b') + '>') - 1) + '\u0000';
  let t = esc(src);
  if (html) {
    t = t.replace(/&lt;!--[\s\S]*?--&gt;/g, m => put('cm', m))
      .replace(/(&quot;[^&\n]*?&quot;|&#39;[^&\n]*?&#39;)/g, m => put('st', m))
      .replace(/(&lt;\/?)([a-zA-Z][\w-]*)/g, (m, a, b) => a + put('kw', b))
      .replace(/\s([a-zA-Z-:@]+)(=)/g, (m, a, b) => ' ' + put('fn', a) + b);
  } else if (css) {
    t = t.replace(/\/\*[\s\S]*?\*\//g, m => put('cm', m)).replace(/([a-z-]+)(\s*:)(?![^{]*\{)/g, (m, a, b) => put('fn', a) + b).replace(/(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|fr|s|ms)\b)/g, m => put('st', m));
  } else {
    const com = py ? /#.*$/gm : /\/\/.*$|\/\*[\s\S]*?\*\//gm;
    t = t.replace(/(&quot;(?:[^&\n]|&(?!quot;))*?&quot;|&#39;(?:[^&\n]|&(?!#39;))*?&#39;|`[^`]*`)/g, m => put('st', m));
    t = t.replace(com, m => put('cm', m));
    if (!py) t = t.replace(/^(\s*)(#\s*\w+.*)$/gm, (m, a, b) => a + put('pp', b));
    t = t.replace(py ? KW_PY : js ? KW_JS : KW, m => put('kw', m));
    if (cpp) t = t.replace(KW_CPP, m => put('kw', m));
  }
  return t.replace(/\u0000(\d+)\u0000/g, (m, k) => hold[+k]).replace(/\u0000(\d+)\u0000/g, (m, k) => hold[+k]);
}
function hlC(src) {
  return esc(src).split('\n').map(line => {
    const i = line.indexOf('//'); let code = i >= 0 ? line.slice(0, i) : line; const com = i >= 0 ? line.slice(i) : '';
    if (/^\s*#/.test(code)) return '<b class="pp">' + code + '</b>' + (com ? '<em class="cm">' + com + '</em>' : '');
    code = code.replace(KW, '<b class="kw">$1</b>').replace(/\b(HAL_[A-Za-z_]+|__HAL_[A-Za-z_]+|MX_[A-Za-z_0-9]+|GPIO_[A-Za-z_0-9]+|RCC_[A-Za-z_0-9]+)\b/g, '<b class="fn">$1</b>');
    return code + (com ? '<em class="cm">' + com + '</em>' : '');
  }).join('\n');
}
function codeBlock(key) {
  const c = CODE[key]; if (!c) return '';
  const head = '<div class="task-box"><p class="ip-label">' + (c.kind || '任务') + '</p><b>' + esc(c.t) + '</b>' + rich(c.task) + (c.hw ? '<p class="hw"><span>' + esc(W.hw) + '</span>' + esc(c.hw) + '</p>' : '') + '</div>';
  const box = '<div class="codebox"><div class="code-head"><span>' + esc(c.lang || U.lang) + (c.file ? ' · ' + esc(c.file) : '') + '</span><button class="copy" data-copy="' + key + '">复制</button></div><pre class="code">' + hl(c.src, c.lang) + '</pre></div>';
  const alt = c.alt && CODE[c.alt] ? '<details class="alt-code"><summary>' + esc(CODE[c.alt].t) + '</summary>' + (CODE[c.alt].task ? rich(CODE[c.alt].task) : '') + '<div class="codebox"><div class="code-head"><span>' + esc(CODE[c.alt].lang || '') + '</span><button class="copy" data-copy="' + c.alt + '">复制</button></div><pre class="code">' + hl(CODE[c.alt].src, CODE[c.alt].lang) + '</pre></div></details>' : '';
  return head + box + (c.after ? '<div class="after-code">' + rich(c.after) + '</div>' : '') + alt;
}

/* ---------- 路由 ---------- */
const VIEWS = ['route', 'learn', 'lab', 'practice']; let cur = null; const memo = {};
function go(v, push = true) {
  if (!VIEWS.includes(v)) v = 'route'; if (cur) memo[cur] = scrollY;
  const changed = v !== cur; cur = v;
  $$('.view').forEach(s => { s.hidden = s.id !== v; });
  $$('header nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  if (v === 'route') renderRoute(); if (v === 'practice') renderPractice();
  if (push && location.hash !== '#' + v) history.pushState(null, '', '#' + v);
  if (changed) scrollTo({ top: memo[v] || 0, behavior: 'instant' });
}
addEventListener('popstate', () => go(location.hash.slice(1), false));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-view]'); if (b) { go(b.dataset.view); return; }
  const g = e.target.closest('[data-go]'); if (g) { go('learn'); lesson(+g.dataset.go); return; }
  const lb = e.target.closest('[data-lab]'); if (lb) { go('lab'); openDemo(lb.dataset.lab); return; }
  const c = e.target.closest('[data-copy]'); if (c) copy(c);
});
function copy(btn) {
  const k = btn.dataset.copy, src = k === 'lab' ? demo.code(demo.cfg).join('\n') : (CODE[k] || TASKS.find(t => t.id === k) || {}).src;
  (navigator.clipboard ? navigator.clipboard.writeText(src || '') : Promise.reject()).then(() => toast('代码已复制'), () => toast('无法访问剪贴板，请手动选择复制'));
}
function meter() {
  const n = rec.done.length, h = '<span class="meter-label">已完成 ' + n + ' / ' + L.length + ' 课</span><span class="meter">' + L.map((s, i) => '<i class="' + (rec.done.includes(i) ? 'on' : '') + '" title="' + label(i) + '"></i>').join('') + '</span>';
  $('#route-meter').innerHTML = $('#learn-meter').innerHTML = h; $('#hdr-progress').textContent = U.tag + ' · ' + n + '/' + L.length;
}

/* ---------- 路线图 ---------- */
function renderRoute() {
  meter();
  $('#route-grid').innerHTML = U.units.map((u, k) => '<section class="route-unit c-' + u.color + '"><header><span>单元 0' + (k + 1) + '</span><h3>' + esc(u.name) + '</h3></header><ol>' + L.map((s, i) => ({ s, i })).filter(x => x.s.unit === k).map(({ s, i }) => '<li><button data-go="' + i + '"><span>' + tag(i) + ' ' + esc(s.title) + '</span><small>' + (rec.done.includes(i) ? '已完成 ✓' : '已开放 →') + '</small></button></li>').join('') + '</ol></section>').join('');
}
function renderBoard() {
  const B = U.board; if (!B) return; const PC = W.pinCols.split('|');
  $('#board').innerHTML = '<div class="section-heading compact"><div><p class="eyebrow">' + esc(W.boardEn) + ' / ' + esc(W.boardH) + '</p><h2>' + esc(B.title) + '</h2>' + rich(B.intro) + '</div></div>' +
    '<div class="board-grid"><div class="board-specs"><h3>' + esc(W.specsH) + '</h3><dl>' + B.specs.map(([k, v]) => '<div><dt>' + mx(k) + '</dt><dd>' + mx(v) + '</dd></div>').join('') + '</dl></div>' +
    '<div class="board-pins' + (/^(c51|stm32)$/.test(U.id) ? '' : ' pin-cards') + '"><h3>' + esc(W.pinsH) + '</h3><div class="map-scroll"><table class="range-table"><tr>' + PC.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr>' + B.pins.map(r => '<tr><td data-l="' + esc(PC[0] || '') + '">' + esc(r[0]) + '</td><td data-l="' + esc(PC[1] || '') + '"><code>' + esc(r[1]) + '</code></td><td data-l="' + esc(PC[2] || '') + '">' + esc(r[2]) + '</td></tr>').join('') + '</table></div><p class="subtle">' + esc(B.note) + '</p></div></div>';
}

/* ---------- 学习 ---------- */
let active = 0;
function lesson(i, scroll = true) {
  active = i; const s = L[i], done = rec.done.includes(i);
  $('#learn-title').textContent = label(i) + ' · ' + s.title;
  $('#lesson-nav').innerHTML = U.units.map((u, k) => '<p class="nav-group">' + esc(u.name) + '</p>' + L.map((x, n) => ({ x, n })).filter(o => o.x.unit === k).map(({ x, n }) => '<button data-lesson="' + n + '" class="' + (n === i ? 'active ' : '') + (rec.done.includes(n) ? 'done' : '') + '"><span>' + tag(n) + ' / ' + esc(x.title) + '</span><small>' + (rec.done.includes(n) ? '已完成 ✓' : n === i ? '正在学习' : '已开放') + '</small></button>').join('')).join('');
  const codeText = s.body.map(b => b[2] ? [CODE[b[2]].task, CODE[b[2]].after || ''].join('\n') : '').join('\n');
  const allText = [s.q, s.aim, ...s.body.map(b => b[1] || ''), codeText, ...(s.think || []).flat(), ...s.pit].join('\n');
  const own = s.concepts.map(c => c[0]);
  const found = GTERMS.filter(k => !own.includes(k) && allText.includes(k)).sort((a, b) => allText.indexOf(a) - allText.indexOf(b));
  TERM_CTX = { list: GTERMS.filter(k => found.includes(k) || own.includes(k)).concat(own.filter(k => !GLOSS[k])).sort((a, b) => b.length - a.length), seen: new Set(), def: Object.assign({}, GLOSS, Object.fromEntries(s.concepts)) };
  const thinkBox = s.think ? '<section class="think"><h3>思考过程 <small>' + esc(W.thinkH) + '</small></h3><ol>' + s.think.map(([q, a]) => '<li><strong>' + ic(q) + '</strong><p>' + ic(a) + '</p></li>').join('') + '</ol></section>' : '';
  const body = s.body.map(([h, p, code]) => (h ? '<h3>' + mx(h) + '</h3>' : '') + rich(p) + (code ? codeBlock(code) : '')).join('');
  const glossBox = '<details class="gloss-box" open><summary>本课名词表 <small>本课出现的 ' + (found.length + own.length) + ' 个名词 · 正文里带虚线的词随时可以点开看解释</small></summary><dl>' + s.concepts.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + ic(v) + '</dd></div>').join('') + found.map(k => '<div><dt>' + esc(k) + '</dt><dd>' + ic(GLOSS[k]) + '</dd></div>').join('') + '</dl></details>';
  const labs = DEMOS.filter(d => d.stage === i);
  $('#lesson').innerHTML = '<p class="lesson-tag">' + esc(U.units[s.unit].name) + ' · ' + label(i) + '</p><h2>' + mx(s.q) + '</h2>' +
    '<div class="lesson-meta"><span>本课目标</span><p>' + mx(s.aim) + '</p><span>本课核心概念</span><dl class="concepts">' + s.concepts.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + ic(v) + '</dd></div>').join('') + '</dl></div>' +
    thinkBox + '<div class="guide-body">' + body + '</div>' + glossBox +
    '<div class="pitfalls"><h3>常见坑</h3><ul>' + s.pit.map(p => '<li>' + rich(p).replace(/^<p>|<\/p>$/g, '') + '</li>').join('') + '</ul></div>' +
    (labs.length ? '<div class="lab-call"><p><strong>动手</strong>　' + mx(s.lab || W.labCall) + '</p><div class="row">' + labs.map((d, k) => '<button data-lab="' + d.id + '"' + (k ? '' : ' class="primary"') + '>' + esc(d.tab) + (k ? '' : ' <span>↗</span>') + '</button>').join('') + '</div></div>' : '') +
    ((s.videos || []).length || (s.pdfs || []).length ? '<div class="res-grid' + ((s.videos || []).length && (s.pdfs || []).length ? '' : ' one') + '">' + ((s.videos || []).length ? '<section><h3>' + W.videoH + '</h3>' + s.videos.map(vcard).join('') + '</section>' : '') + ((s.pdfs || []).length ? '<section><h3>原课件 <small>PDF，在新窗口打开；本课正文已经包含课件要点</small></h3>' + s.pdfs.map(v => '<a class="res" href="' + esc(v.u) + '" target="_blank" rel="noopener"><b>' + esc(v.t) + ' ↗</b><small>' + esc(v.a) + '</small><span>' + ic(v.n) + '</span></a>').join('') + '</section>' : '') + '</div>' : '') +
    '<div class="stage-practice"><h3>检验一下</h3><fieldset class="mini-question"><legend>' + mx(s.quiz.q) + '</legend>' + shuffled(s.quiz.o).map(([o, n]) => '<label><input type="radio" name="sq" value="' + n + '"' + (done && n === s.quiz.a ? ' checked' : '') + '> ' + mx(o) + '</label>').join('') + '</fieldset><button id="verify">确认</button><p id="sfb" role="status">' + (done ? '本课已完成 ✓' : '') + '</p></div>' +
    '<div class="lesson-foot">' + (i > 0 ? '<button data-lesson="' + (i - 1) + '">← ' + label(i - 1) + '</button>' : '<button disabled>← 上一课</button>') + (i < L.length - 1 ? '<button class="primary" data-lesson="' + (i + 1) + '">' + label(i + 1) + ' <span>→</span></button>' : '<button class="primary" data-view="practice">去练习 <span>→</span></button>') + '</div>';
  if (scroll) $('#lesson').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
function termPop(btn) {
  let pop = document.getElementById('term-pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'term-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop); }
  const k = btn.dataset.term, d = (TERM_CTX && TERM_CTX.def[k]) || GLOSS[k] || '';
  pop.innerHTML = '<b>' + esc(k) + '</b><p>' + ic(d) + '</p>';
  pop.hidden = false; const r = btn.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
  pop.style.width = w + 'px'; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + scrollX - 20)) + 'px'; pop.style.top = (r.bottom + scrollY + 8) + 'px';
  $$('.term.on').forEach(x => x.classList.remove('on')); btn.classList.add('on');
}
document.addEventListener('click', e => { const t = e.target.closest('.term'); if (t) { termPop(t); return; } const pop = document.getElementById('term-pop'); if (pop && !pop.hidden && !e.target.closest('#term-pop')) { pop.hidden = true; $$('.term.on').forEach(x => x.classList.remove('on')); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const pop = document.getElementById('term-pop'); if (pop) pop.hidden = true; } });
$('#learn').addEventListener('click', e => {
  const b = e.target.closest('[data-lesson]'); if (b && !b.disabled) { lesson(+b.dataset.lesson); return; }
  if (e.target.id === 'verify') {
    const s = L[active], a = $('input[name="sq"]:checked'), fb = $('#sfb');
    if (!a) { fb.textContent = '先选一个答案。'; return; }
    if (+a.value !== s.quiz.a) { fb.innerHTML = '再想想：' + ic(s.quiz.why); window.IKTfx && IKTfx.bad(fb); return; }
    if (!rec.done.includes(active)) { rec.done.push(active); save(); toast(label(active) + ' 完成 ✓'); }
    fb.innerHTML = '答对了。' + ic(s.quiz.why); meter(); window.IKTfx && IKTfx.ok(fb);
    const nb = $('#lesson-nav [data-lesson="' + active + '"]'); if (nb) nb.classList.add('done');
  }
});

/* ---------- 实验台 ---------- */
let demo = DEMOS[0], frames = [], fi = 0, timer = 0;
function renderLabNav() {
  $('#lab-stages').innerHTML = L.map((s, i) => DEMOS.some(d => d.stage === i) ? '<button data-ls="' + i + '" class="' + (demo.stage === i ? 'active' : '') + '"><b>' + tag(i) + '</b>' + esc(s.short || s.title) + '</button>' : '').join('');
  const same = DEMOS.filter(d => d.stage === demo.stage);
  $('#lab-tabs').innerHTML = same.map(d => '<button role="tab" data-demo="' + d.id + '" aria-selected="' + (d === demo) + '">' + esc(d.tab) + '</button>').join('');
  $('#lab-stage-link').innerHTML = '对应 <button class="linkish" data-go="' + demo.stage + '">' + label(demo.stage) + ' · ' + esc(L[demo.stage].title) + '</button>';
}
function openDemo(id) { const d = DEMOS.find(x => x.id === id); if (!d) return; demo = d; renderLabNav(); renderConfig(); renderLabProb(); resetLab(); }
function renderLabProb() {
  const p = demo.prob || {};
  $('#lab-prob').innerHTML = '<div class="prob-head"><h3>这个演示在做什么</h3><span>' + esc(demo.title) + '</span></div><div class="pcard excard"><div class="pbody"><div class="pst">' + rich(p.d || '') + (p.hw ? '<p class="hw"><span>接线</span>' + esc(p.hw) + '</p>' : '') + '</div></div></div>' + (p.look ? '<div class="look"><b>重点看</b>' + rich(p.look) + '</div>' : '');
}
function renderConfig() {
  const c = demo.cfg, ctl = demo.ctl || [];
  $('#lab-config').innerHTML = ctl.map(x => {
    const v = c[x.k];
    if (x.type === 'select') return '<label class="cfg"><span>' + esc(x.label) + '</span><select data-k="' + x.k + '">' + x.opts.map(([val, t]) => '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
    if (x.type === 'toggle') return '<label class="cfg inline"><input type="checkbox" data-k="' + x.k + '"' + (v ? ' checked' : '') + '> ' + esc(x.label) + '</label>';
    if (x.type === 'text') return '<label class="cfg"><span>' + esc(x.label) + '</span><input type="text" data-k="' + x.k + '" value="' + esc(v) + '" maxlength="' + (x.max || 12) + '"></label>';
    return '<label class="cfg"><span>' + esc(x.label) + ' <output>' + esc(x.fmt ? x.fmt(v) : v) + '</output></span><input type="range" data-k="' + x.k + '" min="' + x.min + '" max="' + x.max + '" step="' + (x.step || 1) + '" value="' + v + '"></label>';
  }).join('') + (ctl.length ? '<button type="button" class="linkish" id="cfg-reset">恢复默认</button>' : '');
}
$('#lab-config').addEventListener('input', e => {
  const el = e.target, k = el.dataset.k; if (!k) return; const x = (demo.ctl || []).find(q => q.k === k);
  demo.cfg[k] = el.type === 'checkbox' ? el.checked : x.type === 'range' || x.type === undefined ? +el.value : x.num ? +el.value : el.value;
  if (el.type === 'range') { const o = el.parentNode.querySelector('output'); if (o) o.textContent = x.fmt ? x.fmt(demo.cfg[k]) : demo.cfg[k]; }
  clearTimeout(renderConfig.t); renderConfig.t = setTimeout(resetLab, el.type === 'range' ? 120 : 0);
});
$('#lab-config').addEventListener('click', e => { if (e.target.id === 'cfg-reset') { demo.cfg = JSON.parse(JSON.stringify(demo.cfg0)); renderConfig(); resetLab(); } });
DEMOS.forEach(d => { d.cfg0 = JSON.parse(JSON.stringify(d.cfg)); });
function renderLab() {
  const f = frames[fi], c = demo.cfg;
  const cnt = {}, seq = []; for (let k = 0; k <= fi; k++) { const Ln = frames[k].line; if (Ln === undefined || Ln === null || Ln < 0) continue; cnt[Ln] = (cnt[Ln] || 0) + 1; if (seq[seq.length - 1] !== Ln) seq.push(Ln); }
  $('#code-title').textContent = demo.title;
  $('#lab-code').classList.toggle('math', demo.lang === 'math');
  $('#lab-code').innerHTML = demo.code(c).map((ln, k) => '<span class="cl' + (k === f.line ? ' cur' : '') + (cnt[k] ? ' ran' : '') + '"><b class="g" title="这一行已经执行了 ' + (cnt[k] || 0) + ' 次">' + (cnt[k] ? '×' + cnt[k] : '') + '</b><i class="ln">' + (k + 1) + '</i>' + hl(ln, demo.lang) + '</span>').join('');
  const tail = seq.slice(-9);
  $('#code-trace').innerHTML = tail.length ? '<b>执行路线</b>' + (seq.length > tail.length ? '<span class="tr-more">…</span>' : '') + tail.map((Ln, q) => { const pv = q ? tail[q - 1] : (seq.length > tail.length ? seq[seq.length - tail.length - 1] : null); const j = pv === null ? '' : Ln < pv ? '<span class="tr-j back" title="跳回前面">↺</span>' : Ln > pv + 1 ? '<span class="tr-j fwd" title="跳过了中间几行">↷</span>' : '<span class="tr-j">→</span>'; return j + '<span class="tr-l' + (q === tail.length - 1 ? ' now' : '') + '">' + (Ln + 1) + '</span>'; }).join('') : '<b>执行路线</b><span class="tr-more">还没开始</span>';
  const VD = demo.doc || {};
  $('#vars').innerHTML = demo.vars(f, c).map(([k, v]) => '<div><dt>' + mx(k) + '</dt><dd>' + mx(v) + '</dd>' + (VD[k] ? '<small>' + mx(VD[k]) + '</small>' : '') + '</div>').join('');
  $('#fig-title').textContent = demo.fig.title; $('#fig-hint').textContent = demo.fig.hint || '';
  try { $('#fig-box').innerHTML = demo.fig.draw(f, c, frames, fi); } catch (err) { $('#fig-box').innerHTML = ''; console.error(err); }
  $('#viz-note').innerHTML = rich(f.note || '').replace(/^<p>|<\/p>$/g, '');
  $('#frame-pos').textContent = (fi + 1) + ' / ' + frames.length;
  $('#step').disabled = fi >= frames.length - 1; $('#step-back').disabled = fi === 0;
}
function step() { if (fi >= frames.length - 1) { stop(); return; } fi++; renderLab(); window.IKTfx && IKTfx.play('step'); }
function stop() { clearInterval(timer); timer = 0; $('#play').textContent = '自动播放'; }
function resetLab() { stop(); frames = demo.build(demo.cfg); fi = 0; renderLab(); }
$('#step').addEventListener('click', step);
$('#step-back').addEventListener('click', () => { if (fi > 0) { fi--; renderLab(); } });
$('#play').addEventListener('click', () => { if (timer) { stop(); return; } if (fi >= frames.length - 1) { fi = 0; renderLab(); } $('#play').textContent = '暂停'; timer = setInterval(step, +$('#speed').value); });
$('#speed').addEventListener('input', () => { if (timer) { stop(); $('#play').click(); } });
$('#lab').addEventListener('click', e => {
  const t = e.target.closest('[data-demo]'); if (t) { openDemo(t.dataset.demo); return; }
  const s = e.target.closest('[data-ls]'); if (s) { const d = DEMOS.find(x => x.stage === +s.dataset.ls); if (d) openDemo(d.id); }
});
document.addEventListener('keydown', e => { if (cur !== 'lab' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight') step(); else if (e.key === 'ArrowLeft' && fi > 0) { fi--; renderLab(); } else if (e.key === ' ') { e.preventDefault(); $('#play').click(); } });

/* ---------- 练习 ---------- */
let filter = -1;
function renderPractice() {
  const wrong = Object.values(rec.ans).filter(v => v === false).length, right = Object.values(rec.ans).filter(v => v === true).length;
  $('#mcu-summary').innerHTML = '<div><b>' + right + '</b><span>答对</span></div><div><b>' + wrong + '</b><span>答错待复习</span></div><div><b>' + rec.tasks.length + ' / ' + TASKS.length + '</b><span>动手任务打勾</span></div>';
  $('#mcu-filter').innerHTML = '<button data-filter="-1" class="' + (filter === -1 ? 'active' : '') + '">全部</button>' + (wrong ? '<button data-filter="w" class="' + (filter === 'w' ? 'active' : '') + '">只看答错</button>' : '') + L.map((s, i) => QUIZ.some(q => q.s === i) ? '<button data-filter="' + i + '" class="' + (filter === i ? 'active' : '') + '">' + tag(i) + ' ' + esc(s.short || s.title) + '</button>' : '').join('');
  $('#mcu-quiz').innerHTML = QUIZ.map((q, k) => ({ q, k })).filter(({ q, k }) => filter === -1 || (filter === 'w' ? rec.ans[k] === false : q.s === filter)).map(({ q, k }) => '<form class="drill-card algo-q' + (rec.ans[k] === true ? ' ok' : rec.ans[k] === false ? ' bad' : '') + '" data-k="' + k + '"><p class="question-topic">' + label(q.s) + ' · ' + esc(L[q.s].title) + '</p><fieldset><legend>' + (k + 1) + '. ' + mx(q.q) + '</legend>' + (q.num ? '<input type="number" step="any" name="v" required aria-label="答案">' + (q.unit ? ' <span class="unit">' + esc(q.unit) + '</span>' : '') : shuffled(q.o).map(([o, n]) => '<label><input type="radio" name="v" value="' + n + '" required> ' + mx(o) + '</label>').join('')) + '</fieldset><button type="submit">核对</button><div class="drill-result" role="status"></div></form>').join('') || '<p class="empty">没有符合条件的题目。</p>';
  const ts = TASKS.filter(t => filter === -1 || filter === 'w' || t.s === filter);
  $('#mcu-tasks').innerHTML = '<div class="section-heading compact"><div><p class="eyebrow">' + esc(W.tasksEn) + '</p><h2>动手任务 <small>' + TASKS.length + ' 个</small></h2><p>' + esc(W.tasksP) + '</p></div></div>' +
    ts.map(t => '<details class="pcard task-card' + (rec.tasks.includes(t.id) ? ' done' : '') + '"><summary><span class="oj">' + tag(t.s) + '</span><b>' + esc(t.t) + '</b><em>' + esc(t.lv) + '</em></summary><div class="pbody"><div class="pst">' + rich(t.req) + '<dl><dt>验收</dt><dd>' + ic(t.check) + '</dd></dl></div>' + (t.hint ? '<details class="hint"><summary>提示（先自己想）</summary>' + rich(t.hint) + '</details>' : '') + '<details class="hint"><summary>' + esc(W.ansH) + '</summary><div class="codebox"><div class="code-head"><span>' + esc(t.lang || U.lang) + '</span><button class="copy" data-copy="' + t.id + '">复制</button></div><pre class="code">' + hl(t.src, t.lang) + '</pre></div></details><label class="inline task-done"><input type="checkbox" data-task="' + t.id + '"' + (rec.tasks.includes(t.id) ? ' checked' : '') + '> ' + esc(W.taskDone) + '</label></div></details>').join('');
}
$('#practice').addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (b) { filter = b.dataset.filter === 'w' ? 'w' : +b.dataset.filter; renderPractice(); } });
$('#practice').addEventListener('change', e => { const t = e.target.dataset.task; if (!t) return; rec.tasks = rec.tasks.filter(x => x !== t); if (e.target.checked) rec.tasks.push(t); save(); e.target.closest('.task-card').classList.toggle('done', e.target.checked); const s = $('#mcu-summary div:last-child b'); if (s) s.textContent = rec.tasks.length + ' / ' + TASKS.length; });
$('#practice').addEventListener('submit', e => {
  e.preventDefault(); const form = e.target, k = +form.dataset.k, q = QUIZ[k], v = Number(new FormData(form).get('v'));
  const ok = q.num ? Math.abs(v - q.a) <= (q.tol || 0) : v === q.a; rec.ans[k] = ok; save();
  const r = $('.drill-result', form); r.className = 'drill-result ' + (ok ? 'ok' : 'bad'); r.innerHTML = '<strong>' + (ok ? '答对了。' : '再想想。') + '</strong>' + ic(q.why);
  form.classList.toggle('ok', ok); form.classList.toggle('bad', !ok); window.IKTfx && (ok ? IKTfx.ok(r) : IKTfx.bad(r));
});

/* ---------- 启动 ---------- */
renderBoard(); if (window.MCU_HERO) MCU_HERO($('#hero-box'), $('#hero-cap'), () => cur === 'route'); renderLabNav(); renderConfig(); renderLabProb(); resetLab(); meter();
lesson((L.findIndex((s, i) => !rec.done.includes(i)) + L.length) % L.length, false);
/* 跨课链接：记下来源，到了目标页在底部显示“回到 …”。同一页内的链接（如 linalg.html#learn-14）直接切课 */
const HERE = location.pathname.split('/').pop() || 'index.html';
const jump = href => { const [pg, h] = href.split('#'); const m = (h || '').match(/^learn-(\d+)$/); if ((pg || HERE) !== HERE || !m || !L[+m[1]]) return false; lesson(+m[1]); go('learn'); return true; };
const showBack = b => { $$('.back-bar').forEach(x => x.remove());
  const bar = document.createElement('div'); bar.className = 'back-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '返回来源课程');
  bar.innerHTML = '<a href="' + esc(b.href) + '">← 回到 ' + esc(b.label) + '</a><button type="button" aria-label="关闭">×</button>';
  const clear = () => { try { sessionStorage.removeItem('ikt-back'); } catch (x) {} };
  bar.querySelector('a').addEventListener('click', e => { clear(); if (jump(b.href)) { e.preventDefault(); bar.remove(); } });
  bar.querySelector('button').addEventListener('click', () => { clear(); bar.remove(); });
  document.body.appendChild(bar); };
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.xlink'); if (!a) return;
  const b = { href: HERE + (cur === 'learn' ? '#learn-' + active : ''), label: U.name + (cur === 'learn' ? ' · ' + label(active) : ''), to: a.getAttribute('href').split('#')[0] || HERE, t: Date.now() };
  try { sessionStorage.setItem('ikt-back', JSON.stringify(b)); } catch (x) {}
  if (jump(a.getAttribute('href'))) { e.preventDefault(); showBack(b); } });
(() => { let b = null; try { b = JSON.parse(sessionStorage.getItem('ikt-back') || 'null'); } catch (x) {}
  if (b && b.to === HERE && Date.now() - (b.t || 0) < 7200000) showBack(b); })();
{ const dl = location.hash.match(/^#learn-(\d+)$/); /* 站内深链：clang.html#learn-11 直接打开第 12 课 */
  if (dl && L[+dl[1]]) { lesson(+dl[1], false); go('learn', false); history.replaceState(null, '', '#learn'); } else go(location.hash.slice(1) || 'route', false); }
window.IKTmcu = { go, lesson, openDemo, frames: () => frames };
})();
