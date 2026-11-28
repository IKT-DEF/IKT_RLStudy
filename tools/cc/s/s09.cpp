#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 100000, M = 300000;
int fa[N + 1];
int find(int x) { while (fa[x] != x) x = fa[x] = fa[fa[x]]; return x; }   // 路径减半
int main() {
    X = 271828;
    vector<array<int,3>> e;                       // {w, u, v}
    for (int i = 0; i < M; i++) { int u = nxt() % N + 1, v = nxt() % N + 1, w = nxt() % 1000000; e.push_back({w, u, v}); }
    for (int i = 1; i < N; i++) e.push_back({1000000 + (int)(nxt() % 1000000), i, i + 1});   // 备用链路，保证连通
    sort(e.begin(), e.end());
    iota(fa, fa + N + 1, 0);
    ll ans = 0; int cnt = 0;
    for (auto [w, u, v] : e) {
        int a = find(u), b = find(v);
        if (a != b) { fa[a] = b; ans += w; if (++cnt == N - 1) break; }
    }
    printf("%lld\n", ans);
}
