/* IKT 软件分支 · 算法单元（阶段 1–3 + 二分实验台）
   所有 C++ 代码均已用 g++ -std=c++17 编译，并与暴力解 / std::lower_bound 随机对拍。 */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 选择题每次显示都打乱选项顺序；返回 [选项, 原下标]，单选框的 value 仍是原下标，判分和答题记录不受影响 */
const shuffled = o => { const a = o.map((x, n) => [x, n]); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BV = id => 'https://www.bilibili.com/video/' + id + '/';
const LG = id => 'https://www.luogu.com.cn/problem/' + id;

/* ---------- 核实过的外部资源 ---------- */
const VIDEOS = {
  liu1: { t: '杭电ACM刘老师-算法入门培训-第1讲-基础数学', a: '钉耙编程-刘春英老师', d: '1:14:27', u: BV('BV1CU421Z7SZ'), n: '杭电 ACM 集训队总教练的入门课；开头讲 ACM 多组数据的读入处理，后面是最大公约数与快速幂。' },
  turing: { t: '时间复杂度和空间复杂度，大O表示法', a: '图灵星球TuringPlanet', d: '11:54', u: BV('BV14j411f7DJ'), n: '视频纲要：00:45 大O表示法 · 05:02 常用量级 · 09:07 空间复杂度。', ts: [['00:45', 45], ['05:02', 302]] },
  ling: { t: '二分查找 红蓝染色法【基础算法精讲 04】', a: '灵茶山艾府', d: '12:36', u: BV('BV1AP41137w7'), n: '本页“红蓝染色”的讲法就来自这个思路：只看区间外面的颜色，边界自然不会写错。' },
  dong: { t: 'A05 二分查找算法 最好的板子', a: '董晓算法', d: '20:14', u: BV('BV1bA41167Kb'), n: '信息学竞赛向，动画讲解；视频标签含整数二分与浮点数二分。' },
  liu13: { t: '杭电ACM刘老师-算法入门培训-第13讲-二分答案', a: '钉耙编程-刘春英老师', d: '51:10', u: BV('BV1tVsieTEWb'), n: '用几道经典例题讲二分答案，适合学完本页砍树之后看。' },
  zuo51: { t: '算法讲解051【必备】二分答案法与相关题目', a: '左程云', d: '', u: BV('BV1Mh4y1P7qE'), n: '二分答案的更多题型，适合做完洛谷题单后进阶。' }
};
const PROBS = {
  P1001: { t: 'A+B Problem', u: LG('P1001'), lv: '入门', n: '熟悉 OJ 的读入、输出与提交流程。a、b 的范围是 $\\pm 10^{9}$。' },
  P2249: { t: '【深基13.例1】查找', u: LG('P2249'), lv: '二分模板', n: '$n \\le 10^{6}$，$m \\le 10^{5}$：找每个数第一次出现的位置。要用快速读入。' },
  P1873: { t: '[COCI 2011/2012 #5] EKO / 砍树', u: LG('P1873'), lv: '二分答案', n: '实验台第三个模式就是这道题。木材总和可达 $4\\times 10^{11}$，必须 long long。' },
  P2440: { t: '木材加工', u: LG('P2440'), lv: '二分答案', n: '和砍树是一类题：长度越长，段数越少。切不出 1 段时输出 0。' },
  P2678: { t: '[NOIP 2015 提高组] 跳石头', u: LG('P2678'), lv: '进阶', n: '“最短跳跃距离最大”——最大化最小值，二分答案的经典形态。' }
};

/* ---------- 路线图 ---------- */
const UNITS = [
  { name: '读懂题目与复杂度', color: 'teal', stages: [['什么是算法：从读题到 AC', 0], ['怎么比快慢：复杂度与数据范围', 1]] },
  { name: '基础技巧', color: 'mustard', stages: [['二分：查找与二分答案', 2], ['排序与 STL', 3], ['前缀和与差分', 4], ['双指针', 5]] },
  { name: '搜索', color: 'rust', stages: [['递归与 DFS', 6], ['BFS 与最短步数', 7]] },
  { name: '把大问题拆小', color: 'brass', stages: [['贪心', 8], ['动态规划入门', 9], ['图论：最短路', 10], ['数论基础', 11]] }
];

/* ---------- 三个已开放阶段 ---------- */
const CODE = {
  max: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    vector<int> a(n);
    for (auto& x : a) cin >> x;
    int best = a[0];              // 先让第一个人站上擂台
    for (int i = 1; i < n; i++)   // 后面的人逐个挑战
        if (a[i] > best) best = a[i];
    cout << best << '\\n';
}`,
  overflow: `// P1873 的最坏情况：10^6 棵树，每棵高 4×10^5
int  bad  = 0;   // 最大约 2.147×10^9，装不下
long long good = 0;
for (int i = 0; i < 1000000; i++) { bad += 400000; good += 400000; }
// 实测输出：good = 400000000000
//          bad  = 568041472   ← 溢出后变成一个看似正常的错数`,
  fastio: `ios::sync_with_stdio(false);   // 关闭与 C 输入输出的同步
cin.tie(nullptr);               // 读入前不再强制刷新输出
// 之后只用 cin / cout，不要再混用 scanf / printf`,
  lb: `// 返回第一个 >= x 的下标；全都 < x 时返回 n
int lower_bound_(const vector<int>& a, int x) {
    int l = 0, r = (int)a.size() - 1;   // 闭区间 [l, r]
    while (l <= r) {                    // 区间不为空就继续
        int mid = l + (r - l) / 2;      // 不写 (l+r)/2，防溢出
        if (a[mid] >= x) r = mid - 1;   // mid 是蓝色：答案在 mid 或更左
        else             l = mid + 1;   // mid 是红色：答案在更右
    }
    return l;   // 此时 l = r + 1：l 左边全红，r 右边全蓝
}`,
  stl: `// 等价的 STL 写法（数组必须已排序）
int p = lower_bound(a.begin(), a.end(), x) - a.begin();  // 第一个 >= x
int q = upper_bound(a.begin(), a.end(), x) - a.begin();  // 第一个 >  x
// x 出现的次数 = q - p`,
  p1873: `#include <bits/stdc++.h>
using namespace std;
int n; long long M; vector<int> h;
bool ok(int H) {                       // 锯片放在 H，木材够不够 M？
    long long sum = 0;
    for (int x : h) if (x > H) sum += x - H;
    return sum >= M;
}
int main() {
    ios::sync_with_stdio(false); cin.tie(nullptr);
    cin >> n >> M; h.resize(n);
    for (auto& x : h) cin >> x;
    int l = 0, r = *max_element(h.begin(), h.end());
    while (l <= r) {                   // 找最后一个 ok 的高度
        int mid = l + (r - l) / 2;
        if (ok(mid)) l = mid + 1;      // 够：还能再抬高
        else         r = mid - 1;      // 不够：必须降低
    }
    cout << r << '\\n';                 // r 停在最后一个 ok 上
}`
};
const STAGES = [
  { title: '什么是算法：从读题到 AC', unit: 0,
    q: '名单里有 8 个分数，怎样让电脑说出最高分？',
    aim: '能把“我会做”拆成电脑能一步步执行的指令；看懂一道 OJ 题的输入、输出和评测结果。',
    concepts: [['算法', '有限的、明确的步骤，把输入变成输出。'], ['输入输出格式', '程序从标准输入读数据、向标准输出写答案，格式必须和题目一致。'], ['评测结果', 'AC 通过，WA 答案错，TLE 超时，RE 运行出错，MLE 超内存，CE 编译失败。']],
    body: [
      ['人是怎么找最高分的', '72、88、65、91、79、85、60、77，扫一眼就知道是 91。但“扫一眼”不是电脑能执行的指令。把它拆开：先让第一个人站上擂台，后面的人一个个上来挑战，比擂主高就换他当擂主。走完一遍，台上的就是最高分。这个“擂台法”就是一个算法：步骤有限、每一步都明确、对任何名单都给出正确答案。'],
      ['写成 C++', null, 'max'],
      ['一个容易藏住的错误', '如果把擂主初值写成 best = 0，样例全是正数时完全正确，可一旦数据里全是负分（比如 −5、−3），程序会输出 0，而 0 根本不在名单里。OJ 的测试数据会专门覆盖这类边界情况，这也是“样例过了却 WA”最常见的原因之一。'],
      ['OJ 是怎么判题的', '提交以后，评测机用几十组隐藏数据运行你的程序，逐字比对输出。任何一组答案不同就是 WA，任何一组超出时间限制就是 TLE。所以写完先问三件事：输出格式对吗？数据范围最大时会不会溢出？最坏情况下要跑多久？'],
      ['先看数据范围，再决定用什么类型', 'int 最大约 $2.147\\times 10^{9}$。P1001 中 a、b 都在 $\\pm 10^{9}$ 以内，两数之和最大 $2\\times 10^{9}$，恰好还装得下。但砍树那道题，$10^{6}$ 棵树、每棵 $4\\times 10^{5}$，总和是 $4\\times 10^{11}$，用 int 求和会悄悄溢出成一个“看似正常”的错数。下面是实测结果：'],
      [null, null, 'overflow'],
      ['读入多的时候，先关同步', '数据有 $10^{6}$ 个数时，默认的 cin 可能成为瓶颈。竞赛里常在 main 开头加两行：'],
      [null, null, 'fastio']
    ],
    pit: ['擂主初值写成 0，遇到全负数据就错。', '求和、乘积先估算最大值，超过 $2\\times 10^{9}$ 就用 long long。', '杭电 OJ 等平台常见“多组数据直到文件结束”，要用 while (cin >> a >> b) 循环读。'],
    quiz: { q: '擂台法里把 best 初值写成 0，什么数据会出错？', o: ['名单里有重复分数', '名单里全是负数', '名单只有 1 个人', '名单很长'], a: 1, why: '全是负数时没有人能“挑战成功”，最后输出 0，而 0 不在名单里。正确做法是用 a[0] 当初值。' },
    videos: ['liu1'], probs: ['P1001'] },
  { title: '怎么比快慢：复杂度与数据范围', unit: 0,
    q: '名单从 8 人变成 100 万人，为什么有的写法会超时（TLE）？',
    aim: '会数一段代码大约执行多少次基本操作，能根据题目的数据范围判断一个思路会不会超时。',
    concepts: [['操作次数', '不同电脑速度不同，所以比较算法时数“做了多少步”，而不是掐秒表。'], ['大 O', '只保留随 n 增长最快的那一项：$3n^{2} + 100n + 7$ 记作 $O(n^{2})$。'], ['数据范围', '题目给的 n 的上限，决定了你最多能用多慢的算法。']],
    body: [
      ['同一个问题，两种写法', '要检查名单里有没有两个人分数相同。写法一：每两个人比一次，n 个人要比 n(n−1)/2 次。写法二：先排序，相同的分数会挨在一起，只要再扫一遍相邻的。n = 8 时两种都瞬间完成；$n = 10^{5}$ 时，写法一要比约 $5\\times 10^{9}$ 次，写法二只要排序的约 $1.7\\times 10^{6}$ 次比较再加 $10^{5}$ 次扫描。'],
      ['1 秒能做多少事', '一个常用的经验值：评测机 1 秒大约能完成 $10^{8}$ 次简单运算。这只是数量级估计，不同 OJ、不同常数会有几倍差别，但足以判断“行”还是“肯定不行”。把数据范围代进复杂度，结果在 $10^{7}$～$10^{8}$ 以内基本安全，到了 $10^{9}$ 以上几乎一定超时。'],
      ['从数据范围反推算法（经验表）', null, null, 'table'],
      ['二分为什么这么快', '在 n 个有序数里找一个数，顺序查找最坏要比 n 次，二分每次排除一半，只要约 log₂n 次。下面是实测的比较次数：n = 8 时顺序 8 次、二分 4 次；n = 1000 时 1000 次对 10 次；$n = 10^{6}$ 时 $10^{6}$ 次对 20 次。n 越大，差距越悬殊，这就是 $O(n)$ 与 $O(\\log n)$ 的区别。']
    ],
    table: [['n 的上限', '大致可行的复杂度', '常见做法'], ['$\\le 10$', 'O(n!)', '全排列枚举'], ['$\\le 20$', 'O(2ⁿ)', '子集枚举、状态压缩'], ['$\\le 500$', '$O(n^{3})$', '三重循环、区间 DP'], ['$\\le 5000$', '$O(n^{2})$', '两重循环、简单 DP'], ['$\\le 10^{6}$', '$O(n \\log n)$ 或 $O(n)$', '排序、二分、前缀和、双指针'], ['$\\ge 10^{9}$', '$O(\\log n)$ 或 $O(\\sqrt{n})$', '二分、数学公式']],
    pit: ['只看样例跑得快就提交：样例 n 很小，隐藏数据 n 往往取到上限。', '把 STL 函数当成 $O(1)$：比如在 vector 中间插入一个数是 $O(n)$。', '复杂度相同，常数也可能差几倍：大量读入时记得关同步。'],
    quiz: { q: '$n \\le 2\\times 10^{5}$、时限 1 秒，用 $O(n^{2})$ 的两重循环可行吗？', o: ['可行，约 $4\\times 10^{5}$ 次', '可行，约 $4\\times 10^{8}$ 次，勉强', '基本不可行，约 $4\\times 10^{10}$ 次', '无法判断'], a: 2, why: '$(2\\times 10^{5})^{2} = 4\\times 10^{10}$，比 1 秒约 $10^{8}$ 次多了几百倍，需要 $O(n \\log n)$ 级别的做法。' },
    videos: ['turing'], probs: [] },
  { title: '二分：查找与二分答案', unit: 1,
    q: '翻字典为什么不从第一页开始翻？能不能“猜一个答案再验证”？',
    aim: '能写出不会错的二分查找模板；能判断一道题能不能“二分答案”，并写出 check 函数。',
    concepts: [['单调性', '把数组按“a[i] $\\ge x$”染色，一定是左边全红、右边全蓝，中间只有一个分界。二分找的就是这个分界。'], ['红蓝染色', '始终保证 L 左边全红、R 右边全蓝；循环结束时 L 就是第一个蓝。'], ['lower_bound', '第一个 $\\ge x$ 的位置；upper_bound 是第一个 > x 的位置。'], ['二分答案', '答案本身有单调性时，猜一个答案、用 check 验证、再折半。']],
    body: [
      ['猜数字', '我心里想一个 1～100 的数，你每猜一次我只回答“大了”或“小了”。从 50 猜起，每次排除一半：100 → 50 → 25 → 13 → 7 → 4 → 2 → 1，最多 7 次必中，因为 $2^{7} = 128 \\ge 100$。二分查找做的就是这件事，前提是数据有序。'],
      ['红蓝染色：把“找一个数”换成“找一条分界线”', '在 [1, 3, 3, 5, 8] 里找第一个 $\\ge 3$ 的位置。把每个数按“$\\ge 3$ 吗”染色：1 是红，3、3、5、8 都是蓝。要找的就是第一个蓝，也就是下标 1。二分时我们不关心区间里面是什么颜色，只保证一件事：L 左边的都已确认是红，R 右边的都已确认是蓝。每次看中间的 mid：是蓝，就把 R 移到 mid−1（mid 及其右边都蓝）；是红，就把 L 移到 mid+1。区间为空时，L 正好落在第一个蓝上。'],
      [null, null, 'lb'],
      ['这份模板可信吗', '我们用 20 万组随机数据，把它和 C++ 标准库的 std::lower_bound 逐一比对，结果全部一致。比赛中如果数组已排序，直接用 STL 也完全可以：'],
      [null, null, 'stl'],
      ['二分答案：不会算，就猜', '砍树：锯片高度 H 越高，砍下的木材越少，这就是单调性。与其想公式直接算出 H，不如对 H 二分：猜一个高度，算一下木材够不够（check），够就再抬高，不够就降低。每次 check 是 $O(n)$，二分约 log₂$(4\\times 10^{5}) \\approx 19$ 轮，总共约 $2\\times 10^{7}$ 次，轻松通过。'],
      [null, null, 'p1873'],
      ['怎么判断能不能二分答案', '问自己一句：“如果答案 H 可行，比 H 更小（或更大）的是不是也一定可行？”是，就能二分。木材加工（段长越长段数越少）、跳石头（最短跳跃距离越大越难满足）都是这个形态。']
    ],
    pit: ['mid = (l + r) / 2：l、r 都接近 $2\\times 10^{9}$ 时相加会溢出，写成 l + (r − l) / 2。', 'while (l < r) 配 l = mid：当 r = l + 1 时 mid 一直等于 l，区间不再缩小，死循环。实验台第二个模式会让你亲眼看到。', 'lower_bound 可能返回 n（所有数都小于 x），使用 a[l] 前先判断 l < n。'],
    quiz: { q: '在 [1, 3, 3, 5, 8] 中，用本页模板查找 x = 9，返回值是？', o: ['4', '5', '−1', '程序出错'], a: 1, why: '所有数都 < 9，全是红色，L 一路右移到 5，也就是数组长度 n。所以使用前要判断 l < n。' },
    videos: ['ling', 'dong', 'liu13', 'zuo51'], probs: ['P2249', 'P1873', 'P2440', 'P2678'] }
];

/* ---------- 练习题 ---------- */
const QUIZ = [
  { s: 0, q: '擂台法求最大值，best 的初值应该怎么设？', o: ['0', 'a[0]', '-1', 'INT_MAX'], a: 1, why: '用 a[0] 对任何数据都成立；0 或 −1 在全负数据下会错，INT_MAX 则永远不会被挑战成功。' },
  { s: 0, q: '$10^{6}$ 个不超过 $4\\times 10^{5}$ 的数求和，应该用什么类型？', o: ['int', 'long long', 'short', 'char'], a: 1, why: '最大和 $4\\times 10^{11}$ 远超 int 的约 $2.147\\times 10^{9}$。' },
  { s: 0, q: '本地样例全对，提交却是 WA，最不可能是下面哪个原因？', o: ['某个边界数据没考虑', '中间结果溢出', '输出格式多了或少了空格换行', '程序运行太慢'], a: 3, why: '运行太慢得到的是 TLE，不是 WA。' },
  { s: 0, q: '数组开了 a[100]，却访问了 a[1000]，最可能得到什么评测结果？', o: ['AC', 'WA', 'RE', 'CE'], a: 2, why: '越界访问常导致运行时错误（RE），也可能读到垃圾值变成 WA，但能编译通过，不是 CE。' },
  { s: 1, q: '$3n^{2} + 100n + 7$ 用大 O 表示是？', o: ['$O(n)$', '$O(n^{2})$', '$O(3n^{2})$', '$O(n^{2} + n)$'], a: 1, why: '只保留增长最快的项，并去掉常数系数。' },
  { s: 1, q: '$n \\le 20$ 的题，最可能允许下面哪种复杂度？', o: ['O(2ⁿ)', 'O(n!)', 'O(nⁿ)', '只能 $O(n)$'], a: 0, why: '$2^{20} \\approx 10^{6}$，完全可行；20! ≈ $2.4\\times 10^{18}$，不可行。' },
  { s: 1, q: '在 $10^{6}$ 个有序数中二分查找，最多大约比较几次？', num: true, a: 20, tol: 0, why: '$2^{20} \\approx 1.05\\times 10^{6}$，所以约 20 次。本页实测也是 20 次。' },
  { s: 1, q: '$n \\le 2\\times 10^{5}$、时限 1 秒，下面哪种做法最合适？', o: ['两重循环 $O(n^{2})$', '排序后扫描 $O(n \\log n)$', '枚举所有子集 O(2ⁿ)', '三重循环 $O(n^{3})$'], a: 1, why: '$n \\log n \\approx 3.5\\times 10^{6}$，安全；$n^{2}$ 已是 $4\\times 10^{10}$。' },
  { s: 2, q: '[1, 3, 3, 5, 8] 中第一个 $\\ge 3$ 的下标（从 0 开始）是？', num: true, a: 1, tol: 0, why: '1 是红，下标 1 的 3 是第一个蓝。' },
  { s: 2, q: '同一个数组，x = 3 出现了几次？用 upper_bound − lower_bound 计算。', num: true, a: 2, tol: 0, why: 'upper_bound 返回 3（第一个 > 3 的 5），lower_bound 返回 1，3 − 1 = 2。' },
  { s: 2, q: '砍树为什么可以对锯片高度 H 二分？', o: ['树的高度已经排好序', 'H 越高木材越少，可行性随 H 单调变化', '答案一定是某棵树的高度', '数据范围很小'], a: 1, why: '二分答案的前提是单调性：H 可行，则比 H 低的也可行。树高不需要有序。' },
  { s: 2, q: 'while (l < r) { mid = (l + r) / 2; if (ok) l = mid; else r = mid - 1; } 有什么问题？', o: ['没有问题', 'r = l + 1 时 mid = l，可能死循环；应写 mid = (l + r + 1) / 2', '应该写 while (l <= r)', 'mid 会越界'], a: 1, why: '向下取整让 mid 等于 l，若条件成立 l 不变，区间不缩小。向上取整即可修正。' }
];

/* ---------- 合并阶段 4–12 的内容（algo-content.js） ---------- */
const MORE = window.ALGO_MORE || {};
Object.assign(VIDEOS, MORE.videos || {}); Object.assign(PROBS, MORE.probs || {}); Object.assign(CODE, MORE.code || {});
STAGES.push(...(MORE.stages || [])); QUIZ.push(...(MORE.quiz || []));
Object.assign(PROBS, MORE.probs || {});
// 扩写后的正文覆盖原 body；EX：没有 OJ 题的代码块对应的例题卡
Object.entries(MORE.bodies || {}).forEach(([k, b]) => { if (STAGES[+k]) STAGES[+k].body = b; });
const EX = MORE.ex || {};
const GLOSS = MORE.gloss || {}, THINK = MORE.think || {};
const GTERMS = Object.keys(GLOSS).filter(k => k.length >= 2).sort((a, b) => b.length - a.length);
let TERM_CTX = null;   // 当前课的名词：{ list, seen }
Object.entries(MORE.stageProbs || {}).forEach(([k, list]) => { const st = STAGES[+k]; if (st) list.forEach(p => { if (!st.probs.includes(p)) st.probs.push(p); }); });
if (STAGES.some(x => x.syn)) UNITS.push({ name: 'C/C++ 语法速成', color: 'ink', stages: STAGES.map((x, i) => [x.title, i]).filter(([, i]) => STAGES[i].syn) });
if (STAGES.some(x => x.mix)) UNITS.push({ name: '综合运用', color: 'teal', stages: STAGES.map((x, i) => [x.title, i]).filter(([, i]) => STAGES[i].mix) });
// 学习顺序：先语法（编号 12–17），再算法 1–12；编号不变，已有的进度记录不受影响
const ORDER = STAGES.map((x, i) => i).filter(i => STAGES[i].syn).concat(STAGES.map((x, i) => i).filter(i => !STAGES[i].syn));
const UNIT_ORDER = UNITS.map((u, k) => k).sort((a, b) => (UNITS[b].color === 'ink') - (UNITS[a].color === 'ink'));
const label = i => STAGES[i].syn ? '语法 ' + STAGES[i].syn : STAGES[i].mix ? '综合案例' : '第 ' + (i + 1) + ' 步';
const tag = i => STAGES[i].syn ? 'S' + STAGES[i].syn : STAGES[i].mix ? 'MX' : String(i + 1).padStart(2, '0');
const nextOf = i => ORDER[ORDER.indexOf(i) + 1], prevOf = i => ORDER[ORDER.indexOf(i) - 1];
/* 题目卡：题意为本站概括，样例取自原题 */
const pid = k => PROBS[k].oj === 'HDU' ? 'HDU ' + k.slice(3) : k;
function probCard(k, open) {
  const p = PROBS[k]; if (!p) return '';
  const st = p.st || {};
  return '<details class="pcard' + (p.oj === 'HDU' ? ' hdu' : '') + '"' + (open ? ' open' : '') + '><summary><span class="oj">' + p.oj + '</span><b>' + pid(k) + '</b><span class="pt">' + esc(p.t) + '</span><em>' + esc(p.lv || '') + '</em></summary>' +
    (st.d ? '<div class="pbody"><div class="pst"><p class="pd">' + esc(st.d) + '</p><dl>' + (st.i ? '<dt>输入</dt><dd>' + esc(st.i) + '</dd>' : '') + (st.o ? '<dt>输出</dt><dd>' + esc(st.o) + '</dd>' : '') + (st.r ? '<dt>范围</dt><dd>' + esc(st.r) + '</dd>' : '') + '</dl></div>' +
      (st.si ? '<div class="psamp"><div><span>样例输入</span><pre>' + esc(st.si) + '</pre></div><div><span>样例输出</span><pre>' + esc(st.so) + '</pre></div></div>' : '') +
      (p.idea ? '<p class="pidea"><strong>思路</strong>' + esc(p.idea) + '</p>' : '') : '<div class="pbody"><p class="pd">' + esc(p.n || '') + '</p>') +
    '<div class="pfoot"><a href="' + p.u + '" target="_blank" rel="noopener">去' + p.oj + '看原题并提交 ↗</a>' + (p.code && CODE[p.code] ? '<button type="button" class="linkish" data-showcode="' + p.code + '">看参考代码（先自己写）</button>' : '') + '<small>题意为本站概括，以原题为准</small></div><div class="pcode" hidden></div></div></details>';
}
const EMBED = { knight: 'P1443', lift: 'P1135', msort: 'P1908' };
function exCard(k) {
  const e = EX[k]; if (!e) return '';
  return '<div class="pcard excard"><div class="ex-head"><span class="oj">' + esc(e.k) + '</span><span class="pt">' + esc(e.t) + '</span></div><div class="pbody"><div class="pst"><p class="pd">' + esc(e.d) + '</p><dl>' + (e.i ? '<dt>输入</dt><dd>' + esc(e.i) + '</dd>' : '') + (e.o ? '<dt>' + (e.k === '演示' ? '结果' : '输出') + '</dt><dd>' + esc(e.o) + '</dd>' : '') + '</dl></div>' +
    (e.so ? '<div class="psamp' + (e.si ? '' : ' one') + '">' + (e.si ? '<div><span>' + (e.k === '演示' ? '输入' : '样例输入') + '</span><pre>' + esc(e.si) + '</pre></div>' : '') + '<div><span>' + (e.si ? '样例输出' : '运行输出') + '</span><pre>' + esc(e.so) + '</pre></div></div>' : '') + '</div></div>';
}
// 正文排版：空行分段，“- ”列表，```代码段```，`行内代码`，段首【小标题】
function richA(t) {
  if (!t) return '';
  const wrapTerms = txt => { if (!TERM_CTX) return txt; const hold = []; for (const k of TERM_CTX.list) { if (TERM_CTX.seen.has(k)) continue; const at = txt.indexOf(k); if (at < 0) continue; TERM_CTX.seen.add(k); hold.push('<button type="button" class="term" data-term="' + k + '">' + k + '</button>'); txt = txt.slice(0, at) + '\u0001' + (hold.length - 1) + '\u0002' + txt.slice(at + k.length); } return txt.replace(/\u0001(\d+)\u0002/g, (m, n) => hold[+n]); };
  /* [文字](https://…) 新窗口打开的外链，[文字](xxx.html#…) 站内链接；**加粗** */
  const LINK = /\[([^\]]+)\]\(((?:https:\/\/|[a-z0-9-]+\.html)[^)\s]*)\)/;
  const linked = seg => seg.split(new RegExp('(' + LINK.source + ')')).map((p, k, arr) => k % 4 === 0 ? wrapTerms(p).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') : k % 4 === 1 ? (/^https:/.test(arr[k + 2]) ? '<a href="' + arr[k + 2] + '" target="_blank" rel="noopener">' + arr[k + 1] + '</a>' : '<a href="' + arr[k + 2] + '">' + arr[k + 1] + ' ↗</a>') : '').join('');
  const inline = x => esc(x).split(/(`[^`]+`)/).map(seg => seg.startsWith('`') && seg.endsWith('`') && seg.length > 1 ? '<code>' + seg.slice(1, -1) + '</code>' : linked(seg)).join('').replace(/^【([^】]+)】/, '<strong class="lead">$1</strong>');
  const out = []; const blocks = String(t).split(/(```[\s\S]*?```)/);
  for (const blk of blocks) {
    if (blk.startsWith('```')) { out.push('<pre class="mini-code">' + esc(blk.replace(/^```\n?|\n?```$/g, '')) + '</pre>'); continue; }
    for (const par of blk.split(/\n{2,}/)) { let ul = []; const flush = () => { if (ul.length) { out.push('<ul class="gl">' + ul.map(x => '<li>' + x + '</li>').join('') + '</ul>'); ul = []; } };
      for (const line of par.split('\n')) { const r = line.trim(); if (!r) continue; if (r.startsWith('- ')) ul.push(inline(r.slice(2))); else { flush(); out.push('<p>' + inline(r) + '</p>'); } } flush(); }
  }
  return out.join('');
}
function embedFor(code) { if (!code) return null; if (EMBED[code]) return EMBED[code]; return Object.keys(PROBS).find(k => PROBS[k].code === code && PROBS[k].st) || null; }

/* ---------- 存储 ---------- */
const KEY = 'ikt-algo-v1';
let rec = { done: [], ans: {}, guess: { n: 0, ok: 0 } };
try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && Array.isArray(r.done)) rec = Object.assign(rec, r); } catch {}
if (!rec.guess) rec.guess = { n: 0, ok: 0 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch {} };
let tt = 0; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400); };

/* ---------- 路由 ---------- */
const VIEWS = ['route', 'learn', 'lab', 'practice']; let cur = null; const memo = {};
function go(v, push = true) {
  if (!VIEWS.includes(v)) v = 'route'; if (cur) memo[cur] = scrollY;
  const changed = v !== cur; cur = v;
  $$('.view').forEach(s => { s.hidden = s.id !== v; });
  $$('header nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  ({ route: renderRoute, learn: () => {}, lab: () => {}, practice: renderPractice })[v]();
  if (push && location.hash !== '#' + v) history.pushState(null, '', '#' + v);
  if (changed) scrollTo({ top: memo[v] || 0, behavior: 'instant' });
}
addEventListener('popstate', () => go(location.hash.slice(1), false));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-view]'); if (b) { go(b.dataset.view); return; }
  const g = e.target.closest('[data-go-stage]'); if (g) { go('learn'); lesson(+g.dataset.goStage); return; }
  const L = e.target.closest('[data-lab]'); if (L) { go('lab'); openDemo(L.dataset.lab); return; }
  const c = e.target.closest('[data-copy]'); if (c) copy(c);
});
function copy(btn) {
  const src = btn.dataset.copy === 'lab' ? demo.code(demo.cfg).join('\n') : CODE[btn.dataset.copy];
  (navigator.clipboard ? navigator.clipboard.writeText(src) : Promise.reject()).then(() => toast('代码已复制'), () => toast('无法访问剪贴板，请手动选择复制'));
}
function meter() {
  const n = rec.done.length, h = '<span class="meter-label">已完成 ' + n + ' / ' + STAGES.length + ' 阶段</span><span class="meter">' + ORDER.map(i => '<i class="' + (rec.done.includes(i) ? 'on' : '') + (STAGES[i].syn ? ' syn' : '') + '" title="' + label(i) + '"></i>').join('') + '</span>';
  $('#route-meter').innerHTML = $('#learn-meter').innerHTML = h; $('#hdr-progress').textContent = 'ALGO / 01 · ' + n + '/' + STAGES.length;
}

/* ---------- 路线图 ---------- */
function renderRoute() {
  meter();
  $('#route-grid').innerHTML = UNIT_ORDER.map(k => UNITS[k]).map((u, k) => '<section class="route-unit c-' + u.color + (u.color === 'ink' ? ' syn' : '') + '"><header><span>单元 0' + k + (u.color === 'ink' ? ' · 先修' : '') + '</span><h3>' + u.name + '</h3></header><ol>' + u.stages.map(([t, i]) => !STAGES[i] ? '<li class="soon"><span>' + t + '</span><small>建设中</small></li>' : '<li><button data-go-stage="' + i + '"><span>' + t + '</span><small>' + (rec.done.includes(i) ? '已完成 ✓' : '已开放 →') + '</small></button></li>').join('') + '</ol>' + (u.color === 'ink' ? '<p class="route-tip">学过本站「C 语言」课？前面的 C 语法可以快速过一遍，C++ 部分先看 <a href="clang.html#learn-11">C 语言第 12 课：从 C 到 C++</a>，再回来做这里的练习。</p>' : '') + '</section>').join('');
}
// 首屏小动画：一次二分查找的过程
(function heroDemo() {
  const a = [3, 8, 12, 15, 19, 23, 27, 31, 36, 42, 42, 47, 53, 58, 64, 71], x = 42, frames = [];
  let l = 0, r = a.length - 1; frames.push({ l, r, m: -1 });
  while (l <= r) { const m = l + ((r - l) >> 1); frames.push({ l, r, m }); if (a[m] >= x) r = m - 1; else l = m + 1; frames.push({ l, r, m: -1 }); }
  frames.push({ l, r, m: -1, done: true });
  const looked = frames.filter(f => f.m >= 0).length;
  const box = $('#hero-cells'); box.innerHTML = a.map(v => '<i>' + v + '</i>').join('');
  let k = 0; const cells = $$('i', box);
  const draw = () => { const f = frames[k]; cells.forEach((c, i) => { c.className = i < f.l ? 'red' : i > f.r ? 'blue' : ''; if (i === f.m) c.classList.add('mid'); if (f.done && i === f.l) c.classList.add('hit'); }); $('#hero-cap').textContent = f.done ? '找到了：下标 ' + f.l + '，只看了 ' + looked + ' 个数' : '在 16 个有序数里找第一个 ≥ 42 的位置'; };
  draw(); if (reduceMotion) { k = frames.length - 1; draw(); return; }
  setInterval(() => { if (document.hidden || cur !== 'route') return; k = (k + 1) % frames.length; draw(); }, 900);
})();

/* ---------- 学习 ---------- */
let active = 0;
function codeBlock(key) { return '<div class="codebox"><div class="code-head"><span>C++ · 已编译测试</span><button class="copy" data-copy="' + key + '">复制</button></div><pre class="code">' + hlCpp(CODE[key]) + '</pre></div>'; }
function hlCpp(src) {
  return esc(src).split('\n').map(line => {
    const i = line.indexOf('//'); let code = i >= 0 ? line.slice(0, i) : line, com = i >= 0 ? line.slice(i) : '';
    code = code.replace(/\b(int|long|bool|auto|void|const|return|while|for|if|else|using|namespace|vector|true|false|struct|break|continue|double|char|string|queue|priority_queue|pair|greater|nullptr)\b/g, '<b class="kw">$1</b>').replace(/(#include[^\n]*)/, '<b class="pp">$1</b>');
    return code + (com ? '<em class="cm">' + com + '</em>' : '');
  }).join('\n');
}
function lesson(i, scroll = true) {
  active = i; const s = STAGES[i], done = rec.done.includes(i);
  $('#learn-title').textContent = label(i) + ' · ' + s.title;
  const navBtn = n => '<button data-lesson="' + n + '" class="' + (n === i ? 'active ' : '') + (rec.done.includes(n) ? 'done' : '') + '"><span>' + tag(n) + ' / ' + STAGES[n].title + '</span><small>' + (rec.done.includes(n) ? '已完成 ✓' : n === i ? '正在学习' : '已开放') + '</small></button>';
  const synIdx = ORDER.filter(n => STAGES[n].syn), algIdx = ORDER.filter(n => !STAGES[n].syn && !STAGES[n].mix), mixIdx = ORDER.filter(n => STAGES[n].mix);
  $('#lesson-nav').innerHTML = (synIdx.length ? '<p class="nav-group">C/C++ 语法 · 零基础先修</p>' + synIdx.map(navBtn).join('') + '<p class="nav-group">算法 · 十二步</p>' : '') + algIdx.map(navBtn).join('') + (mixIdx.length ? '<p class="nav-group">综合运用 · 多算法组合</p>' + mixIdx.map(navBtn).join('') : '');
  const allText = [s.q, s.aim, ...s.body.map(b => b[1] || ''), ...(THINK[i] || []).flat(), ...s.pit].join('\n');
  const own = s.concepts.map(c => c[0]);
  const found = GTERMS.filter(k => !own.includes(k) && allText.includes(k)).sort((a, b) => allText.indexOf(a) - allText.indexOf(b));
  TERM_CTX = { list: GTERMS.filter(k => found.includes(k) || own.includes(k)), seen: new Set(), def: Object.assign({}, GLOSS, Object.fromEntries(s.concepts)) };
  const thinkBox = THINK[i] ? '<section class="think"><h3>思考过程 <small>遇到这一类题，依次问自己这几个问题</small></h3><ol>' + THINK[i].map(([q, a]) => '<li><strong>' + esc(q) + '</strong><p>' + esc(a) + '</p></li>').join('') + '</ol></section>' : '';
  const glossBox = found.length ? '<details class="gloss-box" open><summary>本步名词表 <small>本步出现的 ' + (found.length + own.length) + ' 个名词 · 正文里带虚线的词随时可以点开看解释</small></summary><dl>' + s.concepts.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + found.map(k => '<div><dt>' + esc(k) + '</dt><dd>' + esc(GLOSS[k]) + '</dd></div>').join('') + '</dl></details>' : '';
  const body = s.body.map(([h, p, code, table, prob]) => { const pk = prob || embedFor(code); return (h ? '<h3>' + h + '</h3>' : '') + richA(p) + (pk ? '<div class="inline-prob"><p class="ip-label">题目</p>' + probCard(pk, true) + '</div>' : (code && EX[code] ? '<div class="inline-prob"><p class="ip-label">' + (EX[code].k === '演示' ? '这段代码做什么' : '题目') + '</p>' + exCard(code) + '</div>' : '')) + (code ? codeBlock(code) : '') + (table ? '<div class="map-scroll"><table class="range-table">' + s.table.map((r, k) => '<tr>' + r.map(c => k ? '<td>' + c + '</td>' : '<th>' + c + '</th>').join('') + '</tr>').join('') + '</table></div><p class="subtle">' + (s.mix ? '做题时从上往下逐行问自己，找到瓶颈，就知道该用哪种技巧。' : s.syn ? '不同编译器略有差别，竞赛中按这张表估算即可。' : '经验值，不同 OJ 与常数会有差别，用来判断“行”或“肯定不行”。') + '</p>' : ''); }).join('');
  $('#lesson').innerHTML = '<p class="lesson-tag">' + UNITS[s.unit].name + ' · ' + label(i) + '</p><h2>' + s.q + '</h2>' +
    '<div class="lesson-meta"><span>本步目标</span><p>' + s.aim + '</p><span>本步核心概念</span><dl class="concepts">' + s.concepts.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl></div>' +
    thinkBox +
    '<div class="guide-body">' + body + '</div>' + glossBox +
    '<div class="pitfalls"><h3>常见坑</h3><ul>' + s.pit.map(p => '<li>' + p + '</li>').join('') + '</ul></div>' +
    (DEMOS.some(d => d.stage === i) ? '<div class="lab-call"><p><strong>动手</strong>　' + (s.lab || '在实验台里单步执行，打开“先猜再看”，每一步先自己判断。') + '</p><div class="row">' + DEMOS.filter(d => d.stage === i).map((d, k) => '<button data-lab="' + d.id + '"' + (k ? '' : ' class="primary"') + '>' + d.tab + (k ? '' : ' <span>↗</span>') + '</button>').join('') + '</div></div>' : '') +
    '<div class="res-grid one"><section><h3>配套视频 <small>已打开核对</small></h3>' + (s.videos.length ? s.videos.map(k => { const v = VIDEOS[k]; return '<a class="res" href="' + v.u + '" target="_blank" rel="noopener"><b>' + v.t + ' ↗</b><small>' + v.a + (v.d ? ' · ' + v.d : '') + '</small><span>' + v.n + '</span></a>' + (v.ts ? '<p class="ts">' + v.ts.map(([l, sec]) => '<a href="' + v.u + '?t=' + sec + '" target="_blank" rel="noopener">' + l + '</a>').join('') + '</p>' : ''); }).join('') : '<p class="subtle">本步以文字与实测数据为主。</p>') + '</section>' +
    '</div>' +
    '<section class="prob-list"><h3>本步题目 <small>' + s.probs.length + ' 道 · 点开看题意、样例与思路</small></h3>' + (s.probs.length ? s.probs.map(k => probCard(k, false)).join('') + (s.probs.some(k => PROBS[k] && PROBS[k].oj === 'HDU') ? '<p class="subtle oj-tip">HDU 提交时语言选 G++。它的编译器较老，本站 HDU 参考代码都按 C++11 写（不用 auto [x, y] 这类新语法）；HDU 题几乎都是多组输入，读题时先看清结束条件。</p>' : '') : '<p class="subtle">本步以文字与实测数据为主，下一步开始实战。</p>') + '</section>' +
    '<div class="stage-practice"><h3>检验一下</h3><fieldset class="mini-question"><legend>' + s.quiz.q + '</legend>' + shuffled(s.quiz.o).map(([o, n]) => '<label><input type="radio" name="sq" value="' + n + '"' + (done && n === s.quiz.a ? ' checked' : '') + '> ' + o + '</label>').join('') + '</fieldset><button id="verify">确认</button><p id="sfb" role="status">' + (done ? '本阶段已完成 ✓' : '') + '</p></div>' +
    '<div class="lesson-foot">' + (prevOf(i) !== undefined ? '<button data-lesson="' + prevOf(i) + '">← ' + label(prevOf(i)) + '</button>' : '<button disabled>← 上一步</button>') + (nextOf(i) !== undefined ? '<button class="primary" data-lesson="' + nextOf(i) + '">' + label(nextOf(i)) + (STAGES[nextOf(i)].syn !== STAGES[i].syn ? ' · 开始学算法' : '') + ' <span>→</span></button>' : '<button class="primary" data-view="practice">去练习 <span>→</span></button>') + '</div>';
  if (scroll) $('#lesson').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
function termPop(btn) {
  let pop = document.getElementById('term-pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'term-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop); }
  const k = btn.dataset.term, d = (TERM_CTX && TERM_CTX.def[k]) || GLOSS[k] || '';
  pop.innerHTML = '<b>' + esc(k) + '</b><p>' + esc(d) + '</p>';
  pop.hidden = false; const r = btn.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
  pop.style.width = w + 'px'; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + scrollX - 20)) + 'px'; pop.style.top = (r.bottom + scrollY + 8) + 'px';
  document.querySelectorAll('.term.on').forEach(x => x.classList.remove('on')); btn.classList.add('on');
}
document.addEventListener('click', e => { const t = e.target.closest('.term'); if (t) { termPop(t); return; } const pop = document.getElementById('term-pop'); if (pop && !pop.hidden && !e.target.closest('#term-pop')) { pop.hidden = true; document.querySelectorAll('.term.on').forEach(x => x.classList.remove('on')); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const pop = document.getElementById('term-pop'); if (pop) pop.hidden = true; } });
$('#learn').addEventListener('click', e => {
  if (showCode(e)) return;
  const b = e.target.closest('[data-lesson]'); if (b && !b.disabled) { lesson(+b.dataset.lesson); return; }
  if (e.target.id === 'verify') {
    const s = STAGES[active], a = $('input[name="sq"]:checked'), fb = $('#sfb');
    if (!a) { fb.textContent = '先选一个答案。'; return; }
    if (+a.value !== s.quiz.a) { fb.textContent = '再想想：' + s.quiz.why; window.IKTfx && IKTfx.bad(fb); return; }
    if (!rec.done.includes(active)) { rec.done.push(active); save(); toast(label(active) + ' 完成 ✓'); }
    fb.textContent = '答对了。' + s.quiz.why; meter(); window.IKTfx && IKTfx.ok(fb);
    const nb = $('#lesson-nav [data-lesson="' + active + '"]'); if (nb) nb.classList.add('done');
  }
});

/* ---------- 实验台（演示库见 algo-demos.js） ---------- */
const DEMOS = window.ALGO_DEMOS || [];
const STAGE_SHORT = ['擂台法', '复杂度', '二分', '排序', '前缀和·差分', '双指针', 'DFS', 'BFS', '贪心', 'DP', '最短路', '数论', '输入输出', '表达式', '条件', '循环', '字符串', '函数'];
let demo = DEMOS.find(d => d.id === 'lb') || DEMOS[0], frames = [], fi = 0, timer = 0, guessed = 0, guessRight = 0;
/* 每个演示对应的题目：OJ 题目卡、本站例题卡，或一段专门的说明 */
const LAB_PROB = {
  max: { ex: 'max' }, lb: { ex: 'lb' }, ans: { p: 'P1873' }, merge: { p: 'P1908' }, pre: { p: 'P8218' }, diff: { p: 'P2367' }, win: { p: 'P1638' }, perm: { p: 'P1706' },
  bfs: { p: 'P1443' }, greedy: { p: 'P1803' }, knap: { p: 'P1048' }, mknap: { p: 'P1776' }, ktree: { p: 'P1048' }, dij: { p: 'P4779' }, qpow: { p: 'P1226' }, gcd: { p: 'HDU1108' }, sieve: { p: 'P3383' },
  cond: { p: 'HDU2004' }, ascii: { p: 'HDU2017' }, func: { p: 'HDU2012' }, io: { f: c => ({ eof: 'HDU1089', count: 'HDU1090', zero: 'HDU1091' })[c.mode] || 'HDU1089' },
  cx: { c: { t: '查重：两种写法比快慢', d: '给一份有 n 个分数的名单，判断有没有两个人的分数相同。写法一两两比较，约 $n^{2}/2$ 次；写法二先排序，再看相邻两个数，约 n·log₂n 次。演示里改变 n，比较两种写法的比较次数。', i: '一个整数 n（名单长度）。', o: '两种写法各需要的比较次数。' } },
  eq: { c: { t: '普通二分：找到就返回', d: '在从小到大排好序的数组里找数 x：找到就返回它的下标，找不到返回 −1。和“找第一个 $\\ge x$ 的位置”比较，看看它在有重复元素时返回的是哪一个。', i: '有序数组 a 和要找的数 x。', o: 'x 的某个下标，或 −1。' } },
  bug: { c: { t: '易错版二分：为什么会死循环', d: '同样是在有序数组里找第一个 $\\ge x$ 的位置，但把区间更新写成了 l = mid（而不是 mid + 1）。当区间只剩两个数时，mid 一直等于 l，区间再也缩不小。演示一步步展示它卡住的过程。', i: '有序数组 a 和要找的数 x。', o: '（这个版本可能永远不结束）' } },
  expr: { c: { t: '表达式求值：整除、取余与溢出', d: '先猜每个 C++ 表达式的结果，再看实际值。重点是：两个整数相除会舍去小数；% 是取余；int 超过约 21 亿会溢出。HDU 2002“计算球体积”就是因为写成 4 / 3 而出错的经典题。', o: '每个表达式的值。' } },
  loop: { c: { t: 'for 循环求和', d: '用 for 循环计算 1 + 2 + … + n。演示把 for 的四个部分（初始化、判断、循环体、更新）按真实的执行顺序一步步走一遍；可以切到把 <= 写成 < 的错误版本，看少加了哪一个数。', i: '一个整数 n。', o: '1 到 n 的和。', si: '5', so: '15' } }
};
function renderLabProb() {
  const m = LAB_PROB[demo.id] || {}, k = m.f ? m.f(demo.cfg) : m.p;
  const card = k && PROBS[k] ? probCard(k, true) : m.ex && EX[m.ex] ? exCard(m.ex) : m.c ? '<div class="pcard excard"><div class="ex-head"><span class="oj">演示</span><span class="pt">' + esc(m.c.t) + '</span></div><div class="pbody"><div class="pst"><p class="pd">' + esc(m.c.d) + '</p><dl>' + (m.c.i ? '<dt>输入</dt><dd>' + esc(m.c.i) + '</dd>' : '') + (m.c.o ? '<dt>输出</dt><dd>' + esc(m.c.o) + '</dd>' : '') + '</dl></div>' + (m.c.si ? '<div class="psamp"><div><span>样例输入</span><pre>' + esc(m.c.si) + '</pre></div><div><span>样例输出</span><pre>' + esc(m.c.so) + '</pre></div></div>' : '') + '</div></div>' : '';
  $('#lab-prob').innerHTML = '<p class="lp-head"><span>对照题目</span><small>' + esc(demo.tab) + '</small></p>' + (card || '<p class="subtle">这个演示没有对应的题目。</p>') + '<p class="lp-tip">对照着看：先读懂这里的题意，再看中间每一步在做什么，右边高亮的是正在执行的代码。实验台用的是中间可以修改的小数据，规则和原题一致。</p>';
}
/* 代码面板的执行次数、执行路线和变量说明在 renderLab 里；这里是变量用途表 */
/* 每个演示里变量的用途（显示在变量值下面） */
const VAR_DOC = {
  max: { i: '正在看第几个人（数组下标，从 0 开始）', best: '到目前为止见过的最高分，也就是“擂主”的分数' },
  cx: { n: '数据规模：一共有多少个数', '写法一': '两两比较要做的次数，约 $n^{2}/2$', '写法二': '先排序再扫一遍的次数，约 n·log₂n' },
  lb: { l: '答案可能出现的区间左端（含）', r: '答案可能出现的区间右端（含）', mid: '这次拿来试的中间位置 (l + r) / 2' },
  eq: { l: '还没排除的区间左端', r: '还没排除的区间右端', mid: '这次比较的中间位置' },
  bug: { l: '区间左端', r: '区间右端：写错时 l、r 可能永远不再变', mid: '中间位置；向下取整让它可能一直等于 l' },
  ans: { l: '答案区间左端：这里的值“一定可行”', r: '答案区间右端：这里的值“一定不可行”', mid: '这次去试的答案；check(mid) 判断它行不行' },
  merge: { i: '左半边正在比较的位置', j: '右半边正在比较的位置', cnt: '已经数到的逆序对个数' },
  pre: { i: '正在算第几个前缀和 s[i]', l: '询问区间左端', r: '询问区间右端' },
  diff: { x: '这次操作的区间左端', y: '这次操作的区间右端', z: '这次给区间里每个数加上的值' },
  win: { l: '窗口左端：缩窗口时它往右走', r: '窗口右端：扩窗口时它往右走', kinds: '窗口里已经出现了几位不同的画家' },
  perm: { k: 'dfs(k) 正在决定第 k 个位置放哪个数', '深度': '调用栈里还没返回的 dfs 层数' },
  bfs: { '当前': '刚从队首取出、正在扩展的格子', '队长': '队列里还在排队、等着被扩展的格子数' },
  greedy: { i: '正在考虑第几个活动（已按结束时间排好）', end: '上一个被选中的活动的结束时间', cnt: '已经选了几个活动' },
  knap: { i: '正在考虑第几株草药', j: '背包剩余容量（采药时间）正在枚举到多少', 'dp[T]': '容量为 T 时能得到的最大价值，也就是最终答案' },
  ktree: { best: '目前找到的最好方案的总价值', '调用次数': '递归函数一共被调用了多少次，体现“暴力有多慢”' },
  mknap: { '第几种': '正在处理第几种物品（已拆成若干份）', j: '正在更新的容量', 'dp[W]': '容量为 W 时的最大价值' },
  dij: { u: '这一轮确定下来的、离起点最近的点', 'd[u]': '起点到 u 的最短距离（已经确定，不会再变）', '堆大小': '优先队列里还有多少条候选记录' },
  sieve: { i: '正在用来划掉倍数的那个数', '质数': '目前已经确认的质数个数', '划掉次数': '一共做了多少次“划掉”的操作' },
  qpow: { r: '结果累乘器：最后就是 a^b mod p', a: '底数，每一轮自己平方一次（$a, a^{2}, a^{4}$ …）', b: '还剩下的指数；看它最低位是 1 还是 0' },
  gcd: { '步数': '辗转相除已经做了几次' },
  io: { a: '第一次 cin 读进来的数', b: '第二次 cin 读进来的数' },
  expr: { '第几个': '正在演示第几个表达式' },
  cond: { t: '刚读进来的成绩，要判断它属于哪一档' },
  loop: { i: '循环变量：数到第几了', sum: '累加器：前面所有 i 加起来的和' },
  ascii: { i: '正在看字符串的第几个字符', cnt: '数到的数字字符个数' },
  func: { n: 'main 里要判断的数，调用时把它的值传进去', x: 'isPrime 的参数：n 的一份复印件，只在函数里存在', d: '正在试的因子，从 2 试到 $\\sqrt{x}$' }
};

let treeFit = false;
function renderTree() {
  const own = frames[fi].tree, T = own || frames.tree, sec = $('#lab-tree');
  if (!T) { sec.hidden = true; return; }
  sec.hidden = false;
  $('#tree-title').textContent = T.title; $('#tree-hint').textContent = T.hint || '';
  let cur = null, order = 0; const vis = new Map(), rev = new Set(), fin = new Set();
  let k0 = own ? fi : 0; if (!own) for (let k = fi; k > 0; k--) if (frames[k].treset) { k0 = k; break; }
  for (let k = k0; k <= fi; k++) {
    const f = frames[k];
    (f.tv || []).forEach(x => { if (!vis.has(x)) vis.set(x, ++order); });
    if (Object.prototype.hasOwnProperty.call(f, 'tn') && f.tn !== undefined) cur = f.tn;
    if (cur !== null && !vis.has(cur)) vis.set(cur, ++order);
    (f.tr || []).forEach(x => rev.add(x)); [].concat(f.tf === undefined ? [] : f.tf).forEach(x => { if (x !== null && x !== undefined) fin.add(x); });
  }
  const tq = new Set(frames[fi].tq || []), N = T.nodes;
  const shown = new Set(); N.forEach(n => { if (T.ghost || rev.has(n.id) || vis.has(n.id)) { let q = n.id; while (q !== -1 && q !== undefined && !shown.has(q)) { shown.add(q); q = N[q].p; } } });
  const path = new Set(); { let q = cur; while (q !== null && q !== -1 && q !== undefined) { path.add(q); q = N[q].p; } }
  const kids = id => N.filter(n => n.p === id && shown.has(n.id)).sort((a, b) => (a.side ?? 0.5) - (b.side ?? 0.5) || a.id - b.id);
  const tw = s => [...String(s ?? '')].reduce((a, ch) => a + (/[\u2e80-\uffff]/.test(ch) ? 12.5 : 7.1), 0);
  const show2 = n => fin.has(n.id) && n.after !== undefined ? n.after : n.sub;
  const W = n => Math.max(40, tw(n.label) + 18, show2(n) ? tw(show2(n)) * 0.92 + 16 : 0), Hn = n => show2(n) ? 38 : 26, GAP = 12, ROW = 74;
  const sw = new Map(), pos = new Map();
  const mw = n => { if (sw.has(n.id)) return sw.get(n.id); const ks = kids(n.id), sum = ks.reduce((a, k) => a + mw(k), 0) + Math.max(0, ks.length - 1) * GAP, v = Math.max(W(n), sum); sw.set(n.id, v); return v; };
  const place = (n, x0, dep) => { const ks = kids(n.id); let cx; if (!ks.length) cx = x0 + sw.get(n.id) / 2; else { const sum = ks.reduce((a, k) => a + sw.get(k.id), 0) + (ks.length - 1) * GAP; let x = x0 + (sw.get(n.id) - sum) / 2; ks.forEach(k => { place(k, x, dep + 1); x += sw.get(k.id) + GAP; }); cx = (pos.get(ks[0].id).x + pos.get(ks[ks.length - 1].id).x) / 2; } pos.set(n.id, { x: cx, y: 18 + dep * ROW }); };
  const roots = N.filter(n => n.p === -1 && shown.has(n.id)); let x0 = 10, maxD = 0;
  roots.forEach(r => { mw(r); place(r, x0, 0); x0 += sw.get(r.id) + GAP * 2; });
  pos.forEach(p => { maxD = Math.max(maxD, p.y); });
  const Wt = Math.max(x0, 200), Ht = maxD + 60;
  let edges = '', nodes = '';
  N.forEach(n => {
    if (!shown.has(n.id)) return; const P = pos.get(n.id), h = Hn(n), w = W(n);
    if (n.p !== -1 && pos.has(n.p)) {
      const Q = pos.get(n.p), y1 = Q.y + Hn(N[n.p]), y2 = P.y, my = (y1 + y2) / 2;
      const cls = path.has(n.id) && path.has(n.p) ? 'on path' : vis.has(n.id) ? 'on' : n.kind === 'cut' && (rev.has(n.id) || vis.has(n.id)) ? 'cutl' : '';
      edges += '<path class="te ' + cls + '" d="M' + Q.x + ' ' + y1 + 'C' + Q.x + ' ' + my + ' ' + P.x + ' ' + my + ' ' + P.x + ' ' + y2 + '"/>';
      if (n.el) edges += '<text class="tel" x="' + ((Q.x + P.x) / 2 + (P.x >= Q.x ? 4 : -4)) + '" y="' + (my + 4) + '" text-anchor="' + (P.x > Q.x + 2 ? 'start' : P.x < Q.x - 2 ? 'end' : 'middle') + '">' + esc(n.el) + '</text>';
    }
    const st = n.id === cur ? 'cur' : path.has(n.id) ? 'path' : vis.has(n.id) ? 'vis' : tq.has(n.id) ? 'q' : (n.kind === 'cut' && rev.has(n.id)) ? 'cutn' : (T.ghost ? 'ghost' : 'pend');
    const done = fin.has(n.id) ? (n.kind === 'cut' ? ' fcut' : ' fok') : '';
    nodes += '<g class="tnode ' + st + done + (n.dup ? ' dup' : '') + (n.kind ? ' k-' + n.kind : '') + '" transform="translate(' + (P.x - w / 2) + ' ' + P.y + ')"><rect width="' + w + '" height="' + h + '" rx="' + (h / 2 > 14 ? 9 : 13) + '"/><text class="tl1" x="' + w / 2 + '" y="17">' + esc(n.label) + '</text>' + (show2(n) ? '<text class="tl2" x="' + w / 2 + '" y="31">' + esc(show2(n)) + '</text>' : '') +
      (vis.has(n.id) ? '<g class="tord"><circle cx="0" cy="0" r="8"/><text x="0" y="3.5">' + vis.get(n.id) + '</text></g>' : '') + (n.kind === 'cut' && (rev.has(n.id) || vis.has(n.id) || fin.has(n.id)) ? '<text class="tx" x="' + (w - 7) + '" y="11">✕</text>' : '') + '</g>';
  });
  const box = $('#tree-box');
  box.classList.toggle('fit', treeFit);
  box.innerHTML = '<svg class="tree-svg" viewBox="-12 -12 ' + (Wt + 24) + ' ' + (Ht + 12) + '" ' + (treeFit ? '' : 'width="' + (Wt + 24) + '" height="' + (Ht + 12) + '"') + ' role="img" aria-label="' + esc(T.title) + '">' + edges + nodes + '</svg>';
  if (!treeFit && cur !== null && pos.has(cur)) { const P = pos.get(cur); box.scrollLeft = Math.max(0, P.x + 12 - box.clientWidth / 2); box.scrollTop = Math.max(0, P.y - box.clientHeight / 2 + 20); }
}
$('#tree-fit').addEventListener('click', () => { treeFit = !treeFit; $('#tree-fit').textContent = treeFit ? '放大看细节' : '缩小看全貌'; renderTree(); });
function renderFig() {
  const sec = $('#lab-fig'), G = demo.fig;
  if (!G) { sec.hidden = true; return; }
  sec.hidden = false; $('#fig-title').textContent = G.title; $('#fig-hint').textContent = G.hint || '';
  try { $('#fig-box').innerHTML = G.draw(frames[fi], demo.cfg, frames, fi); } catch (e) { $('#fig-box').innerHTML = ''; console.error(e); }
}
function renderLabNav() {
  $('#lab-stages').innerHTML = ORDER.filter(i => DEMOS.some(d => d.stage === i)).map(i => (i === ORDER.find(n => !STAGES[n].syn) && STAGES[ORDER[0]].syn ? '<span class="lab-sep" aria-hidden="true"></span>' : '') + '<button data-lab-stage="' + i + '" aria-pressed="' + (demo.stage === i) + '"' + (STAGES[i].syn ? ' class="syn"' : '') + '><small>' + tag(i) + '</small>' + STAGE_SHORT[i] + '</button>').join('');
  $('#lab-tabs').innerHTML = DEMOS.filter(d => d.stage === demo.stage).map(d => '<button role="tab" data-demo="' + d.id + '" aria-selected="' + (d === demo) + '">' + d.tab + '</button>').join('');
  $('#lab-stage-link').innerHTML = STAGES[demo.stage] ? '对应课程：<button class="linkish" data-go-stage="' + demo.stage + '">' + label(demo.stage) + ' · ' + STAGES[demo.stage].title + ' →</button>' : '';
}
function openDemo(id) { const d = DEMOS.find(x => x.id === id); if (!d) return; demo = d; renderLabNav(); renderConfig(); renderLabProb(); resetLab(); }
function renderConfig() { $('#lab-config').innerHTML = demo.config(demo.cfg); }
function buildFrames() { frames = demo.build(demo.cfg); fi = 0; }
function renderLab() {
  const f = frames[fi], c = demo.cfg;
  $('#code-title').textContent = demo.title(c);
  const cnt = {}, seq = []; for (let k = 0; k <= fi; k++) { const L = frames[k].line; if (L === undefined || L === null || L < 0) continue; cnt[L] = (cnt[L] || 0) + 1; if (seq[seq.length - 1] !== L) seq.push(L); }
  $('#lab-code').innerHTML = demo.code(c).map((ln, k) => '<span class="cl' + (k === f.line ? ' cur' : '') + (cnt[k] ? ' ran' : '') + '"><b class="g" title="这一行已经执行了 ' + (cnt[k] || 0) + ' 次">' + (cnt[k] ? '×' + cnt[k] : '') + '</b><i class="ln">' + (k + 1) + '</i>' + hlCpp(ln) + '</span>').join('');
  const tail = seq.slice(-9); $('#code-trace').innerHTML = tail.length ? '<b>执行路线</b>' + (seq.length > tail.length ? '<span class="tr-more">…</span>' : '') + tail.map((L, q) => { const pv = q ? tail[q - 1] : (seq.length > tail.length ? seq[seq.length - tail.length - 1] : null); const j = pv === null ? '' : L < pv ? '<span class="tr-j back" title="跳回前面（循环又来一圈 / 函数返回）">↺</span>' : L > pv + 1 ? '<span class="tr-j fwd" title="跳过了中间几行">↷</span>' : '<span class="tr-j">→</span>'; return j + '<span class="tr-l' + (q === tail.length - 1 ? ' now' : '') + '">' + (L + 1) + '</span>'; }).join('') : '<b>执行路线</b><span class="tr-more">还没开始</span>';
  const cur = $('#lab-code .cur'); if (cur && cur.scrollIntoViewIfNeeded) cur.scrollIntoViewIfNeeded(false);
  $('#viz').innerHTML = demo.draw(f, c);
  $('#viz-note').textContent = f.note; $('#viz-note').classList.toggle('warn', !!f.stuck);
  const VD = VAR_DOC[demo.id] || {};
  $('#vars').innerHTML = demo.vars(f, c).map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>' + (VD[k] ? '<small>' + esc(VD[k]) + '</small>' : '') + '</div>').join('');
  $('#counter').innerHTML = [demo.count(f, c), guessed ? '猜对 ' + guessRight + '/' + guessed : ''].filter(Boolean).join(' · ');
  $('#step-back').disabled = fi === 0; $('#step').disabled = fi >= frames.length - 1;
  $('#frame-pos').textContent = (fi + 1) + ' / ' + frames.length;
  renderTree(); renderFig();
}
function askGuess() {
  const f = frames[fi + 1]; if (!$('#predict').checked || !f || !f.guess) return false;
  const g = $('#guess');
  g.hidden = false; g.innerHTML = '<p><strong>先猜：</strong>' + esc(f.guess.q) + '</p><div class="row">' + f.guess.opts.map(([t, v]) => '<button data-guess="' + esc(v) + '">' + esc(t) + '</button>').join('') + '</div>';
  stop(); return true;
}
$('#guess').addEventListener('click', e => { const b = e.target.closest('[data-guess]'); if (!b) return; const f = frames[fi + 1], ok = b.dataset.guess === String(f.guess.ans); guessed++; if (ok) guessRight++; rec.guess.n++; if (ok) rec.guess.ok++; save(); $('#guess').hidden = true; fi++; renderLab(); toast(ok ? '猜对了 ✓' : '这次猜错了，看看下方说明'); window.IKTfx && (ok ? IKTfx.ok($('#viz')) : IKTfx.bad($('#viz-note'))); });
function step() { if (fi >= frames.length - 1) { stop(); return; } if (!$('#guess').hidden) return; if (askGuess()) { window.IKTfx && IKTfx.play('open'); return; } fi++; renderLab(); window.IKTfx && IKTfx.step(); }
function stop() { clearInterval(timer); timer = 0; $('#play').textContent = '自动播放'; }
$('#step').onclick = step;
$('#step-back').onclick = () => { stop(); $('#guess').hidden = true; if (fi > 0) { fi--; renderLab(); } };
$('#play').onclick = () => { if (timer) { stop(); return; } if (fi >= frames.length - 1) { fi = 0; renderLab(); } $('#play').textContent = '暂停'; timer = setInterval(step, +$('#speed').value); };
$('#speed').oninput = () => { if (timer) { stop(); $('#play').click(); } };
function resetLab() { stop(); $('#guess').hidden = true; guessed = guessRight = 0; buildFrames(); renderLab(); }
$('#lab').addEventListener('click', e => {
  if (showCode(e)) return;
  const s = e.target.closest('[data-lab-stage]'); if (s) { const d = DEMOS.find(x => x.stage === +s.dataset.labStage); if (d) openDemo(d.id); return; }
  const t = e.target.closest('[data-demo]'); if (t) { openDemo(t.dataset.demo); return; }
});
$('#lab-config').addEventListener('change', e => { if (e.target.id && demo.input && demo.input(e.target.id, e.target.value, demo.cfg)) { renderConfig(); renderLabProb(); resetLab(); } });
$('#lab-config').addEventListener('click', e => { const b = e.target.closest('button[id^="cfg-"]'); if (b && demo.act && demo.act(b.id, demo.cfg)) { renderConfig(); resetLab(); } });
document.addEventListener('keydown', e => { if (cur !== 'lab' || e.target.matches('input,textarea,select')) return; if (e.key === ' ' && e.target.matches('button')) return; if (e.key === 'ArrowRight') { e.preventDefault(); step(); } if (e.key === 'ArrowLeft') { e.preventDefault(); $('#step-back').click(); } if (e.key === ' ') { e.preventDefault(); $('#play').click(); } });

function showCode(e) {
  const b = e.target.closest('[data-showcode]'); if (!b) return false;
  const box = b.closest('.pbody').querySelector('.pcode');
  if (box.hidden) { box.innerHTML = codeBlock(b.dataset.showcode); box.hidden = false; b.textContent = '收起参考代码'; } else { box.hidden = true; b.textContent = '看参考代码（先自己写）'; }
  return true;
}
/* ---------- 练习 ---------- */
let filter = -1;
function renderSummary() {
  const right = QUIZ.filter((_, k) => rec.ans[k] === true).length, wrong = QUIZ.filter((_, k) => rec.ans[k] === false).length;
  $('#algo-summary').innerHTML = [['阶段完成', rec.done.length + '<small>/' + STAGES.length + '</small>'], ['答对', right + '<small>/' + QUIZ.length + '</small>'], ['待重练', wrong + '<small> 道</small>'], ['实验台猜测', rec.guess.n ? rec.guess.ok + '<small>/' + rec.guess.n + '</small>' : '—']].map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('');
  return wrong;
}
function renderFilter() {
  const wrong = renderSummary();
  $('#algo-filter').innerHTML = '<span class="ctl-label">阶段</span>' + [-1, ...ORDER].map(s => '<button data-filter="' + s + '" aria-pressed="' + (filter === s) + '">' + (s < 0 ? '全部' : label(s)) + '</button>').join('') + '<button data-filter="w" aria-pressed="' + (filter === 'w') + '"' + (wrong ? '' : ' disabled') + '>只看错题 <small>' + wrong + '</small></button>';
}
function renderPractice() {
  renderFilter();
  $('#algo-quiz').innerHTML = QUIZ.map((q, k) => ({ q, k })).sort((a, b) => ORDER.indexOf(a.q.s) - ORDER.indexOf(b.q.s)).filter(({ q, k }) => filter === -1 || (filter === 'w' ? rec.ans[k] === false : q.s === filter)).map(({ q, k }) => '<form class="drill-card algo-q' + (rec.ans[k] === true ? ' ok' : rec.ans[k] === false ? ' bad' : '') + '" data-k="' + k + '"><p class="question-topic">' + label(q.s) + ' · ' + STAGES[q.s].title + '</p><fieldset><legend>' + (k + 1) + '. ' + q.q + '</legend>' + (q.num ? '<input type="number" name="v" required inputmode="numeric" aria-label="答案">' : shuffled(q.o).map(([o, n]) => '<label><input type="radio" name="v" value="' + n + '" required> ' + o + '</label>').join('')) + '</fieldset><button type="submit">核对</button><div class="drill-result" role="status"></div></form>').join('') || '<p class="empty">没有符合条件的题目。</p>';
  const stages = filter === -1 || filter === 'w' ? ORDER : [filter];
  const n = stages.reduce((t, i) => t + STAGES[i].probs.length, 0);
  $('#algo-probs').innerHTML = '<div class="section-heading compact"><div><p class="eyebrow">PROBLEM SET / 洛谷 + HDU</p><h2>OJ 题单 <small>' + n + ' 道</small></h2><p>每道题都附题意概括、样例、思路和已测试的参考代码。先自己写，卡住再看。</p></div></div>' +
    stages.filter(i => STAGES[i].probs.length).map(i => '<section class="prob-list"><h3>' + label(i) + ' · ' + STAGES[i].title + '</h3>' + STAGES[i].probs.map(k => probCard(k, false)).join('') + '</section>').join('');
}
$('#practice').addEventListener('click', e => { if (showCode(e)) return; const b = e.target.closest('[data-filter]'); if (b) { filter = b.dataset.filter === 'w' ? 'w' : +b.dataset.filter; renderPractice(); } });
$('#practice').addEventListener('submit', e => {
  e.preventDefault(); const form = e.target, k = +form.dataset.k, q = QUIZ[k], v = Number(new FormData(form).get('v'));
  const ok = q.num ? Math.abs(v - q.a) <= q.tol : v === q.a; rec.ans[k] = ok; save();
  const r = $('.drill-result', form); r.className = 'drill-result ' + (ok ? 'ok' : 'bad'); r.innerHTML = '<strong>' + (ok ? '答对了。' : '再想想。') + '</strong>' + q.why;
  form.classList.toggle('ok', ok); form.classList.toggle('bad', !ok); window.IKTfx && (ok ? IKTfx.ok(r) : IKTfx.bad(r));
  renderFilter();
});

/* ---------- 启动 ---------- */
renderLabNav(); renderConfig(); renderLabProb(); buildFrames(); renderLab(); meter(); lesson(ORDER.find(i => !rec.done.includes(i)) ?? ORDER[ORDER.length - 1], false);
go(location.hash.slice(1) || 'route', false);
})();
