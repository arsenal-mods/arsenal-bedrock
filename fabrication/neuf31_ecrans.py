# ================================================================ v31 : ÉCRANS LÉGERS, MACHINES MASQUÉES, TEXTURES RÉDUITES
for d_ in(RP,BP):
    m_=lit(d_+'manifest.json'); m_['header']['version']=[31,0,0]; m_['header']['description']=m_['header']['description'].replace('v30','v31')
    for x_ in m_['modules']: x_['version']=[31,0,0]
    for x_ in m_.get('dependencies',[]):
        if x_.get('uuid'): x_['version']=[31,0,0]
    ecrit(d_+'manifest.json',m_)
def tambour(P,cles,x,y,w,h,r,z=.34,axe='y'):
    """Des plaques autour d'un axe caché derrière le panneau : la rotation choisit celle qui se montre. Une pièce au lieu de dix"""
    n=len(cles); zc=r-z; out=[]
    for k,c in enumerate(cles):
        if c is None: continue
        q=P.quad(c,x,y,w,h,z); q['pivot']=[x,y,zc]; q['rotation']=[0,k*360/n,0] if axe=='y' else [k*360/n,0,0]; out.append(q)
    return (x,y,zc),out
def chiffre(P,B,an,vis,nom,x,y,val,w=2.,h=3.2,si=None):
    pv,cu=tambour(P,[f'n{k}' for k in range(10)],x,y,w,h,6.); B.append(os0(nom,'racine',pv,cu)); an[nom]={'rotation':[0.0,f"-36.0*{val}",0.0]}
    if si: vis.append({nom:si})
def panneau31(nom,titre,lignes,extra):
    P=Pl(1280,1600); pw,ph=64*S16,36*S16; px=lambda x,y:((x+32)*S16,(18-y)*S16); P.d.rectangle([0,0,pw-1,ph-1],fill=(6,12,14,255)); P.c['panneau']=(0,0,pw,ph); P.y=ph+2; P.x=0; G1,G2=(120,220,240),(60,110,124)
    tt=lambda x,y,t,s,c,an='lm':P.d.text(px(x,y),t,font=FN(s),fill=(*c,GA),anchor=an)
    P.d.rectangle([4,4,pw-5,ph-5],outline=(40,66,74,GA),width=4); tt(-30,15.2,titre,42,G1); P.d.line([*px(-30,13.1),*px(30,13.1)],fill=(*G2,GA),width=3)
    for n,c in(('vert',(90,240,130)),('bleu',(80,160,255)),('ambre',(255,190,70)),('rouge',(255,70,54)),('gris',(70,92,98))): P.uni(n,c)
    [P.txt(f'n{k}',str(k),(226,250,255),44,w=32,al='mm') for k in range(10)]; BX,BL=-8,25; B=[os0('racine',None)]; an={}; vis=[{'*':True}]; pr={}
    for i,(t,k,coul) in enumerate(lignes):
        y=10-i*3.9; tt(-30,y,t,30,(170,214,222)); P.d.rectangle([*px(BX-.25,y+1.2),*px(BX+BL+.25,y-1.2)],outline=(*G2,GA),width=3); pr[k]=(0,100,0)
        pv,cu=tambour(P,[coul,'ambre','rouge'],BX+BL/2,y,BL,1.9,2.4,.3,'x'); B.append(os0(k,'racine',(BX,y,pv[2]),cu)); an[k]={'scale':[f"{qp(k)}*0.01+0.002",1.0,1.0],'rotation':[f"{qp(k)}>=50?0.0:({qp(k)}>=20?-120.0:-240.0)",0.0,0.0]}
        B.append(os0(k+'c','racine',cubes=[P.quad('n1',19.9,y,2.,3.2,.34)])); vis.append({k+'c':f"{qp(k)}>=100"})
        chiffre(P,B,an,vis,k+'d',22.2,y,champ(k,10,10),si=f"{qp(k)}>=10"); chiffre(P,B,an,vis,k+'u',24.6,y,champ(k,1,10))
    extra(P,B,an,vis,pr,tt,px); P.sauve(nom); B.insert(1,os0('fond','racine',cubes=[P.quad('panneau',0,0,64,36,0),P.quad('gris',0,18.4,66,.8,-.05),P.quad('gris',0,-18.4,66,.8,-.05),P.quad('gris',-32.5,0,.8,37.6,-.05),P.quad('gris',32.5,0,.8,37.6,-.05)]))
    an['racine']={'scale':f"{qp('taille')}*0.01",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}; pr.update({'taille':(0,200,150),'face':(0,3,0)})
    geo_(nom,B,1280,1600,(8,6)); entite_(nom,nom,{'loop':True,'bones':an},props=pr,vis=vis,mats=EM); return len(B)
def etats(P,B,vis,pr,cle,liste,x,y,w,h,pw,ph,s,clig):
    pr[cle]=(0,len(liste)-1,0)
    for k,(t,c) in enumerate(liste):
        X,Y,w_,h_=P.case(f'{cle}{k}',pw,ph); P.d.rectangle([X,Y,X+w_-1,Y+h_-1],fill=(*[int(v*.9) for v in c],GA)); P.d.text((X+w_/2,Y+h_/2),t,font=FN(s),fill=(6,10,12,255),anchor='mm'); B.append(os0(f'{cle}{k}','racine',cubes=[P.quad(f'{cle}{k}',x,y,w,h,.3)])); vis.append({f'{cle}{k}':f"{qp(cle)}=={k}"+("&&math.mod(q.life_time,0.9)<0.66" if k in clig else '')})
def bas_eau31(P,B,an,vis,pr,tt,px): etats(P,B,vis,pr,'etat',(('TOUT EST SOUS CONTRÔLE',(90,240,130)),("ARRÊT D'URGENCE EN COURS",(80,160,255)),('NOYAGE DU CŒUR',(80,190,255)),('INONDATION',(80,160,255)),('INCENDIE',(255,140,50)),('BATTERIES DE SECOURS',(255,190,70)),('DÉFENSE AVEUGLE',(255,90,60)),('FUSION DU CŒUR',(255,60,50))),0,-15.2,59,3.2,1180,64,46,(2,3,4,5,6,7))
def bas_def31(P,B,an,vis,pr,tt,px):
    pr['menace']=(0,99,0); tt(-30,-15,'ENGINS EN APPROCHE',30,(170,214,222)); chiffre(P,B,an,vis,'md',4,-15,champ('menace',10,10),2.3,3.6); chiffre(P,B,an,vis,'mu',6.6,-15,champ('menace',1,10),2.3,3.6)
    etats(P,B,vis,pr,'ev',(('AUCUN TIR DÉTECTÉ',(60,110,124)),('DÉPART DÉTECTÉ',(255,190,70)),('INTERCEPTEUR PARTI',(120,220,240)),('INTERCEPTÉ',(90,240,130)),('LASER EN TIR',(255,120,80)),('MICRO-ONDES',(190,150,255)),('DERNIÈRE DÉFENSE',(255,70,54))),19.4,-15,21.5,2.8,430,52,32,())
def bas_etat31(P,B,an,vis,pr,tt,px): etats(P,B,vis,pr,'etat',(('CALME',(90,240,130)),('ALERTE',(255,190,70)),('INTRUS',(255,70,54)),('PRÉPARATION',(120,220,240)),('BRÈCHE CHEZ L\'ENNEMI : FRAPPE',(255,214,90))),0,-15.2,59,3.2,1180,64,46,(2,4))
OSS={'panneau_eau':panneau31('panneau_eau','ÉNERGIE, EAU ET CŒUR',[('CŒUR','co','vert'),('BATTERIES','bat','vert'),('CUVE A','cua','bleu'),('CUVE B','cub','bleu'),('EAU À INCENDIE','eau','bleu'),('GAZ EXTINCTEUR','gaz','vert')],bas_eau31),
 'panneau_def':panneau31('panneau_def','COUCHES DE DÉFENSE',[('HAUTE ALTITUDE','ha','vert'),('INTERCEPTEURS','dca','vert'),('LASER LOURD','las','vert'),('MICRO-ONDES','mo','vert'),('DERNIÈRE DÉFENSE','der','vert'),('BOUCLIER','bou','bleu')],bas_def31),
 'etat_vif':panneau31('etat_vif','ÉTAT DE LA BASE',[('NOTRE BASE','nous','vert'),('RÉACTEUR','co','vert'),('GATLING','gat','vert'),('SILOS PRÊTS','sil','vert'),('ROQUETTES','roq','vert'),('BASE ENNEMIE','eux','rouge')],bas_etat31)}
# ---------------------------------------------------------------- grand écran : une seule image de 18 x 10 points
LW,LH=18,10; P=Pl(16,16); P.uni('p',(150,255,196),GA,6,6); P.sauve('ecran_vif'); B=[os0('racine',None)]; an={'racine':{'scale':f"{champ('i22',4096,512)}*0.01",'rotation':[0.0,f"math.floor({qp('i22')}/2097152)*90.0+180.0",0.0]}}
for i in range(LW*LH):
    x,y=(i%LW-(LW-1)/2)*4,((LH-1)/2-i//LW)*4; B.append(os0(f'p{i}','racine',(x,y,0),[P.quad('p',x,y,3.7,3.7,0)])); s_=f"math.mod(math.floor({qp('i%d'%(i//8))}/{8**(i%8)}),8)*0.142"; an[f'p{i}']={'scale':[s_,s_,1.0]}
geo_('ecran_vif',B,16,16,(12,8)); entite_('ecran_vif','ecran_vif',{'loop':True,'bones':an},props={f'i{k}':(0,2**24-1,110*4096 if k==22 else 0) for k in range(23)},mats=EM); OSS['ecran_vif']=len(B)
# ---------------------------------------------------------------- cadre du grand écran : 72 x 40 unités, numéro, contacts
P=Pl(1024,1024); pw,ph=76*10,44*10; P.d.rectangle([0,0,pw-1,ph-1],fill=(5,10,10,255)); P.d.rectangle([3,3,pw-4,ph-4],outline=(52,84,76,GA),width=4); P.c['fond']=(0,0,pw,ph); P.y=ph+2; P.txt('cam','CAM',(190,255,216),40); [P.txt(f'n{k}',str(k),(190,255,216),40,w=30,al='mm') for k in range(10)]; P.uni('gris',(60,72,78)); P.uni('nuit',(5,10,10)); P.uni('rec',(255,60,50))
for n,c in(('c0',(255,70,54)),('c1',(110,190,255)),('c2',(255,200,80))): X,Y,w,h=P.case(n,48,48); P.d.rectangle([X+1,Y+1,X+46,Y+46],outline=(*c,GA),width=4)
P.txt('off','CAMÉRA HORS SERVICE',(255,90,70),44); P.txt('vide','AUCUNE CAMÉRA',(120,170,160),44); P.sauve('cadre_vif')
B=[os0('racine',None),os0('fond','racine',cubes=[P.quad('fond',0,0,76,44,-.3),P.quad('gris',0,22.6,78,1.2,-.35),P.quad('gris',0,-22.6,78,1.2,-.35),P.quad('gris',-38.5,0,1.2,46,-.35),P.quad('gris',38.5,0,1.2,46,-.35),P.quad('nuit',-27.4,17.4,19,5.6,.3),P.quad('cam',-31.5,17.4,9,4,.5)])]; an={}; vis=[{'*':True}]
chiffre(P,B,an,vis,'nd',-24.6,17.4,champ('num',10,10),2.8,4.4); chiffre(P,B,an,vis,'nu',-21.6,17.4,champ('num',1,10),2.8,4.4)
for i in range(8):
    k=f'c{i}'; pv,cu=tambour(P,['c0','c1','c2'],0,0,5,5,4,.6); B.append(os0(k,'racine',pv,cu)); an[k]={'position':[f"(math.mod({qp(k)},32)-8.5)*4.0",f"(math.mod(math.floor({qp(k)}/32),16)-4.5)*4.0",0.0],'rotation':[0.0,f"math.floor({qp(k)}/512)*-120.0+120.0",0.0]}; vis.append({k:f"{qp(k)}>511"})
B+=[os0('rec','racine',cubes=[P.quad('rec',33,17.4,2.6,2.6,.5)]),os0('off','racine',cubes=[P.quad('off',0,0,44,5,.5)]),os0('vide','racine',cubes=[P.quad('vide',0,0,34,5,.5)])]; vis+=[{'rec':f"{qp('etat')}==0&&math.mod(q.life_time,1.2)<0.7"},{'off':f"{qp('etat')}==1"},{'vide':f"{qp('etat')}==2"}]
an['racine']={'scale':f"{qp('taille')}*0.01",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}
geo_('cadre_vif',B,1024,1024,(12,8)); entite_('cadre_vif','cadre_vif',{'loop':True,'bones':an},props={**{f'c{i}':(0,2047,0) for i in range(8)},'num':(0,99,0),'etat':(0,2,2),'taille':(0,300,110),'face':(0,3,0)},vis=vis,mats=EM); OSS['cadre_vif']=len(B)
# ---------------------------------------------------------------- petits écrans fixes : vues de la base, dessinées une fois
P=Pl(512,512); rp=np.random.default_rng(4)
for n in range(4):
    X,Y,w,h=P.case(f'e{n}',240,136); P.d.rectangle([X,Y,X+w-1,Y+h-1],fill=(5,11,12,255)); P.d.rectangle([X+2,Y+2,X+w-3,Y+h-3],outline=(46,80,74,GA),width=2); V=(120,235,180,GA)
    if n==0: [P.d.rectangle([X+20+i*17,Y+h-18-int(v),X+30+i*17,Y+h-18],fill=V) for i,v in enumerate(rp.uniform(14,84,12))]
    if n==1: P.d.line([(X+12+i*4,Y+68+math.sin(i*.35)*24*math.sin(i*.06)) for i in range(54)],fill=V,width=3); P.d.line([X+12,Y+68,X+228,Y+68],fill=(46,80,74,GA))
    if n==2: [P.d.rectangle([X+30,Y+16+i*9,X+90+int(rp.uniform(10,110)),Y+20+i*9],fill=V) for i in range(11)]; [P.d.rectangle([X+14,Y+16+i*9,X+22,Y+20+i*9],fill=(255,190,70,GA) if i%4==1 else V) for i in range(11)]
    if n==3: [P.d.ellipse([X+120-r,Y+68-r,X+120+r,Y+68+r],outline=V,width=2) for r in(14,30,48)]; [P.d.ellipse([X+120+int(a),Y+68+int(b),X+125+int(a),Y+73+int(b)],fill=(255,190,70,GA)) for a,b in rp.uniform(-40,40,(6,2))]
P.uni('gris',(60,72,78)); P.sauve('petits_ecrans'); S_=1.35*16; cu=[]
for n,x in enumerate((-9.45,-6.75,6.75,9.45)): cu+=[P.quad(f'e{n}',-x*16,0,2.46*16,1.4*16,0),P.quad('gris',-x*16,0,2.6*16,1.54*16,-.1)]
geo_('petits_ecrans',[os0('racine',None,cubes=cu)],512,512,(22,4)); entite_('petits_ecrans','petits_ecrans',{'loop':True,'bones':{'racine':{'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}}},props={'face':(0,3,0)},mats=EM); OSS['petits_ecrans']=1
# ---------------------------------------------------------------- radar mural : seize échos, un balayage
P=Pl(1024,1024); w=640; P.d.rectangle([0,0,w-1,w-1],fill=(4,12,8,255)); V=(60,170,96,GA)
for r in(100,200,300): P.d.ellipse([w/2-r,w/2-r,w/2+r,w/2+r],outline=V,width=3)
P.d.line([20,w/2,w-20,w/2],fill=V,width=2); P.d.line([w/2,20,w/2,w-20],fill=V,width=2); P.d.rectangle([3,3,w-4,w-4],outline=(52,96,66,GA),width=4); P.d.text((24,30),'RADAR',font=FN(34),fill=(120,255,160,GA),anchor='lm'); P.c['fond']=(0,0,w,w); P.y=w+2
X,Y,a,b=P.case('bal',300,150); [P.d.line([X+1,Y+148,X+1+296*math.cos(math.radians(t)),Y+148-296*math.sin(math.radians(t))],fill=(90,255,140,GA),width=2) for t in np.arange(0,26,3.2)]
for n,c in(('r0',(255,70,54)),('r1',(255,170,60)),('r2',(110,190,255)),('r3',(150,255,190)),('r4',(255,255,255))): X,Y,a,b=P.case(n,24,24); P.d.ellipse([X+3,Y+3,X+20,Y+20],fill=(*c,GA))
P.uni('gris',(60,72,78)); P.sauve('radar_vif'); a_=P.quad('bal',15,7.5,30,15,.2)
B=[os0('racine',None),os0('fond','racine',cubes=[P.quad('fond',0,0,64,64,0),P.quad('gris',0,0,67,67,-.1)]),os0('bal','racine',(0,0,0),[a_])]; an={'bal':{'rotation':[0.0,0.0,'q.life_time*70.0']}}; vis=[{'*':True}]
for i in range(16): k=f'r{i}'; pv,cu=tambour(P,[f'r{j}' for j in range(5)],0,0,3.2,3.2,3.4,.5); B.append(os0(k,'racine',pv,cu)); an[k]={'position':[f"math.mod({qp(k)},64)-31.5",f"math.mod(math.floor({qp(k)}/64),64)-31.5",0.0],'rotation':[0.0,f"math.floor({qp(k)}/4096)*-72.0+72.0",0.0]}; vis.append({k:f"{qp(k)}>4095"})
an['racine']={'scale':f"{qp('taille')}*0.01",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}
geo_('radar_vif',B,1024,1024,(8,8)); entite_('radar_vif','radar_vif',{'loop':True,'bones':an},props={**{f'r{i}':(0,32767,0) for i in range(16)},'taille':(0,200,70),'face':(0,3,0)},vis=vis,mats=EM); OSS['radar_vif']=len(B)
# ---------------------------------------------------------------- table tactique : relief de 6 x 6, vingt repères
P=Pl(128,64); [P.uni(n,c) for n,c in(('sol',(70,200,235)),('sol2',(34,110,140)),('foe',(255,60,50)),('ami',(110,200,255)),('int',(255,220,90)),('base',(170,255,250)))]; P.sauve('table_vif'); B=[os0('racine',None)]; an={}; vis=[{'*':True}]
for i in range(36): x,z=(i%6-2.5)*5.2,-(i//6-2.5)*5.2; B.append(os0(f'h{i}','racine',(x,0,z),[P.pave('sol2',[x-2.4,0,z-2.4],[4.8,1.0,4.8],'sol')])); an[f'h{i}']={'scale':[1.0,f"0.3+math.mod(math.floor({qp('g%d'%(i//6))}/{16**(i%6)}),16)*0.55",1.0]}
B.append(os0('coeur','racine',(0,0,0),[P.pave('base',[-.7,3,-.7],[1.4,7,1.4])])); an['coeur']={'rotation':[0.0,'q.life_time*60.0',0.0]}
for g,n in(('f',9),('a',6),('n',5)):
    for i in range(n): k=f'{g}{i}'; c={'f':'foe','a':'ami','n':'int'}[g]; B.append(os0(k,'racine',(0,0,0),[{**P.pave(c,[-.7,-.7,-.7],[1.4,1.4,1.4]),'pivot':[0,0,0],'rotation':[45,0,45]}])); an[k]={'position':[f"math.mod({qp(k)},64)*0.5-15.75",f"math.floor({qp(k)}/4096)*0.7",f"15.75-math.mod(math.floor({qp(k)}/64),64)*0.5"]}; vis.append({k:f"{qp(k)}>0"})
an['racine']={'scale':'math.clamp(q.life_time*0.8,0.0,0.87)'}
geo_('table_vif',B,128,64,(6,4)); entite_('table_vif','table_vif',{'loop':True,'bones':an},props={**{f'g{i}':(0,2**24-1,0) for i in range(6)},**{f'{g}{i}':(0,2**17,0) for g,n in(('f',9),('a',6),('n',5)) for i in range(n)}},vis=vis,mats=EM); OSS['table_vif']=len(B)
for n in('holo_base','panneau_dc','bandeau'): OSS[n]=len(lit(GEO(n))['minecraft:geometry'][0]['bones'])
print('pièces animées de la salle de contrôle :',sum(OSS.values()),OSS)
# ---------------------------------------------------------------- machines rentrées sous terre : plus dessinées
for n in('silo','tourelle','gatling_tour','lrm_tour','antenne'):
    f=f'{BP}entities/{n}.json'; j=lit(f); d=j['minecraft:entity']['description']; d.setdefault('properties',{})['arsenal:cache']={'type':'int','range':[0,1],'default':0,'client_sync':True}; assert len(d['properties'])<=32,(n,len(d['properties'])); ecrit(f,j); fa=0
    for g_ in glob.glob(RP+'render_controllers/*.json'):
        j=lit(g_)
        for k_,rc_ in j['render_controllers'].items():
            if any(k_ in json.dumps(lit(e_)) for e_ in [f'{RP}entity/{n}.entity.json']):
                V=[]
                for e_ in rc_.get('part_visibility',[{'*':True}]):
                    (k__,v_),=e_.items(); V.append({k__:"q.property('arsenal:cache')<1" if v_ is True else v_ if v_ is False else f"q.property('arsenal:cache')<1&&({v_})"})
                rc_['part_visibility']=V; ecrit(g_,j); fa=1
    assert fa,n
# ---------------------------------------------------------------- textures : moitié moins grandes pour les machines, que l'on voit de loin
n0=n1=0
for f in glob.glob(RP+'textures/entity/arsenal/*.png'):
    im=Image.open(f); n0+=im.width*im.height*4
    if min(im.size)>=1024 and not re.search(r'ecran_|panneau|etat_vif|cadre_vif|radar',f): im=im.convert('RGBA').resize((im.width//2,im.height//2),Image.BOX); im.save(f)
    n1+=im.width*im.height*4
print('textures des entités :',round(n0/1e6),'->',round(n1/1e6),'Mo')
ecrit(FE,EA)
