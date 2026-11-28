import re
import sys
T = open('/home/claude/site/algo.html', encoding='utf8').read()
head = T[:T.index('<a class="skip-link"')]
def page(o):
    h = re.sub(r'<title>[^<]*</title>', '<title>' + o['title'] + '</title>', head, count=1)
    import re
    h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + o['desc'] + '">', h)
    h = h.replace('<link rel="stylesheet" href="algo.css">', '<link rel="stylesheet" href="algo.css"><link rel="stylesheet" href="mcu.css">')
    h = h.replace('<body class="algo">', '<body class="algo mcu mcu-' + o['id'] + '">')
    return h + f'''<a class="skip-link" href="#main">跳到正文</a>
<div class="sysbar" aria-hidden="true"><span>RHINE LAB · ENGINEERING DIV.</span><span>TERMINAL / IKT-{o['term']}</span><span class="sys-ok">LINK · STABLE</span></div>
<header><a class="brand" href="index.html"><img class="brand-logo" src="rhine-logo.svg" alt="莱茵生命标志" width="66" height="42"><span class="brand-hierarchy">莱茵生命 · 工程科 <small>IKT 学习站</small></span></a>
<nav aria-label="{o['name']}单元导航"><button data-view="route" class="active">路线图</button><button data-view="learn">学习</button><button data-view="lab">实验台</button><button data-view="practice">练习</button></nav>
<span class="edition" id="hdr-progress">{o['tag']}</span></header>
<main id="main">

<section id="route" class="view">
<div class="algo-hero"><div><p class="eyebrow">{o['eyebrow']}</p><h1>{o['h1']}</h1><p class="intro">{o['intro']}</p><div class="row"><button class="primary" data-go="0">从第 1 课开始 <span>↗</span></button><button data-lab="{o['lab0']}">直接玩实验台</button><button data-view="practice">看动手任务</button></div><p class="subtle">{o['sub']}</p></div>
<div class="hero-demo mcu-hero" aria-hidden="true"><div id="hero-box"></div><p class="demo-cap" id="hero-cap"></p></div></div>
<div id="board" class="mcu-board"></div>
<div class="section-heading"><div><p class="eyebrow">ROADMAP / {o['roadmap_en']}</p><h2>{o['roadmap']}</h2></div><div class="stage-meter" id="route-meter"></div></div>
<div class="route-grid" id="route-grid"></div>
<div class="notice">{o['notice']}</div>
</section>

<section id="learn" class="view" hidden>
<div class="section-heading"><div><p class="eyebrow">LEARN / 逐课学习</p><h1 class="page-title" id="learn-title">学习</h1></div><div class="stage-meter" id="learn-meter"></div></div>
<div class="learning"><aside id="lesson-nav" aria-label="课程"></aside><article id="lesson" tabindex="-1"></article></div>
</section>

<section id="lab" class="view" hidden>
<div class="section-heading"><div><p class="eyebrow">{o['lab_en']} / 实验台</p><h1 class="page-title">{o['lab_h']}</h1><p>{o['lab_p']}</p></div></div>
<div class="lab-stages" id="lab-stages" aria-label="选择课程"></div>
<div class="tabs" role="tablist" id="lab-tabs"></div>
<p class="lab-stage-link" id="lab-stage-link"></p>
<div class="lab-shell">
 <aside class="lab-prob" id="lab-prob" aria-label="演示说明"></aside>
 <div class="lab-main">
  <div class="lab-config" id="lab-config"></div>
  <section class="lab-tree lab-fig mcu-fig" id="lab-fig" aria-label="电路与波形"><div class="tree-head"><h3 id="fig-title">示意图</h3></div><p class="tree-hint" id="fig-hint"></p><div class="fig-box" id="fig-box"></div></section>
  <p class="viz-note" id="viz-note" role="status"></p>
  <div class="row lab-controls"><button id="step-back" aria-label="上一步">← 上一步</button><button id="step" class="primary">单步执行 <span>→</span></button><button id="play">自动播放</button><label class="inline">速度<input type="range" id="speed" min="150" max="1500" step="50" value="700" aria-label="播放间隔"></label><span class="frame-pos" id="frame-pos"></span></div>
 </div>
 <aside class="lab-code">
  <div class="code-head"><span id="code-title">C</span><button class="copy" data-copy="lab">复制</button></div>
  <pre class="code" id="lab-code"></pre>
  <p class="code-trace" id="code-trace" aria-label="最近执行过的行号"></p>
  <p class="code-key"><span><b>×n</b> 这一行执行了几次</span><span><span class="tr-j back">↺</span> 跳回前面（循环再来一圈 / 中断返回）</span><span><span class="tr-j fwd">↷</span> 跳过几行 / 跳进中断</span></p>
  <h4 class="vars-h">变量与寄存器现在的值 · 它是干什么的</h4>
  <dl class="vars" id="vars"></dl>
 </aside>
</div>
</section>

<section id="practice" class="view" hidden>
<div class="section-heading"><div><p class="eyebrow">PRACTICE</p><h1 class="page-title">先答概念题，再上板子动手。</h1><p>上面是概念与计算小题，每题附解释；下面是上板任务，每个任务有要求、验收标准、提示和参考代码。记录保存在本机。</p></div></div>
<div class="prac-summary" id="mcu-summary"></div>
<div class="drill-controls" id="mcu-filter"></div>
<div id="mcu-quiz" class="mcu-quiz"></div>
<div id="mcu-tasks" class="algo-probs"></div>
</section>
</main>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<footer><span>{o['footer']}</span><span>讲解、代码与动画：IKT 原创 · 视频版权归原作者</span></footer>
<link rel="stylesheet" href="vendor/katex/katex.min.css"><script src="vendor/katex/katex.min.js"></script><script src="{o['id']}-demos.js"></script><script src="{o['id']}-content.js"></script><script src="mcu.js"></script></body></html>
'''
C51 = dict(id='c51', title='IKT · C51 单片机单元', desc='IKT 学习站 · 工程科 · C51 单片机单元：以 STC89C52 为例，从点亮第一颗 LED 到定时器、中断、串口与综合项目，每课附原创讲解、可单步执行的实验台和上板任务。', term='C51-01', name='C51', tag='C51 / 01',
  eyebrow='ENGINEERING DIV. · C51 单片机 · STC89C52', h1='让 PCB 上的芯片，<br>真正跑起程序。', intro='在 PCB 单元里你认识了电阻、LED 和芯片的封装。这一单元给芯片写程序：先点亮一颗 LED，再让八颗灯流起来，接着读按键、驱动数码管，最后用定时器、中断和串口做一个能和电脑对话的小系统。',
  sub='代码统一用 Keil C51 写法 · 默认板子：STC89C52RC 开发板（11.0592 MHz 晶振）· 换板子先查原理图', lab0='led', roadmap_en='四个单元 · 十二课', roadmap='先学会控制引脚，再学会管理时间，最后让单片机和外界对话',
  notice='本单元的讲解、代码和动画为 IKT 原创整理，参考了江协科技等 UP 主的课程顺序。外部视频只链接到原平台，版权归原作者；每个链接都打开核对过标题、作者与集数。本站代码按 Keil C51 语法写，并用静态检查确认语法；没有在每一种开发板上实测，板子的引脚以你手上的原理图为准。',
  lab_en='MCU LAB', lab_h='每一行代码，都看得见引脚怎么变。', lab_p='左边说明这个演示在做什么、该看哪里；中间是电路、引脚电平或波形，跟着单步一格一格变化；右边是正在执行的 C 代码：高亮的是当前这一行，×n 是这一行执行了几次，“执行路线”记录最近跳到了哪几行，下面是变量与寄存器的值和它们的用途。上面的滑块和开关可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  footer='莱茵生命 · IKT 学习站 / 工程科 · C51 单片机 · 12 课 · 实验台演示 · 上板任务')
STM = dict(id='stm32', title='IKT · STM32 单元', desc='IKT 学习站 · 工程科 · STM32 单元：以 STM32F103C8T6 最小系统板为例，用 STM32CubeMX + HAL 库学习 GPIO、时钟树、中断、定时器、PWM、串口、ADC、DMA 与 I2C，每课附原创讲解、实验台和上板任务。', term='STM32-01', name='STM32', tag='STM32 / 01',
  eyebrow='ENGINEERING DIV. · STM32 · F103C8T6 · HAL 库', h1='从八位到三十二位，<br>进入外设的世界。', intro='51 单片机里几乎一切都要自己用代码一位一位地拨；STM32 把串口、定时器、ADC、DMA 都做成了能自己干活的“外设”。这一单元学会两件事：用 CubeMX 把外设配好，再用 HAL 库让它们按你的意思工作。',
  sub='代码统一用 HAL 库 + STM32CubeMX 生成的工程 · 默认板子：STM32F103C8T6 最小系统板（蓝色“药丸板”）· 关键例程附江协标准库写法对照', lab0='gpio', roadmap_en='四个单元 · 十二课', roadmap='先学会配置，再学会计时，然后让数据自己流动',
  notice='本单元的讲解、代码和动画为 IKT 原创整理，参考了江协科技、keysking、铁头山羊、正点原子等课程的知识点顺序。外部视频只链接到原平台，版权归原作者；每个链接都打开核对过标题、作者与集数。本站 HAL 代码只写在 CubeMX 生成工程的 USER CODE 区里，并用静态检查确认语法；没有在每一块板子上实测，接线以你手上的板子为准。',
  lab_en='MCU LAB', lab_h='外设在“后台”干的活，都摊开给你看。', lab_p='左边说明这个演示在做什么、该看哪里；中间是电路、寄存器或波形，跟着单步一格一格变化；右边是正在执行的 C 代码（HAL 库）：高亮的是当前这一行，×n 是这一行执行了几次，“执行路线”记录最近跳到了哪几行，下面是变量与寄存器的值和它们的用途。上面的滑块和开关可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  footer='莱茵生命 · IKT 学习站 / 工程科 · STM32 · 12 课 · 实验台演示 · 上板任务')
for o in (C51, STM):
    open('/home/claude/site/' + o['id'] + '.html', 'w', encoding='utf8').write(page(o))
print('ok')
