# IKT 学习站（莱茵生命 · I-Knowledge-Trace）

纯静态网站（原生 HTML/CSS/JS，无框架、无构建服务器）。原先参加杭电 AIGC 大赛，现在已不再参赛。三维首页要通过本地 HTTP 服务打开（`python -m http.server`），2D 页面直接打开 html 也能看。**详细的历史决定和每一版的改动记录在 `tools/HANDOFF.md`，改东西之前先读它。**

## 回复与协作约定
- 用中文回复。
- 保持现有配色和视觉风格；新内容沿用同一套组件。
- 课程内容必须原创；引用的故事设定只做转述。保留鹰角网络（Hypergryph）免责声明，Logo 是重绘版。
- 网络安全相关内容只讲合法、授权环境下的做法。
- 前端代码里永远不要放 API key。
- 不出现“搞钱”类字眼。
- 不碰用户的 B 站账号和密码。
- 汇报测试结果要如实：说清测了什么、没测什么。

## 目录
- `index.html` + `home.js/css` + `archive3d/`：三维档案首页（构建产物，源码在 `tools/archive3d/`，基于 LBEILC/RhineLabUI，MIT，保留 `archive3d/LICENSE`）。`hub.html` + `hub.js/css`：2D 简化版首页。课程登记在 `ikt-sections.js`（名称、总课数、进度键、解锁条件），三维阵列在运行时读取它。
- `boot.js/css`：全站档案式页面切换（不再是开场动画）。
- `algo.html/js` + `algo-content.js` + `algo-demos.js`：算法课（独立引擎）。
- MCU 引擎课程：`pcb`、`c51`、`stm32`、`clang`、`python`、`web`、`linalg`。每门课由 `X.html`、`X-content.js`（生成物）、`X-demos.js`（实验台演示，手写）组成，引擎是 `mcu.js` + `mcu.css`。
- `contract.html/js` + `contract-data.js`：危机合约（源文件在 `tools/cc/`）。
- `guide.html` + `guides-*.js`：指南。
- `vendor/katex/`：本地 KaTeX（公式渲染）；`ikt-math.js` 给非 MCU 页面自动排版 `$…$`。
- `anim/`：manimgl 渲染的讲解视频（源码 `tools/anim/gl.py`、`tools/anim/pcb.py`）。
- `materials/course-XX.pdf`：PCB 原课件 PDF（Expert电子实验室）。
- `tools/legacy-pcb/`：旧版 PCB 页面的文件，已不使用，仅存档。

## 改课程内容（MCU 引擎）
课文源文件在 `tools/mcu/<课程>-N.txt`，按 `=== meta / board / lesson / code / gloss / quiz / task` 分块。注意：
- 单行字段用 `|` 分隔，公式里不能写 `|`，用 `\mid`、`\vert`、`\lvert`。
- 公式写 `$…$`；中文放进 `\text{}`。
- 课文里 `![说明](anim/xxx.mp4)` 单独成段会嵌入视频；`pdf:` 行给出原课件链接。

构建：
```bash
node tools/mcu/build.js pcb          # 生成 pcb-content.js（会做字段和链接检查）
python3 tools/mcu/mkcourse.py pcb    # 生成 pcb.html（pcb/linalg/clang/python/web 用这个）
# c51、stm32 用 tools/mcu/mkpage.py；注意它曾经把标题改坏过，跑完检查 <title>
```

## 测试（改完必须跑）
```bash
node tools/test/tex-check.js pcb         # 课文里所有公式能否被 KaTeX 渲染
node tools/test/demo-check-pcb.js        # 实验台：枚举全部参数组合，查行号、NaN、doc、公式
python3 tools/test/mcu-shot.py pcb route # 桌面/平板/手机三种宽度截图，检查溢出和脚本报错
python3 tools/test/tex-pages.py          # 各页面有没有残留未渲染的 $…$
python3 tools/test/hub-shot.py           # 首页
python3 tools/test/cc-test.py            # 危机合约
```
部分测试脚本写死了 `/home/claude/site` 路径，在别的目录运行前先把路径改成仓库根目录（或改成相对路径）。截图测试需要 Playwright + Chrome。

## 动画
manimgl（3Blue1Brown 版，不是 Manim Community）：
```bash
xvfb-run -a -s "-screen 0 1920x1080x24" manimgl tools/anim/pcb.py ViaCross -w -m -c "#14171c"
```
`-m` 是 720p（`-r`、`--fps` 参数在这个版本里有问题）。之后用 ffmpeg 压缩（libx264、crf 26、faststart、无音轨），并截一帧作为同名 `.jpg` 封面。中文字体用 Droid Sans Fallback。

## 发布
- GitHub：`IKT-DEF/IKT_RLStudy`，放完整内容。提交说明用中文。
- 另有一个只对用户本人可见的 claude.ai 预览页（Artifact，`https://claude.ai/artifact/85579c59-2265-49bc-bbeb-2945a0780d19`，必须保持私有）。Claude Code 里的 Artifact 工具也能读取和发布它，不必回 claude.ai：
  1. 先 `read` 拿当前版本，再 `list`（scope: files）看线上每个文件的 sha256。
  2. 和本地对比时注意换行符：本地 Windows 检出是 CRLF，线上是 LF，先统一成 LF 再算哈希，否则几乎所有文件都会显示“不同”。
  3. 只发布变化和新增的文件；不要上传 `tools/`、`knowledge.html`、`output-check.svg`、`courses/`（`archive3d/` 要上传，它是构建产物）。
  4. 线上比仓库新时（别的对话发布过），先把线上文件拉回仓库，对比 GitHub 后再改，别用旧文件覆盖。
  5. 发布后把同样的改动提交到 GitHub，保持两边一致。
