import asyncio, subprocess
from playwright.async_api import async_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765','-d','/tmp/wt'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
B='http://localhost:8765/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); 
    async def page(f,w=1200):
      ctx=await b.new_context(viewport={'width':w,'height':800}); pg=await ctx.new_page(); errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
      await pg.goto(B+f); await pg.wait_for_timeout(200); return pg,errs,ctx
    import glob,os
    for f in sorted(os.listdir('/tmp/wt')):
      if f.endswith('.html'):
        pg,errs,ctx=await page(f,360); sw=await pg.evaluate('document.documentElement.scrollWidth'); print(f,'errs',errs,'sw360',sw); await ctx.close()
    pg,e,c=await page('wtodo.html')
    for t in ['买书','  ','写作业']: await pg.fill('#item',t); await pg.press('#item','Enter')
    await pg.click('#list li:first-child span'); await pg.click('#list li:last-child .del')
    print('todo',await pg.inner_text('#list'),'|',await pg.inner_text('#count'))
    pg,e,c=await page('wform.html')
    await pg.fill('#name','小明'); await pg.fill('#sid','12345'); await pg.fill('#email','a@b.cn'); await pg.select_option('#track','算法'); await pg.fill('#pw','12345678'); await pg.fill('#pw2','1234567x')
    await pg.click('button'); print('form bad sid hidden?',await pg.is_hidden('#result'), await pg.evaluate("document.querySelector('#sid').validationMessage"))
    await pg.fill('#sid','2025000001'); await pg.click('button'); print('pw mismatch',await pg.is_hidden('#result'),await pg.evaluate("document.querySelector('#pw2').validationMessage"))
    await pg.fill('#pw2','12345678'); await pg.click('button'); print('ok',repr(await pg.inner_text('#result')))
    pg,e,c=await page('wfetch.html'); print('fetch',await pg.inner_text('#status'),'|',await pg.inner_text('#list'))
    pg,e,c=await page('task_web-t8.html'); await pg.fill('#q','语言'); print('t8',await pg.inner_text('#list'),await pg.inner_text('#status')); await pg.fill('#q','xyz'); print('t8b',await pg.inner_text('#status'))
    pg,e,c=await page('wnotes.html'); await pg.fill('#text','第一条'); await pg.click('#save'); await pg.fill('#text','第二条'); await pg.click('#save'); await pg.reload(); await pg.wait_for_timeout(200); print('notes after reload',await pg.inner_text('#notes'))
    async with pg.expect_download() as d: await pg.click('#export')
    dl=await d.value; print('download',dl.suggested_filename)
    await pg.click('.note button'); await pg.reload(); print('notes after del',await pg.inner_text('#notes'))
    pg,e,c=await page('task_web-t9.html'); 
    for t in ['A','B','C']: await pg.fill('#t',t); await pg.press('#t','Enter')
    await pg.click('#list li:nth-child(2) span'); await pg.click('#list li:first-child .del'); await pg.reload(); await pg.wait_for_timeout(150)
    print('t9',await pg.inner_text('#list'), await pg.evaluate("localStorage.getItem('ikt-todos')"))
    pg,e,c=await page('task_web-t6.html')
    for s in ['#inc','#inc','#dec','#dec','#dec']: await pg.click(s)
    n1=await pg.inner_text('#n'); await pg.click('#inc'); await pg.click('#theme'); print('t6',n1,await pg.inner_text('#n'),await pg.evaluate('document.body.className'))
    pg,e,c=await page('task_web-t7.html'); await pg.fill('#msg','字'*185); print('t7',await pg.inner_text('#tip'),await pg.evaluate("document.querySelector('#tip').className"))
    pg,e,c=await page('task_web-t4.html',1200); print('t4 wide cols',await pg.evaluate("getComputedStyle(document.querySelector('.page')).gridTemplateColumns"),await pg.evaluate("getComputedStyle(document.querySelector('.cards')).gridTemplateColumns"))
    pg,e,c=await page('task_web-t3.html',1200); print('t3 center',await pg.evaluate("(()=>{const r=document.querySelector('.login').getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]})()"))
    pg,e,c=await page('wcard.html'); print('card tag hot bg',await pg.evaluate("getComputedStyle(document.querySelector('.tag.hot')).backgroundColor"))
    pg,e,c=await page('wresp.html',1000); print('resp',await pg.evaluate("getComputedStyle(document.querySelector('.layout')).gridTemplateColumns"))
    await b.close()
asyncio.run(main()); srv.terminate()
