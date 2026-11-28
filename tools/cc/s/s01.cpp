#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 200000, V = 1000000;
int t[V + 1];                       // 树状数组：t 记录“值 = 下标-1”的数出现了几次
void add(int i) { for (; i <= V; i += i & -i) t[i]++; }
int ask(int i) { int s = 0; for (; i > 0; i -= i & -i) s += t[i]; return s; }
int a[N];
int main() {
    X = 20261126;
    for (int i = 0; i < N; i++) a[i] = nxt() % V;
    ll ans = 0;
    for (int i = N - 1; i >= 0; i--) {   // 从右往左：先数右边比我小的，再把自己放进去
        ans += ask(a[i]);                 // 值 v 存在下标 v+1，ask(v) 正好是“< v 的个数”
        add(a[i] + 1);
    }
    printf("%lld\n", ans);
}
