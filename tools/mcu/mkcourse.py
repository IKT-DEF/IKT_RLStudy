# 生成编程语言 / 前端课程页面（沿用单片机课程的四个视图：路线图、学习、实验台、练习）
import re
T = open('/home/claude/site/algo.html', encoding='utf8').read()
head = T[:T.index('<a class="skip-link"')]
def page(o):
    h = re.sub(r'<title>[^<]*</title>', '<title>' + o['title'] + '</title>', head, count=1)
    h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + o['desc'] + '">', h)
    h = h.replace('<link rel="stylesheet" href="algo.css">', '<link rel="stylesheet" href="algo.css"><link rel="stylesheet" href="mcu.css">')
    h = h.replace('<body class="algo">', '<body class="algo mcu lang mcu-' + o['id'] + '">')
    return h + f'''<a class="skip-link" href="#main">跳到正文</a>
<div class="sysbar" aria-hidden="true"><span>RHINE LAB · {o['div_en']}</span><span>TERMINAL / IKT-{o['term']}</span><span class="sys-ok">LINK · STABLE</span></div>
<header><a class="brand" href="index.html"><img class="brand-logo" src="rhine-logo.svg" alt="莱茵生命标志" width="66" height="42"><span class="brand-hierarchy">莱茵生命 · {o['div']} <small>IKT 学习站</small></span></a>
<nav aria-label="{o['name']}课程导航"><button data-view="route" class="active">路线图</button><button data-view="learn">学习</button><button data-view="lab">实验台</button><button data-view="practice">练习</button></nav>
<span class="edition" id="hdr-progress">{o['tag']}</span></header>
<main id="main">

<section id="route" class="view">
<div class="algo-hero"><div><p class="eyebrow">{o['eyebrow']}</p><h1>{o['h1']}</h1><p class="intro">{o['intro']}</p><div class="row"><button class="primary" data-go="0">从第 1 课开始 <span>↗</span></button><button data-lab="{o['lab0']}">直接玩实验台</button><button data-view="practice">{o.get('prac_btn', '看编程任务')}</button></div><p class="subtle">{o['sub']}</p></div>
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
  <section class="lab-tree lab-fig mcu-fig" id="lab-fig" aria-label="{o['fig_label']}"><div class="tree-head"><h3 id="fig-title">示意图</h3></div><p class="tree-hint" id="fig-hint"></p><div class="fig-box" id="fig-box"></div></section>
  <p class="viz-note" id="viz-note" role="status"></p>
  <div class="row lab-controls"><button id="step-back" aria-label="上一步">← 上一步</button><button id="step" class="primary">单步执行 <span>→</span></button><button id="play">自动播放</button><label class="inline">速度<input type="range" id="speed" min="150" max="1500" step="50" value="700" aria-label="播放间隔"></label><span class="frame-pos" id="frame-pos"></span></div>
 </div>
 <aside class="lab-code">
  <div class="code-head"><span id="code-title">{o['lang']}</span><button class="copy" data-copy="lab">复制</button></div>
  <pre class="code" id="lab-code"></pre>
  <p class="code-trace" id="code-trace" aria-label="最近执行过的行号"></p>
  <p class="code-key">{o.get('code_key', '<span><b>×n</b> 这一行执行了几次</span><span><span class="tr-j back">↺</span> 跳回前面（循环再来一圈 / 函数返回）</span><span><span class="tr-j fwd">↷</span> 跳过几行 / 进入函数</span>')}</p>
  <h4 class="vars-h">{o.get('vars_h', '变量现在的值 · 它是干什么的')}</h4>
  <dl class="vars" id="vars"></dl>
 </aside>
</div>
</section>

<section id="practice" class="view" hidden>
<div class="section-heading"><div><p class="eyebrow">PRACTICE</p><h1 class="page-title">{o.get('prac_h', '先答概念题，再动手写程序。')}</h1><p>{o.get('prac_p', '上面是概念与读代码小题，每题附解释；下面是编程任务，每个任务有要求、验收标准、提示和参考代码。记录保存在本机。')}</p></div></div>
<div class="prac-summary" id="mcu-summary"></div>
<div class="drill-controls" id="mcu-filter"></div>
<div id="mcu-quiz" class="mcu-quiz"></div>
<div id="mcu-tasks" class="algo-probs"></div>
</section>
</main>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<footer><span>{o['footer']}</span><span>讲解、代码与动画：IKT 原创 · 外部资料版权归原作者</span></footer>
{'<link rel="stylesheet" href="vendor/katex/katex.min.css"><script src="vendor/katex/katex.min.js"></script>' if o.get('math') else ''}<script src="{o['id']}-demos.js"></script><script src="{o['id']}-content.js"></script><script src="mcu.js"></script></body></html>
'''
COURSES = {
 'clang': dict(math=True, id='clang', title='IKT · 结构科 · C 语言', desc='IKT 学习站 · 结构科 · C 语言课程：大类招生的第一门编程课，从第一个程序讲到指针、字符串、结构体、文件，最后衔接竞赛常用的 C++。每课附可单步执行的实验台和编程任务。', term='CLANG-01', name='C 语言', tag='C / 01', div='结构科', div_en='STRUCTURAL DIV.', lang='C',
  eyebrow='STRUCTURAL DIV. · C 语言 · 第一门编程课', h1='从第一行代码，<br>到看懂每一格内存。', intro='大类招生之后，大多数同学的第一门编程课是 C 语言。这门课从写出第一个程序开始，讲变量、分支、循环、数组、函数，再到最让人头疼的指针和字符串，最后一课专门讲怎么过渡到算法竞赛常用的 C++。',
  sub='代码都是标准 C，用 GCC 编译运行测试过 · 推荐环境：Dev-C++ 或 VS Code + GCC · 学完可以直接进入「算法与竞赛」', lab0='io', roadmap_en='五个单元 · 十六课', roadmap='先让程序跑起来，再学会控制流程，然后理解内存，最后学会组织数据',
  notice='本课程的讲解、代码和动画为 IKT 原创整理。所有示例和任务的参考代码都在本地用 GCC 编译并运行过，输出与文中一致；在线评测平台的具体题目要求以平台为准。',
  lab_en='C LAB', lab_h='每一行代码，都看得见变量怎么变。', lab_p='左边说明这个演示在做什么、该看哪里；中间是变量、数组或内存的示意图，跟着单步一格一格变化；右边是正在执行的代码：高亮的是当前这一行，×n 是这一行执行了几次，下面是变量的值和它们的用途。上面的滑块、开关和输入框可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  fig_label='变量与内存', footer='莱茵生命 · IKT 学习站 / 结构科 · C 语言 · 12 课 · 实验台演示 · 编程任务'),
 'python': dict(math=True, id='python', title='IKT · 结构科 · Python', desc='IKT 学习站 · 结构科 · Python 课程：面向所有专业的第二门编程语言，从语法讲到文件、异常、类、第三方库，再到合规的网络爬虫和数据分析脚本。每课附可单步执行的实验台和编程任务。', term='PYTHON-01', name='Python', tag='PY / 01', div='结构科', div_en='STRUCTURAL DIV.', lang='Python',
  eyebrow='STRUCTURAL DIV. · Python · 三个专业都用得上', h1='少写样板，<br>多解决真问题。', intro='学过 C 之后再学 Python 会很快：没有分号和花括号，不用声明类型，内存自动管理。自动化专业用它读串口、画曲线、做数据处理；计算机专业用它做数据分析和 AI；网络安全专业用它写 CTF 脚本和授权范围内的测试工具。爬虫是其中一课，重点讲怎么合规地做。',
  sub='代码基于 Python 3.10 及以上，本地运行测试过 · 推荐环境：VS Code + Python 插件 · 联网的爬虫示例只测试了解析部分', lab0='names', roadmap_en='五个单元 · 十六课', roadmap='先掌握语法和流程，再学会组织数据和代码，然后是文件、异常和类，最后进入第三方库、网络和数据分析',
  notice='本课程的讲解、代码和动画为 IKT 原创整理。所有不联网的示例和任务都在本地用 Python 3 运行过，输出与文中一致；爬虫示例的网络部分没有在本站运行，请在自己电脑上、在遵守目标网站规则的前提下运行。爬虫和安全相关内容只用于学习和获得授权的场景。',
  lab_en='PYTHON LAB', lab_h='名字、对象和每一步的结果，都摆在眼前。', lab_p='左边说明这个演示在做什么、该看哪里；中间是名字与对象、列表、字典或流程的示意图，跟着单步变化；右边是正在执行的代码：高亮的是当前这一行，×n 是这一行执行了几次，下面是变量的值和它们的用途。上面的控件可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  fig_label='名字与对象', footer='莱茵生命 · IKT 学习站 / 结构科 · Python · 12 课 · 实验台演示 · 编程任务'),
 'web': dict(math=True, id='web', title='IKT · 工程科 · 前端开发', desc='IKT 学习站 · 工程科 · 前端开发课程：HTML 结构、CSS 外观与布局、JavaScript 交互、异步数据、本地存储，到 Git 和网站上线。每课附可单步执行的实验台和编程任务。', term='WEB-01', name='前端开发', tag='WEB / 01', div='工程科', div_en='ENGINEERING DIV.', lang='JavaScript',
  eyebrow='ENGINEERING DIV. · 前端开发 · 软件线', h1='从一个标签，<br>到一个能分享的网址。', intro='你现在看到的这个学习站，就是用 HTML、CSS 和 JavaScript 写的。这门课按浏览器处理网页的顺序展开：先搭结构，再定外观和布局，然后加上交互、读取数据、保存状态，最后用 Git 把网站发布出去。学完前 9 课，再借助 AI 做项目，你就能看懂它写的代码、判断它写得对不对。',
  sub='示例和任务都在 Chromium 浏览器中实际打开并操作测试过 · 推荐环境：VS Code + Live Server · 不需要安装任何框架', lab0='boxmodel', roadmap_en='五个单元 · 十六课', roadmap='先学会搭骨架和定外观，再掌握布局与适配，然后让页面动起来，最后接入数据并上线',
  notice='本课程的讲解、代码和动画为 IKT 原创整理。所有 HTML 示例和任务都在本地用 Chromium 浏览器打开，并模拟点击、输入等操作检查过；部署命令（Git、GitHub Pages、npm）没有在本站实际执行，平台界面可能变化，以官方文档为准。',
  lab_en='WEB LAB', lab_h='浏览器在幕后做的事，一步一步摊开。', lab_p='左边说明这个演示在做什么、该看哪里；中间是盒子、布局、DOM 树或时间线的示意图，跟着单步变化；右边是对应的代码：高亮的是当前这一行，×n 是这一行执行了几次，下面是关键数值和它们的含义。上面的控件可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  fig_label='页面与布局', footer='莱茵生命 · IKT 学习站 / 工程科 · 前端开发 · 12 课 · 实验台演示 · 编程任务'),
 'pcb': dict(math=True, id='pcb', title='IKT · 工程科 · PCB 设计', desc='IKT 学习站 · 工程科 · PCB 设计课程：从电阻电容、二极管三极管、数据手册、基尔霍夫定律和读原理图讲起，再讲铜、过孔、叠层、符号与封装，然后在嘉立创 EDA 专业版里做 51 单片机核心板和 USB 拓展坞两块完整的板子。覆盖 Expert电子实验室《零基础入门 PCB 设计》全部 29 个分 P，每课重写文字讲解并配可单步执行的实验台；最后一个单元是电源实战，用 LDO、BUCK、BOOST 三个电源模块练选器件、布局和找错。', term='PCB-01', name='PCB 设计', tag='PCB / 01', div='工程科', div_en='ENGINEERING DIV.', lang='计算与检查步骤',
  eyebrow='ENGINEERING DIV. · PCB 设计 · 硬件线的第一门课', h1='算清每一路电流，<br>再把它画成铜。', intro='PCB 软件只会照你画的去做：它不知道 LED 该串多大的电阻，也不知道你买到的三极管哪只脚是基极。这门课先讲元件和电路，再讲板子的结构，然后进软件，再用 51 单片机核心板和 USB 拓展坞两块完整的板子，把选型、原理图、布局、布线、检查和生产文件走一遍；最后画 LDO、BUCK、BOOST 三个电源模块，专门练选器件和开关电源的布局。',
  sub='演示软件：嘉立创 EDA 专业版 · 以 Expert电子实验室《零基础入门 PCB 设计》为线索，覆盖全部 29 个分 P · 每课的算例都用程序核对过', lab0='flow', roadmap_en='七个单元 · 三十一课', roadmap='先懂元件和电路，再看懂板子的结构，然后上手软件，做两块完整的板子，最后画三个电源模块',
  notice='本课程的讲解、算例和实验台为 IKT 原创整理，以 B 站 Expert电子实验室《零基础入门 PCB 设计》（BV1At421h7Ui）为线索，原视频与原课件 PDF 附在每课末尾，版权归原作者。原视频录制于较早的软件版本，菜单位置、免费打样条件可能已经变化，以官方当前文档为准；器件参数以采购型号的数据手册为准，实验台中的 MOS 管参数、电源实战单元里几颗候选电感的参数为教学示例。本站算例的数字都用程序独立核对过，但没有实际制板验证。',
  lab_en='PCB LAB', lab_h='每一路电流、每一个数值，都一步一步算出来。', lab_p='左边说明这个演示在做什么、该看哪里；中间是电路、板子的俯视图或剖面，跟着单步变化；右边是计算和检查的步骤：高亮的是当前这一步，下面是关键数值和它们的含义。上面的下拉框和滑块可以改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  fig_label='电路与电路板', footer='莱茵生命 · IKT 学习站 / 工程科 · PCB 设计 · 实验台演示 · 设计练习', code_key='<span><b>×n</b> 这一步做了几次</span><span><span class="tr-j back">↺</span> 回到前面的步骤</span><span><span class="tr-j fwd">↷</span> 跳过几步（条件不满足）</span>', vars_h='现在的数值 · 它表示什么',
  prac_btn='看设计练习', prac_h='先答概念题，再做设计练习。', prac_p='上面是概念与计算小题，每题附解释；下面是设计练习，每个练习有要求、验收标准、提示和参考答案。记录保存在本机。'),
 'linalg': dict(id='linalg', title='IKT · 源石技艺应用科 · 线性代数', desc='IKT 学习站 · 源石技艺应用科 · 线性代数课程：向量、高斯消元、矩阵乘法、线性变换、行列式、逆矩阵、秩、解的结构、基与坐标、特征值、正交与最小二乘、二次型。每课附几何动画实验台和完整的手算例题，最后一个单元讲用 Python 和 NumPy 验算、把手算写成程序，并配编程任务。', term='LINALG-01', name='线性代数', tag='LA / 01', div='源石技艺应用科', div_en='ORIGINIUM ARTS APPLICATION DIV.', lang='Python',
  eyebrow='ORIGINIUM ARTS DIV. · 线性代数 · 三个专业必修', h1='矩阵不是一张数表，<br>是一次对空间的操作。', intro='线性代数常被学成“只会算、不知道在算什么”。这门课先把向量看成箭头，把矩阵看成把整个平面拉伸、旋转、压扁的操作，再回头看行列式、秩、特征值，它们都有直观的几何意义。课本要求的手算方法一个不少，前 12 课只讲数学，每课都有一步一步的手算例题；学完以后，最后一个单元再讲怎样用 Python 验算、把手算的步骤写成程序。',
  sub='前 12 课只要一支笔 · 第 13–16 课选学 Python（代码在 Python 3.11 + NumPy 2 上运行测试过） · 对应同济版《线性代数》第一至五章，章节对照见下表', lab0='trans', roadmap_en='五个单元 · 十六课', roadmap='先学会向量和消元，再把矩阵看成变换，然后理解秩和空间的结构，再学特征值和它的应用；最后选学用 Python 做线性代数',
  notice='本课程的讲解、代码和动画为 IKT 原创整理。所有手算例题的数字都用程序独立核对过；第 13–16 课的示例和任务参考代码都在本地用 Python 运行过，输出与文中一致。部分讲解思路参考了 B 站 UP 主漫士沉思录的《无痛线代》系列视频，相关课程里附了原视频链接，文字和动画为本站重新编写。课本章节对照以同济大学数学系编《工程数学 线性代数》为例，各校教学安排不同，以本校教学大纲为准。',
  lab_en='LINEAR ALGEBRA LAB', lab_h='每一个矩阵，都看得见它把平面变成什么样。', lab_p='左边说明这个演示在做什么、该看哪里；中间是坐标平面、矩阵或数据图，跟着单步变化；右边是计算步骤：高亮的是当前这一步，下面是关键数值和它们的含义。上面的滑块和下拉框可以改矩阵、改参数，改完自动重新开始。键盘 ← → 单步，空格播放。',
  fig_label='坐标平面与矩阵', math=True, footer='莱茵生命 · IKT 学习站 / 源石技艺应用科 · 线性代数 · 16 课 · 实验台演示 · 编程任务', code_key='<span><b>×n</b> 这一步做了几次</span><span><span class="tr-j back">↺</span> 回到前面的步骤（处理下一列 / 下一个数）</span><span><span class="tr-j fwd">↷</span> 跳过几步</span>', vars_h='现在的数值 · 它表示什么'),
}
import sys
for k in (sys.argv[1:] or COURSES.keys()):
    o = COURSES[k]
    open('/home/claude/site/' + o['id'] + '.html', 'w', encoding='utf8').write(page(o))
    print('wrote', o['id'] + '.html')
