#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 10000, M = 50000, K = 2;
vector<pair<int,int>> g[N + 1];
ll d[N + 1][K + 1];
int main() {
    X = 1000003;
    for (int i = 0; i < M; i++) {
        int u = nxt() % N + 1, v = nxt() % N + 1, w = nxt() % 10000 + 1;
        g[u].push_back({v, w}); g[v].push_back({u, w});        // 无向边
    }
    for (auto &x : d) for (auto &y : x) y = LLONG_MAX;
    // 状态 (点, 已用免费次数)：相当于把图复制 K+1 层，免费边从第 j 层连到第 j+1 层
    priority_queue<tuple<ll,int,int>, vector<tuple<ll,int,int>>, greater<>> pq;
    d[1][0] = 0; pq.push({0, 1, 0});
    while (!pq.empty()) {
        auto [du, u, j] = pq.top(); pq.pop();
        if (du != d[u][j]) continue;
        for (auto [v, w] : g[u]) {
            if (du + w < d[v][j]) { d[v][j] = du + w; pq.push({d[v][j], v, j}); }
            if (j < K && du < d[v][j + 1]) { d[v][j + 1] = du; pq.push({du, v, j + 1}); }
        }
    }
    ll ans = LLONG_MAX;
    for (int j = 0; j <= K; j++) ans = min(ans, d[N][j]);   // 用不满 K 次也可以
    printf("%lld\n", ans);
}
