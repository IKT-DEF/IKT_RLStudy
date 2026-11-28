import asyncio,sys,json
from playwright.async_api import async_playwright
UNIT=sys.argv[1] if len(sys.argv)>1 else 'c51'
SHOTS=sys.argv[2].split(',') if len(sys.argv)>2 else []
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h,tag in [(1440,900,'d'),(1200,900,'t'),(390,844,'m')]:
      pg=await b.new_page(viewport={'width':w,'height':h})
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
      await pg.route('**/fonts.g*/**',lambda r:r.abort())
      await pg.goto(f'file:///home/claude/site/{UNIT}.html', wait_until='domcontentloaded'); await pg.evaluate("sessionStorage.setItem('ikt-boot-seen','1');localStorage.setItem('ikt-music','off')"); await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_timeout(900)
      if tag=='d' and 'route' in SHOTS: await pg.screenshot(path=f'/home/claude/shots/mcu/{UNIT}-route.png',full_page=True)
      # 课程
      n=await pg.evaluate("MCU.lessons.length"); lbad=[]
      for i in range(n):
        await pg.evaluate(f"IKTmcu.go('learn');IKTmcu.lesson({i},false)"); await pg.wait_for_timeout(60)
        r=await pg.evaluate("(()=>{const L=document.querySelector('#lesson');const codes=[...L.querySelectorAll('.guide-body .codebox')];return {sw:document.documentElement.scrollWidth,codes:codes.length,task:codes.filter(c=>c.previousElementSibling&&c.previousElementSibling.classList.contains('task-box')).length,terms:L.querySelectorAll('button.term').length,len:L.innerText.length,vids:L.querySelectorAll('.res').length,raw:/```|【|\*\*/.test([...L.querySelectorAll('p,li')].map(x=>{const c=x.cloneNode(true);c.querySelectorAll('code').forEach(e=>e.remove());return c.textContent}).join(''))}})()")
        if r['sw']>w or r['codes']!=r['task'] or r['len']<1500 or r['raw']: lbad.append((i,r))
        if tag=='d' and f'l{i}' in SHOTS:
          await pg.evaluate("window.scrollTo({top:0,behavior:'instant'})"); await pg.wait_for_timeout(100)
          await pg.screenshot(path=f'/home/claude/shots/mcu/{UNIT}-l{i}.png',full_page=True)
      # 实验台
      await pg.evaluate("IKTmcu.go('lab')"); ids=await pg.evaluate("MCU_DEMOS.map(d=>d.id)"); bad=[]
      for id in ids:
        await pg.evaluate(f"IKTmcu.openDemo('{id}')"); await pg.wait_for_timeout(60)
        for _ in range(8):
          await pg.evaluate("document.querySelector('#step').click()"); await pg.wait_for_timeout(12)
        r=await pg.evaluate("(()=>({sw:document.documentElement.scrollWidth,prob:document.querySelector('#lab-prob').innerText.length,cur:document.querySelectorAll('#lab-code .cl.cur').length,docs:document.querySelectorAll('#vars small').length,vars:document.querySelectorAll('#vars div').length,fig:document.querySelector('#fig-box').innerHTML.length,mainw:document.querySelector('.lab-main').scrollWidth-document.querySelector('.lab-main').clientWidth,note:document.querySelector('#viz-note').textContent.length}))()")
        if r['sw']>w or r['cur']>1 or r['prob']<60 or r['docs']<r['vars'] or r['fig']<200 or r['mainw']>2 or r['note']<5: bad.append((id,r))
        if (tag=='d' and id in SHOTS) or (tag=='m' and 'm-'+id in SHOTS):
          await pg.evaluate("window.scrollTo({top:document.querySelector('.lab-shell').getBoundingClientRect().top+scrollY-90,behavior:'instant'})"); await pg.wait_for_timeout(200)
          await pg.screenshot(path=f'/home/claude/shots/mcu/{UNIT}-{tag}-{id}.png')
      # 练习
      await pg.evaluate("IKTmcu.go('practice')"); await pg.wait_for_timeout(100)
      pr=await pg.evaluate("({q:document.querySelectorAll('#mcu-quiz form').length,t:document.querySelectorAll('.task-card').length,sw:document.documentElement.scrollWidth})")
      if tag=='d' and 'practice' in SHOTS: await pg.screenshot(path=f'/home/claude/shots/mcu/{UNIT}-practice.png')
      print(tag,'lessons',n,'lesson problems',lbad,'| demos',len(ids),'demo problems',bad,'| practice',pr,'| errors',errs[:5])
      await pg.close()
    await b.close()
asyncio.run(main())
