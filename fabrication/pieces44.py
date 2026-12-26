"""v44 : fiche de chaque pièce ; les mesures viennent des modèles, le reste est réglé ici."""
import json,artil44 as A
# t : c canon, r roquettes ; cal calibre ; cad ticks entre deux coups ; por portée ; disp écart moyen (blocs, à pleine portée) ; k dégâts aux bases ; pw,ra,dg souffle ; sal coups par salve ; mr coups simultanés ; arc débattement en direction (180 : tourelle) ; o obus permis ; sn,sl sons
O155=['explosif','retard','fusant','eclairant','grappe','guide']
F={
'caesar':dict(n='CAESAR',p='France, 155 mm',d='Camion rapide, très précis',t='c',cal=155,cad=52,por=1500,disp=5,k=.30,pw=4.2,ra=8,dg=44,sal=6,mr=3,arc=17,o=O155,sn='art_gros'),
'archer':dict(n='Archer',p='Suède, 155 mm',d='Chargement automatique, trois coups en vingt secondes',t='c',cal=155,cad=42,por=1500,disp=5,k=.28,pw=4.2,ra=8,dg=44,sal=8,mr=4,arc=75,o=O155,sn='art_gros'),
'pzh2000':dict(n='PzH 2000',p='Allemagne, 155 mm',d='Le plus rapide des blindés, cinq obus qui tombent ensemble',t='c',cal=155,cad=36,por=1450,disp=4,k=.28,pw=4.2,ra=8,dg=44,sal=10,mr=5,arc=180,o=O155,sn='art_gros'),
'm109':dict(n='M109A7 Paladin',p='États-Unis, 155 mm',d='Blindé, solide et précis',t='c',cal=155,cad=64,por=1100,disp=5,k=.30,pw=4.2,ra=8,dg=44,sal=6,mr=3,arc=180,o=O155,sn='art_gros'),
'msta':dict(n='2S19 Msta-S',p='Russie, 152 mm',d='Blindé, longues rafales',t='c',cal=152,cad=48,por=1150,disp=7,k=.29,pw=4.2,ra=8,dg=44,sal=8,mr=3,arc=180,o=O155[:5],sn='art_gros'),
'k9':dict(n='K9 Thunder',p='Corée du Sud, 155 mm',d='Blindé, trois obus en quinze secondes',t='c',cal=155,cad=42,por=1450,disp=6,k=.29,pw=4.2,ra=8,dg=44,sal=8,mr=3,arc=180,o=O155,sn='art_gros'),
'pion':dict(n='2S7 Pion',p='URSS, 203 mm',d='Un obus de 110 kg, lent mais terrible',t='c',cal=203,cad=170,por=1800,disp=10,k=.75,pw=6.2,ra=11,dg=66,sal=3,mr=1,arc=15,o=['explosif','retard','fusant'],sn='art_enorme'),
'm777':dict(n='M777',p='Royaume-Uni, 155 mm tracté',d='Léger, petit, très précis',t='c',cal=155,cad=78,por=1150,disp=4,k=.30,pw=4.2,ra=8,dg=44,sal=5,mr=2,arc=23,o=O155,sn='art_gros'),
'd30':dict(n='D-30',p='URSS, 122 mm tracté',d='Tourne sur trois pieds, tire partout autour',t='c',cal=122,cad=58,por=800,disp=8,k=.18,pw=3.3,ra=7,dg=36,sal=6,mr=2,arc=180,o=['explosif','retard','fusant','eclairant'],sn='art_moyen'),
'canon75':dict(n='Canon de 75, 1897',p='France, 75 mm',d='Le célèbre canon de 14 : un obus toutes les secondes',t='c',cal=75,cad=20,por=400,disp=6,k=.07,pw=2.2,ra=5,dg=22,sal=12,mr=1,arc=6,o=['explosif','fusant'],sn='art_petit'),
'bertha':dict(n='Grosse Bertha',p='Allemagne, 420 mm, 1914',d='Un seul obus de 800 kg, qui perce les forts',t='c',cal=420,cad=320,por=650,disp=14,k=1.5,pw=8,ra=14,dg=90,sal=1,mr=1,arc=10,o=['retard','explosif'],sn='art_geant'),
'himars':dict(n='HIMARS',p='États-Unis, 227 mm',d='Six roquettes guidées, chacune sur sa cible',t='r',cal=227,cad=26,por=2400,disp=1.2,k=.55,pw=5,ra=9,dg=52,sal=6,mr=1,arc=180,o=['explosif','retard','fusant'],sn='art_roquette_lourde',gros=1,vol=1.55,v=1.35),
'm270':dict(n='M270 MLRS',p='États-Unis, 227 mm',d='Douze roquettes, grande zone',t='r',cal=227,cad=20,por=2000,disp=9,k=.38,pw=4.4,ra=8,dg=46,sal=12,mr=1,arc=180,o=['grappe','explosif','fusant'],sn='art_roquette_lourde',gros=1,vol=1.55,v=1.3),
'grad':dict(n='BM-21 Grad',p='URSS, 122 mm',d='Quarante roquettes en une salve',t='r',cal=122,cad=8,por=900,disp=17,k=.075,pw=3,ra=6.5,dg=32,sal=40,mr=1,arc=180,o=['explosif','fusant','incendiaire'],sn='art_roquette',vol=1.,v=1.2),
'smerch':dict(n='BM-30 Smerch',p='URSS, 300 mm',d='Douze énormes roquettes, très loin',t='r',cal=300,cad=34,por=2200,disp=11,k=.48,pw=5.4,ra=9,dg=54,sal=12,mr=1,arc=180,o=['grappe','explosif','retard'],sn='art_roquette_lourde',gros=1,vol=2.5,v=1.35),
'tos1':dict(n='TOS-1A Solntsepyok',p='Russie, 220 mm thermobarique',d='Courte portée, une boule de feu par roquette',t='r',cal=220,cad=12,por=420,disp=11,k=.24,pw=3.2,ra=10,dg=60,sal=24,mr=1,arc=180,o=['thermo','incendiaire'],sn='art_roquette_lourde',vol=1.2,v=1.),
'katioucha':dict(n='BM-13 Katioucha',p='URSS, 132 mm, 1941',d='Les orgues : seize roquettes qui hurlent',t='r',cal=132,cad=11,por=600,disp=20,k=.15,pw=3.2,ra=7,dg=34,sal=16,mr=1,arc=10,o=['explosif','incendiaire'],sn='art_orgue',vol=.85,v=1.),
}
def boites(m,os_):
    L=[]
    for b in os_:
        for c in m.B[b]['cubes']: L.append((c['origin'],[a+s for a,s in zip(c['origin'],c['size'])]))
    return L
def mesures(n):
    m=A.TOUTES[n](); p=lambda b:[round(v/16,3) for v in m.B[b]['pivot']]; f=F[n]
    bas=[b for b in m.B if b not in('canon','recul','culasse','chargeur') and not(b[0]=='r' and b[1:].isdigit())]; L=boites(m,bas); z0=min(a[2] for a,_ in L)/16; z1=max(b[2] for _,b in L)/16; x=max(max(abs(a[0]),abs(b[0])) for a,b in L)/16
    R=boites(m,['recul']+[b for b in m.B if b[0]=='r' and b[1:].isdigit()]); f['T']=p('tourelle')[2]; f['C']=p('canon')[1:]; f['L']=round(f['C'][1]-min(a[2] for a,_ in R)/16,2)
    g=sorted((b for b in m.B if b[0]=='r' and b[1:].isdigit()),key=lambda b:int(b[1:])); f['av']=round(-z0,1); f['ar']=round(z1,1); f['la']=round(x,2)
    if g:
        f['gr']=len(g); P=[]
        for b in g:
            c=[x for x in m.B[b]['cubes']]; s=[(q['origin'][0]+q['size'][0]/2,q['origin'][1]+q['size'][1]/2) for q in c]; P.append([round(sum(a for a,_ in s)/len(s)/16,2),round((sum(b_ for _,b_ in s)/len(s))/16-f['C'][0],2)])
        f['tb']=P
    f['bras']=[b for b in m.B if b in('beche','chargeur') or b.startswith(('fleche','avant_','jambe','pied'))]; f['roues']=[b for b in m.B if b.startswith('roue')]; f['cul']='culasse' in m.B; return f
if __name__=='__main__':
    J={n:mesures(n) for n in F}; keep=('n','p','d','t','cal','cad','por','disp','k','pw','ra','dg','sal','mr','arc','o','sn','gros','vol','v','T','C','L','av','ar','la','gr','tb')
    open('/opt/arsenal/fabrication/src/pieces.js','w').write('// Fiches des pièces d\'artillerie, écrites par pieces44.py : mesures en blocs, prises sur les modèles\n/** @type {Record<string, any>} */\nexport const PIECES = {\n'+''.join(f'  {k}: {json.dumps({q:v[q] for q in keep if q in v},ensure_ascii=False)},\n' for k,v in J.items())+'};\nexport const ART = /** @type {Record<string, string>} */ (Object.fromEntries(Object.keys(PIECES).map((k) => ["arsenal:art_" + k, "art_" + k])));\n/** Fiche d\'une batterie, si c\'est une pièce d\'artillerie */\nexport const fiche = (b) => (b.g?.startsWith("art_") ? PIECES[b.g.slice(4)] : undefined);\n')
    for k,v in J.items(): print(k,{q:v[q] for q in('T','C','L','av','ar','la','bras')},v.get('tb','')and v['tb'][:2])
