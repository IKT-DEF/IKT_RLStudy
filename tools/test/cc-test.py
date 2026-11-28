import asyncio,json,subprocess
from playwright.async_api import async_playwright
ANS=json.loads(subprocess.check_output(['node','-e',"const S=require('/home/claude/site/tools/cc/contracts.js');const o={};for(const[k,v]of Object.entries(S))o[k]=v.list.map(c=>({id:c.id,f:c.f.map(x=>String(x.a))}));console.log(JSON.stringify(o))"]))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1440,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
    await pg.route('**/fonts.g*/**',lambda r:r.abort())
    U='file:///home/claude/site/'
    await pg.goto(U+'contract.html?d=struct'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.screenshot(path='/home/claude/shots/cc/denied.png')
    # 终端：错码 → 别科室码 → 正确码
    await pg.click('[data-term]'); await pg.wait_for_timeout(400)
    await pg.fill('#cc-term input[name=c]','RL-XXX-0000'); await pg.press('#cc-term input[name=c]','Enter'); await pg.wait_for_timeout(200)
    await pg.fill('#cc-term input[name=c]','rl eng c51f 32hl'); await pg.press('#cc-term input[name=c]','Enter'); await pg.wait_for_timeout(200)
    print('term log:',await pg.evaluate("[...document.querySelectorAll('#cc-term .t-log p')].map(p=>p.textContent).slice(-2)"))
    await pg.screenshot(path='/home/claude/shots/cc/term.png')
    await pg.fill('#cc-term input[name=c]','RL-STR-7Q19-KDTR'); await pg.press('#cc-term input[name=c]','Enter'); await pg.wait_for_timeout(2600)
    print('after code url',pg.url, 'unlocked', await pg.evaluate("IKT_SEC.unlocked('struct')"))
    await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/shots/cc/main.png',full_page=True)
    # 工程科：资格审查（先答错再答对）
    await pg.goto(U+'contract.html?d=eng'); await pg.wait_for_timeout(300)
    await pg.click('[data-term]'); await pg.wait_for_timeout(300); await pg.click('#cc-term [data-audit]'); await pg.wait_for_timeout(200)
    await pg.fill('#cc-term input[name=a]','1000'); await pg.press('#cc-term input[name=a]','Enter'); await pg.wait_for_timeout(200)
    await pg.click('#cc-term [data-audit]'); await pg.wait_for_timeout(200)
    print('cooldown:',await pg.evaluate("[...document.querySelectorAll('#cc-term .t-log p')].map(p=>p.textContent).slice(-1)"))
    await pg.evaluate("(()=>{const s=IKT_SEC.cc();s.audit={};IKT_SEC.ccSave(s)})()")
    await pg.click('#cc-term [data-audit]'); await pg.wait_for_timeout(200)
    await pg.fill('#cc-term input[name=a]','999'); await pg.press('#cc-term input[name=a]','Enter'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='/home/claude/shots/cc/audit.png')
    await pg.click('#cc-term [data-go]'); await pg.wait_for_timeout(2600)
    print('eng unlocked', await pg.evaluate("IKT_SEC.unlocked('eng')"), pg.url)
    # 每份合约：先错再对
    for sid in ['struct','eng']:
      await pg.goto(U+'contract.html?d='+sid); await pg.wait_for_timeout(400)
      res=[]
      for c in ANS[sid]:
        await pg.click(f'[data-open="{c["id"]}"]'); await pg.wait_for_timeout(250)
        n=len(c['f'])
        for i in range(n): await pg.fill(f'.cc-form input[name=f{i}]','12345')
        await pg.click('.cc-form button[type=submit]'); await pg.wait_for_timeout(120)
        wrong=await pg.evaluate("document.querySelector('.cc-msg').className")
        if c['id']=='E-06': ans=['0x27','0.16']
        elif c['id']=='E-10': ans=['0xFD','8.5']
        else: ans=c['f']
        for i in range(n): await pg.fill(f'.cc-form input[name=f{i}]',ans[i])
        if c['id']=='S-01': await pg.screenshot(path='/home/claude/shots/cc/detail.png')
        await pg.click('.cc-form button[type=submit]'); await pg.wait_for_timeout(1100)
        ok=await pg.evaluate("!!document.querySelector('.cc-ref')")
        if c['id'] in ('S-03','E-06'): await pg.screenshot(path=f'/home/claude/shots/cc/solved-{c["id"]}.png')
        res.append((c['id'],'bad' in wrong,ok))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
      print(sid,res)
      print('score', await pg.evaluate("document.querySelector('.cc-big b').textContent"), await pg.evaluate("document.querySelector('.cc-rank b').textContent"))
    await pg.screenshot(path='/home/claude/shots/cc/eng-done.png',full_page=True)
    # 情报借用
    await pg.evaluate("localStorage.removeItem('ikt-cc-v1');(()=>{const s=IKT_SEC.cc();s.unlock={struct:{how:'code'}};IKT_SEC.ccSave(s)})()")
    await pg.goto(U+'contract.html?d=struct#S-10'); await pg.wait_for_timeout(500)
    await pg.click('[data-hint]'); await pg.wait_for_timeout(200); await pg.click('[data-hint]'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='/home/claude/shots/cc/hint.png')
    print('hint count', await pg.evaluate("IKT_SEC.cc().hint"))
    # mobile
    m=await b.new_page(viewport={'width':390,'height':844}); await m.route('**/fonts.g*/**',lambda r:r.abort())
    await m.goto(U+'contract.html?d=struct'); await m.evaluate("localStorage.setItem('ikt-cc-v1',JSON.stringify({unlock:{struct:{how:'code'}},solved:{'struct/S-01':1}}))"); await m.reload(); await m.wait_for_timeout(600); await m.screenshot(path='/home/claude/shots/cc/m-main.png',full_page=True)
    print('m sw',await m.evaluate("document.documentElement.scrollWidth"))
    await m.click('[data-open="S-07"]'); await m.wait_for_timeout(400); await m.screenshot(path='/home/claude/shots/cc/m-detail.png')
    print('errors',errs)
    await b.close()
asyncio.run(main())
