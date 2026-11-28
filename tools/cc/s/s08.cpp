#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
typedef __int128 LL;
ll exgcd(ll a, ll b, ll &x, ll &y) {            // 返回 g = gcd(a,b)，并求出 a*x + b*y = g
    if (!b) { x = 1; y = 0; return a; }
    ll g = exgcd(b, a % b, y, x); y -= a / b * x; return g;
}
int main() {
    ll m[] = {30240, 58344, 137655, 5129998, 9699690};
    ll r[] = {17109, 22101, 117909, 336837, 7942299};
    ll R = r[0], M = m[0];                        // 当前合并结果：x ≡ R (mod M)
    for (int i = 1; i < 5; i++) {
        // 设 x = R + M*t，要求 M*t ≡ r[i] - R (mod m[i])
        ll x, y, g = exgcd(M, m[i], x, y), c = ((r[i] - R) % m[i] + m[i]) % m[i];
        if (c % g) { puts("-1"); return 0; }     // 无解：差不是 gcd 的倍数
        ll mod = m[i] / g;
        ll t = (ll)((LL)(x % mod + mod) % mod * (c / g) % mod);   // 乘法可能超 long long，用 __int128
        ll newM = M / g * m[i];                   // lcm，先除后乘
        R = (ll)(((LL)R + (LL)M * t) % newM);
        M = newM;
    }
    printf("%lld\n", R);
}
