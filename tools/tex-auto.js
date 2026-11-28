// 把一段中文讲解里的“数学片段”（复杂度、数据范围、算式、带单位的计算）自动包成 $…$ 的 LaTeX。
// 只处理普通文字：```代码块```、`行内代码`、已有的 $…$ 原样保留。
// 用法：const { texify } = require('./tex-auto.js'); texify('n ≤ 10⁵ 时 O(n log n) 可以') → 'n $\le 10^{5}$ …'
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
const STRONG = /[⁰¹²³⁴⁵⁶⁷⁸⁹√×÷≤≥≈±π]|O\(|\d\s*[kMmμµunp]?[ΩVAWF](?![A-Za-z])|\d\s*[kM]?Hz/;
const RUN = /[0-9A-Za-z_.,+\-−×÷=≤≥<>/()√≈±%·⁰¹²³⁴⁵⁶⁷⁸⁹⁻Ωμµπ ]+/g;
const OKWORD = new Set(['log', 'gcd', 'lcm', 'mod', 'max', 'min', 'MHz', 'kHz', 'Hz', 'mA', 'mV', 'kV', 'mW', 'kW', 'ms', 'us', 'ns', 'nF', 'pF', 'uF', 'uH', 'mH']);
const UNIT = /^(k|M|m|μ|µ|u|n|p)?(Ω|V|A|W|Hz|s|F|H)$/;

function unitTex(u) {
  const m = u.match(UNIT); if (!m) return null;
  const pre = { μ: '\\mu ', µ: '\\mu ', u: '\\mu ' }[m[1]] || m[1] || '';
  const base = m[2] === 'Ω' ? '\\Omega' : m[2];
  return '\\,\\mathrm{' + pre + base + '}';
}

function convert(t) {
  // t 是一个纯“数学”片段，比如 "n ≤ 2×10⁵"、"O(n log n)"、"1.3 ÷ 330 ≈ 3.9 mA"
  let s = t.replace(/\b(\d+[RKMk]\d+)\b/g, '\\mathrm{$1}');   // 4R7、4K7 这类电阻代码用正体
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^{' + [...m].map(c => SUP[c]).join('') + '}');
  // 单位：数字后面跟单位
  s = s.replace(/(\d|\})\s*((?:k|M|m|μ|µ|u|n|p)?(?:Ω|V|A|W|Hz|s|F|H))(?![A-Za-z])/g, (all, d, u) => d + unitTex(u));
  s = s.replace(/\b([A-Z][A-Z0-9]{1,6})\b/g, (a, w) => /^\d/.test(w) ? w : '\\mathrm{' + w + '}');   // PSC、ARR、VDD 这类寄存器 / 引脚名用正体
  s = s.replace(/√\s*(\([^()]*\)|[A-Za-z0-9_.]+)/g, (a, x) => '\\sqrt{' + x.replace(/^\(|\)$/g, '') + '}');
  s = s.replace(/×/g, '\\times ').replace(/÷/g, '\\div ').replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ')
    .replace(/≈/g, '\\approx ').replace(/±/g, '\\pm ').replace(/−/g, '-').replace(/·/g, '\\cdot ').replace(/%/g, '\\%')
    .replace(/Ω/g, '\\Omega ').replace(/[μµ]/g, '\\mu ').replace(/π/g, '\\pi ');
  s = s.replace(/\blog\b/g, '\\log').replace(/\bgcd\b/g, '\\gcd').replace(/\blcm\b/g, '\\operatorname{lcm}').replace(/\bmod\b/g, '\\bmod').replace(/\bmax\b/g, '\\max').replace(/\bmin\b/g, '\\min');
  return s.replace(/\s+/g, ' ').trim();
}

function balanced(x) { let d = 0; for (const c of x) { if (c === '(') d++; else if (c === ')') { d--; if (d < 0) return false; } } return d === 0; }

function trimRun(r) {
  // 去掉两端的空格、标点和孤立的运算符，让片段从“操作数”开始、到“操作数”结束
  let a = r;
  for (let k = 0; k < 6; k++) {
    const b = a.replace(/^[\s,.:;+×÷=/·≈]+/, '').replace(/^[\-−](?![\d(√A-Za-z])/, '').replace(/[\s,.:;+\-−×÷=≤≥<>/·±≈(]+$/, '');
    if (b === a) break; a = b;
  }
  while (a && !balanced(a)) {
    if (a.startsWith('(') ) a = a.slice(1);
    else if (a.endsWith(')')) a = a.slice(0, -1);
    else if (a.endsWith('(')) a = a.slice(0, -1);
    else break;
    a = a.trim();
  }
  return a;
}

function mathify(seg) {
  return seg.replace(RUN, run => {
    // 含有不认识的英文单词就在单词处切开，分别处理
    const parts = run.split(/(\b[A-Za-z]{3,}\b)/);
    return parts.map((p, i) => {
      if (i % 2 === 1) return OKWORD.has(p) || /^[A-Z][A-Z0-9]{1,6}$/.test(p) ? p : '\u0000' + p + '\u0000';
      return p;
    }).join('').split(/\u0000/).map((p, i) => {
      if (i % 2 === 1) return p;                      // 普通英文单词，原样
      if (!STRONG.test(p)) return p;
      const core = trimRun(p);
      if (!core || !STRONG.test(core) || !/[0-9A-Za-z]/.test(core) || !balanced(core)) return p;
      const at = p.indexOf(core);
      return p.slice(0, at) + '$' + convert(core) + '$' + p.slice(at + core.length);
    }).join('');
  });
}

function texify(text) {
  if (typeof text !== 'string' || !STRONG.test(text)) return text;
  // 保护 ```块```、`行内代码`、已有的 $…$、网址
  return text.split(/(```[\s\S]*?```|`[^`\n]+`|\$[^$\n]+\$|https?:\/\/\S+)/).map((seg, i) => i % 2 ? seg : mathify(seg)).join('');
}

module.exports = { texify, convert };
