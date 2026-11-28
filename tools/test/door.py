import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/fonts.g*/**',lambda r:r.abort())
    U='file:///home/claude/site/'
    await pg.goto(U+'c51.html'); await pg.evaluate("localStorage.clear();sessionStorage.setItem('ikt-boot-seen','1');localStorage.setItem('ikt-stm32-v1',JSON.stringify({done:[...Array(12).keys()]}))"); await pg.reload(); await pg.wait_for_timeout(1200)
    await pg.add_style_tag(content='#ikt-shift{display:none!important}')
    print('toast', await pg.evaluate("!!document.querySelector('#cc-toast.on')"), await pg.evaluate("document.querySelector('#cc-toast code')?.textContent"))
    await pg.screenshot(path='/home/claude/shots/hub/c51-toast.png')
    await pg.click('#cc-toast [data-close]')
    await pg.click('.br-btn'); await pg.wait_for_timeout(900); await pg.screenshot(path='/home/claude/shots/hub/c51-panel.png')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    await pg.click('.sysbar .cc-door'); await pg.wait_for_timeout(500); await pg.screenshot(path='/home/claude/shots/hub/c51-door.png')
    await pg.fill('#cc-term input[name=c]','RL-ENG-C51F-32HL'); await pg.press('#cc-term input[name=c]','Enter'); await pg.wait_for_timeout(2600)
    print('url', pg.url)
    # 再回到 c51，不应再弹出 toast
    await pg.goto(U+'c51.html'); await pg.wait_for_timeout(1000)
    print('toast again', await pg.evaluate("!!document.querySelector('#cc-toast.on')"))
    # 存档往返
    code=await pg.evaluate("IKT_SEC.archive.exportCode()"); print('code len',len(code), code[:24])
    await pg.evaluate("localStorage.clear()")
    r=await pg.evaluate(f"(()=>{{const r=IKT_SEC.archive.parse({code!r});return r.ok?IKT_SEC.archive.apply(r):r.msg}})()"); print('restored',r)
    print('after', await pg.evaluate("[IKT_SEC.courseProg('stm32'),IKT_SEC.unlocked('eng')]"))
    bad=code[:-3]+'abc'; print('tamper', await pg.evaluate(f"IKT_SEC.archive.parse({bad!r}).msg"))
    # hub 上的导入 UI
    await pg.goto(U+'index.html#archive'); await pg.wait_for_timeout(800)
    await pg.evaluate("localStorage.removeItem('ikt-stm32-v1')"); await pg.reload(); await pg.wait_for_timeout(800)
    await pg.fill('#ar-in', code); await pg.click('#ar-check'); await pg.wait_for_timeout(200)
    print('check msg', await pg.text_content('#ar-msg'))
    await pg.click('#ar-apply'); await pg.wait_for_timeout(1500)
    print('after import', await pg.evaluate("IKT_SEC.courseProg('stm32')"))
    await pg.evaluate("document.getElementById('archive').scrollIntoView()"); await pg.wait_for_timeout(300)
    await pg.screenshot(path='/home/claude/shots/hub/hub-archive.png')
    # mobile door
    m=await b.new_page(viewport={'width':390,'height':844}); await m.route('**/fonts.g*/**',lambda r:r.abort())
    await m.goto(U+'algo.html'); await m.evaluate("sessionStorage.setItem('ikt-boot-seen','1')"); await m.reload(); await m.wait_for_timeout(900)
    print('m door visible', await m.evaluate("getComputedStyle(document.querySelector('.cc-door')).display"))
    await m.click('.sysbar .cc-door'); await m.wait_for_timeout(500); await m.screenshot(path='/home/claude/shots/hub/m-door.png')
    print('errors',errs)
    await b.close()
asyncio.run(main())
