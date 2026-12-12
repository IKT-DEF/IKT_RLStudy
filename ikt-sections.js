/* IKT 科室数据 · 学员档案（存档码） · 合约终端入口
   所有页面在 ui-fx.js 之前加载。只读写本机 localStorage，不联网、不收集个人信息。
   科室名称借用自《明日方舟》莱茵生命设定；本站为非营利同人学习项目，与鹰角网络无关。 */
(function () {
  'use strict';
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function cnt(a) { return Array.isArray(a) ? new Set(a).size : 0; }

  /* ================= 课程（已开放） ================= */
  var COURSES = {
    pcb:   { id: 'pcb', sec: 'eng', name: 'PCB 设计', en: 'PCB DESIGN', href: 'pcb.html', total: 31, unit: '课',
             d: '电阻电容、二极管三极管、数据手册、读原理图，再到叠层、封装和嘉立创 EDA，再做 51 核心板和 USB 拓展坞，最后画 LDO、BUCK、BOOST 三个电源模块。', done: function () { return Math.min(cnt(read('ikt-pcb-v1').done), 31); } },
    c51:   { id: 'c51', sec: 'eng', name: 'C51 单片机', en: 'MCU · 8051', href: 'c51.html', total: 12, unit: '课',
             d: 'STC89C52：点灯、按键、数码管、定时器、中断、串口、I2C，最后做一个秒表。', done: function () { return Math.min(cnt(read('ikt-c51-v1').done), 12); } },
    stm32: { id: 'stm32', sec: 'eng', name: 'STM32', en: 'MCU · ARM', href: 'stm32.html', total: 12, unit: '课',
             d: 'F103C8T6 + CubeMX + HAL：GPIO、时钟树、中断、定时器、PWM、串口、ADC、DMA、I2C。', done: function () { return Math.min(cnt(read('ikt-stm32-v1').done), 12); } },
    algo:  { id: 'algo', sec: 'struct', name: '算法与竞赛', en: 'ALGORITHMS · ACM', href: 'algo.html', total: 19, unit: '步',
             d: '零基础先修 6 步 C++ 语法，再走 12 步算法和综合案例；洛谷 + HDU 题单。', done: function () { return Math.min(cnt(read('ikt-algo-v1').done), 19); } },
    clang: { id: 'clang', sec: 'struct', name: 'C 语言', en: 'C PROGRAMMING', href: 'clang.html', total: 12, unit: '课',
             d: '大类招生第一门编程课：变量、分支循环、数组、函数、指针、字符串、结构体、文件，最后衔接 C++。', done: function () { return Math.min(cnt(read('ikt-clang-v1').done), 12); } },
    python: { id: 'python', sec: 'struct', name: 'Python', en: 'PYTHON', href: 'python.html', total: 12, unit: '课',
             d: '三个专业通用的第二门语言：数据结构、文件、异常、面向对象、第三方库，以及合规的网络请求与爬虫。', done: function () { return Math.min(cnt(read('ikt-python-v1').done), 12); } },
    web:   { id: 'web', sec: 'eng', name: '前端开发', en: 'WEB FRONT-END', href: 'web.html', total: 12, unit: '课',
             d: 'HTML、CSS、JavaScript 从零开始：布局、交互、fetch、本地存储、工程化，最后部署上线一个作品。', done: function () { return Math.min(cnt(read('ikt-web-v1').done), 12); } },
    linalg: { id: 'linalg', sec: 'arts', name: '线性代数', en: 'LINEAR ALGEBRA', href: 'linalg.html', total: 16, unit: '课',
             d: '向量、消元、矩阵乘法、线性变换、行列式、逆矩阵、秩、解的结构、基、特征值、最小二乘、二次型，每课配几何动画和手算例题；最后 4 课选学用 Python 验算和编程。', done: function () { return Math.min(cnt(read('ikt-linalg-v1').done), 16); } },
    hrguide: { id: 'hrguide', sec: 'hr', name: '学员发展指南', en: 'STUDENT AFFAIRS', href: 'guide.html?g=hr', total: 9, unit: '篇', guide: 'hr',
             d: '大类分流、四年时间线、学业补救、找导师与选导师、时间分配、用 AI 学习、求助渠道。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['hr']), 9); } },
    bizguide: { id: 'bizguide', sec: 'biz', name: '学生资助与职业实践', en: 'STUDENT FUNDING & CAREER', href: 'guide.html?g=biz', total: 9, unit: '篇', guide: 'biz',
             d: '奖助学金、勤工助学、竞赛、开源激励、技术接单、实习、漏洞赏金、家教政策与红线清单。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['biz']), 9); } },
    contestmap: { id: 'contestmap', sec: 'biz', name: '竞赛地图', en: 'COMPETITION MAP', href: 'guide.html?g=contest', total: 10, unit: '篇', guide: 'contest',
             d: '二十多项竞赛按难度、含金量、时间成本、入门友好度综合排序，按专业与兴趣规划路线。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['contest']), 10); } },
    aibasic: { id: 'aibasic', sec: 'expl', name: 'AI 入门', en: 'AI BASICS', href: 'guide.html?g=ai1', total: 8, unit: '篇', guide: 'ai1',
             d: '二十个术语、API 是什么、六类事怎么让 AI 做、提问结构、核对方法、诚信与隐私。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['ai1']), 8); } },
    aistudy: { id: 'aistudy', sec: 'expl', name: 'AI 协作学习', en: 'LEARN WITH AI', href: 'guide.html?g=ai2', total: 8, unit: '篇', guide: 'ai2',
             d: '用 AI + Obsidian 搭知识体系：笔记结构、工作流、间隔重复，进阶项目科研文献网络。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['ai2']), 8); } },
    aibuild: { id: 'aibuild', sec: 'expl', name: 'AI 做项目', en: 'BUILD WITH AI', href: 'guide.html?g=ai3', total: 8, unit: '篇', guide: 'ai3',
             d: '从想法到上线：需求文档、和 AI 写代码的循环、必须看懂的部分、部署与安全。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['ai3']), 8); } },
    lawguide: { id: 'lawguide', sec: 'def', name: '合法边界与授权测试须知', en: 'RULES OF ENGAGEMENT', href: 'guide.html?g=law', total: 9, unit: '篇', guide: 'law',
             d: '防卫科必读：什么算授权、相关法律地图、新生常见踩坑、情景判断、合法练习场所、靶场隔离、漏洞报送与发布规则。', done: function () { return Math.min(cnt(read('ikt-guide-v1')['law']), 9); } }
  };

  /* ================= 十个科室 =================
     lore：按名称与公开设定所作的概括（非官方原文）；role：本站职能；why：为什么这样对应；who：适合谁 */
  var SECTIONS = [
    { id: 'hub', name: '总辖构件科', en: 'GENERAL CONSTRUCT DIV.', kind: 'hub', status: 'open', c: '#1d2124', href: 'index.html',
      lore: '统筹全所的中枢：调配资源、确定方向，让各科室的研究能衔接起来。',
      role: '本站首页：介绍每个科室，按专业规划学习顺序，汇总全站进度。',
      why: '“总辖”就是统筹。这里不讲具体知识，只负责把各科室串成一条你能走的路线。',
      who: '第一次来的同学；想知道“我这个专业先学什么”的同学。', majors: [], courses: [], plan: [] },
    { id: 'struct', name: '结构科', en: 'STRUCTURAL DIV.', kind: 'learn', status: 'open', c: '#b5492f',
      lore: '研究结构与材料，习惯把复杂的东西拆成可靠的基本构件，再组装成稳定的整体。',
      role: '程序设计：C 语言（大类招生第一门编程课）、Python、C++ 与数据结构、算法与程序设计竞赛。',
      why: '程序的“结构”就是数据结构与算法：用数组、树、图这些基本构件，搭出又稳又快的程序。',
      who: '计科、网安的必修底子；自动化写嵌入式软件同样用得上；ACM 选手的主场。',
      majors: ['cs', 'sec', 'auto'], courses: ['clang', 'python', 'algo'], plan: ['数据结构课程同步讲解', 'STL 与工程化 C++'],
      contract: { rule: '完成「算法与竞赛」全部 19 步', k: 'UlRESy05MVE3LVJUUy1MUg==' } },
    { id: 'energy', name: '能量科', en: 'ENERGY DIV.', kind: 'learn', status: 'building', c: '#a8913e',
      lore: '研究能源与能量转换：能量怎样产生、储存、传递，又怎样被安全地利用。',
      role: '大学物理（力学、电磁学）、电路分析、模拟电子技术、数字电子技术。',
      why: '物理和电路研究的都是能量的储存、传递与转换。从电场到电流，就是“能量”在课本里的样子。',
      who: '自动化与电子类的核心课；计科学数字逻辑、计算机组成之前也需要。',
      majors: ['auto', 'cs'], courses: [], plan: ['大学物理 · 电磁学', '电路分析基础', '模拟电子技术', '数字电子技术'] },
    { id: 'arts', name: '源石技艺应用科', en: 'ORIGINIUM ARTS APPLICATION DIV.', kind: 'learn', status: 'open', c: '#6c7612',
      lore: '研究源石技艺（那个世界的“施术”体系）怎样从现象变成可以复用的技术。',
      role: '数学：线性代数（已开放，每课配几何动画和手算例题，最后一个单元选学 Python），后续是高等数学、概率论与数理统计、离散数学。',
      why: '在设定里，源石技艺是“用规则驱动现象”的工具。现实中做这件事的是数学：控制、算法、密码、机器学习都建立在它上面。',
      who: '三个专业都必修；越往后（控制理论、算法分析、密码学、AI）越离不开。',
      majors: ['auto', 'cs', 'sec'], courses: ['linalg'], plan: ['高等数学：极限到微分方程', '概率论与数理统计', '离散数学'] },
    { id: 'eco', name: '生态科', en: 'ECOLOGY DIV.', kind: 'learn', status: 'building', c: '#4f7a5a',
      lore: '研究生物与生态系统，关注各个组成部分怎样共存、怎样相互影响。',
      role: '计算机系统生态：Linux 与命令行、Git、操作系统、计算机网络。',
      why: '一台计算机、一张网络就是一个生态：进程、文件、协议、工具链相互依存。先学会在里面生存，才能在里面开发。',
      who: '计科、网安的核心课；自动化做嵌入式 Linux、上位机也会用到。',
      majors: ['cs', 'sec', 'auto'], courses: [], plan: ['Linux 命令行生存手册', 'Git 与团队协作', '操作系统原理', '计算机网络'] },
    { id: 'eng', name: '工程科', en: 'ENGINEERING DIV.', kind: 'learn', status: 'open', c: '#71949b',
      lore: '负责把研究成果落地成真正能运行的设备、装置和设施。',
      role: '把东西做出来：硬件线（PCB、C51、STM32，后续 PID 与 RTOS）和软件线（前端开发，做网页与小工具）。',
      why: '工程科负责“落地”。一块跑着程序的板子、一个能打开的网站，都是把想法变成能用的东西。',
      who: '自动化的主场（硬件线）；想做网站、作品集、竞赛作品的所有人（前端线）。',
      majors: ['auto', 'cs'], courses: ['pcb', 'c51', 'stm32', 'web'], plan: ['PID 控制入门', 'FreeRTOS 入门', '后端与数据库入门'],
      contract: { rule: '「PCB 设计」「C51 单片机」「STM32」任意一门全部完成', k: 'TEgyMy1GMTVDLUdORS1MUg==' } },
    { id: 'def', name: '防卫科', en: 'DEFENSE DIV.', kind: 'learn', status: 'open', c: '#8c2f1e',
      lore: '负责研究所的安保与防护，保证人员与研究成果不受威胁。',
      role: '网络安全：先读“合法边界”，再学 Web 安全基础、密码学、逆向与二进制入门、CTF。脚本与爬虫基础在结构科的 Python 课。',
      why: '防卫要先懂攻击。但本科室所有练习只在授权环境里进行：靶场、CTF 平台、你自己搭的环境。',
      who: '网安的主场；计科选修；自动化做工控安全可以了解。',
      majors: ['sec', 'cs'], courses: ['lawguide'], plan: ['Web 安全基础（靶场）', '密码学入门', '逆向与二进制基础', 'CTF 入门'] },
    { id: 'expl', name: '科学考察科', en: 'EXPEDITION DIV.', kind: 'support', status: 'open', c: '#607f88',
      lore: '外出实地考察，把一线的发现与样本带回研究所。',
      role: 'AI 模块：AI 入门（术语、API、提问与核对）、AI 协作学习（AI + Obsidian 知识体系、文献网络项目）、AI 做项目（从想法到上线）。',
      why: '“考察”就是把外面最新的东西带回来。AI 是这几年变化最快的工具，由这个科室负责把它变成人人会用的方法。',
      who: '所有人；第一次用 AI 的同学从「AI 入门」开始，想做网站或工具的同学看「AI 做项目」。',
      majors: ['cs', 'auto', 'sec'], courses: ['aibasic', 'aistudy', 'aibuild'], plan: ['人工智能原理入门', '科研方法与论文阅读'] },
    { id: 'biz', name: '商务科', en: 'BUSINESS DIV.', kind: 'support', status: 'open', c: '#9b8a52',
      lore: '负责对外合作、项目洽谈与经费往来。',
      role: '竞赛与收入：竞赛地图（综合排序与路线规划）；奖助学金、勤工助学、开源激励、技术接单、实习、漏洞赏金，外加一份红线与骗局清单。',
      why: '商务科管“和外界做交易”。对学生来说，就是用时间和技能换来收入、奖项和机会——同时守住合法的边界。',
      who: '想赚生活费、准备竞赛或找实习的同学；第一次接兼职之前，先看红线清单。',
      majors: ['auto', 'cs', 'sec'], courses: ['contestmap', 'bizguide'], plan: ['简历与面试', '意见反馈'] },
    { id: 'hr', name: '人力资源考察科', en: 'PERSONNEL DIV.', kind: 'support', status: 'open', c: '#343a3e', href: 'index.html#archive',
      lore: '负责人员的招募、考核与档案管理。',
      role: '学员发展：怎么找导师、怎么选导师、四年升学时间线、学业补救、时间分配、遇到难题找谁；另管学员档案（进度汇总与存档码）。',
      why: '“人力资源考察”关心一个人怎样成长、走到了哪一步。学生最难自己摸清的“人和路”的问题，放在这里。',
      who: '所有人；尤其是想进实验室、准备保研或考研、成绩遇到困难的同学。换设备前也来这里导出存档。', majors: ['auto', 'cs', 'sec'], courses: ['hrguide'], plan: ['入学定级测试', '保研 / 考研经验库'] }
  ];
  var BY = {}; SECTIONS.forEach(function (s) { BY[s.id] = s; });

  // 开放课程的推荐顺序（三维首页中间列、课程目录、2D 首页直达条共用）。新开课程要加进来。
  var ORDER = ['clang', 'python', 'linalg', 'algo', 'web', 'pcb', 'c51', 'stm32'];

  var MAJORS = {
    auto: { name: '自动化', en: 'AUTOMATION', note: '主线是“数学 → C 语言 → 物理与电路 → 硬件与嵌入式”，最后落到控制；Python 和 AI 作为工具穿插使用。',
      steps: [
        { sec: 'hr', t: '先看地图：大类分流与四年时间线', items: ['学员发展指南'], course: 'hrguide' },
        { sec: 'struct', t: '第一门编程课', items: ['C 语言'], course: 'clang' },
        { sec: 'expl', t: '学会用 AI 学习', items: ['AI 入门', 'AI 协作学习'], course: ['aibasic', 'aistudy'] },
        { sec: 'arts', t: '高数、线代打底', items: ['高等数学', '线性代数'], course: [null, 'linalg'] },
        { sec: 'energy', t: '物理与电路', items: ['大学物理 · 电磁学', '电路分析基础', '模电 / 数电'] },
        { sec: 'eng', t: '从板子到单片机', items: ['PCB 设计', 'C51 单片机', 'STM32'], course: ['pcb', 'c51', 'stm32'] },
        { sec: 'struct', t: '上位机与数据处理', items: ['Python'], course: 'python' },
        { sec: 'biz', t: '竞赛路线：电赛、智能车、蓝桥杯电子赛', items: ['竞赛地图'], course: 'contestmap' },
        { sec: 'eng', t: '控制与实时系统', items: ['PID 控制入门', 'FreeRTOS 入门'] }
      ] },
    cs: { name: '计算机科学', en: 'COMPUTER SCIENCE', note: '主线是“C 语言 → 数据结构与算法 → 系统与网络”，再按兴趣走竞赛、项目或 AI。',
      steps: [
        { sec: 'hr', t: '先看地图：大类分流与四年时间线', items: ['学员发展指南'], course: 'hrguide' },
        { sec: 'struct', t: '第一门编程课，再衔接 C++', items: ['C 语言'], course: 'clang' },
        { sec: 'expl', t: '学会用 AI 学习', items: ['AI 入门', 'AI 协作学习'], course: ['aibasic', 'aistudy'] },
        { sec: 'arts', t: '数学基础', items: ['高等数学', '线性代数', '离散数学'], course: [null, 'linalg'] },
        { sec: 'struct', t: '算法与竞赛 · 第二门语言', items: ['算法与竞赛', 'Python'], course: ['algo', 'python'] },
        { sec: 'eng', t: '做一个看得见的作品', items: ['前端开发', 'AI 做项目'], course: ['web'] },
        { sec: 'eco', t: '系统与网络', items: ['Linux 命令行', 'Git', '操作系统', '计算机网络'] },
        { sec: 'biz', t: '竞赛路线：ICPC / CCPC、蓝桥杯、作品赛', items: ['竞赛地图', '学生资助与职业实践'], course: ['contestmap', 'bizguide'] }
      ] },
    sec: { name: '网络安全', en: 'CYBERSECURITY', note: '先打牢 C、Python、系统与网络，再进入防卫科；所有攻防练习只在授权环境里进行。',
      steps: [
        { sec: 'hr', t: '先看地图：大类分流与四年时间线', items: ['学员发展指南'], course: 'hrguide' },
        { sec: 'struct', t: '第一门编程课', items: ['C 语言'], course: 'clang' },
        { sec: 'struct', t: '脚本语言（CTF 必备）', items: ['Python'], course: 'python' },
        { sec: 'expl', t: '学会用 AI 学习', items: ['AI 入门'], course: 'aibasic' },
        { sec: 'arts', t: '数学基础', items: ['离散数学', '线性代数'], course: [null, 'linalg'] },
        { sec: 'eco', t: '系统与网络', items: ['Linux 命令行', '操作系统', '计算机网络'] },
        { sec: 'def', t: '先读合法边界，再学攻防', items: ['合法边界与授权测试须知', 'Web 安全（靶场）', '密码学入门', '逆向与二进制'], course: 'lawguide' },
        { sec: 'biz', t: '竞赛路线：CTF 与信安竞赛', items: ['竞赛地图', '学生资助与职业实践'], course: ['contestmap', 'bizguide'] }
      ] }
  };

  var DISCLAIMER = '科室名称借用自游戏《明日方舟》中「莱茵生命」的设定。本站是学生自制的非营利同人学习项目，与上海鹰角网络科技有限公司（Hypergryph）及其关联方无关；“设定职能”是本站按名称与公开设定所作的概括，不是官方原文，细节以官方为准。';

  /* ================= 进度 ================= */
  function courseProg(id) { var c = COURSES[id]; return c ? [c.done(), c.total] : [0, 0]; }
  function sectionProg(sid) {
    var s = BY[sid], a = 0, b = 0; if (!s) return [0, 0];
    s.courses.forEach(function (id) { var p = courseProg(id); a += p[0]; b += p[1]; }); return [a, b];
  }
  function sectionDone(sid) {
    if (sid === 'struct') { var p = courseProg('algo'); return p[0] >= p[1]; }
    if (sid === 'eng') return ['pcb', 'c51', 'stm32'].some(function (id) { var p = courseProg(id); return p[0] >= p[1]; });
    return false;
  }

  /* ================= 合约终端状态 ================= */
  var CC = 'ikt-cc-v1';
  function cc() { var s = read(CC); s.unlock = s.unlock || {}; s.solved = s.solved || {}; s.hint = s.hint || {}; s.notified = s.notified || {}; s.audit = s.audit || {}; return s; }
  function ccSave(s) { return write(CC, s); }
  function rev(s) { return s.split('').reverse().join(''); }
  function codeFor(sid) { var s = BY[sid]; if (!s || !s.contract) return ''; try { return rev(atob(s.contract.k)); } catch (e) { return ''; } }
  function norm(x) { return String(x || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
  function matchCode(input) { var n = norm(input), r = null; SECTIONS.forEach(function (s) { if (s.contract && norm(codeFor(s.id)) === n) r = s.id; }); return r; }
  function unlocked(sid) { return !!cc().unlock[sid]; }
  function unlock(sid, how) { var s = cc(); if (!s.unlock[sid]) s.unlock[sid] = { how: how, at: Date.now() }; ccSave(s); }
  var AUDIT = {
    struct: { q: '用冒泡排序把 [5, 3, 8, 6, 1, 9, 2, 7] 排成升序。整个过程中，相邻元素一共交换了多少次？', a: '13', unit: '次',
      why: '冒泡排序每做一次相邻交换，恰好消除一个逆序对，所以交换次数 = 逆序对个数 = 13。这个结论在合约 S-01 里还会用到。' },
    eng: { q: 'STM32 定时器的时钟是 72 MHz，PSC 设为 71。要输出 1 kHz 的 PWM，ARR 应该写多少？', a: '999', unit: '',
      why: '72 MHz ÷ (71+1) = 1 MHz，即每 1 µs 计一次；1 kHz 的周期是 1000 µs，计数 0…999 共 1000 次，所以 ARR = 999。' }
  };

  /* ================= 学员档案：存档码 =================
     格式：IKT1:<base64url(UTF-8 JSON)>.<FNV-1a 校验 8 位十六进制>
     JSON：{ v:1, app:'ikt', at: 时间戳, d: { localStorage 键: 原始字符串 }, sync: null }
     sync 字段预留给以后的云同步（账号 / 设备号），现在恒为 null。 */
  function keyOK(k) { return /^ikt-/.test(k) && k !== 'ikt-shift' || k === 'trace-lab-v1'; }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function b64e(str) { var b = new TextEncoder().encode(str), s = ''; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  function snapshot() {
    var d = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (keyOK(k)) d[k] = localStorage.getItem(k); } } catch (e) {}
    return { v: 1, app: 'ikt', at: new Date().toISOString(), d: d, sync: null };
  }
  function exportCode() { var p = b64e(JSON.stringify(snapshot())); return 'IKT1:' + p + '.' + fnv(p); }
  function parseArchive(text) {
    text = String(text || '').trim(); var obj;
    if (/^IKT1:/.test(text)) {
      var body = text.slice(5).replace(/\s+/g, ''), dot = body.lastIndexOf('.');
      if (dot < 0) return { ok: false, msg: '存档码不完整：末尾缺少校验段。请完整复制。' };
      var p = body.slice(0, dot), sum = body.slice(dot + 1);
      if (fnv(p) !== sum.toLowerCase()) return { ok: false, msg: '校验失败：存档码在复制时被截断或改动了。' };
      try { obj = JSON.parse(b64d(p)); } catch (e) { return { ok: false, msg: '存档码无法解码。' }; }
    } else if (/^\{/.test(text)) {
      try { obj = JSON.parse(text); } catch (e) { return { ok: false, msg: '文件不是有效的 JSON。' }; }
      if (obj && obj.code && /^IKT1:/.test(obj.code)) return parseArchive(obj.code);
    } else return { ok: false, msg: '没有识别出存档：存档码应以 IKT1: 开头。' };
    if (!obj || obj.app !== 'ikt' || obj.v !== 1 || typeof obj.d !== 'object') return { ok: false, msg: '这不是 IKT 的存档。' };
    var keys = Object.keys(obj.d).filter(function (k) { return keyOK(k) && typeof obj.d[k] === 'string' && obj.d[k].length < 400000; });
    return { ok: true, data: obj, keys: keys };
  }
  function applyArchive(parsed) {
    var n = 0; parsed.keys.forEach(function (k) { try { localStorage.setItem(k, parsed.data.d[k]); n++; } catch (e) {} }); return n;
  }
  function download() {
    var code = exportCode(), snap = snapshot(), blob = new Blob([JSON.stringify({ v: 1, app: 'ikt', at: snap.at, note: 'IKT 学习站存档：在首页「学员档案」里导入。不含个人信息。', code: code }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(blob);
    a.download = 'ikt-archive-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= 当前页面 ================= */
  var page = (function () {
    if (/guide(?:\.html)?\/?$/.test(location.pathname)) { var g = (location.search.match(/[?&]g=([a-z0-9]+)/) || [])[1] || 'hr', hit = 'hrguide'; Object.keys(COURSES).forEach(function (k) { if (COURSES[k].guide === g) hit = k; }); return hit; }
    var m = location.pathname.match(/(algo|c51|stm32|pcb|clang|python|web|linalg|contract)(?:\.html)?\/?$/); return m ? m[1] : 'hub'; })();
  var pageSec = COURSES[page] ? COURSES[page].sec : (page === 'hub' ? 'hub' : null);
  if (COURSES[page]) try { localStorage.setItem('ikt-last', page); } catch (e) {}

  /* ================= 样式（注入，免得每个页面多一个 css） ================= */
  var css = [
    '.sec-banner{display:flex;align-items:center;gap:14px 22px;flex-wrap:wrap;padding:9px 5%;border-bottom:1px solid var(--line,#d8dbd7);background:var(--wash,#ebede8);font-size:12.5px;color:var(--muted,#697176);position:relative}',
    '.sec-banner:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--sc)}',
    '.sec-banner .sb-name{display:flex;align-items:baseline;gap:8px;color:var(--ink,#1d2124);text-decoration:none;font-weight:600;font-size:13.5px;white-space:nowrap}',
    '.sec-banner .sb-name small{font:500 10px/1 var(--f-lat,sans-serif);letter-spacing:.16em;color:var(--sc)}',
    '.sec-banner .sb-role{flex:1 1 300px;min-width:0}.sec-banner .sb-role b{font-weight:500;color:var(--ink-2,#343a3e)}',
    '.sec-banner .sb-all{color:var(--ink,#1d2124);text-decoration:none;border-bottom:1px solid currentColor;white-space:nowrap}',
    'footer .ikt-disclaim{flex-basis:100%;opacity:.62;font-size:11px;line-height:1.7}footer{flex-wrap:wrap}',
    '.cc-door{cursor:default;transition:color .3s,text-shadow .3s}.cc-door:hover{color:#e7b3a3;text-shadow:0 0 8px #b4462b88}',
    /* 终端 */
    '#cc-term{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:#070808e6;backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .25s}',
    '#cc-term.on{opacity:1;pointer-events:auto}',
    '#cc-term .t-box{width:min(640px,92vw);max-height:90vh;overflow:auto;background:#0d0f0e;border:1px solid #b4462b80;box-shadow:0 0 0 1px #000,0 30px 80px #000c,inset 0 0 60px #b4462b14;color:#d9d4c4;font:13.5px/1.75 var(--f-mono,"JetBrains Mono",Consolas,monospace);padding:22px 24px 20px;position:relative;transform:translateY(10px) scale(.985);transition:transform .3s cubic-bezier(.2,.8,.2,1)}',
    '#cc-term.on .t-box{transform:none}',
    '#cc-term .t-box:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#ffffff05 0 1px,transparent 1px 3px)}',
    '#cc-term .t-top{display:flex;justify-content:space-between;gap:12px;font-size:10.5px;letter-spacing:.18em;color:#b4462b;border-bottom:1px solid #b4462b55;padding-bottom:10px;margin-bottom:14px}',
    '#cc-term .t-x{background:none!important;border:1px solid #b4462b66!important;color:#d9d4c4!important;padding:2px 9px!important;font:inherit;cursor:pointer;box-shadow:none!important}',
    '#cc-term .t-log p{margin:0 0 4px;white-space:pre-wrap}#cc-term .t-log .dim{color:#7d7a70}#cc-term .t-log .red{color:#e0775c}#cc-term .t-log .ok{color:#c5d23e}#cc-term .t-log .q{color:#f3ecd9;font-family:var(--f-cn,sans-serif);font-size:14.5px;line-height:1.8;margin:10px 0}',
    '#cc-term form{display:flex;gap:8px;margin-top:14px;align-items:center}#cc-term form span{color:#b4462b}',
    '#cc-term input{flex:1;min-width:0;background:#050606;border:1px solid #3a3d38;color:#f3ecd9;font:inherit;padding:9px 11px;border-radius:2px;letter-spacing:.08em}#cc-term input:focus{outline:1px solid #b4462b;border-color:#b4462b}',
    '#cc-term .t-btn{background:#1b1d1a!important;border:1px solid #b4462b99!important;color:#f3ecd9!important;font:inherit;padding:8px 14px!important;cursor:pointer;border-radius:2px;box-shadow:none!important;white-space:nowrap}',
    '#cc-term .t-btn:hover{background:#b4462b!important}#cc-term .t-link{background:none!important;border:0!important;color:#9a968a!important;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:0!important;margin-top:12px;box-shadow:none!important}',
    '#cc-term .t-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}',
    '#cc-term.shake .t-box{animation:cc-shake .32s}@keyframes cc-shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}',
    /* 下发提示 */
    '#cc-toast{position:fixed;right:18px;bottom:18px;z-index:8500;width:min(380px,calc(100vw - 36px));background:#0d0f0e;color:#d9d4c4;border:1px solid #b4462b99;border-left:4px solid #b4462b;padding:16px 18px 14px;font:13px/1.7 var(--f-cn,sans-serif);box-shadow:0 20px 50px #000a;transform:translateY(20px);opacity:0;transition:.35s cubic-bezier(.2,.8,.2,1)}',
    '#cc-toast.on{transform:none;opacity:1}#cc-toast small{display:block;font:10.5px var(--f-mono,monospace);letter-spacing:.2em;color:#b4462b;margin-bottom:6px}',
    '#cc-toast code{display:block;margin:8px 0;padding:8px 10px;background:#050606;border:1px solid #3a3d38;color:#f3ecd9;font:14px var(--f-mono,monospace);letter-spacing:.12em;user-select:all}',
    '#cc-toast button{background:#1b1d1a!important;border:1px solid #b4462b99!important;color:#f3ecd9!important;padding:5px 12px!important;font-size:12px;margin-right:8px;box-shadow:none!important;cursor:pointer}',
    '@media(max-width:900px){.sysbar span.cc-door{display:inline!important}}@media(max-width:500px){.sysbar:has(.cc-door) .sys-ok{display:none}}',
    '@media(max-width:700px){.sec-banner{padding:9px 20px}.sec-banner .sb-role{flex-basis:100%;order:3}}',
    '@media(prefers-reduced-motion:reduce){#cc-term,#cc-term .t-box,#cc-toast{transition:none}}'
  ].join('\n');
  function injectCSS() { if (document.getElementById('ikt-sec-css')) return; var st = document.createElement('style'); st.id = 'ikt-sec-css'; st.textContent = css; document.head.appendChild(st); }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ================= 合约终端（暗门） ================= */
  var term = null;
  function closeTerm() { if (term) { term.classList.remove('on'); document.removeEventListener('keydown', termKey); } }
  function termKey(e) { if (e.key === 'Escape') closeTerm(); }
  function openTerm(sid, opts) {
    opts = opts || {}; injectCSS();
    var S = BY[sid]; if (!S || !S.contract) return;
    if (!term) { term = document.createElement('div'); term.id = 'cc-term'; term.setAttribute('role', 'dialog'); term.setAttribute('aria-modal', 'true'); term.setAttribute('aria-label', '合约终端'); document.body.appendChild(term);
      term.addEventListener('click', function (e) { if (e.target === term && !opts.noClose) closeTerm(); }); }
    var target = 'contract.html?d=' + sid;
    term.innerHTML = '<div class="t-box"><div class="t-top"><span>RHINE LAB // CONTRACT TERMINAL · ' + esc(S.en) + '</span>' + (opts.noClose ? '' : '<button class="t-x" type="button" data-x>ESC</button>') + '</div><div class="t-log"></div><div class="t-act"></div></div>';
    var log = term.querySelector('.t-log'), act = term.querySelector('.t-act');
    var x = term.querySelector('[data-x]'); if (x) x.onclick = closeTerm;
    function say(t, cls) { var p = document.createElement('p'); if (cls) p.className = cls; p.textContent = t; log.appendChild(p); }
    function shake() { term.classList.remove('shake'); void term.offsetWidth; term.classList.add('shake'); }
    function enter() { say('> 权限确认。正在接入「' + S.name + '」危机合约……', 'ok'); setTimeout(function () { closeTerm(); ccShift('in', sid, target); }, 380); }
    function promptCode() {
      act.innerHTML = '<form autocomplete="off"><span>&gt;</span><input name="c" placeholder="RL-XXX-XXXX-XXXX" aria-label="合约权限码" spellcheck="false"><button class="t-btn" type="submit">提交</button></form>' +
        '<button class="t-link" type="button" data-audit>没有权限码？申请资格审查</button>';
      var f = act.querySelector('form'); f.c.focus();
      f.onsubmit = function (e) {
        e.preventDefault(); var v = f.c.value; if (!v.trim()) return;
        var hit = matchCode(v);
        if (hit === sid) { unlock(sid, 'code'); act.innerHTML = ''; enter(); }
        else if (hit) { say('> 这是「' + BY[hit].name + '」的权限码，不能在本科室终端使用。', 'red'); shake(); }
        else { say('> 权限码无效。', 'red'); shake(); f.c.select(); }
      };
      act.querySelector('[data-audit]').onclick = audit;
    }
    function audit() {
      var A = AUDIT[sid], st = cc(), wait = (st.audit[sid] || 0) - Date.now();
      if (wait > 0) { say('> 上一次审查未通过，冷却中：还剩 ' + Math.ceil(wait / 1000) + ' 秒。', 'red'); shake(); return; }
      say('> 资格审查 · 只有一题。答对即登记权限；答错需冷却 30 秒。', 'dim'); say(A.q, 'q');
      act.innerHTML = '<form autocomplete="off"><span>&gt;</span><input name="a" inputmode="numeric" placeholder="你的答案' + (A.unit ? '（' + A.unit + '）' : '') + '" aria-label="审查答案"><button class="t-btn" type="submit">提交答案</button></form><button class="t-link" type="button" data-back>改为输入权限码</button>';
      var f = act.querySelector('form'); f.a.focus();
      act.querySelector('[data-back]').onclick = function () { say('> 返回权限码输入。', 'dim'); promptCode(); };
      f.onsubmit = function (e) {
        e.preventDefault(); var v = f.a.value.replace(/[\s,，次]/g, ''); if (!v) return;
        if (v === A.a) { say('> 审查通过。' + A.why, 'ok'); unlock(sid, 'audit'); act.innerHTML = '<div class="t-row"><button class="t-btn" type="button" data-go>进入合约 →</button></div>'; act.querySelector('[data-go]').onclick = enter; act.querySelector('[data-go]').focus(); }
        else { var s2 = cc(); s2.audit[sid] = Date.now() + 30000; ccSave(s2); say('> 审查未通过。30 秒后可以再试。', 'red'); shake(); promptCode(); }
      };
    }
    say('RHINE LAB · 危机合约终端 v1.0', 'dim');
    say('> 科室：' + S.name + ' / ' + S.en, 'dim');
    if (unlocked(sid)) {
      say('> 检测到已登记的权限。', 'ok');
      act.innerHTML = '<div class="t-row"><button class="t-btn" type="button" data-go>进入合约 →</button>' + (opts.noClose ? '' : '<button class="t-btn" type="button" data-x2>留在这里</button>') + '</div>';
      act.querySelector('[data-go]').onclick = enter; var x2 = act.querySelector('[data-x2]'); if (x2) x2.onclick = closeTerm;
      setTimeout(function () { act.querySelector('[data-go]').focus(); }, 50);
    } else {
      say('> 本终端只对完成科室课程的学员开放。规则：' + S.contract.rule + '后，系统会下发合约权限码。', 'dim');
      say('> 请输入合约权限码：');
      promptCode();
    }
    requestAnimationFrame(function () { term.classList.add('on'); });
    document.addEventListener('keydown', termKey);
  }

  /* ================= 完成后下发权限码（每个科室只提示一次） ================= */
  function toast(sid) {
    injectCSS(); var S = BY[sid], code = codeFor(sid), el = document.getElementById('cc-toast');
    if (!el) { el = document.createElement('div'); el.id = 'cc-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = '<small>CONTRACT CODE ISSUED · ' + esc(S.en) + '</small><b>合约权限码已下发</b><br>你完成了' + esc(S.name) + '的课程要求。这串码只显示这一次（之后可以在首页「学员档案」里找到）：<code>' + esc(code) + '</code>它能打开一扇门。门在哪里？看看页面最上方那串终端编号。<div style="margin-top:10px"><button type="button" data-copy>复制</button><button type="button" data-close>知道了</button></div>';
    el.querySelector('[data-copy]').onclick = function () { try { navigator.clipboard.writeText(code); this.textContent = '已复制'; } catch (e) {} };
    el.querySelector('[data-close]').onclick = function () { el.classList.remove('on'); };
    requestAnimationFrame(function () { el.classList.add('on'); });
  }
  function watch() {
    if (!pageSec || pageSec === 'hub') return;
    var s = cc(); if (s.notified[pageSec] || !sectionDone(pageSec)) return;
    s.notified[pageSec] = Date.now(); ccSave(s); toast(pageSec);
  }


  /* ================= 合约终端进出转场 =================
     出发页：两扇带警示斜纹的闸门合拢 → 文字解码、进度条走满 → 跳转；
     到达页：页面一出现就是合拢状态 → 中线闪一下 → 闸门上下分开。
     进入用警示红，退出用金 / 青，和站内配色一致。 */
  var SHIFT = 'ikt-cc-shift', reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shiftCSS = [
    '#cc-shift{position:fixed;inset:0;z-index:9600;pointer-events:none;font-family:var(--f-mono,"JetBrains Mono",Consolas,monospace)}',
    '#cc-shift.close{pointer-events:auto}',
    '#cc-shift .cs-p{position:absolute;left:0;right:0;height:50.2%;background:#0b0c0c;transition:transform .5s cubic-bezier(.76,0,.24,1);overflow:hidden}',
    '#cc-shift .cs-p.t{top:0;transform:translateY(-101%)}#cc-shift .cs-p.b{bottom:0;transform:translateY(101%)}',
    '#cc-shift .cs-p:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#ffffff06 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 100%,var(--cs-glow) ,transparent 60%)}',
    '#cc-shift .cs-p.b:before{background:repeating-linear-gradient(0deg,#ffffff06 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 0%,var(--cs-glow),transparent 60%)}',
    '#cc-shift .cs-hz{position:absolute;left:0;right:0;height:12px;background:repeating-linear-gradient(-45deg,var(--cs-a) 0 14px,#0b0c0c 14px 28px);background-size:200% 100%;animation:cs-hz 1.2s linear infinite}',
    '#cc-shift .t .cs-hz{bottom:0}#cc-shift .b .cs-hz{top:0;animation-direction:reverse}',
    '@keyframes cs-hz{to{background-position:-39.6px 0}}',
    '#cc-shift .cs-tag{position:absolute;font-size:10px;letter-spacing:.24em;color:var(--cs-a);opacity:.75}',
    '#cc-shift .t .cs-tag{left:5%;bottom:24px}#cc-shift .b .cs-tag{right:5%;top:24px}',
    '#cc-shift.close .cs-p{transform:none}',
    '#cc-shift.nt .cs-p,#cc-shift.nt .cs-c{transition:none!important}',
    '#cc-shift .cs-line{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:var(--cs-a);box-shadow:0 0 18px 2px var(--cs-a);transform:scaleX(0);opacity:0}',
    '#cc-shift.flash .cs-line{animation:cs-line .5s cubic-bezier(.2,.8,.2,1) forwards}',
    '@keyframes cs-line{0%{transform:scaleX(0);opacity:1}55%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}',
    '#cc-shift .cs-gl{position:absolute;inset:0;pointer-events:none;opacity:0}',
    '#cc-shift.close:not(.nt) .cs-gl{animation:cs-glv .55s steps(1) .1s}',
    '#cc-shift .cs-gl i{position:absolute;left:0;height:3px;background:var(--cs-a);mix-blend-mode:screen}',
    '@keyframes cs-glv{0%,30%,60%{opacity:1}15%,45%,100%{opacity:0}}',
    '#cc-shift .cs-c{position:absolute;left:50%;width:min(560px,86vw);transform:translateX(-50%);text-align:center;color:#e6e1d2;opacity:0;transition:opacity .25s}',
    '#cc-shift .cs-c.up{bottom:calc(50% + 30px)}#cc-shift .cs-c.dn{top:calc(50% + 30px)}',
    '#cc-shift.txt .cs-c{opacity:1}',
    '#cc-shift .cs-c img{width:58px;height:auto;filter:invert(.92) sepia(.25);opacity:.9;margin-bottom:10px}',
    '#cc-shift .cs-k{margin:0;font-size:10.5px;letter-spacing:.26em;color:var(--cs-a)}',
    '#cc-shift h3{margin:10px 0 0;font:600 clamp(24px,4.2vw,40px)/1.2 var(--f-cn,"Noto Sans SC",sans-serif);letter-spacing:.12em;color:#f3ecd9;text-shadow:0 0 24px var(--cs-glow)}',
    '#cc-shift .cs-sub{margin:0 0 14px;font-size:12px;letter-spacing:.16em;color:#9a968a}#cc-shift .cs-sub b{color:#f3ecd9;font-weight:500;margin-left:10px}',
    '#cc-shift .cs-bar{height:3px;background:#ffffff14;overflow:hidden}#cc-shift .cs-bar i{display:block;height:100%;width:0;background:var(--cs-a);box-shadow:0 0 10px var(--cs-a)}',
    '#cc-shift.txt:not(.nt) .cs-bar i{animation:cs-bar .7s cubic-bezier(.4,0,.2,1) .05s forwards}',
    '#cc-shift.nt .cs-bar i{width:100%}',
    '@keyframes cs-bar{to{width:100%}}',
    '#cc-shift .cs-st{margin:10px 0 0;font-size:10.5px;letter-spacing:.22em;color:#8d8a80;display:flex;justify-content:space-between}',
    '#cc-shift.in{--cs-a:#b4462b;--cs-glow:#b4462b40}#cc-shift.out{--cs-a:#cdb660;--cs-glow:#71949b38}',
    '#cc-shift.out .cs-hz{background-image:repeating-linear-gradient(-45deg,#cdb660 0 14px,#0b0c0c 14px 28px,#71949b 28px 42px,#0b0c0c 42px 56px);background-size:200% 100%}',
    '@media(max-width:600px){#cc-shift .cs-tag{display:none}}'
  ].join('\n');
  var GL = 'ABCDEF0123456789#/<>*+';
  function scramble(el, text, ms) {
    var t0 = performance.now(), n = text.length;
    (function f(now) { var p = Math.min(1, (now - t0) / ms), k = Math.floor(p * n), s = '';
      for (var i = 0; i < n; i++) s += i < k || /\s/.test(text[i]) ? text[i] : GL[(Math.random() * GL.length) | 0];
      el.textContent = s; if (p < 1) requestAnimationFrame(f); })(t0);
  }
  var AC = null;
  function snd(kind) {
    try { if (localStorage.getItem('ikt-boot-sound') === 'off') return; } catch (e) {}
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
      var c = AC, t = c.currentTime, out = c.createGain(); out.gain.value = 0.5; out.connect(c.destination);
      var tone = function (type, f, f2, a, pk, r, when) { var o = c.createOscillator(), g = c.createGain(), s0 = t + (when || 0); o.type = type; o.frequency.setValueAtTime(f, s0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s0 + a + r);
        g.gain.setValueAtTime(0.0001, s0); g.gain.exponentialRampToValueAtTime(pk, s0 + a); g.gain.exponentialRampToValueAtTime(0.0001, s0 + a + r); o.connect(g); g.connect(out); o.start(s0); o.stop(s0 + a + r + 0.05); };
      var hiss = function (f0, f1, a, pk, r, when) { var len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        var s1 = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), s0 = t + (when || 0); s1.buffer = b; bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(f0, s0); bp.frequency.exponentialRampToValueAtTime(f1, s0 + a + r);
        g.gain.setValueAtTime(0.0001, s0); g.gain.exponentialRampToValueAtTime(pk, s0 + a); g.gain.exponentialRampToValueAtTime(0.0001, s0 + a + r); s1.connect(bp); bp.connect(g); g.connect(out); s1.start(s0); s1.stop(s0 + a + r + 0.05); };
      if (kind === 'in') { hiss(2600, 300, 0.05, 0.12, 0.45); tone('sine', 120, 38, 0.01, 0.35, 0.45, 0.42); tone('square', 880, 0, 0.003, 0.035, 0.08, 0.62); tone('square', 1320, 0, 0.003, 0.035, 0.12, 0.74); }
      else if (kind === 'out') { hiss(300, 2400, 0.08, 0.1, 0.4); tone('sine', 98, 45, 0.01, 0.3, 0.45, 0.4); tone('triangle', 1175, 880, 0.004, 0.05, 0.3, 0.6); }
      else if (kind === 'open') { tone('sine', 60, 0, 0.005, 0.2, 0.25); hiss(500, 3200, 0.1, 0.07, 0.5, 0.05); tone('sine', kind === 'open' ? 1568 : 1318, 0, 0.004, 0.04, 0.4, 0.12); }
    } catch (e) {}
  }
  function shiftEl(mode, o) {
    if (!document.getElementById('ikt-cs-css')) { var st = document.createElement('style'); st.id = 'ikt-cs-css'; st.textContent = shiftCSS; (document.head || document.documentElement).appendChild(st); }
    var el = document.getElementById('cc-shift'); if (el) el.remove();
    el = document.createElement('div'); el.id = 'cc-shift'; el.className = mode; el.setAttribute('aria-hidden', 'true');
    var bars = ''; for (var i = 0; i < 7; i++) bars += '<i style="top:' + (8 + Math.random() * 84).toFixed(1) + '%;width:' + (20 + Math.random() * 70).toFixed(0) + '%;left:' + (Math.random() * 40).toFixed(0) + '%;opacity:' + (0.3 + Math.random() * 0.6).toFixed(2) + '"></i>';
    el.innerHTML = '<div class="cs-p t"><i class="cs-hz"></i><span class="cs-tag">' + esc(o.tagT) + '</span></div><div class="cs-p b"><i class="cs-hz"></i><span class="cs-tag">' + esc(o.tagB) + '</span></div>' +
      '<div class="cs-gl">' + bars + '</div><i class="cs-line"></i>' +
      '<div class="cs-c up"><img src="rhine-logo.svg" alt=""><p class="cs-k">' + esc(o.k) + '</p><h3>' + esc(o.h) + '</h3></div>' +
      '<div class="cs-c dn"><p class="cs-sub"><span>' + esc(o.subK) + '</span><b>' + esc(o.subV) + '</b></p><div class="cs-bar"><i></i></div><p class="cs-st"><span>' + esc(o.st) + '</span><span class="cs-pc">000</span></p></div>';
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  function shiftText(mode, sid, dest) {
    var S = BY[sid] || BY.hub, code = codeFor(sid);
    if (mode === 'in') return { k: 'CONTRACT ACCESS // ' + S.en, h: '危机合约 · ' + S.name, subK: 'AUTH', subV: code ? code.slice(0, 7) + '····-····' : 'AUDIT PASS', st: 'ESTABLISHING SECURE LINK', st2: 'LINK ESTABLISHED', tagT: 'RHINE LAB // RESTRICTED', tagB: 'RISK ASSESSMENT ACTIVE' };
    return { k: 'SESSION TERMINATED // ' + S.en, h: '合约会话结束', subK: 'RETURN', subV: dest || '科室总览', st: 'RESTORING STANDARD INTERFACE', st2: 'WELCOME BACK', tagT: 'RHINE LAB // CLEARANCE RELEASED', tagB: 'IKT LEARNING SITE' };
  }
  /* 出发：mode 'in' 进合约终端 / 'out' 离开；sid 科室；href 目标；dest 目标的中文名（退出时显示） */
  function ccShift(mode, sid, href, dest) {
    if (reduce) { location.href = href; return; }
    var o = shiftText(mode, sid, dest), el = shiftEl(mode, o);
    try { sessionStorage.setItem(SHIFT, JSON.stringify({ m: mode, s: sid, d: dest || '', t: Date.now() })); } catch (e) {}
    snd(mode);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('close'); }); });
    setTimeout(function () { el.classList.add('txt'); scramble(el.querySelector('h3'), o.h, 420); scramble(el.querySelector('.cs-sub b'), o.subV, 520);
      var pc = el.querySelector('.cs-pc'), t0 = performance.now(); (function f(n) { var p = Math.min(1, (n - t0) / 750); pc.textContent = ('00' + Math.round(p * 100)).slice(-3); if (p < 1) requestAnimationFrame(f); })(t0); }, 430);
    setTimeout(function () { location.href = href; }, 1250);
  }
  /* 到达：页面脚本一执行就盖住，等页面载入后再打开 */
  (function arrive() {
    var a = null; try { a = JSON.parse(sessionStorage.getItem(SHIFT)); sessionStorage.removeItem(SHIFT); } catch (e) {}
    if (!a || reduce || Date.now() - a.t > 15000) return;
    var o = shiftText(a.m, a.s, a.d), el = shiftEl(a.m, o);
    el.classList.add('nt', 'close', 'txt'); el.querySelector('.cs-st span').textContent = o.st2; el.querySelector('.cs-pc').textContent = '100';
    var done = false;
    function open() {
      if (done) return; done = true;
      el.classList.remove('nt'); el.classList.add('flash'); snd('open');
      setTimeout(function () { el.classList.remove('txt'); el.classList.remove('close'); }, 260);
      setTimeout(function () { el.remove(); }, 1000);
    }
    var go = function () { setTimeout(open, 280); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    setTimeout(open, 2200);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { el.remove(); } });
  })();

  /* ================= 页面装配 ================= */
  function mount() {
    injectCSS();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="contract.html?d="]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      var m = a.getAttribute('href').match(/d=([a-z]+)/); if (!m || !BY[m[1]]) return;
      e.preventDefault(); ccShift('in', m[1], a.getAttribute('href'));
    });
    var S = pageSec && BY[pageSec];
    if (S && S.id !== 'hub') {
      var h = document.querySelector('header');
      if (h && !document.querySelector('.sec-banner')) {
        var b = document.createElement('div'); b.className = 'sec-banner'; b.style.setProperty('--sc', S.c);
        b.innerHTML = '<a class="sb-name" href="index.html#sec-' + S.id + '">' + S.name + '<small>' + S.en + '</small></a><span class="sb-role"><b>本站职能</b>　' + esc(S.role) + '</span><a class="sb-all" href="index.html#divisions">全部科室 →</a>';
        h.insertAdjacentElement('afterend', b);
      }
      var bar = document.querySelector('.sysbar'), sp = bar && bar.children[1];
      if (sp && S.contract) { sp.classList.add('cc-door'); sp.addEventListener('click', function () { openTerm(S.id); }); }
      watch(); setInterval(watch, 4000);
      window.addEventListener('storage', watch);
    }
    [].forEach.call(document.querySelectorAll('footer'), function (f) {
      if (f.querySelector('.ikt-disclaim') || f.closest('.cc-page') || f.closest('#viewport')) return;   // 三维首页自己显示免责声明
      var d = document.createElement('span'); d.className = 'ikt-disclaim'; d.textContent = DISCLAIMER; f.appendChild(d);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  window.IKT_SEC = {
    ORDER: ORDER,
    SECTIONS: SECTIONS, BY: BY, COURSES: COURSES, MAJORS: MAJORS, DISCLAIMER: DISCLAIMER, page: page, pageSec: pageSec,
    courseProg: courseProg, sectionProg: sectionProg, sectionDone: sectionDone,
    cc: cc, ccSave: ccSave, unlocked: unlocked, codeFor: codeFor, openTerm: openTerm, ccShift: ccShift,
    archive: { exportCode: exportCode, parse: parseArchive, apply: applyArchive, download: download, snapshot: snapshot }
  };
})();
