import heapq, sys, math
from collections import deque
def G(seed):
    x=seed
    while True:
        x=x*48271%2147483647; yield x
# s01 merge-sort inversions
g=G(20261126); a=[next(g)%1000000 for _ in range(200000)]
def inv(a):
    if len(a)<2: return a,0
    m=len(a)//2; l,x=inv(a[:m]); r,y=inv(a[m:]); res=[]; i=j=0; c=x+y
    while i<len(l) and j<len(r):
        if l[i]<=r[j]: res.append(l[i]); i+=1
        else: res.append(r[j]); j+=1; c+=len(l)-i
    res+=l[i:]; res+=r[j:]; return res,c
print('s01',inv(a)[1])
# s02 via sparse-ish: deque different impl (window by heap w/ lazy delete)
g=G(7340033); a=[next(g)%1000000000 for _ in range(1000000)]; K=1000
hx=[];hn=[];s=0
for i,v in enumerate(a):
    heapq.heappush(hx,(-v,i)); heapq.heappush(hn,(v,i))
    if i>=K-1:
        while hx[0][1]<=i-K: heapq.heappop(hx)
        while hn[0][1]<=i-K: heapq.heappop(hn)
        s+=-hx[0][0]-hn[0][0]
print('s02',s)
# s05 explicit layered graph
g=G(1000003); N=10000;M=50000;Kf=2
adj=[[] for _ in range(N+1)]
for _ in range(M):
    u=next(g)%N+1;v=next(g)%N+1;w=next(g)%10000+1; adj[u].append((v,w)); adj[v].append((u,w))
INF=float('inf'); D={}
dist=[INF]*((N+1)*(Kf+1)); node=lambda v,j:j*(N+1)+v
dist[node(1,0)]=0; pq=[(0,1,0)]
while pq:
    d,u,j=heapq.heappop(pq)
    if d>dist[node(u,j)]: continue
    for v,w in adj[u]:
        if d+w<dist[node(v,j)]: dist[node(v,j)]=d+w; heapq.heappush(pq,(d+w,v,j))
        if j<Kf and d<dist[node(v,j+1)]: dist[node(v,j+1)]=d; heapq.heappush(pq,(d,v,j+1))
print('s05',min(dist[node(N,j)] for j in range(Kf+1)))
# s09 kruskal
g=G(271828); N=100000; e=[]
for _ in range(300000):
    u=next(g)%N+1;v=next(g)%N+1;w=next(g)%1000000; e.append((w,u,v))
for i in range(1,N): e.append((1000000+next(g)%1000000,i,i+1))
e.sort(); p=list(range(N+1))
def f(x):
    r=x
    while p[r]!=r: r=p[r]
    while p[x]!=r: p[x],x=r,p[x]
    return r
s=0
for w,u,v in e:
    a_,b_=f(u),f(v)
    if a_!=b_: p[a_]=b_; s+=w
print('s09',s)
