// node build.js → ../../contract-data.js
const fs = require('fs'), path = require('path');
const SRC = require('./contracts.js');
const { texify } = require('../tex-auto.js');   // 文字里的数学片段包成 $…$，页面上由 ikt-math.js 用 KaTeX 排版
const T = x => Array.isArray(x) ? x.map(T) : texify(x);
const enc = o => Buffer.from(JSON.stringify(o).split('').reverse().join(''), 'utf8').toString('base64');
const out = {};
let bad = 0;
for (const [sid, d] of Object.entries(SRC)) {
  const ids = new Set();
  out[sid] = { title: d.title, en: d.en, intro: T(d.intro), gen: d.gen, rules: T(d.rules), list: d.list.map(c => {
    if (ids.has(c.id)) { console.error('dup', c.id); bad++; } ids.add(c.id);
    for (const k of ['id', 'name', 'risk', 'tags', 'brief', 'body', 'f', 'hints', 'know', 'ref']) if (c[k] === undefined) { console.error('missing', c.id, k); bad++; }
    const dir = sid === 'struct' ? 's' : 'e', file = path.join(__dirname, dir, c.ref);
    if (!fs.existsSync(file)) { console.error('no ref', file); bad++; }
    const code = fs.readFileSync(file, 'utf8').trim();
    return { id: c.id, name: c.name, risk: c.risk, tags: c.tags, brief: T(c.brief), body: T(c.body), hints: T(c.hints), know: T(c.know),
      lang: dir === 's' ? 'C++' : 'C', code,
      f: c.f.map(x => ({ l: T(x.l), u: x.u || '', k: x.k, e: enc({ a: x.a, alt: x.alt || [], rel: x.rel || 0, abs: x.abs || 0 }) })) };
  }) };
}
if (bad) process.exit(1);
const js = '/* 危机合约数据：由 tools/cc/build.js 从 contracts.js 生成，请勿手改。答案经过简单编码，只为防止一眼剧透。 */\nwindow.CC_DATA = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../contract-data.js'), js);
for (const [k, v] of Object.entries(out)) console.log(k, v.list.length, 'contracts, risk', v.list.reduce((a, c) => a + c.risk, 0));
console.log('bytes', js.length);
