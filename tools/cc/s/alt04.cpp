#include <bits/stdc++.h>
using namespace std; typedef long long ll;
unsigned long long X; unsigned nxt(){X=X*48271%2147483647;return (unsigned)X;}
const int N=100000; ll b1[N+2],b2[N+2];
void ad(ll*b,int i,ll v){for(;i<=N;i+=i&-i)b[i]+=v;}
ll sm(ll*b,int i){ll s=0;for(;i>0;i-=i&-i)s+=b[i];return s;}
void radd(int l,int r,ll v){ad(b1,l,v);ad(b1,r+1,-v);ad(b2,l,v*(l-1));ad(b2,r+1,-v*r);}
ll pre(int i){return sm(b1,i)*i-sm(b2,i);}
int main(){X=998244353;ll ans=0;for(int i=0;i<200000;i++){int t=nxt()%2,l=nxt()%N+1,r=nxt()%N+1;if(l>r)swap(l,r);if(!t){ll v=nxt()%1000+1;radd(l,r,v);}else ans=(ans+pre(r)-pre(l-1))%1000000007;}printf("%lld\n",ans);}
