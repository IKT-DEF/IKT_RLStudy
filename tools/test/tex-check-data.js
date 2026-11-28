// 检查算法 / PCB / 危机合约数据里的 $…$ 公式都能被 KaTeX 渲染，并找出落单的 $
const fs = require('fs'), path = require('path'), vm = require('vm');
const katex = require('../../vendor/katex/katex.min.js');
const ROOT = path.join(__dirname, '../..');
let n = 0; const bad = [];
const SKIP = new Set(['code', 'videos', 'u', 'url', 'kw', 'src', 'gen']);
const chk = (s, where) => {
  s = s.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
  (s.match(/\$[^$\n]+\$/g) || []).forEach(m => { n++; try { katex.renderToString(m.slice(1, -1), { throwOnError: true }); } catch (e) { bad.push(where + ': ' + m.slice(0, 70) + ' → ' + e.message.slice(0, 90)); } });
  if (s.replace(/\$[^$\n]+\$/g, '').includes('$')) bad.push(where + ': 落单的 $ … ' + s.slice(Math.max(0, s.indexOf('$') - 30), s.indexOf('$') + 30));
};
const walk = (v, k, where) => { if (SKIP.has(k)) return; if (typeof v === 'string') chk(v, where); else if (Array.isArray(v)) v.forEach((x, i) => walk(x, k, where)); else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) walk(vv, kk, where + '.' + kk); };
for (const [file, name, decl] of [['algo-content.js', 'ALGO_MORE', 'w'], ['core-data.js', 'IKT', 'w'], ['pages-guide.js', 'knowledgePages', 'c'], ['handbook-content.js', 'handbookChapters', 'c'], ['contract-data.js', 'CC_DATA', 'w']]) {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8') + (decl === 'c' ? '\n;window.' + name + ' = ' + name + ';' : ''), ctx);
  walk(ctx.window[name], '', file);
}
console.log('formulas', n, 'bad', bad.length); bad.slice(0, 40).forEach(b => console.log(' ', b));
