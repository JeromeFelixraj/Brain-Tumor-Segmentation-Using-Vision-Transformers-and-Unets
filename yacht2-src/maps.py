import cv2,numpy as np
# R depth (1 near) | G moving water | B yacht, one small map per photo
HZ=dict(A=.808,B=.372,E=.757,R=.547,H=.545,T=-1)
for k,hz in HZ.items():
    z=np.load(f"ref/{k}.npz");d=z['d'].astype(np.float32);m=z['m'].astype(np.float32);im=cv2.imread(f"ref/{k}.jpg");H,W=m.shape
    yy=np.linspace(0,1,H)[:,None]*np.ones((1,W));xx=np.linspace(0,1,W)[None]*np.ones((H,1));M=np.clip((m-.25)/.5,0,1)
    if k=="T":
        m2=cv2.dilate(M,np.ones((9,9)));dep=.25+.5*cv2.GaussianBlur(cv2.dilate(M,np.ones((21,21))),(0,0),W*.03);wat=1-cv2.GaussianBlur(cv2.dilate(M,np.ones((13,13))),(0,0),4)
    elif k=="R":
        hull=np.zeros((H,W),np.float32);q=np.array([[.615,0],[.60,.33],[.57,.45],[.562,.56],[.568,1],[1,1],[1,0]])*[W,H];cv2.fillPoly(hull,[q.astype(np.int32)],1.)
        M=hull;dep=np.where(yy<hz,0,.55*(yy-hz)/(1-hz));dd=cv2.GaussianBlur(d,(0,0),8);h2=cv2.GaussianBlur(cv2.dilate(hull,np.ones((31,31))),(0,0),W*.022);dep=dep*(1-h2)+(.18+.8*np.clip((xx-.56)/.44,0,1)**.7)*h2;dep=cv2.GaussianBlur(dep,(0,0),W*.01)
        wat=np.clip((yy-hz-.01)/.03,0,1)*(1-cv2.GaussianBlur(cv2.dilate(hull,np.ones((9,9))),(0,0),4))
    else:
        sea=(np.clip(yy-hz,0,1)/(1-hz))**.8
        if k in"AHB":
            bx=np.where(M.max(0)>.5)[0];t=np.clip((xx*W-bx[0])/(bx[-1]-bx[0]),0,1)
            by=np.where(M.max(1)>.5)[0][-1]/H;base=((by-hz)/(1-hz))**.8
            yd={'A':base+.04+.05*t,'H':base+.03+.03*t}.get(k)
            if k=="B":yd=np.clip(cv2.GaussianBlur(d,(0,0),10)*.62+.16,0,1)*0+(.60-.42*t)
            r=int(W*.03)|1;g=cv2.dilate(M,cv2.getStructuringElement(2,(r,r)));g=cv2.GaussianBlur(g,(0,0),W*.027);g=np.clip(g*1.25,0,1);dep=sea*(1-g)+yd*g;dep=cv2.GaussianBlur(dep,(0,0),W*.012)
            if k=="H":hill=(yy<hz)&(d>.05);pass
        else:
            dd=cv2.GaussianBlur(cv2.bilateralFilter(d,9,.1,9),(0,0),3);s0=np.zeros((H,W),np.float32);cv2.fillPoly(s0,[(np.array([[.29,0],[.29,.55],[.345,.72],[.365,.83],[.60,.875],[1,1],[1,0]])*[W,H]).astype(np.int32)],1.);g=cv2.GaussianBlur(s0,(0,0),W*.03);dep=sea*.8*(1-g)+(.30+.28*xx)*g;dep=cv2.GaussianBlur(dep,(0,0),W*.012)
        solid=cv2.dilate(M,np.ones((7,7)))
        if k=="E":
            s=np.zeros((H,W),np.float32);q=np.array([[.29,0],[.29,.55],[.345,.72],[.365,.83],[.60,.875],[.72,.93],[.80,1],[1,1],[1,0]])*[W,H];cv2.fillPoly(s,[q.astype(np.int32)],1.);solid=np.maximum(solid*(xx>.28),s)
        if k=="A":solid=np.maximum(solid,((xx<.085)&(yy<.86)&(yy>.78)).astype(np.float32))
        wat=np.clip((yy-hz-.004)/.02,0,1)*(1-np.clip(cv2.GaussianBlur(solid,(0,0),2.5)*1.3,0,1))
    o=np.stack([M,wat,dep],-1);o=cv2.resize((np.clip(o,0,1)*255).astype(np.uint8),((W,H) if k=='A' else (720,round(720*H/W))) if W>H else (480,round(480*H/W)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f"pub/map{k}.webp",o,[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(f"ref/map{k}.jpg",o)
