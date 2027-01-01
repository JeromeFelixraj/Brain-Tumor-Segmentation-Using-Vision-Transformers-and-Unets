import * as T from 'three';
import {Sky} from 'three/examples/jsm/objects/Sky.js';
const {max,min,pow,abs,PI,sin,cos,sqrt,floor}=Math,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
const noise=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)*2-1};
const fbm=(x,y,o=5,g=.5)=>{let a=1,s=0,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y);t+=a;a*=g;const X=x*1.62-y*1.18+5.3;y=x*1.18+y*1.62+1.7;x=X}return s/t};
const ridge=(x,y,o=5)=>{let a=1,s=0,t=0;for(let i=0;i<o;i++){s+=a*(1-abs(noise(x,y))*2);t+=a;a*=.5;const X=x*1.7-y*1.1+2.1;y=x*1.1+y*1.7+8.7;x=X}return s/t};

const shore=x=>-165-90*ss(40,-900,x)+430*ss(170,640,x)+120*ss(700,1600,x)-260*ss(1700,3200,x)+(abs(x)>300?fbm(x/700,3.3,3)*170*ss(300,900,abs(x)):0);
export const inland=(x,z)=>shore(x)-z+fbm(x/95,z/95,4)*26+fbm(x/22,z/22,3)*5;
const stack=(x,z,cx,cz,r,h)=>{const d=sqrt((x-cx)**2+(z-cz)**2)+fbm(x/16,z/16,4)*9;const e=max(0,1-pow(max(0,d)/r,1.7));return h*pow(e,.72)*(.9+.45*fbm(x/11,z/11,4))};
export function height(x,z){const d=inland(x,z);let h;
 if(d<=0){const q=-d;h=-(.35+q*.075*ss(0,20,q)+1.5*ss(0,40,q)+5*ss(20,170,q)+34*ss(190,700,q)+40*ss(700,2200,q))+fbm(x/40,z/40,3)*min(1.5,q*.03)}
 else{const bay=Math.exp(-pow((x-70)/135,2)),cl=(1-.93*bay)*(34+22*fbm(x/260,z/260,3));const rg=ridge(x/520,z/520,6),mt=ss(40,1500,d);
  h=.25+cl*ss(0,26,d)*(.8+.35*fbm(x/30,z/18,4))+d*(.30+.12*fbm(x/300,z/300,2))*ss(18,200,d)+mt*(330+330*rg)+ss(20,300,d)*fbm(x/70,z/70,5)*26*(1-.5*bay);if(d<16)h=min(h,.25+d*(.09+(1-bay)*3.2))}
 const s=max(stack(x,z,-285,95,30,68),stack(x,z,-352,52,21,40),stack(x,z,-322,150,13,19));if(s>0)h=max(h,s-3);return h}

const CENT=[0,-200],EXT=3200;
export const STATES=[ // noon, golden, sunset, dusk
 {el:46,az:128,sun:[1,.955,.89],I:6.2,ex:.62,ray:1,mie:.0035,night:0,fog:[.52,.68,.86],fd:.00010,env:.42,cov:.34},
 {el:13,az:236,sun:[1,.72,.43],I:6,ex:.98,ray:1.5,mie:.005,night:.12,fog:[.80,.66,.54],fd:.00015,env:.42,cov:.4},
 {el:3.2,az:262,sun:[1,.46,.2],I:3.9,ex:1.1,ray:2.2,mie:.006,night:.6,fog:[.62,.38,.30],fd:.00020,env:.6,cov:.45},
 {el:-.6,az:272,sun:[.35,.5,.9],I:.5,ex:1.55,ray:2.4,mie:.004,night:1,fog:[.09,.12,.20],fd:.00024,env:.9,cov:.35}];
const mixS=t=>{t=max(0,min(STATES.length-1.0001,t));const i=floor(t),f=t-i,a=STATES[i],b=STATES[i+1],o={};for(const k in a)o[k]=Array.isArray(a[k])?a[k].map((v,j)=>lerp(v,b[k][j],f)):lerp(a[k],b[k],f);return o};

const OCEAN_V=`uniform float time;uniform mat4 texM;uniform vec2 off;varying vec4 vM;varying vec3 vW;varying float vCrest;
vec3 wv(vec2 p,vec2 d,float l,float a,float s){float k=6.28318/l,f=k*dot(d,p)+time*sqrt(9.8*k)*s;return vec3(-d.x*a*sin(f),a*cos(f),-d.y*a*sin(f));}
void main(){vec3 p=position;p.xz+=off;float r=length(position.xz),f=1.-smoothstep(260.,900.,r);vec3 o=vec3(0);
 if(f>0.){o+=wv(p.xz,normalize(vec2(.8,.6)),31.,.17,1.);o+=wv(p.xz,normalize(vec2(.3,.95)),17.,.10,1.);o+=wv(p.xz,normalize(vec2(-.55,.84)),9.3,.05,1.);o+=wv(p.xz,normalize(vec2(.96,-.2)),5.1,.025,1.);}
 o*=f;vCrest=o.y;p+=o;vW=p;vM=texM*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const OCEAN_F=`uniform sampler2D refl,nrm,hgt;uniform vec3 sunDir,sunCol,fogC,fogS,amb;uniform float time,night,fogD,hasRefl;uniform vec4 area;uniform vec3 glow[3];varying vec4 vM;varying vec3 vW;varying float vCrest;
vec2 N(vec2 u){return texture2D(nrm,u).xy*2.-1.;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 E=cameraPosition-vW;float D=length(E);vec3 V=E/D;vec2 p=vW.xz;float t=time;
 float a=1./(1.+D*.011),b=1./(1.+D*.0022);
 vec2 n=(N(p*.37+vec2(t*.05,t*.031))+N(p*.29-vec2(t*.043,-t*.02)))*.055*a+(N(p*.071+vec2(t*.017,-t*.012))+N(p*.053+vec2(-t*.011,t*.015)))*.085*b+(N(p*.0113+vec2(t*.003))+N(p*.0031-vec2(t*.0011)))*.045;
 float gust=.55+.9*texture2D(nrm,p*.0009+t*.0004).x;n*=gust;
 vec3 nn=normalize(vec3(n.x,1.,n.y));float nv=max(dot(nn,V),.02);
 float F=.02+.98*pow(1.-nv,5.);F=min(F,.02+.98*pow(1.-max(nv,.12),5.)+.25*smoothstep(.12,0.,nv));
 vec2 ru=vM.xy/vM.w;vec2 vr=vec2(viewMatrix[0][0],viewMatrix[2][0]);vec2 tilt=vec2(n.x*vr.x+n.y*vr.y,n.y*vr.x-n.x*vr.y);
 ru+=vec2(-tilt.x*.55,abs(tilt.y)*-.6)*min(1.,.16+14./D);
 vec3 R=textureLod(refl,ru,0.5+1.7*smoothstep(15.,160.,D)).rgb*.5+textureLod(refl,ru+tilt*.05,2.6).rgb*.5;R=min(R,vec3(14.));
 vec2 hu=(p-area.xy)/area.z+.5;float h=-60.;if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.)h=mix(-60.,texture2D(hgt,hu).r,smoothstep(0.,.05,min(min(hu.x,1.-hu.x),min(hu.y,1.-hu.y))));
 float d=max(0.,-h+vCrest*.5);float path=d*(1.+.55/max(V.y,.25));
 float ca=pow(1.-abs(N(p*.16+t*.03).x+N(p*.19-t*.027).y)*.9,6.)*exp(-d*.22);
 vec3 bed=mix(vec3(.50,.44,.33),vec3(.17,.20,.16),smoothstep(.1,.5,N(p*.012).x+N(p*.004).y*.6)*smoothstep(1.,4.,d))*(1.+ca*1.3);
 vec3 T=exp(-path*vec3(.36,.050,.046));float sl=max(sunDir.y,0.);vec3 L=sunCol*sl*.32+amb;
 vec3 scat=mix(vec3(.006,.235,.262),vec3(.0015,.040,.105),smoothstep(3.,26.,d));
 vec3 body=bed*T*L+scat*(1.-T)*L*1.15;body+=vec3(.01,.12,.11)*max(0.,vCrest)*L*1.4*b;
 vec3 H=normalize(V+sunDir);float sh=mix(900.,120.,clamp(D/1500.,0.,1.));float sp=pow(max(dot(nn,H),0.),sh)*(sh+8.)*.04;float fh=.02+.98*pow(1.-max(dot(V,H),0.),5.);
 float vis=smoothstep(-.02,.05,sunDir.y);vec3 spec=min(sunCol*sp*fh*2.6*vis,vec3(26.));
 vec3 c=mix(body,R,F)+spec;
 float fo=smoothstep(1.5,0.,d)*step(h,.6);float fn=texture2D(nrm,p*.11+t*.02).x*texture2D(nrm,p*.27-t*.015).y*3.2;float wash=.5+.5*sin(d*5.2+t*.9+fn*2.);
 c=mix(c,vec3(.92)*L*1.15,clamp(fo*(.35+wash*.8)*smoothstep(.35,1.1,fn+fo*.55),0.,.92));
 for(int i=0;i<3;i++){float q=length(p-glow[i].xy);c+=vec3(.02,.62,.66)*exp(-q*q/(glow[i].z*glow[i].z))*night*(1.-F)*(1.1+.5*ca+n.x*3.);}
 float fg=1.-exp(-pow(D*fogD,1.35));vec3 fc=mix(fogC,fogS,pow(max(dot(-normalize(V.xz),normalize(sunDir.xz)),0.),4.));c=mix(c,fc,fg*.96);gl_FragColor=vec4(c,1.);}`;

export function makeBay(R,tx,Q){
 const S=new T.Scene();S.fog=new T.FogExp2(0xffffff,.0002);
 const sky=new Sky();sky.scale.setScalar(30000);S.add(sky);const su=sky.material.uniforms;su.cloudScale.value=.00022;su.cloudDensity.value=.5;
 const skyS=new T.Scene(),sky2=new Sky();sky2.scale.setScalar(1000);skyS.add(sky2);const su2=sky2.material.uniforms;su2.showSunDisc.value=0;su2.cloudScale.value=.00022;
 const gnd=new T.Mesh(new T.CircleGeometry(900,40),new T.MeshBasicMaterial({color:0x2b5568}));gnd.rotation.x=-PI/2;gnd.position.y=-3;skyS.add(gnd);
 const pm=new T.PMREMGenerator(R);let env=null;
 const sun=new T.DirectionalLight(0xffffff,4);sun.castShadow=true;sun.shadow.mapSize.setScalar(Q.shadow);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:10,far:500});sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;S.add(sun,sun.target);const hemi=new T.HemisphereLight(0x7fa4e0,0x24323f,0);S.add(hemi);const lamps=[[-21,7.1,0,26],[-15,10.2,0,16],[-32,2.6,0,10],[20,8.5,0,9]].map(a=>{const l=new T.PointLight(0xffb878,0,a[3],1.7);l.position.set(a[0],a[1],a[2]);S.add(l);return l});
 // terrain on a grid that is finest around the anchorage
 const n=Q.terrain,W=6500,wp=u=>{u=u*2-1;return Math.sign(u)*(abs(u)*.055+pow(abs(u),2.4)*.945)*W};
 const pos=new Float32Array((n+1)*(n+1)*3),ix=new Uint32Array(n*n*6);let k=0;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=wp(i/n)+40,z=wp(j/n)-170;pos[k++]=x;pos[k++]=height(x,z);pos[k++]=z}
 k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
 const tm=new T.MeshStandardMaterial({roughness:.95});
 tm.onBeforeCompile=s=>{s.uniforms.rk={value:tx.rock};s.uniforms.rn={value:tx.rockn};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=position;wN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 wP,wN;uniform sampler2D rk,rn;vec3 tw;
   vec3 tri(sampler2D t,float s){return texture2D(t,wP.zy*s).rgb*tw.x+texture2D(t,wP.xz*s).rgb*tw.y+texture2D(t,wP.xy*s).rgb*tw.z;}`)
  .replace('#include <color_fragment>',`vec3 nW=normalize(wN);tw=pow(abs(nW),vec3(4.));tw/=tw.x+tw.y+tw.z;
   vec3 r1=tri(rk,.021),r2=tri(rk,.11),r3=tri(rk,.0031);
   vec3 rock=mix(vec3(.16,.13,.105),vec3(.52,.465,.39),smoothstep(.2,.85,r1.r*.6+r2.r*.4));rock=mix(rock,vec3(.36,.24,.15),smoothstep(.5,.8,r3.g)*.55);rock*=.72+.5*r2.r;
   vec3 grn=mix(vec3(.030,.045,.016),vec3(.105,.112,.042),r2.b*.6+r1.b*.5);grn=mix(grn,vec3(.20,.165,.085),smoothstep(.5,.78,r3.b)*.6);
   float up=nW.y+(r1.r-.5)*.38+(r2.b-.5)*.2;float gr=smoothstep(.60,.74,up)*smoothstep(4.,11.,wP.y+r1.g*6.);
   vec3 col=mix(rock,grn,gr);float sand=smoothstep(3.4,1.6,wP.y+r1.g)*smoothstep(.8,.93,nW.y);col=mix(col,vec3(.66,.57,.43)*(.85+.3*r2.g),sand);
   col*=mix(.42,1.,smoothstep(.25,1.3,wP.y+r1.g*.9));if(wP.y<0.)col*=.6;diffuseColor.rgb=col;`)
  .replace('#include <normal_fragment_maps>',`vec3 tn=(tri(rn,.021)*2.-1.)*1.1+(tri(rn,.11)*2.-1.)*.8;tn.z=0.;vec3 pw=normalize(nW+vec3(tn.x*(tw.y+tw.z)+0.,tn.y*(tw.x+tw.z)*.8,(tn.x*tw.x+tn.y*tw.y))*(1.-.55*gr));normal=normalize((viewMatrix*vec4(pw,0.)).xyz);`)};
 const land=new T.Mesh(g,tm);land.receiveShadow=true;S.add(land);
 // height map for the water: depth, colour, surf
 const hn=512,hd=new Uint16Array(hn*hn*4);for(let j=0;j<hn;j++)for(let i=0;i<hn;i++)hd[(j*hn+i)*4]=T.DataUtils.toHalfFloat(height(CENT[0]+((i+.5)/hn-.5)*EXT,CENT[1]+((j+.5)/hn-.5)*EXT));
 const hT=new T.DataTexture(hd,hn,hn,T.RGBAFormat,T.HalfFloatType);hT.minFilter=hT.magFilter=T.LinearFilter;hT.needsUpdate=true;
 // ---- village
 const M=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),sc=new T.Vector3(),Y=new T.Vector3(0,1,0),C=new T.Color();let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const houses=[];for(let t=0;t<16000&&houses.length<Q.houses;t++){const x=-55+rnd()*330,z=shore(x)-8-pow(rnd(),1.35)*300,d=inland(x,z);if(d<11)continue;const ed=((x-95)/(150+45*noise(x/40,z/40)))**2+(d/(215+70*noise(x/55+4,z/30)))**2;if(ed>.55+rnd()*.75)continue;const h=height(x,z);if(h<2.2||h>125)continue;const s=abs(height(x+5,z)-height(x-5,z))+abs(height(x,z+5)-height(x,z-5));if(s>17)continue;if(houses.some(o=>(o[0]-x)**2+(o[2]-z)**2<58))continue;houses.push([x,h,z,6+rnd()*7,4.2+pow(rnd(),2)*7.5,5.5+rnd()*5,(rnd()-.5)*.9])}
 const hg=new T.BoxGeometry(1,1,1);hg.translate(0,.5,0);
 const nightU={value:0};
 const vm=new T.MeshStandardMaterial({roughness:.9});vm.onBeforeCompile=s=>{s.uniforms.nt=nightU;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vS,vNl;varying float vId;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vS;vNl=normal;vId=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float nt;varying vec3 vL,vS,vNl;varying float vId;float h1(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}float lit;')
  .replace('#include <color_fragment>',`#include <color_fragment>
   lit=0.;if(abs(vNl.y)<.5){vec2 w=abs(vNl.x)>.5?vec2(vL.z+vS.z*.5,vL.y):vec2(vL.x+vS.x*.5,vL.y);w.y-=3.2;vec2 c=vec2(2.9,2.9),id=floor(w/c),f=fract(w/c);float wn=step(.37,f.x)*step(f.x,.63)*step(.30,f.y)*step(f.y,.74)*step(0.,w.y);float fr=step(.33,f.x)*step(f.x,.67)*step(.26,f.y)*step(f.y,.78)*step(0.,w.y)-wn;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72,fr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.07,.08),wn*.9);diffuseColor.rgb*=.86+.14*smoothstep(3.2,5.,vL.y);lit=wn*step(.64,h1(vec3(id,vId+vNl.x)));}
   else diffuseColor.rgb*=vec3(.95,.90,.84);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.,.62,.28)*lit*nt*1.9;')};
 const hi=new T.InstancedMesh(hg,vm,houses.length),pal=[0xe2d9c8,0xe9e3d6,0xdccbb0,0xd3b091,0xc79a7f,0xd8c094,0xdcd7cb,0xe4dccb];
 const rg=new T.ConeGeometry(.74,1,4,1);rg.rotateY(PI/4);rg.translate(0,.5,0);const roofs=new T.InstancedMesh(rg,new T.MeshStandardMaterial({color:0x8a4a2e,roughness:.95}),houses.length);let rc=0;
 houses.forEach((o,i)=>{q.setFromAxisAngle(Y,o[6]);M.compose(v.set(o[0],o[1]-3.2,o[2]),q,sc.set(o[3],o[4]+3.2,o[5]));hi.setMatrixAt(i,M);hi.setColorAt(i,C.setHex(pal[floor(rnd()*pal.length)]));if(rnd()<.5){M.compose(v.set(o[0],o[1]+o[4],o[2]),q,sc.set(o[3]*1.05,1.7,o[5]*1.05));roofs.setMatrixAt(rc++,M)}});roofs.count=rc;S.add(hi,roofs);
 // ---- trees: umbrella pines, cypress, macchia
 const blob=(seg,f)=>{const b=new T.IcosahedronGeometry(1,seg);const p=b.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const nz=1+.34*noise(v.x*2.3+f,v.y*2.3+v.z*1.9)+.18*noise(v.x*6+f,v.z*6+v.y*5);v.multiplyScalar(nz);p.setXYZ(i,v.x,v.y,v.z);const s=.45+.55*ss(-.8,.9,v.y)+.25*(nz-1);c[i*3]=c[i*3+1]=c[i*3+2]=s}b.setAttribute('color',new T.BufferAttribute(c,3));b.computeVertexNormals();return b};
 const fol=(c)=>new T.MeshStandardMaterial({color:c,roughness:1,vertexColors:true});
 const kinds=[[blob(Q.leaf,1),fol(0x2c3a1a),(h)=>[3.3,1.9,3.3,6.2]],[blob(Q.leaf,7),fol(0x1d2a17),()=>[1.15,5.2,1.15,4.4]],[blob(1,3),fol(0x343d1f),()=>[2.3,1.7,2.3,.5]]],cnt=[.10,.06,.84];
 const tr=new T.InstancedMesh(new T.CylinderGeometry(.14,.24,1,5).translate(0,.5,0),new T.MeshStandardMaterial({color:0x6b5440,roughness:1}),floor(Q.trees*.16)+4);let ti=0;
 kinds.forEach(([geo,mat,f],ki)=>{const N=floor(Q.trees*cnt[ki]),im=new T.InstancedMesh(geo,mat,N);let c=0;for(let t=0;t<N*14&&c<N;t++){const x=-900+rnd()*1500,z=shore(x)-2-pow(rnd(),1.6)*620,d=inland(x,z);if(d<(ki==2?3:14))continue;const h=height(x,z);if(h<3||h>330)continue;if(noise(x/60+9,z/60)<-.15+(ki==1?.25:0))continue;const sl=abs(height(x+3,z)-height(x-3,z))+abs(height(x,z+3)-height(x,z-3));if(sl>(ki==2?10:6))continue;if(houses.some(o=>abs(o[0]-x)<o[3]*.62+(ki==2?.5:1.6)&&abs(o[2]-z)<o[5]*.62+(ki==2?.5:1.6)))continue;
   const s=.65+rnd()*.75,[a,b,cc,hh]=f();q.setFromAxisAngle(Y,rnd()*6.28);M.compose(v.set(x,h+hh*s,z),q,sc.set(a*s,b*s*(.8+rnd()*.5),cc*s));im.setMatrixAt(c,M);im.setColorAt(c,C.setHSL(.2+rnd()*.06,.0,.7+rnd()*.5));c++;if(ki==0&&ti<tr.count){M.compose(v.set(x,h-.5,z),q,sc.set(s,hh*s+.5,s));tr.setMatrixAt(ti++,M)}}im.count=c;if(ki==2)im.layers.set(1);S.add(im)});tr.count=ti;S.add(tr);
 // ---- small boats in the cove
 const sb=new T.InstancedMesh(new T.SphereGeometry(1,14,8,0,6.3,PI/2,PI/2).scale(3.2,1,1.1),new T.MeshStandardMaterial({color:0xffffff,roughness:.5}),16);for(let i=0;i<16;i++){const x=15+rnd()*170,z=shore(x)+18+rnd()*42;q.setFromAxisAngle(Y,rnd()*6);M.compose(v.set(x,.55,z),q,sc.set(1,1,1));sb.setMatrixAt(i,M);sb.setColorAt(i,C.setHex([0xffffff,0x2b6f93,0xe8e2d2,0xb8452f][i%4]))}S.add(sb);
 // ---- ocean
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const og=new T.BufferGeometry(),op=[],oi=[],A=Q.ocean,B=180;for(let i=0;i<=A;i++){const r=i==0?0:1.2*pow(28000/1.2,(i-1)/(A-1));for(let j=0;j<B;j++){const a=j/B*PI*2;op.push(r*cos(a),0,r*sin(a))}}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*B+j,b=i*B+(j+1)%B,c=a+B,d=b+B;oi.push(a,b,c,b,d,c)}og.setAttribute('position',new T.Float32BufferAttribute(op,3));og.setIndex(oi);
 const U={time:{value:0},texM:{value:new T.Matrix4()},off:{value:new T.Vector2()},refl:{value:rt.texture},nrm:{value:tx.waven},hgt:{value:hT},sunDir:{value:new T.Vector3()},sunCol:{value:new T.Color()},fogC:{value:new T.Color()},fogS:{value:new T.Color()},amb:{value:new T.Color()},night:{value:0},fogD:{value:0},hasRefl:{value:1},area:{value:new T.Vector4(CENT[0],CENT[1],EXT,0)},glow:{value:[new T.Vector3(1e5,0,1),new T.Vector3(1e5,0,1),new T.Vector3(1e5,0,1)]}};
 const sea=new T.Mesh(og,new T.ShaderMaterial({uniforms:U,vertexShader:OCEAN_V,fragmentShader:OCEAN_F,side:T.DoubleSide}));sea.frustumCulled=false;S.add(sea);
 const mc=new T.PerspectiveCamera(),pl=new T.Plane(),cp=new T.Vector4(),qq=new T.Vector4(),dir=new T.Vector3();
 function mirror(cam){mc.position.set(cam.position.x,-cam.position.y,cam.position.z);cam.getWorldDirection(dir);mc.up.set(0,1,0).applyQuaternion(cam.quaternion);mc.up.y*=-1;v.copy(mc.position).add(dir.set(dir.x,-dir.y,dir.z));mc.up.multiplyScalar(-1);mc.up.multiplyScalar(-1);mc.lookAt(v);mc.near=cam.near;mc.far=cam.far;mc.updateMatrixWorld();mc.projectionMatrix.copy(cam.projectionMatrix);
  U.texM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  pl.set(Y,.15);pl.applyMatrix4(mc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=mc.projectionMatrix,e=P.elements;qq.x=(Math.sign(cp.x)+e[8])/e[0];qq.y=(Math.sign(cp.y)+e[9])/e[5];qq.z=-1;qq.w=(1+e[10])/e[14];cp.multiplyScalar(2/cp.dot(qq));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
  sea.visible=false;const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.clear();R.render(S,mc);R.setRenderTarget(null);R.shadowMap.autoUpdate=sh;sea.visible=true}
 let last=-9;const sd3=new T.Vector3();
 // read the real horizon colour out of the sky at every hour, so sea and land fade into it without a seam
 const HZ=[],hr=new T.WebGLRenderTarget(4,4,{type:T.FloatType}),hc=new T.PerspectiveCamera(3,1,.1,5000),hb=new Float32Array(64);
 const setSky=s=>{const el=s.el*PI/180,az=s.az*PI/180;sd3.set(cos(el)*sin(az),sin(el),-cos(el)*cos(az));for(const u of[su,su2]){u.sunPosition.value.copy(sd3);u.rayleigh.value=s.ray;u.mieCoefficient.value=s.mie;u.cloudCoverage.value=s.cov}};
 const rd=(x,z)=>{hc.position.set(0,0,0);hc.lookAt(x,.035,z);hc.updateMatrixWorld();R.setRenderTarget(hr);R.render(skyS,hc);R.readRenderTargetPixels(hr,0,0,4,4,hb);R.setRenderTarget(null);let a=[0,0,0];for(let i=0;i<16;i++)for(let j=0;j<3;j++)a[j]+=hb[i*4+j]/16;return a};
 for(let i=0;i<=30;i++){const s=mixS(i/10);setSky(s);const c=su2.cloudCoverage.value;su2.cloudCoverage.value=0;const sx=sd3.x,sz=sd3.z,a=rd(-sz,sx),b=rd(sz,-sx),d=rd(-sx,-sz);HZ.push([a.map((v,j)=>(v+b[j]+d[j])/3),rd(sx*.97-sz*.24,sz*.97+sx*.24)])}
 const hz=(t,k)=>{const f=max(0,min(29.999,t*10)),i=floor(f);return HZ[i][k].map((v,j)=>lerp(v,HZ[i+1][k][j],f-i))};
 const api={scene:S,HZ,sun,sky,U,rt,nightU,state:null,tod(t){const s=api.state=mixS(t);setSky(s);s.fog=hz(t,0);U.fogS.value.setRGB(...hz(t,1));
   sun.color.setRGB(...s.sun);sun.intensity=s.I*ss(-5,1.5,s.el)+.0;U.sunDir.value.copy(sd3);U.sunCol.value.setRGB(...s.sun).multiplyScalar(s.I*ss(-5,2,s.el));U.fogC.value.setRGB(...s.fog);S.fog.color.setRGB(...s.fog);S.fog.density=s.fd;U.fogD.value=s.fd;U.night.value=nightU.value=s.night;U.amb.value.setRGB(...s.fog).multiplyScalar(.75);
   if(abs(t-last)>.035){last=t;gnd.material.color.setRGB(s.fog[0]*.25,s.fog[1]*.4,s.fog[2]*.5);const e=pm.fromScene(skyS,0,.1,2000);if(env)env.dispose();env=e;S.environment=e.texture;S.environmentIntensity=s.env}hemi.intensity=.85*pow(s.night,1.6);lamps.forEach((l,i)=>l.intensity=s.night*[95,55,8,16][i]);U.amb.value.r+=.05*s.night;U.amb.value.g+=.085*s.night;U.amb.value.b+=.14*s.night;return s},
  shadowAt(x,z,r){sun.target.position.set(x,3,z);sun.position.copy(sun.target.position).addScaledVector(sd3.y<.08?v.set(sd3.x,.08,sd3.z).normalize():sd3,220);const c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}},
  frame(cam,time){U.time.value=time;su.time.value=su2.time.value=time;U.off.value.set(cam.position.x,cam.position.z);sky.position.copy(cam.position);mirror(cam)},size(w,h){rt.setSize(max(4,w|0),max(4,h|0))}};
 return api}
