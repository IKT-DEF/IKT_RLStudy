import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h,tag in [(1440,900,'d'),(390,844,'m')]:
      pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.route('**/fonts.g*/**',lambda r:r.abort())
      for g in ['hr','biz','contest','ai1','ai2','ai3','law']:
        await pg.goto(f'file:///home/claude/site/guide.html?g={g}'); await pg.evaluate("sessionStorage.setItem('ikt-boot-seen','1')"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.add_style_tag(content='#ikt-shift{display:none!important}')
        if g=='contest':
          await pg.click('[data-pf=hw]'); await pg.click('[data-mj=auto]'); await pg.click('[data-sort=e]')
        if g=='law':
          await pg.click('.lj [data-q="0"][data-a="ok"]'); await pg.click('.lj [data-q="1"][data-a="ok"]'); await pg.click('.lj [data-q="2"][data-a="ask"]')
          print(tag,'law-judge',await pg.evaluate("({hit:document.querySelectorAll('.lj li.hit').length,miss:document.querySelectorAll('.lj li.miss').length,head:document.querySelector('.lj-h').innerText,w:document.querySelectorAll('.lj-w').length})"))
          await pg.evaluate("document.getElementById('judge').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path=f'/home/claude/shots/hub/law-judge-{tag}.png')
        r=await pg.evaluate("({sw:document.documentElement.scrollWidth,secs:document.querySelectorAll('.g-sec').length,raw:/【|\\*\\*|\\]\\(|```/.test(document.querySelector('#g-body').innerText),btn:document.querySelector('.br-btn')?.innerText,rows:document.querySelectorAll('.ct tbody tr').length,route:document.querySelector('.cr-h')?.innerText,sib:[...document.querySelectorAll('.g-sib')].map(a=>a.textContent)})")
        print(tag,g,r)
        if tag=='d' and g=='contest':
          await pg.evaluate("document.getElementById('table').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/shots/hub/contest-table.png')
          await pg.evaluate("document.getElementById('routes').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/shots/hub/contest-route.png')
      print(tag,'errors',errs); await pg.close()
    await b.close()
asyncio.run(main())
