#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 200000, Q = 200000, LG = 18;
int up[LG][N + 1], dep[N + 1];
ll dist[N + 1];                                 // 到根（1 号）的带权距离
int lca(int u, int v) {
    if (dep[u] < dep[v]) swap(u, v);
    for (int k = LG - 1; k >= 0; k--) if (dep[u] - (1 << k) >= dep[v]) u = up[k][u];
    if (u == v) return u;
    for (int k = LG - 1; k >= 0; k--) if (up[k][u] != up[k][v]) u = up[k][u], v = up[k][v];
    return up[0][u];
}
int main() {
    X = 31415926;
    up[0][1] = 1;
    for (int i = 2; i <= N; i++) {
        int p = i - 1 - nxt() % min(i - 1, 10);       // 父亲在 [i-10, i-1] 里：树很深，暴力往上跳会超时
        int w = nxt() % 100 + 1;
        up[0][i] = p; dep[i] = dep[p] + 1; dist[i] = dist[p] + w;   // 父亲编号更小，顺序算即可，不用递归
    }
    for (int k = 1; k < LG; k++) for (int i = 1; i <= N; i++) up[k][i] = up[k - 1][up[k - 1][i]];
    ll ans = 0;
    for (int i = 0; i < 3000; i++) {
        int u = nxt() % N + 1, v = nxt() % N + 1;
        ans += dist[u] + dist[v] - 2 * dist[lca(u, v)];
    }
    printf("%lld (maxdep %d)\n", ans, *max_element(dep + 1, dep + N + 1));
}
