#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }
const int N = 1000000, K = 1000;
int a[N], qmax[N], qmin[N];            // 两个单调队列，存下标
int main() {
    X = 7340033;
    for (int i = 0; i < N; i++) a[i] = nxt() % 1000000000;
    int h1 = 0, t1 = 0, h2 = 0, t2 = 0;
    ll ans = 0;
    for (int i = 0; i < N; i++) {
        while (t1 > h1 && a[qmax[t1 - 1]] <= a[i]) t1--;   // 队尾比我小的永远当不了最大值
        qmax[t1++] = i;
        while (t2 > h2 && a[qmin[t2 - 1]] >= a[i]) t2--;
        qmin[t2++] = i;
        if (qmax[h1] <= i - K) h1++;                       // 队头滑出窗口
        if (qmin[h2] <= i - K) h2++;
        if (i >= K - 1) ans += a[qmax[h1]] - a[qmin[h2]];
    }
    printf("%lld\n", ans);
}
