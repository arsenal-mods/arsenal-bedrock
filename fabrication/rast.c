// gcc -O3 -march=native -ffast-math -shared -fPIC rast.c -o rast.so -lm
#include <math.h>
#include <string.h>
#include <stdlib.h>
typedef unsigned char u8;
// quads: n * (4*3 pos, 4*2 uv px, 4 light, 1 tex, 1 alphaMode) = 26 floats ; tex: offsets
void rast(int n,const float*q,const u8*tex,const int*off,const int*tw,const int*th,const float*cam,float f,int W,int H,float*img,float*zb,int pass){
 // cam: ex ey ez, right3, up3, fwd3
 for(int i=0;i<n;i++){const float*p=q+i*26;int t=(int)p[24];int mode=(int)p[25];if((mode==2)!=(pass==1))continue;
  float v[8][6];int m=0;float a[4][6];
  for(int k=0;k<4;k++){float d0=p[k*3]-cam[0],d1=p[k*3+1]-cam[1],d2=p[k*3+2]-cam[2];a[k][0]=d0*cam[3]+d1*cam[4]+d2*cam[5];a[k][1]=d0*cam[6]+d1*cam[7]+d2*cam[8];a[k][2]=d0*cam[9]+d1*cam[10]+d2*cam[11];a[k][3]=p[12+k*2];a[k][4]=p[13+k*2];a[k][5]=p[20+k];}
  const float zn=.05f;for(int k=0;k<4;k++){float*A=a[k],*B=a[(k+1)&3];int ia=A[2]>zn,ib=B[2]>zn;if(ia){memcpy(v[m++],A,24);}if(ia!=ib){float s=(zn-A[2])/(B[2]-A[2]);for(int j=0;j<6;j++)v[m][j]=A[j]+(B[j]-A[j])*s;m++;}}
  if(m<3)continue;
  for(int k=1;k+1<m;k++){float*T[3]={v[0],v[k],v[k+1]};float X[3],Y[3],I[3];for(int j=0;j<3;j++){I[j]=1/T[j][2];X[j]=W*.5f+T[j][0]*I[j]*f;Y[j]=H*.5f-T[j][1]*I[j]*f;}
   float den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2]);if(fabsf(den)<1e-7)continue;
   int x0=(int)floorf(fminf(X[0],fminf(X[1],X[2]))),x1=(int)ceilf(fmaxf(X[0],fmaxf(X[1],X[2]))),y0=(int)floorf(fminf(Y[0],fminf(Y[1],Y[2]))),y1=(int)ceilf(fmaxf(Y[0],fmaxf(Y[1],Y[2])));
   if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;float l0=((Y[1]-Y[2])*(px-X[2])+(X[2]-X[1])*(py-Y[2]))/den,l1=((Y[2]-Y[0])*(px-X[2])+(X[0]-X[2])*(py-Y[2]))/den,l2=1-l0-l1;
    if(l0<-1e-5f||l1<-1e-5f||l2<-1e-5f)continue;float iz=l0*I[0]+l1*I[1]+l2*I[2];float z=1/iz;int o=y*W+x;if(z>=zb[o]-1e-4f)continue;
    float U=(l0*T[0][3]*I[0]+l1*T[1][3]*I[1]+l2*T[2][3]*I[2])*z,V=(l0*T[0][4]*I[0]+l1*T[1][4]*I[1]+l2*T[2][4]*I[2])*z,L=(l0*T[0][5]*I[0]+l1*T[1][5]*I[1]+l2*T[2][5]*I[2])*z;
    int u=(int)floorf(U),w=(int)floorf(V);if(u<0)u=0;if(w<0)w=0;if(u>=tw[t])u=tw[t]-1;if(w>=th[t])w=th[t]-1;const u8*c=tex+off[t]+4*(w*tw[t]+u);
    if(mode==2){float al=c[3]/255.f;if(al<.01f)continue;for(int j=0;j<3;j++)img[o*3+j]=img[o*3+j]*(1-al)+c[j]*L*al;}
    else if(mode==3){if(c[3]<8)continue;float g=1-c[3]/255.f;zb[o]=z;for(int j=0;j<3;j++)img[o*3+j]=c[j]*(L*(1-g)+1.12f*g);}
    else{if(c[3]<128)continue;zb[o]=z;for(int j=0;j<3;j++)img[o*3+j]=c[j]*L;}}
  }}
}
