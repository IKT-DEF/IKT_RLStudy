/* IKT v2.0 · 单一应用脚本
   结构：数据(core-data.js) → 存储 → 路由 → 学习路径 / 知识地图 / 实验台 / 资料库 / 练习中心 → 全局检索
   原 v1.3 的五个相互覆盖的脚本（app / learning / guide / practice / knowledge-map）合并于此，
   每个界面只绑定一次事件（事件委托），切换时不再重复渲染。 */
'use strict';
(() => {
const D = window.IKT, PAGES = typeof knowledgePages !== 'undefined' ? knowledgePages : {}, CHAPTERS = typeof handbookChapters !== 'undefined' ? handbookChapters : [];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 讲解文字的轻量排版：空行分段，“- ”开头为列表项，段首【】为小标题
const rich = t => String(t ?? '').split(/\n{2,}/).map(par => { let h = '', ul = []; const flush = () => { if (ul.length) { h += '<ul>' + ul.map(x => '<li>' + x + '</li>').join('') + '</ul>'; ul = []; } };
  for (const line of par.split('\n')) { const raw = line.trim(); if (!raw) continue; const e = esc(raw).replace(/^【([^】]+)】/, '<strong class="lead">$1</strong>'); if (/^- /.test(raw)) ul.push(e.slice(2)); else { flush(); h += '<p>' + e + '</p>'; } } flush(); return h; }).join('');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 在线预览（嵌入框架）中：外站播放器、PDF、下载与 confirm 均不可用，改用链接 / 复制 / 页内确认
const FRAMED = (() => { try { return window.self !== window.top; } catch { return true; } })();
if (FRAMED) document.documentElement.classList.add('framed');
const BV = 'https://www.bilibili.com/video/BV1At421h7Ui/?p=';
const pad2 = n => String(n).padStart(2, '0');
const UNIT_COLOR = { teal: 'var(--teal)', mustard: 'var(--mustard)', rust: 'var(--rust)' };
const drillById = Object.fromEntries(D.drills.map(d => [d.id, d]));
const conceptById = Object.fromEntries(D.concepts.map(c => [c.id, c]));
const courseTitle = id => (D.courseCatalog.find(c => c.id === id) || {}).title || ('第' + id + '课');
const chapter = part => CHAPTERS[part - 1];

/* ---------------- 存储（兼容 v1.3 的 trace-lab-v1） ---------------- */
const KEY = 'trace-lab-v1';
function blank() { return { completed: [], guided: [], checks: [], attempts: [], topicPractice: {}, reviewV13: { answers: {}, attempts: [], reflection: '', selfCheck: [] } }; }
let rec = blank();
try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw && typeof raw === 'object') rec = Object.assign(blank(), raw); } catch {}
['completed', 'guided', 'checks', 'attempts'].forEach(k => { if (!Array.isArray(rec[k])) rec[k] = []; });
if (!rec.topicPractice || typeof rec.topicPractice !== 'object') rec.topicPractice = {};
const rv = rec.reviewV13 = Object.assign({ answers: {}, attempts: [], reflection: '', selfCheck: [] }, rec.reviewV13 || {});
let saveWarned = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch { if (!saveWarned) { saveWarned = true; toast('当前浏览器无法保存进度，仍可导出学习记录'); } } }
const isDone = i => rec.guided.includes(i);
const doneCount = () => D.stages.filter((_, i) => isDone(i)).length;
const allDone = () => doneCount() === D.stages.length;
const nextStage = () => { const n = D.stages.findIndex((_, i) => !isDone(i)); return n < 0 ? 0 : n; };
const dlog = () => rec.topicPractice;

/* ---------------- 通用 UI ---------------- */
let toastTimer = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
function reveal(el, block = 'start') { if (!el) return; const r = el.getBoundingClientRect(), head = 110; if (r.top < head || r.top > innerHeight * 0.7) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block }); }
function animateIn(el) { if (!el || reduceMotion || !el.animate) return; el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,.61,.36,1)' }); }
function updateHeader() {
  const n = doneCount();
  $('#hdr-progress').textContent = 'PCB / 01 · ' + n + '/6';
  $('#begin').innerHTML = (n === 0 ? '从第 1 步开始' : n === 6 ? '六步已完成 · 去单元检查' : '继续第 ' + (nextStage() + 1) + ' 步') + ' <span>↗</span>';
  $('#progress').innerHTML = '<span class="meter-label">已完成 ' + n + ' / 6 阶段</span><span class="meter">' + D.stages.map((_, i) => '<i class="' + (isDone(i) ? 'on' : '') + '" style="--c:' + UNIT_COLOR[D.units[D.stages[i].unit].color] + '"></i>').join('') + '</span>';
}

/* ---------------- 路由 ---------------- */
const VIEWS = ['learn', 'map', 'lab', 'library', 'practice'], ALIAS = { sources: 'library', review: 'practice' };
const scrollMemo = {}; let current = null; const rendered = {};
function parseHash() { const h = location.hash.slice(1); return VIEWS.includes(h) ? h : ALIAS[h] || 'learn'; }
function go(name, { push = true, keepScroll = false } = {}) {
  name = ALIAS[name] || name; if (!VIEWS.includes(name)) name = 'learn';
  if (current) scrollMemo[current] = scrollY;
  const changed = current !== name; current = name;
  $$('.view').forEach(v => { v.hidden = v.id !== name; });
  $$('header nav button').forEach(b => { const on = b.dataset.view === name; b.classList.toggle('active', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  if (!rendered[name] || name === 'practice' || name === 'map') { RENDER[name](); rendered[name] = true; }
  if (push && location.hash !== '#' + name) history.pushState({ view: name }, '', '#' + name);
  if (changed && !keepScroll) window.scrollTo({ top: scrollMemo[name] || 0, behavior: 'instant' });
}
addEventListener('popstate', () => go(parseHash(), { push: false }));
document.addEventListener('click', e => {
  const t = e.target.closest('[data-view],[data-go]'); if (!t || t.closest('#lab-dyn')) return;
  if (t.matches('a')) e.preventDefault();
  go(t.dataset.view || t.dataset.go);
});

/* ================= 学习路径 ================= */
let active = 0, quizChoice = null;
function renderUnits() {
  $('#unit-cards').innerHTML = D.units.map((u, k) => '<li><button class="unit-card" data-unit="' + k + '"><strong>' + u.name + '</strong><span>' + u.desc + '</span><small>阶段 ' + u.stages.map(s => s + 1).join(' · ') + ' — ' + u.stages.map(s => isDone(s) ? '✓' : '○').join(' ') + '</small></button></li>').join('');
}
function renderStageNav() {
  $('#lesson-nav').innerHTML = D.stages.map((s, n) => {
    const st = isDone(n) ? '学习与练习完成 ✓' : n === active ? '正在学习' : '先读例子，再动手验证';
    return '<button data-lesson="' + n + '" class="' + (n === active ? 'active ' : '') + (isDone(n) ? 'done' : '') + '" ' + (n === active ? 'aria-current="step"' : '') + ' style="--c:' + UNIT_COLOR[D.units[s.unit].color] + '"><span>' + pad2(n + 1) + ' / ' + s.title + '</span><small>' + st + '</small></button>';
  }).join('');
}
function conceptChips(ids) { return ids.map(id => { const c = conceptById[id], m = mastery(c); return '<button class="chip" data-concept="' + id + '" title="打开概念卡">' + c.name + (m.total ? ' <i class="dot ' + m.level + '"></i>' : '') + '</button>'; }).join(''); }
function lesson(i, { scroll = false } = {}) {
  active = i; quizChoice = null; const s = D.stages[i], u = D.units[s.unit], done = isDone(i);
  renderStageNav();
  const el = $('#lesson');
  el.innerHTML =
    '<p class="lesson-tag" style="--c:' + UNIT_COLOR[u.color] + '"><i class="unit-dot"></i>' + u.name + ' · 第 ' + (i + 1) + ' 步 / 6</p>' +
    '<h2>' + s.question + '</h2><p class="stage-aim">' + s.input + '</p>' +
    '<div class="lesson-meta"><span>本步目标</span><p>' + s.aim + '</p><span>本步概念</span><div class="chips">' + conceptChips(s.concepts) + '</div></div>' +
    '<div id="written-guide" class="guide-body">' + s.cases.map(c => '<h3>' + c.h + '</h3><p>' + c.t + '</p>').join('') + '</div>' +
    '<p class="takeaway"><strong>本步成果</strong>　' + s.output + '</p>' +
    '<details class="embedded-handbook" id="handbook"><summary>对照本步的原课件、逐页讲解与视频 <small>' + s.parts.length + ' 集 · 阅读建议</small></summary><div class="handbook-inner"></div></details>' +
    '<div class="stage-practice" id="stage-practice"><h3>用这块板验证</h3><p>' + s.task + '</p><div id="practice-content">' + practiceMarkup(i) + '</div><p id="stage-feedback" role="status" aria-live="polite">' + (done ? '本阶段学习与练习已完成 ✓' : '') + '</p></div>' +
    '<div class="lesson-foot"><button id="prev-stage" ' + (i === 0 ? 'disabled' : '') + '>← 上一步</button><button id="next" class="primary" ' + (done ? '' : 'disabled') + '>' + (i === 5 ? '进入单元检查' : '继续第 ' + (i + 2) + ' 步') + ' <span>→</span></button></div>';
  animateIn(el);
  if (scroll) reveal(el);
}
function practiceMarkup(i) {
  const s = D.stages[i];
  if (s.practice === 'quiz') { const q = s.quiz; return '<fieldset class="mini-question"><legend>' + q.q + '</legend>' + q.options.map((x, n) => '<label><input type="radio" name="stage-answer" value="' + n + '"' + (isDone(i) && n === q.answer ? ' checked' : '') + '> ' + x + '</label>').join('') + '</fieldset><button id="verify-stage">确认理解</button>'; }
  if (s.practice === 'checklist') return '<div class="final-checklist">' + D.checklist.map((t, n) => '<label><input type="checkbox" data-check="' + n + '"' + (isDone(i) ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div><button id="verify-stage">完成复核准备</button>';
  const steps = { 'lab-connect': '亲手连接三个网络并通过检查（载入示例不算完成）', 'lab-move': '移动任一元件后，仍通过连接与布局检查', 'lab-fault': '注入短接 → 检查发现 → 撤销 → 复查通过' }[s.practice];
  return '<div class="lab-call"><p><strong>实验任务</strong>　' + steps + '</p><button id="start-practice" class="primary">' + (isDone(i) ? '再做一次实验' : '打开实验台') + ' <span>↗</span></button></div>';
}
function passStage(i, msg) {
  const first = !isDone(i);
  if (first) rec.guided.push(i); if (!rec.completed.includes(i)) rec.completed.push(i); save();
  if (first) toast('第 ' + (i + 1) + ' 步完成 ✓');
  updateHeader(); renderUnits();
  if (current === 'learn' && active === i) { renderStageNav(); $('#next').disabled = false; $('#stage-feedback').textContent = msg || '本阶段学习与练习已完成 ✓'; }
}
function renderHandbook(i) {
  const s = D.stages[i], box = $('#handbook .handbook-inner'); if (!box || box.childElementCount) return;
  const vids = s.videos.map(([p, l]) => '<a href="' + BV + p + '" target="_blank" rel="noopener">P' + p + ' / ' + l + ' ↗</a>').join('');
  const parts = s.parts.map(p => chapter(p)).filter(Boolean);
  box.innerHTML = '<p class="read-tip"><strong>阅读建议</strong>　' + s.read + '</p><p class="stage-videos">' + vids + '</p>' +
    '<div class="chapter-tabs" role="tablist">' + parts.map(c => '<button role="tab" data-part="' + c.part + '">P' + c.part + ' · ' + c.title.replace(/^第\d+课\s*/, '') + '</button>').join('') + '</div><div class="chapter-body"></div>';
  const want = D.featuredPart[i]; showChapter(box, parts.some(c => c.part === want) ? want : parts[0].part);
}
function showChapter(box, part) {
  $$('.chapter-tabs button', box).forEach(b => b.setAttribute('aria-selected', String(+b.dataset.part === part)));
  const body = $('.chapter-body', box); body.innerHTML = chapterHTML(part, { slides: true }); mountChapterExtras(body, part); animateIn(body);
}
function chapterHTML(part, { slides }) {
  const c = chapter(part); if (!c) return '';
  const course = part - 1, sl = PAGES[course];
  let h = '<h4>' + c.question + '</h4>' + c.guide.map((t, k) => (c.headings[k] ? '<h5>' + c.headings[k] + '</h5>' : '') + '<div class="rich">' + rich(t) + '</div>').join('');
  if (slides && sl) {
    const first = D.featuredSlide[course] || 1;
    h += '<h4>原课件与逐页讲解</h4><div class="slide-strip" data-course="' + course + '">' + sl.map(([n, t]) => '<button data-slide="' + n + '" title="' + esc(t) + '"' + (n === first ? ' aria-pressed="true"' : '') + '>' + n + '</button>').join('') + '</div>' +
      '<div class="lecture-spread inline-lecture" data-course="' + course + '"></div>';
  }
  h += '<h4>动手练习</h4><p>' + c.exercise + '</p><details class="self-check"><summary>练习后展开自检</summary><p>' + c.check + '</p></details>' +
    '<h4>回看对应讲解</h4><p class="markers">' + c.markers.map(m => { const t = m.match(/(\d+):(\d+)/); return '<a target="_blank" rel="noopener" href="' + BV + part + (t ? '&t=' + (60 * +t[1] + +t[2]) : '') + '">' + m + '</a>'; }).join('') + '</p>' +
    '<div class="chapter-drills"></div><small>原课程：Expert电子实验室 · 文字指南与练习整理：IKT · 依据：' + esc(c.evidence || '') + '</small>';
  return h;
}
function showInlineSlide(spread, course, n) {
  const row = PAGES[course].find(r => r[0] === n); if (!row) return; const [num, title, time, comment] = row;
  spread.innerHTML = '<img loading="lazy" decoding="async" src="materials/course-' + pad2(course) + '/page-' + num + '.webp" alt="' + esc(title) + '，原课件第' + num + '页" width="1280" height="720"><div><strong>' + title + '</strong><div class="rich">' + rich(comment) + '</div><small>Expert电子实验室 · 原课件第' + num + '页' + (time === '-' ? '' : ' · 相关讲解 ' + time) + '</small><button data-open-course="' + course + '" data-page="' + num + '">打开大图与视频 ↗</button></div>';
  const strip = spread.previousElementSibling; if (strip) $$('button', strip).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.slide === num)));
}
function mountChapterExtras(body, part) {
  const spread = $('.inline-lecture', body); if (spread) { const course = +spread.dataset.course; showInlineSlide(spread, course, D.featuredSlide[course] || 1); }
  const ids = [...(D.chapterLinks[part] || []), D.chapterDrills[part] ? 'pcb-' + D.chapterDrills[part] : null].filter(id => id && drillById[id]);
  const box = $('.chapter-drills', body); if (!box || !ids.length) return;
  box.innerHTML = '<h4>补充案例与随堂练习</h4>' + (ids.length > 1 ? '<div class="chips">' + ids.map((id, k) => '<button class="chip" data-inline-drill="' + id + '"' + (k ? '' : ' aria-pressed="true"') + '>' + drillById[id].title + '</button>').join('') + '</div>' : '') + '<article class="drill-card inline"></article>';
  drawDrill($('article', box), drillById[ids[0]]);
}
// 学习路径的事件委托（只绑定一次）
$('#learn').addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.lesson !== undefined) { lesson(+t.dataset.lesson, { scroll: true }); return; }
  if (t.dataset.unit !== undefined) { lesson(D.units[+t.dataset.unit].stages.find(s => !isDone(s)) ?? D.units[+t.dataset.unit].stages[0], { scroll: true }); return; }
  if (t.id === 'next') { if (!isDone(active)) return; if (active === 5) { go('practice'); setPracMode('check'); } else lesson(active + 1, { scroll: true }); return; }
  if (t.id === 'prev-stage') { lesson(active - 1, { scroll: true }); return; }
  if (t.id === 'start-practice') { startGuided(active); return; }
  if (t.id === 'verify-stage') { verifyStage(); return; }
  if (t.dataset.part && t.closest('.chapter-tabs')) { showChapter(t.closest('.handbook-inner'), +t.dataset.part); return; }
});
$('#learn').addEventListener('toggle', e => { if (e.target.id === 'handbook' && e.target.open) renderHandbook(active); }, true);
function verifyStage() {
  const s = D.stages[active], fb = $('#stage-feedback');
  if (s.practice === 'quiz') {
    const a = $('input[name="stage-answer"]:checked'); if (!a) { fb.textContent = '先选择一个答案。'; return; }
    if (+a.value !== s.quiz.answer) { fb.textContent = '再想一想：' + s.quiz.explain; fb.classList.add('shake'); setTimeout(() => fb.classList.remove('shake'), 400); window.IKTfx && IKTfx.bad(); return; }
    window.IKTfx && IKTfx.ok(fb);
    passStage(active, '理解正确。' + s.quiz.explain);
  } else if (s.practice === 'checklist') {
    if ($$('.final-checklist input').some(x => !x.checked)) { fb.textContent = '请逐项阅读并勾选，再继续。'; return; }
    passStage(active, '复核准备完成 ✓ 可以进入单元检查。');
  }
}
$('#begin').onclick = () => { if (allDone()) { go('practice'); setPracMode('check'); return; } lesson(nextStage()); $('.learning').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); };
// 首页内联检索
const doubt = $('#doubt');
doubt.addEventListener('input', () => drawResults($('#doubt-results'), doubt.value, 6));
doubt.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runFirst($('#doubt-results'), doubt.value); } });
$('#ask').onclick = () => runFirst($('#doubt-results'), doubt.value);
function runFirst(list, q) { const r = search(q, 6); if (!r.length) { $('#answer').textContent = '当前知识卡未覆盖这个问题。可尝试“封装、飞线、布局、DRC”，或到资料库查看原始资料。'; drawResults(list, q, 6); return; } r[0].go(); }

/* ================= 知识地图 ================= */
function mastery(c) {
  const ids = c.drills, log = dlog(), right = ids.filter(id => log[id]?.correct).length, tried = ids.filter(id => log[id]).length;
  return { right, total: ids.length, level: tried === 0 ? 'none' : right === ids.length ? 'full' : right ? 'part' : 'miss' };
}
function renderMap() {
  const root = $('#map');
  const unitHTML = D.units.map((u, k) => '<section class="kmap-unit" style="--c:' + UNIT_COLOR[u.color] + '"><header><span>单元 ' + pad2(k + 1) + '</span><h2>' + u.name + '</h2><p>' + u.desc + '</p></header>' +
    u.stages.map(i => { const s = D.stages[i]; return '<article class="kmap-stage' + (isDone(i) ? ' done' : '') + '"><button class="kmap-stage-btn" data-stage="' + i + '"><span>阶段 ' + (i + 1) + (isDone(i) ? ' ✓' : '') + '</span>' + s.title + '</button><p>' + s.aim + '</p><div class="kmap-concepts">' + s.concepts.map(id => { const c = conceptById[id], m = mastery(c); return '<button class="kc ' + m.level + '" data-concept="' + id + '"><b>' + c.name + '</b><small>' + m.right + '/' + m.total + '</small></button>'; }).join('') + '</div><p class="kmap-src">课件：' + s.courses.map(n => '<button class="link" data-open-course="' + n + '">第' + n + '课</button>').join(' · ') + '</p></article>'; }).join('') + '</section>').join('');
  const trackHTML = D.tracks.map(t => { const ready = isDone(t.after), n = t.topic === null ? 0 : D.drills.filter(d => d.topic === t.topic).length; return '<article class="track' + (ready ? ' ready' : '') + '"><p class="eyebrow">' + (ready ? '前置已完成' : '建议先完成阶段 ' + (t.after + 1)) + '</p><h3>' + t.name + '</h3><p>' + t.desc + '</p>' + (t.hint ? '<p class="subtle">' + t.hint + '</p>' : '') + '<div class="row">' + (t.parts.length ? '<button data-track-videos="' + t.parts.join(',') + '">看 ' + t.parts.length + ' 集视频要点</button>' : '') + (n ? '<button data-track-topic="' + t.topic + '">练 ' + n + ' 道题</button>' : '') + '</div></article>'; }).join('');
  const total = D.concepts.length, mastered = D.concepts.filter(c => mastery(c).level === 'full').length;
  root.innerHTML = '<div class="section-heading"><div><p class="eyebrow">KNOWLEDGE MAP</p><h1 class="page-title">三个单元，六个阶段，十二个概念。</h1><p>主线从左到右；悬停或聚焦一个概念，会高亮它的前置与后续。点开概念卡可直接练相关题。</p></div><div class="kmap-stat"><b>' + mastered + '</b>/' + total + '<span>概念已掌握</span></div></div>' +
    '<p class="kmap-legend"><span><i class="dot full"></i>相关题全对</span><span><i class="dot part"></i>部分答对</span><span><i class="dot miss"></i>答错待重练</span><span><i class="dot none"></i>未练习</span></p>' +
    '<div class="kmap" id="kmap"><svg class="kmap-links" aria-hidden="true"></svg>' + unitHTML + '</div>' +
    '<div class="section-heading"><div><p class="eyebrow">ELECTIVES</p><h2>拓展模块 · 学完前置阶段再选</h2><p class="subtle">这些内容在课程里有，但不在六阶段主线中；按需进入，不影响主线进度。</p></div></div><div class="tracks">' + trackHTML + '</div>';
}
function focusConcept(id) {
  const map = $('#kmap'); if (!map) return; const svg = $('.kmap-links', map);
  $$('.kc', map).forEach(b => b.classList.remove('is-focus', 'is-pre', 'is-post'));
  if (!id) { map.classList.remove('has-focus'); svg.innerHTML = ''; return; }
  const c = conceptById[id]; map.classList.add('has-focus');
  const el = $('.kc[data-concept="' + id + '"]', map); el.classList.add('is-focus');
  const post = D.concepts.filter(x => x.pre.includes(id)).map(x => x.id);
  c.pre.forEach(p => $('.kc[data-concept="' + p + '"]', map)?.classList.add('is-pre'));
  post.forEach(p => $('.kc[data-concept="' + p + '"]', map)?.classList.add('is-post'));
  const box = map.getBoundingClientRect(), mid = n => { const r = n.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; };
  const [x2, y2] = mid(el);
  svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
  svg.innerHTML = [...c.pre.map(p => [p, 'pre']), ...post.map(p => [p, 'post'])].map(([p, k]) => { const n = $('.kc[data-concept="' + p + '"]', map); if (!n) return ''; const [x1, y1] = mid(n); const a = k === 'pre' ? [x1, y1, x2, y2] : [x2, y2, x1, y1]; const mx = (a[0] + a[2]) / 2; return '<path class="' + k + '" d="M' + a[0] + ' ' + a[1] + ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + a[3] + ' ' + a[2] + ' ' + a[3] + '"/>'; }).join('');
}
$('#map').addEventListener('pointerover', e => { const k = e.target.closest('.kc'); if (k) focusConcept(k.dataset.concept); });
$('#map').addEventListener('pointerout', e => { const k = e.target.closest('.kc'); if (k && !k.contains(e.relatedTarget)) focusConcept(null); });
$('#map').addEventListener('focusin', e => { const k = e.target.closest('.kc'); focusConcept(k ? k.dataset.concept : null); });
$('#map').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.stage !== undefined) { go('learn'); lesson(+t.dataset.stage); $('.learning').scrollIntoView({ block: 'start' }); }
  else if (t.dataset.trackVideos) { go('library'); libTab = 'videos'; libFocusParts = t.dataset.trackVideos.split(',').map(Number); renderLibrary(); }
  else if (t.dataset.trackTopic !== undefined) { go('practice'); prac.topic = +t.dataset.trackTopic; prac.level = firstLevel(prac.topic); prac.concept = null; prac.wrong = false; prac.cur = null; setPracMode('drill'); }
});

/* ---------- 概念卡抽屉（全站共用） ---------- */
let drawerReturn = null;
function openConcept(id) {
  const c = conceptById[id]; if (!c) return; const m = mastery(c), s = D.stages[c.stage], log = dlog();
  const post = D.concepts.filter(x => x.pre.includes(id));
  $('#drawer-body').innerHTML = '<h2 id="drawer-title">' + c.name + '</h2><p class="drawer-stage">阶段 ' + (c.stage + 1) + ' · ' + s.title + '</p>' +
    '<dl><dt>一句话</dt><dd>' + c.one + '</dd><dt>前置</dt><dd>' + (c.pre.length ? conceptChips(c.pre) : '无，可直接开始') + '</dd><dt>后续</dt><dd>' + (post.length ? conceptChips(post.map(x => x.id)) : '—') + '</dd><dt>常见误区</dt><dd class="map-trap">' + c.trap + '</dd><dt>出处</dt><dd><button class="link" data-open-course="' + c.course + '" data-page="' + c.page + '">第' + c.course + '课 · ' + courseTitle(c.course) + ' · 第' + c.page + '页 ↗</button></dd></dl>' +
    '<h3>相关练习 <small>' + m.right + '/' + m.total + ' 已答对</small></h3><ul class="drawer-drills">' + c.drills.map(d => '<li class="' + (log[d] ? (log[d].correct ? 'ok' : 'bad') : '') + '"><button class="link" data-drill-go="' + d + '" data-concept-ctx="' + id + '">' + drillById[d].title + '</button></li>').join('') + '</ul>' +
    '<div class="row"><button class="primary" data-concept-practice="' + id + '">练这 ' + m.total + ' 道题 <span>→</span></button><button data-concept-stage="' + c.stage + '">回到阶段 ' + (c.stage + 1) + '</button></div>';
  const d = $('#concept-drawer'); if (d.hidden) drawerReturn = document.activeElement; d.hidden = false; requestAnimationFrame(() => d.classList.add('open')); $('#drawer-close').focus();
}
function closeConcept() { const d = $('#concept-drawer'); d.classList.remove('open'); setTimeout(() => { d.hidden = true; }, reduceMotion ? 0 : 220); drawerReturn?.focus?.(); }
$('#drawer-close').onclick = closeConcept;
$('#concept-drawer').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.conceptPractice) { closeConcept(); go('practice'); prac.concept = t.dataset.conceptPractice; prac.wrong = false; prac.cur = null; setPracMode('drill'); }
  else if (t.dataset.drillGo) { closeConcept(); go('practice'); prac.concept = t.dataset.conceptCtx; prac.wrong = false; prac.cur = t.dataset.drillGo; setPracMode('drill'); }
  else if (t.dataset.conceptStage !== undefined) { closeConcept(); go('learn'); lesson(+t.dataset.conceptStage); $('.learning').scrollIntoView({ block: 'start' }); }
});
document.addEventListener('click', e => { const t = e.target.closest('[data-concept]'); if (t) openConcept(t.dataset.concept); });

/* ================= 课件阅读器 ================= */
let rCourse = 3, rPage = 1;
function openCourse(id, page = 1) {
  if (!PAGES[id]) return; rCourse = id; rPage = page;
  const sel = $('#reader-jump'); sel.replaceChildren(); for (const [n, t] of PAGES[id]) sel.add(new Option(n + ' · ' + t, n));
  showPage(); const d = $('#course-reader'); if (!d.open) d.showModal();
}
function showPage() {
  const rows = PAGES[rCourse], idx = Math.max(0, rows.findIndex(r => r[0] === rPage)), [page, title, time, comment] = rows[idx]; rPage = page;
  const dir = 'materials/course-' + pad2(rCourse);
  $('#reader-title').textContent = '第' + rCourse + '课 · ' + courseTitle(rCourse);
  $('#lecture-topic').textContent = title;
  $('#reader-guide').innerHTML = rich(comment);
  $('#reader-origin-note').textContent = 'Expert电子实验室 · 原课件第' + page + '页 · IKT整理';
  const img = $('#reader-image'); img.classList.add('loading'); img.onload = () => img.classList.remove('loading'); img.src = dir + '/page-' + page + '.webp'; img.alt = title + '，原课件第' + page + '页';
  if (rows[idx + 1]) { const pre = new Image(); pre.src = dir + '/page-' + rows[idx + 1][0] + '.webp'; }
  $('#reader-pdf').href = dir + '.pdf#page=' + page;
  $('#reader-page').textContent = (idx + 1) + ' / ' + rows.length; $('#reader-jump').value = page;
  const timed = time !== '-', sec = timed ? time.split(':').reduce((a, b) => a * 60 + +b, 0) : 0;
  $('#reader-link').href = BV + (rCourse + 1) + (timed ? '&t=' + sec : ''); $('#reader-link').textContent = timed ? 'B站回看 ' + time + ' ↗' : '本课原视频 ↗';
  $('#lecture-player').replaceChildren(); $('#lecture-play').hidden = !timed;
  $('#lecture-play').onclick = () => { const f = document.createElement('iframe'); f.title = title + ' · 原视频'; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.src = 'https://player.bilibili.com/player.html?bvid=BV1At421h7Ui&p=' + (rCourse + 1) + '&t=' + sec + '&autoplay=1'; $('#lecture-player').replaceChildren(f); };
  $('#reader-prev').disabled = idx === 0; $('#reader-next').disabled = idx === rows.length - 1;
}
function flip(d) { const rows = PAGES[rCourse], idx = rows.findIndex(r => r[0] === rPage) + d; if (rows[idx]) { rPage = rows[idx][0]; showPage(); } }
$('#reader-jump').onchange = e => { rPage = +e.target.value; showPage(); };
$('#reader-prev').onclick = () => flip(-1); $('#reader-next').onclick = () => flip(1);
$('#reader-close').onclick = () => $('#course-reader').close();
$('#course-reader').addEventListener('close', () => $('#lecture-player').replaceChildren());
$('#course-reader').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#course-reader').addEventListener('keydown', e => { if (e.target.matches('select,input')) return; if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); } });
let swipeX = null; $('.reader-sheet').addEventListener('pointerdown', e => { swipeX = e.clientX; }); $('.reader-sheet').addEventListener('pointerup', e => { if (swipeX !== null && Math.abs(e.clientX - swipeX) > 60) flip(e.clientX < swipeX ? 1 : -1); swipeX = null; });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open-course],[data-slide],[data-inline-drill]'); if (!t) return;
  if (t.dataset.openCourse) { openCourse(+t.dataset.openCourse, +(t.dataset.page || 1)); return; }
  if (t.dataset.slide) { const strip = t.closest('.slide-strip'); showInlineSlide(strip.nextElementSibling, +strip.dataset.course, +t.dataset.slide); return; }
  if (t.dataset.inlineDrill) { const box = t.closest('.chapter-drills'); $$('[data-inline-drill]', box).forEach(b => b.setAttribute('aria-pressed', String(b === t))); drawDrill($('article', box), drillById[t.dataset.inlineDrill]); }
});

/* ================= 题目卡（随堂、资料库、练习中心共用） ================= */
function drawDrill(box, q, { hub = false } = {}) {
  const log = dlog()[q.id];
  box.innerHTML = '<p class="question-topic">' + D.topics[q.topic] + ' · ' + D.levels[q.level] + (log ? ' · ' + (log.correct ? '已答对' : '待重练') : '') + '</p><h3>' + q.title + '</h3><p>' + q.lesson + '</p>' +
    '<p class="drill-src">' + (q.src ? (q.src.url ? '<a href="' + q.src.url + '" target="_blank" rel="noopener">' + esc(q.src.name) + ' ↗</a>' : esc(q.src.name)) : '本题为 IKT 原创练习，无外部来源。') + '</p>' +
    '<form><fieldset><legend>' + q.prompt + '</legend>' + (q.options ? q.options.map((c, i) => '<label><input type="radio" name="choice" value="' + i + '" required> ' + c + '</label>').join('') : '<input type="number" name="number" step="any" required aria-label="' + esc(q.prompt) + '" inputmode="decimal">') + '</fieldset><button type="submit">核对答案</button></form><div class="drill-result" role="status" aria-live="polite"></div><div class="row drill-actions"></div>';
  const form = $('form', box), res = $('.drill-result', box), act = $('.drill-actions', box);
  form.onsubmit = e => {
    e.preventDefault(); const v = Number(new FormData(form).get(q.options ? 'choice' : 'number'));
    const ok = q.options ? v === q.answer : Math.abs(v - q.answer) <= (q.tolerance || 0) + 1e-9;
    const L = dlog(); L[q.id] = { correct: ok, tries: (L[q.id]?.tries || 0) + 1, time: new Date().toISOString() }; save();
    res.className = 'drill-result ' + (ok ? 'ok' : 'bad'); res.innerHTML = '<strong>' + (ok ? '答对了。' : '再想一遍。') + '</strong>' + q.feedback; window.IKTfx && (ok ? IKTfx.ok(res) : IKTfx.bad(res));
    act.innerHTML = ok ? '' : '<button type="button" data-retry>重新作答</button>';
    if (hub) { const nx = nextInBatch(q.id); act.insertAdjacentHTML('beforeend', nx ? '<button type="button" class="primary" data-next-drill="' + nx + '">练下一题 <span>→</span></button>' : '<span class="subtle">本组已练完 ✓</span>'); refreshHubList(); renderPracSummary(); }
  };
  act.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.retry !== undefined) { form.reset(); res.className = 'drill-result'; res.textContent = ''; act.innerHTML = ''; form.querySelector('input').focus(); } if (b.dataset.nextDrill) { prac.cur = b.dataset.nextDrill; drawHubCard(); } };
}

/* ================= 资料库 ================= */
let libTab = 'courses', libFocusParts = null;
const LIB_TABS = [['courses', '课件精读'], ['videos', '29 集视频'], ['field', '延伸案例'], ['external', '外部资料与来源分级']];
const match = (text, q) => !q || q.split(/\s+/).every(w => text.toLowerCase().includes(w));
function libData(q) {
  return {
    courses: D.courseCatalog.filter(c => match(c.title + c.guide + c.note, q)),
    videos: CHAPTERS.filter(c => (!libFocusParts || libFocusParts.includes(c.part)) && match(c.title + c.question + c.guide.join('') + c.markers.join(''), q)),
    field: D.fieldGroups.map((g, gi) => ({ g, gi, units: g.ids.map(id => drillById[id]).filter(u => match(g.title + u.title + u.lesson + u.prompt, q)) })).filter(x => x.units.length),
    external: D.external.filter(s => match(s.title + s.desc + s.label, q))
  };
}
function renderLibrary() {
  const q = $('#sourceSearch').value.trim().toLowerCase(), data = libData(q);
  const count = k => k === 'field' ? data.field.reduce((a, x) => a + x.units.length, 0) : data[k].length;
  $('#lib-tabs').innerHTML = LIB_TABS.map(([k, l]) => '<button role="tab" data-lib-tab="' + k + '" aria-selected="' + (k === libTab) + '">' + l + ' <small>' + count(k) + '</small></button>').join('');
  const body = $('#lib-body'); let h = '';
  if (libTab === 'courses') {
    for (let st = 0; st < 6; st++) { const rows = data.courses.filter(c => c.level === st); if (!rows.length) continue;
      h += '<section class="resource-level"><p class="eyebrow">阶段 ' + (st + 1) + ' · ' + (st < 2 ? '基础' : st < 5 ? '实践' : '复核') + '</p><h2>' + D.stages[st].title + '</h2>' + rows.map(c => '<article class="resource"><span class="type">第' + c.id + '课<br>' + (PAGES[c.id] ? PAGES[c.id].length + ' 页' : '') + '</span><div><h3>' + c.title + '</h3><p>' + c.guide + '</p><details><summary>阅读提醒</summary><p>' + c.note + '</p></details></div><button data-open-course="' + c.id + '" data-page="' + c.page + '">看原图与讲解 ↗</button></article>').join('') + '</section>'; }
  } else if (libTab === 'videos') {
    if (!FRAMED) h += '<p class="subtle">也可打开<a href="courses/index.html" target="_blank" rel="noopener">独立课程手册页 ↗</a>（含可下载的 Word 版手册）。</p>';
    if (libFocusParts) h += '<p class="filter-pill">仅显示拓展模块相关的 ' + libFocusParts.length + ' 集 <button data-clear-focus>显示全部 ×</button></p>';
    for (const g of D.videoGroups) { const rows = data.videos.filter(c => c.part >= g.from && c.part <= g.to); if (!rows.length) continue;
      h += '<section class="resource-level"><p class="eyebrow">P' + g.from + '–P' + g.to + '</p><h2>' + g.name + '</h2>' + rows.map(c => '<details class="video-item" data-part="' + c.part + '"' + (libFocusParts && libFocusParts.length < 3 ? ' open' : '') + '><summary><span class="vp">P' + pad2(c.part) + '</span><span><b>' + c.title + '</b><small>' + c.question + '</small></span>' + (PAGES[c.part - 1] ? '<i class="tag">有课件</i>' : '') + '</summary><div class="video-body"></div></details>').join('') + '</section>'; }
  } else if (libTab === 'field') {
    for (let tp = 0; tp < D.topics.length; tp++) { const groups = data.field.filter(x => x.g.topic === tp); if (!groups.length) continue;
      h += '<section class="resource-level"><p class="eyebrow">延伸案例</p><h2>' + D.topics[tp] + '</h2>' + groups.map(({ g, units }) => '<article class="field-group"><h3>' + g.title + '</h3><p class="subtle">' + esc(g.author) + '</p><p>' + g.intro + '</p>' + units.map(u => '<details class="field-unit" data-drill="' + u.id + '"' + (q ? ' open' : '') + '><summary>' + u.title + '</summary><div class="drill-card"></div></details>').join('') + '</article>').join('') + '</section>'; }
  } else {
    h += '<section class="resource-level"><p class="eyebrow">延伸阅读 / 主线完成后按需使用</p>' + data.external.map(s => '<article class="resource"><span class="type">' + s.label + '</span><div><h3>' + s.title + '</h3><p>' + s.desc + '</p></div><a href="' + s.url + '" target="_blank" rel="noopener">打开来源 ↗</a></article>').join('') + '</section>' +
      '<section class="resource-level"><p class="eyebrow">SOURCE TIERS</p><h2>来源分级</h2><p class="subtle">两条资料冲突时，按从上到下的顺序取舍。</p><div class="map-scroll"><table><tr><th>级别</th><th>包含</th><th>使用方式</th></tr>' + D.sourceTiers.map(r => '<tr><td>' + r.join('</td><td>') + '</td></tr>').join('') + '</table></div></section>';
  }
  body.innerHTML = h || '<p class="empty">没有匹配资料，换一个关键词，或切换上方分类（括号内为匹配数）。</p>';
  if (q && data.field.length) $$('.field-unit[open]', body).forEach(fillFieldUnit);
}
function fillFieldUnit(d) { const box = $('.drill-card', d); if (!box.childElementCount) drawDrill(box, drillById[d.dataset.drill]); }
function fillVideo(d) { const body = $('.video-body', d); if (body.childElementCount) return; const part = +d.dataset.part; body.innerHTML = chapterHTML(part, { slides: false }) + (PAGES[part - 1] ? '<button data-open-course="' + (part - 1) + '" data-page="' + (D.featuredSlide[part - 1] || 1) + '">看第' + (part - 1) + '课原课件 ↗</button>' : ''); mountChapterExtras(body, part); }
let libTimer = 0;
$('#sourceSearch').addEventListener('input', () => { clearTimeout(libTimer); libTimer = setTimeout(renderLibrary, 120); });
$('#library').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.libTab) { libTab = t.dataset.libTab; renderLibrary(); } if (t.dataset.clearFocus !== undefined) { libFocusParts = null; renderLibrary(); } });
$('#library').addEventListener('toggle', e => { const d = e.target; if (!d.open) return; if (d.matches('.video-item')) fillVideo(d); if (d.matches('.field-unit')) fillFieldUnit(d); }, true);
function openChapter(part) { libTab = 'videos'; libFocusParts = null; $('#sourceSearch').value = ''; go('library'); renderLibrary(); const d = $('.video-item[data-part="' + part + '"]'); if (d) { d.open = true; fillVideo(d); d.scrollIntoView({ block: 'start' }); } }

/* ================= 练习中心 ================= */
const prac = { mode: 'drill', topic: 0, level: 0, wrong: false, concept: null, cur: null };
let assessScope = null;
const firstLevel = tp => Math.min(...D.drills.filter(d => d.topic === tp).map(d => d.level));
function batch() {
  if (prac.concept) return conceptById[prac.concept].drills.map(id => drillById[id]);
  if (prac.wrong) return D.drills.filter(d => dlog()[d.id]?.correct === false);
  return D.drills.filter(d => d.topic === prac.topic && d.level === prac.level);
}
function nextInBatch(id) { const b = batch(), L = dlog(); return (b.find(x => x.id !== id && !L[x.id]?.correct) || b[b.findIndex(x => x.id === id) + 1])?.id; }
function setPracMode(m) { prac.mode = m; if (current === 'practice') renderPractice(); }
function renderPracSummary() {
  const L = dlog(), right = D.drills.filter(d => L[d.id]?.correct).length, wrong = D.drills.filter(d => L[d.id]?.correct === false).length, best = rv.attempts.filter(a => a.scope === 'full').reduce((m, a) => Math.max(m, a.score), -1);
  $('#prac-summary').innerHTML = [['阶段完成', doneCount() + '<small>/6</small>'], ['专项答对', right + '<small>/' + D.drills.length + '</small>'], ['待重练', wrong + '<small> 道</small>'], ['单元检查最好', best < 0 ? '—' : best + '<small>/12</small>']].map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('');
}
function renderPractice() {
  renderPracSummary();
  $('#prac-tabs').innerHTML = [['drill', '专项练习'], ['check', '单元检查' + (allDone() ? '' : ' 🔒')], ['record', '学习记录']].map(([k, l]) => '<button role="tab" data-prac-tab="' + k + '" aria-selected="' + (k === prac.mode) + '">' + l + '</button>').join('');
  const body = $('#prac-body');
  if (prac.mode === 'drill') renderHub(body); else if (prac.mode === 'check') renderCheck(body); else renderRecord(body);
  animateIn(body);
}
function renderHub(body) {
  const L = dlog();
  const topicChips = D.topics.map((t, i) => { const all = D.drills.filter(d => d.topic === i); return '<button data-topic="' + i + '" aria-pressed="' + (!prac.concept && !prac.wrong && prac.topic === i) + '">' + t + ' <small>' + all.filter(d => L[d.id]?.correct).length + '/' + all.length + '</small></button>'; }).join('');
  const levelChips = D.levels.map((l, i) => '<button data-level="' + i + '" aria-pressed="' + (!prac.concept && !prac.wrong && prac.level === i) + '"' + (D.drills.some(d => d.topic === prac.topic && d.level === i) ? '' : ' disabled') + '>' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][i] + ' ' + l + '</button>').join('');
  const wrongN = D.drills.filter(d => L[d.id]?.correct === false).length;
  body.innerHTML = '<div class="drill-controls"><span class="ctl-label">主题</span>' + topicChips + '</div><div class="drill-controls"><span class="ctl-label">层级</span>' + levelChips + '<button data-wrong aria-pressed="' + prac.wrong + '"' + (wrongN ? '' : ' disabled') + '>重练错题 <small>' + wrongN + '</small></button></div>' +
    (prac.concept ? '<p class="filter-pill">按概念练习：<b>' + conceptById[prac.concept].name + '</b> <button data-clear-concept>× 回到主题练习</button></p>' : '') +
    '<div class="prac-layout"><ol class="drill-list" id="drill-list"></ol><article class="drill-card" id="hub-card"></article></div>';
  refreshHubList(); drawHubCard();
}
function refreshHubList() {
  const list = $('#drill-list'); if (!list) return; const b = batch(), L = dlog();
  if (!b.length) { list.innerHTML = '<li class="empty">当前没有需要重练的错题 ✓</li>'; return; }
  if (!b.some(x => x.id === prac.cur)) prac.cur = (b.find(x => !L[x.id]?.correct) || b[0]).id;
  list.innerHTML = b.map((x, i) => '<li><button data-pick="' + x.id + '" class="' + (L[x.id] ? (L[x.id].correct ? 'ok' : 'bad') : '') + '" aria-current="' + (x.id === prac.cur) + '"><span>' + pad2(i + 1) + '</span>' + x.title + '</button></li>').join('');
}
function drawHubCard() { const card = $('#hub-card'); if (!card) return; const b = batch(); if (!b.length) { card.innerHTML = '<p>选择上方任一主题或层级开始。</p>'; return; } refreshHubList(); drawDrill(card, drillById[prac.cur], { hub: true }); animateIn(card); if (innerWidth < 900) reveal(card); }
$('#practice').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pracTab) { prac.mode = t.dataset.pracTab; renderPractice(); }
  else if (t.dataset.topic !== undefined) { prac.topic = +t.dataset.topic; prac.level = firstLevel(prac.topic); prac.wrong = false; prac.concept = null; prac.cur = null; renderHub($('#prac-body')); }
  else if (t.dataset.level !== undefined) { prac.level = +t.dataset.level; prac.wrong = false; prac.concept = null; prac.cur = null; renderHub($('#prac-body')); }
  else if (t.dataset.wrong !== undefined) { prac.wrong = !prac.wrong; prac.concept = null; prac.cur = null; renderHub($('#prac-body')); }
  else if (t.dataset.clearConcept !== undefined) { prac.concept = null; prac.cur = null; renderHub($('#prac-body')); }
  else if (t.dataset.pick) { prac.cur = t.dataset.pick; drawHubCard(); }
  else if (t.id === 'export') exportRecord();
  else if (t.dataset.reviewStage !== undefined) { go('learn'); lesson(+t.dataset.reviewStage); $('#written-guide').scrollIntoView({ block: 'start' }); }
});
// 单元检查
function renderCheck(body) {
  if (!allDone()) {
    body.innerHTML = '<div id="review-gate"><h2>先完成六个阶段的学习与随堂练习</h2><p>已完成 ' + doneCount() + ' / 6 个阶段。单元检查用于学完后的复核，不必现在猜答案；专项练习随时可以做。</p><ol class="gate-list">' + D.stages.map((s, i) => '<li class="' + (isDone(i) ? 'ok' : '') + '">' + (isDone(i) ? '✓ ' : '○ ') + s.title + '</li>').join('') + '</ol><button class="primary" data-resume>继续第 ' + (nextStage() + 1) + ' 阶段 <span>→</span></button></div>';
    $('[data-resume]', body).onclick = () => { go('learn'); lesson(nextStage()); $('.learning').scrollIntoView({ block: 'start' }); }; return;
  }
  const bank = D.assessment, scope = assessScope || bank.map(q => q.id), list = bank.filter(q => scope.includes(q.id));
  body.innerHTML = '<p class="eyebrow">学习证据 → 概念诊断 → 回学复测 → 迁移说明</p><p class="evidence-list">学习与练习：' + doneCount() + '/6 阶段完成。实验检查记录 ' + rec.checks.length + ' 次。概念检查和迁移说明分开记录，不把阅读完成当作掌握证明。</p><div class="review-dashboard" id="review-dashboard">' + dimensionSummary() + '</div>' +
    '<div class="review-tools"><button data-scope="all"' + (assessScope ? '' : ' aria-pressed="true"') + '>完整检查 · 12 题</button><button data-scope="wrong"' + (assessScope ? ' aria-pressed="true"' : '') + '>只复测当前错题</button><span class="subtle">' + (assessScope ? '错题复测：' + list.length + ' 题' : '覆盖六阶段，每阶段 2 题') + '</span></div>' +
    '<form id="quiz">' + list.map((q, i) => '<fieldset class="review-question"><p class="question-topic">STAGE ' + (q.stage + 1) + ' / ' + D.stages[q.stage].title + '</p><legend>' + (i + 1) + '. ' + q.q + '</legend>' + q.options.map((a, j) => '<label><input type="radio" name="review-' + q.id + '" value="' + j + '"' + (String(rv.answers[q.id]) === String(j) ? ' checked' : '') + '> ' + a + '</label>').join('') + '<div id="explain-' + q.id + '" class="answer-explanation" role="status"></div></fieldset>').join('') + '</form>' +
    '<button class="primary" id="grade">提交本次检查，生成诊断 <span>↗</span></button><div id="result" class="review-summary" aria-live="polite"></div>' +
    '<section class="transfer-card"><p class="eyebrow">TRANSFER / 用自己的话迁移</p><h2>供电和 LED 型号改变了，你会怎样重新核查？</h2><p>请写出要查的数据、如何重新考虑限流与功耗、引脚和封装如何复核，以及哪些检查仍需在真实 EDA 或硬件中完成。</p><textarea id="transfer-text" aria-label="迁移任务说明" placeholder="写下你的推理，不只写最终数字。文字只保存在本机。">' + esc(rv.reflection) + '</textarea><p id="transfer-save" class="subtle" role="status"></p><details><summary>展开自查标准</summary>' + ['说明要查新型号 LED 的正向压降、工作电流与引脚资料。', '说明限流与电阻功耗需按新条件重新核对。', '说明符号、焊盘、实物极性与尺寸的对应。', '区分本站教学检查、真实 EDA 规则和实际硬件测试。'].map((t, n) => '<label><input type="checkbox" data-self="' + n + '"' + (rv.selfCheck.includes(n) ? ' checked' : '') + '> ' + t + '</label>').join('') + '<p class="subtle">这是人工自查清单，不使用关键词冒充 AI 评分，也不据此自动认定设计正确。</p></details></section>';
  $('#quiz').onchange = e => { if (e.target.name?.startsWith('review-')) { rv.answers[e.target.name.slice(7)] = +e.target.value; save(); } };
  let tt = 0; $('#transfer-text').oninput = e => { rv.reflection = e.target.value; clearTimeout(tt); tt = setTimeout(() => { save(); $('#transfer-save').textContent = '已保存到本机学习记录'; }, 300); };
  $$('[data-self]', body).forEach(el => el.onchange = () => { rv.selfCheck = $$('[data-self]:checked', body).map(x => +x.dataset.self); save(); });
  $$('[data-scope]', body).forEach(b => b.onclick = () => { if (b.dataset.scope === 'all') assessScope = null; else { const known = latestKnown(), wrong = bank.filter(q => known[q.id] === false).map(q => q.id); if (!wrong.length) { toast('当前没有已记录错题，先完成一次完整检查'); return; } wrong.forEach(id => delete rv.answers[id]); assessScope = wrong; save(); } renderCheck(body); });
  $('#grade').onclick = () => grade(list);
}
function latestKnown() { const k = {}; rv.attempts.forEach(a => a.results.forEach(r => { k[r.id] = r.correct; })); return k; }
function dimensionSummary() { const k = latestKnown(); return D.stages.map((g, i) => { const ids = D.assessment.filter(q => q.stage === i).map(q => q.id), seen = ids.filter(id => id in k).length, right = ids.filter(id => k[id] === true).length; return '<article class="review-dimension' + (seen === 2 ? (right === 2 ? ' ok' : ' bad') : '') + '"><h3>' + (i + 1) + '. ' + g.title + '</h3><strong>' + (seen ? right + ' / 2' : '待检查') + '</strong><p>' + (seen === 2 ? (right === 2 ? '两道概念题均答对，继续用迁移任务检验理解。' : '存在需要回学的概念，请查看下方解释。') : '完成本维度题目后显示诊断。') + '</p><button data-review-stage="' + i + '">回看指南 →</button></article>'; }).join(''); }
function grade(list) {
  const missed = list.filter(q => rv.answers[q.id] === undefined);
  if (missed.length) { $('#result').textContent = '还有 ' + missed.length + ' 题未作答，请先完成。'; $('#explain-' + missed[0].id).closest('fieldset').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  const results = list.map(q => ({ id: q.id, stage: q.stage, correct: Number(rv.answers[q.id]) === q.answer })), score = results.filter(r => r.correct).length;
  rv.attempts.push({ time: new Date().toISOString(), scope: list.length === 12 ? 'full' : 'mistakes', score, total: list.length, results }); rv.attempts = rv.attempts.slice(-30);
  rec.attempts.push({ time: new Date().toISOString(), score, total: list.length, kind: 'guide-v2' }); rec.attempts = rec.attempts.slice(-30); save();
  list.forEach(q => { const r = results.find(x => x.id === q.id); $('#explain-' + q.id).innerHTML = '<strong>' + (r.correct ? '✓ 本题正确' : '需要回学') + '</strong><p>' + q.why + '</p><button data-review-stage="' + q.stage + '">回到第 ' + (q.stage + 1) + ' 阶段文字指南 →</button>'; });
  $('#review-dashboard').innerHTML = dimensionSummary(); renderPracSummary();
  $('#result').textContent = '本次 ' + score + '/' + list.length + '。' + (score === list.length ? '本次题目已答对，请继续完成下方迁移说明。' : '按错题提示回看指南后，可以只复测当前错题。') + ' 分数只表示这组概念题的结果，不代表真实 PCB 设计或制造已验证。';
  $('#review-dashboard').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
function renderRecord(body) {
  const L = dlog(), att = rec.attempts.slice(-8).reverse(), checks = rec.checks.slice(-8).reverse();
  body.innerHTML = '<div class="record-grid"><section><h3>单元检查</h3>' + (att.length ? '<ul class="history">' + att.map(a => '<li><time>' + new Date(a.time).toLocaleString('zh-CN') + '</time><b>' + a.score + '/' + a.total + '</b></li>').join('') + '</ul>' : '<p class="subtle">还没有提交过单元检查。</p>') + '</section><section><h3>实验台检查</h3>' + (checks.length ? '<ul class="history">' + checks.map(c => '<li><time>' + new Date(c.time).toLocaleString('zh-CN') + '</time><b>' + (c.passed ? '通过' : c.issues + ' 个问题') + '</b></li>').join('') + '</ul>' : '<p class="subtle">还没有运行过实验检查。</p>') + '</section><section><h3>专项练习</h3><p>已作答 ' + Object.keys(L).length + ' 题，答对 ' + Object.values(L).filter(x => x.correct).length + ' 题。</p>' + D.topics.map((t, i) => { const all = D.drills.filter(d => d.topic === i), r = all.filter(d => L[d.id]?.correct).length; return '<p class="bar-row"><span>' + t + '</span><i style="--w:' + (r / all.length * 100) + '%"></i><b>' + r + '/' + all.length + '</b></p>'; }).join('') + '</section></div>' +
    '<div class="row"><button class="primary" data-export>导出学习记录 JSON <span>↓</span></button><button data-clear>清除本机学习记录</button></div><p class="subtle">记录只保存在当前浏览器（localStorage），不上传任何服务器。</p>';
  $('[data-export]', body).onclick = exportRecord;
  let armed = 0; $('[data-clear]', body).onclick = e => { const b = e.currentTarget; if (!armed) { armed = setTimeout(() => { armed = 0; b.textContent = '清除本机学习记录'; }, 3000); b.textContent = '再点一次，确认清除全部记录'; return; } clearTimeout(armed); armed = 0; const keep = blank(); Object.keys(rec).forEach(k => delete rec[k]); Object.assign(rec, keep); Object.assign(rv, keep.reviewV13); rec.reviewV13 = rv; save(); updateHeader(); renderUnits(); lesson(0); renderPractice(); toast('本机学习记录已清除'); };
}
function exportRecord() { const data = { project: 'IKT PCB 入门实验室', version: '2.0', exportedAt: new Date().toISOString(), scope: '教学示意，非真实EDA验证', ...rec }; if (FRAMED) { const json = JSON.stringify(data, null, 2); (navigator.clipboard ? navigator.clipboard.writeText(json) : Promise.reject()).then(() => toast('在线预览不支持下载，学习记录 JSON 已复制到剪贴板'), () => toast('在线预览不支持下载；请在本地打开 index.html 导出')); return; } const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'IKT_学习记录.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('学习记录已导出'); }

/* ================= 实验台 ================= */
const PADS = ['J1.+', 'J1.GND', 'R1.1', 'R1.2', 'D1.A', 'D1.K'], TARGET = [['J1.+', 'R1.1'], ['R1.2', 'D1.A'], ['D1.K', 'J1.GND']];
const NET = { 'J1.+': 'VCC', 'R1.1': 'VCC', 'R1.2': 'LED_A', 'D1.A': 'LED_A', 'D1.K': 'GND', 'J1.GND': 'GND' };
const HOME = { J1: [105, 180], R1: [320, 95], D1: [535, 180] }, NAMES = { J1: '电源接口', R1: '限流电阻', D1: 'LED' };
let parts, edges, selected = null, selPart = null, undoStack = [];
const lab = { stage: null, manual: 0, usedExample: false, moved: false, faultSeen: false, faultFixed: false };
const same = (a, b) => a.slice().sort().join('|') === b.slice().sort().join('|');
function point(id) { const [n, k] = id.split('.'), p = parts[n]; return { x: p.x + (n === 'J1' ? 0 : (k === '1' || k === 'A' ? -35 : 35)), y: p.y + (n === 'J1' ? (k === '+' ? -30 : 30) : 0) }; }
function snapshot() { undoStack.push({ edges: edges.map(e => e.slice()), parts: JSON.parse(JSON.stringify(parts)) }); if (undoStack.length > 50) undoStack.shift(); }
function resetBoard() { parts = Object.fromEntries(Object.entries(HOME).map(([k, [x, y]]) => [k, { x, y }])); edges = []; selected = null; undoStack = []; draw(); }
function analyze(ps, es) {
  const parent = Object.fromEntries(PADS.map(p => [p, p])), root = x => { while (parent[x] !== x) x = parent[x]; return x; };
  es.forEach(([a, b]) => { parent[root(a)] = root(b); });
  const shorts = es.filter(([a, b]) => NET[a] !== NET[b]), missing = TARGET.filter(([a, b]) => root(a) !== root(b)), layout = [];
  Object.entries(ps).forEach(([n, p]) => { if (p.x - 55 < 25 || p.x + 55 > 655 || p.y - 50 < 25 || p.y + 50 > 335) layout.push(n + ' 超出可用板区'); });
  const names = Object.keys(ps); for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = ps[names[i]], b = ps[names[j]]; if (Math.abs(a.x - b.x) < 110 && Math.abs(a.y - b.y) < 100) layout.push(names[i] + ' 与 ' + names[j] + ' 外形重叠'); }
  return { shorts, missing, layout, netOk: TARGET.map(t => root(t[0]) === root(t[1]) && !shorts.some(([a, b]) => [a, b].some(p => t.includes(p)))), ok: !shorts.length && !missing.length && !layout.length };
}
function draw() {
  const air = $('#airwires').checked;
  const g = (air ? TARGET.filter(t => !edges.some(e => same(t, e))).map(([a, c]) => { const p = point(a), q = point(c); return '<line class="airwire" x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '"/>'; }).join('') : '') +
    edges.map(([a, c], i) => { const p = point(a), q = point(c), bad = NET[a] !== NET[c]; return '<path class="trace' + (bad ? ' bad' : '') + '" data-edge="' + i + '" d="M' + p.x + ' ' + p.y + ' L' + q.x + ' ' + q.y + '"><title>' + a + ' ↔ ' + c + '（点击删除）</title></path>'; }).join('') +
    Object.entries(parts).map(([n, p]) => '<g class="part-g' + (selPart === n ? ' sel' : '') + '" data-part="' + n + '" tabindex="0" role="button" aria-label="元件 ' + n + ' ' + NAMES[n] + '，可拖动或用方向键移动"><rect class="part" x="' + (p.x - 52) + '" y="' + (p.y - 47) + '" width="104" height="94" rx="4"/><text x="' + p.x + '" y="' + (p.y - 57) + '" text-anchor="middle">' + n + ' ' + NAMES[n] + '</text></g>').join('') +
    PADS.map(id => { const p = point(id); return '<g><circle class="pad' + (selected === id ? ' selected' : '') + '" data-pad="' + id + '" cx="' + p.x + '" cy="' + p.y + '" r="12" role="button" tabindex="0" aria-label="焊盘 ' + id + '"/><text x="' + p.x + '" y="' + (p.y + 29) + '" text-anchor="middle">' + id.split('.')[1] + '</text></g>'; }).join('');
  $('#board-dyn').innerHTML = g;
  const r = analyze(parts, edges); $$('#netlist li').forEach((li, i) => li.classList.toggle('ok', r.netOk[i]));
  updateGuided(false);
}
let raf = 0; const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
function connect(a, b) {
  if (a === b) { $('#feedback').textContent = '请选择两个不同的焊盘。'; return; }
  if (edges.some(e => same(e, [a, b]))) { $('#feedback').textContent = '这条连接已经存在。'; return; }
  snapshot(); edges.push([a, b]); if (lab.stage === 2) lab.manual++;
  $('#feedback').textContent = '已连接 ' + a + ' → ' + b + '。' + (NET[a] !== NET[b] ? '注意：这两端属于不同网络。' : '') + '可运行检查。'; draw();
}
function padClick(id) { if (!selected) { selected = id; $('#feedback').textContent = '起点 ' + id + ' 已选择，请再选终点（Esc 取消）。'; draw(); } else { const a = selected; selected = null; connect(a, id); } }
const board = $('#board'); let drag = null;
const toBoard = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
board.addEventListener('pointerdown', e => {
  const pad = e.target.closest('[data-pad]'); if (pad) { e.preventDefault(); padClick(pad.dataset.pad); return; }
  const tr = e.target.closest('[data-edge]'); if (tr) { e.preventDefault(); snapshot(); const [a, b] = edges.splice(+tr.dataset.edge, 1)[0]; $('#feedback').textContent = '已删除连线 ' + a + ' ↔ ' + b + '。点“撤销”可恢复。'; draw(); return; }
  const part = e.target.closest('[data-part]'); if (part) { e.preventDefault(); const n = part.dataset.part, p = toBoard(e); snapshot(); drag = { n, dx: parts[n].x - p.x, dy: parts[n].y - p.y, sx: parts[n].x, sy: parts[n].y }; selPart = n; $('#component').value = n; board.setPointerCapture(e.pointerId); board.classList.add('dragging'); draw(); }
});
board.addEventListener('pointermove', e => { if (!drag) return; const p = toBoard(e); parts[drag.n] = { x: Math.max(35, Math.min(645, Math.round((p.x + drag.dx) / 5) * 5)), y: Math.max(35, Math.min(325, Math.round((p.y + drag.dy) / 5) * 5)) }; schedule(); });
const endDrag = () => { if (!drag) return; const { n, sx, sy } = drag; drag = null; board.classList.remove('dragging'); if (parts[n].x === sx && parts[n].y === sy) undoStack.pop(); if (parts[n].x !== HOME[n][0] || parts[n].y !== HOME[n][1]) lab.moved = true; draw(); };
board.addEventListener('pointerup', endDrag); board.addEventListener('pointercancel', endDrag);
board.addEventListener('keydown', e => {
  const pad = e.target.closest('[data-pad]'); if (pad && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); padClick(pad.dataset.pad); requestAnimationFrame(() => $('[data-pad="' + pad.dataset.pad + '"]')?.focus()); return; }
  const part = e.target.closest('[data-part]'); const dir = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
  if (part && dir) { e.preventDefault(); movePart(part.dataset.part, dir[0], dir[1]); requestAnimationFrame(() => $('[data-part="' + part.dataset.part + '"]')?.focus()); }
  if (e.key === 'Escape' && selected) { selected = null; draw(); $('#feedback').textContent = '已取消选择。'; }
});
function movePart(n, dx, dy) { snapshot(); const p = parts[n]; p.x = Math.max(35, Math.min(645, p.x + dx)); p.y = Math.max(35, Math.min(325, p.y + dy)); selPart = n; lab.moved = lab.moved || p.x !== HOME[n][0] || p.y !== HOME[n][1]; draw(); }
$('#from').innerHTML = $('#to').innerHTML = PADS.map(p => '<option>' + p + '</option>').join(''); $('#to').value = 'R1.1';
$('#connect').onclick = () => connect($('#from').value, $('#to').value);
$('#undo').onclick = () => { const s = undoStack.pop(); if (!s) { $('#feedback').textContent = '没有可以撤销的操作。'; return; } edges = s.edges; parts = s.parts; selected = null; $('#feedback').textContent = '已撤销上一步操作，请重新检查。'; draw(); };
$('#resetLab').onclick = () => { resetBoard(); Object.assign(lab, { manual: 0, usedExample: false, moved: false, faultSeen: false, faultFixed: false }); if (lab.stage > 2) { edges = TARGET.map(e => e.slice()); draw(); } $('#feedback').textContent = '已重置。先尝试接出三个网络。'; };
$('#airwires').onchange = draw;
$$('[data-move]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.move.split(',').map(Number); movePart($('#component').value, x, y); });
$('#example').onclick = () => { resetBoard(); edges = TARGET.map(e => e.slice()); lab.usedExample = true; lab.manual = 0; draw(); $('#feedback').textContent = '已载入正确连接示例。可运行检查，也可注入错误再修复。'; if (lab.stage === 2) setGuidedStatus('这是观察示例。点击“重置实验”后亲手连线，才会完成本阶段。'); };
$('#fault').onclick = () => connect('J1.+', 'J1.GND');
$('#check').onclick = () => {
  const r = analyze(parts, edges), fb = $('#feedback');
  if (r.ok) fb.innerHTML = '<strong class="ok">通过本实验的连接与布局检查 ✓</strong>\n三个目标网络已连接，未发现跨网络连线与元件重叠。还需在真实 EDA 中检查制造规则。';
  else fb.innerHTML = '<ul class="issues">' + [...r.shorts.map(e => '<li class="bad">跨网络短接：' + e.join(' ↔ ') + '。这两端不应由铜线直接连接。</li>'), ...r.missing.map(e => '<li>尚未连接：' + e.join(' ↔ ') + '</li>'), ...r.layout.map(x => '<li>' + x + '</li>')].join('') + '</ul>';
  rec.checks.push({ time: new Date().toISOString(), passed: r.ok, issues: r.shorts.length + r.missing.length + r.layout.length }); rec.checks = rec.checks.slice(-30); save();
  if (r.shorts.length) lab.faultSeen = true; if (lab.faultSeen && r.ok) lab.faultFixed = true;
  updateGuided(true, r);
};
function calcCurrent() { const v = Number($('#voltage').value), r = Number($('#resistance').value); $('#current').textContent = Number.isFinite(v) && v >= 2.1 && v <= 5 ? 'I ≈ (' + v.toFixed(1) + ' − 2.0) / ' + r + ' = ' + ((v - 2) / r * 1000).toFixed(2) + ' mA。增大电阻会降低此模型中的电流。' : '请输入 2.1 至 5.0 V 范围内的电压。'; }
$('#voltage').oninput = calcCurrent; $('#resistance').onchange = calcCurrent; calcCurrent();
// 原理图讲解动画
const frames = ['① 原理图中先识别接口 J1、电阻 R1 和 LED D1。', '② VCC 网络：J1 正端连接 R1 的第一个焊盘。', '③ LED_A 网络：R1 的另一个焊盘连接 LED 阳极 A。', '④ GND 网络：LED 阴极 K 返回电源负端。', '⑤ 布局会改变线条长度，但不应改变目标网络。完成后运行连接检查。'];
const hlPaths = ['', 'M80 75 H220', 'M300 75 H430', 'M490 75 H600 V140 H80 V105', ''];
let timer = null, frame = 0;
function showFrame() { $('#frameText').textContent = frames[frame]; $('#schem-hl').innerHTML = hlPaths[frame] ? '<path class="net-highlight" d="' + hlPaths[frame] + '" fill="none" stroke="#e0712e" stroke-width="6"/>' : ''; }
$('#play').onclick = () => { if (timer) { clearInterval(timer); timer = null; $('#play').textContent = '继续连接讲解'; return; } $('#play').textContent = '暂停讲解'; showFrame(); timer = setInterval(() => { frame++; if (frame >= frames.length) { clearInterval(timer); timer = null; frame = 0; $('#schem-hl').innerHTML = ''; $('#play').textContent = '重播连接讲解'; return; } showFrame(); }, 2600); };
// 随堂实验（引导模式）
function startGuided(i) {
  lab.stage = i; Object.assign(lab, { manual: 0, usedExample: false, moved: false, faultSeen: false, faultFixed: false });
  if (!rec.completed.includes(i)) { rec.completed.push(i); save(); }
  resetBoard(); if (i > 2) { edges = TARGET.map(e => e.slice()); draw(); }
  $('#feedback').textContent = i === 2 ? '先尝试连接 J1.+ 与 R1.1，再完成另外两个网络。' : '已为本阶段准备好正确的基础连接。请按上方任务操作。';
  go('lab'); window.scrollTo({ top: 0, behavior: 'instant' }); renderGuided();
}
function guidedSteps() {
  const r = analyze(parts, edges);
  if (lab.stage === 2) return [['亲手连接 ' + Math.min(lab.manual, 3) + '/3 条（不使用示例）', lab.manual >= 3 && !lab.usedExample], ['三个网络全部接通', r.netOk.every(Boolean) && !r.shorts.length], ['运行检查并通过', isDone(2)]];
  if (lab.stage === 3) return [['拖动或用方向键移动任一元件', lab.moved], ['元件不重叠、不越界', !r.layout.length], ['运行检查并通过', isDone(3)]];
  if (lab.stage === 4) return [['注入短接', edges.some(([a, b]) => NET[a] !== NET[b]) || lab.faultSeen], ['运行检查，发现短接', lab.faultSeen], ['撤销或删除错误连线后复查通过', lab.faultFixed]];
  return [];
}
function renderGuided() {
  const box = $('#guided-lab');
  if (lab.stage === null) { box.innerHTML = '<div class="free-lab"><p class="eyebrow">FREE MODE / 自由实验</p><p>随意连线、拖动、注入错误。想把实验计入学习进度，请从<a href="#learn" data-go="learn">学习路径</a>第 3–5 步进入。</p></div>'; return; }
  const s = D.stages[lab.stage];
  box.innerHTML = '<div id="lab-dyn"><p class="eyebrow">随堂实验 / 第 ' + (lab.stage + 1) + ' 阶段</p><h2>' + s.title + '</h2><p>' + s.task + '</p><ol class="guided-steps" id="guided-steps"></ol><p id="guided-status" role="status" aria-live="polite"></p><div class="row"><button id="back-lesson">← 回看本阶段讲解</button><button id="finish-practice" class="primary"' + (isDone(lab.stage) ? '' : ' disabled') + '>完成练习，返回课程 <span>→</span></button><button id="leave-guided" class="link">退出引导，自由实验</button></div></div>';
  $('#back-lesson').onclick = () => { const i = lab.stage; go('learn'); lesson(i); reveal($('#lesson')); };
  $('#finish-practice').onclick = () => { const i = lab.stage; if (!isDone(i)) return; lab.stage = null; renderGuided(); go('learn'); lesson(i); reveal($('#stage-practice'), 'center'); };
  $('#leave-guided').onclick = () => { lab.stage = null; renderGuided(); };
  updateGuided(false);
}
function setGuidedStatus(t) { const s = $('#guided-status'); if (s) s.textContent = t; }
function updateGuided(afterCheck, r) {
  const ol = $('#guided-steps'); if (lab.stage === null || !ol) return;
  if (afterCheck && r && r.ok) {
    const pass = lab.stage === 2 ? lab.manual >= 3 && !lab.usedExample : lab.stage === 3 ? lab.moved : lab.faultFixed;
    if (pass) { passStage(lab.stage); $('#finish-practice').disabled = false; setGuidedStatus('本阶段操作达成 ✓ 返回课程继续下一步。'); }
    else setGuidedStatus(lab.stage === 2 ? (lab.usedExample ? '请先“重置实验”，再亲手完成三条连接。' : '连接正确，但需要亲手连满三条。') : lab.stage === 3 ? '连接正确；还需要移动元件，再运行检查。' : '请先注入短接并运行检查，再撤销修复并复查。');
  } else if (afterCheck) setGuidedStatus('已记录检查反馈。根据右侧提示修复，再运行检查。');
  ol.innerHTML = guidedSteps().map(([t, ok]) => '<li class="' + (ok ? 'ok' : '') + '">' + t + '</li>').join('');
}

/* ================= 全局检索 ================= */
const INDEX = [];
D.concepts.forEach(c => INDEX.push({ type: '概念', title: c.name, text: c.one + ' ' + c.trap + ' ' + c.kw, w: 3, go: () => openConcept(c.id) }));
D.stages.forEach((s, i) => INDEX.push({ type: '阶段', title: '第 ' + (i + 1) + ' 步 · ' + s.title, text: s.question + s.aim + s.cases.map(c => c.h + c.t).join(''), w: 2, go: () => { go('learn'); lesson(i); $('.learning').scrollIntoView({ block: 'start' }); } }));
CHAPTERS.forEach(c => INDEX.push({ type: '视频', title: 'P' + c.part + ' · ' + c.title, text: c.question + c.guide.join('') + c.headings.join(' '), w: 1, go: () => openChapter(c.part) }));
Object.entries(PAGES).forEach(([course, rows]) => rows.forEach(([n, t, , com]) => INDEX.push({ type: '课件', title: '第' + course + '课 p' + n + ' · ' + t, text: com, w: 0.6, go: () => openCourse(+course, n) })));
D.drills.forEach(d => INDEX.push({ type: '练习', title: d.title, text: d.prompt + d.lesson, w: 1, go: () => { go('practice'); prac.mode = 'drill'; prac.concept = null; prac.wrong = false; prac.topic = d.topic; prac.level = d.level; prac.cur = d.id; renderPractice(); } }));
INDEX.forEach(x => { x.t = x.title.toLowerCase(); x.b = x.text.toLowerCase(); });
function search(q, limit = 12) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
  return INDEX.map(x => { let s = 0; for (const w of words) { const inT = x.t.includes(w), inB = x.b.includes(w); if (!inT && !inB) return null; s += (inT ? 5 : 1); } return [s * x.w, x]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, limit).map(a => a[1]);
}
const hl = (t, q) => { let s = esc(t); q.trim().split(/\s+/).filter(Boolean).forEach(w => { s = s.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => '<mark>' + m + '</mark>'); }); return s; };
function snippet(text, q) { const w = q.trim().split(/\s+/)[0].toLowerCase(), i = text.toLowerCase().indexOf(w); return i < 0 ? text.slice(0, 46) : (i > 18 ? '…' : '') + text.slice(Math.max(0, i - 18), i + 34) + '…'; }
let lastResults = new Map();
function drawResults(list, q, limit) {
  const r = search(q, limit); lastResults.set(list, r);
  list.innerHTML = q.trim() && !r.length ? '<li class="empty">没有找到“' + esc(q) + '”。试试：封装、飞线、去耦、Gerber、Buck</li>' : r.map((x, i) => '<li role="option" data-i="' + i + '" aria-selected="' + (i === 0) + '"><span class="badge">' + x.type + '</span><b>' + hl(x.title, q) + '</b><small>' + hl(snippet(x.text, q), q) + '</small></li>').join('');
}
function pick(list, i) { const r = lastResults.get(list)?.[i]; if (!r) return; if (list.id === 'search-results') $('#search-dialog').close(); r.go(); }
document.addEventListener('click', e => { const li = e.target.closest('.search-results li[data-i]'); if (li) pick(li.parentElement, +li.dataset.i); });
const sd = $('#search-dialog'), si = $('#search-input'), sr = $('#search-results');
function openSearch(q = '') { si.value = q; drawResults(sr, q, 12); if (!sd.open) sd.showModal(); si.focus(); }
$('#open-search').onclick = () => openSearch();
si.addEventListener('input', () => drawResults(sr, si.value, 12));
si.addEventListener('keydown', e => {
  const items = $$('li[data-i]', sr); let i = items.findIndex(x => x.getAttribute('aria-selected') === 'true');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, k) => x.setAttribute('aria-selected', String(k === i))); items[i]?.scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter') { e.preventDefault(); pick(sr, Math.max(0, i)); }
});
sd.addEventListener('click', e => { if (e.target === sd) sd.close(); });
document.addEventListener('keydown', e => {
  const typing = e.target.matches('input,textarea,select,[contenteditable]');
  if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); openSearch(); }
  if (e.key === 'Escape' && !$('#concept-drawer').hidden) closeConcept();
});

/* ================= 启动 ================= */
const RENDER = { learn: () => {}, map: renderMap, lab: renderGuided, library: renderLibrary, practice: renderPractice };
$('#toggle-orbits').onclick = () => { const p = $('.hero-art').classList.toggle('motion-paused'); $('#toggle-orbits').textContent = p ? '播放动画' : '暂停动画'; $('#toggle-orbits').setAttribute('aria-pressed', String(p)); };
if (reduceMotion) { $('.hero-art').classList.add('motion-paused'); $('#toggle-orbits').textContent = '系统已减少动画'; $('#toggle-orbits').disabled = true; }
let resizeT = 0; addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (current === 'map') focusConcept(null); }, 150); });
resetBoard(); renderUnits(); updateHeader(); lesson(allDone() ? 0 : nextStage());
history.replaceState({ view: parseHash() }, '', '#' + parseHash());
go(parseHash(), { push: false });
})();
