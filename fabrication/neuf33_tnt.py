# ================================================================ v33 : TNT WARS (canon, obus, missile, générateur, boutefeu)
TT=lit(RP+'textures/terrain_texture.json'); BJ=lit(RP+'blocks.json'); EA=lit(FE); IT=lit(RP+'textures/item_texture.json')
CEQ=[(230,234,238),(70,130,240),(232,62,50),(86,214,102),(244,198,66)]   # neutre, bleu, rouge, vert, jaune
rc_=np.random.default_rng(33); P=Pl(256,256)
grain('acier',(132,138,142),48,48,12); grain('sombre',(50,54,58),48,48,16); grain('noir',(24,26,29),32,32); grain('laiton',(196,150,66),32,32,4,30); grain('olive',(84,92,66),48,48,14); grain('rouge',(176,44,34),32,32,8); grain('toile',(196,182,142),32,32,5)
for k,c in enumerate(CEQ): grain(f'eq{k}',c,16,16)
for n,c in(('vert_l',(96,255,140)),('ambre_l',(255,190,70)),('rouge_l',(255,70,54))): P.uni(n,c)
x,y=grain('danger',(218,168,44),48,12)
for a in range(48):
    for b in range(12):
        if ((a+b)//6)%2: P.im.putpixel((x+a,y+b),(28,29,32,255))
P.sauve('tnt33')
def tube33(k,z0,z1,r,n=8,y=0.): w=2*r*math.tan(math.pi/n)*1.03; return [{**P.pave(k,[-w/2,y-r,z0],[w,2*r,z1-z0]),'pivot':[0,y,0],'rotation':[0,0,a*360/n]} for a in range(n//2)]
# --- canon : couronne au sol, affût d'acier, tube court à gros calibre, frein de recul, réserve d'obus
Y=17.; B=[os0('racine',None),os0('pied','racine',cubes=octo('sombre',0,3,15)+octo('danger',3,.8,13.6)+octo('acier',3.6,1.6,11.5)),os0('tour','racine',(0,0,0),[P.pave('olive',[-11,5,-6],[3.2,17,15]),P.pave('olive',[7.8,5,-6],[3.2,17,15]),P.pave('sombre',[-8,5,3],[16,3,7]),P.pave('acier',[-11.6,Y-2.6,-2.6],[1.2,5.2,5.2]),P.pave('acier',[10.4,Y-2.6,-2.6],[1.2,5.2,5.2]),P.pave('toile',[-5,8,9],[4,4,4]),P.pave('rouge',[.6,8,8.4],[4.6,4.6,4.6]),P.pave('laiton',[11,9,1],[1.4,1.4,7])])]
for k in range(5): B.append(os0(f'eq{k}','tour',cubes=[P.pave(f'eq{k}',[-11.3,12,-5],[.4,3,13]),P.pave(f'eq{k}',[10.9,12,-5],[.4,3,13])]))
B+=[os0('berceau','tour',(0,Y,0),[P.pave('sombre',[-7.6,Y-4,-3],[15.2,8,7]),P.pave('laiton',[-5.6,Y+4.4,-12],[2,2,18]),P.pave('laiton',[3.6,Y+4.4,-12],[2,2,18])]),
    os0('tube','berceau',(0,Y,0),tube33('olive',-26,9,5.4,8,Y)+tube33('acier',-29,-25.5,6.6,8,Y)+tube33('sombre',-13,-11.5,6.,8,Y)+tube33('sombre',2,4,6.2,8,Y)+tube33('noir',-29.3,-28.9,4.3,8,Y)+tube33('acier',9,14,4.6,8,Y)+[P.pave('laiton',[-1.4,Y-1.4,14],[2.8,2.8,3])]),
    os0('culasse','tube',(4.6,Y,14),[P.pave('acier',[-4.8,Y-4.8,13.6],[9.6,9.6,1.8]),P.pave('laiton',[4,Y-.8,15],[4.6,1.6,1.6])])]
for k,(n,xk) in enumerate((('vert_l',-3.4),('ambre_l',0),('rouge_l',3.4))): B.append(os0(f'lampe_{k}','tour',cubes=[P.pave(n,[xk-1.2,9.4,-7.],[2.4,2.4,1.])]))
geo_('canon_tnt',B,256,256,(6,5))
entite_('canon_tnt','canon_tnt',{'loop':True,'bones':{'tour':{'rotation':[0.0,'v.y',0.0]},'berceau':{'rotation':['-v.x',0.0,0.0]},'tube':{'position':[0.0,0.0,'v.k*11.0']},'culasse':{'rotation':[0.0,'v.cu*-96.0',0.0]},'racine':{'position':[0.0,'v.k*-0.6',0.0],'rotation':["q.property('arsenal:hs')*14.0",0.0,"q.property('arsenal:hs')*-9.0"]}}},tex='tnt33',
 pre=["v.cb=q.property('arsenal:cap');","v.y=v.y??v.cb;","v.y=v.y+(math.mod(v.cb-v.y+900.0,360.0)-180.0)*math.min(1.0,q.delta_time*9.0);","v.y=v.y>180.0?v.y-360.0:(v.y<-180.0?v.y+360.0:v.y);","v.x=v.x??20.0;","v.x=v.x+(q.property('arsenal:site')-v.x)*math.min(1.0,q.delta_time*9.0);","v.t0=v.t0??q.property('arsenal:tir');","v.tt=(v.t0!=q.property('arsenal:tir'))?q.life_time:(v.tt??-9.0);","v.t0=q.property('arsenal:tir');","v.a=q.life_time-v.tt;","v.k=v.a<0.06?v.a*16.6:math.max(0.0,1.0-(v.a-0.06)*1.5);","v.k=v.k*v.k*(3.0-2.0*v.k);","v.cu=math.clamp((v.a-0.9)*3.0,0.0,1.0)*(1.0-math.clamp((v.a-2.1)*4.0,0.0,1.0));"],
 props={'cap':(-180,180,0),'site':(-20,80,20),'tir':(0,15,0),'eq':(0,4,0),'charge':(1,3,2),'hs':(0,1,0),'pret':(0,1,1)},vis=[{'*':True},*[{f'eq{k}':f"{qp('eq')}=={k}"} for k in range(5)],{'lampe_0':f"{qp('hs')}<1&&{qp('pret')}>0"},{'lampe_1':f"{qp('hs')}<1&&{qp('pret')}>0&&{qp('charge')}>1"},{'lampe_2':f"{qp('hs')}<1&&{qp('pret')}>0&&{qp('charge')}>2"}],mats=[{'*':'Material.default'},{'lampe_*':'Material.eclat'}])
# --- obus : une charge carrée cerclée, une couleur par sorte
SORTES=[('rouge',(190,44,32)),('laiton',(210,160,60)),('orange_f',(240,110,30)),('gris_f',(150,158,166)),('vert_f',(70,150,80))]
P2=Pl(128,64); P_,P=P,P2
for n,c in SORTES: grain(n,c,24,24,6)
grain('sangle',(38,36,34),24,24); P.uni('meche',(255,214,120)); P.sauve('obus_tnt')
B=[os0('racine',None),os0('sangles','racine',(0,0,0),[P.pave('sangle',[-5.3,-3.6,-5.3],[10.6,1.6,10.6]),P.pave('sangle',[-5.3,2,-5.3],[10.6,1.6,10.6]),P.pave('sangle',[-1,5,-1],[2,2.2,2])]),os0('l_meche','sangles',(0,8,0),[P.pave('meche',[-.8,7.2,-.8],[1.6,1.6,1.6])])]
for k,(n,c) in enumerate(SORTES): B.append(os0(f's{k}','sangles',cubes=[P.pave(n,[-5,-5,-5],[10,10,10])]))
geo_('obus_tnt',B,128,64,(3,3)); entite_('obus_tnt','obus_tnt',{'loop':True,'bones':{'sangles':{'rotation':['q.life_time*310.0','q.life_time*140.0',0.0]},'l_meche':{'scale':'1.0+math.sin(q.life_time*2600.0)*0.5'}}},props={'sorte':(0,4,0)},vis=[{'*':True},*[{f's{k}':f"{qp('sorte')}=={k}"} for k in range(5)]],mats=[{'*':'Material.default'},{'l_*':'Material.eclat'}]); P=P_
# --- missile de TNT Wars : le même SCALP, mais que les balles peuvent toucher
j=lit(BP+'entities/guidage_pose.json'); d=j['minecraft:entity']; d['description'].update({'identifier':'arsenal:missile_tw','properties':{'arsenal:droit':{'type':'int','range':[0,1],'default':0,'client_sync':True},'arsenal:chute':{'type':'int','range':[0,1],'default':0,'client_sync':True}}}); d['components']['minecraft:collision_box']={'width':1.5,'height':1.5}; d['components']['minecraft:custom_hit_test']={'hitboxes':[{'width':2.8,'height':2.8,'pivot':[0,.75,0]}]}; d['components'].pop('minecraft:nameable'); d['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/missile_tw.json',j)
j=lit(RP+'entity/scalp.entity.json'); d=j['minecraft:client_entity']['description']; d['identifier']='arsenal:missile_tw'; d['scripts']['scale']='1.5'; ecrit(RP+'entity/missile_tw.entity.json',j); langue('entity.arsenal:missile_tw.name=Missile')
# --- canon et générateur se touchent aussi : boîte de taille réelle pour le canon
j=lit(BP+'entities/canon_tnt.json'); d=j['minecraft:entity']; d['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/canon_tnt.json',j)
# --- générateur : bobine lumineuse dans une cage, une couleur par équipe
a=np.zeros((32,32,3)); yy,xx=np.mgrid[0:32,0:32]
for k,c in enumerate(CEQ):
    im=Image.new('RGBA',(32,32*8))
    for q in range(8):
        v=.5+.5*np.sin((yy*2+xx)*2*np.pi/32+q*np.pi/4)*np.cos(yy*2*np.pi/16-q*np.pi/4); b=np.array(c,float)*(.4+.6*v[...,None])+(255-np.array(c,float))*(v[...,None]**5)*.9; im.paste(Image.fromarray(b.clip(0,255).astype(np.uint8)),(0,32*q))
    im.save(f'{RP}textures/blocks/arsenal/gene_{k}.png'); TT['texture_data'][f'arsenal_gene_{k}']={'textures':f'textures/blocks/arsenal/gene_{k}'}
f=RP+'textures/flipbook_textures.json'; ecrit(f,lit(f)+[{'flipbook_texture':f'textures/blocks/arsenal/gene_{k}','atlas_tile':f'arsenal_gene_{k}','ticks_per_frame':2,'blend_frames':True} for k in range(5)])
geob('generateur',[pave([-8,0,-8],[16,3,16],'metal'),pave([-8,13,-8],[16,3,16],'metal'),*[pave([sx*7-1,3,sz*7-1],[2,10,2],'sombre') for sx in(-1,1) for sz in(-1,1)],pave([-5,3,-5],[10,10,10],'coeur'),pave([-5.6,5,-5.6],[11.2,1,11.2],'jaune'),pave([-5.6,7.5,-5.6],[11.2,1,11.2],'jaune'),pave([-5.6,10,-5.6],[11.2,1,11.2],'jaune')])
MG=lambda k:{'*':MI_('sombre'),'metal':MI_('metal'),'sombre':MI_('sombre'),'jaune':MI_('res_jaune'),'coeur':{**MI_(f'gene_{k}',ao=False),'face_dimming':False}}
bloc28('generateur','Générateur','geometry.arsenal.generateur',MG(0),dur=6,res=9,lum=13,tourne=False,states={'arsenal:eq':[0,1,2,3,4]},perms=[{'condition':f"q.block_state('arsenal:eq') == {k}",'components':{'minecraft:material_instances':MG(k)}} for k in range(1,5)])
# --- boutefeu : la commande de tir
def d_bout(d,S):
    d.rounded_rectangle([14*S,20*S,50*S,60*S],5*S,fill=(58,64,52)); d.rounded_rectangle([18*S,24*S,46*S,38*S],2*S,fill=(10,20,16)); d.line([20*S,36*S,28*S,29*S,36*S,33*S,44*S,26*S],fill=(110,255,150),width=S*2)
    d.ellipse([22*S,41*S,42*S,57*S],fill=(150,24,18)); d.ellipse([25*S,43*S,39*S,54*S],fill=(236,64,48)); d.rectangle([44*S,6*S,47*S,20*S],fill=(150,156,162)); d.ellipse([42*S,3*S,49*S,10*S],fill=(255,190,70)); d.rectangle([14*S,16*S,30*S,20*S],fill=(218,168,44))
objet28('boutefeu','Commande de tir',1,d_bout)
ecrit(RP+'textures/item_texture.json',IT); ecrit(RP+'textures/terrain_texture.json',TT); ecrit(RP+'blocks.json',BJ); ecrit(FE,EA)
