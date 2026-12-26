import re
D='/opt/arsenal/fabrication/src/'
class F:
    def __init__(s,n): s.n=n; s.t=open(D+n).read()
    def r(s,a,b,n=1):
        c=s.t.count(a); assert c==n,(s.n,c,a[:90]); s.t=s.t.replace(a,b); return s
    def w(s): open(D+s.n,'w').write(s.t)
    def imp(s,l): # ajoute une ligne d'import après la dernière
        L=s.t.split('\n'); k=max(i for i,x in enumerate(L[:60]) if x.startswith('import ')); L.insert(k+1,l); s.t='\n'.join(L); return s
