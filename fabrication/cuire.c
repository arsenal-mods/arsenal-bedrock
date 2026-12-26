#include <math.h>
#include <stdint.h>
typedef struct{float inv[12];float c[3];float r;int os;int cond;}Boite; // inv : monde -> cube unité ; c,r : sphère ; os ; cond : os affiché sous condition
static inline float h3(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffffff)/16777215.f;}
static float bruit(float x,float y,float z){int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float r=0;for(int i=0;i<8;i++)r+=h3(X+(i&1),Y+((i>>1)&1),Z+(i>>2))*((i&1)?a:1-a)*(((i>>1)&1)?b:1-b)*((i>>2)?c:1-c);return r;}
static inline int dedans(const Boite*b,const float*p,float m){for(int i=0;i<3;i++){const float*q=b->inv+i*4;float v=q[0]*p[0]+q[1]*p[1]+q[2]*p[2]+q[3];float e=m*sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);if(v<-e||v>1+e)return 0;}return 1;}
static inline float touche(const Boite*b,const float*o,const float*d,float D){float t0=1e-3f,t1=D;for(int i=0;i<3;i++){const float*q=b->inv+i*4;float O=q[0]*o[0]+q[1]*o[1]+q[2]*o[2]+q[3],V=q[0]*d[0]+q[1]*d[1]+q[2]*d[2];if(fabsf(V)<1e-9f){if(O<0||O>1)return -1;continue;}float a=-O/V,c=(1-O)/V;if(a>c){float t=a;a=c;c=t;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)return -1;}return t0;}
/* faces : P0(3) U(3) V(3) N(3) x0 y0 w h (texels, w/h peuvent être inversés via U,V) os self ; sorties par texel */
void cuire(int nf,const float*F,const int*I,int nb,const Boite*B,int W,int H,float D,float pas,int nr,const float*R,float*ao,float*arete,float*n1,float*n2,uint8_t*fait){
 #pragma omp parallel for schedule(dynamic,8)
 for(int f=0;f<nf;f++){const float*q=F+f*12;const int*k=I+f*6;int x0=k[0],y0=k[1],w=k[2],h=k[3],os=k[4],self=k[5];const float*N=q+9;
  float c[3],r=0;for(int i=0;i<3;i++)c[i]=q[i]+(q[3+i]+q[6+i])/2;for(int i=0;i<3;i++)r+=powf(fabsf(q[3+i])+fabsf(q[6+i]),2)/4;r=sqrtf(r)+D;
  int L[4096],n=0;for(int b=0;b<nb&&n<4096;b++){if(B[b].cond&&B[b].os!=os)continue;float e=0;for(int i=0;i<3;i++)e+=(B[b].c[i]-c[i])*(B[b].c[i]-c[i]);if(sqrtf(e)<r+B[b].r)L[n++]=b;}
  float T[3],S[3];T[0]=fabsf(N[1])<.9f?N[2]:0;T[1]=fabsf(N[1])<.9f?0:-N[2];T[2]=fabsf(N[1])<.9f?-N[0]:N[1];float l=sqrtf(T[0]*T[0]+T[1]*T[1]+T[2]*T[2])+1e-9f;for(int i=0;i<3;i++)T[i]/=l;S[0]=N[1]*T[2]-N[2]*T[1];S[1]=N[2]*T[0]-N[0]*T[2];S[2]=N[0]*T[1]-N[1]*T[0];
  float lu=sqrtf(q[3]*q[3]+q[4]*q[4]+q[5]*q[5])+1e-9f,lv=sqrtf(q[6]*q[6]+q[7]*q[7]+q[8]*q[8])+1e-9f;
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){int X=x0+x,Y=y0+y;if(X<0||Y<0||X>=W||Y>=H)continue;int id=Y*W+X;if(fait[id])continue;fait[id]=1;float u=(x+.5f)/w,v=(y+.5f)/h,p[3],o[3];for(int i=0;i<3;i++){p[i]=q[i]+u*q[3+i]+v*q[6+i];o[i]=p[i]+N[i]*.02f;}
   float s=0;int rot=(int)(h3(X,Y,f)*nr);for(int j=0;j<nr;j++){const float*g=R+((j+rot)%nr)*3;float d[3];for(int i=0;i<3;i++)d[i]=g[0]*T[i]+g[1]*S[i]+g[2]*N[i];float m=D;for(int b=0;b<n;b++){if(L[b]==self)continue;float t=touche(B+L[b],o,d,m);if(t>=0&&t<m)m=t;}s+=m/D;}ao[id]=s/nr;
   float a=0;for(int e=0;e<4;e++){float dist=e==0?x+.5f:e==1?w-x-.5f:e==2?y+.5f:h-y-.5f;if(dist>1.6f)continue;float z[3];for(int i=0;i<3;i++){float g=e==0?-q[3+i]/lu*(u*lu+pas*.6f):e==1?q[3+i]/lu*((1-u)*lu+pas*.6f):e==2?-q[6+i]/lv*(v*lv+pas*.6f):q[6+i]/lv*((1-v)*lv+pas*.6f);z[i]=p[i]+g-N[i]*pas*.8f;}int c2=0;for(int b=0;b<n&&!c2;b++)if(L[b]!=self&&dedans(B+L[b],z,-.001f))c2=1;if(!c2){float g=dist<1?1.f:.35f;if(g>a)a=g;}}
   {int mn=w<h?w:h;float fk=(mn-2)/6.f;a*=fk<.15f?.15f:fk>1?1:fk;}arete[id]=a;float z=.55f;n1[id]=(bruit(p[0]*.21f+31,p[1]*.21f+7,p[2]*.21f)*.5f+bruit(p[0]*.6f,p[1]*.6f,p[2]*.6f+9)*.3f+bruit(p[0]*1.7f,p[1]*1.7f,p[2]*1.7f)*.2f);n2[id]=bruit((p[0]+p[2])*1.9f+3,p[1]*.16f,(p[0]-p[2])*1.9f);(void)z;
  }}
}
