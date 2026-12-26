import numpy as np,subprocess
from PIL import Image,ImageDraw
from scipy.signal import spectrogram
im=Image.new('RGB',(1000,480));d=ImageDraw.Draw(im)
for k,n in enumerate(['sirene_0','alarme_combat_0','corne_0','v_missile_0','missile_depart_0','lrm_tir_0','dca_tir_0','passage_0','interception_0','coquilles_0']):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/opt/arsenal/fabrication/sons/{n}.ogg','-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32)
    ox,oy=k%5*200,k//5*240; w=x[:len(x)//190*190].reshape(190,-1)
    for i,r in enumerate(w): d.line([ox+i,oy+60-r.max()*50,ox+i,oy+60-r.min()*50],fill=(90,220,140))
    f,t,S=spectrogram(x,44100,nperseg=512,noverlap=384); S=np.clip((10*np.log10(S+1e-12)+90)/60,0,1)[::-1]
    im.paste(Image.fromarray((S*255).astype(np.uint8)).resize((190,110)),(ox,oy+122)); d.text((ox+4,oy+2),f'{n} {len(x)/44100:.2f}s',fill=(255,255,255))
im.save('son.png')
