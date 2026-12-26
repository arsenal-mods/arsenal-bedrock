# ================================================================ v31 : BRAHMOS, DARK EAGLE, M51
# --- BrahMos : corps gris clair, entrée d'air annulaire au nez, ailettes repliées, accélérateur à l'arrière
BRA=ogive(-17,-14.4,1.5,'gris_f',4,.1,.8)+[('c',-14.6,-13.6,2.2,'noir'),('c',-13.8,11,2.5,'blanc'),('c',-9,-8.4,2.56,'rouge'),('c',4,4.6,2.56,'gris_f'),('c',11,15.6,2.5,'gris_f'),('c',15.6,16.4,1.8,'tuyere')]+ailerons(4,-1.5,1.9,5.,.35,2.4,'gris',45)+ailerons(4,11.4,1.7,2.8,.35,2.4,'gris_f',45)
# --- Dark Eagle : un cône nu, noir, sur deux étages gris acier
DEA=ogive(-20,-10,2.7,'ceram',9,.05,1.)+[('c',-10,-9.2,2.7,'noir')]+[('b',[-.15,1.9,-11.6],[.3,1.3,2.2],'noir',45+k*90) for k in range(4)]
DEA_P=[('c',-9.2,-7.8,2.8,'acier'),('c',-7.8,6,3.1,'gris_f'),('c',-4,-3.3,3.18,'blanc'),('c',6,6.8,3.2,'noir'),('c',6.8,18,3.1,'gris_f'),('c',13,13.6,3.18,'blanc'),('c',18,19,2.4,'tuyere')]
# --- M51 : court, très gros, coiffe ronde et sa pointe aérodynamique
M51=[('c',-24,-20.6,.45,'acier'),('c',-20.8,-20.3,1.,'acier')]+ogive(-20.4,-13,4.6,'noir',7,.3,.45)+[('c',-13,-3,4.6,'noir'),('c',-12.4,-11.8,4.68,'gris'),('c',-3.6,-2.8,4.7,'acier')]
M51_P=[('c',-2.8,21,4.6,'noir'),('c',6,6.8,4.7,'acier'),('c',14,14.5,4.68,'gris'),('c',21,22.2,3.6,'gris_f'),('c',22.2,23.6,2.8,'tuyere')]
missile_('brahmos',2.4,[('corps',BRA)]); missile_('dark_eagle',2.5,[('tete',DEA),('propulseur',DEA_P)],VET); missile_('m51',2.7,[('tete',M51),('propulseur',M51_P)],VET)
def debout31(geos,mis,pv):   # comme en v30, mais la planche des matières est déjà en place
    for g_n in geos:
        M=Modele(g_n)
        for n,(P,base,ech) in mis.items():
            cu=pieces(P,'y',base,ech,1.,0,900)
            for c in cu: c['origin'][2]+=pv[2]; c.get('pivot') and c.__setitem__('pivot',[pv[0],base,pv[2]])
            M.B.append({'name':n,'parent':'racine','pivot':[0,0,0],'cubes':cu})
        M.garde()
debout31(('vol_silo','vol_silo2'),{'n18':(BRA,3.6,1.),'n19':(DEA+DEA_P,3.4,1.),'n20':(M51+M51_P,2.8,.92)},(0,0,0)); debout31(('vol_rampe','vol_rampe2'),{'n18':(BRA,4.6,.92)},(0,0,5))
for ent_n,ns in(('silo',(18,19,20)),('rampe',(18,))):
    f=f'{BP}entities/{ent_n}.json'; j=lit(f); j['minecraft:entity']['description']['properties']['arsenal:missile']['range']=[0,20]; ecrit(f,j); fa=0
    for g_ in glob.glob(RP+'render_controllers/*.json'):
        j=lit(g_); rc_=j['render_controllers'].get('controller.render.arsenal.'+ent_n)
        if rc_: rc_['part_visibility']+=[{f'n{k}':f"q.property('arsenal:missile')=={k}"} for k in ns]; ecrit(g_,j); fa=1
    assert fa,ent_n
IT=lit(RP+'textures/item_texture.json')
for nom,texte,P in(('m_brahmos','Missile supersonique BrahMos',BRA),('m_dark_eagle','Planeur hypersonique Dark Eagle',DEA+DEA_P),('m_m51','Missile stratégique M51',M51+M51_P)): icone30(nom,P); objet30(nom,texte,4)
ecrit(RP+'textures/item_texture.json',IT)
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); g=next(g for c in j['minecraft:crafting_items_catalog']['categories'] for g in c['groups'] if any('m_sarmat' in str(i) for i in g['items'])); g['items']+=['arsenal:m_brahmos','arsenal:m_dark_eagle','arsenal:m_m51']; ecrit(f,j)
ecrit(FE,EA)
# --- cuves du réacteur : ni la pioche ni les explosifs n'y font rien
f=BP+'blocks/cuve.json'; j=lit(f); c_=j['minecraft:block']['components']; c_['minecraft:destructible_by_mining']=False; c_['minecraft:destructible_by_explosion']=False; c_.pop('minecraft:loot',None); ecrit(f,j)
