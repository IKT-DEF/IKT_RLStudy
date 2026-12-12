# IKT 学习站 · 交接说明（v12，2026-11-27）

新对话开始时，把本文件和两个 zip（ikt-site-v12.zip、ikt-source-v12.zip）一起发给 Claude，并说“按 HANDOFF.md 接着做”。

---

## 1. 项目概况

- **是什么**：莱茵生命主题的学生自制学习站，静态网站，原生 HTML/CSS/JS，无框架、无构建依赖（只有课程内容需要用 node 脚本生成）。
- **发布位置**：Claude 网页版 artifact
  - slug：`85579c59-2265-49bc-bbeb-2945a0780d19`
  - 标题：莱茵生命 · IKT 学习站
  - 当前版本：`1795805801-3a09`（v6.4：源石技艺应用科开放；路线高亮加强；biz 指南改名“学生资助与职业实践”）
  - 共享状态：**owner（私有）**，必须保持私有
- **本地目录约定**：网站文件在 `site/`；课程源和工具在 `site/tools/`（不随网站发布）。
- **测试脚本**里的路径写死为 `/home/claude/site/`，在新环境解压到这个路径最省事。

## 2. 科室与内容（ikt-sections.js 里的 SECS / COURSES）

| 科室 | 内容 | 文件 |
|---|---|---|
| 结构科 struct | C 语言 → Python → 算法与竞赛 | clang.html、python.html、algo.html |
| 工程科 eng | 硬件线：PCB、C51、STM32；软件线：前端开发 | pcb.html、c51.html、stm32.html、web.html |
| 科学考察科 expl | AI 模块三份指南 | guide.html?g=ai1 / ai2 / ai3 |
| 商务科 biz | 竞赛地图、学生资助与职业实践 | guide.html?g=contest / biz |
| 人力资源考察科 hr | 学员发展指南（9 节） | guide.html?g=hr |
| 源石技艺应用科 arts | **已开放**。线性代数（12 课 · 12 演示 · 33 题 · 10 任务，Python + NumPy）；后续：高等数学、概率论与数理统计、离散数学 | linalg.html |
| 防卫科 def | **已开放**（status: open）。合法边界与授权测试须知（9 篇，含情景判断小部件）；后续计划：Web 安全基础（靶场）→ 密码学入门 → 逆向与二进制 → CTF 入门 | guide.html?g=law（COURSES.lawguide） |
| 其他 | 首页：三维档案（index.html + home.js + archive3d/，源码 tools/archive3d/）与 2D 简化版（hub.html + hub.js）；危机合约隐藏系统（contract.html） | |

- **不要改已有科室名**，可以新增科室。
- MAJORS（专业路线）也在 ikt-sections.js 里，新增课程后要把它加进对应科室的 `courses` 和专业路线。
- **路线步骤的 `course` 按位置对应 `items`**：items 是 ['高等数学', '线性代数'] 时要写 `course: [null, 'linalg']`，只写 'linalg' 会挂到第一个条目上。
- 页面识别正则：ikt-sections.js 一处、ui-fx.js 两处（boot.js 自 v8.0 起改成按 COURSES 的 href 自动识别，不用再改），现在是 `(algo|c51|stm32|pcb|clang|python|web|linalg…)`，新课程页四处都要加。
- 新增指南时：guide.js 的 TAG 表、guide.html 的 `<script>` 都要加。
- 新增课程或计划条目后，首页三维档案阵列会自动更新（运行时读 ikt-sections.js），但每列必须正好 8 份，见第 26 节。

## 3. 课程引擎（C51 / STM32 / C / Python / 前端共用）

- `mcu.js` + `mcu.css`：读取 `window.MCU`（内容）、`window.MCU_DEMOS`（实验台演示）、`window.MCU_HERO`（首页小动画）。
- 学习进度存在 localStorage：`ikt-<课程id>-v1`。
- 代码高亮 `hl(src, lang)` 支持 C、C++、Python、JS、HTML、CSS、Shell。
- 课文 rich 文本支持：`` `代码` ``、`**加粗**`、`- 列表`、三反引号代码块、行首 `【标题】`。
- 深链：`<id>.html#learn-N` 直接打开第 N+1 课（打开后地址栏改回 `#learn`）。algo 的 C++ 先修卡片用它链到 `clang.html#learn-11`。
- 首页“开发环境/引脚”表：c51、stm32 以外的课程加了 `pin-cards` 类，手机（≤640px）上显示为卡片。

### 3.1 写课程内容

源文件：`tools/mcu/<id>-0.txt … <id>-N.txt`，按文件名顺序拼接。块格式：

```
=== meta        name / tag / lang / unit: 名称 | 颜色 / word: 键 | 值
=== board       title / note / spec: 键|值 / pin: 三列 / ::intro
=== lesson key  title / short / unit / q / aim / concept: 词 | 解释 / think: 问 | 答 / pit: / lab: / quiz: 题 | 选项;;选项 | 正确下标 | 解释 / ::body（## 小标题，@code key 插入代码）
=== code key    t / file / lang / kind / task: / after: / src:
=== gloss       每行 词 | 解释
=== quiz        每行 lessonkey | 题 | 选项;;选项 | 下标 | 解释
=== task id     s（对应课 key）/ t / lv / lang / check / ::req / ::hint / ::src
```

**坑**：用 `|` 分隔的字段（concept、think、quiz、gloss）里**不能出现 `||`**，会被错误切分。

### 3.2 构建与生成页面

```
cd site/tools/mcu
node build.js <id>          # 生成 site/<id>-content.js，并把所有代码导出到 out/<id>/ 供测试
python3 mkcourse.py <id>    # 用 COURSES 字典里的配置生成 site/<id>.html
```

- mkcourse.py 现有配置：clang、python、web、linalg。新课程照抄一份改字段。
- C51 / STM32 的页面是旧脚本 mkpage.py 生成的。

### 3.3 写实验台演示（<id>-demos.js）

每个演示：`{ id, stage(第几课, 从0起), tab, title, cfg, ctl, prob{d,look}, lang?, code(c)→行数组, build(c)→帧数组{line, note, …}, vars(f,c)→[[名,值]], doc{名:用途}, fig{title, hint, draw(f)→SVG} }`

- **vars 里出现的每个名字都必须在 doc 里有解释**（测试会检查）。
- ctl 类型：滑块（min/max）、`type:'toggle'`、`type:'select'` + opts、`type:'text'`。
- SVG 里不能出现负的宽高（浏览器会报错）。
- 可用 CSS 类：`.cbox`（加 hot / new / ok / dead）、`.cval`（sm）、`.caddr`、`.cname`、`.carrow`、`.cbar`、`.cterm` 系列、`.fl`、`.fbest`。
- 参考写法：clang-demos.js、python-demos.js、web-demos.js。

## 4. 指南系统（guide.html?g=<gid>）

- guide.js + guide.css；内容在 guides-content.js（hr、biz）、guides-contest.js（contest，含 IKT_CONTEST 数据表和路线）、guides-ai.js（ai1、ai2、ai3）、guides-def.js（law，含 IKT_LAWCASES 情景题）。
- 小部件：一节写 `widget: '名字'`，在 guide.js 的 WIDGETS 里实现。现有 contest-table、contest-route、law-judge（情景判断：可以 / 先确认授权 / 不可以，不存进度）。
- 指南在 ikt-sections.js 的 COURSES 里登记，带 `guide: gid`。
- rich 文本：`【小标题】`、`**加粗**`、`` `代码` ``、`- 列表`、`> 提示`、三反引号代码块（带复制按钮）、`[文字](https://…)` 外链、`[文字](xxx.html)` 站内链接。
- 阅读进度：localStorage `ikt-guide-v1`。

## 5. 隐藏系统与存档

- 危机合约：contract.html / contract.js / contract-data.js；源和构建在 tools/cc。
- 权限码：结构科 `RL-STR-7Q19-KDTR`，工程科 `RL-ENG-C51F-32HL`。资格审查答案：13 和 999。
- 存档码（IKT1: 开头）：导出所有 `ikt-` 开头的 localStorage 键，新课程进度自动包含。

## 6. 测试（tools/test/，需要 playwright + chrome）

```
python3 tools/test/mcu-shot.py <id> [截图项,…]   # 课程：12 课正文、全部演示、练习页，三种宽度，报错与溢出检查
python3 tools/test/hub-shot.py <page>           # 任意页面三种宽度的溢出和报错
python3 tools/test/g2.py                        # 全部指南（含 law 和情景判断点击）
python3 tools/test/cc-test.py                   # 危机合约
python3 tools/test/door.py                      # 存档码 / 入口
node tools/test/demo-check-web.js               # 演示逻辑：所有参数组合、doc 完整性、负尺寸
node tools/test/demo-check-linalg.js            # 线代演示：所有参数组合、行号、doc、NaN、负尺寸，并打印关键数值
python3 tools/test/wtest.py                     # 前端示例在浏览器里的交互测试
```

- mcu-shot.py 的截图存到 /home/claude/shots/mcu/，hub-shot 存到 /home/claude/shots/hub/，目录要先建好。
- 课程代码测试：`node build.js <id>` 之后，在 out/<id>/ 里用 gcc / python3 / node / 浏览器逐个运行，对照课文里写的输出。

## 7. 发布流程

1. `get_artifact` 确认 read 仍是 `owner`，拿到当前 version。
2. `list_files`，用 sha256 对比本地文件，只上传变化和新增的文件。
3. `publish_files`（patch 模式，base_version = 当前版本）。不要上传 tools/、knowledge.html、output-check.svg、courses/。
4. 打包：网站包排除 tools/；源文件包含 tools/mcu、tools/cc、tools/test、本文件，排除 out/ 和二进制。

## 8. 用户定下的硬性要求

- 保持现有配色和视觉风格。
- 内容原创，不照搬参考网站；剧情设定只做概括转述。
- 保留鹰角（Hypergryph）免责声明；logo 是重绘，不是官方原图，要说明。
- 网安内容强调合法、仅在授权环境练习；爬虫强调合规（robots、限速、不碰个人信息、不绕过反爬，提及个保法和刑法风险）。
- API Key 永远不写进前端代码。
- 如实说明测试范围：代码只在本地测过，没在 OJ 或开发板上验证；联网代码没运行就写明没运行。
- 竞赛评级是主观参考，提醒以本校认定文件为准。
- 用中文回复；用到网上查到的事实要给出处。
- 用户做的东西是给大类招生后的工科新生（自动化 / 计科 / 网安）用的。

## 9. 待办与可选项

- 源石技艺应用科下一门：离散数学（三个专业都用，计科、网安尤其需要；演示可做真值表、集合运算、关系矩阵、图的遍历）或高等数学。照 linalg 的做法：tools/mcu/<id>-0~4.txt + <id>-demos.js + mkcourse.py 配置 + 四处正则 + arts.courses + 三个专业路线里 arts 步骤的 course 改成数组。
- 线代课里的数学符号用 Unicode 纯文本（xᵀ、λ、A⁻¹、√），没有引入公式渲染库；如果以后做高数，积分、极限写成纯文本会吃力，届时再考虑 KaTeX（需走 cdnjs，注意 artifact 的 CSP 只允许列表里的 CDN）。
- 线代演示的坐标平面 SVG 宽 440，手机上在图框内横向滚动（和其他课程的宽图一致），可以考虑以后改成按容器宽度缩放。
- 防卫科下一份：Web 安全基础（靶场），见 v11 的说明。
- 合法边界指南里的法条是 2026-11 查的，法律或司法解释修改后要同步更新。

## 10. v11 改动记录

- 新增 guides-def.js；改 guide.js（TAG、law-judge 小部件）、guide.css、guide.html、boot.js、ikt-sections.js（lawguide、def 开放、sec 路线挂链接）、guides-content.js（biz 的漏洞赏金一节链到新指南）。
- algo.js / algo.css：C/C++ 语法速成卡片底部加提示，链到 C 语言第 12 课。
- mcu.js / mcu.css：`#learn-N` 深链；软件类课程首页表格在手机上卡片化。
- 测试：g2、hub-shot（index / algo / guide / contract）、door、cc-test、mcu-shot（web / clang / python / c51 / stm32）全部无报错、无溢出。

## 11. v12 改动记录

- 新增线性代数课程：tools/mcu/linalg-0~4.txt → linalg-content.js；linalg-demos.js（12 个演示，自带分数运算 fr()、坐标平面 plane()、矩阵表 mat() 三个工具函数）；linalg.html；mkcourse.py 加 linalg 配置；mcu.css 末尾加了线代演示的样式（.lv1/.lv2/.lpoly/.leig 等）。
- 课文 13 段代码、10 个任务的参考代码都在 Python 3.11 + NumPy 2.5 上运行过，输出与课文一致；例题数字用 NumPy 独立核对。写课文时手算错过一次行列式（−13，实际 −9），是程序核对发现的。
- ikt-sections.js：COURSES.linalg、arts 开放、三个专业路线 arts 步骤挂 linalg；ui-fx.js、boot.js 正则。
- 顺手修复：python-0.txt “布尔运算”术语里的 `||` 被字段分隔符截断（v10 起就有），改成“两条竖线”，重新生成 python-content.js。已扫描全部课程源文件，没有其他同类问题。
- 测试：mcu-shot（linalg、python）、demo-check-linalg（2144 帧）、demo-check-python、hub-shot（index、linalg）、g2、door、cc-test 全部无报错、无溢出。

## 12. v6.1 修正

- 首页选了专业后，不在该专业路线上的科室会被调暗。原来调暗后和“筹建中”几乎一样（用户反馈“防卫科还是灰的”：自动化路线不经过防卫科）。现在已开放的科室只淡到 0.62（地图）/ 0.72（卡片），保留实心彩色圆点；图例在选了专业时多一条“已开放，但不在你选的专业路线上”。改动在 hub.css、hub.js。
- 修正 v12 引入的路线错位：三个专业数学步骤的 course 改成 [null, 'linalg']。

## 13. v6.2：不再按专业调暗（用户要求）

- 用户决定：选专业后**不调暗**任何科室，开放的科室一律保持亮色；专业归属看各科室卡片上的专业标签。hub.css 只保留路线上科室的高亮描边（地图节点黄色描边、卡片边框用科室色），v6.1 加的图例条目已删除。以后不要再加按专业变暗的效果。
- 筹建中科室（能量科、生态科）仍然是空心灰圆点，这是状态，不受专业影响。

## 14. v6.3：选专业后的高亮方式（用户要求）

- 选专业时 hub.js 在 body 上设 `data-major`（auto / cs / sec），清除时移除。
- 本专业标签实心：`body[data-major=xx] .mj-xx` 填充专业色、白字（hub.css 末尾）。
- 路线上的科室：卡片边框 `dv-pulse` 动画（3.2 s，细描边 ↔ 3px 科室色描边 + 光晕）；地图节点 `.dot` 描边透明度同步呼吸（`mn-pulse`）。不在路线上的科室不做任何变化（见第 13 节，不调暗）。
- 系统开启“减少动态效果”时不播放动画，改成静态 2px 科室色描边。

## 15. v6.4

- 路线高亮加强（用户觉得 v6.3 不明显）：周期 2.4 s，描边 2px ↔ 5px + 11px 淡色外圈 + 投影；卡片顶部用 `.dv.hl:after` 挂科室色“你的专业路线”标签（`:before` 已被顶部色条占用，别改它）；地图节点描边宽 2.5 ↔ 6。
- 商务科指南 biz 改名：「竞赛与搞钱路径」→「学生资助与职业实践」，英文 STUDENT FUNDING & CAREER；小标题“实习：最稳的‘搞钱 + 成长’”改为“实习：收入与成长兼得”。全站已无“搞钱”字样，以后文案保持正式用语。gid 仍是 biz，存档进度不受影响。

## 16. GitHub 同步

- 仓库：**IKT-DEF/IKT_RLStudy**（公开，原名 ikt.github.io，旧名字会自动跳转，但推送权限挂在新名字上）。本地克隆放在 `/home/claude/ikt_rlstudy`。新会话里先用 add_repo 接上 `IKT-DEF/IKT_RLStudy`（access: push），按它给的命令克隆到这个路径。
- **用户决定（2026-11-27 21:52）：仓库放完整内容**，包括原课件 materials/、危机合约源文件 tools/cc/、含明文权限码的测试脚本、交接说明里的权限码、courses/、knowledge.html、output-check.svg。用户已了解这些内容公开后的影响（课件版权、合约剧透、邮箱可见）。
- **一步同步**：`tools/sync-github.sh "提交说明"`。先拉取远端最新，再调 `tools/export-public.sh` 用完整版整体替换仓库（保留 .git，只排除 tools/mcu/out、__pycache__ 和这两个脚本本身），README.md 来自 `tools/PUBLIC_README.md`；有变化才提交推送，提交身份用仓库原有的 IKT-DEF。
- courses/、knowledge.html、output-check.svg、materials/ikt.txt（空文件）原本只在 GitHub 仓库里，已从提交 49c6f11 找回并放进完整版 /home/claude/site，所以现在网站包里也有它们。**发布到 artifact 时仍按第 7 节，不要上传 tools/、knowledge.html、output-check.svg、courses/**。
- 历史：9254a4d 曾按“公开但去敏”删除过上面这些文件，1730915、c07f880、e2aa8f9 已全部恢复；相对用户最初上传的 49c6f11，没有任何文件缺失。

## 17. v6.5：线性代数改版（用户要求，2026-11-27）

- **用户决定**：Python 和线代不混着讲。前 12 课只讲数学（几何图像 + 一步一步的手算例题，课文里不出现代码）；最后一个单元“用 Python 做线性代数”（第 13–16 课）再讲编程。概念要讲清楚；Python 知识要么就地讲清，要么链接到 Python 课对应章节，并且能方便地回来。
- 源文件：`tools/mcu/linalg-0..3.txt` 是第 1–12 课；`linalg-4.txt` 是第 13–16 课（lapy Python 预备、lanp NumPy 一页通、laalg1 消元写成程序、laalg2 特征值写成程序），原来各课的代码块都挂在这里，另加 lapyfrac、lanpall 两段；`linalg-5.txt` 是术语、题库、编程任务（任务全部挂在第 13–16 课）。
- 参考视频：B 站 UP 主漫士沉思录《无痛线代》8 期。转述笔记在 `tools/notes/manshi-linalg.md`（只写思路和核算过的数字，不是逐字稿）。各课 `video:` 行注明“参考了它的思路”；第 7 期 SVD 作为第 12 课的拓展视频，**以后可以做成拓展课**。页面 notice 里有署名说明。读字幕的方法：用户在内置浏览器登录 B 站后，在 bilibili 页面调 `/x/player/wbi/v2` 取 `ai-zh` 字幕；不要碰用户账号密码。
- 引擎（mcu.js）新增：
  - 课文链接 `[文字](https://…)` 新窗口打开；`[文字](python.html#learn-3)` 是站内跨课链接（class xlink，带 ↗）。点击时把来源存进 sessionStorage `ikt-back`，目标页底部出现“← 回到 …”提示条（2 小时内有效，× 可关）。同一页内的链接（如 linalg.html#learn-14）直接切课并当场显示提示条。
  - 课文里连续的 `| a | b |` 行渲染成表格（class rt）。
  - 演示可以设 `lang: 'math'`：代码栏显示计算步骤（不高亮、用正文字体，#lab-code.math）。线代 12 个演示都已改成计算步骤，帧的 line 下标没变。
- mkcourse.py：新增可选配置 `code_key`、`vars_h`，替换实验台右栏图例和“变量现在的值”标题（线代用“这一步做了几次 / 现在的数值”）。
- 测试：`node build.js linalg` 会检查；15 段代码的输出已逐段和课文核对（脚本思路：从 linalg-content.js 取 src 运行，和 after 里的 ``` 块 diff）；mcu-shot linalg / python、hub-shot、跨课链接往返均通过。

## 18. v6.6：线性代数公式统一用 LaTeX（用户要求）

- 引擎：课程 meta 写 `math: on`（linalg-0.txt 已写）时，`$…$` 是行内公式，单独成段的 `$$…$$` 是行间公式，用本地的 KaTeX 0.16 渲染（`vendor/katex/`，只保留 woff2 字体，许可证 LICENSE.txt）。mkcourse 配置 `math=True` 时页面才加载 KaTeX。其他课程不受影响（`$` 照常显示）。
- 能用公式的地方：课文、标题、问题、目标、lab、概念、思考、常见坑、小测题干和选项、题库、术语、任务说明、代码块的 task/after 段、实验台的步骤栏 / 说明 / 变量名和值 / 变量说明、路线页“你需要准备的”。代码块 src 和 ``` 里的程序输出保持原样。
- 写法约定：向量 $u$、分量 $u_1$；转置 $A^{\mathrm T}$；逆 $A^{-1}$；行变换 $r_2-3r_1$；矩阵用 bmatrix，行列式 vmatrix，增广矩阵用 `\left[\begin{array}{rrr|r}…\end{array}\right]`。**字段用 `|` 分隔的地方（concept、think、quiz、题库、术语）公式里不能出现 `|`**，用 `\mid`、`\vert`、`\lvert…\rvert`。粗体 `**…**` 可以包住公式。课文里连续的 `| a | b |` 行是表格，单元格里也能写公式。
- 演示里的辅助函数：`M$(t)` 包成 `$t$`，`ng` 给负数加括号，`ft`/`fp` 把分数写成 `\tfrac`。
- 检查脚本：`node tools/test/tex-check.js`（所有公式在 KaTeX 严格模式下能渲染，演示遍历每个选项，目前 4754 个公式 0 错）；`node tools/test/tex-leftover.js`（列出还没写成 LaTeX 的符号，剩下的 8 处是程序输出和代码名，有意保留）。
- `tools/mcu/splice.py 源文件 新块文件`：按 `=== ` 块替换源文件（code 块只换 task/after）。这次改写用的就是它，旧文件备份在 /tmp，不在包里。

## 19. v6.7：线代讲解动画（manimgl）+ 全站公式改 LaTeX（用户要求）

**动画**
- 用户要求用 3Blue1Brown 本人的 manimgl（https://github.com/3b1b/manim）做，不用社区版。源码 `tools/anim/gl.py`，15 个场景；渲染 `tools/anim/render_all.sh`（需要 `pip install manimgl`、xvfb、ffmpeg、texlive；无显示器环境用 `xvfb-run -a manimgl gl.py 场景 -w -m`）。输出再用 ffmpeg 压成 H.264（crf 26、faststart、无音轨），55% 处截一帧做封面 jpg，放在 `anim/linalg/`，共约 10 MB。
- 中文字体用 Droid Sans Fallback：Noto Sans CJK 的个别字形（v、？）在 manimgl 里填充有毛刺。
- 线性变换场景是手写的 LinBase（用当前矩阵 Mt 重算网格和向量），因为 manimgl 新版没有 LinearTransformationScene；点要用 `self.pt()`（跟着位置走），不能把 Dot 直接做矩阵变换，奇异矩阵会把圆点压成看不见的线。
- 课文里写 `![说明](anim/linalg/场景名.mp4)` 单独成段，就会嵌入视频（同名 .jpg 是封面），说明文字可以写公式。已放在第 1–12 课合适的位置（第 10、11、12 课各两段）。

**公式**
- MCU 引擎课程（C51、STM32、C 语言、Python、前端、线代）meta 都写了 `math: on`，页面加载 KaTeX；课文里的计算式手工改成了 LaTeX（`tools/mcu/tex_other.py` 是改写记录），演示说明里的算式用 `M$()` 拼。
- 不走 mcu.js 的页面（算法、危机合约、PCB、指南）加载 `ikt-math.js`：自动把页面文字里的 `$…$` 用 KaTeX 排版（跳过 pre / code / SVG），用 MutationObserver 跟随动态内容。
- 这些页面的数据用 `tools/tex-auto.js` 的 `texify()` 自动包公式（复杂度、数据范围、带单位的算式；大写缩写如 PSC、VDD 用正体）：`node tools/tex-apply.js` 处理 algo-content / core-data / pages-guide / handbook-content；危机合约在 `tools/cc/build.js` 里构建时处理；algo.js 数据区的单引号字符串已处理过一次。
- mcu.js：反引号里的 `$` 不当公式（行内代码优先）；`【小标题】` 里也能写公式。
- 检查：`node tools/test/tex-check.js 课程名`、`node tools/test/tex-check-data.js`、`node tools/test/tex-check-algo.js`（KaTeX 严格渲染，全部 0 错）；`python3 tools/test/tex-pages.py`（打开各页面逐课检查：没有残留未渲染的 `$…$`，无脚本错误）。
- 没改的：程序代码和程序输出；实验台 SVG 图里的文字标签；算法课实验台（algo-demos.js）的动态说明，仍是 Unicode 写法（字符串是拼出来的片段，自动转换容易拼坏，以后可以手工改）。

## 20. v7.0：PCB 课程全部重做（用户要求，2026-11-28）

用户要求：PCB 模块学习流程大改，排版和算法 / C51 一致；从 PPT 和课程资料提取内容、重写文字讲解并配动画，在 Expert 讲解的基础上把没讲透的概念讲透；实验台全部换新；PPT 不放进学习流程，只留 PDF 链接。

- **结构**：PCB 改成 MCU 引擎课程（`tools/mcu/pcb-0…6.txt` → `node tools/mcu/build.js pcb` → `python3 tools/mcu/mkcourse.py pcb`），存档键 `ikt-pcb-v1`。6 个单元 28 课，按 Expert电子实验室《零基础入门 PCB 设计》（BV1At421h7Ui）P1–P29 的顺序：认识 PCB（P1–3）、元件与电路（P4–8）、PCB 的结构（P9–12）、软件上手（P13–17）、51 核心板（P18–24）、USB 拓展坞（P25–29）。每课末尾附原视频；有课件的附原课件 PDF（`materials/course-XX.pdf`，共 10 份）。
- **讲法**：每课正文有【原视频没讲透的地方】小节，补原理和算例（阻焊桥、回流与参考平面、IPC-2221 线宽、过孔载流、去耦回路电感、复位 RC、晶振负载电容、开漏上拉、LDO 热、USB 总线供电预算、差分阻抗近似公式、对内偏差换算等）。和 C51 课互链（最小系统、LED、串口、I2C）。
- **实验台**：`pcb-demos.js` 共 30 个演示（每课至少 1 个），lang 'math'，图画在浅色底上，样式在 mcu.css 末尾“PCB 实验台”一段。检查脚本 `node tools/test/demo-check-pcb.js`：枚举全部参数组合（约 14 万帧），检查行号、NaN、doc 完整性和每个公式能否被 KaTeX 渲染。MOS 管、上拉灌电流、Hub 自身电流等参数是教学示例，页面上已注明。
- **动画**：`tools/anim/pcb.py`（manimgl）两个场景：ViaCross（第 2 课，过孔立交，最后切开看剖面）、ReturnPath（第 10 课，四层板回流与地平面上的缝）。输出在 `anim/pcb/`。
- **题库与练习**：41 个名词、51 道题（含数值题）、11 个设计练习（参考答案用 lang: math 文本）。
- **引擎改动**：lesson 新增 `pdf: 作者 | 标题 | materials/xxx.pdf | 说明`，build.js 会检查文件存在；meta 的 word 新增 thinkH（思考过程副标题）、ansH（练习答案标题）、videoH（视频区标题）；mkcourse 新增 prac_btn / prac_h / prac_p；单元颜色新增 moss。
- **删掉的**：旧 PCB 页面用的 app.js、core-data.js、pages-guide.js、handbook-content.js、hero-orrery.js、materials/course-XX/page-N.webp、pages.json 已移到 `tools/legacy-pcb/`（不发布）；knowledge.html 改为跳转 pcb.html。`tools/tex-apply.js`、`tex-check-data.js` 里引用这些旧文件的部分已经没有意义。
- **ikt-sections.js**：pcb 改名“PCB 设计”，total 28，单位“课”，进度读 `ikt-pcb-v1`；旧的 `trace-lab-v1` 进度不再计入（存档码仍会导出它）。
- 测试：mcu-shot（3 种宽度，28 课 + 30 演示 + 练习，0 问题 0 报错）、tex-check pcb（8613 个公式 0 错）、tex-pages、hub-shot、cc-test 全部通过。算例数字都由程序核对，没有实际制板验证。

## 21. v7.1：选择题选项随机打乱（用户要求，2026-12-08）

- **起因**：用户反馈“答案为什么全是第一个”。核对后属实：PCB 65 道、线代 49 道选择题的答案全在第 1 项；其他课程多在第 2 项。用户选的做法是“每次随机打乱选项”。
- **引擎**：mcu.js、algo.js 各加 `shuffled()`，课后题和练习页题库渲染时都打乱顺序。单选框的 value 仍是原下标，判分、`rec.ans` 答题记录、存档码都不受影响。每次重新渲染（切课、点筛选按钮）都会重新打乱。
- **以后出题的规矩**：选项和解析里**不要写依赖位置的话**，例如“前三项”“以上都对”“选项 A”。要写成具体内容，例如“地址没左移、没上拉、没接电源这三种情况”“这三个程序都应该继续”。“另外三项”“其余几对”“都可以”换了顺序意思不变，可以用。
- 这次改了两道：stm32-4.txt 题库 i2c 那道的解析、linalg-4.txt 第 15 课小测的第 4 个选项；重新生成了 stm32-content.js、linalg-content.js（改前先确认过重新生成与仓库一致）。
- 测试：本地服务器 + 浏览器，PCB 题库刷新 10 次（370 道）正确答案落在 4 个位置的次数为 120/70/90/90，28 课课后题 4 个位置都出现；算法页题库 400 道、学习页均已乱序；选对、选错判分正确；控制台 0 报错；tex-check linalg、stm32 0 错。C51、STM32、C、Python、前端、线代页面没有逐页打开看；mcu-shot 截图测试没跑。

## 22. v7.2 前置软件卡片（用户要求，2026-12-08）

- **起因**：用户问每个模块要不要有前置软件的使用说明和安装链接（竞赛常用 VS Code），决定“都做”。PCB 课由别的会话处理，这次没动。
- **位置**：各课第 1 课正文开头加 `## 前置软件：…` 一节（线代放在第 13 课 lapy，因为前 12 课不用电脑，原来的“安装：Python 和 NumPy”一节并进去了）。每节结构：一句话说明 → 软件列表（名称、用途、官方下载链接、适用系统）→ 【装好后怎么确认能用】→ “以官网为准，核对于 2026-12-08”。
  - C 语言（clang-0.txt）：VS Code、MinGW-w64（MSYS2）、Dev-C++、Code::Blocks；另有【VS Code 通用设置】（扩展 C/C++、Python、Live Server；编译器要另装 MinGW-w64 或 MSVC；改 PATH 后重开终端；路径不用中文）。**VS Code 的说明只写在这里**，Python、前端、线代、算法课用 `clang.html#learn-0` 链过来。
  - Python（python-0.txt）：Python 3（Windows 下载页现在有 install manager 和传统安装包两种）、VS Code + Python 扩展、PyCharm、Jupyter。
  - 前端（web-0.txt）：Chrome / Edge / Firefox、VS Code、Live Server、Node.js（第 12 课再装）。
  - C51（c51-0.txt）：Keil C51（需填表登记；评估版限 2 KB 目标代码、不支持浮点，引用官网 limits 页）、STC 下载工具（官网现名 AiCube-ISP）、CH340 驱动。
  - STM32（stm32-0.txt）：CubeMX、CubeIDE、Keil MDK-Community（非商业免费，需激活许可）、ST-Link 驱动 STSW-LINK009、CubeProgrammer。原有的“开发环境”一节保留。
  - 算法（algo-content.js）：“C/C++ 语法速成”第一步（程序的骨架与输入输出）正文最前面。**注意正文在 `ALGO_MORE.bodies[12]` 里**，algo.js 会用 bodies 覆盖 stages 里的 body，改 stages 不生效。algo-content.js 没有源文件，是用 node 解析 JSON、插入后再 `JSON.stringify` 写回（先确认过原文件 round-trip 一致）。
- **引擎**：algo.js 的 `richA()` 原来不支持链接和加粗，加了 `[文字](https://…)`（新窗口）、`[文字](xxx.html#…)`（站内）和 `**加粗**`，写法和 mcu.js 一致。mcu.js、mcu.css 没改。
- **排版**：起初用四列表格，手机宽度下“Windows”被拆成两行，改成列表（`- **名称**：用途。官方下载：链接。适用系统：…。`）。
- **链接核对**：全部用 curl 或内置浏览器打开过，确认是官方页面、内容对得上。Embarcadero 官网的 Dev-C++ 页有 Cloudflare 验证打不开，改用 Embarcadero 官方 GitHub 发布页。ST 官网“下载要登录 myST 或留邮箱”是按常见流程写的，没有实际点下载验证。
- **测试**：build.js 六门课通过；tex-check clang / python / web / c51 / stm32 / linalg 0 错，tex-check-algo 0 错；本地 http.server + 内置浏览器打开七个页面的对应课，确认小节存在、链接数和 href 正确、外链新窗口、站内链接能跳到 C 语言第 1 课并出现“回到”提示条；桌面和 375 px 手机宽度无横向溢出；控制台无报错。**没跑** mcu-shot.py / hub-shot.py 截图测试；没有真的安装这些软件验证“确认方法”的每一步。

## 23. v7.2 课件要点重绘（用户要求，2026-12-08）

- **起因**：用户反馈“原课件 PDF 链接在底下不方便读”，希望课程能脱离课件。做法：逐份对照 `materials/course-XX.pdf` 和课文，把“课件有、正文没有或没讲清”的图示用自绘 SVG 放进正文，图注都写“参考 Expert电子实验室课件重绘”。没有截图课件，文字是重新写的。`pdf:` 行全部保留，作为出处。
- **引擎（只加不改）**：
  - `mcu.js` 的 `rich()`：单独成段的 `![说明](img/xxx.svg)`（也认 png/jpg/webp）渲染成 `<figure class="pic">`，点图在新窗口打开原图；说明里可以写公式。和视频写法 `![说明](anim/xxx.mp4)` 并列。
  - `mcu.css`：`figure.pic` 样式，图最大显示 600px 宽；屏宽 ≤560px 时插图左右贴到卡片边缘，多出约 40px 宽度。
  - `tools/mcu/build.js`：检查课文里引用的插图文件是否存在。
- **插图**：`img/pcb/` 25 张 SVG，全部由 `tools/fig/pcb_figs.py` 生成（`python tools/fig/pcb_figs.py`），要改图改这个脚本再重新生成。画布 480 宽、字号不小于 13，配色沿用 PCB 实验台；下标用 `U~CE` 写法（脚本里转成 tspan）。
- **各课补了什么**（源文件 tools/mcu/pcb-1、2、4.txt 的 ::body）：
  - 第 3 课：原理图四要素（结点和“只交叉”）、R/C/L 符号、三种有极性电容的极性标记（钽电容横杠是正极，和铝电解相反）+ 钽电容字母耐压码、薄膜电容耐压码；常见电感（贴片/插件六种，补了共模电感的原理）。
  - 第 4 课：二极管符号七种（表格补“变容二极管”一行）、伏安特性曲线、LED 和 PCB 丝印的极性标记。
  - 第 5 课：三极管符号与 NPN/PNP 三层结构、输出特性曲线三个区、MOS 管剖面和符号（补了增强型/耗尽型）、常见封装。
  - 第 6 课：电源树（补“从下往上加电流”）、Buck 电路结构（功率路径和反馈）。
  - 第 8 课：灯带控制器系统框图（能量/信息两种箭头）、注释齐全的一页原理图示例。
  - 第 9 课：板面对象总览、隔热连接与直连、通孔/盲孔/埋孔、阻焊和丝印的加工顺序；补了填充/区块和铺铜的区别。
  - 第 11 课：AMS1117 符号引脚 ↔ SOT-223 焊盘、SO-8 带散热焊盘的逆时针编号。
  - 第 12 课：立创 EDA 设计流程图。
  - 第 20 课：51 核心板布局分区；补“按模块放”一段。
  - 第 21 课：去耦电容摆放顺序（对/错）、转角、3W、泪滴。
- **没补的**：第 23 课课件（course-23.pdf）只有封面，没有可补内容；第 3 课课件里的色环表属于“电阻的封装和标记”那一段，当时另一个会话在改那段，没有动，正文已有色环读法，需要的话可以再加一张色环图。课件里的实物照片、软件截图（立创 EDA 界面）没有重画。
- **测试**：`node tools/mcu/build.js pcb`（含插图存在检查）通过；`node tools/test/tex-check.js pcb` 8622 个公式 0 错；`demo-check-pcb.js`（路径临时改成本机，未提交）30 个演示 143071 帧 0 错。本地 http.server + 内置浏览器：改过的 10 课（第 3、4、5、6、8、9、11、12、20、21 课）在 1280、608、375 三种宽度下逐课切换，25 张图全部加载、图注带出处、页面无横向溢出、控制台无报错；逐张目视检查过图的文字重叠。手机宽度下图里最小的字约 9px，偏小但能认，点图可看大图。没跑 mcu-shot.py / tex-pages.py（本机没装 Playwright）；没在真机手机和深色模式下看。

## 24. v7.2 电源实战单元（2026-12-08）

PCB 课程末尾加了第 7 个单元“电源实战”（颜色 rust），新增 3 课，课号 29–31（下标 28–30）。原 28 课正文和题目没改，进度键仍是 `ikt-pcb-v1`。

- **课文**：新文件 `tools/mcu/pcb-7.txt`。
  - 第 29 课 LDO：AMS1117-3.3，5 V → 3.3 V。讲压差、结温计算、选器件五步（值 → 余量 → 关键参数 → 封装跟型号走 → 有没有货），散热片接 VOUT。
  - 第 30 课 BUCK：TPS5430，12 V → 5 V。讲占空比、电感纹波与峰值电流、0805 电感为什么不行、ENA 内部上拉可悬空、先摆输入电容和二极管。
  - 第 31 课 BOOST：LGS6302，5 V → 12 V，外加完工清单。讲开关限流决定输出能力、EN 不能悬空且分压后不超过 6 V、RG ≤ 30 kΩ、先摆输出电容和二极管、三个模块放进同一工程时的网络命名、五个找错坑。完工清单分“只画模块”和“真要做板”两版。
  - 每课都有“DRC 通过 ≠ 做对了”一节。
  - 新增：名词 15 个、题库 19 道（含数值题和找错题）、设计练习 4 个。
  - 合计：56 个名词、70 道题、15 个练习。
- **meta**：只在 `pcb-0.txt` 加了两行，一行 `unit: 电源实战 | rust`，一行 board 的 `pin:`。build.js 会把 `pcb*.txt` 全部拼起来，第二个 meta 块会覆盖单元表，所以单元必须写在 pcb-0。
- **实验台**（`pcb-demos.js` 新增 6 个演示，共 36 个）：
  - ldocu（LDO 散热铜皮与结温）
  - buckl（BUCK 电感选型与纹波）
  - loopbk / loopbst（同一工厂函数 `loopDemo`：三种摆法的开关回路面积，鞋带公式，1 mm = 8 像素）
  - boostcap（反馈电阻与最大输出电流）
  - enpin（两颗芯片的使能脚接法与电压刻度）
- **其他**：`ikt-sections.js` 里 pcb 的 total 改为 31，简介加一句。`tools/mcu/mkcourse.py` 的 pcb 配置改了 desc、intro、roadmap、notice，notice 注明候选电感参数是教学示例。重新生成了 pcb-content.js 和 pcb.html。生成 pcb.html 前先确认过：用原配置重新生成，结果与仓库里的一致。
- **数据来源**：TPS5430 中文手册（ZHCSQS8L）、LGS6302 手册（Rev.C V1.2）、AMS1117 手册译本，逐项核对过：引脚、阈值、绝对最大值、限流、外围参考值和布局建议。下面这些**没有**手册依据：
  - 0805 电感和“中号”电感的参数，是教学示例；
  - 电流按 1.5 倍留余量，是经验做法；
  - LGS6302 在 5 V 以外的输入电压下，开关限流也按 1.5 A 估；
  - BOOST 效率按 85% 估；
  - LDO 输入电容 10 µF，译本里没有明确写；
  - “基础库更便宜”，以及 AMS1117 各家仿制品之间的差异。
- **测试**：
  - `build.js pcb` 通过。
  - `tex-check pcb`：10869 个公式，0 错。
  - `demo-check-pcb`：36 个演示，150318 帧，0 错。用的是路径改成本地的临时副本，没有提交。
  - 本地 http.server 加浏览器：
    - 新 3 课的课文、表格、公式都正常，没有残留 `$`，没有 katex-error；
    - 6 个演示逐个调参看过图；
    - 练习页能按课筛选，数值题能判对；
    - 手机宽度 375 下课文页没有横向溢出，实验台的图在自己的框里横向滚动；
    - 控制台 0 报错。
  - 没跑：`mcu-shot.py`、`hub-shot.py`、`tex-pages.py`、`cc-test.py`。也没有实际制板。
- **合并注意**：
  - 新课下标 28–30 的前提是其他分支没有在前面插课。插了的话，pcb-demos.js 里这 6 个演示的 stage 要跟着改。练习的 `s:` 用的是课的 key，不受影响。
  - pcb-content.js、pcb.html、mkcourse.py 是生成物或共享配置，合并时如有冲突，重新运行构建即可。

## 25. v7.2 其余几处小改（用户要求，2026-12-08）

这一轮按用户的“网站问题总结”文档分给几个会话并行做，22–24 节以外的改动记在这里。

- **第 1 课小测**（pcb-0.txt）：原来考 DRC，但第 1 课没讲过 DRC。改成“软件检查全部通过后，哪种错误还可能留在设计里”（正确答案是限流电阻取错值）。原来的 DRC 题移到第 12 课题库（pcb-6.txt，`flow` 一组）。
- **第 1 课“开始之前：先把软件装好”**（pcb-0.txt）：放在 `::body` 最前面。内容有三个官方入口（网页版、客户端下载页、官方用户指南），五步最小上手流程（注册 → 选工作区 → 新建工程 → 放电阻并保存 → 关掉再打开），然后链到第 13 课。board 的“软件”一行也同步改了。这和第 13 课的“环境检查”有意重复：第 1 课只求先跑通，第 13 课再系统讲。
- **第 3 课电阻封装**（pcb-1.txt“电阻的封装和标记”一节）：
  - 补了英制和公制代码的读法，以及两套撞名的问题：公制 0603 实际是英制 0201。
  - 加了 0402–2512 的尺寸和功率表，数值取自厚声 V.11 手册，额定功率按 70 °C 以下。
  - 补了选封装的三条做法。
  - 题库 `rlc` 组加了 2 道题。
- **视频时间点可点**（mcu.js 的 `vcard`、mcu.css 的 `.res-v`）：
  - 卡片的说明里出现 `mm:ss` 或 `h:mm:ss` 时，每个时间点单独做成链接，地址是同一个视频、同一个分 P，加上 `&t=秒`。这时卡片外层改成 `div`，标题一块仍然整体可点。
  - 只对 bilibili.com/video 生效，没有时间点的卡片保持原样。
  - 第 13–16 课（pcb-3.txt）正文加了 14 处“看视频 mm:ss”链接。
  - 以后写视频说明时，`数字:两位数字` 会被当成时间点，比例写法要避开，例如“1:10”要改写。
- **合并**：六个分支依次合并进 main。`pcb-content.js` 有冲突，用 `build.js pcb` 重新生成；本文件三个 v7.2 小节原来都编号 22，合并时改成 22–24，再加上本节。
- **合并后的测试**：
  - `build.js pcb` 生成 31 课。
  - `tex-check pcb`：10926 个公式，0 错。
  - `demo-check-pcb`：36 个演示、150318 帧，0 错（用的是改过路径的临时副本）。
  - 其余六门课重新生成后，和各分支里的内容一致（只差换行符），tex-check 都是 0 错。
  - 本地服务器加浏览器，逐课打开 PCB 31 课：25 张插图都能加载，时间点链接都在，没有 katex-error 和残留的 `$`，控制台没有报错。375 px 宽度抽查了 9 课，没有横向溢出。
  - 没跑 mcu-shot.py、hub-shot.py、tex-pages.py、cc-test.py。算法、C51、STM32 等页面，合并后没有在浏览器里逐页看。

## 26. v8.0：首页改成三维档案终端（用户要求，2026-12-12）

用户觉得原来的首页和开场“太 low”，要求直接借用开源项目 [LBEILC / RhineLabUI](https://github.com/LBEILC/RhineLabUI)（复刻《明日方舟》「莱茵生命：访问」PV 的三维档案终端，MIT 许可），并把页面切换也做成档案式。用户选的方案：首页用 3D 档案阵列；首页里的浏览和页面跳转都用档案式；手机端让用户自己选 3D 还是简化版。另：本站已不再参加 AIGC 大赛。

**文件**
- `index.html`：三维首页。`<head>` 里的小脚本决定模式：`localStorage.ikt-home-mode` 为 `2d`，或者没选过且是手机（屏幕短边 < 700、或触屏且宽度 < 1024）、或不支持 WebGL2 时，`location.replace('hub.html')`。`?mode=3d` 强制三维并记住。
- `hub.html`：原来的 2D 首页（从 index.html 改名，内容不变），加了“3D 档案界面”按钮；`?embed=1` 时去掉页头页脚，给三维首页的面板用；`?file=课程` 时滚到该课程的科室卡片；`#route=auto|cs|sec` 预选专业。
- `home.js` / `home.css`：三维首页外壳，提供 `window.IKT_HOME`：`openPanel('#archive')` 用档案式面板（iframe 载入 `hub.html?embed=1#…`）打开 2D 首页的某一节；`go(href)` 带过渡跳转；`setMode('2d'|'3d')`。`index.html#archive`、`#route`、`#divisions`、`#about`、`#sec-xx` 进入时直接打开对应面板。
- `archive3d/`：**构建产物，不要手改**。`app.js`（约 900 KB）、`app.css`、`assets/*.json`（两个模型，约 4.5 MB 每个；见下方“模型格式”）、`audio/*.ogg`（原创配乐）、`LICENSE`（原项目 MIT 声明，必须保留）、`NOTICE.txt`。
- `tools/archive3d/`：源码（原项目提交 12cc5e4 的 src 加本站改动）。改完在该目录 `npm ci`（第一次）、`npm run build`，输出覆盖 `archive3d/`。`node_modules/` 已加进 .gitignore。
- `boot.js` / `boot.css`：**整个换掉**。旧的开场动画删除，现在是全站共用的档案式页面切换 `window.IKT_TRANSIT`：离开时档案标签升起、橙色解密线扫过；到达时标签由磨砂变清晰，再斜切退场。直接打开课程页时，每个会话播放一次到达动画，代替原来的开场。sessionStorage 键：`ikt-transit`（跳转时写入标签）、`ikt-transit-seen`。
- `ui-fx.js`：`go()` 改走 `IKT_TRANSIT`；链接拦截改成按 COURSES 的 href 匹配（指南链接也有过渡）；从课程页回首页时地址带 `?file=课程键`，三维首页会让这份档案“转正、下降归位”；`?embed=1` 时不放背景音乐。
- `ikt-sections.js`：`#viewport` 里的 footer 不再追加免责声明（会撑坏三维界面的页脚）。三维首页的免责声明放在入口画面底部和“总辖档案 · 关于本站”这份档案里。

**模型格式**：claude.ai 预览页不提供 `.glb` 文件，所以原始模型放在 `tools/archive3d/models/*.glb`，构建时由 `scripts/glb-to-json.mjs` 转成标准 glTF JSON（缓冲区 base64 内嵌）输出到 `archive3d/assets/*.json`。页面由 `src/model-json.ts` 读取，在内存里拼回 GLB 再 `GLTFLoader.parse`（不用 data: 地址去请求，免得被预览页的内容安全策略拦）。GitHub 和预览页用同一份文件。体积比 glb 大约三分之一。

**阵列数据（tools/archive3d/src/data.ts）**
- 运行时从 `window.IKT_SEC` 生成 40 份档案。原项目的阵列逻辑写死 5 列 × 8 份，所以每列必须正好 8 份：先放已开放的课程/指南，再按科室轮流放“筹建中”的计划条目，多的截掉，不够会在控制台报错。
- 五列：结构研究（结构科 + 生态科）、工程研究（工程科 + 能量科）、**总辖档案**（中间列：科室总览、三条专业路线、学员档案、存档码、危机合约、关于本站）、数理与防卫（源石技艺 + 防卫科）、支援指南（科学考察、商务、人力资源）。
- 记录顺序让总辖档案排最前，所以开场后默认选中中间列第一份（和原片一致）。编号 X-001…X-040 按这个顺序排，**课程增删会改变编号**，收藏（`ikt-3d-saved`）按编号存，可能指错，影响不大。
- 档案详情：课程/指南显示进度条和“ENTER COURSE / 开始学习·继续学习·复习”；筹建中显示锁定；总辖档案的按钮是“OPEN PANEL”，打开对应的 2D 面板。档案盒正面标签画的是课程英文名、科室和类型（scene.ts `drawLabel`）。

**没有搬、或换掉的东西（许可原因）**
- 原 PV 的三个 38 ms 打字音采样（原项目声明不在 MIT 内）：`typing-samples.ts` 改成程序合成的键击声。
- MiSans 字体（19.7 MB，独立许可）：删除 `fonts.css`，全部改用本站已有的 Saira / Noto Sans SC / JetBrains Mono。
- Novecento 字形描边（`boot-lettering-art.json`，字体作者的许可）：删除，开场文字改成用 Saira 直接渲染（`boot-lettering.ts`）。
- PWA、离线缓存、壁纸构建脚本没有接；`wallpaper*`、`workbench*` 等源码还在，但不会被启用。
- 文字替换：开场身份名 JOYCE MOORE → LEARNER；角标 RHINE LAB / ANALYSIS OS → IKT / LEARNING OS；欢迎页 RHINE LAB.LLC. → RHINE LAB·IKT（I-KNOWLEDGE-TRACE 太长，会超出高亮条）。

**测试（如实）**
- 测了：本地 `python -m http.server` + 内置浏览器。1440×900：完整开场（入口 → 逐字输入 → Logo → 身份验证 → 扫描环 → 欢迎 → 阵列）、切列、读取 PCB 档案（解密、标签、进度）、进入课程的过渡、课程页回首页（`?file=pcb` 归位到 X-017）、三个面板（学员档案、专业路线·计科预选、Esc 关闭）、面板里点课程由外层页面跳转。768×1024 竖屏：阵列和档案详情能显示（这台机器软件渲染，解密要等几秒）。375×812：自动进简化版，没有横向溢出。algo、guide?g=law、linalg、contract、hub 页面控制台没有报错。`npx tsc` 通过。
- 没测：本机没有 Playwright，`hub-shot.py`、`mcu-shot.py`、`cc-test.py`、`door.py` 没跑（已把其中的 index 改成 hub）。真机手机、Safari、低端显卡上的 3D 性能没测；开场声音只听了代码，没有实际听。

## 27. v8.1：三维首页“课程好找”（用户要求，2026-12-12）

用户反馈 v8.0 的三维首页“不好找课程在哪里”：40 份档案里只有 15 份能进，8 门课分散在 4 列，默认停在“科室总览”，盒面只有英文名，检索按钮是英文。先让三个代理按不同思路（最小改动 / 学习者优先 / 保持沉浸感）出方案、第四个评分综合；用户选了推荐方案，外加全部四个可选项。

**阵列重排（tools/archive3d/src/data.ts）**
- 五列从左到右：学习指南 | 总辖档案 | **开放课程（中间，默认落点）** | 筹建中 · 数理与硬件 | 筹建中 · 系统与安全。每列仍正好 8 份。
- 开放课程按 `IKT_SEC.ORDER`（ikt-sections.js 新增，三维和 2D 共用）排：C 语言、Python、线性代数、算法与竞赛、前端开发、PCB、C51、STM32。编号 X-001…X-008 就是这 8 门。
- **新开第 9 门课时**：ORDER 和 COURSES 对不上、或课程不是正好 8 门，data.ts 会 throw 中文报错。到时要把“开放课程”拆成两列（编程与数学 / 硬件与工程），指南列并入别处；不要去改阵列每列 8 行的逻辑。
- 学习指南列 = 7 份指南 + 1 份筹建条目。筹建条目只放右边两列，放不下的（如数字电子技术、简历与面试等 9 条）不在阵列里，课程目录“筹建中”也看不到，2D 首页科室卡片里仍有。
- 收藏（`ikt-3d-saved`）改按档案 key 存；旧的 X-编号收藏会被丢弃，并在第一次进阵列时提示一次。

**找课入口**
- 右上角主按钮“课程目录”（橙色底边，`/` 键）。弹窗默认“开放课程”筛选，另有学习指南、自动化/计科/网安（按专业路线顺序）、首页功能、筹建中、全部档案；搜索也查简介；第三栏是进度；课程/指南行尾“进入 →”直接带过渡进课；有学习记录时顶部一行“继续学习”。
- 阵列界面：callout 下的“继续学习 · 课名 x / y →”（没学过时是“新生从这里开始 · 按专业选路线”，打开路线面板）；左侧“开放课程”快捷栏（只在桌面布局）；列名下写这一列有哪些档案；盒面标签中文为主，筹建中灰显。
- 默认落点：有 `ikt-last` 就落到那门课（包括开场放完自动打开的那份档案），否则 C 语言。开场镜头本身没改。
- 第一次进阵列 notify 一次找课提示（`ikt-3d-tip`）。
- 2D 首页（hub.html）首屏加“开放课程”直达条（8 张卡，上次学的排第一并标“继续”，原 #hh-continue 在这种情况下隐藏），手机上两列。

**测试（如实）**
- 测了（本地 http.server + 内置浏览器）：1440×900 快速进入落到 ikt-last=PCB；课程目录打开、计科筛选顺序、“进入 →”跳到 clang.html；旧收藏迁移（X-017 丢弃、clang 保留）；1280×1024 列摘要不再压到 POWERED BY；768×1024 竖屏“课程目录”有字、无横向溢出、快捷栏隐藏；375 宽 2D 直达条两列、无溢出、序号齐全；首次访问完整开场后自动打开的是 PCB 而不是 C 语言。控制台无报错，`npm run build`（含 tsc）通过。
- 审查代理发现并已修：列摘要在窄宽高比桌面撑出舞台、竖屏/小横屏“课程目录”字号被原规则置 0、窄屏目录不显示进度、开场后自动进详情再回阵列时落点跳变、手柄提示写了不存在的 / 键、2D 序号缺号。另外实测发现继续学习那一行把目录列表顶到页脚下，已修。
- 没测：真机手机/Safari；compact（小横屏）布局只看了 CSS；快捷栏半透明底在不同显卡下的观感；mcu-shot/hub-shot 等 Playwright 脚本（本机没有 Playwright）。
