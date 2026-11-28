#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 100000, M = 200000;
const ll MOD = 1000000007;
ll sum[4 * N], lz[4 * N];
void apply(int o, int l, int r, ll v) { sum[o] += v * (r - l + 1); lz[o] += v; }
void push(int o, int l, int r) {           // 懒标记下传
    if (!lz[o]) return;
    int m = (l + r) / 2;
    apply(o * 2, l, m, lz[o]); apply(o * 2 + 1, m + 1, r, lz[o]); lz[o] = 0;
}
void upd(int o, int l, int r, int L, int R, ll v) {
    if (L <= l && r <= R) { apply(o, l, r, v); return; }
    push(o, l, r); int m = (l + r) / 2;
    if (L <= m) upd(o * 2, l, m, L, R, v);
    if (R > m) upd(o * 2 + 1, m + 1, r, L, R, v);
    sum[o] = sum[o * 2] + sum[o * 2 + 1];
}
ll qry(int o, int l, int r, int L, int R) {
    if (L <= l && r <= R) return sum[o];
    push(o, l, r); int m = (l + r) / 2; ll s = 0;
    if (L <= m) s += qry(o * 2, l, m, L, R);
    if (R > m) s += qry(o * 2 + 1, m + 1, r, L, R);
    return s;
}
int main() {
    X = 998244353;
    ll ans = 0;
    for (int i = 0; i < M; i++) {
        int t = nxt() % 2, l = nxt() % N + 1, r = nxt() % N + 1;
        if (l > r) swap(l, r);
        if (t == 0) { ll v = nxt() % 1000 + 1; upd(1, 1, N, l, r, v); }
        else ans = (ans + qry(1, 1, N, l, r)) % MOD;      // 区间和本身不取模，最多约 2e16
    }
    printf("%lld\n", ans);
}
