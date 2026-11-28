// 找出线代课文里还没写成 LaTeX 的公式（去掉代码块、行内代码和 $…$ 之后，看还剩哪些数学符号）
global.window = {}; require('../../linalg-content.js');
const U = window.MCU, out = [];
const RE = /[⁻ᵀλΛΣ√≈²³ᵏ×−θξη·]|\b[A-Z][a-z]?\s?=\s|det |\b[a-z]\d\b/;
const scan = (s, w) => {
  if (!s) return;
  String(s).replace(/```[\s\S]*?```/g, '').replace(/\$[^$\n]+\$/g, '').replace(/`[^`]+`/g, '')
    .split('\n').forEach(l => { if (RE.test(l)) out.push(w + ': ' + l.slice(0, 150)); });
};
U.lessons.forEach(l => {
  [l.q, l.aim, l.lab, ...l.pit, l.quiz.q, l.quiz.why, ...l.quiz.o].forEach(x => scan(x, l.key));
  l.concepts.forEach(c => scan(c[1], l.key));
  (l.think || []).forEach(t => t.forEach(x => scan(x, l.key)));
  l.body.forEach(b => { scan(b[0], l.key); scan(b[1], l.key); });
});
Object.entries(U.code).forEach(([k, c]) => { scan(c.task, k); scan(c.after, k); });
U.quiz.forEach(q => { scan(q.q, 'quiz'); scan(q.why, 'quiz'); (q.o || []).forEach(o => scan(o, 'quiz')); });
U.tasks.forEach(t => { scan(t.req, t.id); scan(t.hint, t.id); });
Object.entries(U.gloss).forEach(([k, v]) => scan(v, 'gloss'));
console.log(out.length); console.log(out.join('\n'));
