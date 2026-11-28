import numpy as np
x=65537
def nx():
    global x; x=x*48271%2147483647; return x
n=16; d=np.zeros((n,n),dtype=np.int64)
for i in range(n):
    for j in range(i+1,n): d[i,j]=d[j,i]=nx()%1000+1
INF=10**9; f=np.full((1<<n,n),INF,dtype=np.int64); f[1,0]=0
for S in range(1,1<<n):
    if not S&1: continue
    row=f[S]
    if row.min()>=INF: continue
    # cand[v] = min_u row[u]+d[u][v]
    cand=(row[:,None]+d).min(axis=0)
    for v in range(n):
        if not S>>v&1:
            T=S|1<<v
            if cand[v]<f[T,v]: f[T,v]=cand[v]
full=(1<<n)-1
print('s06',min(f[full,u]+d[u,0] for u in range(1,n)))
