#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
int main() {
    // 斐波那契串：S0 = "a"，S1 = "ab"，Sn = S(n-1) + S(n-2)
    string p = "a", q = "ab";
    for (int i = 2; i <= 28; i++) { string r = q + p; p = q; q = r; }
    const string &s = q;                    // S28，长度 832040
    int n = s.size();
    vector<int> pi(n, 0);
    ll sum = 0;
    for (int i = 1; i < n; i++) {           // 标准前缀函数（KMP 的 next 数组）
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) j++;
        pi[i] = j;
        sum += j;
    }
    printf("%lld\n", sum);
}
