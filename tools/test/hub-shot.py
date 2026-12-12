import asyncio,sys
from playwright.async_api import async_playwright
PAGE=sys.argv[1] if len(sys.argv)>1 else 'hub'   # 2D 首页；index.html 现在是三维档案首页
PRE=sys.argv[2] if len(sys.argv)>2 else ''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h,tag in [(1440,900,'d'),(820,1000,'t'),(390,844,'m')]:
      pg=await b.new_page(viewport={'width':w,'height':h})
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
      await pg.route('**/fonts.g*/**',lambda r:r.abort())
      await pg.goto(f'file:///home/claude/site/{PAGE}.html', wait_until='domcontentloaded'); await pg.evaluate("sessionStorage.setItem('ikt-boot-seen','1');localStorage.setItem('ikt-music','off');"+PRE); await pg.reload(wait_until='load'); await pg.wait_for_timeout(900); await pg.add_style_tag(content='#ikt-shift{display:none!important}')
      sw=await pg.evaluate("document.documentElement.scrollWidth")
      await pg.screenshot(path=f'/home/claude/shots/hub/{PAGE}-{tag}.png',full_page=True)
      print(tag,'scrollWidth',sw,'errors',errs[:5])
      await pg.close()
    await b.close()
asyncio.run(main())
