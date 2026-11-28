# IKT PCB 课程动画，用 3Blue1Brown 的 manimgl（https://github.com/3b1b/manim）制作
# 渲染：xvfb-run -a -s "-screen 0 1920x1080x24" manimgl pcb.py 场景名 -w -m -c "#14171c"
from manimlib import *
import numpy as np

FONT = "Droid Sans Fallback"
BG = "#14171c"
CU, CUB, FR4, MASK, HOT = "#d39a4a", "#6fb1b6", "#c9b877", "#2f5d4a", "#fc6255"
TH = 0.9           # 基板厚度（为了看清，比实际按比例加厚）
ZT, ZB = TH / 2 + 0.03, -TH / 2 - 0.03


def CN(s, size=28, color=WHITE):
    t = Text(s, font=FONT, font_size=size, fill_color=color)
    t.set_fill(border_width=0)
    return t


def boxed(mob, op=0.85):
    return VGroup(BackgroundRectangle(mob, color=BG, fill_opacity=op, buff=0.12), mob)


def slab(w, d, h, color, z=0.0, op=1.0, x=0.0, y=0.0):
    p = Prism(w, d, h)
    p.set_color(color, opacity=op)
    p.move_to([x, y, z])
    return p


def trace(a, b, z, color, w=0.32):
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    horiz = abs(b[0] - a[0]) > abs(b[1] - a[1])
    p = slab(L + w if horiz else w, w if horiz else L + w, 0.05, color, z)
    p.move_to([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z])
    return p


def via(x, y, r=0.2):
    barrel = Cylinder(radius=r, height=TH + 0.12, resolution=(40, 4)).set_color(CU)
    barrel.move_to([x, y, 0])
    hole = Cylinder(radius=r * 0.5, height=TH + 0.14, resolution=(30, 4)).set_color("#0c0d10")
    hole.move_to([x, y, 0])
    ring_t = Circle(radius=r * 1.45).set_fill(CU, 1).set_stroke(width=0).move_to([x, y, ZT + 0.03])
    ring_b = Circle(radius=r * 1.45).set_fill(CU, 1).set_stroke(width=0).move_to([x, y, ZB - 0.03])
    return Group(barrel, ring_t, ring_b, hole)


class PBase(Scene):
    camera_config = dict(background_color=BG)

    def cap(self, text, wait=0.0, size=28):
        g = boxed(CN(text, size), 0.88).to_edge(DOWN, buff=0.25)
        g.fix_in_frame()
        anims = [FadeIn(g, shift=0.15 * UP)]
        old = getattr(self, "_cap", None)
        if old is not None:
            anims.append(FadeOut(old))
        self.play(*anims, run_time=0.6)
        self._cap = g
        if wait:
            self.wait(wait)
        return g

    def label(self, text, corner, color=WHITE, size=24):
        t = boxed(CN(text, size, color), 0.7)
        t.to_corner(corner, buff=0.4)
        t.fix_in_frame()
        return t


class ViaCross(PBase):
    """两根不同网络的线在双面板上“立交”：同层交叉会短路，换层要靠过孔。"""

    def construct(self):
        self.frame.reorient(0, 0, 0)
        self.frame.set_height(7.2)
        board = slab(8, 5.2, TH, MASK, 0, 0.92)
        self.play(FadeIn(board), run_time=0.8)
        self.cap("一块双面板：上下两面各有一层铜，中间是绝缘的基板")
        pads = Group(*[slab(0.7, 0.7, 0.06, CU, ZT, x=x) for x in (-3.3, 3.3)])
        vcc = trace([-3.3, 0], [3.3, 0], ZT, CU, 0.36)
        lv = self.label("VCC（顶层）", UL, CU)
        self.play(FadeIn(pads), GrowFromCenter(vcc), FadeIn(lv), run_time=1.2)
        self.cap("顶层先画一根 VCC，从左边的焊盘通到右边", 1.0)

        sp = Group(*[slab(0.6, 0.6, 0.06, CU, ZT, y=y) for y in (2.1, -2.1)])
        straight = trace([0, 2.1], [0, -2.1], ZT + 0.004, CU, 0.3)
        ls = self.label("SIG", UR, WHITE)
        self.play(FadeIn(sp), FadeIn(ls), run_time=0.6)
        self.cap("SIG 要从上面的焊盘走到下面的焊盘，路上必须越过 VCC")
        self.play(GrowFromCenter(straight), run_time=1.0)
        hit = Circle(radius=0.55).set_stroke(HOT, 6).move_to([0, 0, ZT + 0.08])
        self.play(ShowCreation(hit), straight.animate.set_color(HOT), vcc.animate.set_color(HOT), run_time=0.8)
        self.cap("同一层上直接交叉：两块铜连成一块，SIG 和 VCC 短路", 1.4)
        self.play(FadeOut(straight), FadeOut(hit), vcc.animate.set_color(CU), run_time=0.8)

        top1 = trace([0, 2.1], [0, 0.95], ZT, CU, 0.3)
        top2 = trace([0, -0.95], [0, -2.1], ZT, CU, 0.3)
        v1, v2 = via(0, 0.95), via(0, -0.95)
        bot = trace([0, 0.95], [0, -0.95], ZB, CUB, 0.3)
        self.play(GrowFromEdge(top1, UP), GrowFromEdge(top2, DOWN), run_time=0.8)
        self.play(FadeIn(v1), FadeIn(v2), run_time=0.8)
        self.cap("在交叉之前打一个过孔，换到底层；过了 VCC 再打一个过孔回到顶层", 0.6)

        # 沿 SIG 所在的 x=0 把板子切开，移走右半边，露出剖面
        left = Group(slab(4, 5.2, TH, FR4, 0, x=-2), slab(4, 5.2, 0.04, MASK, TH / 2 + 0.005, x=-2), slab(4, 5.2, 0.04, MASK, -TH / 2 - 0.005, x=-2))
        right = Group(slab(4, 5.2, TH, MASK, 0, x=2))
        vl = trace([-3.3, 0], [0.16, 0], ZT, CU, 0.36)
        vr = Group(trace([0.16, 0], [3.3, 0], ZT, CU, 0.36), pads[1])
        self.remove(board, vcc); self.add(left, right, vl, vr)
        self.cap("沿着 SIG 把板子切开，看看里面")
        self.play(right.animate.shift(3 * RIGHT + 1.2 * OUT).set_opacity(0), vr.animate.shift(3 * RIGHT + 1.2 * OUT).set_opacity(0),
                  self.frame.animate.reorient(62, 72, 0).set_height(6.2), run_time=3)
        self.remove(right, vr)
        self.play(GrowFromCenter(bot), run_time=0.8)
        lb = self.label("SIG 底层段", DL, CUB)
        lb.shift(1.0 * UP)
        self.play(FadeIn(lb), run_time=0.4)
        self.cap("SIG 从 VCC 下面穿过去，中间隔着绝缘的基板（常见厚度 1.6 mm）", 1.2)

        path = [np.array(p) for p in ([0, 2.1, ZT + 0.06], [0, 0.95, ZT + 0.06], [0, 0.95, ZB - 0.06], [0, -0.95, ZB - 0.06], [0, -0.95, ZT + 0.06], [0, -2.1, ZT + 0.06])]
        dots = Group(*[Sphere(radius=0.09).set_color("#ffe9a8") for _ in range(4)])
        track = VMobject().set_points_as_corners(path)
        for d in dots:
            d.move_to(path[0])
        self.cap("过孔的孔壁镀了铜，电流沿着它从顶层流到底层，再流回顶层")
        self.play(LaggedStart(*[MoveAlongPath(d, track, rate_func=linear) for d in dots], lag_ratio=0.22), run_time=4)
        self.play(FadeOut(dots), run_time=0.3)

        self.play(self.frame.animate.reorient(90, 88, 0).set_height(4.4), run_time=3)
        self.cap("正对剖面看：顶层的 VCC 只剩一个小方块，SIG 从它下面绕过去", 1.8)
        self.play(self.frame.animate.reorient(48, 66, 0).set_height(6.6), run_time=2.5)
        self.cap("这就是电路板上的“立交”：同一网络靠过孔换层，不同网络靠基板隔开", 2.0)
        self.wait(0.5)


class ReturnPath(PBase):
    """四层板：顶层信号的回流贴着第 2 层地平面走；地平面上有缝时回流绕到缝的尽头。"""

    def construct(self):
        self.frame.reorient(-28, 64, 0)
        self.frame.set_height(8.6)
        W, Dp = 8, 4.4
        zs = [1.2, 0.4, -0.4, -1.2]
        names = [("L1 顶层：信号", CU), ("L2：地平面", CUB), ("L3：电源平面", "#c9a646"), ("L4 底层：信号", CU)]
        layers = Group(slab(W, Dp, 0.04, CUB, zs[1], 0.95), slab(W, Dp, 0.04, "#c9a646", zs[2], 0.55))
        def frame_at(z, col):
            pts = [np.array(p) for p in ([-W / 2, -Dp / 2, z], [W / 2, -Dp / 2, z], [W / 2, Dp / 2, z], [-W / 2, Dp / 2, z], [-W / 2, -Dp / 2, z])]
            return VMobject().set_points_as_corners(pts).set_stroke(col, 2, opacity=0.8)
        diel = VGroup(frame_at(zs[0], CU), frame_at(zs[3], CU))
        self.play(FadeIn(layers), ShowCreation(diel), run_time=1.2)
        self.cap("四层板拆开看（层间距放大了）：L2 是一整片地，L3 是电源")
        lab = VGroup(*[CN(n, 22, c) for n, c in names]).arrange(DOWN, aligned_edge=LEFT, buff=0.18)
        lab = boxed(lab, 0.7).to_corner(UL, buff=0.35)
        lab.fix_in_frame()
        self.play(FadeIn(lab), run_time=0.5)

        sig = trace([-3.6, 0.6], [3.6, 0.6], zs[0], CU, 0.12)
        src = slab(0.5, 0.5, 0.1, "#ffffff", zs[0], x=-3.6, y=0.6)
        ld = slab(0.5, 0.5, 0.1, "#ffffff", zs[0], x=3.6, y=0.6)
        self.play(GrowFromEdge(sig, LEFT), FadeIn(src), FadeIn(ld), run_time=1.2)
        self.cap("顶层一根信号线，从左边的发送端走到右边的接收端", 0.6)

        def run(path, color, n=5, t=3.2):
            track = VMobject().set_points_as_corners([np.array(p) for p in path])
            dots = Group(*[Sphere(radius=0.07).set_color(color) for _ in range(n)])
            for d in dots:
                d.move_to(path[0])
            self.play(LaggedStart(*[MoveAlongPath(d, track, rate_func=linear) for d in dots], lag_ratio=0.18), run_time=t)
            self.play(FadeOut(dots), run_time=0.3)

        zr = zs[1] + 0.06
        self.cap("信号电流向右流……")
        run([[-3.6, 0.6, zs[0] + 0.08], [3.6, 0.6, zs[0] + 0.08]], "#ffe9a8")
        self.cap("……回流在 L2 上贴着信号线正下方流回来，回路面积最小")
        ghost = DashedLine(np.array([3.6, 0.6, zr]), np.array([-3.6, 0.6, zr]), dash_length=0.12).set_stroke("#ffe9a8", 3)
        self.play(ShowCreation(ghost), run_time=0.6)
        run([[3.6, 0.6, zr], [-3.6, 0.6, zr]], "#7fe0ff")
        self.wait(0.4)

        slot = slab(0.28, 3.2, 0.06, BG, zs[1] + 0.005, x=0.3, y=0.4)
        slot.deactivate_depth_test()
        self.cap("如果为了走线，在地平面上切了一条缝……")
        self.play(FadeIn(slot), FadeOut(ghost), run_time=0.8)
        yend = 0.4 - 1.6 - 0.2
        detour = [[3.6, 0.6, zr], [0.6, 0.6, zr], [0.6, yend, zr], [0.0, yend, zr], [0.0, 0.6, zr], [-3.6, 0.6, zr]]
        dline = VMobject().set_points_as_corners([np.array(p) for p in detour]).set_stroke(HOT, 3)
        self.cap("……回流过不去，只好绕到缝的尽头再回来")
        self.play(ShowCreation(dline), run_time=1.2)
        run(detour, HOT, t=3.6)
        self.play(self.frame.animate.reorient(0, 0, 0).set_height(6.4), run_time=2.5)
        self.cap("俯视看：信号和回流围出的面积变大了，辐射和干扰都随之增加", 1.8)
        self.cap("所以布线时不只要看线连通没有，还要看它下面的地是否完整", 1.8)
