# -*- coding: utf-8 -*-
"""PCB 课插图（参考 Expert电子实验室课件重绘，全部为自绘示意图）。

运行：python tools/fig/pcb_figs.py   → 输出到 img/pcb/*.svg
画布统一 480 宽（显示时最大 600px），正文字号不小于 14，手机上缩到约 0.7 倍仍能看清。
配色沿用 pcb-demos.js / mcu.css 里 PCB 实验台的颜色。
"""
import os, math, re

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'img', 'pcb')
W = 480
FONT = "'PingFang SC','Microsoft YaHei','Noto Sans CJK SC','Source Han Sans SC',sans-serif"
INK, MUT, HOT, OK, TEAL = '#1d1e22', '#6d6a5e', '#c5462c', '#3f6e35', '#2f6f78'
BG, PANEL, LINE = '#fffdf6', '#f3eee0', '#d8d3c4'
CU, CUS, CUB = '#d39a4a', '#8a5a1f', '#6fb1b6'
BOARD, BOARDS, MASK, FR4, FR4S, SILK = '#2f5d4a', '#1f3f32', '#3f7a5e', '#e3d9a8', '#a8913e', '#f7f2e3'
GOLD = '#e8c34a'


def esc(s):
    s = str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    # U~CE 写下标
    return re.sub(r'~([A-Za-z0-9]+)', lambda m: '<tspan baseline-shift="sub" font-size="72%">' + m.group(1) + '</tspan>', s)


def T(x, y, s, size=15, a='middle', fill=INK, w=None, extra=''):
    fw = ' font-weight="700"' if w else ''
    return f'<text x="{x:g}" y="{y:g}" font-size="{size}" text-anchor="{a}" fill="{fill}"{fw}{extra}>{esc(s)}</text>'


def L(x1, y1, x2, y2, c=INK, w=2, extra=''):
    return f'<line x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}" stroke="{c}" stroke-width="{w}" stroke-linecap="round"{extra}/>'


def R(x, y, w, h, fill='none', stroke=INK, sw=1.6, rx=0, extra=''):
    assert w > 0 and h > 0, (x, y, w, h)
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{extra}/>'


def C(cx, cy, r, fill='none', stroke=INK, sw=1.6, extra=''):
    return f'<circle cx="{cx:g}" cy="{cy:g}" r="{r:g}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{extra}/>'


def P(d, fill='none', stroke=INK, sw=2, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"{extra}/>'


def A(x1, y1, x2, y2, c=INK, w=2):
    """带箭头的线"""
    m = {INK: 'ai', HOT: 'ah', TEAL: 'at', MUT: 'am', OK: 'ao'}[c]
    return L(x1, y1, x2, y2, c, w, f' marker-end="url(#{m})"')


def dot(x, y, r=4, c=INK):
    return C(x, y, r, c, 'none', 0)


def num(x, y, n, c=HOT):
    return C(x, y, 10, c, 'none', 0) + T(x, y + 5, n, 14, fill='#fff', w=1)


def svg(name, h, body, title):
    assert h > 0
    defs = '<defs>' + ''.join(
        f'<marker id="{i}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>'
        for i, c in (('ai', INK), ('ah', HOT), ('at', TEAL), ('am', MUT), ('ao', OK))) + '</defs>'
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {h}" width="{W * 1.25:g}" height="{h * 1.25:g}" font-family="{FONT}">'
         f'<title>{esc(title)}</title>{defs}' + R(0, 0, W, h, BG, 'none', 0) + body + '</svg>\n')
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


# ---------- 符号零件 ----------
def res_h(x, y, l=40, h=14):     # 水平电阻，x 为左端
    return R(x, y - h / 2, l, h, BG, INK, 2)


def res_v(x, y, l=40, h=14):     # 竖直电阻，y 为上端
    return R(x - h / 2, y, h, l, BG, INK, 2)


def cap_v(x, y, polar=False, g=8, plate=26):   # 竖直电容（上下两条引线），y 为中心
    s = L(x - plate / 2, y - g / 2, x + plate / 2, y - g / 2, INK, 3)
    if polar:
        s += P(f'M{x - plate / 2},{y + g / 2 + 4} Q{x},{y + g / 2 - 3} {x + plate / 2},{y + g / 2 + 4}', sw=3)
        s += T(x + plate / 2 + 8, y - 6, '+', 16, fill=HOT, w=1)
    else:
        s += L(x - plate / 2, y + g / 2, x + plate / 2, y + g / 2, INK, 3)
    return s


def cap_h(x, y, polar=False, g=8, plate=26):   # 水平电容（左右引线），x 为中心
    s = L(x - g / 2, y - plate / 2, x - g / 2, y + plate / 2, INK, 3)
    if polar:
        s += P(f'M{x + g / 2 + 4},{y - plate / 2} Q{x + g / 2 - 3},{y} {x + g / 2 + 4},{y + plate / 2}', sw=3)
        s += T(x - g / 2 - 9, y - plate / 2 + 2, '+', 16, fill=HOT, w=1)
    else:
        s += L(x + g / 2, y - plate / 2, x + g / 2, y + plate / 2, INK, 3)
    return s


def ind_h(x, y, n=4, r=7):       # 水平电感，x 为左端，宽 2rn
    d = f'M{x},{y}' + ''.join(f' a{r},{r} 0 0 1 {2 * r},0' for _ in range(n))
    return P(d, sw=2.2)


def diode(x, y, d='r', s=14, fill=BG, bar=None):   # 二极管三角，中心 (x,y)，d: r/l/u/d 指向
    if d == 'r':
        tri = f'M{x - s},{y - s} L{x + s * .7},{y} L{x - s},{y + s} Z'; bx = x + s * .7
        b = L(bx, y - s, bx, y + s, INK, 2.4) if bar is None else bar(bx, y, s)
    elif d == 'd':
        tri = f'M{x - s},{y - s} L{x + s},{y - s} L{x},{y + s * .7} Z'; by = y + s * .7
        b = L(x - s, by, x + s, by, INK, 2.4) if bar is None else bar(x, by, s)
    else:
        raise ValueError(d)
    return P(tri, fill, INK, 2) + b


def gnd(x, y):
    return L(x, y, x, y + 8) + L(x - 12, y + 8, x + 12, y + 8, INK, 2.2) + L(x - 7, y + 13, x + 7, y + 13, INK, 2) + L(x - 3, y + 18, x + 3, y + 18, INK, 2)


def ok_mark(x, y, good=True):
    if good:
        return P(f'M{x - 8},{y} L{x - 2},{y + 7} L{x + 9},{y - 8}', stroke=OK, sw=3.4)
    return L(x - 7, y - 7, x + 7, y + 7, HOT, 3.4) + L(x - 7, y + 7, x + 7, y - 7, HOT, 3.4)


# ======================= 第 3 课 =======================
def f_sch_elements():
    b = ''
    # 上方电源线
    b += T(36, 64, '3V3', 15, 'middle', TEAL, 1) + L(20, 70, 52, 70, TEAL, 2) + P('M52,62 L62,70 L52,78 Z', TEAL, TEAL, 1)
    b += L(62, 70, 110, 70) + res_h(110, 70, 50) + L(160, 70, 410, 70)
    b += T(135, 52, 'R1', 15, w=1) + T(135, 98, '330Ω', 14, fill=MUT)
    # 结点和电容
    b += dot(240, 70, 5) + L(240, 70, 240, 136) + cap_v(240, 140) + L(240, 144, 240, 210)
    b += T(270, 136, 'C1', 15, 'start', w=1) + T(270, 154, '100nF', 14, 'start', MUT)
    # LED
    b += L(410, 70, 410, 120) + diode(410, 136, 'd', 13, BG) + P('M428,128 l12,-8 M434,120 l6,0 l0,6', stroke=HOT, sw=1.6) + P('M432,140 l12,-8 M438,132 l6,0 l0,6', stroke=HOT, sw=1.6)
    b += L(410, 146, 410, 210) + T(388, 140, 'D1', 15, 'end', w=1)
    b += L(240, 210, 410, 210) + gnd(325, 210)
    # 只交叉不相连
    b += L(320, 30, 320, 110, MUT, 2, ' stroke-dasharray="0"') + T(320, 24, 'SIG', 13, fill=MUT) + T(320, 126, 'SIG', 13, fill=MUT)
    # 编号
    b += num(135, 120, '1') + L(135, 110, 135, 104, HOT, 1.4)
    b += num(86, 92, '2')
    b += num(240, 44, '3')
    b += num(344, 48, '4')
    b += num(190, 36, '5') + L(180, 40, 150, 50, HOT, 1.4)
    # 图例
    y = 252
    items = [('1', '元件符号：约定好的图形'), ('2', '连接线：把引脚连成网络'), ('3', '结点：实心圆点表示接通'),
             ('4', '只交叉、没有圆点：不相连'), ('5', '注释：位号、数值、说明')]
    for k, (n, s) in enumerate(items):
        x = 30 + (k % 2) * 228; yy = y + (k // 2) * 30
        b += num(x, yy - 5, n) + T(x + 16, yy, s, 14.5, 'start')
    svg('sch-elements', 340, b, '原理图四要素')


def f_rlc_symbols():
    b = ''
    cells = [(80, 70, '电阻', 'R'), (240, 70, '电位器（可调电阻）', 'RP'), (400, 70, '电感', 'L'),
             (160, 200, '电容（无极性）', 'C'), (320, 200, '电容（有极性）', 'C')]
    for x, y, name, tag in cells:
        b += R(x - 74, y - 52, 148, 118, PANEL, LINE, 1, 8)
        b += T(x, y + 44, name, 14, w=1) + T(x, y + 60, '位号 ' + tag, 13, fill=MUT)
    b += L(30, 70, 60, 70) + res_h(60, 70, 40) + L(100, 70, 130, 70)
    b += L(190, 70, 220, 70) + res_h(220, 70, 40) + L(260, 70, 290, 70) + L(240, 36, 240, 58) + P('M233,52 L240,62 L247,52', stroke=INK, sw=2) + T(256, 40, '滑动触点', 13, 'start', MUT)
    b += L(350, 70, 372, 70) + ind_h(372, 70, 4, 7) + L(428, 70, 450, 70)
    b += L(110, 200, 156, 200) + cap_h(160, 200) + L(164, 200, 210, 200)
    b += L(270, 200, 316, 200) + cap_h(320, 200, True) + L(326, 200, 370, 200) + T(352, 182, '−', 15, fill=MUT)
    b += T(240, 300, '有极性电容：标“+”的一端接高电位', 14, fill=HOT)
    svg('rlc-symbols', 316, b, '电阻、电容、电感的原理图符号')


def f_cap_polarity():
    b = ''
    # 插件铝电解
    x0 = 80
    b += T(x0, 28, '插件铝电解', 15, w=1)
    b += R(x0 - 26, 44, 52, 84, '#3d5f8a', '#24405f', 1.6, 8)
    b += R(x0 + 8, 44, 18, 84, '#c9d3df', '#24405f', 0, 0) + T(x0 + 17, 92, '−', 18, fill='#24405f', w=1)
    b += L(x0 - 10, 128, x0 - 10, 186, MUT, 3) + L(x0 + 12, 128, x0 + 12, 168, MUT, 3)
    b += T(x0 - 14, 202, '长脚 +', 13, 'end', fill=HOT) + T(x0 + 16, 184, '短脚 −', 13, 'start', fill=TEAL)
    b += T(x0, 226, '色带一侧是负极', 14, fill=TEAL, w=1)
    # 贴片铝电解（顶视）
    x1 = 240
    b += T(x1, 28, '贴片铝电解（顶视）', 15, w=1)
    b += R(x1 - 44, 52, 88, 88, '#e9e4d6', MUT, 1.4, 4)
    b += P(f'M{x1 + 24},52 L{x1 + 44},72 M{x1 + 24},140 L{x1 + 44},120', stroke=MUT, sw=1.4)
    b += C(x1, 96, 36, '#d7dde3', '#5e6670', 1.6)
    b += P(f'M{x1 - 36},96 A36,36 0 0 1 {x1 - 11},61.7 L{x1 - 11},130.3 A36,36 0 0 1 {x1 - 36},96 Z', '#1d1e22', 'none', 0)
    b += T(x1 - 54, 100, '−', 18, 'end', TEAL, 1) + T(x1 + 54, 100, '+', 18, 'start', HOT, 1)
    b += T(x1, 166, '黑色半月一侧是负极', 14, fill=TEAL, w=1)
    b += T(x1, 186, '底座切角的一侧是正极', 13, fill=MUT)
    # 钽电容
    x2 = 400
    b += T(x2, 28, '钽电容', 15, w=1)
    b += R(x2 - 40, 66, 80, 58, '#e8b23a', '#9a6a10', 1.6, 3)
    b += R(x2 - 40, 66, 14, 58, '#7a4a10', 'none', 0)
    b += T(x2 + 6, 101, '226V', 16, fill='#5a3a08', w=1)
    b += T(x2 - 50, 100, '+', 18, 'end', HOT, 1) + T(x2 + 50, 100, '−', 18, 'start', TEAL, 1)
    b += T(x2, 150, '横杠一侧是正极', 14, fill=HOT, w=1)
    b += T(x2, 170, '和铝电解正好相反', 13, fill=HOT)
    b += T(x2, 194, '226 = 22µF，V = 35V', 13, fill=MUT)
    b += L(20, 246, 460, 246, LINE, 1)
    b += T(240, 272, '外观标记各厂家不完全一样，焊接前以数据手册的极性图为准', 13, fill=MUT)
    svg('cap-polarity', 290, b, '电容的极性标记')


def f_inductor_types():
    b = ''
    rows = [('贴片', None, None),
            ('功率电感', '一体成型或绕线，额定电流大', 'pow'),
            ('叠层电感', '外形像贴片电阻，电流小，多用于高频滤波', 'chip'),
            ('插件', None, None),
            ('工字电感', '线绕在工字形磁芯上，电源滤波常用', 'i'),
            ('磁棒电感', '磁棒上绕粗线，大电流扼流', 'rod'),
            ('环形电感', '磁路闭合，向外漏的磁场少', 'ring'),
            ('共模电感', '两组线圈同绕一个磁环，抑制两根线上的同向干扰', 'cm')]
    y = 14
    for name, note, ic in rows:
        if note is None:
            b += R(16, y, 448, 26, PANEL, 'none', 0, 4) + T(28, y + 19, name, 15, 'start', TEAL, 1); y += 34; continue
        cx, cy = 48, y + 20
        if ic == 'pow':
            b += R(cx - 18, cy - 16, 36, 32, '#3b3b38', 'none', 0, 6) + C(cx, cy, 10, 'none', '#8a877b', 1.4) + T(cx, cy + 5, '4R7', 9, fill='#d8d3c4')
        elif ic == 'chip':
            b += R(cx - 20, cy - 8, 40, 16, '#6b6a66', 'none', 0, 2) + R(cx - 20, cy - 8, 8, 16, '#c9c4b6', 'none', 0) + R(cx + 12, cy - 8, 8, 16, '#c9c4b6', 'none', 0)
        elif ic == 'i':
            b += R(cx - 16, cy - 18, 32, 6, '#4a4a46', 'none', 0) + R(cx - 16, cy + 6, 32, 6, '#4a4a46', 'none', 0) + R(cx - 10, cy - 12, 20, 18, CU, CUS, 1)
            b += L(cx - 6, cy + 12, cx - 6, cy + 22, MUT, 2) + L(cx + 6, cy + 12, cx + 6, cy + 22, MUT, 2)
        elif ic == 'rod':
            b += R(cx - 22, cy - 5, 44, 10, '#4a4a46', 'none', 0, 3) + ''.join(L(cx - 14 + k * 5, cy - 9, cx - 14 + k * 5, cy + 9, CU, 2.4) for k in range(6))
        elif ic == 'ring':
            b += C(cx, cy, 15, 'none', '#4a4a46', 7) + ''.join(L(cx + 11 * math.cos(t), cy + 11 * math.sin(t), cx + 19 * math.cos(t), cy + 19 * math.sin(t), CU, 2) for t in [k * math.pi / 7 for k in range(14)])
        elif ic == 'cm':
            b += C(cx, cy, 15, 'none', '#4a4a46', 7)
            b += ''.join(L(cx + 11 * math.cos(t), cy + 11 * math.sin(t), cx + 19 * math.cos(t), cy + 19 * math.sin(t), CU, 2) for t in [math.pi * (0.15 + k * 0.1) for k in range(8)])
            b += ''.join(L(cx + 11 * math.cos(t), cy + 11 * math.sin(t), cx + 19 * math.cos(t), cy + 19 * math.sin(t), CUB, 2) for t in [math.pi * (1.15 + k * 0.1) for k in range(8)])
        b += T(86, y + 18, name, 15, 'start', w=1)
        # 说明可能较长，按 16 字折行
        if len(note) > 16:
            b += T(176, y + 12, note[:16], 13.5, 'start', MUT) + T(176, y + 30, note[16:], 13.5, 'start', MUT)
        else:
            b += T(176, y + 18, note, 13.5, 'start', MUT)
        y += 44
    svg('inductor-types', y + 8, b, '常见电感')


# ======================= 第 4 课（二极管） =======================
def f_diode_symbols():
    b = ''

    def zbar(x, y, s):   # 稳压管：竖线两端折角
        return P(f'M{x - 6},{y - s - 4} L{x},{y - s} L{x},{y + s} L{x + 6},{y + s + 4}', sw=2.4)

    def sbar(x, y, s):   # 肖特基：竖线两端弯钩
        return P(f'M{x + 6},{y - s + 6} L{x + 6},{y - s} L{x},{y - s} L{x},{y + s} L{x - 6},{y + s} L{x - 6},{y + s - 6}', sw=2.4)

    rows = [('普通二极管', '单向导电：整流、防反接', 'n'),
            ('肖特基二极管', '压降小（约 0.3–0.4V）、速度快', 's'),
            ('稳压（齐纳）二极管', '工作在反向击穿区，电压基本不变', 'z'),
            ('TVS 管（双向）', '平时不导通，尖峰来时钳住电压', 't'),
            ('变容二极管', '反偏电压越大，结电容越小', 'v'),
            ('发光二极管 LED', '箭头向外：发光', 'led'),
            ('光电二极管', '箭头向里：接收光', 'pd')]
    y = 16
    for name, note, k in rows:
        cy = y + 20; cx = 62
        b += L(cx - 40, cy, cx - 14, cy) + L(cx + 10, cy, cx + 40, cy)
        if k == 't':
            b += P(f'M{cx - 26},{cy - 12} L{cx - 4},{cy} L{cx - 26},{cy + 12} Z', BG) + P(f'M{cx + 22},{cy - 12} L{cx},{cy} L{cx + 22},{cy + 12} Z', BG) + L(cx - 2, cy - 13, cx - 2, cy + 13, INK, 2.4)
        else:
            bar = {'z': zbar, 's': sbar}.get(k)
            b += diode(cx, cy, 'r', 12, BG, bar)
            if k == 'v':
                b += L(cx + 16, cy - 12, cx + 16, cy + 12, INK, 2.4)
            if k == 'led':
                b += P(f'M{cx - 2},{cy - 14} l9,-10 M{cx + 2},{cy - 24} l5,0 l0,5', stroke=HOT, sw=1.6) + P(f'M{cx + 8},{cy - 14} l9,-10 M{cx + 12},{cy - 24} l5,0 l0,5', stroke=HOT, sw=1.6)
            if k == 'pd':
                b += P(f'M{cx + 7},{cy - 24} l-9,10 M{cx - 2},{cy - 19} l0,5 l5,0', stroke=TEAL, sw=1.6) + P(f'M{cx + 17},{cy - 24} l-9,10 M{cx + 8},{cy - 19} l0,5 l5,0', stroke=TEAL, sw=1.6)
        b += T(118, cy - 2, name, 15, 'start', w=1) + T(118, cy + 17, note, 13.5, 'start', MUT)
        y += 48
    b += T(240, y + 12, '三角形指向的方向 = 正向电流方向；竖线一侧是阴极', 13.5, fill=HOT)
    svg('diode-symbols', y + 26, b, '常见二极管的符号')


def f_diode_iv():
    b = ''
    ox, oy = 250, 150
    b += A(30, oy, 460, oy, INK, 1.6) + A(ox, 280, ox, 24, INK, 1.6)
    b += T(462, oy - 8, 'U', 15, 'end', w=1) + T(ox + 8, 30, 'I', 15, 'start', w=1)
    # 正向（右侧放大刻度）：门槛约 0.5V 处 x=ox+70
    pts = []
    for k in range(0, 101):
        u = k / 100 * 0.78
        i = 0.0 if u < 0.45 else (u - 0.45) ** 2 * 1150
        x = ox + u * 150; y = oy - min(i, 125)
        pts.append((x, y))
        if i > 125: break
    b += P('M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts), stroke=HOT, sw=3)
    b += L(ox + 75, oy - 4, ox + 75, oy + 4) + T(ox + 75, oy + 20, '0.5V', 13, fill=MUT)
    b += L(ox + 98, oy - 4, ox + 98, oy + 4) + T(ox + 104, oy + 34, '0.7V', 13, fill=MUT)
    # 反向（左侧压缩刻度）
    b += P(f'M{ox},{oy} L{ox - 150},{oy + 6} Q{ox - 166},{oy + 8} {ox - 172},{oy + 40} L{ox - 182},{oy + 122}', stroke=HOT, sw=3)
    b += L(ox - 170, oy - 4, ox - 170, oy + 4) + T(ox - 170, oy - 10, '击穿电压', 13, fill=MUT)
    # 区域标注
    b += R(ox, oy - 36, 70, 30, '#eef2e8', 'none', 0) + T(ox + 35, oy - 16, '死区', 14, fill=OK, w=1)
    b += T(ox + 130, 64, '正向导通', 15, 'start', HOT, 1) + T(ox + 130, 84, '电流随电压', 13, 'start', MUT) + T(ox + 130, 100, '急剧上升', 13, 'start', MUT)
    b += T(ox - 80, oy + 34, '反向截止', 15, fill=TEAL, w=1) + T(ox - 80, oy + 52, '只有微安级漏电流', 13, fill=MUT)
    b += T(ox - 196, oy + 96, '反向', 15, 'end', HOT, 1) + T(ox - 196, oy + 114, '击穿', 15, 'end', HOT, 1)
    b += T(240, 304, '横轴左右刻度不同：正向是零点几伏，反向是几十伏', 13, fill=MUT)
    svg('diode-iv', 318, b, '二极管伏安特性曲线')


def f_polarity_marks():
    b = ''
    # 上：插件 LED 侧视
    b += T(130, 26, '插件 LED（侧视）', 15, w=1)
    x = 130
    b += P(f'M{x - 30},110 L{x - 30},62 A30,30 0 0 1 {x + 30},62 L{x + 30},110 Z', '#fbe1d6', HOT, 1.6)
    b += R(x - 36, 106, 72, 8, '#fbe1d6', HOT, 1.6, 2)
    b += L(x + 36, 106, x + 36, 114, '#fbe1d6', 4)   # 切平
    b += P(f'M{x - 14},104 L{x - 14},74 L{x - 4},70', stroke=MUT, sw=2.2) + P(f'M{x + 4},104 L{x + 4},80 L{x + 18},74 L{x + 18},96 L{x + 4},96', stroke=MUT, sw=2.2, fill='#d8d3c4')
    b += L(x - 14, 114, x - 14, 196, MUT, 3) + L(x + 12, 114, x + 12, 176, MUT, 3)
    b += T(x - 20, 196, '长脚 = 阳极 +', 13, 'end', HOT) + T(x + 18, 176, '短脚 = 阴极 −', 13, 'start', TEAL)
    b += T(x + 42, 116, '边缘切平', 13, 'start', TEAL) + T(x + 30, 72, '大支架', 13, 'start', TEAL)
    b += T(x, 222, '切平一侧、内部大支架一侧是阴极', 13, fill=TEAL)
    # 右上：贴片 LED 背面
    b += T(360, 26, '贴片 LED（背面）', 15, w=1)
    b += R(318, 60, 84, 46, '#f3ecd8', MUT, 1.4, 3) + R(318, 60, 20, 46, '#c9c4b6', 'none', 0) + R(382, 60, 20, 46, '#c9c4b6', 'none', 0)
    b += P('M346,72 L346,94 L370,83 Z', OK, 'none', 0) + L(372, 70, 372, 96, OK, 3)
    b += T(360, 132, '三角形指向的一端是阴极', 13, fill=TEAL)
    b += T(360, 150, '（各厂家画法不同，以手册为准）', 13, fill=MUT)
    # 下：PCB 丝印
    b += L(20, 240, 460, 240, LINE, 1)
    b += T(240, 266, 'PCB 丝印上常见的阴极标记（K 为阴极焊盘）', 15, w=1)
    y0 = 290
    for k, (lab, kind) in enumerate([('粗线 / 双线', 'bar'), ('三角箭头', 'tri'), ('框线切角', 'chf'), ('圆点 / “−”', 'dot')]):
        cx = 66 + k * 116
        b += R(cx - 50, y0, 100, 56, BOARD, BOARDS, 1, 4)
        b += R(cx - 40, y0 + 14, 26, 28, CU, CUS, 1, 2) + R(cx + 14, y0 + 14, 26, 28, CU, CUS, 1, 2)
        b += T(cx - 27, y0 + 33, 'A', 13, fill='#5a3a08', w=1) + T(cx + 27, y0 + 33, 'K', 13, fill='#5a3a08', w=1)
        if kind == 'bar':
            b += R(cx - 46, y0 + 8, 92, 40, 'none', SILK, 1.6) + L(cx + 44, y0 + 8, cx + 44, y0 + 48, SILK, 4) + L(cx + 6, y0 + 8, cx + 6, y0 + 48, SILK, 2)
        elif kind == 'tri':
            b += P(f'M{cx - 6},{y0 + 18} L{cx - 6},{y0 + 38} L{cx + 8},{y0 + 28} Z', SILK, 'none', 0) + L(cx + 9, y0 + 18, cx + 9, y0 + 38, SILK, 2)
        elif kind == 'chf':
            b += P(f'M{cx - 46},{y0 + 8} L{cx + 34},{y0 + 8} L{cx + 46},{y0 + 20} L{cx + 46},{y0 + 36} L{cx + 34},{y0 + 48} L{cx - 46},{y0 + 48} Z', stroke=SILK, sw=1.6)
        else:
            b += C(cx + 20, y0 + 7, 3, SILK, 'none', 0) + T(cx + 34, y0 + 12, '−', 14, fill=SILK, w=1)
        b += T(cx, y0 + 76, lab, 13.5)
    b += T(240, y0 + 104, '原理图、封装、实物三处的阴极必须是同一只脚', 13.5, fill=HOT)
    svg('polarity-marks', y0 + 120, b, '二极管和 LED 的极性标记')


# ======================= 第 4 课（三极管、MOS） =======================
def f_bjt_structure():
    b = ''
    for k, (typ, lay, inward) in enumerate([('NPN', 'NPN', False), ('PNP', 'PNP', True)]):
        x = 120 + k * 240
        b += T(x, 28, typ + ' 三极管', 16, w=1)
        # 符号
        sx, sy = x - 24, 96
        b += L(sx - 46, sy, sx - 10, sy) + L(sx - 10, sy - 24, sx - 10, sy + 24, INK, 3.2)
        b += L(sx - 10, sy - 10, sx + 22, sy - 34) + L(sx + 22, sy - 34, sx + 22, sy - 50)
        if not inward:
            b += A(sx - 10, sy + 10, sx + 20, sy + 33, INK, 2) + L(sx + 22, sy + 34, sx + 22, sy + 50)
        else:
            b += A(sx + 22, sy + 34, sx - 6, sy + 13, INK, 2) + L(sx + 22, sy + 34, sx + 22, sy + 50)
        b += T(sx - 50, sy + 5, 'B', 14, 'end', w=1) + T(sx + 30, sy - 40, 'C', 14, 'start', w=1) + T(sx + 30, sy + 50, 'E', 14, 'start', w=1)
        b += T(x + 56, sy - 6, '箭头' + ('向里' if inward else '向外'), 13.5, fill=HOT)
        b += T(x + 56, sy + 14, ('E → C' if inward else 'C → E'), 13.5, fill=MUT)
        b += T(x + 56, sy + 32, '电流方向', 13, fill=MUT)
        # 三层结构
        y0 = 176
        cols = {'N': '#dce7f0', 'P': '#f6dfd2'}
        ws = [70, 22, 70]; xx = x - 81
        for ch, wd, lab in zip(lay, ws, ['发射区', '基区', '集电区']):
            b += R(xx, y0, wd, 40, cols[ch], MUT, 1.2) + T(xx + wd / 2, y0 + 26, ch, 15, w=1)
            xx += wd
        b += L(x - 81, y0 + 20, x - 100, y0 + 20) + T(x - 104, y0 + 25, 'E', 14, 'end', w=1)
        b += L(x + 81, y0 + 20, x + 100, y0 + 20) + T(x + 104, y0 + 25, 'C', 14, 'start', w=1)
        b += L(x, y0 + 40, x, y0 + 60) + T(x, y0 + 76, 'B', 14, w=1)
        b += T(x - 46, y0 + 58, '发射区', 13, fill=MUT) + T(x + 46, y0 + 58, '集电区', 13, fill=MUT)
    b += T(240, 290, '中间的基区做得很薄，是三极管能放大的关键', 14, fill=HOT)
    svg('bjt-structure', 306, b, 'NPN 和 PNP 三极管的符号与结构')


def f_bjt_curves():
    b = ''
    ox, oy = 60, 250
    b += A(ox, oy, 460, oy, INK, 1.6) + A(ox, oy, ox, 24, INK, 1.6)
    b += T(458, oy + 22, 'U~CE', 14, 'end', w=1) + T(ox - 8, 34, 'I~C', 14, 'end', w=1)
    # 饱和区、截止区底色
    b += P(f'M{ox},{oy} L{ox + 22},{oy - 200} L{ox + 56},{oy - 200} L{ox + 30},{oy} Z', '#fbe4d9', 'none', 0)
    b += R(ox + 1, oy - 14, 390, 13, '#e8f0ef', 'none', 0)
    for k, lev in enumerate([0, 45, 90, 135, 180]):
        if lev == 0:
            b += L(ox, oy - 6, 440, oy - 6, TEAL, 2.4); continue
        knee = 24 + lev * .1
        b += P(f'M{ox},{oy} Q{ox + knee * .4},{oy - lev - 6} {ox + knee + 10},{oy - lev} L440,{oy - lev - 6}', stroke=INK, sw=2.2)
        b += T(446, oy - lev - 2, f'I~B{k}', 13, 'start', MUT)
    b += P(f'M{ox},{oy} Q{ox + 30},{oy - 100} {ox + 46},{oy - 200}', stroke=HOT, sw=1.6, extra=' stroke-dasharray="5 4"')
    b += T(ox + 74, 40, '饱和区', 15, 'start', HOT, 1) + T(ox + 74, 58, 'U~CE 很小，像闭合的开关', 13, 'start', MUT)
    b += A(ox + 72, 46, ox + 44, 62, HOT, 1.4)
    b += T(270, 130, '放大区', 15, fill=INK, w=1) + T(270, 148, '曲线平坦：I~C ≈ β·I~B', 13, fill=MUT)
    b += T(300, oy - 22, '截止区：I~B = 0，I~C ≈ 0，像断开的开关', 13, fill=TEAL)
    b += T(240, 282, '当开关用时，只在截止和饱和两头之间切换', 14, fill=HOT)
    svg('bjt-curves', 298, b, '三极管输出特性曲线的三个区')


def mos_sym(x, y, p=False):
    """增强型 MOS 符号（含体二极管），(x,y) 为栅极竖线中点"""
    s = L(x - 40, y, x - 10, y) + L(x - 10, y - 22, x - 10, y + 22, INK, 2.6)
    for dy in (-18, 0, 18):
        s += L(x - 2, y + dy - 6, x - 2, y + dy + 6, INK, 2.6)
    s += L(x - 2, y - 18, x + 26, y - 18) + L(x + 26, y - 18, x + 26, y - 44)
    s += L(x - 2, y + 18, x + 26, y + 18) + L(x + 26, y + 18, x + 26, y + 44)
    s += L(x - 2, y, x + 26, y) + L(x + 26, y, x + 26, y + 18)
    if not p:
        s += P(f'M{x + 12},{y - 5} L{x + 2},{y} L{x + 12},{y + 5}', INK, INK, 1.5)
    else:
        s += P(f'M{x + 12},{y - 5} L{x + 22},{y} L{x + 12},{y + 5}', INK, INK, 1.5)
    # 体二极管
    s += L(x + 26, y - 30, x + 46, y - 30) + L(x + 46, y - 30, x + 46, y + 30) + L(x + 46, y + 30, x + 26, y + 30)
    if not p:
        s += P(f'M{x + 39},{y + 6} L{x + 53},{y + 6} L{x + 46},{y - 6} Z', BG, INK, 1.6) + L(x + 39, y - 6, x + 53, y - 6, INK, 2)
    else:
        s += P(f'M{x + 39},{y - 6} L{x + 53},{y - 6} L{x + 46},{y + 6} Z', BG, INK, 1.6) + L(x + 39, y + 6, x + 53, y + 6, INK, 2)
    return s


def f_mos():
    b = ''
    b += T(240, 26, 'N 沟道增强型 MOS 管的剖面', 15, w=1)
    y0 = 92
    b += R(40, y0, 400, 90, '#f6dfd2', MUT, 1.2) + T(240, y0 + 78, 'P 型衬底；栅极下面隔着一层很薄的绝缘氧化层', 13, fill=MUT)
    b += R(70, y0, 100, 36, '#dce7f0', MUT, 1.2) + T(120, y0 + 24, 'N+', 15, w=1)
    b += R(310, y0, 100, 36, '#dce7f0', MUT, 1.2) + T(360, y0 + 24, 'N+', 15, w=1)
    b += R(150, y0 - 10, 180, 10, '#e9e4d6', MUT, 1.2) + R(160, y0 - 30, 160, 20, '#b9b3a4', MUT, 1.2)
    b += T(240, y0 - 15, '栅极（多晶硅）', 13, fill=INK)
    b += R(100, y0 - 20, 40, 20, '#c9c4b6', MUT, 1) + R(340, y0 - 20, 40, 20, '#c9c4b6', MUT, 1)
    b += L(120, y0 - 20, 120, 46) + T(120, 42, 'S 源极', 14, w=1)
    b += L(240, y0 - 30, 240, 46) + T(240, 42, 'G 栅极', 14, w=1)
    b += L(360, y0 - 20, 360, 46) + T(360, 42, 'D 漏极', 14, w=1)
    # 沟道电子
    for k in range(9):
        b += T(176 + k * 16, y0 + 14, '−', 15, fill=TEAL, w=1)
    b += T(240, y0 + 52, 'U~GS 超过阈值：电子被吸到栅极下方，连成 N 型沟道', 13, fill=TEAL)
    # 符号
    y1 = 250
    b += L(20, y1 - 46, 460, y1 - 46, LINE, 1)
    b += mos_sym(110, y1 + 10, False) + T(70, y1 + 4, 'G', 14, 'end', w=1) + T(144, y1 - 32, 'D', 14, 'start', w=1) + T(144, y1 + 60, 'S', 14, 'start', w=1)
    b += T(110, y1 + 84, 'NMOS：箭头指向沟道', 13.5, w=1)
    b += mos_sym(330, y1 + 10, True) + T(290, y1 + 4, 'G', 14, 'end', w=1) + T(364, y1 - 32, 'D', 14, 'start', w=1) + T(364, y1 + 60, 'S', 14, 'start', w=1)
    b += T(330, y1 + 84, 'PMOS：箭头背离沟道', 13.5, w=1)
    b += T(240, y1 + 112, 'D、S 之间的小二极管是结构自带的体二极管', 13, fill=MUT)
    svg('mos', y1 + 128, b, 'MOS 管的结构和符号')


def f_packages():
    b = ''
    # TO-92 正视
    x = 64
    b += T(x, 26, 'TO-92', 15, w=1)
    b += P(f'M{x - 24},94 L{x - 24},60 A24,24 0 0 1 {x + 24},60 L{x + 24},94 Z', '#1d1e22', 'none', 0)
    for k, dx in enumerate((-14, 0, 14)):
        b += L(x + dx, 94, x + dx, 140, MUT, 3) + T(x + dx, 158, str(k + 1), 13, fill=INK)
    b += T(x, 182, '平面朝向自己', 13, fill=MUT) + T(x, 198, '从左到右 1 2 3', 13, fill=MUT)
    # SOT-23 顶视
    x = 180
    b += T(x, 26, 'SOT-23', 15, w=1)
    b += R(x - 26, 60, 52, 34, '#1d1e22', 'none', 0, 2) + C(x - 18, 86, 2.5, '#6d6a5e', 'none', 0)
    b += R(x - 22, 94, 10, 16, '#b9b3a4', 'none', 0) + R(x + 12, 94, 10, 16, '#b9b3a4', 'none', 0) + R(x - 5, 44, 10, 16, '#b9b3a4', 'none', 0)
    b += T(x - 17, 128, '1', 13) + T(x + 17, 128, '2', 13) + T(x, 38, '3', 13)
    b += T(x, 158, '1B 2E 3C 常见', 13, fill=MUT) + T(x, 174, '但不是标准', 13, fill=HOT)
    # SOT-223
    x = 296
    b += T(x, 26, 'SOT-223', 15, w=1)
    b += R(x - 30, 66, 60, 40, '#1d1e22', 'none', 0, 2)
    b += R(x - 22, 46, 44, 20, '#b9b3a4', 'none', 0) + T(x, 60, '4', 13, fill=INK, w=1)
    for k, dx in enumerate((-20, 0, 20)):
        b += R(x + dx - 4, 106, 8, 16, '#b9b3a4', 'none', 0) + T(x + dx, 138, str(k + 1), 13)
    b += T(x, 158, '大片 4 脚', 13, fill=MUT) + T(x, 174, '常与 2 脚相通', 13, fill=MUT)
    # TO-252
    x = 412
    b += T(x, 26, 'TO-252', 15, w=1)
    b += R(x - 30, 40, 60, 20, '#b9b3a4', 'none', 0, 2) + T(x, 55, 'D', 13, w=1)
    b += R(x - 32, 58, 64, 48, '#1d1e22', 'none', 0, 2)
    b += R(x - 22, 106, 8, 22, '#b9b3a4', 'none', 0) + R(x + 14, 106, 8, 22, '#b9b3a4', 'none', 0)
    b += T(x - 18, 144, 'G', 13) + T(x + 18, 144, 'S', 13)
    b += T(x, 164, '背面金属片 = 漏极', 13, fill=HOT) + T(x, 180, '兼作散热', 13, fill=MUT)
    b += L(20, 214, 460, 214, LINE, 1)
    b += T(240, 240, '同一种封装，不同型号的引脚顺序可能不同', 14, fill=HOT, w=1)
    b += T(240, 262, '画封装和焊接都以采购型号的数据手册为准', 13.5, fill=MUT)
    svg('packages', 280, b, '三极管和 MOS 管的常见封装')


# ======================= 第 5 课 =======================
def box(x, y, w, h, t1, t2=None, fill=PANEL, stroke=MUT, c1=INK, sw=1.4):
    s = R(x, y, w, h, fill, stroke, sw, 6)
    if t2:
        s += T(x + w / 2, y + h / 2 - 3, t1, 14.5, fill=c1, w=1) + T(x + w / 2, y + h / 2 + 15, t2, 13, fill=MUT)
    else:
        s += T(x + w / 2, y + h / 2 + 5, t1, 14.5, fill=c1, w=1)
    return s


def f_power_tree():
    b = ''
    b += box(160, 16, 160, 50, '电池 12 V', '输入约 10–12.6 V', '#fbe4d9', HOT)
    b += A(240, 66, 240, 84, HOT, 2)
    b += L(110, 86, 370, 86, HOT, 2) + A(110, 86, 110, 104, HOT, 2) + A(370, 86, 370, 104, HOT, 2)
    b += box(30, 106, 160, 58, 'DCDC 降压', '12 V → 8.4 V')
    b += box(290, 106, 160, 58, 'DCDC 降压', '12 V → 5 V，≥ 0.6 A')
    b += A(110, 164, 110, 190, HOT, 2) + A(370, 164, 370, 190, HOT, 2)
    b += box(30, 192, 160, 50, '舵机', '峰值约 3 A', '#e8f0ef', TEAL)
    b += L(370, 190, 370, 192, HOT, 2)
    b += L(320, 182, 420, 182, HOT, 2) + A(320, 182, 320, 196, HOT, 2) + A(420, 182, 420, 196, HOT, 2)
    b += box(262, 198, 116, 50, '模块', '约 0.5 A', '#e8f0ef', TEAL)
    b += box(388, 198, 80, 50, 'LDO', '→ 3.3 V')
    b += A(428, 248, 428, 268, HOT, 2)
    b += box(370, 270, 98, 50, '单片机', '约 0.1 A', '#e8f0ef', TEAL)
    b += T(20, 290, '每一级标出：', 14, 'start', w=1) + T(20, 310, '输入电压、输出电压、电流', 13.5, 'start', MUT)
    b += T(20, 340, '上一级的电流 = 它后面所有负载之和，再留余量', 13, 'start', HOT)
    b += T(20, 358, '（图中电流为示例）', 13, 'start', MUT)
    svg('power-tree', 372, b, '电源树示例')


def f_buck():
    b = ''
    # 输入
    b += T(28, 76, 'VIN', 14, 'start', HOT, 1) + T(28, 94, '12 V', 13, 'start', MUT)
    b += L(64, 70, 150, 70, HOT, 3.4) + dot(96, 70)
    b += L(96, 70, 96, 112, HOT, 2) + cap_v(96, 116) + L(96, 120, 96, 220) + T(110, 116, 'C~IN', 13, 'start', MUT)
    # 芯片
    b += R(150, 44, 110, 132, PANEL, INK, 1.8, 4) + T(205, 166, 'TPS5450', 13, fill=MUT, w=1)
    b += T(158, 75, 'VIN', 13, 'start') + T(158, 140, 'VSENSE', 13, 'start') + T(252, 75, 'PH', 13, 'end') + T(252, 108, 'BOOT', 13, 'end')
    b += T(205, 196, 'GND / 散热焊盘', 13, fill=MUT) + L(205, 176, 205, 182) + L(205, 202, 205, 220)
    # BOOT 电容
    b += L(260, 104, 290, 104) + L(290, 104, 290, 92) + L(290, 92, 284, 92)
    b += L(284, 90, 296, 90, INK, 2.6) + L(284, 82, 296, 82, INK, 2.6)
    b += L(290, 82, 290, 70) + T(300, 92, 'C~BOOT', 13, 'start', MUT)
    # 开关节点 → 电感
    b += L(260, 70, 330, 70, HOT, 3.4) + dot(316, 70)
    b += L(330, 70, 336, 70, HOT, 3.4) + ind_h(336, 70, 3, 7) + L(378, 70, 452, 70, HOT, 3.4)
    b += T(357, 56, 'L', 14, w=1)
    b += T(470, 56, 'VOUT', 14, 'end', HOT, 1)
    # 续流二极管（阴极在上）
    b += L(316, 70, 316, 120, HOT, 2.4)
    b += P('M304,146 L328,146 L316,128 Z', BG, INK, 2) + L(304, 128, 328, 128, INK, 2.6)
    b += L(316, 146, 316, 220) + T(296, 140, '续流', 13, 'end', MUT) + T(296, 156, '二极管', 13, 'end', MUT)
    # 输出电容
    b += dot(400, 70) + L(400, 70, 400, 120, HOT, 2.4) + cap_v(400, 124, True) + L(400, 128, 400, 220) + T(386, 120, 'C~OUT', 13, 'end', MUT)
    # 反馈
    b += dot(440, 70) + L(440, 70, 440, 108, TEAL, 2) + res_v(440, 108, 30) + L(440, 138, 440, 162, TEAL, 2) + dot(440, 162, 4, TEAL)
    b += res_v(440, 162, 30) + L(440, 192, 440, 220)
    b += T(452, 128, 'R1', 13, 'start', TEAL, 1) + T(452, 182, 'R2', 13, 'start', TEAL, 1)
    b += P('M440,162 L360,162 L360,232 L136,232 L136,136 L150,136', stroke=TEAL, sw=2)
    b += L(96, 220, 440, 220, INK, 2) + gnd(250, 220) + L(250, 220, 250, 220)
    # 说明
    b += L(20, 262, 460, 262, LINE, 1)
    b += L(28, 286, 60, 286, HOT, 3.4) + T(70, 291, '功率路径：输入电容 → 开关 → 电感 → 输出电容，要短而粗', 13, 'start')
    b += L(28, 312, 60, 312, TEAL, 2) + T(70, 317, '反馈：分压中点接 VSENSE，走线远离电感和开关节点', 13, 'start')
    b += T(28, 344, 'U~OUT = U~REF × (1 + R1 / R2)，TPS5450 的 U~REF ≈ 1.221 V', 13, 'start', MUT)
    svg('buck', 360, b, '降压（Buck）电路的结构')


# ======================= 第 7 课 =======================
def f_block():
    b = ''
    b += box(170, 14, 140, 44, 'USB 插座', None, '#fbe4d9', HOT)
    b += box(30, 94, 170, 50, '快充诱骗', '向充电器请求更高电压')
    b += box(280, 94, 170, 50, 'USB 转串口', 'CH343P')
    b += A(210, 58, 140, 92, HOT, 2) + A(270, 58, 340, 92, TEAL, 2)
    b += T(160, 80, 'VBUS', 13, 'end', HOT) + T(318, 80, 'D+ / D−', 13, 'start', TEAL)
    b += box(30, 180, 80, 50, 'DCDC', '→ 3.3 V') + box(120, 180, 80, 50, 'LDO', '→ 5 V')
    b += A(80, 144, 70, 178, HOT, 2) + A(150, 144, 160, 178, HOT, 2)
    b += box(170, 270, 140, 56, '单片机', '最小系统', '#e8f0ef', TEAL)
    b += A(70, 230, 186, 268, HOT, 2)
    b += A(365, 144, 290, 268, TEAL, 2) + T(342, 214, '串口 TX / RX', 13, 'start', TEAL) + T(342, 232, '下载控制 EN / IO0', 13, 'start', TEAL)
    b += box(340, 280, 120, 40, '硅麦克风') + A(338, 300, 312, 300, TEAL, 2)
    b += box(30, 366, 150, 50, '电平转换', '3.3 V → 5 V') + box(300, 366, 150, 50, '输出驱动', 'MOS 管开关')
    b += A(200, 326, 120, 364, TEAL, 2) + A(280, 326, 360, 364, TEAL, 2)
    b += box(30, 448, 150, 44, 'WS2812B 灯带', None, '#fbe4d9', HOT) + box(300, 448, 150, 44, '负载', None, '#fbe4d9', HOT)
    b += A(105, 416, 105, 446, TEAL, 2) + A(375, 416, 375, 446, TEAL, 2)
    b += L(160, 230, 160, 250, HOT, 2) + L(160, 250, 20, 250, HOT, 2) + L(20, 250, 20, 470, HOT, 2) + A(20, 470, 28, 470, HOT, 2)
    b += L(28, 520, 60, 520, HOT, 2.4) + T(70, 525, '能量：电源从哪里来、到哪里去', 13.5, 'start')
    b += L(28, 546, 60, 546, TEAL, 2.4) + T(70, 551, '信息：数据和控制信号的流向', 13.5, 'start')
    svg('block-diagram', 566, b, 'RGB 灯带控制器的系统框图')


def f_annotated():
    b = ''
    b += R(14, 14, 452, 300, '#fffefa', MUT, 1.2)
    b += T(28, 40, 'LDO 3.3 V 电路', 15, 'start', TEAL, 1) + num(150, 35, '1')
    # 电路
    b += T(40, 98, '5V', 14, 'middle', TEAL, 1) + L(52, 102, 80, 102, INK, 2)
    b += L(80, 102, 180, 102) + dot(110, 102) + L(110, 102, 110, 126) + cap_v(110, 130) + L(110, 134, 110, 170)
    b += T(124, 128, 'C1', 13, 'start', w=1) + T(124, 144, '10µF/16V', 13, 'start', HOT)
    b += num(76, 146, '2')
    b += R(180, 80, 100, 56, PANEL, INK, 1.6, 2) + T(230, 100, 'AMS1117-3.3', 13, w=1) + T(196, 128, 'VIN', 13, 'start') + T(266, 128, 'VOUT', 13, 'end') + T(230, 156, 'GND', 13, fill=MUT)
    b += L(230, 136, 230, 170)
    b += L(280, 102, 420, 102) + dot(340, 102) + L(340, 102, 340, 126) + cap_v(340, 130) + L(340, 134, 340, 170)
    b += T(354, 128, 'C2', 13, 'start', w=1) + T(354, 144, '10µF/16V', 13, 'start', HOT)
    b += L(420, 102, 440, 102) + T(450, 98, '3V3', 14, 'middle', TEAL, 1)
    b += L(110, 170, 340, 170) + gnd(230, 170)
    b += num(450, 74, '5')
    # NC 电阻
    b += T(30, 218, 'TP_EN', 13, 'start', TEAL, 1) + L(78, 214, 104, 214) + res_h(104, 214, 36) + L(140, 214, 170, 214) + T(122, 202, 'R9 NC', 13, fill=HOT, w=1)
    b += T(176, 218, '默认不焊；需要时补 0Ω', 13, 'start', HOT) + num(352, 214, '3')
    # 注意事项
    b += R(28, 240, 240, 44, '#fbf3df', '#c9a640', 1, 4) + T(36, 258, '注意：最大输出 1 A，', 13, 'start') + T(36, 276, '散热片接 VOUT，周围多铺铜', 13, 'start')
    b += num(282, 262, '4')
    # 标题栏
    b += R(306, 236, 160, 78, 'none', MUT, 1.2) + L(306, 262, 466, 262, MUT, 1) + L(306, 288, 466, 288, MUT, 1) + L(370, 236, 370, 314, MUT, 1)
    b += T(338, 254, '图名', 13, fill=MUT) + T(418, 254, '电源部分', 12) + T(338, 280, '版本', 13, fill=MUT) + T(418, 280, 'V1.1', 12) + T(338, 306, '日期', 13, fill=MUT) + T(418, 306, '2026-12-08', 12)
    b += num(452, 226, '6')
    # 图例
    items = ['模块功能', '符号上读不到的参数（耐压）', '特殊元件：NC / 0Ω', '注意事项', '有意义的网络名', '标题栏：图名、版本、日期']
    for k, s in enumerate(items):
        x = 30 + (k % 2) * 228; y = 346 + (k // 2) * 28
        b += num(x, y - 5, str(k + 1)) + T(x + 16, y, s, 14.5, 'start')
    svg('annotated-sch', 420, b, '注释齐全的一页原理图')


# ======================= 第 8 课 =======================
def f_board():
    b = ''
    x0, y0, bw, bh = 20, 20, 440, 250
    b += R(x0, y0, bw, bh, BOARD, BOARDS, 2, 14)
    # 铺铜区（右下）
    b += R(250, 150, 196, 106, '#4b7a52', 'none', 0, 4)
    b += C(300, 200, 14, BOARD, 'none', 0) + C(300, 200, 9, GOLD, CUS, 1)
    for ang in (0, 90, 180, 270):
        dx, dy = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        b += L(300 + dx * 9, 200 + dy * 9, 300 + dx * 14, 200 + dy * 14, '#4b7a52', 4)
    b += C(300, 200, 3, '#1d1e22', 'none', 0)
    # 安装孔
    b += C(44, 44, 12, GOLD, CUS, 1) + C(44, 44, 7, BG, 'none', 0)
    # 芯片（表贴）
    b += R(110, 60, 70, 46, '#1d1e22', 'none', 0, 2) + C(118, 98, 2.5, '#6d6a5e', 'none', 0)
    for k in range(4):
        b += R(116 + k * 16, 106, 9, 14, GOLD, CUS, .8) + R(116 + k * 16, 46, 9, 14, GOLD, CUS, .8)
    b += T(145, 88, 'U1', 13, fill='#d8d3c4')
    # 插件排针（通孔焊盘）
    for k in range(5):
        b += C(380, 46 + k * 18, 7, GOLD, CUS, 1) + C(380, 46 + k * 18, 3, '#1d1e22', 'none', 0)
    b += R(368, 36, 24, 92, 'none', SILK, 1.4)
    b += T(406, 52, 'P1', 13, 'start', SILK)
    # 导线和过孔
    b += P('M124,120 L124,150 L200,150 L230,180', stroke=CU, sw=4)
    b += C(230, 180, 6, CU, CUS, 1) + C(230, 180, 2.5, '#1d1e22', 'none', 0)
    b += P('M168,46 L168,32 L340,32 L362,46 L380,46', stroke=CU, sw=4)
    # 电阻和丝印
    b += R(70, 180, 12, 16, GOLD, CUS, .8) + R(98, 180, 12, 16, GOLD, CUS, .8) + R(64, 174, 52, 28, 'none', SILK, 1.2)
    b += T(90, 220, 'R1', 13, fill=SILK) + T(110, 245, 'IKT-51 V1.0', 13, fill=SILK)
    # 编号
    marks = [(198, 140, '1'), (320, 230, '2'), (230, 160, '3'), (360, 116, '4'), (130, 134, '5'), (318, 188, '6'), (62, 54, '7'), (90, 160, '8'), (56, 236, '9')]
    for x, y, n in marks:
        b += num(x, y, n)
    items = ['导线：连接焊盘的铜线', '铺铜：整片铜皮，常接地', '过孔：孔壁镀铜，换层', '通孔焊盘：插件元件用',
             '表贴焊盘：贴片元件用', '隔热焊盘：十字辐条接铺铜', '安装孔：给螺丝用', '阻焊开窗：露出焊盘（金色）',
             '丝印：位号、外框、板名']
    for k, s in enumerate(items):
        x = 30 + (k % 2) * 226; y = 300 + (k // 2) * 28
        b += num(x, y - 5, str(k + 1)) + T(x + 16, y, s, 14.5, 'start')
    b += T(240, 300 + 5 * 28 - 2, '绿色是阻焊油墨；白色是丝印，不导电', 13, fill=MUT)
    svg('board-overview', 300 + 5 * 28 + 12, b, 'PCB 板面上的各种对象')


def f_thermal():
    b = ''
    for k, (name, direct) in enumerate([('隔热（十字）连接', False), ('直连', True)]):
        cx = 120 + k * 240; cy = 100
        b += R(cx - 90, 30, 180, 140, CU, CUS, 1, 6)
        if not direct:
            b += C(cx, cy, 34, BOARD, 'none', 0)
            for ang in (45, 135, 225, 315):
                dx, dy = math.cos(math.radians(ang)), math.sin(math.radians(ang))
                b += L(cx + dx * 22, cy + dy * 22, cx + dx * 36, cy + dy * 36, CU, 8)
        b += C(cx, cy, 22, GOLD, CUS, 1.4) + C(cx, cy, 8, '#1d1e22', 'none', 0)
        b += T(cx, 196, name, 15, w=1)
    b += T(120, 220, '焊接时热量散得慢，好焊好修', 13, fill=OK) + T(120, 238, '电流只能走几根辐条', 13, fill=HOT)
    b += T(360, 220, '导电、导热最好', 13, fill=OK) + T(360, 238, '手焊需要大功率烙铁', 13, fill=HOT)
    svg('thermal-pad', 256, b, '隔热连接和直连')


def f_via_types():
    b = ''
    xL, xR = 40, 440
    layers = [60, 110, 160, 210]
    b += R(xL, 60, xR - xL, 150, FR4, FR4S, 1)
    for k, y in enumerate(layers):
        b += R(xL, y - 4, xR - xL, 8, CU, CUS, .8)
        b += T(xL - 6, y + 5, f'L{k + 1}', 13, 'end', MUT, 1)
    # 通孔
    def via(x, y1, y2, c):
        return R(x - 10, y1 - 6, 20, y2 - y1 + 12, CU, CUS, 1) + R(x - 5, y1 - 6, 10, y2 - y1 + 12, '#fffdf6', 'none', 0)
    b += via(110, 60, 210, CU) + T(110, 40, '通孔', 15, w=1) + T(110, 240, '顶层钻到底层', 13, fill=MUT)
    b += via(240, 60, 110, CU) + T(240, 40, '盲孔', 15, w=1) + T(240, 240, '表层到某个内层', 13, fill=MUT)
    b += via(370, 110, 160, CU) + T(370, 40, '埋孔', 15, w=1) + T(370, 240, '两端都在内层', 13, fill=MUT)
    b += T(240, 272, '四层板剖面（厚度方向放大）。双面板只有通孔', 13.5, fill=HOT)
    svg('via-types', 288, b, '通孔、盲孔和埋孔')


def f_mask_steps():
    b = ''
    steps = [('1', '蚀刻以后：基材上只剩铜图形'), ('2', '整面印阻焊油墨，焊盘处开窗'), ('3', '开窗处做表面处理，再印丝印')]
    for k, (n, s) in enumerate(steps):
        y = 20 + k * 110
        b += num(30, y + 8, n) + T(48, y + 13, s, 14.5, 'start', w=1)
        base = y + 76
        b += R(40, base, 400, 22, FR4, FR4S, 1)
        # 铜：导线 + 焊盘
        b += R(90, base - 8, 120, 8, CU, CUS, .8) + R(280, base - 8, 70, 8, CU, CUS, .8) + R(380, base - 8, 40, 8, CU, CUS, .8)
        if k >= 1:
            b += P(f'M40,{base} L40,{base - 12} L84,{base - 12} Q90,{base - 16} 96,{base - 16} L204,{base - 16} Q210,{base - 16} 216,{base - 12} L272,{base - 12} L272,{base} Z', MASK, '#2f5d4a', 1)
            b += P(f'M358,{base} L358,{base - 12} L372,{base - 12} L372,{base} Z', MASK, '#2f5d4a', 1)
            b += P(f'M428,{base} L428,{base - 12} L440,{base - 12} L440,{base} Z', MASK, '#2f5d4a', 1)
            b += T(150, base - 22, '导线：被油墨盖住', 13, fill=MUT)
        else:
            b += T(150, base - 16, '导线', 13, fill=MUT)
        if k == 2:
            b += R(280, base - 12, 70, 4, '#c9c4b6', '#8a877b', .6) + R(380, base - 12, 40, 4, '#c9c4b6', '#8a877b', .6)
            b += R(222, base - 20, 30, 6, SILK, '#a9a291', .8) + T(237, base - 26, '丝印', 13, fill=MUT)
            b += T(282, base - 22, '焊盘：喷锡 / 沉金', 13, 'start', HOT)
            b += T(130, base - 30, '', 12)
        elif k == 1:
            b += T(330, base - 22, '开窗：比焊盘略大', 13, fill=HOT)
        else:
            b += T(315, base - 16, '焊盘', 13, fill=MUT)
    b += T(240, 352, '丝印（白色块）印在油墨上，只给人看', 13, fill=MUT)
    svg('mask-steps', 368, b, '阻焊和丝印的加工顺序')


# ======================= 第 10 课 =======================
def f_ams1117():
    b = ''
    b += T(110, 26, '原理图符号', 15, w=1) + T(360, 26, 'SOT-223 封装（顶视）', 15, w=1)
    b += R(60, 50, 110, 110, PANEL, INK, 1.8, 2) + T(115, 178, 'AMS1117-3.3', 13, fill=MUT, w=1)
    cols = {'1': '#4f8a4c', '2': '#c5462c', '3': '#3d6fa8', '4': '#c5462c'}
    pins = [('1', 'GND', 72), ('2', 'VOUT', 102), ('3', 'VIN', 132)]
    for n, name, y in pins:
        b += L(30, y, 60, y, cols[n], 2.4) + T(40, y - 5, n, 13, fill=cols[n], w=1) + T(68, y + 5, name, 13, 'start')
    b += L(170, 102, 200, 102, cols['4'], 2.4) + T(190, 97, '4', 13, fill=cols['4'], w=1) + T(162, 107, 'VOUT', 13, 'end')
    # 封装
    fx = 310
    b += R(fx - 6, 50, 112, 120, '#1d1e22', 'none', 0, 4)
    b += R(fx, 60, 34, 100, '#e0623a', '#9a2f12', 1) + T(fx + 17, 115, '4', 15, fill='#fff', w=1)
    for k, (n, y) in enumerate((('3', 66), ('2', 102), ('1', 138))):
        b += R(fx + 64, y, 40, 18, cols[n], 'none', 0, 2) + T(fx + 84, y + 14, n, 13, fill='#fff', w=1)
    b += C(fx + 116, 147, 4, '#d8d3c4', 'none', 0) + T(fx + 106, 188, '1 脚标记（圆点）', 13, 'end', MUT)
    # 对应连线
    b += P('M30,72 C10,72 10,214 160,214 L380,214 Q414,214 414,158', stroke=cols['1'], sw=1.4, extra=' stroke-dasharray="4 3"')
    b += P('M200,102 C240,102 260,40 300,52', stroke=cols['4'], sw=1.4, extra=' stroke-dasharray="4 3"')
    b += T(240, 246, '每只引脚靠“编号”找到焊盘，和画在符号的哪一边无关', 13.5, fill=HOT)
    b += T(240, 266, '2 脚和 4 脚都是 VOUT：芯片内部相连', 13, fill=MUT)
    svg('ams1117-map', 282, b, 'AMS1117 的符号引脚与封装焊盘')


def f_so8():
    b = ''
    cx, cy = 240, 120
    b += R(cx - 90, cy - 50, 180, 100, '#1d1e22', 'none', 0, 4)
    b += R(cx - 46, cy - 30, 92, 60, '#e0623a', '#9a2f12', 1, 2) + T(cx, cy + 6, '9', 18, fill='#fff', w=1)
    b += C(cx - 76, cy + 36, 4, '#d8d3c4', 'none', 0)
    for k in range(4):
        x = cx - 66 + k * 44
        b += R(x - 8, cy + 50, 16, 28, '#b9b3a4', 'none', 0) + T(x, cy + 96, str(k + 1), 14, w=1)
        b += R(x - 8, cy - 78, 16, 28, '#b9b3a4', 'none', 0) + T(x, cy - 86, str(8 - k), 14, w=1)
    b += P(f'M{cx - 120},{cy + 60} A150,90 0 0 0 {cx + 128},{cy + 40}', stroke=TEAL, sw=2, extra=' marker-end="url(#at)"')
    b += P(f'M{cx + 128},{cy - 40} A150,90 0 0 0 {cx - 128},{cy - 44}', stroke=TEAL, sw=2, extra=' marker-end="url(#at)"')
    b += T(cx, cy + 128, '顶视图：从 1 脚开始逆时针编号', 14, fill=TEAL, w=1)
    b += T(cx, cy + 150, '中间的散热焊盘是第 9 脚，从外面看不到，也要连好', 13, fill=HOT)
    svg('so8-epad', cy + 166, b, '带散热焊盘的 SO-8 封装编号')


# ======================= 第 11 课 =======================
def f_flow():
    b = ''
    b += box(170, 12, 140, 40, '新建工程', None, '#fbe4d9', HOT)
    b += L(240, 52, 240, 66) + L(80, 66, 400, 66) + A(80, 66, 80, 84) + A(240, 66, 240, 84) + A(400, 66, 400, 84)
    heads = [(80, '器件库（可选）'), (240, '原理图'), (400, 'PCB')]
    for x, h in heads:
        b += T(x, 102, h, 15, fill=TEAL, w=1)
    cols = [(80, ['新建器件', '画符号', '画封装', '绑定、填属性']),
            (240, ['放置器件', '连线', 'ERC 检查', '转为 PCB', '导出 BOM']),
            (400, ['画板框', '布局', '布线、铺铜', 'DRC 检查', '导出生产文件', '下单'])]
    for x, steps in cols:
        for k, s in enumerate(steps):
            y = 114 + k * 50
            hot = s in ('ERC 检查', 'DRC 检查')
            b += box(x - 66, y, 132, 34, s, None, '#e8f0ef' if hot else PANEL, TEAL if hot else MUT)
            if k:
                b += A(x, y - 16, x, y - 2, MUT, 1.6)
    b += A(148, 131, 172, 131, MUT, 1.6) + T(160, 124, '用', 13, fill=MUT)
    b += P('M306,281 L320,281 L320,106 L334,106', stroke=HOT, sw=1.8) + A(320, 106, 334, 131 - 10, HOT, 1.8)
    b += T(240, 430, 'ERC 查原理图的连接；DRC 查 PCB 的几何规则', 13.5, fill=MUT)
    svg('eda-flow', 446, b, '立创 EDA 的设计流程')


# ======================= 第 20、21 课 =======================
def f_layout():
    b = ''
    x0, y0, bw, bh = 20, 20, 440, 260
    b += R(x0, y0, bw, bh, BOARD, BOARDS, 2, 12)
    for x, y in ((38, 38), (442, 38), (38, 262), (442, 262)):
        b += C(x, y, 9, GOLD, CUS, 1) + C(x, y, 5, BG, 'none', 0)
    def zone(x, y, w, h, c, t1, t2=None):
        s = R(x, y, w, h, c, '#fffdf6', 1.4, 6, ' fill-opacity="0.9" stroke-dasharray="4 3"')
        s += T(x + w / 2, y + (h / 2 if not t2 else h / 2 - 4), t1, 13.5, w=1)
        if t2:
            s += T(x + w / 2, y + h / 2 + 14, t2, 13, fill=MUT)
        return s
    b += R(12, 136, 18, 34, '#b9b3a4', '#6d6a5e', 1, 3)
    b += zone(34, 112, 112, 80, '#fbe4d9', '电源入口', 'Type-C、LDO')
    b += zone(170, 92, 150, 116, '#f3ecd8', '主控', '放在中间')
    b += zone(330, 118, 72, 64, '#e8f0ef', '晶振', '紧贴时钟脚')
    b += zone(186, 214, 118, 40, '#e8f0ef', '去耦电容', None)
    b += zone(120, 36, 260, 34, '#efe9da', '排针：沿板边一排', None)
    b += zone(120, 236, 58, 40, '#efe9da', '复位', None)
    b += zone(400, 196, 56, 60, '#efe9da', '按键', 'LED')
    b += A(146, 150, 168, 150, HOT, 2)
    b += T(140, 142, '', 12)
    items = [('接口、按键、排针', '放在板边：插得进、按得到'), ('主控', '放中间，方便向四周引线'),
             ('电源', '放在入口旁，电流路径短'), ('晶振、去耦、复位', '贴着主控对应的引脚')]
    for k, (a, s) in enumerate(items):
        y = 312 + k * 24
        b += T(28, y, a, 13.5, 'start', w=1) + T(170, y, s, 13.5, 'start', MUT)
    svg('layout-zones', 312 + 4 * 24, b, '51 核心板的布局分区')


def f_decap():
    b = ''
    for k, good in enumerate((True, False)):
        y = 30 + k * 170
        b += ok_mark(28, y - 6, good) + T(46, y, '小电容最靠近电源脚，电流先过电容再进芯片' if good else '小电容放得最远，还用细长分叉连过去', 13.5, 'start', OK if good else HOT, 1)
        cy = y + (64 if good else 96)
        b += R(380, cy - 40, 70, 80, '#1d1e22', 'none', 0, 4) + R(368, cy - 8, 14, 16, GOLD, CUS, .8) + T(415, cy + 5, 'U1', 13, fill='#d8d3c4')
        b += T(380, cy - 50, 'VCC 脚', 13, fill=MUT)
        caps = ['1µF', '0.1µF', '0.01µF'] if good else ['0.01µF', '0.1µF', '1µF']
        b += T(28, cy - 16, '电源', 13, 'start', HOT)
        if good:
            b += L(28, cy, 368, cy, CU, 6)
            for j, cv in enumerate(caps):
                x = 120 + j * 90
                b += R(x - 9, cy - 4, 18, 30, '#d8b88a', '#8a6a3a', 1, 2) + T(x, cy + 42, cv, 13, fill=INK)
                b += C(x, cy + 54, 5, CUB, '#2f6f78', 1)
        else:
            b += L(28, cy, 368, cy, CU, 6)
            for j, cv in enumerate(caps):
                x = 120 + j * 70
                b += L(x, cy - 34, x, cy, CU, 3) + R(x - 9, cy - 56, 18, 22, '#d8b88a', '#8a6a3a', 1, 2) + T(x, cy + 24, cv, 13, fill=INK)
                b += C(x, cy - 66, 5, CUB, '#2f6f78', 1)
    b += T(240, 360, '蓝色圆点：电容地端就近打到地平面的过孔', 13, fill=MUT)
    svg('decap-order', 376, b, '去耦电容的摆放顺序')


def f_route_details():
    b = ''
    b += T(20, 28, '转角', 15, 'start', TEAL, 1)
    # 锐角
    b += P('M30,100 L120,100 L60,56', stroke=CU, sw=6) + ok_mark(84, 128, False) + T(84, 154, '锐角：避免', 13, fill=HOT)
    b += P('M180,100 L250,100 L250,50', stroke=CU, sw=6) + T(222, 128, '直角', 13, fill=INK) + T(222, 146, '低速板影响很小', 13, fill=MUT)
    b += P('M330,100 L390,100 L430,60 L430,48', stroke=CU, sw=6) + ok_mark(380, 128, True) + T(392, 150, '45° 或圆弧', 13, fill=OK)
    b += L(20, 172, 460, 172, LINE, 1)
    b += T(20, 198, '3W 原则', 15, 'start', TEAL, 1)
    b += L(60, 226, 420, 226, CU, 8) + L(60, 266, 420, 266, CU, 8)
    b += L(440, 222, 440, 230, INK, 1.4) + T(446, 231, 'W', 13, 'start', w=1)
    b += A(240, 240, 240, 228, INK, 1.4) + A(240, 252, 240, 264, INK, 1.4) + T(250, 251, '中心距 ≥ 3W', 13, 'start', w=1)
    b += T(240, 294, '时钟、高速、敏感信号旁边要做到', 13, fill=MUT)
    b += L(20, 310, 460, 310, LINE, 1)
    b += T(20, 336, '泪滴', 15, 'start', TEAL, 1)
    for k, td in enumerate((False, True)):
        cx = 140 + k * 200; cy = 380
        b += L(cx - 100, cy, cx, cy, CU, 5)
        if td:
            b += P(f'M{cx - 46},{cy - 2.5} Q{cx - 20},{cy - 4} {cx - 8},{cy - 17} L{cx - 8},{cy + 17} Q{cx - 20},{cy + 4} {cx - 46},{cy + 2.5} Z', CU, 'none', 0)
        b += C(cx, cy, 18, GOLD, CUS, 1.2) + C(cx, cy, 6, '#1d1e22', 'none', 0)
        b += T(cx - 40, cy + 40, '加泪滴：连接处渐宽，不易断' if td else '不加：细线直接接焊盘', 13, fill=OK if td else MUT)
    svg('route-details', 432, b, '转角、3W 原则和泪滴')


if __name__ == '__main__':
    for f in [f_sch_elements, f_rlc_symbols, f_cap_polarity, f_inductor_types, f_diode_symbols, f_diode_iv,
              f_polarity_marks, f_bjt_structure, f_bjt_curves, f_mos, f_packages, f_power_tree, f_buck,
              f_block, f_annotated, f_board, f_thermal, f_via_types, f_mask_steps, f_ams1117, f_so8,
              f_flow, f_layout, f_decap, f_route_details]:
        f()
    print('ok', len(os.listdir(OUT)))
