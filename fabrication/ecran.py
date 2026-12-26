# ================= écran radar : console de tir (64 x 36 unités, face au -z du fichier) =================
from PIL import ImageFont, ImageFilter
GA=36     # transparence qui fait briller la matière « emissive »
PX_=32; EW,EH=64*PX_,36*PX_; AT=Image.new('RGBA',(2048,2048),(0,0,0,0)); FT=lambda s,b=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed'+('-Bold' if b else '')+'.ttf',s)
NSLOT=26; SCX,SCY,SR=-10.5,0.,16.4   # centre et rayon du scope, en unités
VERT=(70,255,130); VS=(30,120,66); AMB=(255,190,60); ROUGE_=(255,70,54); BLEU=(90,180,255)
P0=Image.new('RGB',(EW,EH),(6,14,11)); d_=ImageDraw.Draw(P0); u2=lambda x,y:((x+32)*PX_,(18-y)*PX_)
for y_ in range(0,EH,4): d_.line([0,y_,EW,y_],fill=(8,19,14))
cx_,cy_=u2(SCX,SCY); r_=SR*PX_
yy_,xx_=np.mgrid[0:EH,0:EW]; q_=np.hypot(xx_-cx_,yy_-cy_)/r_; a_=np.array(P0).astype(float); m_=q_<1; a_[m_]=np.stack([4+6*(1-q_[m_]),26+22*(1-q_[m_]),16+12*(1-q_[m_])],1); rg_=np.random.default_rng(3); a_[m_]+=rg_.normal(0,2.4,(m_.sum(),1)); P0=Image.fromarray(np.clip(a_,0,255).astype(np.uint8)); d_=ImageDraw.Draw(P0)
for k_ in(.25,.5,.75,1.): d_.ellipse([cx_-r_*k_,cy_-r_*k_,cx_+r_*k_,cy_+r_*k_],outline=VS if k_<1 else VERT,width=3 if k_<1 else 5)
for a in range(0,360,10):
    s_,c_=np.sin(np.radians(a)),np.cos(np.radians(a)); i_=.94 if a%30 else .9; d_.line([cx_+s_*r_*i_,cy_-c_*r_*i_,cx_+s_*r_,cy_-c_*r_],fill=VERT,width=4 if a%30==0 else 2)
    if a%30==0: d_.line([cx_+s_*r_*.06,cy_-c_*r_*.06,cx_+s_*r_*.9,cy_-c_*r_*.9],fill=(18,70,42),width=2); d_.text((cx_+s_*r_*1.045,cy_-c_*r_*1.045),{0:'N',90:'E',180:'S',270:'O'}.get(a,str(a)),font=FT(30 if a%90 else 44),fill=VERT if a%90==0 else VS,anchor='mm')
d_.rectangle([8,8,EW-9,EH-9],outline=(40,60,50),width=6)
# panneau de droite : titre, légende ; les boutons sont dessinés ici, leur cadre lumineux est mobile
X0=9.6; d_.text(u2(X0,16.6),'CONDUITE DE TIR',font=FT(58),fill=VERT); d_.line([*u2(X0,14.4),*u2(31,14.4)],fill=VS,width=4)
BOUT=[('feu','TIRER',X0,8.3,10.2,3.9,ROUGE_),('salve','SALVE x2',X0+11,8.3,10.2,3.9,ROUGE_),('mode','AUTO / MANUEL',X0,4.2,21.2,3.5,AMB),('moins','PORTÉE -',X0,.2,10.2,3.4,VERT),('plus','PORTÉE +',X0+11,.2,10.2,3.4,VERT),('bilan','BILAN',X0,-15.6,10.2,3.4,BLEU),('quitter','QUITTER',X0+11,-15.6,10.2,3.4,BLEU)]
for k_,t_,x_,y_,w_,h_,c_ in BOUT:
    a,b=u2(x_,y_+h_),u2(x_+w_,y_); d_.rectangle([*a,*b],fill=tuple(int(v*.14)+4 for v in c_),outline=tuple(int(v*.6) for v in c_),width=4); d_.text(((a[0]+b[0])/2,(a[1]+b[1])/2),t_,font=FT(46 if len(t_)<9 else 42),fill=c_,anchor='mm')
# légende
LEG=[(1,'Missile ennemi'),(5,'Hypersonique'),(2,'Avion, drone ennemi'),(3,'Engin ami'),(4,'Intercepteur'),(6,'DCA prête'),(7,'DCA occupée ou coupée')]
def symbole(dr,t,x,y,s,al=255):   # x,y centre ; s demi-taille
    C={1:ROUGE_,2:ROUGE_,3:VERT,4:AMB,5:(255,90,255),6:BLEU,7:(120,130,140)}[t]; C=(*C,al) if al<255 or dr.mode=='RGBA' else C; w=max(2,int(s*.22))
    if t in(1,5): dr.polygon([(x,y-s),(x+s*.62,y+s*.5),(x,y+s*.2),(x-s*.62,y+s*.5)],fill=C); dr.line([x,y-s,x,y-s*1.9],fill=C,width=w)
    if t==5: dr.line([x-s*.8,y+s*.85,x+s*.8,y+s*.85],fill=C,width=w)
    if t==2: dr.polygon([(x,y-s),(x+s*.2,y-s*.1),(x+s,y+s*.35),(x+s*.2,y+s*.3),(x+s*.4,y+s*.9),(x-s*.4,y+s*.9),(x-s*.2,y+s*.3),(x-s,y+s*.35),(x-s*.2,y-s*.1)],fill=C)
    if t==3: dr.ellipse([x-s*.55,y-s*.55,x+s*.55,y+s*.55],outline=C,width=w); dr.line([x,y-s*.55,x,y-s*1.5],fill=C,width=w)
    if t==4: dr.polygon([(x,y-s*.75),(x+s*.4,y+s*.5),(x-s*.4,y+s*.5)],fill=C)
    if t==6: dr.rectangle([x-s*.5,y-s*.5,x+s*.5,y+s*.5],outline=C,width=w); dr.line([x,y-s*.5,x,y+s*.5],fill=C,width=w)
    if t==7: dr.rectangle([x-s*.5,y-s*.5,x+s*.5,y+s*.5],outline=C,width=w); dr.line([x-s*.5,y-s*.5,x+s*.5,y+s*.5],fill=C,width=w)
for i_,(t_,n_) in enumerate(LEG): x_,y_=u2(X0+1,-1.3-i_*1.52); symbole(d_,t_,x_,y_,20); d_.text((x_+44,y_),n_,font=FT(33,0),fill=(150,190,165),anchor='lm')
AT.paste(P0.convert('RGBA'),(0,0)); al_=np.array(AT); al_[:EH,:EW,3]=GA; AT=Image.fromarray(al_); d_=ImageDraw.Draw(AT)
# --- pastilles : une case de 64 px par motif, sous le panneau
CASE={}; pos_=[0,EH+4]
def case(k,w,h):
    if pos_[0]+w+4>2048: pos_[0]=0; pos_[1]+=case.h+4; case.h=0
    x,y=pos_; pos_[0]+=w+4; case.h=max(case.h,h); CASE[k]=(x,y,w,h); assert y+h<=2048,(k,y+h); return x,y
case.h=0
for t_ in range(1,8): x,y=case(f't{t_}',72,72); symbole(d_,t_,x+36,y+40,19 if t_<6 else 22,GA)
for k_ in range(1,NSLOT+1): x,y=case(f'n{k_}',44,34); d_.text((x+22,y+17),str(k_),font=FT(28),fill=(200,255,215,GA),anchor='mm')
x,y=case('cur',96,96); [d_.line(l,fill=(255,255,255,GA),width=5) for l in((x+48,y+4,x+48,y+34),(x+48,y+62,x+48,y+92),(x+4,y+48,x+34,y+48),(x+62,y+48,x+92,y+48))]; d_.ellipse([x+44,y+44,x+52,y+52],fill=(255,255,255,GA))
x,y=case('ver',96,96)
for a,b in((0,0),(1,0),(0,1),(1,1)): X,Y=x+4+a*87,y+4+b*87; d_.line([X,Y,X+(28 if not a else -28),Y],fill=(*AMB,GA),width=6); d_.line([X,Y,X,Y+(28 if not b else -28)],fill=(*AMB,GA),width=6)
for i_,t_ in enumerate(('250 m','500 m','1 km','2 km')): x,y=case(f'p{i_}',190,46); d_.text((x+95,y+23),t_,font=FT(40),fill=(*VERT,GA),anchor='mm')
for k_,t_,c_ in(('m0','AUTOMATIQUE',VERT),('m1','MANUEL',AMB),('l0','LIAISON : FIBRE',VERT),('l1','LIAISON : RADIO',AMB),('l2','PAS DE CENTRE',ROUGE_)): x,y=case(k_,400,46); d_.text((x+4,y+23),t_,font=FT(38),fill=(*c_,GA),anchor='lm')
x,y=case('al',560,64); d_.rectangle([x,y,x+559,y+63],fill=(*ROUGE_,GA)); d_.text((x+280,y+32),'MENACE DÉTECTÉE',font=FT(44),fill=(20,4,2,255),anchor='mm')
x,y=case('bh',330,140); d_.rectangle([x+4,y+4,x+325,y+135],outline=(255,255,255,GA),width=9)
x,y=case('noir',8,8); d_.rectangle([x,y,x+7,y+7],fill=(1,3,2,255))
# balayage : secteur tramé qui s'efface derrière l'aiguille
x,y=case('bal',560,560); yy_,xx_=np.mgrid[0:560,0:560]; X_,Y_=(xx_-279.5)/279.5,(279.5-yy_)/279.5; R__=np.hypot(X_,Y_); an_=np.degrees(np.arctan2(X_,Y_))%360; tr_=(an_-360)%360-360; der=(-tr_)%360   # degrés derrière l'aiguille (qui pointe le nord)
der=(360-an_)%360; on_=(R__<1)&((der<1.1)|((der<70)&(rg_.random((560,560))<.42*(1-der/70)**1.6))); al_=np.array(AT); z_=al_[y:y+560,x:x+560]; z_[on_]=(60,230,120,GA); al_[y:y+560,x:x+560]=z_; AT=Image.fromarray(al_)
AT.save(path(f'{RP}/textures/entity/arsenal/ecran_radar.png'))
def quad(k,x,y,w,h,z):   # x,y = centre
    a,b,c,e=(0,0,EW,EH) if k=='fond' else CASE[k]; return {'origin':[x-w/2,y-h/2,-z],'size':[w,h,0],'uv':{'north':{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]}}}
B_=[{'name':'racine','pivot':[0,0,0],'cubes':[quad('noir',0,0,260,170,-.4)]},{'name':'fond','parent':'racine','pivot':[0,0,0],'cubes':[quad('fond',0,0,64,36,0)]},{'name':'bal','parent':'racine','pivot':[SCX,SCY,0],'cubes':[quad('bal',SCX,SCY,2*SR,2*SR,.1)]}]
for k_ in range(NSLOT):
    B_+=[{'name':f's{k_}','parent':'racine','pivot':[0,0,0]},{'name':f's{k_}n','parent':f's{k_}','pivot':[0,0,0],'cubes':[quad(f'n{k_+1}',1.25,-1.15,1.32,1.02,.32)]},{'name':f'r{k_}','parent':f's{k_}','pivot':[0,0,0]}]+[{'name':f's{k_}t{t_}','parent':f'r{k_}','pivot':[0,0,0],'cubes':[quad(f't{t_}',0,.12,2.3,2.3,.24)]} for t_ in range(1,8)]
B_+=[{'name':'cur','parent':'racine','pivot':[0,0,0],'cubes':[quad('cur',0,0,2.6,2.6,.6)]},{'name':'ver','parent':'racine','pivot':[0,0,0],'cubes':[quad('ver',0,0,3.6,3.6,.42)]},{'name':'al','parent':'racine','pivot':[0,0,0],'cubes':[quad('al',X0+10.6,-16.62,13.6,1.55,.2)]}]
B_+=[{'name':f'p{i_}','parent':'racine','pivot':[0,0,0],'cubes':[quad(f'p{i_}',SCX+SR*.8,-16.4,5.6,1.4,.2)]} for i_ in range(4)]+[{'name':k_,'parent':'racine','pivot':[0,0,0],'cubes':[quad(k_,X0+6.3,y_,12.6,1.45,.2)]} for k_,y_ in(('m0',13.35),('m1',13.35))]+[{'name':k_,'parent':'racine','pivot':[0,0,0],'cubes':[quad(k_,X0+17.3,13.35,12.6,1.45,.2)]} for k_ in('l0','l1','l2')]
B_+=[{'name':f'h{i_}','parent':'racine','pivot':[0,0,0],'cubes':[quad('bh',x_+w_/2,y_+h_/2,w_+.5,h_+.5,.3)]} for i_,(_,_t,x_,y_,w_,h_,_c) in enumerate(BOUT)]
geo('ecran_radar',B_,2048,(8,6))
q__=lambda k:f"q.property('arsenal:{k}')"; et='arsenal:etat'; E_=lambda div,mod:f"math.mod(math.floor({q__('etat')}/{div}),{mod})"
an_b={'racine':{'rotation':[0.0,q__('cap'),0.0]},'bal':{'rotation':[0.0,0.0,'math.mod(q.life_time*150.0,360.0)']},'cur':{'position':['v.cx','v.cy',0.0]},'ver':{'position':['v.lx','v.ly',0.0],'scale':'1.0+math.sin(q.life_time*420.0)*0.07'},'al':{'scale':'math.sin(q.life_time*520.0)>-0.3?1.0:0.0'}}
for k_ in range(NSLOT): p_=q__(f'c{k_}'); an_b[f's{k_}']={'position':[f'(math.mod({p_},128)-64.0)*{SR/64:.5f}-{-SCX}',f'(math.mod(math.floor({p_}/128),128)-64.0)*{SR/64:.5f}',0.0]}; an_b[f'r{k_}']={'rotation':[0.0,0.0,f'math.mod(math.floor({p_}/16384),16)*22.5']}
PRE['ecran_radar']=[f"v.tx=math.mod({q__('cur')},1024)*0.0625-32.0;",f"v.ty=math.floor({q__('cur')}/1024)*0.0625-18.0;",'v.cx=(v.cx??v.tx)+(v.tx-(v.cx??v.tx))*math.min(1.0,q.delta_time*26.0);','v.cy=(v.cy??v.ty)+(v.ty-(v.cy??v.ty))*math.min(1.0,q.delta_time*26.0);',
 f"v.ux=(math.mod({q__('verrou')},128)-64.0)*{SR/64:.5f}-{-SCX};",f"v.uy=(math.mod(math.floor({q__('verrou')}/128),128)-64.0)*{SR/64:.5f};",'v.lx=(v.lx??v.ux)+(v.ux-(v.lx??v.ux))*math.min(1.0,q.delta_time*14.0);','v.ly=(v.ly??v.uy)+(v.uy-(v.ly??v.uy))*math.min(1.0,q.delta_time*14.0);']
ENT['ecran_radar']=('ecran_radar','ecran_radar',{'loop':True,'bones':an_b},1)
MACH_ECRAN={**{f'c{k_}':(0,2**21-1,0) for k_ in range(NSLOT)},'cur':(0,2**20-1,2**20-1),'verrou':(0,2**15-1,0),'etat':(0,2**13-1,0),'cap':(-180,180,0)}
vis=[{'*':True}]+[{f's{k_}*':f"{q__(f'c{k_}')}>=262144"} for k_ in range(NSLOT)]+[{f's{k_}n':f"(math.floor({q__(f'c{k_}')}/262144)>0&&math.floor({q__(f'c{k_}')}/262144)<4)||math.floor({q__(f'c{k_}')}/262144)==5"} for k_ in range(NSLOT)]+[{f's{k_}t{t_}':f"math.floor({q__(f'c{k_}')}/262144)=={t_}"} for k_ in range(NSLOT) for t_ in range(1,8)]
vis+=[{f'p{i_}':f"{E_(1,4)}=={i_}"} for i_ in range(4)]+[{'m0':f"{E_(4,2)}<1"},{'m1':f"{E_(4,2)}>0"}]+[{f'h{i_}':f"{E_(8,8)}=={i_+1}"} for i_ in range(len(BOUT))]+[{'al':f"{E_(64,2)}>0"}]+[{f'l{i_}':f"{E_(128,4)}=={i_}"} for i_ in range(3)]+[{'cur':f"{E_(512,2)}<1"},{'ver':f"{q__('verrou')}>=16384"}]
js(f'{RP}/render_controllers/arsenal_ecran.json',{'format_version':'1.8.0','render_controllers':{'controller.render.arsenal.ecran_radar':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':vis}}})
open(ROOT+'/src/ecran.js','w').write('// Généré automatiquement\nexport const ECRAN = '+json.dumps({'boutons':[[k_,x_,y_,w_,h_] for k_,_t,x_,y_,w_,h_,_c in BOUT],'scope':[SCX,SCY,SR],'cases':NSLOT})+';\n')
