# 打开各页面，切换到有公式的视图，检查：KaTeX 渲染了多少个公式、页面上还有没有没渲染的 $…$、有没有脚本错误
import asyncio, sys
from playwright.async_api import async_playwright
U = 'file:///home/claude/site/'
SCAN = r"""(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const raw = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    let e = n.parentElement, skip = false;
    for (; e; e = e.parentElement) if (/^(PRE|CODE|SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName) || (e.classList && e.classList.contains('katex'))) { skip = true; break; }
    if (!skip && /\$[^$\s][^$]*\$/.test(n.nodeValue)) raw.push(n.nodeValue.slice(0, 80));
  }
  return { katex: document.querySelectorAll('.katex').length, err: document.querySelectorAll('.katex-error').length, raw: raw.slice(0, 5), nraw: raw.length };
})()"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = await b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.route('**/fonts.g*/**', lambda r: r.abort())
    async def open_(f):
      await pg.goto(U + f); await pg.evaluate("sessionStorage.setItem('ikt-boot-seen','1');localStorage.setItem('ikt-music','off')"); await pg.reload(); await pg.wait_for_timeout(700)
    async def clickall(sel, limit=60):
      tot = {'katex': 0, 'err': 0, 'nraw': 0, 'raw': []}
      n = await pg.evaluate(f"document.querySelectorAll({sel!r}).length")
      for i in range(min(n, limit)):
        await pg.evaluate(f"(()=>{{const b=document.querySelectorAll({sel!r})[{i}]; if(b) b.dispatchEvent(new MouseEvent('click',{{bubbles:true}}));}})()"); await pg.wait_for_timeout(120)
        await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(60)
        r = await pg.evaluate(SCAN)
        tot['katex'] += r['katex']; tot['err'] += r['err']; tot['nraw'] += r['nraw']; tot['raw'] += r['raw']
      return n, tot
    # 算法课：每一课
    await open_('algo.html'); await pg.evaluate("document.querySelector('[data-view=learn]') && document.querySelector('[data-view=learn]').click()")
    print('algo lessons', await clickall('#lesson-nav [data-lesson]'))
    await pg.evaluate("document.querySelector('[data-view=practice]') && document.querySelector('[data-view=practice]').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    print('algo practice', await pg.evaluate(SCAN))
    # 线代和其他 mcu 课程
    for c in ['linalg', 'c51', 'stm32', 'clang', 'python', 'web']:
      await open_(c + '.html'); await pg.evaluate("IKTmcu.go('learn')")
      tot = {'katex': 0, 'nraw': 0, 'raw': []}
      n = await pg.evaluate("MCU.lessons.length")
      for i in range(n):
        await pg.evaluate(f"IKTmcu.lesson({i},false)"); await pg.wait_for_timeout(80)
        r = await pg.evaluate(SCAN); tot['katex'] += r['katex']; tot['nraw'] += r['nraw']; tot['raw'] += r['raw']
      await pg.evaluate("IKTmcu.go('practice')"); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
      r = await pg.evaluate(SCAN)
      print(c, 'lessons', tot['katex'], 'raw', tot['nraw'], tot['raw'][:3], '| practice', r['katex'], r['nraw'], r['raw'][:2])
    # 危机合约
    for d in ['struct', 'eng']:
      await open_('contract.html?d=' + d); await pg.evaluate("localStorage.clear()")
      print('contract', d, await clickall('[data-open]', 40))
    # PCB
    await open_('pcb.html')
    for sel in ['[data-stage]', '[data-concept]', '[data-course]', '[data-part]']:
      print('pcb', sel, await clickall(sel, 40))
    print('errors', errs[:5])
    await b.close()
asyncio.run(main())
