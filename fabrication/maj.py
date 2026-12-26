import zipfile,os,shutil
Z='/opt/arsenal/fabrication/Arsenal_v53.mcaddon'; S='/opt/arsenal/fabrication/src/'; O='/opt/arsenal/fabrication/out/Arsenal_BP/scripts/'
for f in os.listdir(S): shutil.copy(S+f,O+f)
a=zipfile.ZipFile(Z); b=zipfile.ZipFile(Z+'.t','w',zipfile.ZIP_DEFLATED,compresslevel=6); n=0
for i in a.infolist():
    d=a.read(i.filename); f=os.path.basename(i.filename)
    if '/scripts/' in i.filename and os.path.exists(S+f):
        e=open(S+f,'rb').read(); n+=e!=d; d=e
    b.writestr(i,d)
b.close(); a.close(); os.replace(Z+'.t',Z); print('scripts mis à jour',n)
