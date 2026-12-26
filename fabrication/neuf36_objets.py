# ================================================================ v36 : objets encore plats dans la main, et animations de tous les objets
import copy
U36=Pl(128,192)
grain('rouge36',(176,34,28),32,32,7) if 0 else None
_P=P; P=U36
grain('rouge',(178,34,28),32,32,7); grain('noir',(27,29,32),32,32,6); grain('sombre',(50,54,58),32,32,9); grain('acier',(140,146,150),32,32,8); grain('blanc',(214,214,206),24,24,6); grain('olive',(86,94,64),32,32,8); grain('bleu',(44,86,140),24,24,6); grain('laiton',(190,146,64),16,16,5); grain('mousse',(196,190,170),16,16,9)
P.uni('ecran',(26,74,62),255); P.uni('ligne',(120,240,190),255); P.uni('led_r',(255,60,44),255); P.uni('led_v',(90,255,130),255); P.uni('led_a',(255,184,60),255); P.uni('bouton',(214,40,30),255)
x,y=grain('danger',(218,168,44),32,12)
for a in range(32):
    for b in range(12):
        if ((a+b)//5)%2: P.im.putpixel((x+a,y+b),(28,29,32,255))
pu=P.pave
def rond(k,cx,cz,y,h,r): return [{**pu(k,[cx-r*.4142,y,cz-r],[2*r*.4142,h,2*r]),'pivot':[cx,y,cz],'rotation':[0,a,0]} for a in(0,45,90,135)]
OUTILS={
 'extincteur':[*rond('rouge',0,0,17.4,12,2.3),*rond('rouge',0,0,29.4,.9,1.6),*rond('noir',0,0,17,.8,2.4),pu('blanc',[-1.5,21,1.75],[3,4.4,.8]),pu('noir',[-1.1,22.6,2.4],[2.2,.4,.25]),pu('noir',[-1.1,23.6,2.4],[2.2,.4,.25]),pu('acier',[-.8,30.2,-.8],[1.6,1.6,1.6]),pu('noir',[-.6,31.6,-3.2],[1.2,.6,4.4]),{**pu('noir',[-.6,32.6,-3.4],[1.2,.6,4.6]),'pivot':[0,32.6,1],'rotation':[-10,0,0]},pu('laiton',[.8,30.6,-.5],[1,1,1]),pu('noir',[-2.4,30.4,-.6],[1.8,1.2,1.2]),pu('noir',[-3.3,21,-.6],[1.1,10.2,1.2]),{**pu('noir',[-3.7,18.6,-2.6],[1.9,1.9,4]),'pivot':[-2.8,20,0],'rotation':[24,0,0]}],
 'cartouche_filtre':[*rond('olive',0,0,22,5.2,2.6),*rond('acier',0,0,27.2,.7,2.8),*rond('acier',0,0,21.4,.7,2.8),*rond('noir',0,0,27.9,.7,1.7),*rond('mousse',0,0,28.5,.25,1.3),pu('danger',[-1.4,23.6,2.05],[2.8,1.2,.8]),*[pu('sombre',[-1.8+i*1.2,21,-1.6],[.5,.5,3.2]) for i in range(4)]],
 'cle_virus':[pu('noir',[-1.3,21,-.7],[2.6,6.4,1.4]),pu('sombre',[-1.45,22.2,-.85],[2.9,1,1.7]),pu('acier',[-.9,27.4,-.45],[1.8,2.6,.9]),pu('noir',[-.5,28.6,.3],[.4,.7,.25]),pu('noir',[.2,28.6,.3],[.4,.7,.25]),pu('rouge',[-.9,23.8,.55],[1.8,2.2,.25]),pu('led_r',[-.3,26.2,.6],[.6,.6,.2]),pu('laiton',[-.4,20.2,-.3],[.8,.9,.6])],
 'cle_antivirus':[pu('blanc',[-1.3,21,-.7],[2.6,6.4,1.4]),pu('bleu',[-1.45,22.2,-.85],[2.9,1,1.7]),pu('acier',[-.9,27.4,-.45],[1.8,2.6,.9]),pu('noir',[-.5,28.6,.3],[.4,.7,.25]),pu('noir',[.2,28.6,.3],[.4,.7,.25]),pu('bleu',[-.9,23.8,.55],[1.8,2.2,.25]),pu('led_v',[-.3,26.2,.6],[.6,.6,.2]),pu('laiton',[-.4,20.2,-.3],[.8,.9,.6])],
 'telecommande_orbitale':[pu('sombre',[-2.8,20,-1],[5.6,10,2]),pu('noir',[-3.1,19.6,-1.2],[.6,10.8,2.4]),pu('noir',[2.5,19.6,-1.2],[.6,10.8,2.4]),pu('noir',[-2.1,25.8,.9],[4.2,3.6,.3]),pu('ecran',[-1.8,26.1,1.15],[3.6,3,.12]),pu('ligne',[-1.4,27.4,1.22],[2.8,.25,.1]),pu('ligne',[-.12,26.4,1.22],[.25,2.4,.1]),pu('danger',[-2,21.2,.85],[4,3.4,.3]),pu('bouton',[-1,22,1.05],[2,1.8,.7]),pu('led_a',[-2,24.9,.95],[.6,.5,.25]),pu('led_r',[1.4,24.9,.95],[.6,.5,.25]),pu('acier',[-2.2,30,-.3],[.6,4,.6]),{**pu('acier',[-3.6,33.6,-1.4],[3.4,.5,2.8]),'pivot':[-1.9,33.8,0],'rotation':[20,0,18]},pu('laiton',[-2.1,34.2,-.2],[.4,1,.4])],
 'console_operateur':[pu('olive',[-6,21,-.9],[12,8.8,1.8]),*[pu('noir',[a,b,-1.1],[1.4,1.4,2.2]) for a in(-6.3,4.9) for b in(20.7,28.7)],pu('noir',[-4.6,22.2,.8],[7.6,6.6,.3]),pu('ecran',[-4.2,22.6,1.02],[6.8,5.8,.14]),*[pu('ligne',[-3.8,23.2+i*1.2,1.1],[5.4-(i*1.7)%3,.3,.1]) for i in range(4)],*[pu('sombre',[3.5+(i%2)*1.1,23+(i//2)*1.1,.8],[.8,.8,.4]) for i in range(6)],pu('bouton',[3.7,27.2,.8],[1.4,1.4,.5]),pu('led_v',[3.5,26.4,.85],[.5,.4,.3]),pu('led_a',[4.5,26.4,.85],[.5,.4,.3]),pu('noir',[4.6,29.8,-.4],[.7,5,.7]),pu('acier',[-3,29.8,-.4],[6,.7,.8])]}
P.sauve('outils36'); P=_P
U6=('north','south','east','west','up','down')
def rect(u): x,y=u['uv']; w,h=u['uv_size']; return min(x,x+w),min(y,y+h),abs(w),abs(h)
N36=dict(north='z',south='z',east='x',west='x',up='y',down='y')
class Etagere:
    '''range des morceaux d'images, sans doublon'''
    def __init__(s,W=256): s.W=W; s.L=[]; s.v={}
    def met(s,cle,im,q,k=1.):
        c=(cle,*[round(v,1) for v in q],k)
        if c not in s.v:
            a=im.crop([int(math.floor(q[0]+.02)),int(math.floor(q[1]+.02)),int(math.ceil(q[0]+q[2]-.02)),int(math.ceil(q[1]+q[3]-.02))])
            if k!=1:
                t_=(max(1,round(a.width*k)),max(1,round(a.height*k))); q_a=a.getchannel('A').resize(t_,Image.NEAREST); a=a.convert('RGB').resize(t_,Image.BOX).convert('RGBA'); a.putalpha(q_a)
            s.v[c]=len(s.L); s.L.append(a)
        return s.v[c]
    def range(s):
        o=sorted(range(len(s.L)),key=lambda i:-s.L[i].height); x=y=h=0; s.p={}
        for i in o:
            a=s.L[i]
            if x+a.width+1>s.W: x=0; y+=h+1; h=0
            s.p[i]=(x,y,a.width,a.height); x+=a.width+1; h=max(h,a.height)
        H=y+h+1; im=Image.new('RGBA',(s.W,H),(0,0,0,0))
        for i,a in enumerate(s.L): im.paste(a,s.p[i][:2])
        return im,H
def en_main36(n,base,os_,im,k_uv,W=256,k=1.):
    '''n : objet ; base : objet dont on prend le bras, la prise et les poses ; os_ : os à poser dans « corps »'''
    D=lit(RP+f'attachables/{base}.json'); d=D['minecraft:attachable']['description']; G=lit(RP+f"models/entity/{d['geometry']['default'].split('.')[-1]}.geo.json"); g=G['minecraft:geometry'][0]; ib=Image.open(RP+d['textures']['default']+'.png').convert('RGBA'); kb=ib.width/g['description']['texture_width']; E=Etagere(W); J=[]
    def prend(c,cle,im_,m,k_):
        for fa in list(c['uv']):
            u=c['uv'][fa]; x,y,w,h=rect(u)
            if w<.05 or h<.05: del c['uv'][fa]; continue
            i=E.met(cle+(N36[fa] if k_!=1 else ''),im_,(x*m,y*m,w*m,h*m),k_); u.pop('uv_rotation',None) if 0 else None; J.append((u,i,u['uv_size'][0]<0,u['uv_size'][1]<0))
    bones=[]
    for b in g['bones']:
        b=copy.deepcopy(b)
        if b['name']=='corps': b.pop('cubes',None); bones.append(b); bones+=copy.deepcopy(os_); [prend(c,'o',im,k_uv,k) for q in bones if q.get('_o') for c in q.get('cubes',[])]
        elif b['name'].startswith('bras') or not b.get('cubes'):
            if b['name'] in('led',): continue
            [prend(c,'b',ib,kb,1.) for c in b.get('cubes',[])]; bones.append(b)
    for b in bones: b.pop('_o',None)
    at,H=E.range()
    for u,i,a,b in J: x,y,w,h=E.p[i]; u['uv']=[x+(w-.04 if a else .04),y+(h-.04 if b else .04)]; u['uv_size']=[(-1 if a else 1)*(w-.08),(-1 if b else 1)*(h-.08)]
    at.save(RP+f'textures/entity/arsenal/tenu_{n}.png'); g=copy.deepcopy(g); g['bones']=bones; g['description'].update(identifier='geometry.arsenal.tenu_'+n,texture_width=W,texture_height=H); ecrit(RP+f'models/entity/tenu_{n}.geo.json',{'format_version':G['format_version'],'minecraft:geometry':[g]})
    A=lit(RP+f'animations/arme_{base}.json'); ecrit(RP+f'animations/arme_{n}.json',{'format_version':A['format_version'],'animations':{q.replace(f'arsenal.{base}.',f'arsenal.{n}.'):v for q,v in A['animations'].items()}})
    D=copy.deepcopy(D); d=D['minecraft:attachable']['description']; d['identifier']='arsenal:'+n; d['textures']['default']=f'textures/entity/arsenal/tenu_{n}'; d['geometry']['default']='geometry.arsenal.tenu_'+n; d['animations']={q:v.replace(f'arsenal.{base}.',f'arsenal.{n}.') for q,v in d['animations'].items()}; ecrit(RP+f'attachables/{n}.json',D)
HAUT={'detonateur':0,'tablette':1.6,'console_operateur':2.4,'batterie':2,'cle_virus':2,'cle_antivirus':2,'cartouche_filtre':2}
def monte(l,h):
    '''remonte l'objet : le gant tient le bas et ne cache plus l'écran'''
    for c in l:
        c['origin']=[c['origin'][0],round(c['origin'][1]+h,3),c['origin'][2]]
        if 'pivot' in c: c['pivot']=[c['pivot'][0],round(c['pivot'][1]+h,3),c['pivot'][2]]
    return l
io=Image.open(RP+'textures/entity/arsenal/outils36.png').convert('RGBA')
for n,c in OUTILS.items(): en_main36(n,'tablette' if n=='console_operateur' else 'emetteur',[{'name':'objet','parent':'corps','pivot':[0,24,0],'cubes':monte(copy.deepcopy(c),HAUT.get(n,3)),'_o':1}],io,1.)
os.remove(RP+'textures/entity/arsenal/outils36.png')
def depuis_vol(n,vol,base,L,ctr):
    g=lit(RP+f'models/entity/{vol}.geo.json')['minecraft:geometry'][0]; e=[f for f in glob.glob(RP+'entity/*.json') if f'"geometry.arsenal.{vol}"' in open(f).read()]; tx=list(lit(e[0])['minecraft:client_entity']['description']['textures'].values())[0] if e else 'textures/entity/arsenal/'+vol; im=Image.open(RP+tx+'.png').convert('RGBA'); m=im.width/g['description']['texture_width']
    P_=np.array([q for b in g['bones'] for c in b.get('cubes',[]) for q in(c['origin'],[a+s for a,s in zip(c['origin'],c['size'])])]); a,b_=P_.min(0),P_.max(0); k=L/max(b_-a); mi=(a+b_)/2; T=lambda v:[round(float((v[i]-mi[i])*k+ctr[i]),4) for i in range(3)]; O=[]
    for b in g['bones']:
        q={'name':'v_'+b['name'],'parent':'v_'+b['parent'] if b.get('parent') else 'corps','pivot':T(b.get('pivot',[0,0,0])),'_o':1}
        if b.get('rotation'): q['rotation']=b['rotation']
        if b.get('cubes'):
            q['cubes']=[]
            for c in b['cubes']:
                c=copy.deepcopy(c); c['origin']=T(c['origin']); c['size']=[round(float(s*k),4) for s in c['size']]
                if 'pivot' in c: c['pivot']=T(c['pivot'])
                if 'inflate' in c: c['inflate']*=k
                q['cubes'].append(c)
        O.append(q)
    en_main36(n,base,O,im,m,k=.5)
for n,v,L in(('m_scalp','vol_scalp',15),('m_iskander','vol_iskander',17),('m_avangard','vol_avangard',15),('m_sarmat','vol_sarmat',19),('m_brahmos','vol_brahmos',17),('m_dark_eagle','vol_dark_eagle',17),('m_m51','vol_m51',18),('b_mop','vol_bombe_mop',16),('avion_furtif','vol_furtif',19)): depuis_vol(n,v,'m_dague',L,(0,26,-3))
# ---------------------------------------------------------------- sortie, marche, course et geste de tous les objets
def piste(K):
    K=[(t,(-p[0],p[1],p[2]),(r[0],-r[1],-r[2])) for t,p,r in K]   # x vers le centre de l'écran
    return {'position':{f'{t:.3f}':{'post':list(map(float,p)),'lerp_mode':'catmullrom'} for t,p,_ in K},'rotation':{f'{t:.3f}':{'post':list(map(float,r)),'lerp_mode':'catmullrom'} for t,_,r in K}}
Z0=(0,0,0)
# --- écrans et façades : ils tournaient le dos au joueur
for n in 'tablette emetteur manuel enregistreur trousse guidage detonateur batterie module_attaque module_defense module_mixte module_tour module_ultime'.split():
    f=RP+f'models/entity/{n}.geo.json'; j=lit(f); g=j['minecraft:geometry'][0]; b=next(b for b in g['bones'] if b['name']=='corps'); c_=b.pop('cubes'); c_=monte(c_,HAUT.get(n,3)); g['bones'].insert(g['bones'].index(b)+1,{'name':'objet','parent':'corps','pivot':[0,24,0],'rotation':[0,180,0],'cubes':c_}); ecrit(f,j)
GESTES={
 'ecran':[(0,Z0,Z0),(.22,(2.6,2.4,2.2),(-12,9,0)),(.42,(2.7,2.2,1.7),(-8,9,0)),(.52,(2.7,2.5,2.1),(-12,9,0)),(.8,(2.4,2.2,1.9),(-10,8,0)),(1.1,Z0,Z0)],
 'pose':[(0,Z0,Z0),(.16,(.5,1.6,1.8),(-11,0,0)),(.36,(1.7,-3.8,-7.4),(30,-4,0)),(.48,(1.7,-3.9,-7.),(29,-4,0)),(.8,Z0,Z0)],
 'appui':[(0,Z0,Z0),(.1,(1.2,1.3,.6),(-8,4,0)),(.18,(1.2,.7,-.3),(5,4,0)),(.27,(1.2,1.1,.4),(-4,4,0)),(.5,Z0,Z0)],
 'lancer':[(0,Z0,Z0),(.24,(-.6,1.8,6.4),(-24,0,5)),(.4,(1.8,4.4,-11.5),(16,0,-4)),(.52,(1.4,-15,-7),(24,0,0)),(.78,(0,-13,0),(-18,0,0)),(1.05,(0,.6,0),(2,0,0)),(1.2,Z0,Z0)],
 'jet':[(0,Z0,Z0),(.05,(.1,.4,1.6),(-6,0,0)),(.13,(-.1,.2,1.0),(-3,1,1)),(.21,(.1,.4,1.4),(-5,-1,-1)),(.3,(-.1,.2,1.0),(-3,1,1)),(.4,(.1,.3,1.3),(-4,0,-1)),(.65,Z0,Z0)],
 'mettre':[(0,Z0,Z0),(.3,(3.4,6,3.6),(-24,10,0)),(.5,(3.6,8.4,5.2),(-34,12,0)),(.85,Z0,Z0)],
 'charge':[(0,Z0,Z0),(.14,(1.6,1.2,1.2),(-8,0,12)),(.32,(2.4,1.8,-6.4),(12,0,16)),(.42,(2.4,1.7,-5.8),(10,0,15)),(.7,Z0,Z0)]}
FAMI={'ecran':'tablette emetteur enregistreur manuel console_operateur designateur jumelles','appui':'detonateur telecommande_orbitale cle_virus cle_antivirus','lancer':'avion_attaque avion_bombardier avion_porteur avion_furtif drone_camera drone_fpv drone_kamikaze drone_recon nuee_drones fusee_camera leurres','jet':'extincteur','mettre':'masque vision gilet gilet_lourd','pose':'c4 mine cable camera camion_lourd camion_zircon centre ciws dca lanceur lrm radar guidage brouilleur module_attaque module_defense module_mixte module_tour module_ultime'}
fam_={i:k for k,l in FAMI.items() for i in l.split()}; marche_=lit(RP+'animations/arme_fusil_assaut.json')['animations']['animation.arsenal.fusil_assaut.marche']; S_=[(0,(0,-14,3.5),(-26,6,-10)),(.13,(.4,-6,1.4),(-12,3,-4)),(.27,(0,.9,-.5),(4,0,1.5)),(.36,(0,-.25,.1),(-1,0,0)),(.45,Z0,Z0)]; na_=0
for f in glob.glob(RP+'attachables/*.json'):
    j=lit(f); d=j['minecraft:attachable']['description']; n=os.path.basename(f)[:-5]; s=d.get('scripts',{})
    if 'geste' not in d.get('animations',{}) or 'recharge' in d['animations'] or n=='outil': continue
    fa=RP+f'animations/arme_{n}.json'; a=lit(fa); N=f'animation.arsenal.{n}.'
    if N+'geste' not in a['animations']: continue
    if n!='trousse' and not n.startswith('gren'):
        K=GESTES[fam_.get(n,'charge')]; L=K[-1][0]; a['animations'][N+'geste']={'loop':'hold_on_last_frame','animation_length':L,'anim_time_update':'v.gt','bones':{'echelle':piste(K)}}; s['pre_animation']=[p.replace('v.gd,0.6)',f'v.gd,{L})') for p in s['pre_animation']]; assert any(f'v.gd,{L})' in p for p in s['pre_animation']),n
    a['animations'][N+'sortie']={'loop':'hold_on_last_frame','animation_length':.45,'anim_time_update':'v.dg','bones':{'arme':piste(S_)}}; a['animations'][N+'marche']=marche_; d['animations'].update(sortie=N+'sortie',marche=N+'marche')
    p=[x for x in s['pre_animation'] if x!='v.course=0.0;']; s['pre_animation']=p+['v.course=math.clamp((v.course??0.0)+(q.is_sprinting?1.0:-1.0)*q.delta_time*6.0,0.0,1.0);','v.pas=math.clamp((v.pas??0.0)+(q.modified_move_speed>0.08?1.0:-1.0)*q.delta_time*5.0,0.0,1.0);',*[x for x in lit(RP+'attachables/fusil_assaut.json')['minecraft:attachable']['description']['scripts']['pre_animation'] if 'v.pq' in x],'v.nt=(q.life_time-(v.lt??-9.0)>0.2)?q.life_time:(v.nt??-99.0);','v.lt=q.life_time;','v.dg=math.min(q.life_time-v.nt,0.45);']
    s['animate']+=[{'sortie':'c.is_first_person'},{'marche':'c.is_first_person ? v.pas * (1.0 - v.course * 0.4) : 0.0'}]
    if 'course' in d['animations']: s['animate'].append({'course':'c.is_first_person ? v.course * 0.55 : 0.0'})
    ecrit(fa,a); ecrit(f,j); na_+=1
print('objets animés',na_,'objets sans modèle tenu :',sorted(os.path.basename(f)[:-5] for f in glob.glob(BP+'items/*.json') if not os.path.exists(RP+'attachables/'+os.path.basename(f))))
