#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 200000, Q = 200000, T = N * 20;
int a[N + 1], vals[N], root[N + 1], L[T], R[T], cnt[T], tot;
int ins(int pre, int l, int r, int p) {        // 可持久化：只新建一条链，其余节点共用旧版本
    int o = ++tot; L[o] = L[pre]; R[o] = R[pre]; cnt[o] = cnt[pre] + 1;
    if (l < r) { int m = (l + r) / 2; if (p <= m) L[o] = ins(L[pre], l, m, p); else R[o] = ins(R[pre], m + 1, r, p); }
    return o;
}
int kth(int u, int v, int l, int r, int k) {   // 版本 v 减版本 u = 区间 (l..r] 里每个值出现的次数
    if (l == r) return l;
    int m = (l + r) / 2, c = cnt[L[v]] - cnt[L[u]];
    return k <= c ? kth(L[u], L[v], l, m, k) : kth(R[u], R[v], m + 1, r, k - c);
}
int main() {
    X = 16777259;
    for (int i = 1; i <= N; i++) a[i] = nxt() % 1000000000, vals[i - 1] = a[i];
    sort(vals, vals + N); int D = unique(vals, vals + N) - vals;          // 离散化
    for (int i = 1; i <= N; i++) root[i] = ins(root[i - 1], 0, D - 1, lower_bound(vals, vals + D, a[i]) - vals);
    ll ans = 0;
    for (int i = 0; i < 400; i++) {
        int l = nxt() % N + 1, r = nxt() % N + 1; if (l > r) swap(l, r);
        int k = nxt() % (r - l + 1) + 1;
        ans += vals[kth(root[l - 1], root[r], 0, D - 1, k)];
    }
    printf("%lld\n", ans);
}
