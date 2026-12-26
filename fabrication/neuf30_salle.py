# ================================================================ v30 : HOLOGRAMME DE LA BASE, PANNEAUX, BANDEAU DEFCON, CUVES D'EAU, NOYAGE, NAPPE
import plans, plans_tour
GA=36; FN=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',s)
qp=lambda k:f"q.property('arsenal:{k}')"; champ=lambda p,div,mod:f"math.mod(math.floor({qp(p)}/{div}),{mod})"; bit=lambda p,k:f"math.mod(math.floor({qp(p)}/{2**k}),2)>0"
class Pl:
    def __init__(s,w,h): s.im=Image.new('RGBA',(w,h),(0,0,0,0)); s.d=ImageDraw.Draw(s.im); s.x=s.y=s.h=0; s.c={}; s.w=w; s.H=h
    def case(s,k,w,h):
        if s.x+w+2>s.w: s.x=0; s.y+=s.h+2; s.h=0
        p=(s.x,s.y,w,h); s.c[k]=p; s.x+=w+2; s.h=max(s.h,h); assert s.y+h<=s.H,(k,s.y+h); return p
    def uni(s,k,c,a=GA,w=8,h=8): x,y,_,_=s.case(k,w,h); s.d.rectangle([x,y,x+w-1,y+h-1],fill=(*c,a)); return s
    def txt(s,k,t,c,taille,a=GA,al='lm',w=None):
        f=FN(taille); L=w or int(f.getlength(t))+4; h=int(taille*1.16); x,y,_,_=s.case(k,L,h); s.d.text((x+(2 if al=='lm' else L/2),y+h/2),t,font=f,fill=(*c,a),anchor=al); return s
    def quad(s,k,x,y,w,h,z,faces=('north',)): a,b,c,e=s.c[k]; return {'origin':[x-w/2,y-h/2,-z],'size':[w,h,0],'uv':{f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in faces}}
    def boite(s,k,o,sz,dessus=None): a,b,c,e=s.c[k]; u={f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in F6}; A=s.c.get(dessus); 
    # le dessus et le dessous peuvent avoir leur propre dessin
    def pave(s,k,o,sz,dessus=None):
        a,b,c,e=s.c[k]; u={f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in F6}
        if dessus: a,b,c,e=s.c[dessus]; u['up']=u['down']={'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]}
        return {'origin':[round(v,3) for v in o],'size':[round(v,3) for v in sz],'uv':u}
    def sauve(s,n): s.im.save(f'{RP}textures/entity/arsenal/{n}.png')
os0=lambda n,par='racine',pv=(0,0,0),cubes=None,rot=None: {'name':n,**({'parent':par} if par else {}),'pivot':list(pv),**({'rotation':rot} if rot else {}),**({'cubes':cubes} if cubes else {})}
EM=[{'*':'Material.eclat'}]
DCC=[(255,46,36),(255,96,44),(255,170,50),(240,220,90),(80,220,150)]   # DEFCON 1 à 5
# ---------------------------------------------------------------- 1. HOLOGRAMME : la base en coupe, étage par étage
def holo_base(nom,E,W,D,pas,sol,cage,organes,puits,ech,coeur_):
    """E : nombre d'étages ; W, D : emprise en points ; pas : hauteur d'un étage"""
    P=Pl(512,512); COL=[(64,226,214),(255,190,64),(255,58,44),(58,84,92)]
    for k,c in enumerate(COL):
        x,y,w,h=P.case(f'sol{k}',96,64); P.d.rectangle([x,y,x+w-1,y+h-1],fill=(*[int(v*.22) for v in c],GA)); [P.d.line([x+a,y,x+a,y+h-1],fill=(*[int(v*.42) for v in c],GA)) for a in range(0,w,12)]; [P.d.line([x,y+a,x+w-1,y+a],fill=(*[int(v*.42) for v in c],GA)) for a in range(0,h,12)]
        P.d.rectangle([x,y,x+w-1,y+h-1],outline=(*c,GA),width=3)
        for a in range(0,w): # une trame : un point sur deux est vide, on voit au travers
            for b in range(0,h):
                if (a//2+b//2)%2 and 3<a<w-4 and 3<b<h-4 and a%12 and b%12: P.im.putpixel((x+a,y+b),(0,0,0,0))
        P.uni(f'arete{k}',c); P.uni(f'bloc{k}',tuple(int(v*.72) for v in c))
        for i in range(E): P.txt(f'n{k}_{i}',str(i+1),c,18,w=26,al='mm')
    for n,c in(('feu',(255,130,30)),('feu2',(255,214,90)),('ami',(120,200,255)),('ennemi',(255,40,40)),('virus',(220,80,255)),('coeur0',(90,240,220)),('coeur1',(255,180,60)),('coeur2',(255,50,40)),('bouc',(90,170,255)),('scan',(180,255,250)),('herbe',(70,200,110)),('mach',(150,255,190)),('ferme',(170,214,255)),('cuve',(70,150,255))): P.uni(n,c)
    for n,c,dens in(('eau',(60,140,255),3),('gaz',(120,230,60),4)):
        x,y,w,h=P.case(n,48,32); [P.im.putpixel((x+a,y+b),(*c,GA)) for a in range(w) for b in range(h) if (a*3+b*5)%dens==0]
    x,y,w,h=P.case('metal',32,32); P.d.rectangle([x,y,x+31,y+31],fill=(46,52,58,255)); P.d.rectangle([x,y,x+31,y+1],fill=(96,104,112,255)); [P.d.line([x,y+a,x+31,y+a],fill=(38,43,48,255)) for a in range(6,32,6)]
    [P.uni(f'dc{k}',c) for k,c in enumerate(DCC)]; P.sauve(nom)
    H=E*pas; B=[os0('racine',None),os0('tourne'),os0('socle')]; vis=[{'*':True}]; an={}
    # socle : plateau de métal à huit pans et anneau lumineux
    R0=max(W,D)*.62; so=[]
    for a in(0,45,90,135): so.append({**P.pave('metal',[-R0*.4142,0,-R0],[R0*.8284,3.2,2*R0]),'pivot':[0,0,0],'rotation':[0,a,0]})
    B.append(os0('plateau','socle',cubes=so))
    for k in range(5): B.append(os0(f'an{k}','socle',cubes=[{**P.pave(f'dc{k}',[-R0*.4142,1.2,s*(R0+.05)-(.4 if s>0 else 0)],[R0*.8284,.9,.4]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in range(0,360,45) for s in(1,)]+[{**P.pave(f'dc{k}',[-R0*.35,3.2,R0*.84],[R0*.7,.25,.6]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in range(0,360,45)])); vis.append({f'an{k}':f"{qp('dc')}=={k+1}"})
    an['tourne']={'rotation':[0.0,'q.life_time*9.0',0.0],'scale':'math.clamp(q.life_time*0.9,0.0,1.0)'}; Y0=8.
    for i in range(E):
        y=Y0+(E-1-i)*pas; w,d=W,D; o=organes[i]
        for k in range(4):
            cu=[P.pave(f'bloc{k}',[-w/2,y,-d/2],[w,.5,d],f'sol{k}')]
            for sx in(-1,1): cu.append(P.pave(f'arete{k}',[sx*w/2-.2,y,-d/2],[.4,.7,d]))
            for sz in(-1,1): cu.append(P.pave(f'arete{k}',[-w/2,y,sz*d/2-.2],[w,.7,.4]))
            for sx in(-1,1):
                for sz in(-1,1): cu.append(P.pave(f'arete{k}',[sx*w/2-.2,y,sz*d/2-.2],[.4,pas*.42,.4]))
            if cage is not None: cu.append(P.pave(f'bloc{k}',[cage-.2,y+.5,-d/2+1],[.4,pas*.34,d*.36])); cu.append(P.pave(f'bloc{k}',[cage-.2,y+.5,d*.14],[.4,pas*.34,d*.36-1]))
            cu.append(P.pave(f'bloc{k}',[o[0]-1.4,y+.5,o[1]-1.4],[2.8,pas*.4,2.8]))
            a_,b_,c_,e_=P.c[f'n{k}_{i}']; cu+=[{'origin':[-w/2-5.4,y-.2,0],'size':[4.6,3.6,0],'uv':{f:{'uv':[a_+.5,b_+.5],'uv_size':[c_-1,e_-1]} for f in('north','south')}},{'origin':[w/2+.8,y-.2,0],'size':[4.6,3.6,0],'uv':{f:{'uv':[a_+.5,b_+.5],'uv_size':[c_-1,e_-1]} for f in('north','south')}}]
            B.append(os0(f'e{i}_{k}','tourne',cubes=cu)); vis.append({f'e{i}_{k}':f"{champ('et'+str(i//6),4**(i%6),4)}=={k}"+("" if k!=2 else "&&math.mod(q.life_time+%.1f,1.1)<0.85"%(i*.13))})
        rf=np.random.default_rng(i); fe=[]
        for _ in range(7): X,Z=rf.uniform(-w*.38,w*.38),rf.uniform(-d*.36,d*.36); h=pas*rf.uniform(.35,.75); fe+=[P.pave('feu',[X-.7,y+.6,Z-.7],[1.4,h*.7,1.4]),P.pave('feu2',[X-.35,y+.6,Z-.35],[.7,h,.7])]
        B.append(os0(f'f{i}','tourne',(0,y+.6,0),fe)); an[f'f{i}']={'scale':[1.0,f"0.8+math.sin(q.life_time*900.0+{i*70})*0.28",1.0]}; vis.append({f'f{i}':bit('feu',i)})
        B.append(os0(f'w{i}','tourne',(0,y+.5,0),[P.pave('eau',[-w/2+.4,y+.5,-d/2+.4],[w-.8,pas*.34,d-.8])])); an[f'w{i}']={'scale':[1.0,f"0.9+math.sin(q.life_time*160.0+{i*40})*0.16",1.0]}; vis.append({f'w{i}':bit('eau',i)})
        B.append(os0(f'g{i}','tourne',cubes=[P.pave('gaz',[-w/2+1,y+1.2,-d/2+1],[w-2,pas*.5,d-2])])); vis.append({f'g{i}':bit('gaz',i)})
        fc=[P.pave('ferme',[sx*(w/2+.9)-.2,y-.2,-d/2-1],[.4,1.1,d+2]) for sx in(-1,1)]+[P.pave('ferme',[-w/2-1,y-.2,sz*(d/2+.9)-.2],[w+2,1.1,.4]) for sz in(-1,1)]; B.append(os0(f'c{i}','tourne',cubes=fc)); vis.append({f'c{i}':bit('conf',i)})
        B.append(os0(f'v{i}','tourne',(o[0],y+pas*.5,o[1]),[{**P.pave('virus',[o[0]-1.9,y+pas*.5-1.9,o[1]-1.9],[3.8,3.8,3.8]),'pivot':[o[0],y+pas*.5,o[1]],'rotation':[45,0,35]}])); an[f'v{i}']={'scale':'0.5+math.random(0.0,0.6)','rotation':[0.0,'q.life_time*300.0',0.0]}; vis.append({f'v{i}':bit('vir',i)})
        for n,p_,dx in(('ami','ami',-w*.3),('ennemi','enn',w*.3)): B.append(os0(f'{n}{i}','tourne',cubes=[P.pave(n,[dx-.9,y+.7,-d*.3-.9],[1.8,2.9,1.8])])); vis.append({f'{n}{i}':bit(p_,i)+("" if n=='ami' else "&&math.mod(q.life_time,0.6)<0.42")})
    # surface : terrain, trappes des machines, puits
    yt=Y0+H; B.append(os0('surface','tourne',cubes=[P.pave('herbe',[-W*.66,yt,-D*.92],[W*1.32,.4,.5]),P.pave('herbe',[-W*.66,yt,D*.92-.5],[W*1.32,.4,.5]),P.pave('herbe',[-W*.66,yt,-D*.92],[.5,.4,D*1.84]),P.pave('herbe',[W*.66-.5,yt,-D*.92],[.5,.4,D*1.84])]+[P.pave('mach',[x-1.1,yt,z-1.1],[2.2,1.5,2.2]) for x,z in puits]+[P.pave('herbe',[x-.15,yt-pas*1.6,z-.15],[.3,pas*1.6,.3]) for x,z in puits]))
    # cœur et cuves, au fond
    y=Y0; cx,cz=coeur_
    for k in range(3): B.append(os0(f'q{k}','tourne',(cx,y+3.4,cz),[{**P.pave(f'coeur{k}',[cx-1.7,y+.5,cz-1.7],[3.4,pas*.86,3.4]),'pivot':[cx,y,cz],'rotation':[0,45*j,0]} for j in(0,1)])); an[f'q{k}']={'scale':[1.0+0.0,1.0,1.0] if k==0 else f"1.0+math.sin(q.life_time*{420 if k==1 else 1100}.0)*0.16"}; vis.append({f'q{k}':f"{qp('co')}>0&&"+(f"{qp('co')}>60" if k==0 else f"{qp('co')}<=60&&{qp('co')}>25" if k==1 else f"{qp('co')}<=25")})
    for j,s in enumerate((-1,1)): B.append(os0(f'cu{j}','tourne',(cx,y+.5,cz+s*D*.32),[P.pave('cuve',[cx-1.5,y+.5,cz+s*D*.32-1.5],[3,pas*.8,3])])); an[f'cu{j}']={'scale':[1.0,f"0.05+{qp('cu'+'ab'[j])}*0.0095",1.0]}
    # bouclier, balayage, rayons de projection
    RB=W*.72; B.append(os0('bouc','tourne',cubes=[{**P.pave('bouc',[-RB*math.cos(t)*.2,yt+RB*.62*math.sin(t)-.2,RB*math.cos(t)-.2],[RB*math.cos(t)*.4,.4,.4]),'pivot':[0,0,0],'rotation':[0,a,0]} for t in np.radians((8,26,44,62)) for a in range(0,360,24)])); vis.append({'bouc':f"{qp('bouc')}>0"})
    B.append(os0('scan','tourne',(0,Y0,0),[P.pave('scan',[-W/2-1.6,Y0,-D/2-1.6],[W+3.2,.3,.3]),P.pave('scan',[-W/2-1.6,Y0,D/2+1.3],[W+3.2,.3,.3]),P.pave('scan',[-W/2-1.6,Y0,-D/2-1.6],[.3,.3,D+3.2]),P.pave('scan',[W/2+1.3,Y0,-D/2-1.6],[.3,.3,D+3.2])])); an['scan']={'position':[0.0,f"(0.5-0.5*math.cos(q.life_time*34.0))*{H:.1f}",0.0]}
    geo_(nom,B,512,512,(10,12)); pr={'et0':(0,4**6-1,0),'et1':(0,4**6-1,0),**{k:(0,4095,0) for k in('feu','eau','gaz','conf','vir','ami','enn')},'co':(0,100,100),'dc':(1,5,5),'bouc':(0,1,0),'cua':(0,100,100),'cub':(0,100,100)}
    entite_(nom,nom,{'loop':True,'bones':an},scale=str(ech),props=pr,vis=vis,mats=EM)
import math
T_=plans_tour.tour(); K=46/33.; ORG=[(-(e['o'][0]-0)*K,-e['o'][2]*K) for e in T_.et]
holo_base('holo_base',12,46,30,7.,None,10*K,ORG,[(-m[1]*K*.95,-m[3]*K*.95) for m in T_.mach if m[0]!='table_holo'],1.0,(-5*K,0))
holo_base('holo_petite',2,40,40,15.,None,None,[(0,-8),(0,8)],[(x,z) for x in(-20,20) for z in(-20,20)]+[(0,22)],.62,(0,12))
# ---------------------------------------------------------------- 2. PANNEAUX DES MURS LATÉRAUX (64 x 36 unités, comme le tableau d'état)
S16=20
def panneau_(nom,titre,lignes,extra):
    P=Pl(1280,1600); pw,ph=64*S16,36*S16; px=lambda x,y:((x+32)*S16,(18-y)*S16); P.d.rectangle([0,0,pw-1,ph-1],fill=(6,12,14,255)); P.c['panneau']=(0,0,pw,ph); P.y=ph+2; P.x=0; G1,G2=(120,220,240),(60,110,124)
    tt=lambda x,y,t,s,c,an='lm':P.d.text(px(x,y),t,font=FN(s),fill=(*c,GA),anchor=an)
    P.d.rectangle([4,4,pw-5,ph-5],outline=(40,66,74,GA),width=4); tt(-30,15.2,titre,42,G1); P.d.line([*px(-30,13.1),*px(30,13.1)],fill=(*G2,GA),width=3)
    for n,c in(('vert',(90,240,130)),('bleu',(80,160,255)),('ambre',(255,190,70)),('rouge',(255,70,54)),('blanc',(226,250,255)),('gris',(70,92,98))): P.uni(n,c)
    [P.txt(f'n{k}',str(k),(226,250,255),44,w=32,al='mm') for k in range(10)]; BX,BL=-8,30; B=[os0('racine',None)]; an={}; vis=[{'*':True}]; pr={}
    for i,(t,k,coul) in enumerate(lignes):
        y=10-i*3.9; tt(-30,y,t,30,(170,214,222)); P.d.rectangle([*px(BX-.25,y+1.2),*px(BX+BL+.25,y-1.2)],outline=(*G2,GA),width=3); pr[k]=(0,100,0)
        for c,cd in((coul,f"{qp(k)}>=50"),('ambre',f"{qp(k)}<50&&{qp(k)}>=20"),('rouge',f"{qp(k)}<20")): B.append(os0(f'{k}_{c}','racine',(BX,y,0),[{**P.quad(c,BX+BL/2,y,BL,1.9,.3)}])); an[f'{k}_{c}']={'scale':[f"{qp(k)}*0.01+0.002",1.0,1.0]}; vis.append({f'{k}_{c}':cd})
        for d,(dv,md) in enumerate(((100,10),(10,10),(1,10))):
            for v in range(10): 
                if d==0 and v>1: continue
                B.append(os0(f'{k}d{d}{v}','racine',cubes=[P.quad(f'n{v}',24.6+d*2.3,y,2.,3.2,.34)])); vis.append({f'{k}d{d}{v}':f"{champ(k,dv,md)}=={v}"+(f"&&{qp(k)}>={dv}" if dv>1 else '')})
    extra(P,B,an,vis,pr,tt,px); P.sauve(nom); B.insert(1,os0('fond','racine',cubes=[P.quad('panneau',0,0,64,36,0),P.quad('gris',0,18.4,66,.8,-.05),P.quad('gris',0,-18.4,66,.8,-.05),P.quad('gris',-32.5,0,.8,37.6,-.05),P.quad('gris',32.5,0,.8,37.6,-.05)]))
    an['racine']={'scale':f"{qp('taille')}*0.01",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}; pr.update({'taille':(0,200,150),'face':(0,3,0)})
    geo_(nom,B,1280,1600,(8,6)); entite_(nom,nom,{'loop':True,'bones':an},props=pr,vis=vis,mats=EM)
def bas_eau(P,B,an,vis,pr,tt,px):
    pr['etat']=(0,7,0)
    for k,(t,c) in enumerate((('TOUT EST SOUS CONTRÔLE',(90,240,130)),("ARRÊT D'URGENCE EN COURS",(80,160,255)),('NOYAGE DU CŒUR',(80,190,255)),('INONDATION',(80,160,255)),('INCENDIE',(255,140,50)),('BATTERIES DE SECOURS',(255,190,70)),('CUVE PERCÉE',(255,90,60)),('FUSION DU CŒUR',(255,60,50)))):
        x,y,w,h=P.case(f's{k}',1180,64); P.d.rectangle([x,y,x+w-1,y+h-1],fill=(*[int(v*.9) for v in c],GA)); P.d.text((x+w/2,y+h/2),t,font=FN(46),fill=(6,10,12,255),anchor='mm'); B.append(os0(f's{k}','racine',cubes=[P.quad(f's{k}',0,-15.2,59,3.2,.3)])); vis.append({f's{k}':f"{qp('etat')}=={k}"+('' if k in(0,1) else "&&math.mod(q.life_time,0.9)<0.66")})
def bas_def(P,B,an,vis,pr,tt,px):
    pr['menace']=(0,99,0); tt(-30,-15,'ENGINS EN APPROCHE',30,(170,214,222)); 
    for d,(dv) in enumerate((10,1)):
        for v in range(10): B.append(os0(f'm{d}{v}','racine',cubes=[P.quad(f'n{v}',4+d*2.6,-15,2.3,3.6,.34)])); vis.append({f'm{d}{v}':f"{champ('menace',dv,10)}=={v}"})
    pr['ev']=(0,6,0)
    for k,(t,c) in enumerate((('AUCUN TIR DÉTECTÉ',(60,110,124)),('DÉPART DÉTECTÉ',(255,190,70)),('INTERCEPTEUR PARTI',(120,220,240)),('INTERCEPTÉ',(90,240,130)),('LASER EN TIR',(255,120,80)),('MICRO-ONDES',(190,150,255)),('DERNIÈRE DÉFENSE',(255,70,54)))): x,y,w,h=P.case(f'v{k}',430,52); P.d.rectangle([x,y,x+w-1,y+h-1],fill=(*[int(v*.9) for v in c],GA)); P.d.text((x+w/2,y+h/2),t,font=FN(32),fill=(6,10,12,255),anchor='mm'); B.append(os0(f'v{k}','racine',cubes=[P.quad(f'v{k}',19.4,-15,21.5,2.8,.3)])); vis.append({f'v{k}':f"{qp('ev')}=={k}"})
panneau_('panneau_eau','ÉNERGIE, EAU ET CŒUR',[('CŒUR','co','vert'),('BATTERIES','bat','vert'),('CUVE A','cua','bleu'),('CUVE B','cub','bleu'),('EAU À INCENDIE','eau','bleu'),('GAZ EXTINCTEUR','gaz','vert')],bas_eau)
panneau_('panneau_def','COUCHES DE DÉFENSE',[('HAUTE ALTITUDE','ha','vert'),('INTERCEPTEURS','dca','vert'),('LASER LOURD','las','vert'),('MICRO-ONDES','mo','vert'),('DERNIÈRE DÉFENSE','der','vert'),('BOUCLIER','bou','bleu')],bas_def)
P=Pl(1280,1100); pw,ph=64*S16,30*S16; P.d.rectangle([0,0,pw-1,ph-1],fill=(6,10,12,255)); P.c['panneau']=(0,0,pw,ph); P.y=ph+2; P.x=0; P.d.rectangle([4,4,pw-5,ph-5],outline=(40,66,74,GA),width=4)
P.d.text((60,70),'NIVEAU D\'ALERTE',font=FN(54),fill=(120,220,240,GA),anchor='lm'); P.uni('gris',(70,92,98)); B=[os0('racine',None)]; vis=[{'*':True}]
for k in range(5):
    x=-24.+(4-k)*12.; x0,y0=(x-5.4+32)*S16,(15-7.6)*S16; P.d.rectangle([x0,y0,x0+10.8*S16,y0+13.2*S16],outline=tuple(int(v*.4) for v in DCC[k])+(GA,),width=4); P.d.text((x0+5.4*S16,y0+6.7*S16),str(k+1),font=FN(220),fill=tuple(int(v*.3) for v in DCC[k])+(GA,),anchor='mm')
for k in range(5):
    X,Y,w,h=P.case(f'n{k}',216,264); P.d.rectangle([X,Y,X+w-1,Y+h-1],fill=(*DCC[k],GA)); P.d.text((X+w/2,Y+h/2+4),str(k+1),font=FN(220),fill=(8,10,12,255),anchor='mm')
for k,s_ in enumerate(('ALERTE MAXIMALE','MENACE ÉLEVÉE','PRÉPARATION','VIGILANCE','NORMAL')): X,Y,w,h=P.case(f't{k}',620,76); P.d.text((X+w/2,Y+h/2),s_,font=FN(58),fill=(*DCC[k],GA),anchor='mm')
P.sauve('panneau_dc'); B.append(os0('fond','racine',cubes=[P.quad('panneau',0,0,64,30,0),P.quad('gris',0,15.4,66,.8,-.05),P.quad('gris',0,-15.4,66,.8,-.05),P.quad('gris',-32.5,0,.8,31.6,-.05),P.quad('gris',32.5,0,.8,31.6,-.05)]))
for k in range(5):
    x=-24.+(4-k)*12.; clig=["&&math.mod(q.life_time,0.7)<0.45","&&math.mod(q.life_time,1.2)<0.9",'','',''][k]; B+=[os0(f'n{k}','racine',cubes=[P.quad(f'n{k}',x,.8,10.8,13.2,.3)]),os0(f't{k}','racine',cubes=[P.quad(f't{k}',0,-10.4,31,3.8,.3)])]; vis+=[{f'n{k}':f"{qp('dc')}=={k+1}{clig}"},{f't{k}':f"{qp('dc')}=={k+1}"}]
geo_('panneau_dc',B,1280,1100,(8,6)); entite_('panneau_dc','panneau_dc',{'loop':True,'bones':{'racine':{'scale':f"{qp('taille')}*0.01",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}}},props={'dc':(1,5,5),'taille':(0,200,150),'face':(0,3,0)},vis=vis,mats=EM)
# ---------------------------------------------------------------- 3. BANDEAU LUMINEUX DEFCON autour de la salle, en haut des murs
P=Pl(64,32); [P.uni(f'dc{k}',c) for k,c in enumerate(DCC)]; P.uni('rail',(40,44,50),255); P.sauve('bandeau'); B=[os0('racine',None)]; vis=[{'*':True}]; X_,Z0,Z1=11.42*16,-4.3*16,4.9*16   # centre en local (0, y, 8.6)
ST=[([-X_,0,-Z1],[2*X_,1.4,.5]),([-X_,0,-Z1],[.5,1.4,Z1-Z0]),([X_-.5,0,-Z1],[.5,1.4,Z1-Z0])]
B.append(os0('rail','racine',cubes=[P.pave('rail',[o[0]-.1,-1,o[2]+.0],[s[0]+.2,3.4,s[2]*.6 if s[2]<1 else s[2]]) if s[2]<1 else P.pave('rail',[o[0] if o[0]>0 else o[0]-.0,-1,o[2]],[.3 if o[0]<0 else .5,3.4,s[2]]) for o,s in ST]))
for k in range(5):
    B.append(os0(f'b{k}','racine',cubes=[P.pave(f'dc{k}',[o[0]+(.35 if o[0]<0 and s[0]<1 else -.35 if s[0]<1 else 0),0,o[2]+(.35 if s[2]<1 else 0)],s) for o,s in ST])); vis.append({f'b{k}':f"{qp('dc')}=={k+1}"+(["&&math.mod(q.life_time,0.7)<0.45","&&math.mod(q.life_time,1.2)<0.9"][k] if k<2 else '')})
ZR=15.95*16
GR=[([-X_,0,-Z0],[.5,1.4,ZR+Z0]),([X_-.5,0,-Z0],[.5,1.4,ZR+Z0]),([-X_,0,ZR-.5],[2*X_,1.4,.5])]
B.append(os0('grail','racine',cubes=[P.pave('rail',[-X_,-1,-Z0],[.3,3.4,ZR+Z0]),P.pave('rail',[X_-.3,-1,-Z0],[.3,3.4,ZR+Z0]),P.pave('rail',[-X_,-1,ZR],[2*X_,3.4,.3])])); vis.append({'grail':f"{qp('grand')}>0"})
for k in range(5): B.append(os0(f'g{k}','racine',cubes=[P.pave(f'dc{k}',[o[0]+(.35 if o[0]<0 and s[0]<1 else -.35 if s[0]<1 else 0),0,o[2]-(.35 if s[2]<1 else 0)],s) for o,s in GR])); vis.append({f'g{k}':f"{qp('dc')}=={k+1}&&{qp('grand')}>0"+(["&&math.mod(q.life_time,0.7)<0.45","&&math.mod(q.life_time,1.2)<0.9"][k] if k<2 else '')})
geo_('bandeau',B,64,32,(34,4)); entite_('bandeau','bandeau',{'loop':True,'bones':{'racine':{'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}}},props={'dc':(1,5,5),'face':(0,3,0),'grand':(0,1,0)},vis=vis,mats=EM)
# ---------------------------------------------------------------- 4. NAPPE D'EAU : monte dans un étage inondé
rn=np.random.default_rng(8); xx,yy=np.meshgrid(np.arange(64),np.arange(64)); o_=sum(np.sin((xx*a+yy*b)*2*np.pi/64+f) for a,b,f in((1,2,0),(2,-1,1.3),(3,1,2.2),(-1,3,4),(4,-3,.6)))
im=np.zeros((64,64,4),np.uint8); v=(o_-o_.min())/(o_.max()-o_.min()); im[...,0]=24+v**5*170; im[...,1]=84+v**3*140; im[...,2]=132+v**2*110; im[...,3]=150+v**4*70; Image.fromarray(im,'RGBA').save(RP+'textures/entity/arsenal/nappe.png')
B=[os0('racine',None),os0('niveau')]; vis=[{'*':True}]
for t,(L,D_) in enumerate(((26,21),(23,21),(11,8))):
    n,mz=max(1,round(L/5)),max(1,round(D_/5)); w,d=L*16/n,D_*16/mz; B.append(os0(f't{t}','niveau',cubes=[{'origin':[-L*8+i*w,0,-D_*8+j*d],'size':[w,0,d],'uv':{'up':{'uv':[0,0],'uv_size':[64,64]},'down':{'uv':[0,0],'uv_size':[64,64]}}} for i in range(n) for j in range(mz)])); vis.append({f't{t}':f"{qp('genre')}=={t}"})
geo_('nappe',B,64,64,(28,8)); entite_('nappe','nappe',{'loop':True,'bones':{'racine':{'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]},'niveau':{'position':[0.0,"v.n*0.448+math.sin(q.life_time*70.0)*0.35",0.0]}}},pre=[f"v.n=(v.n??0.0)+math.clamp({qp('niv')}-(v.n??0.0),-14.0*q.delta_time,14.0*q.delta_time);"],props={'niv':(0,100,0),'genre':(0,2,0),'face':(0,3,0)},vis=vis)
f=RP+'entity/nappe.entity.json'; j=lit(f); j['minecraft:client_entity']['description']['materials']={'default':'entity_alphablend'}; ecrit(f,j)
f=RP+'render_controllers/arsenal_nappe.json'; j=lit(f); j['render_controllers']['controller.render.arsenal.nappe']['uv_anim']={'offset':['math.mod(q.life_time*0.03,1.0)','math.mod(q.life_time*0.045,1.0)'],'scale':[1.0,1.0]}; ecrit(f,j)
# ---------------------------------------------------------------- 5. RAMPE DE NOYAGE au-dessus du cœur
P=Pl(128,64); x,y,w,h=P.case('tube',32,32); P.d.rectangle([x,y,x+31,y+31],fill=(54,92,150,255)); P.d.rectangle([x,y,x+31,y+3],fill=(120,164,220,255)); P.d.rectangle([x,y+26,x+31,y+31],fill=(30,54,92,255)); P.uni('buse',(180,184,188),255); P.uni('voy0',(80,230,130)); P.uni('voy1',(80,170,255)); P.uni('voy2',(255,70,54))
x,y,w,h=P.case('jet',16,48); [P.im.putpixel((x+a,y+b),((170,220,255,120) if (a*5+b*3)%7<3 else (90,170,250,90))) for a in range(16) for b in range(48) if (a*5+b*3)%7<5]; P.sauve('noyage')
Rn=30.; B=[os0('racine',None),os0('anneau','racine',cubes=[{**P.pave('tube',[-Rn*.4142,0,Rn-1.6],[Rn*.8284,3.2,3.2]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in range(0,360,45)]+[{**P.pave('tube',[-1.6,.2,0],[3.2,2.8,Rn]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in(0,180)]+[P.pave('tube',[-1.6,1,-1.6+s*Rn],[3.2,14,3.2]) for s in(-1,1)]+[{**P.pave('buse',[-1.2,-3,Rn-1.2],[2.4,3,2.4]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in range(0,360,45)])]
B.append(os0('jets','racine',(0,-3,0),[{**P.pave('jet',[-1.8,-70,Rn-1.8],[3.6,68,3.6]),'pivot':[0,-3,Rn],'rotation':[22,0,0]} for a in(0,)]))
B.pop(); an={}
for i,a in enumerate(range(0,360,45)): B.append(os0(f'j{i}','racine',(0,0,0),[{**P.pave('jet',[-1.7,-72,Rn-1.7],[3.4,69,3.4]),'pivot':[0,-3,Rn],'rotation':[-20,0,0]}],[0,a,0])); 
vis=[{'*':True},{'j*':f"{qp('etat')}==1&&math.random(0.0,1.0)<0.86"}]
for k in range(3): B.append(os0(f'voy{k}','racine',cubes=[{**P.pave(f'voy{k}',[-1,-.8,Rn+1.4],[2,2,.8]),'pivot':[0,0,0],'rotation':[0,a,0]} for a in(45,135,225,315)])); vis.append({f'voy{k}':f"{qp('etat')}=={k}"})
geo_('noyage',B,128,64,(6,12)); entite_('noyage','noyage',{'loop':True,'bones':{}},props={'etat':(0,2,0)},vis=vis,mats=[{'*':'Material.default'},{'j*':'Material.eclat'},{'voy*':'Material.eclat'}])
# ---------------------------------------------------------------- 6. BLOC DE CUVE : vitre et eau, trois niveaux
def cuve_(niv,ph=0):
    a=np.zeros((32,32,3)); a[:]=(16,26,32); yy,xx=np.mgrid[0:32,0:32]
    if niv: 
        w=np.sin(xx*2*np.pi/32*2+ph)+np.sin(yy*2*np.pi/32*2-ph*2+xx*2*np.pi/32)+np.sin((xx+yy)*2*np.pi/32*3+ph); v=((w+3)/6)[...,None]; e=np.array((14,74,128))+v**3*np.array((70,140,120)); m=np.ones((32,32),bool) if niv==2 else yy>(14+np.sin(xx*2*np.pi/32*2+ph)*1.4); a[m]=e[m]
        if niv==1: s=np.abs(yy-(15+np.sin(xx*2*np.pi/32*2+ph)*1.4))<1.1; a[s]=(190,230,250)
    a[:, :2]=(66,74,82); a[:, -1]=(44,50,56); a[0]=(66,74,82); a[(xx-yy)%32==7]*=1.12; a[(xx-yy)%32==9]*=1.18; return Image.fromarray(a.clip(0,255).astype(np.uint8))
TT=lit(RP+'textures/terrain_texture.json'); BJ=lit(RP+'blocks.json'); FB=[]
for k,n in enumerate(('cuve_vide','cuve_mi','cuve_pleine')):
    if k: im=Image.new('RGBA',(32,32*8)); [im.paste(cuve_(k,q*2*np.pi/8),(0,32*q)) for q in range(8)]; im.save(f'{RP}textures/blocks/arsenal/{n}.png'); TT['texture_data']['arsenal_'+n]={'textures':'textures/blocks/arsenal/'+n}; FB.append({'flipbook_texture':'textures/blocks/arsenal/'+n,'atlas_tile':'arsenal_'+n,'ticks_per_frame':3,'blend_frames':True})
    else: tex_(n,cuve_(0))
f=RP+'textures/flipbook_textures.json'; ecrit(f,(lit(f) if os.path.exists(f) else [])+FB)
bloc28('cuve','Cuve de refroidissement','minecraft:geometry.full_block',{'*':MI_('cuve_pleine',ao=False)},dur=9,res=22,lum=6,tourne=False,states={'arsenal:eau':[0,1,2]},perms=[{'condition':f"q.block_state('arsenal:eau') == {2-k}",'components':{'minecraft:material_instances':{'*':MI_(n,ao=False)},'minecraft:light_emission':l}} for k,(n,l) in enumerate((('cuve_pleine',6),('cuve_mi',4),('cuve_vide',0)))])
ecrit(RP+'textures/terrain_texture.json',TT); ecrit(RP+'blocks.json',BJ); ecrit(FE,EA)
