/* IKT 公式自动渲染：页面里文字中的 $…$（行内）和 $$…$$（单独一段）用 KaTeX 排版。
   用于算法、危机合约、PCB 这些不走 mcu.js 的页面；内容是动态生成的，所以用 MutationObserver 跟着处理新插入的节点。
   代码（pre / code / textarea）、输入框、SVG 里的文字不处理。需要先载入 vendor/katex/katex.min.js。 */
(function () {
  'use strict';
  if (!window.katex) return;
  const SKIP = /^(SCRIPT|STYLE|PRE|CODE|TEXTAREA|INPUT|SELECT|OPTION|NOSCRIPT|svg|text|title)$/i;
  const RE = /\$\$([^$]+?)\$\$|\$([^$\n]+?)\$/g;
  const skip = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (SKIP.test(e.tagName) || e.classList.contains('katex') || e.classList.contains('no-math') || e.isContentEditable) return true; } return false; };
  function renderText(node) {
    const t = node.nodeValue; if (!t || t.indexOf('$') < 0) return;
    RE.lastIndex = 0; if (!RE.test(t)) return; RE.lastIndex = 0;
    if (skip(node.parentElement)) return;
    const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = RE.exec(t))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      const span = document.createElement('span'); const disp = m[1] != null;
      try { katex.render(disp ? m[1] : m[2], span, { displayMode: disp, throwOnError: false, strict: 'ignore', output: 'html' }); } catch (e) { span.textContent = m[0]; }
      frag.appendChild(span); last = RE.lastIndex;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  function walk(root) {
    if (root.nodeType === 3) { renderText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null); const list = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.indexOf('$') >= 0) list.push(n);
    list.forEach(renderText);
  }
  let busy = false;
  const mo = new MutationObserver(recs => {
    if (busy) return; busy = true;
    try { for (const r of recs) { r.addedNodes.forEach(walk); if (r.type === 'characterData') renderText(r.target); } } finally { busy = false; }
  });
  const start = () => { walk(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.IKTmath = { render: walk };
})();
