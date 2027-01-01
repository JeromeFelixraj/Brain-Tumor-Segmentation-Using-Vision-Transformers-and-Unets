import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
T="/home/claude/ext/three.js/examples/textures/"; N="/home/claude/ext/np/"
e=Image.open(N+"8k_earth_daymap.jpg").convert("RGB")
e.save("pub/earth8k.webp",quality=80,method=6); e.resize((2048,1024),3).save("pub/earth2k.webp",quality=80,method=6)
Image.open(T+"planets/earth_bump_roughness_clouds_4096.jpg").resize((4096,2048),3).save("pub/earthdata.webp",quality=72,method=6)
Image.open(T+"planets/earth_night_4096.jpg").convert("RGB").resize((2048,1024),3).save("pub/night.webp",quality=72,method=6)
# own tileable noise textures
rng=np.random.default_rng(7)
def fb(n,f0,oc,g=.5,ridge=False):
    o=np.zeros((n,n)); a=1;tot=0
    for k in range(oc):
        f=f0*2**k; r=rng.random((f,f))*2*np.pi; gx,gy=np.cos(r),np.sin(r)
        u=np.arange(n)*f/n; i=u.astype(int); fr=u-i; s=fr**3*(fr*(fr*6-15)+10)
        X,Y=np.meshgrid(fr,fr); I,J=np.meshgrid(i,i); SX,SY=np.meshgrid(s,s)
        d=lambda dx,dy: gx[(J+dy)%f,(I+dx)%f]*(X-dx)+gy[(J+dy)%f,(I+dx)%f]*(Y-dy)
        v=(d(0,0)*(1-SX)+d(1,0)*SX)*(1-SY)+(d(0,1)*(1-SX)+d(1,1)*SX)*SY
        if ridge: v=.5-abs(v)*1.6
        o+=a*v; tot+=a; a*=g
    return o/tot
def nrm(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    z=np.ones_like(h); l=np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l,dy/l,z/l],-1)
n=1024
h=fb(n,4,8,.58,True)+.35*fb(n,10,6,.6)
yy=np.arange(n)[:,None]/n; strata=np.sin((yy*14+fb(n,3,4)*1.2)*2*np.pi)*.05; h=h+strata
Image.fromarray(((nrm(h,26)*.5+.5)*255).astype("uint8")).save("pub/rockn.webp",quality=82,method=6)
g=(h-h.min())/(h.max()-h.min()); c=fb(n,3,6); c=(c-c.min())/(c.max()-c.min()); m=fb(n,16,4); m=(m-m.min())/(m.max()-m.min())
Image.fromarray((np.stack([g,c,m],-1)*255).astype("uint8")).save("pub/rock.webp",quality=82,method=6)
w=sum(fb(512,f,5,.55)*a for f,a in ((4,1),(9,.6)))
Image.fromarray(((nrm(w,16)*.5+.5)*255).astype("uint8")).save("pub/waven.webp",quality=88,method=6)
