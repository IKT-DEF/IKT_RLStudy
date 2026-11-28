// 给不走 mcu.js 的数据文件（算法课补充内容、PCB 知识数据、逐页讲解、视频章节指南）加 LaTeX：
// 读入数据 → 对文字字段运行 texify → 按原来的变量名写回。代码、网址、视频信息不动。
// 用法：node tools/tex-apply.js   （可重复运行：已经是 $…$ 的不会再包一次）
const fs = require('fs'), path = require('path'), vm = require('vm');
const { texify } = require('./tex-auto.js');
const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['code', 'videos', 'u', 'url', 'kw', 'src', 'id', 'color', 'icon']);
const walk = (v, k) => {
  if (SKIP.has(k)) return v;
  if (typeof v === 'string') return texify(v);
  if (Array.isArray(v)) return v.map(x => walk(x, k));
  if (v && typeof v === 'object') { const o = {}; for (const [kk, vv] of Object.entries(v)) o[kk] = walk(vv, kk); return o; }
  return v;
};
let total = 0;
for (const [file, name, decl] of [['algo-content.js', 'ALGO_MORE', 'window'], ['core-data.js', 'IKT', 'window'], ['pages-guide.js', 'knowledgePages', 'const'], ['handbook-content.js', 'handbookChapters', 'const']]) {
  const fp = path.join(ROOT, file), src = fs.readFileSync(fp, 'utf8');
  const head = src.match(/^\/\*[\s\S]*?\*\/\n?/)[0];
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(src + (decl === 'const' ? '\n;window.' + name + ' = ' + name + ';' : ''), ctx);
  const before = JSON.stringify(ctx.window[name]);
  const data = walk(ctx.window[name], '');
  const after = JSON.stringify(data);
  const n = (after.match(/\$[^$]+\$/g) || []).length - (before.match(/\$[^$]+\$/g) || []).length;
  total += n;
  const body = decl === 'const' ? 'const ' + name + ' = ' + JSON.stringify(data, null, 1) + ';\n' : 'window.' + name + (file === 'core-data.js' ? '=' : ' = ') + after + ';\n';
  fs.writeFileSync(fp, head + body);
  console.log(file, '+' + n, 'formulas');
}
console.log('total', total);
