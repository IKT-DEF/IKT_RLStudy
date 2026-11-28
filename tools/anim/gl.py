# IKT 线性代数课程动画，用 3Blue1Brown 的 manimgl（https://github.com/3b1b/manim）制作
# 渲染：xvfb-run -a manimgl gl.py 场景名 -w --hd      输出在 videos/场景名.mp4
from manimlib import *
import numpy as np

FONT = "Droid Sans Fallback"   # Noto CJK 的个别字形在 manimgl 里填充有毛刺，这个字体没有
BG = "#14171c"
U_COL, V_COL, W_COL, R_COL, G_COL = "#f2c14e", "#58c4dd", "#ffffff", "#fc6255", "#83c167"


def CN(s, size=28, color=WHITE):
    t = Text(s, font=FONT, font_size=size, fill_color=color)
    t.set_fill(border_width=0)
    return t


def M(tex, size=36, color=WHITE):
    return Tex(tex, font_size=size, fill_color=color)


def boxed(mob, op=0.85):
    return VGroup(BackgroundRectangle(mob, color=BG, fill_opacity=op, buff=0.12), mob)


def arr(p, a, b, color, th=5):
    a3, b3 = p.c2p(*a), p.c2p(*b)
    if np.linalg.norm(b3 - a3) < 1e-6:
        b3 = a3 + 1e-3 * RIGHT
    return Arrow(a3, b3, buff=0, thickness=th, fill_color=color, max_tip_length_to_length_ratio=0.35)


class Base(Scene):
    camera_config = dict(background_color=BG)
    three_d = False

    def cap(self, text, wait=0.0, size=28):
        t = CN(text, size)
        g = boxed(t, 0.88).to_edge(DOWN, buff=0.25)
        if self.three_d:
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

    def tag(self, mob):
        if self.three_d:
            mob.fix_in_frame()
        return mob


class LinBase(Base):
    """手写的“线性变换场景”：所有跟着变换的对象都由当前矩阵 self.Mt 重新算出来。"""
    plane_cfg = dict(x_range=(-10, 10), y_range=(-6, 6))

    def setup(self):
        super().setup()
        self.Mt = np.identity(2)
        self.ghost = NumberPlane(**self.plane_cfg, background_line_style=dict(stroke_color=GREY_D, stroke_width=1, stroke_opacity=0.6),
                                 faded_line_ratio=0).set_opacity(0.5)
        self.base = NumberPlane(**self.plane_cfg, background_line_style=dict(stroke_color="#29ABCA", stroke_width=2, stroke_opacity=0.8), faded_line_ratio=1)
        self.plane = self.base.copy()
        self.add(self.ghost, self.plane)
        self.followers = []  # (mobject, 基准副本)

    def M3(self):
        m = np.identity(3); m[:2, :2] = self.Mt; return m

    def follow(self, mob):
        self.followers.append((mob, mob.copy()))
        return mob

    def vec(self, v, color, th=5):
        v = np.array(v, float)
        return always_redraw(lambda: Arrow(ORIGIN, np.append(self.Mt @ v, 0), buff=0, thickness=th, fill_color=color, max_tip_length_to_length_ratio=0.35))

    def pt(self, v, color, r=0.09):
        v = np.array(v, float)
        return always_redraw(lambda: Dot(np.append(self.Mt @ v, 0), fill_color=color, radius=r))

    def refresh(self):
        m = self.M3()
        self.plane.become(self.base.copy().apply_matrix(m, about_point=ORIGIN))
        for mob, base in self.followers:
            mob.become(base.copy().apply_matrix(m, about_point=ORIGIN))

    def transform(self, M, run_time=2.0):
        M0 = self.Mt.copy(); M1 = np.array(M, float) @ M0
        t = ValueTracker(0)
        def upd(_):
            s = smooth(t.get_value())
            self.Mt = M0 + (M1 - M0) * s
            self.refresh()
        dummy = Mobject(); dummy.add_updater(upd); self.add(dummy)
        self.play(t.animate.set_value(1), run_time=run_time, rate_func=linear)
        dummy.clear_updaters(); self.remove(dummy)
        self.Mt = M1; self.refresh()


# ---------------------------------------------------------------- 第 1 课
class Combo(Base):
    def construct(self):
        p = NumberPlane((-7, 7), (-3, 6), background_line_style=dict(stroke_color="#29ABCA", stroke_width=1.5, stroke_opacity=0.45), faded_line_ratio=0).scale(0.62).shift(DOWN * 0.6)
        self.add(p)
        u, v = np.array([2, 1]), np.array([-1, 1])
        au, bv = arr(p, (0, 0), u, U_COL), arr(p, (0, 0), v, V_COL)
        lu = boxed(M(R"u=(2,1)", 30, U_COL)).next_to(au.get_end(), RIGHT, 0.1)
        lv = boxed(M(R"v=(-1,1)", 30, V_COL)).next_to(bv.get_end(), LEFT, 0.1)
        self.cap("两个向量 u、v：箭头从原点出发")
        self.play(GrowArrow(au), GrowArrow(bv), FadeIn(lu), FadeIn(lv))
        self.wait(0.5)
        self.cap("先数乘：2u 沿 u 的方向拉长 2 倍")
        self.play(FadeOut(lu), FadeOut(lv), Transform(au, arr(p, (0, 0), 2 * u, U_COL)))
        self.cap("再把 3v 接在 2u 的终点上：首尾相接")
        self.play(Transform(bv, arr(p, 2 * u, 2 * u + 3 * v, V_COL)))
        w = arr(p, (0, 0), 2 * u + 3 * v, W_COL)
        lw = boxed(M(R"2u+3v=(1,5)", 32)).next_to(w.get_end(), RIGHT, 0.15)
        self.play(GrowArrow(w), FadeIn(lw))
        self.wait(1)
        self.play(*map(FadeOut, (au, bv, w, lw)))
        self.cap("换不同的 a、b，终点 au + bv 能走到哪里？先试所有整数 a、b")
        pts = VGroup(*[Dot(p.c2p(*(i * u + j * v)), fill_color=G_COL, radius=0.06)
                       for i in range(-6, 7) for j in range(-6, 7) if abs((i * u + j * v)[0]) <= 7 and -3 <= (i * u + j * v)[1] <= 6])
        self.play(LaggedStartMap(FadeIn, pts, lag_ratio=0.02), run_time=2.5)
        self.cap("整数 a、b 得到一张斜的网格点；a、b 取遍所有实数，就把网格填满")
        a_, b_ = ValueTracker(-1.5), ValueTracker(-1)
        A = always_redraw(lambda: arr(p, (0, 0), a_.get_value() * u, U_COL, 4))
        B = always_redraw(lambda: arr(p, a_.get_value() * u, a_.get_value() * u + b_.get_value() * v, V_COL, 4))
        dot = always_redraw(lambda: Dot(p.c2p(*(a_.get_value() * u + b_.get_value() * v)), fill_color=W_COL, radius=0.08))
        self.add(A, B, dot)
        for aa, bb in [(1.3, -0.4), (0.7, 2.6), (-1.2, 1.8), (1.6, 3.1)]:
            self.play(a_.animate.set_value(aa), b_.animate.set_value(bb), run_time=1.0)
        self.cap("u、v 不共线：线性组合可以到达平面上的每一个点", 1)
        self.play(*map(FadeOut, (A, B, dot, pts)))
        self.cap("如果第二个向量和 u 共线，比如 (4, 2)，就只能停在一条直线上")
        line = Line(p.c2p(-7, -3.5), p.c2p(7, 3.5), stroke_color=R_COL, stroke_width=4)
        a1, a2 = arr(p, (0, 0), u, U_COL), arr(p, (0, 0), (4, 2), R_COL)
        self.play(GrowArrow(a2), GrowArrow(a1))
        self.play(ShowCreation(line), run_time=1.5)
        self.wait(1.5)


# ---------------------------------------------------------------- 第 2 课
class Planes3D(Base):
    three_d = True

    def plane(self, n, d, color, size=3.2):
        n = np.array(n, float); n /= np.linalg.norm(n)
        a = np.cross(n, [0, 0, 1]) if abs(n[2]) < 0.9 else np.cross(n, [1, 0, 0])
        a /= np.linalg.norm(a); b = np.cross(n, a); c = n * d
        s = ParametricSurface(lambda x, y: c + x * a + y * b, u_range=(-size / 2, size / 2), v_range=(-size / 2, size / 2), resolution=(4, 4))
        s.set_color(color, opacity=0.55)
        return s

    def show(self, planes, text, extra=()):
        self.cap(text)
        self.play(*[ShowCreation(p) for p in planes], run_time=1.6)
        for e in extra:
            self.play(FadeIn(e))
        self.play(self.frame.animate.increment_theta(-70 * DEGREES), run_time=4.5)
        self.play(*[FadeOut(p) for p in planes], *[FadeOut(e) for e in extra])

    def construct(self):
        self.frame.reorient(-40, 65, 0)
        self.frame.set_height(7)
        ax = ThreeDAxes((-2, 2), (-2, 2), (-2, 2), width=4, height=4, depth=4)
        ax.set_opacity(0.5)
        self.add(ax)
        t = self.tag(boxed(CN("三个未知数：每个方程是空间里的一个平面", 30)).to_edge(UP, buff=0.3))
        self.play(FadeIn(t))
        P = [self.plane([0, 0, 1], 0, U_COL), self.plane([1, 0, 0], 0, V_COL), self.plane([0, 1, 0], 0, R_COL)]
        self.show(P, "交于一点：唯一解", [Sphere(radius=0.09).set_color(WHITE)])
        s3 = np.sqrt(3)
        P = [self.plane([0, 1, 0], -0.8, U_COL), self.plane([s3, -1, 0], -0.8, V_COL), self.plane([-s3, -1, 0], -0.8, R_COL)]
        self.show(P, "两两相交成三条平行线，但没有公共点：无解")
        P = [self.plane([1, 0, 0], 0, U_COL), self.plane([0, 1, 0], 0, V_COL), self.plane([1, -1, 0], 0, R_COL)]
        self.show(P, "三个平面绕着同一条直线：无穷多解", [Line(np.array([0, 0, -1.8]), np.array([0, 0, 1.8]), stroke_color=WHITE, stroke_width=5)])
        P = [self.plane([0, 0, 1], -0.8, U_COL), self.plane([0, 0, 1], 0, V_COL), self.plane([1, 0, 0], 0, R_COL)]
        self.show(P, "有两个平面平行：无解。情况太多，画图很快就不够用，所以要靠消元")


# ---------------------------------------------------------------- 第 3 课
class ColumnMachine(Base):
    def construct(self):
        ax = Axes((0, 12, 2), (0, 30, 5), width=6.2, height=6.2, axis_config=dict(stroke_color=GREY_B)).shift(LEFT * 2.6 + UP * 0.35)
        ax.add_coordinate_labels(font_size=20)
        xl = CN("头", 22).next_to(ax.x_axis, RIGHT, 0.1); yl = CN("脚", 22).next_to(ax.y_axis, UP, 0.1)
        self.add(ax, xl, yl)
        eq = M(R"\begin{bmatrix}1&1\\2&4\end{bmatrix}\begin{bmatrix}x\\y\end{bmatrix}=x\begin{bmatrix}1\\2\end{bmatrix}+y\begin{bmatrix}1\\4\end{bmatrix}", 34).to_edge(RIGHT, buff=0.4).shift(UP * 2.2)
        self.add(eq)
        self.cap("一只鸡 = (1 个头, 2 只脚)，一只兔 = (1 个头, 4 只脚)：矩阵的两列")
        c1, c2 = arr(ax, (0, 0), (1, 2), U_COL), arr(ax, (0, 0), (1, 4), V_COL)
        self.play(GrowArrow(c1), GrowArrow(c2)); self.wait(0.6); self.play(FadeOut(c1), FadeOut(c2))
        self.cap("6 只鸡：把鸡的向量首尾相接 6 次")
        pos = np.array([0, 0]); ch = VGroup()
        for _ in range(6):
            a = arr(ax, pos, pos + [1, 2], U_COL, 4); self.play(GrowArrow(a), run_time=0.25); ch.add(a); pos = pos + [1, 2]
        self.cap("再接上 4 只兔")
        for _ in range(4):
            a = arr(ax, pos, pos + [1, 4], V_COL, 4); self.play(GrowArrow(a), run_time=0.3); ch.add(a); pos = pos + [1, 4]
        d = Dot(ax.c2p(10, 28), fill_color=WHITE)
        r = M(R"6\begin{bmatrix}1\\2\end{bmatrix}+4\begin{bmatrix}1\\4\end{bmatrix}=\begin{bmatrix}10\\28\end{bmatrix}", 34).next_to(eq, DOWN, 0.6)
        self.play(FadeIn(d), Write(r))
        self.cap("矩阵乘向量 = 按输入的数量把各列加起来。解方程 = 反过来问要几只", 1.5)
        self.play(*map(FadeOut, (ch, d, r)))
        self.cap("换成人和鸡：两列都是 (1, 2)")
        line = Line(ax.c2p(0, 0), ax.c2p(12, 24), stroke_color=R_COL, stroke_width=4)
        self.play(ShowCreation(line))
        bad = Dot(ax.c2p(3, 8), fill_color=R_COL); bl = CN("3 个头 8 只脚？", 22, R_COL).next_to(bad, UL, 0.1)
        self.cap("所有输出都在这条直线上：(3, 8) 凑不出来，无解")
        self.play(FadeIn(bad), FadeIn(bl)); self.wait(1.2)
        self.cap("而线上的点有很多种凑法：一个人换成一只鸡，头和脚都不变，无穷多解", 2)


# ---------------------------------------------------------------- 第 4 课
class GridTransform(LinBase):
    def construct(self):
        sq = self.follow(Polygon(ORIGIN, RIGHT, UR, UP, stroke_width=0).set_fill(G_COL, 0.35))
        i, j = self.vec([1, 0], U_COL), self.vec([0, 1], V_COL)
        self.add(sq, i, j)
        self.cap("黄色 e₁ = (1, 0)，蓝色 e₂ = (0, 1)，绿色是单位正方形")
        self.wait(1)
        m = boxed(M(R"S=\begin{bmatrix}1&1\\0&1\end{bmatrix}", 36)).to_corner(UL)
        self.play(FadeIn(m))
        self.cap("剪切 S：e₁ 不动，e₂ 被送到 (1, 1)，也就是 S 的第 2 列")
        self.transform([[1, 1], [0, 1]])
        self.cap("网格线仍然平行、等距，原点不动：这就是线性变换", 1.2)
        m2 = boxed(M(R"R=\begin{bmatrix}0&-1\\1&0\end{bmatrix}", 36)).next_to(m, DOWN, aligned_edge=LEFT)
        self.play(FadeIn(m2))
        self.cap("再旋转 90°（矩阵 R）：先 S 后 R，合起来是 RS")
        self.transform([[0, -1], [1, 0]])
        res = boxed(M(R"RS=\begin{bmatrix}0&-1\\1&1\end{bmatrix}", 36)).to_corner(UR)
        self.play(FadeIn(res)); self.wait(1.2)
        self.cap("撤销，换个顺序：先 R 后 S")
        self.transform(np.linalg.inv(self.Mt), run_time=1.2)
        self.transform([[0, -1], [1, 0]])
        self.transform([[1, 1], [0, 1]])
        res2 = boxed(M(R"SR=\begin{bmatrix}1&-1\\1&0\end{bmatrix}", 36)).next_to(res, DOWN, aligned_edge=RIGHT)
        self.play(FadeIn(res2))
        self.cap("两种顺序得到的图形不一样：RS ≠ SR，矩阵乘法不能交换", 2)


# ---------------------------------------------------------------- 第 5 课
class ShearArea(Base):
    def construct(self):
        p = NumberPlane((-2, 6), (-1, 4), background_line_style=dict(stroke_color="#29ABCA", stroke_width=1.5, stroke_opacity=0.4), faded_line_ratio=0).scale(1.05).shift(LEFT * 2.2 + DOWN * 0.6)
        self.add(p)
        S = dict(u=np.array([3.0, 1.0]), v=np.array([1.0, 2.0]))
        poly = always_redraw(lambda: Polygon(p.c2p(0, 0), p.c2p(*S["u"]), p.c2p(*(S["u"] + S["v"])), p.c2p(*S["v"]),
                                             stroke_color=G_COL, stroke_width=2).set_fill(G_COL, 0.35))
        au = always_redraw(lambda: arr(p, (0, 0), S["u"], U_COL))
        av = always_redraw(lambda: arr(p, (0, 0), S["v"], V_COL))
        info = boxed(M(R"u=(a,c)=(3,1),\quad v=(b,d)=(1,2)", 32)).to_corner(UR).shift(DOWN * 0.2)
        self.add(poly, au, av)
        self.play(FadeIn(info))
        self.cap("两列 u、v 张成一个平行四边形，它的面积就是行列式"); self.wait(0.8)

        def slide(key, target, run_time=2):
            start = S[key].copy(); t = ValueTracker(0)
            d = Mobject(); d.add_updater(lambda m: S.__setitem__(key, start + (target - start) * t.get_value())); self.add(d)
            self.play(t.animate.set_value(1), run_time=run_time)
            d.clear_updaters(); self.remove(d)
        self.cap("把 v 加上 u 的倍数：顶边沿着平行于 u 的直线滑动，同底等高，面积不变")
        slide("v", np.array([0.0, 5 / 3]))
        s1 = boxed(M(R"v'=v-\tfrac13u=\left(0,\tfrac53\right)", 32)).next_to(info, DOWN, 0.3)
        self.play(FadeIn(s1))
        self.cap("再把 u 加上 v' 的倍数，让它躺平：面积还是不变")
        slide("u", np.array([3.0, 0.0]))
        s2 = boxed(M(R"u'=u-\tfrac35v'=(3,0)", 32)).next_to(s1, DOWN, 0.3)
        self.play(FadeIn(s2))
        area = boxed(M(R"S=3\times\tfrac53=5=3\cdot2-1\cdot1=ad-bc", 34)).next_to(s2, DOWN, 0.45)
        self.cap("变成了长方形：底 3、高 5/3，面积 5，正好是 ad − bc")
        self.play(FadeIn(area)); self.wait(1.2)
        self.cap("这两步“滑动”就是消元：行列式不变，最后只要算对角线乘积", 2)


# ---------------------------------------------------------------- 第 6 课
class Inverse(LinBase):
    def construct(self):
        A = np.array([[1, 1], [-0.5, 1]]); b = np.array([2.0, 0.5]); x = np.linalg.solve(A, b)
        d = self.pt(x, U_COL); self.add(d)
        m = boxed(M(R"A=\begin{bmatrix}1&1\\-\tfrac12&1\end{bmatrix}", 36)).to_corner(UL)
        self.play(FadeIn(m))
        self.cap("A 把方格网变成斜网格，点 x 被送到 b = Ax")
        self.transform(A)
        bl = boxed(M("b", 36, U_COL)).next_to(d, UR, 0.05); self.play(FadeIn(bl))
        self.cap("解 Ax = b：把斜网格“拉回”成方格，b 回到的位置就是 x = A⁻¹b")
        self.play(FadeOut(bl))
        self.transform(np.linalg.inv(A))
        xl = boxed(M(R"x=A^{-1}b", 34, U_COL)).next_to(d, UR, 0.05); self.play(FadeIn(xl)); self.wait(1)
        self.play(FadeOut(xl), FadeOut(d))
        self.cap("但投影把整个平面压到 x 轴上")
        d1 = self.pt([1, 2], R_COL, 0.11)
        d2 = self.pt([1, -1.5], V_COL, 0.08)
        self.play(FadeIn(d1), FadeIn(d2))
        self.transform([[1, 0], [0, 0]])
        self.cap("(1, 2) 和 (1, −1.5) 落到了同一点：分不开，也就撤销不了。det = 0 的矩阵不可逆", 2.5)


# ---------------------------------------------------------------- 第 7 课
class Span3D(Base):
    three_d = True

    def construct(self):
        self.frame.reorient(-30, 70, 0); self.frame.set_height(7)
        ax = ThreeDAxes((-3, 3), (-3, 5), (-3, 3), width=6, height=8, depth=6); ax.set_opacity(0.4)
        ax.shift(-ax.c2p(0, 0, 0))   # 让坐标原点和画面原点重合
        self.add(ax)
        a1, a2, a3, a4 = (np.array(v, float) for v in ([1, 2, -1], [2, 4, -2], [0, 1, 1], [1, 4, 1]))
        def V(v, c):
            end = ax.c2p(*v)
            return Group(Line(ORIGIN, end, stroke_color=c, stroke_width=7), Sphere(radius=0.08).set_color(c).move_to(end))
        leg = VGroup(*[CN(t, 24, c) for t, c in (("黄 a₁=(1,2,−1)", U_COL), ("红 a₂=(2,4,−2)", R_COL), ("蓝 a₃=(0,1,1)", V_COL), ("白 a₄=(1,4,1)", W_COL))]).arrange(DOWN, aligned_edge=LEFT, buff=0.15)
        leg = self.tag(boxed(leg).to_corner(UL))
        self.play(FadeIn(leg))
        self.cap("四个三维向量 a₁、a₂、a₃、a₄")
        A1, A3 = V(a1, U_COL), V(a3, V_COL)
        self.play(ShowCreation(A1[0]), FadeIn(A1[1]), ShowCreation(A3[0]), FadeIn(A3[1]))
        self.cap("a₁ 和 a₃ 不共线，它们的线性组合铺成一个平面")
        pl = ParametricSurface(lambda s_, t: ax.c2p(*(s_ * a1 + t * a3)), u_range=(-1.3, 1.3), v_range=(-1.3, 1.6), resolution=(8, 8))
        pl.set_color(G_COL, opacity=0.3)
        self.play(ShowCreation(pl), self.frame.animate.increment_theta(-20 * DEGREES), run_time=2)
        self.cap("a₂ = 2a₁：和 a₁ 共线，没有带来新方向")
        A2 = V(a2, R_COL); self.play(ShowCreation(A2[0]), FadeIn(A2[1]), self.frame.animate.increment_theta(-25 * DEGREES), run_time=2)
        self.cap("a₄ = a₁ + 2a₃：也落在这个平面里")
        A4 = V(a4, W_COL)
        path = VGroup(DashedLine(ax.c2p(*a1), ax.c2p(*(a1 + a3)), stroke_color=V_COL), DashedLine(ax.c2p(*(a1 + a3)), ax.c2p(*a4), stroke_color=V_COL))
        self.play(ShowCreation(A4[0]), FadeIn(A4[1]), ShowCreation(path), self.frame.animate.increment_theta(-25 * DEGREES), run_time=2.5)
        self.cap("转到侧面看：四个向量都贴在同一个平面里")
        n = np.cross(a1, a3); d = np.cross(n, [0, 0, 1.0]); d /= np.linalg.norm(d)
        # 找一个水平视角，让视线落在平面内：平面侧过来就变成一条线
        probe = self.frame.copy(); best = None
        for th in np.arange(-180, 180, 0.5):
            probe.reorient(th, 90, 0)
            loc = probe.get_implied_camera_location() - probe.get_center()
            sc = abs(np.dot(loc / np.linalg.norm(loc), n))
            if best is None or sc < best[0]: best = (sc, th)
        self.play(self.frame.animate.reorient(best[1], 90, 0), run_time=3)
        self.wait(1)
        self.cap("只张成一个平面（2 维）：秩 = 2，{a₁, a₃} 是极大无关组", 2)


# ---------------------------------------------------------------- 第 8 课
class NullSpace(LinBase):
    def construct(self):
        d = np.array([-2, 1.0]) / np.sqrt(5); sh = np.array([1.0, 0.0])
        P = lambda v: np.append(v, 0)
        null = self.follow(Line(P(-7 * d), P(7 * d), stroke_color=R_COL, stroke_width=5))
        par = self.follow(Line(P(sh - 7 * d), P(sh + 7 * d), stroke_color=U_COL, stroke_width=5))
        dn = VGroup(*[self.pt(k * 1.2 * d, R_COL, 0.07) for k in range(-3, 4)])
        dp = VGroup(*[self.pt(sh + k * 1.2 * d, U_COL, 0.07) for k in range(-3, 4)])
        m = boxed(M(R"A=\begin{bmatrix}1&2\\2&4\end{bmatrix}", 36)).to_corner(UL)
        self.play(FadeIn(m))
        self.cap("红线：所有满足 Ax = 0 的输入，即 (−2, 1) 的倍数，叫零空间")
        self.play(ShowCreation(null), FadeIn(dn))
        self.cap("黄线：和它平行、经过 (1, 0) 的直线")
        self.play(ShowCreation(par), FadeIn(dp)); self.wait(0.6)
        self.cap("做变换：整个平面被压成一条线，像拧毛巾一样")
        self.transform([[1, 2], [2, 4]], run_time=3)
        o = boxed(M(R"(0,0)", 30, R_COL)).next_to(ORIGIN, DL, 0.12); q = boxed(M(R"(1,2)", 30, U_COL)).next_to(np.array([1, 2, 0]), RIGHT, 0.15)
        self.play(FadeIn(o), FadeIn(q))
        self.cap("红线整条被压到原点，黄线整条被压到同一点 (1, 2)", 1.5)
        self.cap("所以 Ax = (1, 2) 的全部解 = 一个特解 + 零空间里的任意向量", 2.5)


# ---------------------------------------------------------------- 第 9 课
class ChangeBasis(Base):
    def construct(self):
        p = NumberPlane((-2, 6), (-3, 4), background_line_style=dict(stroke_color="#29ABCA", stroke_width=1.5, stroke_opacity=0.45), faded_line_ratio=0).scale(0.95).shift(LEFT * 1.8 + DOWN * 0.3)
        self.add(p)
        dot = Dot(p.c2p(4, 2), fill_color=W_COL, radius=0.08)
        lab = boxed(M("p", 34)).next_to(dot, UR, 0.05)
        self.cap("点 p 在标准坐标纸上的坐标是 (4, 2)：向右走 4 格，向上走 2 格")
        self.play(FadeIn(dot), FadeIn(lab))
        e1, e2 = arr(p, (0, 0), (4, 0), U_COL), arr(p, (4, 0), (4, 2), V_COL)
        self.play(GrowArrow(e1)); self.play(GrowArrow(e2)); self.wait(0.6); self.play(FadeOut(e1), FadeOut(e2))
        self.cap("换一组基 b₁ = (1, 1)、b₂ = (1, −1)，画出新的坐标纸")
        b1, b2 = np.array([1, 1.0]), np.array([1, -1.0])
        x0, x1, y0, y1 = -2, 6, -3, 4
        def clip(a, b):
            a = np.array(a, float); dd = np.array(b, float) - a; t0, t1 = 0.0, 1.0
            for pp, q in ((-dd[0], a[0] - x0), (dd[0], x1 - a[0]), (-dd[1], a[1] - y0), (dd[1], y1 - a[1])):
                if pp == 0:
                    if q < 0: return None
                else:
                    r = q / pp
                    if pp < 0: t0 = max(t0, r)
                    else: t1 = min(t1, r)
            return None if t0 >= t1 else Line(p.c2p(*(a + t0 * dd)), p.c2p(*(a + t1 * dd)), stroke_color=G_COL, stroke_width=1.5, stroke_opacity=0.8)
        lines = VGroup()
        for k in range(-8, 9):
            for A_, B_ in ((k * b1 - 9 * b2, k * b1 + 9 * b2), (k * b2 - 9 * b1, k * b2 + 9 * b1)):
                l = clip(A_, B_)
                if l is not None: lines.add(l)
        self.play(ShowCreation(lines), run_time=2)
        B1, B2 = arr(p, (0, 0), b1, U_COL), arr(p, (0, 0), b2, V_COL)
        self.play(GrowArrow(B1), GrowArrow(B2))
        self.cap("沿 b₁ 走 3 步，再沿 b₂ 走 1 步，也正好到 p")
        for a in [*[arr(p, k * b1, (k + 1) * b1, U_COL, 4) for k in range(3)], arr(p, 3 * b1, 3 * b1 + b2, V_COL, 4)]:
            self.play(GrowArrow(a), run_time=0.45)
        r = boxed(M(R"p=4e_1+2e_2=3b_1+1b_2", 34)).to_corner(UR)
        self.play(FadeIn(r))
        self.cap("同一个点：标准坐标 (4, 2)，新坐标 (3, 1)。点没动，换的是坐标纸", 2.5)


# ---------------------------------------------------------------- 第 10 课
class Eigen(LinBase):
    plane_cfg = dict(x_range=(-14, 14), y_range=(-9, 9))

    def construct(self):
        A = np.array([[4, 1], [2, 3]]) / 2.0
        m = boxed(M(R"A=\tfrac12\begin{bmatrix}4&1\\2&3\end{bmatrix}", 36)).to_corner(UL)
        self.play(FadeIn(m))
        vs = [1.4 * np.array([np.cos(np.radians(t)), np.sin(np.radians(t))]) for t in range(0, 180, 20)]
        e1 = np.array([1, 1]) / np.sqrt(2) * 1.4; e2 = np.array([1, -2]) / np.sqrt(5) * 1.4
        self.cap("画出一圈向量，每个向量都带着它原来所在的直线（虚线）")
        spans = VGroup(*[DashedLine(np.append(-5 * v, 0), np.append(5 * v, 0), dash_length=0.12, stroke_color=GREY_B, stroke_width=1.5) for v in vs])
        arrs = [self.vec(v, V_COL, 4) for v in vs]
        sp1 = Line(np.append(-6 * e1, 0), np.append(6 * e1, 0), stroke_color=U_COL, stroke_width=3)
        sp2 = Line(np.append(-6 * e2, 0), np.append(6 * e2, 0), stroke_color=G_COL, stroke_width=3)
        a1, a2 = self.vec(e1, U_COL, 6), self.vec(e2, G_COL, 6)
        self.play(ShowCreation(spans), *[FadeIn(a) for a in arrs])
        self.play(ShowCreation(sp1), ShowCreation(sp2), FadeIn(a1), FadeIn(a2))
        self.cap("变换以后：大多数向量都离开了自己的直线")
        self.transform(A, run_time=3)
        self.cap("只有黄、绿两个方向还留在原来的直线上：它们是特征向量", 1.5)
        l1 = boxed(M(R"A\begin{bmatrix}1\\1\end{bmatrix}=\tfrac52\begin{bmatrix}1\\1\end{bmatrix}", 32, U_COL)).to_corner(UR)
        l2 = boxed(M(R"A\begin{bmatrix}1\\-2\end{bmatrix}=1\cdot\begin{bmatrix}1\\-2\end{bmatrix}", 32, G_COL)).next_to(l1, DOWN, aligned_edge=RIGHT)
        self.play(FadeIn(l1), FadeIn(l2))
        self.cap("黄色拉长 2.5 倍，绿色长度不变：这个倍数就是特征值", 2.5)


class EigenSplit(Base):
    def construct(self):
        p = NumberPlane((-1, 8), (-5, 6), background_line_style=dict(stroke_color="#29ABCA", stroke_width=1.5, stroke_opacity=0.4), faded_line_ratio=0).scale(0.62).shift(LEFT * 2.5 + DOWN * 0.2)
        self.add(p)
        eq = boxed(M(R"A=\begin{bmatrix}4&1\\2&3\end{bmatrix}", 34)).to_corner(UR); self.add(eq)
        self.cap("不看矩阵，只用特征方向和倍数，算出 (2, −1) 被送到哪")
        x = arr(p, (0, 0), (2, -1), W_COL); self.play(GrowArrow(x))
        self.cap("第一步：拆成两个特征方向 (2, −1) = (1, 1) + (1, −2)")
        c1, c2 = arr(p, (0, 0), (1, 1), U_COL), arr(p, (1, 1), (2, -1), G_COL)
        self.play(GrowArrow(c1), GrowArrow(c2)); self.wait(0.6)
        self.cap("第二步：各自伸缩。(1, 1) 方向 ×5，(1, −2) 方向 ×2")
        self.play(Transform(c1, arr(p, (0, 0), (5, 5), U_COL)), Transform(c2, arr(p, (5, 5), (7, 1), G_COL)), run_time=1.6)
        self.cap("第三步：加起来 (5, 5) + (2, −4) = (7, 1)")
        r = arr(p, (0, 0), (7, 1), R_COL); self.play(GrowArrow(r))
        chk = boxed(M(R"A\begin{bmatrix}2\\-1\end{bmatrix}=\begin{bmatrix}7\\1\end{bmatrix}", 34)).next_to(eq, DOWN, 0.3, aligned_edge=RIGHT)
        self.play(FadeIn(chk))
        self.cap("和直接计算一样。拆开、伸缩、合起来，正是 P⁻¹、Λ、P 三步", 2.5)


# ---------------------------------------------------------------- 第 11 课
class LeastSquares(Base):
    def construct(self):
        ax = Axes((-1, 4, 1), (0, 5.2, 1), width=7, height=5.2, axis_config=dict(stroke_color=GREY_B)).shift(LEFT * 2 + UP * 0.3)
        ax.add_coordinate_labels(font_size=20)
        self.add(ax)
        pts = [(0, 1), (1, 3), (2, 4), (3, 4)]
        self.play(FadeIn(VGroup(*[Dot(ax.c2p(*q), fill_color=W_COL, radius=0.08) for q in pts])))
        a, b = ValueTracker(2.5), ValueTracker(0.0)
        f = lambda x: a.get_value() + b.get_value() * x
        line = always_redraw(lambda: Line(ax.c2p(-0.5, f(-0.5)), ax.c2p(3.6, f(3.6)), stroke_color=V_COL, stroke_width=4))
        res = always_redraw(lambda: VGroup(*[Line(ax.c2p(x, y), ax.c2p(x, f(x)), stroke_color=R_COL, stroke_width=4) for x, y in pts]))
        sse = lambda: sum((y - f(x)) ** 2 for x, y in pts)
        lab = CN("残差平方和", 26); num = DecimalNumber(sse(), num_decimal_places=2, font_size=36)
        num.add_updater(lambda m: m.set_value(sse()))
        g = VGroup(lab, num).arrange(RIGHT, buff=0.2).to_corner(UR)
        self.cap("4 个点不在一条直线上。先随便画一条直线，红线是竖直方向的误差（残差）")
        self.play(ShowCreation(line), ShowCreation(res), FadeIn(g)); self.wait(0.6)
        self.cap("调整截距和斜率，残差平方和跟着变")
        for aa, bb in [(1.0, 1.6), (2.0, 0.6), (1.2, 1.2)]:
            self.play(a.animate.set_value(aa), b.animate.set_value(bb), run_time=1.2)
        self.cap("正规方程给出的最好直线：y = 1.5 + x，残差平方和最小，等于 1")
        self.play(a.animate.set_value(1.5), b.animate.set_value(1.0), run_time=1.5)
        eq = boxed(M(R"A^{\mathrm T}A\begin{bmatrix}a\\b\end{bmatrix}=A^{\mathrm T}y", 34)).next_to(g, DOWN, 0.35, aligned_edge=RIGHT)
        self.play(FadeIn(eq)); self.wait(2)


class Projection3D(Base):
    three_d = True

    def construct(self):
        self.frame.reorient(-55, 65, 0); self.frame.set_height(6)
        pl = ParametricSurface(lambda s, t: np.array([s, t, 0]), u_range=(-2.5, 2.5), v_range=(-2.5, 2.5), resolution=(6, 6))
        pl.set_color(G_COL, opacity=0.35)
        bvec, proj = np.array([1.5, 1.0, 2.0]), np.array([1.5, 1.0, 0])
        def V(v, c):
            a = Arrow(ORIGIN, v, buff=0, thickness=4, fill_color=c); a.set_perpendicular_to_camera(self.frame); return a
        self.cap("绿色平面：A 的列空间，Ax 只能落在这里")
        self.play(ShowCreation(pl))
        self.cap("b 不在这个平面上，所以 Ax = b 无解")
        B = V(bvec, U_COL); self.play(GrowArrow(B))
        self.cap("离 b 最近的点：从 b 向平面作垂线，垂足就是投影")
        err = DashedLine(bvec, proj, stroke_color=R_COL, stroke_width=4)
        self.play(ShowCreation(err)); P_ = V(proj, V_COL); self.play(GrowArrow(P_))
        self.cap("误差 b − Ax 垂直于整个列空间：Aᵀ(b − Ax) = 0，这就是正规方程")
        self.play(self.frame.animate.increment_theta(-80 * DEGREES), run_time=5)


# ---------------------------------------------------------------- 第 12 课
class QuadAxes(Base):
    def construct(self):
        st = dict(stroke_color="#29ABCA", stroke_width=1.5, stroke_opacity=0.45)
        p = NumberPlane((-3, 3), (-2.2, 2.2), background_line_style=st, faded_line_ratio=0).scale(1.5).shift(LEFT * 1.6)
        self.add(p)
        eq = boxed(M(R"2x^2+2xy+2y^2=1", 36)).to_corner(UR); self.play(FadeIn(eq))
        ell = Ellipse(width=2 * 1.5, height=2 / np.sqrt(3) * 1.5, stroke_color=U_COL, stroke_width=5).rotate(-45 * DEGREES).move_to(p.c2p(0, 0))
        self.cap("有交叉项 xy：等值线是一个斜着的椭圆")
        self.play(ShowCreation(ell))
        d1 = DashedLine(p.c2p(-2, -2), p.c2p(2, 2), stroke_color=G_COL); d2 = DashedLine(p.c2p(-2, 2), p.c2p(2, -2), stroke_color=G_COL)
        self.cap("它的两条对称轴正好是特征向量 (1, 1)、(1, −1) 的方向，互相垂直")
        self.play(ShowCreation(d1), ShowCreation(d2)); self.wait(0.6)
        self.cap("把坐标轴转 45°，对准这两条轴")
        grp = VGroup(p, ell, d1, d2)
        self.play(Rotate(grp, -45 * DEGREES, about_point=p.c2p(0, 0)), run_time=2.5)
        eq2 = boxed(M(R"3u^2+v^2=1", 36)).next_to(eq, DOWN, 0.3, aligned_edge=RIGHT); self.play(FadeIn(eq2))
        self.cap("在新坐标里交叉项消失：标准形 3u² + v²，系数就是特征值 3 和 1", 2)
        self.play(*map(FadeOut, (grp, eq, eq2)))
        p2 = NumberPlane((-4, 4), (-3, 3), background_line_style=st, faded_line_ratio=0).shift(LEFT * 1.6)
        h1 = p2.get_graph(lambda x: 1 / x, x_range=(0.28, 3.6), stroke_color=V_COL, stroke_width=4)
        h2 = p2.get_graph(lambda x: 1 / x, x_range=(-3.6, -0.28), stroke_color=V_COL, stroke_width=4)
        e3 = boxed(M(R"xy=1,\quad A=\begin{bmatrix}0&\tfrac12\\\tfrac12&0\end{bmatrix}", 34)).to_corner(UR)
        self.play(FadeIn(p2), ShowCreation(h1), ShowCreation(h2), FadeIn(e3))
        self.cap("反比例函数 xy = 1：特征值 1/2 和 −1/2，一正一负")
        g2 = VGroup(p2, h1, h2)
        self.play(Rotate(g2, -45 * DEGREES, about_point=p2.c2p(0, 0)), run_time=2.5)
        e4 = boxed(M(R"u^2-v^2=2", 36)).next_to(e3, DOWN, 0.3, aligned_edge=RIGHT); self.play(FadeIn(e4))
        self.cap("转正以后是标准的双曲线 u² − v² = 2", 2.5)


class BowlSaddle(Base):
    three_d = True

    def construct(self):
        self.frame.reorient(-45, 62, 0); self.frame.set_height(7.5)
        ax = ThreeDAxes((-2, 2), (-2, 2), (-2, 3), width=5, height=5, depth=4); ax.set_opacity(0.4)
        self.add(ax)
        f1 = lambda x, y: 0.3 * (2 * x * x + 2 * x * y + 2 * y * y)
        f2 = lambda x, y: 0.3 * (x * x + 4 * x * y + y * y)
        def surf(f, c):
            s = ParametricSurface(lambda u, v: ax.c2p(u, v, f(u, v)), u_range=(-1.3, 1.3), v_range=(-1.3, 1.3), resolution=(41, 41))
            s.set_color(c, opacity=0.85)
            mesh = SurfaceMesh(s, resolution=(11, 11)); mesh.set_stroke(WHITE, 0.5, 0.35)
            return Group(s, mesh)
        S1, S2 = surf(f1, V_COL), surf(f2, R_COL)
        self.cap("f = 2x² + 2xy + 2y²：特征值 3、1 都为正，是一只碗（正定，稳定）")
        self.play(ShowCreation(S1[0]), FadeIn(S1[1]), run_time=2)
        self.play(self.frame.animate.increment_theta(-60 * DEGREES), run_time=4)
        self.cap("f = x² + 4xy + y²：特征值 3、−1 一正一负，是马鞍面（不定，不稳定）")
        self.play(FadeOut(S1), FadeIn(S2), run_time=1.5)
        self.play(self.frame.animate.increment_theta(-70 * DEGREES), run_time=4.5)
