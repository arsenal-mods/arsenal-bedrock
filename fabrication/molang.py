"""Petit interpréteur Molang : rejoue les vrais fichiers du pack pour en vérifier l'image."""
import re, math, random, json, glob, os, fnmatch, numpy as np
TOK=re.compile(r"\s*(?:(\d+\.?\d*|\.\d+)|('[^']*')|(\?\?|&&|\|\||==|!=|<=|>=|[-+*/%()<>?:,;=!{}])|([A-Za-z_][\w.]*))")
_c={}
def comp(s):
    if s in _c: return _c[s]
    t=[]; i=0; s2=s.strip()
    while i<len(s2):
        m=TOK.match(s2,i); assert m,(s,i,s2[i:i+20]); t.append(m.group(m.lastindex)); i=m.end()
    p=[0]
    def pk(): return t[p[0]] if p[0]<len(t) else None
    def nx(): p[0]+=1; return t[p[0]-1]
    def prim():
        x=nx()
        if x=='(': e=tern(); assert nx()==')',s; return e
        if x=='-': e=prim(); return lambda E:-e(E)
        if x=='!': e=prim(); return lambda E:0. if e(E) else 1.
        if x[0]=="'": return lambda E:x[1:-1]
        if re.match(r'[\d.]',x): v=float(x); return lambda E:v
        if pk()=='(':
            nx(); a=[]
            while pk()!=')':
                a.append(tern())
                if pk()==',': nx()
            nx(); f=x.lower(); return lambda E:E.call(f,[g(E) for g in a])
        n=x.lower(); return lambda E:E.get(n)
    def bi(ops,sub):
        def g():
            e=sub()
            while pk() in ops:
                o=nx(); r=sub(); l=e; e=(lambda l,r,o:{'*':lambda E:l(E)*r(E),'/':lambda E:l(E)/(r(E) or 1e-9),'+':lambda E:l(E)+r(E),'-':lambda E:l(E)-r(E),'<':lambda E:float(l(E)<r(E)),'>':lambda E:float(l(E)>r(E)),'<=':lambda E:float(l(E)<=r(E)),'>=':lambda E:float(l(E)>=r(E)),'==':lambda E:float(l(E)==r(E)),'!=':lambda E:float(l(E)!=r(E)),'&&':lambda E:float(bool(l(E)) and bool(r(E))),'||':lambda E:float(bool(l(E)) or bool(r(E)))}[o])(l,r,o)
            return e
        return g
    mul=bi(('*','/'),prim); add=bi(('+','-'),mul); cmp_=bi(('<','>','<=','>='),add); eq=bi(('==','!='),cmp_); et=bi(('&&',),eq); ou=bi(('||',),et)
    def nul():
        e=ou()
        if pk()=='??': nx(); r=nul(); l=e; return lambda E:(lambda v:r(E) if v is None else v)(l(E))
        return e
    def tern():
        c=nul()
        if pk()=='?': nx(); a=tern(); assert nx()==':',s; b=tern(); return lambda E:a(E) if c(E) else b(E)
        return c
    if len(t)>1 and t[1]=='=' : n=t[0].lower(); p[0]=2; e=tern(); f=lambda E:E.v.__setitem__(n,e(E))
    else: f=tern()
    if pk()==';': nx()
    assert p[0]==len(t),('reste',s,t[p[0]:]); _c[s]=f; return f
class Env:
    def __init__(s,props): s.p=props; s.v={}; s.t=0; s.dt=.05
    def get(s,n):
        if n[:2]=='v.' or n.startswith('variable.'): return s.v.get('v.'+n.split('.',1)[1])
        if n in('q.life_time','query.life_time'): return s.t
        if n=='q.delta_time': return s.dt
        if n=='q.target_x_rotation': return globals().get('PITCH',0.)
        if n=='q.body_y_rotation': return globals().get('CORPS',0.)
        if n in('q.target_y_rotation','q.modified_move_speed'): return 0.
        raise KeyError(n)
    def call(s,f,a):
        if f=='q.property': k=a[0].split(':')[1]; assert k in s.p,('propriété inconnue',k); return float(s.p[k])
        r=math.radians
        return {'math.sin':lambda:math.sin(r(a[0])),'math.cos':lambda:math.cos(r(a[0])),'math.floor':lambda:math.floor(a[0]),'math.mod':lambda:math.fmod(a[0],a[1]),'math.clamp':lambda:max(a[1],min(a[2],a[0])),'math.min':lambda:min(a),'math.max':lambda:max(a),'math.abs':lambda:abs(a[0]),'math.random':lambda:random.uniform(*a),'math.sqrt':lambda:math.sqrt(max(0,a[0])),'math.atan2':lambda:math.degrees(math.atan2(*a)),'math.exp':lambda:math.exp(a[0]),'math.pow':lambda:a[0]**a[1],'math.round':lambda:round(a[0])}[f]()
RP='/opt/arsenal/fabrication/out/Arsenal_RP'; BP=RP.replace('_RP','_BP'); AN={}
def charge():
    for f in glob.glob(RP+'/animations/*.json'): AN.update(json.load(open(f))['animations'])
RC={}
def etat(n,props={},t=3.,evts=()):
    """état d'une entité après t secondes : poses des os, visibilité, texture, matière"""
    if not AN: charge(); [RC.update(json.load(open(f))['render_controllers']) for f in glob.glob(RP+'/render_controllers/*.json')]
    D=json.load(open(f'{RP}/entity/{n}.entity.json'))['minecraft:client_entity']['description']; d=json.load(open(f'{BP}/entities/{n}.json'))['minecraft:entity']['description'].get('properties',{})
    P={k.split(':')[1]:v['default'] for k,v in d.items()}
    for k,v in props.items(): r=d['arsenal:'+k]['range']; assert r[0]<=v<=r[1],(n,k,v,r); P[k]=v
    E=Env(P); T=np.arange(0,t+.001,.05) if D['scripts'].get('pre_animation') else [t]
    for x in T:
        E.t=x
        for q in D['scripts'].get('pre_animation',[]): comp(q)(E)
        for q in evts: q(E,x)
    ev=lambda v:float(comp(v)(E)) if isinstance(v,str) else float(v)
    poses={}
    for a in D['animations'].values():
        for b,o in AN[a]['bones'].items():
            f=lambda k,z:z if k not in o else ([ev(v) for v in o[k]] if isinstance(o[k],list) else [ev(o[k])]*3)
            poses[b]=(f('position',[0,0,0]),f('rotation',[0,0,0]),f('scale',[1,1,1]))
    ref=lambda s:s.split('.')[-1].lower(); couches=[]
    for rc in D['render_controllers']:
        if not isinstance(rc,str):
            (rc,cond),=rc.items()
            if not ev(cond): continue
        r=RC[rc]; couches.append(couche_(D,r,ev,ref))
    if not couches: couches=[couche_(D,RC[D['render_controllers'][0]],ev,ref)]
    sc=D['scripts'].get('scale','1'); z=dict(couches[0]); z.update(poses=poses,ech=ev(sc),couches=couches); return z

def couche_(D,r,ev,ref):
    G=r['geometry']; arr=r.get('arrays',{})
    def choix(e,k):
        m=re.match(r"Array\.(\w+)\[(.*)\]$",e)
        return arr[k][f'Array.{m[1]}'][int(ev(m[2]))] if m else e
    geo_=D['geometry'][ref(choix(G,'geometries'))]; tx=D['textures'][ref(choix(r['textures'][0],'textures'))]
    mats=[(list(m)[0],D['materials'][ref(list(m.values())[0])]) for m in r['materials']]; vis=[(k,v) for d_ in r.get('part_visibility',[]) for k,v in d_.items()]
    def voit(b):
        z=True
        for k,v in vis:
            if fnmatch.fnmatchcase(b,k): z=bool(ev(v)) if not isinstance(v,bool) else v
        return z
    def mat(b):
        z=None
        for k,v in mats:
            if fnmatch.fnmatchcase(b,k): z=v
        return z
    return dict(geo=geo_.replace('geometry.arsenal.',''),tex=f'{RP}/{tx}.png',voit=voit,mat=mat)
