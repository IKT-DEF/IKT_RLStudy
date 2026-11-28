import numpy as np
def G(s):
    x=s
    while True:
        x=x*48271%2147483647; yield x
g=G(31415926); N=200000
par=[0]*(N+1); dep=[0]*(N+1); dist=[0]*(N+1)
for i in range(2,N+1):
    p=i-1-next(g)%min(i-1,10); w=next(g)%100+1; par[i]=p; dep[i]=dep[p]+1; dist[i]=dist[p]+w
ans=0
for _ in range(3000):
    u=next(g)%N+1; v=next(g)%N+1; a,b=u,v
    while dep[a]>dep[b]: a=par[a]
    while dep[b]>dep[a]: b=par[b]
    while a!=b: a=par[a]; b=par[b]
    ans+=dist[u]+dist[v]-2*dist[a]
print('p07',ans)
g=G(16777259); a=np.array([next(g)%1000000000 for _ in range(N)],dtype=np.int64)
s=0
for _ in range(400):
    l=next(g)%N+1; r=next(g)%N+1
    if l>r: l,r=r,l
    k=next(g)%(r-l+1)+1
    s+=int(np.partition(a[l-1:r],k-1)[k-1])
print('p10',s)
