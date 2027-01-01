import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const {max,min,pow,abs,PI,sin,cos,sqrt}=Math, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const tex=(w,h,f,rep=true,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

const teakTex=()=>tex(512,512,(g,w,h)=>{const n=8;for(let i=0;i<n;i++){const x=i*w/n;const l=54+rnd()*9;g.fillStyle=`hsl(${29+rnd()*5},${34+rnd()*10}%,${l}%)`;g.fillRect(x,0,w/n,h);for(let k=0;k<70;k++){g.fillStyle=`hsla(${24+rnd()*8},38%,${30+rnd()*35}%,.13)`;g.fillRect(x+rnd()*w/n,rnd()*h,1+rnd()*1.5,60+rnd()*300)}
 g.fillStyle='#2b2521';g.fillRect(x,0,5,h);g.fillRect(x,(i*173)%h,w/n,4)}});
// night rooms seen through the glass: warm pools of light, curtains, dark gaps
const roomsTex=()=>tex(1024,128,(g,w,h)=>{g.fillStyle='#1a0f06';g.fillRect(0,0,w,h);for(let i=0;i<16;i++){const x=i*64,b=.35+rnd()*.65;const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,`rgba(255,${196+rnd()*20|0},128,${b})`);r.addColorStop(.55,`rgba(255,170,90,${b*.5})`);r.addColorStop(1,`rgba(120,60,20,${b*.35})`);g.fillStyle=r;g.fillRect(x+2,0,60,h);
 for(let k=0;k<2;k++){const q=g.createRadialGradient(x+14+k*34,18,1,x+14+k*34,18,26);q.addColorStop(0,'rgba(255,240,205,.95)');q.addColorStop(1,'rgba(255,200,130,0)');g.fillStyle=q;g.fillRect(x,0,64,h)}
 if(rnd()>.5){g.fillStyle=`rgba(40,22,12,.55)`;g.fillRect(x+rnd()*30,60+rnd()*20,20+rnd()*14,60)}}});

export function materials(){
 const P=(c,o)=>new T.MeshPhysicalMaterial({color:c,...o}), S=(c,o)=>new T.MeshStandardMaterial({color:c,...o});
 const teak=teakTex(), rooms=roomsTex();
 const m={
  white:P(0xf3f5f5,{roughness:.32,clearcoat:1,clearcoatRoughness:.04,side:T.DoubleSide}),
  glass:P(0x05080b,{roughness:.03,metalness:.0,ior:1.9,clearcoat:1,clearcoatRoughness:0,emissiveMap:rooms,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide}),
  teak:S(0xffffff,{map:teak,roughness:.72,side:T.DoubleSide}),
  steel:S(0xdfe5e8,{metalness:1,roughness:.16}),
  clear:P(0xbfe0e4,{transparent:true,opacity:.16,roughness:.02,side:T.DoubleSide,depthWrite:false}),
  cushion:S(0xf1ede4,{roughness:.95}), cushion2:S(0x2f6f80,{roughness:.95}), dark:S(0x15191c,{roughness:.5,metalness:.3}),
  pool:P(0x2fb7bd,{roughness:.05,clearcoat:1,emissive:0x1fa6b0,emissiveIntensity:.12}),
  warm:S(0x4a3a2b,{roughness:.8,emissive:0xffb066,emissiveIntensity:0}), led:S(0xfff1da,{emissive:0xffc88a,emissiveIntensity:0}),
  fabric:S(0xfafaf7,{roughness:.9,side:T.DoubleSide})};
 m.night=v=>{m.glass.emissiveIntensity=v*1.5;m.warm.emissiveIntensity=v*1.3;m.led.emissiveIntensity=v*7;m.pool.emissiveIntensity=.12+v*2.2};
 return m}

const hullMat=(c,boot)=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:.24,clearcoat:1,clearcoatRoughness:.03,side:T.DoubleSide});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vHy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHy=position.y;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHy;').replace('#include <color_fragment>',`#include <color_fragment>
  float aw=fwidth(vHy);diffuseColor.rgb=mix(vec3(${boot}),diffuseColor.rgb,smoothstep(.52-aw,.52+aw,vHy));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86),(smoothstep(.34-aw,.34+aw,vHy)-smoothstep(.44-aw,.44+aw,vHy)));`)};return m};

// everything is modelled at 62 m and scaled for the other yachts
const L=62,HB=5.9;
const sheer=t=>3.15+2.75*ss(.25,.37,t)+1.5*pow(max(0,(t-.37)/.63),1.7);
const Bd=t=>HB*(t<.35?lerp(.93,1,ss(0,.35,t)):pow(max(0,1-pow((t-.35)/.65,2.7)),.78));
const Bw=t=>HB*(t<.3?lerp(.9,.965,ss(0,.3,t)):.965*pow(max(0,1-pow((t-.3)/.7,1.75)),1.05));
const KEEL=-1.9;
function hp(t,v,out){const S=sheer(t),y=KEEL+(S-KEEL)*v,k=pow(max(0,(y+.3)/(S+.3)),1.25);let b=y<-.3?Bw(t)*sqrt(max(0,1-pow((-.3-y)/1.75,2))):lerp(Bw(t),Bd(t),k);
 const x=-L/2+L*t-(1-v)*3.1*pow(t,9)+ (1-v)*-.9*pow(1-t,30);return out.set(x,y,b)}
const halfAt=(x,y)=>{const t=max(0,min(1,(x+L/2)/L)),S=sheer(t),k=pow(max(0,(y+.3)/(S+.3)),1.25);return lerp(Bw(t),Bd(t),min(1,k))};

function grid(nu,nv,f,flip){const p=[],uv=[],ix=[],v=new T.Vector3(),u2=[0,0];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv,v,u2);p.push(v.x,v.y,v.z);uv.push(...(q||[i/nu,j/nv]))}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}

export function yacht({scale=1,hull=0xf3f5f5,boot='.02,.03,.05',upper=2,name='MERIDIANA',mats,lite=false}){
 const B={};const add=(k,g,m)=>{if(m)g.applyMatrix4(m);if(g.index)g=g.toNonIndexed();for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));(B[k]??=[]).push(g)};
 const M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 const box=(k,x,y,z,w,h,d,r=.08,ry=0,rz=0)=>add(k,new RoundedBoxGeometry(w,h,d,2,min(r,w/2.01,h/2.01,d/2.01)),M(x,y,z,0,ry,rz));
 const cyl=(k,x,y,z,r0,r1,h,n=16,rx=0,rz=0)=>add(k,new T.CylinderGeometry(r0,r1,h,n),M(x,y,z,rx,0,rz));
 const tube=(k,pts,r=.035,closed=false)=>{const c=new T.CatmullRomCurve3(pts,closed,'centripetal');add(k,new T.TubeGeometry(c,pts.length*2,r,6,closed))};
 const q=new T.Vector3();
 // hull
 for(const s of[1,-1])add('hull',grid(120,30,(u,v,o)=>{hp(1-pow(1-u,1.35),v,o);o.z*=s},s<0));
 add('hull',grid(16,14,(u,v,o)=>{hp(0,v,o);const b=o.z;o.z=(u*2-1)*b},true));
 // sheer cap rail
 for(const s of[1,-1]){const pts=[];for(let i=0;i<=60;i++){hp(i/60,1,q);pts.push(new T.Vector3(q.x,q.y+.03,q.z*s))}tube('white',pts,.1)}
 // recessed hull windows, sitting just proud of the plating
 const strip=(t0,t1,y0,y1,n=40)=>{for(const s of[1,-1])add('glass',grid(n,4,(u,v,o)=>{const t=lerp(t0,t1,u),e=pow(abs(u*2-1),n*.9),c=(y0+y1)/2,hh=(y1-y0)/2*(1-e*.9),y=c+(v*2-1)*hh;const S=sheer(t);hp(t,(y-KEEL)/(S-KEEL),o);o.z=(o.z+.03)*s;return[(t-t0)*L/16,v]},s<0))};
 strip(.40,.50,3.25,4.35);strip(.515,.60,3.3,4.4);strip(.615,.70,3.4,4.5);strip(.715,.765,3.55,4.55);
 for(let i=0;i<7;i++)strip(.3+i*.055,.3+i*.055+.018,1.55,2.1,10);
 // boarding door seam & anchor pocket
 for(const s of[1,-1]){const t=.9;hp(t,.62,q);box('steel',q.x,q.y,(q.z+.02)*s,1.1,.9,.1,.05,-.32*s)}
 // deck at height y between x0..x1 inside the hull
 const deckIn=(y,x0,x1,inset=.18)=>add('teak',grid(40,8,(u,v,o)=>{const x=lerp(x0,x1,u),b=max(.02,halfAt(x,y)-inset);o.set(x,y,(v*2-1)*b);return[o.z/1.1,x/1.6]},true));
 deckIn(2.45,-30.9,-13);deckIn(5.15,-13.2,30.2);
 add('white',grid(20,6,(u,v,o)=>{o.set(-13.1,lerp(2.45,5.2,v),(u*2-1)*(halfAt(-13.1,4)-.15))}));
 // swim platform & open beach club
 box('white',-33.1,.62,0,4.6,.34,10.4,.16);add('teak',new T.PlaneGeometry(4.2,9.9),M(-33.1,.8,0,-PI/2));
 box('warm',-31.15,1.62,0,.12,1.45,6.6,.04);box('led',-31.2,2.3,0,.08,.05,6.4,.02);box('dark',-31.28,1.02,-1.9,.5,.5,2.1,.08);box('cushion',-31.35,1.2,1.9,.8,.5,2.4,.14);
 for(const s of[1,-1]){for(let i=0;i<6;i++)box('teak',-31.0-i*.34,2.3-i*.27,4.35*s,.36,.08,1.25,.02);box('white',-31.9,1.5,5.05*s,2.4,1.5,.16,.07,0,.0)}
 cyl('steel',-35.3,.95,4.2,.03,.03,1.1,8);cyl('steel',-35.3,.95,3.6,.03,.03,1.1,8);box('steel',-35.3,1.48,3.9,.06,.06,.66,.02);
 // plan outline of a deckhouse / slab: straight aft, superellipse nose
 const half=(x,x0,x1,xn,w,n=2.3)=>x<=xn?w*min(1,.92+.08*ss(x0,x0+3,x)):w*pow(max(0,1-pow((x-xn)/(x1-xn),n)),1/n);
 const outline=(a,o)=>{ // a 0..1 round from aft-port, along port, nose, starboard
  const{x0,x1,xn,w,n}=o,s=a<.5?-1:1,u=a<.5?a*2:2-a*2;const e=u<.55?lerp(x0,xn,u/.55):xn+(x1-xn)*sin((u-.55)/.45*PI/2);return[e,s*half(e,x0,x1,xn,w,n)]};
 const wall=(k,o,y0,y1,d0=0,d1=0,r0=0,r1=0,seg=110)=>add(k,grid(seg,6,(u,v,p)=>{const d=lerp(d0,d1,v),r=lerp(r0,r1,v),[x,z]=outline(u,{...o,w:o.w+d,x1:o.x1+d+r,x0:o.x0-d});p.set(x,lerp(y0,y1,v),z);return[u*6,v]},true));
 const aft=(k,o,y0,y1,d=0)=>add(k,grid(10,4,(u,v,p)=>{const[,z]=outline(0,{...o,w:o.w+d});p.set(o.x0-d,lerp(y0,y1,v),(u*2-1)*abs(z));return[u*1.4,v]},true));
 const slab=(o,y,h=.34,top='white')=>{const R=h/2;add('white',grid(120,10,(u,v,p)=>{const a=(v-.5)*PI,d=cos(a)*R,[x,z]=outline(u,{...o,w:o.w+d,x1:o.x1+d});p.set(x,y+R+sin(a)*R,z);}, true));
  add('white',grid(10,8,(u,v,p)=>{const a=(v-.5)*PI;p.set(o.x0-cos(a)*R,y+R+sin(a)*R,(u*2-1)*(half(o.x0,o.x0,o.x1,o.xn,o.w,o.n)+cos(a)*R*.9))},true));
  for(const[k,yy,fl]of[[top,y+h+.004,true],['white',y,false]])add(k,grid(70,6,(u,v,p)=>{const x=u<.55?lerp(o.x0,o.xn,u/.55):o.xn+(o.x1-o.xn)*sin((u-.55)/.45*PI/2);p.set(x,yy,(v*2-1)*half(x,o.x0,o.x1,o.xn,o.w,o.n));return[p.z/1.1,x/1.6]},fl));
  add('led',grid(100,1,(u,v,p)=>{const[x,z]=outline(u,{...o,w:o.w-.22,x1:o.x1-.25});p.set(x,y-.015+v*.001,z*(1-v*.012));},true))};
 const house=(o,y0,y1,{rake=-1.6,sill=.55,head=.3}={})=>{wall('white',o,y0,y1,0,-.18,0,rake);const f=(y)=>(y-y0)/(y1-y0),a=y0+sill,b=y1-head;
  wall('glass',o,a,b,lerp(0,-.18,f(a))+.035,lerp(0,-.18,f(b))+.035,lerp(0,rake,f(a)),lerp(0,rake,f(b)));aft('white',o,y0,y1);aft('glass',o,y0+.08,y1-.25,.04);
  // mullions
  for(let i=1;i<26;i++){const u=i/26;const p0=[],[x,z]=outline(u,{...o,w:o.w+.05,x1:o.x1+.05+rake*f(a)}),[X,Z]=outline(u,{...o,w:o.w-.11,x1:o.x1-.1+rake*f(b)});tube('dark',[new T.Vector3(x,a,z),new T.Vector3(X,b,Z)],.022)}};
 const rail=(o,y,from=0,to=1,gl=true,h=1.0)=>{const n=46,pts=[];for(let i=0;i<=n;i++){const u=lerp(from,to,i/n),[x,z]=outline(u,{...o,w:o.w-.16,x1:o.x1-.16});pts.push(new T.Vector3(x,y+h,z))}
  tube('steel',pts,.032);for(let i=0;i<=n;i+=2)cyl('steel',pts[i].x,y+h/2,pts[i].z,.018,.018,h,6);
  if(gl)add('clear',grid(n,1,(u,v,p)=>{const a=pts[Math.round(u*n)];p.set(a.x,y+.1+v*(h-.18),a.z)}))};
 const railAft=(o,y,h=1)=>{const w=abs(outline(0,o)[1])-.16,x=o.x0+.12;tube('steel',[new T.Vector3(x,y+h,-w),new T.Vector3(x,y+h,0),new T.Vector3(x,y+h,w)],.032);for(let i=0;i<=6;i++)cyl('steel',x,y+h/2,lerp(-w,w,i/6),.018,.018,h,6);add('clear',new T.PlaneGeometry(w*2,h-.2),M(x,y+h/2+.02,0,0,PI/2))};
 // main deck saloon (aft part steps down with the sheer)
 const A={x0:-16.5,x1:17,xn:8,w:4.75,n:2.4};
 wall('white',{...A,x1:8.5,xn:4},2.45,5.2);aft('glass',A,2.55,5.0,.05);wall('glass',{...A,x1:-9,xn:-11.5},3.0,4.9,.05,.05);
 house(A,5.15,7.7,{rake:-1.2,sill:.5});
 // upper deck
 const U={x0:-24.5,x1:17.6,xn:7,w:5.55,n:2.5};slab(U,7.7,.36,'teak');rail(U,8.06,0,.31);rail(U,8.06,.69,1);railAft(U,8.06);
 const UH={x0:-11,x1:13.6,xn:5,w:4.3,n:2.3};house(UH,8.06,10.55,{rake:-2.3,sill:.62});
 let topY=10.55;
 // sun deck
 const D={x0:-18.5,x1:12.2,xn:3.5,w:5.0,n:2.4};slab(D,10.55,.34,'teak');rail(D,10.89,0,.36);rail(D,10.89,.64,1);railAft(D,10.89);topY=10.89;
 if(upper>1){const DH={x0:-3.5,x1:5.8,xn:2,w:2.9,n:2.2};house(DH,10.89,13.0,{rake:-1.6,sill:.7,head:.25});const H={x0:-10.5,x1:6.4,xn:1.5,w:3.9,n:2.6};slab(H,13.0,.26);for(const s of[1,-1]){const g=new RoundedBoxGeometry(1.5,2.3,.16,2,.06);add('white',g,M(-8.6,12,3.3*s,0,0,-.35))}topY=13.26}
 // mast, domes, radar
 const mx=-3.2;box('white',mx,topY+1.25,0,1.5,2.6,.5,.2,0,-.28);box('white',mx-.5,topY+1.5,0,.7,.16,4.6,.07);box('white',mx-.8,topY+2.55,0,1.6,.16,1.6,.07);
 for(const[x,y,z,r]of[[mx-.5,1.95,2.05,.52],[mx-.5,1.95,-2.05,.52],[mx-.9,3.05,0,.38]]){add('white',new T.SphereGeometry(r,28,20),M(x,topY+y+r*.35,z));cyl('white',x,topY+y-r*.5,z,r*.75,r*.6,r*.7,20)}
 box('white',mx+.35,topY+2.75,0,.24,.14,2.3,.06);for(const z of[.5,-.5,.9])cyl('steel',mx-1.3,topY+4.1,z,.012,.02,3.1,6);
 // sun deck: pool, loungers, bar, parasol
 const sy=10.9;const px=upper>1?8.2:-1;add('white',new T.CylinderGeometry(1.75,1.85,.75,40),M(px,sy+.37,0));add('pool',new T.CircleGeometry(1.5,40),M(px,sy+.76,0,-PI/2));add('steel',new T.TorusGeometry(1.56,.05,8,48),M(px,sy+.77,0,-PI/2));
 const lounger=(x,y,z,ry=0,k='cushion')=>{const m=M(x,y,z,0,ry,0);const part=(w,h,d,dx,dy,rz,kk)=>{const g=new RoundedBoxGeometry(w,h,d,2,.06);g.applyMatrix4(M(dx,dy,0,0,0,rz));add(kk,g,m.clone())};part(1.95,.14,.78,0,.2,0,'white');part(1.35,.16,.72,.3,.35,0,k);part(.75,.15,.72,-.62,.5,-.62,k);part(.3,.12,.5,-.82,.78,-.62,'cushion2')};
 for(const x of[-16.6,-14.1])for(const z of[-3.2,-1.1,1.1,3.2])lounger(x,sy,z);
 const sofa=(x,y,z,w,ry=0)=>{const m=M(x,y,z,0,ry,0);const p=(a,b,c,dx,dy,dz,k,r=.12)=>{const g=new RoundedBoxGeometry(a,b,c,2,r);g.translate(dx,dy,dz);add(k,g,m.clone())};p(w,.34,.95,0,.2,0,'white',.05);p(w-.06,.24,.9,0,.48,.0,'cushion');p(w-.06,.55,.24,0,.78,-.38,'cushion');for(const s of[-1,1])p(.46,.4,.16,s*(w/2-.4),.8,-.2,'cushion2',.07)};
 const table=(x,y,z,r,h=.7)=>{cyl('teak',x,y+h,z,r,r,.07,40);cyl('steel',x,y+h/2,z,.07,.14,h,12)};
 sofa(-8.6,sy,2.3,3.2,PI);sofa(-8.6,sy,-2.3,3.2,0);table(-8.6,sy,0,.8,.45);
 // upper aft deck: dining
 const uy=8.07;box('teak',-17.4,uy+.74,0,4.6,.09,1.5,.04);for(const x of[-18.7,-16.1])cyl('steel',x,uy+.36,0,.08,.16,.72,12);for(let i=0;i<5;i++)for(const s of[1,-1]){const x=-19.2+i*.9;box('cushion',x,uy+.46,1.25*s,.56,.12,.54,.05);box('cushion',x,uy+.76,1.5*s,.56,.5,.1,.045);for(const d of[-.2,.2])cyl('steel',x+d,uy+.2,1.25*s,.015,.015,.4,5)}
 sofa(-22.6,uy,0,5,PI/2);
 // main aft deck: lounge & pool
 const my=2.46;box('white',-24.6,my+.28,0,4.4,.56,3.3,.1);add('pool',new T.PlaneGeometry(3.9,2.8),M(-24.6,my+.575,0,-PI/2));sofa(-18.4,my,2.9,3.4,PI);sofa(-18.4,my,-2.9,3.4,0);table(-18.4,my,0,.9,.45);for(const z of[-3.7,3.7])lounger(-25,my,z);for(const z of[-1.3,1.3])lounger(-28.9,my,z*1.2);
 // foredeck: sunpads, sofa, helipad ring, windlass
 const fy=5.17;box('cushion',19.9,fy+.34,0,2.9,.5,4.0,.2);box('cushion',18.5,fy+.72,0,.5,.55,4.0,.18);for(const z of[-1.2,0,1.2])box('cushion2',18.95,fy+.78,z,.2,.36,.6,.07);
 for(const s of[1,-1]){cyl('steel',27.6,fy+.3,.55*s,.22,.28,.6,18);box('steel',28.6,fy+.06,.55*s,2.2,.05,.1,.02);cyl('steel',26.3,fy+.16,1.5*s,.1,.12,.32,12)}
 {const pts=[];for(const s of[-1,1]){const r=[];for(let i=0;i<=26;i++){hp(lerp(.72,.995,i/26),1,q);r.push(new T.Vector3(q.x-.05,q.y+.62,max(.02,q.z-.05)*s))}tube('steel',r,.03);r.forEach((p,i)=>i%2||cyl('steel',p.x,p.y-.31,p.z,.016,.016,.62,6))}}
 // flag staff & ensign
 cyl('steel',-31.1,4.05,0,.025,.03,2.3,8);
 add('fabric',grid(16,6,(u,v,p)=>p.set(-31.15-u*1.6,4.25+v*.85-u*u*.12,sin(u*6)*.11*u)));
 // anchor chain
 {const pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push(new T.Vector3(29.5+u*6,3.6-u*4.6-sin(u*PI)*.35,1.0))}tube('dark',pts,.045)}
 // name on the transom and bow
 const g=new T.Group(),lab=tex(1024,160,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle=hull>0x888888?'#1b2a33':'#e9eef0';c.font='500 104px "Ysabeau",sans-serif';c.letterSpacing='30px';c.textAlign='center';c.textBaseline='middle';c.fillText(name,w/2+14,h/2)},false);
 const lm=new T.MeshStandardMaterial({map:lab,transparent:true,roughness:.3,metalness:.4,polygonOffset:true,polygonOffsetFactor:-3});
 for(const s of[1,-1]){const geo=grid(24,2,(u,v,o)=>{const t=s>0?lerp(.80,.88,u):lerp(.88,.80,u),y=4.95+v*.75;hp(t,(y-KEEL)/(sheer(t)-KEEL),o);o.z=(o.z+.05)*s},false);const me=new T.Mesh(geo,lm);g.add(me)}
 const hm=hullMat(hull,boot);let tris=0;
 for(const k in B){const geo=mergeGeometries(B[k],false);tris+=geo.attributes.position.count/3;const me=new T.Mesh(geo,k==='hull'?hm:mats[k]);me.castShadow=k!=='clear'&&k!=='glass'&&k!=='led';me.receiveShadow=true;me.name=k;if(k==='clear')me.renderOrder=5;g.add(me)}
 g.scale.setScalar(scale);g.userData={tris,scale,L:L*scale};return g}

export function tender(mats){const g=new T.Group(),K=(u)=>1.15*pow(max(0,1-pow(max(0,(u-.3)/.7),2.4)),.7);
 const h=grid(40,10,(u,v,o)=>{const a=(v*2-1)*PI/2,b=K(u);o.set(-3.6+7.4*u,-.25+.95*(1-cos(a))*(.9+.35*u),sin(a)*b)},true);
 const A=(geo,m)=>{const e=new T.Mesh(geo,mats[m]);e.castShadow=true;g.add(e);return e};A(h,'white');
 const d=grid(30,4,(u,v,o)=>{o.set(-3.5+6.6*u,.35,(v*2-1)*K(u*.92)*.9);return[o.z,o.x/1.6]},true);A(d,'teak');
 A(new RoundedBoxGeometry(1.2,.5,1.5,2,.1),'cushion').position.set(-2.4,.6,0);A(new RoundedBoxGeometry(.9,.7,1,2,.1),'dark').position.set(-.2,.7,0);const w=A(new T.PlaneGeometry(1.1,.5),'glass');w.position.set(.35,1.2,0);w.rotation.set(0,PI/2,0);return g}
