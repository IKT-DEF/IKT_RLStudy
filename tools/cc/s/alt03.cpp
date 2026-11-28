#include <bits/stdc++.h>
using namespace std;typedef long long ll;
int main(){string p="a",q="ab";for(int i=2;i<=12;i++){string r=q+p;p=q;q=r;}int n=q.size();
ll a=0,b=0;vector<int>pi(n);for(int i=1;i<n;i++){int j=pi[i-1];while(j&&q[i]!=q[j])j=pi[j-1];if(q[i]==q[j])j++;pi[i]=j;a+=j;}
for(int i=1;i<n;i++){for(int L=i;L>=1;L--) if(q.compare(0,L,q,i-L+1,L)==0){b+=L;break;}}
printf("%d %lld %lld\n",n,a,b);}
