// 检查 algo.js 数据区单引号字符串里的 $…$ 公式能被 KaTeX 渲染
const fs = require('fs'), path = require('path');
const katex = require('../../vendor/katex/katex.min.js');
const src = fs.readFileSync(path.join(__dirname, '../../algo.js'), 'utf8');
let n = 0, bad = 0;
for (const lit of src.match(/'(?:[^'\\\n]|\\.)*'/g) || []) {
  const val = lit.slice(1, -1).replace(/\\(.)/g, '$1');
  for (const m of val.match(/\$[^$\n]+\$/g) || []) {
    n++;
    try { katex.renderToString(m.slice(1, -1), { throwOnError: true }); } catch (e) { bad++; console.log(m, e.message.slice(0, 80)); }
  }
}
console.log('algo.js formulas', n, 'bad', bad);
