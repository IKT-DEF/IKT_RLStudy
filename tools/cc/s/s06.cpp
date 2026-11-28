#include <bits/stdc++.h>
using namespace std;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int n = 16;
int d[n][n], f[1 << n][n];
int main() {
    X = 65537;
    for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) d[i][j] = d[j][i] = nxt() % 1000 + 1;
    memset(f, 0x3f, sizeof f);
    f[1][0] = 0;                                     // 只到过 0 号信标、人在 0
    for (int S = 1; S < (1 << n); S++) for (int u = 0; u < n; u++) {
        if (!(S >> u & 1) || f[S][u] > 1e9) continue;
        for (int v = 0; v < n; v++) if (!(S >> v & 1))
            f[S | 1 << v][v] = min(f[S | 1 << v][v], f[S][u] + d[u][v]);
    }
    int ans = INT_MAX;
    for (int u = 1; u < n; u++) ans = min(ans, f[(1 << n) - 1][u] + d[u][0]);   // 最后回到 0
    printf("%d\n", ans);
}
