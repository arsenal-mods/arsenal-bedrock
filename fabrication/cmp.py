import json,bisect
a,b=[json.load(open(f'/tmp/r47/tr_{v}.json')) for v in(46,47)]
print(len(a),len(b),'seulement un côté',[k for k in a if k not in b][:5],[k for k in b if k not in a][:5])
def at(L,t): i=bisect.bisect(L,[t,1e18])-1; return L[max(0,i)][1]
bad={}
for k in a:
    if k not in b: continue
    for p in a[k]:
        A,B=a[k][p],b[k].get(p); 
        if B is None: continue
        if len(A)==1 and len(B)==1 and A[0][1]==B[0][1]: continue
        T=range(0,1820); n=0; m=0
        for t in T:
            x,y=at(A,t),at(B,t)
            if isinstance(x,(int,float)) and isinstance(y,(int,float)) and abs(x-y)>0.02:
                # tolère un décalage d'un quart de seconde
                if not any(abs(at(B,t+d)-x)<=0.05 for d in range(-5,6)): n+=1; m=max(m,abs(x-y))
        if n: bad.setdefault((k.split('@')[0],p),[]).append((n,round(m,2),k))
for k,v in sorted(bad.items(),key=lambda x:-max(y[0] for y in x[1]))[:25]: print(k,len(v),max(v))
