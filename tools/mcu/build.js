// 把 tools/mcu/<id>.txt 编译成 site/<id>-content.js（window.MCU）
// 源文件格式见 c51.txt 开头的说明。生成时做检查：每段代码前必须有任务描述，引用的代码必须存在。
const fs = require('fs'), path = require('path');
function parse(id) {
  const src = fs.readdirSync(__dirname).filter(f => f === id + '.txt' || (f.startsWith(id + '-') && f.endsWith('.txt'))).sort().map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n').replace(/\r/g, '');
  const blocks = src.split(/^=== /m).slice(1);
  const U = { id, lessons: [], code: {}, gloss: {}, quiz: [], tasks: [], units: [] };
  const errs = [];
  for (const b of blocks) {
    const nl = b.indexOf('\n'), head = b.slice(0, nl).trim(), rest = b.slice(nl + 1);
    const [type, key] = head.split(/\s+/);
    // 单行字段在第一个 :: 之前；:: 开头的是多行段落
    const parts = rest.replace(/^(task|after|src|req|hint|intro|body):\s*$/mg, '::$1').split(/^::(\w+)\s*$/m);
    const pre = parts[0], multi = {};
    for (let k = 1; k < parts.length; k += 2) multi[parts[k]] = parts[k + 1].replace(/^\n+|\n+$/g, '');
    const fields = {}, lists = {};
    for (const line of pre.split('\n')) {
      const m = line.match(/^([a-z]+):\s?(.*)$/); if (!m) continue;
      (lists[m[1]] = lists[m[1]] || []).push(m[2].trim()); fields[m[1]] = m[2].trim();
    }
    const sp = s => s.split(/\s*\|\s*/);
    if (type === 'meta') {
      Object.assign(U, { name: fields.name, tag: fields.tag, lang: fields.lang, math: fields.math === 'on' });
      if (lists.word) { U.words = {}; lists.word.forEach(w => { const [k, ...v] = sp(w); U.words[k] = v.join('|'); }); }
      U.units = (lists.unit || []).map(u => { const [name, color] = sp(u); return { name, color }; });
    } else if (type === 'board') {
      U.board = { title: fields.title, intro: multi.intro, note: fields.note, specs: (lists.spec || []).map(sp), pins: (lists.pin || []).map(sp) };
    } else if (type === 'lesson') {
      const body = [];
      let curH = null, txt = [], code = null;
      const flush = () => { if (curH !== null || txt.length || code) body.push([curH || '', txt.join('\n').replace(/^\n+|\n+$/g, ''), code]); txt = []; code = null; };
      for (const line of (multi.body || '').split('\n')) {
        if (line.startsWith('## ')) { flush(); curH = line.slice(3).trim(); continue; }
        const cm = line.match(/^@code\s+(\S+)/); if (cm) { code = cm[1]; flush(); curH = ''; continue; }
        txt.push(line);
      }
      flush();
      const qz = sp(fields.quiz || '');
      const L = {
        key, title: fields.title, short: fields.short, unit: +fields.unit, q: fields.q, aim: fields.aim, lab: fields.lab,
        concepts: (lists.concept || []).map(sp), think: (lists.think || []).map(sp), pit: lists.pit || [],
        videos: (lists.video || []).map(v => { const [a, t, u, d, n] = sp(v); return { a, t, u, d, n }; }),
        pdfs: (lists.pdf || []).map(v => { const [a, t, u, n] = sp(v); return { a, t, u, n }; }),
        quiz: { q: qz[0], o: (qz[1] || '').split(/\s*;;\s*/), a: +qz[2], why: qz[3] },
        body: body.filter(b => b[0] || b[1] || b[2])
      };
      U.lessons.push(L);
    } else if (type === 'code') {
      U.code[key] = { t: fields.t, file: fields.file, lang: fields.lang, hw: fields.hw, alt: fields.alt, kind: fields.kind, task: multi.task, after: multi.after, src: (multi.src || '').replace(/\t/g, '    ') };
    } else if (type === 'gloss') {
      for (const line of pre.split('\n')) { if (!line.trim()) continue; const [k, ...v] = sp(line); U.gloss[k] = v.join(' | '); }
    } else if (type === 'quiz') {
      for (const line of pre.split('\n')) {
        if (!line.trim()) continue; const p = sp(line);
        const s = U.lessons.findIndex(l => l.key === p[0]); if (s < 0) errs.push('quiz 课程不存在: ' + p[0]);
        if (p[2].startsWith('=')) U.quiz.push({ s, q: p[1], num: true, a: +p[2].slice(1), tol: +p[3], unit: p[4], why: p[5] });
        else U.quiz.push({ s, q: p[1], o: p[2].split(/\s*;;\s*/), a: +p[3], why: p[4] });
      }
    } else if (type === 'task') {
      const s = U.lessons.findIndex(l => l.key === fields.s); if (s < 0) errs.push('task 课程不存在: ' + fields.s);
      U.tasks.push({ id: U.id + '-' + key, s, t: fields.t, lv: fields.lv, lang: fields.lang, check: fields.check, req: multi.req, hint: multi.hint, src: (multi.src || '').replace(/\t/g, '    ') });
    } else errs.push('未知块: ' + type);
  }
  // 检查
  U.lessons.forEach((l, i) => {
    ['title', 'q', 'aim'].forEach(f => { if (!l[f]) errs.push(l.key + ' 缺 ' + f); });
    if (!l.quiz.q || !(l.quiz.o.length > 1) || !(l.quiz.a >= 0 && l.quiz.a < l.quiz.o.length) || !l.quiz.why) errs.push(l.key + ' 小测不完整');
    l.body.forEach(([h, t, c]) => { if (c && !U.code[c]) errs.push(l.key + ' 引用了不存在的代码 ' + c); if (c && U.code[c] && !(U.code[c].task || '').trim()) errs.push('代码 ' + c + ' 前没有任务描述'); });
    if (!(l.unit >= 0 && l.unit < U.units.length)) errs.push(l.key + ' 单元号错误');
    l.body.forEach(([h, t]) => (String(t || '').match(/^!\[[^\]]*\]\([^)]+\.(?:svg|png|jpg|webp)\)$/gim) || []).forEach(m => { const u = m.slice(m.lastIndexOf('(') + 1, -1); if (!fs.existsSync(path.join(__dirname, '../..', u))) errs.push(l.key + ' 插图不存在 ' + u); }));
    (l.pdfs || []).forEach(v => { if (!/^materials\/[\w-]+\.pdf$/.test(v.u || '') || !fs.existsSync(path.join(__dirname, '../..', v.u))) errs.push(l.key + ' 课件链接异常 ' + v.u); });
    l.videos.forEach(v => { if (!/^https:\/\/(www\.bilibili\.com|space\.bilibili\.com|www\.icourse163\.org|developer\.mozilla\.org|docs\.python\.org)\//.test(v.u || '')) errs.push(l.key + ' 视频链接异常 ' + v.u); });
  });
  Object.entries(U.code).forEach(([k, c]) => { if (!c.src.trim()) errs.push('代码 ' + k + ' 为空'); if (c.alt && !U.code[c.alt]) errs.push('代码 ' + k + ' 的对照 ' + c.alt + ' 不存在'); });
  U.quiz.forEach((q, k) => { if (!q.num && !(q.a >= 0 && q.a < q.o.length)) errs.push('题库第 ' + (k + 1) + ' 题答案越界'); if (!q.why) errs.push('题库第 ' + (k + 1) + ' 题缺解释'); });
  U.tasks.forEach(t => { if (!t.req || !t.src || !t.check) errs.push('任务 ' + t.id + ' 不完整'); });
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  return U;
}
for (const id of process.argv.slice(2)) {
  const U = parse(id);
  fs.writeFileSync(path.join(__dirname, '../..', id + '-content.js'), '/* 由 tools/mcu/build.js 从 ' + id + '.txt 生成，请改源文件 */\nwindow.MCU = ' + JSON.stringify(U) + ';\n');
  const chars = JSON.stringify(U.lessons).length;
  console.log(id, 'lessons', U.lessons.length, 'codes', Object.keys(U.code).length, 'gloss', Object.keys(U.gloss).length, 'quiz', U.quiz.length, 'tasks', U.tasks.length, 'lesson chars', chars);
  // 导出代码给静态检查
  const out = path.join(__dirname, 'out', id); fs.mkdirSync(out, { recursive: true });
  const ext = l => { l = String(l || U.lang || 'c').toLowerCase(); return /python/.test(l) ? '.py' : /html/.test(l) ? '.html' : /^css/.test(l) ? '.css' : /javascript|js/.test(l) ? '.js' : /c\+\+|cpp/.test(l) ? '.cpp' : /bash|shell|终端/.test(l) ? '.sh' : '.c'; };
  Object.entries(U.code).forEach(([k, c]) => fs.writeFileSync(path.join(out, k + ext(c.lang)), c.src));
  U.tasks.forEach(t => fs.writeFileSync(path.join(out, 'task_' + t.id + ext(t.lang)), t.src));
}
