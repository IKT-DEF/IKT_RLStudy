// 检查线代课程里所有 $…$ / $$…$$ 公式都能被 KaTeX 正常渲染（throwOnError）
const katex = require('../../vendor/katex/katex.min.js');
const ID = process.argv[2] || 'linalg'; global.window = {}; require('../../' + ID + '-content.js'); require('../../' + ID + '-demos.js');
const U = window.MCU, D = window.MCU_DEMOS; let n = 0, bad = [];
const chk = (s, where) => { if (s == null) return; s = String(s);
  s.replace(/```[\s\S]*?```/g, '').split(/\n{2,}/).forEach(p => {
    let t = p.trim();
    if (/^\$\$[\s\S]+\$\$$/.test(t)) { n++; try { katex.renderToString(t.slice(2, -2), { throwOnError: true, displayMode: true }); } catch (e) { bad.push(where + ': ' + e.message.slice(0, 120)); } return; }
    if (/\$\$/.test(t)) bad.push(where + ': $$ 不在单独段落');
    (t.match(/\$[^$\n]+\$/g) || []).forEach(m => { n++; try { katex.renderToString(m.slice(1, -1), { throwOnError: true }); } catch (e) { bad.push(where + ': ' + m.slice(0, 60) + ' → ' + e.message.slice(0, 100)); } });
    const rest = t.replace(/\$[^$\n]+\$/g, ''); if (rest.includes('$')) bad.push(where + ': 落单的 $ ' + t.slice(0, 60));
  }); };
chk(U.board.note, 'board'); U.board.specs.forEach(s => chk(s[1], 'spec')); chk(U.board.intro, 'intro');
U.lessons.forEach(l => { const w = l.key; [l.q, l.aim, l.lab].forEach(x => chk(x, w)); l.concepts.forEach(c => chk(c[1], w + ' concept')); (l.think || []).forEach(t => t.forEach(x => chk(x, w + ' think'))); l.pit.forEach(x => chk(x, w + ' pit')); chk(l.quiz.q, w + ' quiz'); l.quiz.o.forEach(x => chk(x, w + ' opt')); chk(l.quiz.why, w + ' why'); l.body.forEach(b => { chk(b[0], w + ' h'); chk(b[1], w + ' body'); }); });
Object.entries(U.code).forEach(([k, c]) => { chk(c.task, k + ' task'); chk(c.after, k + ' after'); });
Object.entries(U.gloss).forEach(([k, v]) => chk(v, 'gloss ' + k));
U.quiz.forEach((q, i) => { chk(q.q, 'q' + i); (q.o || []).forEach(o => chk(o, 'q' + i)); chk(q.why, 'q' + i); });
U.tasks.forEach(t => { chk(t.req, t.id); chk(t.hint, t.id); chk(t.check, t.id); });
// 演示：每个配置组合都跑一遍
const combos = d => { const out = [JSON.parse(JSON.stringify(d.cfg))]; (d.ctl || []).forEach(c => { const vals = c.type === 'select' ? c.opts.map(o => o[0]) : typeof c.min === 'number' ? [c.min, c.max] : []; vals.forEach(v => out.push(Object.assign(JSON.parse(JSON.stringify(d.cfg)), { [c.k]: v }))); }); return out; };
D.forEach(d => { chk(d.prob.d, d.id); chk(d.prob.look, d.id); Object.entries(d.doc || {}).forEach(([k, v]) => { chk(k, d.id + ' doc'); chk(v, d.id + ' doc'); });
  combos(d).forEach(c => { d.code(c).forEach(x => chk(x, d.id + ' code')); d.build(c).forEach(f => { chk(f.note, d.id + ' note'); d.vars(f, c).forEach(([k, v]) => { chk(k, d.id + ' var'); chk(v, d.id + ' var'); }); }); }); });
console.log(ID, 'formulas', n, 'bad', bad.length); bad.slice(0, 30).forEach(b => console.log(' ', b));
