import * as T from 'three';
import {makeBay,height} from './bay.js';
import {makeGlobe,ll} from './globe.js';
import {makePost} from './post.js';
import {yacht,tender,materials} from './boat.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{max,min,abs,PI,exp,log}=Math,lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>max(a,min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},D2=PI/180;
const qs=new URLSearchParams(location.search),still=qs.has('still'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(max-width:820px)').matches,BASE=window.ASSETS||'';
window.dataLayer=window.dataLayer||[];const track=(event,o={})=>window.dataLayer.push({event,...o});
const Q=phone?{dpr:1.6,msaa:2,blur:6,shadow:1024,terrain:260,ocean:110,houses:230,trees:1800,leaf:1,globe:128,refl:.35}:{dpr:2,msaa:4,blur:12,shadow:2048,terrain:420,ocean:170,houses:400,trees:5200,leaf:2,globe:224,refl:.5};

/* every stop on the way down. yaw 0 looks from the open sea toward the cliffs */
const SP='space',SH={
 hero:{s:SP,la:24,lo:-6,d:3.25,o:[.23,0],m:[0,-.24]},
 dive:{s:SP,la:36,lo:13,d:1.75,o:[.2,-.02],m:[0,-.2]},
 cove:{t:[60,24,-70],d:560,y:20,p:21,f:42,tod:0,o:[.12,0],m:[0,-.1]},
 flag:{t:[0,6.5,0],d:104,y:30,p:6.5,f:36,tod:.12,o:[.235,-.03],m:[0,-.2]},
 club:{t:[-27,2.6,0],d:31,y:-57,p:15,f:42,tod:.3,o:[.24,0],m:[0,-.2]},
 deck:{t:[-9,10,0],d:40,y:-132,p:25,f:42,tod:.45,o:[.23,.02],m:[0,-.2]},
 bow:{t:[18,7,0],d:40,y:-304,p:11,f:42,tod:.62,o:[.21,0],m:[0,-.2]},
 f0:{t:[0,7,0],d:86,y:-336,p:6,f:38,tod:.78,o:[0,-.1],m:[0,-.2],b:0},
 f1:{t:[168,5.5,70],d:68,y:-386,p:7,f:38,tod:.9,o:[0,-.1],m:[0,-.2],b:1},
 f2:{t:[-142,4.5,56],d:54,y:-322,p:7,f:38,tod:1.0,o:[0,-.1],m:[0,-.2],b:2},
 map:{s:SP,la:30,lo:14,d:2.45,o:[.27,0],m:[0,-.24]},
 how:{t:[0,8,0],d:104,y:72,p:3.6,f:38,tod:1.93,o:[.14,-.04],m:[0,-.24]},
 faq:{t:[30,16,-60],d:215,y:-24,p:9,f:42,tod:2.55,o:[-.12,0],m:[0,-.2]},
 ask:{t:[-14,5,0],d:66,y:-42,p:8,f:40,tod:2.98,o:[-.17,-.04],m:[0,-.28]}};
const cv=$('#view');let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false})}catch(e){document.documentElement.classList.add('flat');throw e}
R.toneMapping=T.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.autoClear=true;
const cam=new T.PerspectiveCamera(40,1,.5,40000),P=makePost(R,cam,Q);P.depth();cam.layers.enable(1);
const TL=new T.TextureLoader(),load=(f,o={})=>TL.loadAsync(BASE+f).then(t=>{if(o.rep)t.wrapS=t.wrapT=T.RepeatWrapping;else t.wrapS=T.RepeatWrapping;t.anisotropy=R.capabilities.getMaxAnisotropy();t.colorSpace=T.NoColorSpace;return t});
let globe,bay,boats=[],mats,tend,dpr=min(devicePixelRatio||1,Q.dpr),W=0,H=0;
function size(){W=innerWidth;H=innerHeight;if(still)dpr=+(qs.get('dpr')||1);R.setPixelRatio(dpr);R.setSize(W,H,false);P.C.setPixelRatio(dpr);P.C.setSize(W,H);P.gr.uniforms.asp.value=W/H;cam.aspect=W/H;bay&&bay.size(W*dpr*Q.refl,H*dpr*Q.refl);P.reset()}
addEventListener('resize',()=>{size();measure()});

/* scroll position -> place on the flight path */
const stops=$$('[data-shot]');let marks=[];
function measure(){marks=stops.map(e=>{const r=e.getBoundingClientRect(),top=r.top+scrollY,c=e.dataset.hold?[top+H*.1,top+r.height-H]:[top+r.height/2-H/2,top+r.height/2-H/2];return{k:e.dataset.shot,a:max(0,c[0]),b:max(0,c[1])}})}
const where=y=>{for(let i=0;i<marks.length-1;i++){const m=marks[i],n=marks[i+1];if(y<=m.b)return i;if(y<n.a)return i+cl((y-m.b)/(n.a-m.b))}return marks.length-1};

/* destinations */
const DEST=[{n:'Amalfi and Capri',la:40.6,lo:14.4,w:'May to September'},{n:'The Cyclades',la:37,lo:25.3,w:'June to October'},{n:'Côte d’Azur',la:43.5,lo:7.2,w:'May to September'},{n:'The Grenadines',la:12.9,lo:-61.2,w:'December to April'},{n:'The Maldives',la:3.9,lo:73.4,w:'November to April'}];
let dest=-1;const mapAt={la:SH.map.la,lo:SH.map.lo,d:SH.map.d};

/* the one camera rig: a target, an angle and a distance. Scroll drives it; a drag leans on it */
const user={y:0,p:0,z:1,ty:0,tp:0,tz:1},look={on:false,b:0,tod:.6,shot:null};let k=0,kT=0,clock=0,lastTod=-1;
const v=new T.Vector3(),tg=new T.Vector3(),hud={};
const setOff=(o)=>{const ph=W<821,a=ph?o.m||[0,0]:o.o||[0,0];cam.setViewOffset(W,H,-a[0]*W,-a[1]*H,W,H)};
const mixO=(a,b,t)=>({o:[lerp(a.o[0],b.o[0],t),lerp(a.o[1],b.o[1],t)],m:[lerp(a.m[0],b.m[0],t),lerp(a.m[1],b.m[1],t)]});
function camBay(s,t){const wide=W<821?lerp(s.d<50?1.5:1.95,1.15,cl((s.d-110)/300)):1,d=s.d*wide*user.z,y=(s.y+user.y+(calm||still?0:Math.sin(t*.13)*1.6))*D2,p=cl(s.p+user.p,look.on?-2:.5,84)*D2;tg.set(...s.t);cam.position.set(tg.x+d*Math.cos(p)*Math.sin(y),tg.y+d*Math.sin(p),tg.z+d*Math.cos(p)*Math.cos(y));
 const g=max(1.1,height(cam.position.x,cam.position.z)+5);if(cam.position.y<g)cam.position.y=g;cam.up.set(0,1,0);cam.lookAt(tg);cam.fov=s.f;cam.near=max(.4,min(20,d*.012));cam.far=32000;setOff(s);cam.updateProjectionMatrix();hud.alt=cam.position.y;hud.la=40.6291-cam.position.z/111000;hud.lo=14.4862+cam.position.x/84000;hud.km=false}
function camSpace(s,t){const d=1+(s.d*(W<821?1.38:1)-1)*user.z,la=cl(s.la+user.p,-80,80),lo=s.lo-user.y+(calm||still||look.on?0:Math.sin(t*.07)*2);cam.position.copy(ll(la,lo,max(1.012,d)));cam.up.set(0,1,0);cam.lookAt(0,0,0);if(s.tilt){cam.rotateX(s.tilt)}cam.fov=36;cam.near=.005;cam.far=200;setOff(s);cam.updateProjectionMatrix();hud.alt=(d-1)*6371;hud.la=la;hud.lo=lo;hud.km=true}
const L3=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const mixBay=(a,b,t)=>({t:L3(a.t,b.t,t),d:exp(lerp(log(a.d),log(b.d),t))*(1+.35*Math.sin(t*PI)*cl(Math.hypot(a.t[0]-b.t[0],a.t[2]-b.t[2])/120)),y:lerp(a.y,b.y,t),p:lerp(a.p,b.p,t)+6*Math.sin(t*PI)*cl(Math.hypot(a.t[0]-b.t[0])/120),f:lerp(a.f,b.f,t),tod:lerp(a.tod,b.tod,t),...mixO(a,b,t)});
const shot=n=>n==='map'?{...SH.map,...mapAt}:SH[n];
function pose(kk,t){let veil=0,tod=0,space=true;
 if(look.on){const b=boats[look.b],s=look.shot;camBay(s,t);return{space:false,veil:0,tod:look.tod}}
 const i=min(marks.length-2,Math.floor(kk)),f=kk-i,a=shot(marks[i].k),b=shot(marks[i+1].k);
 if(a.s&&b.s){const e=ss(0,1,f);camSpace({la:lerp(a.la,b.la,e),lo:lerp(a.lo,b.lo,e),d:1+exp(lerp(log(a.d-1),log(b.d-1),e)),...mixO(a,b,e)},t);return{space:true,veil:0,tod:0}}
 if(!a.s&&!b.s){const s=mixBay(a,b,ss(0,1,f));camBay(s,t);return{space:false,veil:0,tod:s.tod}}
 // through the cloud, one way or the other
 const down=!!a.s,g=down?f:1-f,sp=down?a:b,by=down?b:a;
 if(g<.56){const e=ss(0,.56,g),c={o:[0,0],m:[0,0]};camSpace({la:lerp(sp.la,40.6,ss(0,.7,e)),lo:lerp(sp.lo,14.45,ss(0,.7,e)),d:1+exp(lerp(log(sp.d-1),log(.03),e)),...mixO(sp,c,e)},t);veil=ss(.25,.50,g)}
 else{const e=ss(.56,1,g),hi={...by,t:[60,0,-250],d:3400,p:58,y:by.y-38,f:by.f,o:[0,0],m:[0,0]};const s=mixBay(hi,by,1-(1-e)*(1-e));s.tod=by.tod;camBay(s,t);space=false;tod=by.tod;veil=1-ss(.57,.76,g)}
 return{space,veil,tod}}

function frame(now,dt){const t=clock+=dt;
 const rate=calm?60:3.6;if(!look.on){k+=(kT-k)*(1-exp(-rate*dt));if(abs(kT-k)<.00004)k=kT}
 const back=look.on?0:1-exp(-1.5*dt)*(drag?1:0)-(drag?1:0);if(!look.on&&!drag){const r=1-exp(-1.1*dt);user.ty*=1-r;user.tp*=1-r;user.tz=1}
 const r=1-exp(-9*dt);user.y+=(user.ty-user.y)*r;user.p+=(user.tp-user.p)*r;user.z*=Math.pow(user.tz/user.z,r);
 if(dest>=0){const d=DEST[dest];let to=d.lo;const e=1-exp(-2.4*dt);mapAt.la+=(d.la*.8+4-mapAt.la)*e;mapAt.lo+=(to-mapAt.lo)*e;mapAt.d+=(2.05-mapAt.d)*e}
 if(look.on&&look.shot){const b=look.goal,e=1-exp(-2.6*dt),s=look.shot;s.t=L3(s.t,b.t,e);s.d=lerp(s.d,b.d,e);s.y=lerp(s.y,b.y,e);s.p=lerp(s.p,b.p,e);s.f=lerp(s.f,44,e);s.o=L3(s.o,[0,0],e);s.m=L3(s.m,[0,0],e)}
 if(!marks.length)return;let s=pose(k,t);if(!bay&&!s.space){s={space:true,veil:1,tod:0};camSpace({la:40.6,lo:14.4,d:1.04,o:[0,0],m:[0,0]},t)}
 const u=P.gr.uniforms;u.veil.value=s.veil;u.t.value=t;cam.updateMatrixWorld();
 if(s.space){const up=ss(.35,.02,hud.alt/6371);globe.U.t.value=t*.4;globe.U.near.value=up;
  // the sun sits behind your shoulder so the coast you are heading for is lit
  globe.U.sun.value.copy(ll(20,hud.lo-52)).normalize();u.ex.value=.9;u.vc.value.setRGB(.93,.96,1);P.bl.strength=.14;P.bl.threshold=1.6;P.render(globe.scene,cam,dt)}
 else{const st=abs(s.tod-lastTod)>.0008?bay.tod(lastTod=s.tod):bay.state;mats.night(st.night);u.ex.value=st.ex;u.vc.value.setRGB(...L3([.95,.97,1],st.fog.map(x=>x*st.ex*1.1),cl(s.tod-.8)));P.bl.strength=lerp(.05,.34,st.night);P.bl.threshold=lerp(3.6,1.2,st.night);
  let n=boats[0],nd=1e9;boats.forEach((b,i)=>{b.position.y=Math.sin(t*.55+i)*.07;b.rotation.x=Math.sin(t*.47+i*2)*.006;b.rotation.z=Math.sin(t*.39+i)*.003;const d=b.position.distanceTo(tg);if(d<nd){nd=d;n=b}});if(tend){tend.position.y=.18+Math.sin(t*1.3)*.07;tend.rotation.z=Math.sin(t*1.1)*.02}
  bay.shadowAt(n.position.x,n.position.z,hud.alt>160||nd>160?190:48);bay.frame(cam,t);P.render(bay.scene,cam,dt)}
 ui(s)}

/* readouts and labels pinned to the scene */
const hA=$('#alt'),hC=$('#pos'),pins=$$('.pin'),pinV=DEST.map(d=>ll(d.la,d.lo,1.003)),spots=$$('.spot');let hz=0;
const geo=(x,a,b)=>{const h=x<0?b:a;x=abs(x);const d=Math.floor(x);return`${d}°${String(Math.floor((x-d)*60)).padStart(2,'0')}′ ${h}`};
function ui(s){if(++hz%3===0||still){const a=hud.alt;hA.textContent=hud.km?(a>100?Math.round(a/10)*10:Math.round(a)).toLocaleString('en-US')+' km':(a>=1000?(a/1000).toFixed(1)+' km':Math.round(a)+' m');hC.textContent=geo(hud.la,'N','S')+', '+geo(((hud.lo+540)%360)-180,'E','W')}
 const mapOn=s.space&&!look.on&&marks[Math.round(k)]?.k==='map'&&abs(k-Math.round(k))<.3;
 pins.forEach((e,i)=>{if(!mapOn){e.style.opacity=0;e.style.visibility='hidden';return}v.copy(pinV[i]);const f=v.clone().normalize().dot(tg.copy(cam.position).sub(v).normalize());v.project(cam);e.style.visibility=f>.08?'visible':'hidden';e.style.opacity=cl((f-.08)*6);e.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px)`});
 if(look.on)spots.forEach(e=>{const[x,y,z]=e.dataset.at.split(',').map(Number),b=boats[look.b];v.set(x,y,z).applyMatrix4(b.matrixWorld).project(cam);const on=v.z<1&&abs(v.x)<.95&&abs(v.y)<.8;e.style.visibility=on?'visible':'hidden';e.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px)`})}

/* drag, pinch, wheel */
let drag=null,pts=new Map(),pinch=0;
const inUI=e=>e.target.closest('a,button,input,select,textarea,label,details,form,.hit');
addEventListener('pointerdown',e=>{if(inUI(e))return;if(e.pointerType==='touch'&&!look.on)return;pts.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];document.body.classList.add('grab');if(look.on)e.target.setPointerCapture?.(e.pointerId)});
addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;drag=null;return}if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];user.ty-=dx*.28;user.tp+=dy*.18;if(!look.on)user.tp=cl(user.tp,-25,40);else user.tp=cl(user.tp,-look.goal.p-1,80-look.goal.p)});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=0;if(!pts.size){drag=null;document.body.classList.remove('grab')}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
const zoom=f=>{const d=look.goal?.d||90;user.tz=cl(user.tz*f,9/d,900/d)};
addEventListener('wheel',e=>{if(!look.on)return;e.preventDefault();zoom(exp(cl(e.deltaY,-120,120)*.0016))},{passive:false});
addEventListener('scroll',()=>{if(!look.on)kT=where(scrollY)},{passive:true});

/* free look */
const views=[[0,6.5,0],[168,5.5,70],[-142,4.5,56]],far=[92,74,60];
const goal=(b,at,d)=>({t:at,d:d||far[b],y:look.goal?.y??34,p:look.goal?.p??10});
function open(b=0,ev){if(!bay)return;const was=look.on;look.goal=null;look.b=b;look.goal=goal(b,views[b]);if(!was){const inBay=!hud.km;const d=inBay?max(10,cam.position.distanceTo(tg)):700;look.shot={t:inBay?[tg.x,tg.y,tg.z]:[40,0,-120],d:inBay?min(d,800):1500,y:inBay?Math.atan2(cam.position.x-tg.x,cam.position.z-tg.z)/D2:-20,p:inBay?Math.asin((cam.position.y-tg.y)/cam.position.distanceTo(tg))/D2:60,f:cam.fov,o:[0,0],m:[0,0]};look.goal.y=inBay?look.shot.y:34;user.y=user.ty=user.p=user.tp=0;user.z=user.tz=1}else{user.tz=1}
 look.on=true;document.documentElement.classList.add('looking');$('#look').inert=false;$('#page').inert=true;$$('#look [data-b]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.b==b));spots.forEach(e=>e.classList.remove('on'));if(!was)$('#leave').focus({preventScroll:true});track('explore_open',{yacht:b});P.reset()}
function leave(){look.on=false;look.goal=null;document.documentElement.classList.remove('looking');$('#look').inert=true;$('#page').inert=false;user.ty=user.tp=user.y=user.p=0;user.tz=user.z=1;k=kT=where(scrollY);P.reset();lastFocus?.focus({preventScroll:true})}
let lastFocus=null;$$('[data-look]').forEach(e=>e.addEventListener('click',()=>{lastFocus=e;open(+e.dataset.look)}));$('#leave').onclick=leave;addEventListener('keydown',e=>{if(!look.on)return;const m={ArrowLeft:()=>user.ty-=9,ArrowRight:()=>user.ty+=9,ArrowUp:()=>user.tp=cl(user.tp+5,-20,70),ArrowDown:()=>user.tp=cl(user.tp-5,-20,70),'+':()=>zoom(.85),'=':()=>zoom(.85),'-':()=>zoom(1.18),Escape:leave}[e.key];if(m&&e.target.type!=='range'){m();e.preventDefault()}});
$$('#look [data-b]').forEach(e=>e.onclick=()=>open(+e.dataset.b));$('#tod').oninput=e=>look.tod=+e.target.value;$('#zin').onclick=()=>zoom(.75);$('#zout').onclick=()=>zoom(1.33);
spots.forEach(e=>e.onclick=()=>{spots.forEach(o=>o.classList.toggle('on',o===e));const[x,y,z]=e.dataset.at.split(',').map(Number);v.set(x,y,z).applyMatrix4(boats[look.b].matrixWorld);look.goal={t:[v.x,v.y,v.z],d:+e.dataset.d*boats[look.b].userData.scale,y:+e.dataset.y+boats[look.b].rotation.y/D2,p:+e.dataset.p};user.ty=user.tp=0;user.tz=1});

/* page bits */
$$('[data-dest]').forEach(e=>e.addEventListener('click',()=>{dest=+e.dataset.dest;$$('[data-dest]').forEach(o=>o.setAttribute('aria-pressed',o.dataset.dest==dest));track('destination_view',{name:DEST[dest].n});const s=$('#where-to');if(s)s.value=DEST[dest].n}));
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();const r=t.getBoundingClientRect();scrollTo({top:scrollY+r.top+(t.dataset.hold?H*.1:r.height/2-H/2>0&&r.height>H?0:(r.height-H)/2),behavior:calm?'auto':'smooth'});if(a.dataset.ev)track(a.dataset.ev);if(a.dataset.yacht)$('#yacht').value=a.dataset.yacht}));
$$('[data-track]').forEach(e=>e.addEventListener('click',()=>track(e.dataset.track)));
const rail=$$('#rail a');new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const id=e.target.dataset.rail;rail.forEach(a=>a.toggleAttribute('aria-current',a.dataset.r===id))}}),{rootMargin:'-50% 0px -49% 0px'}).observe?.call;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)rail.forEach(a=>a.dataset.r===e.target.dataset.rail?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-49% 0px -49% 0px'});$$('[data-rail]').forEach(e=>io.observe(e));
const fm=$('#form'),err=(f,m)=>{const e=$('#e-'+f.id);e.textContent=m;f.setAttribute('aria-invalid',m?'true':'false');return m};
const check=f=>err(f,f.id==='email'?(!f.value.trim()?'Enter your email so we can reply.':/^\S+@\S+\.\S+$/.test(f.value.trim())?'':'That email looks incomplete. Check for an @ and a domain.'):f.id==='name'?(f.value.trim()?'':'Enter your name.'):'');
['name','email'].forEach(i=>$('#'+i).addEventListener('blur',e=>e.target.value&&check(e.target)));let begun=false;fm.addEventListener('input',()=>{if(!begun){begun=true;track('inquiry_start')}});
fm.addEventListener('submit',e=>{e.preventDefault();const bad=['name','email'].map(i=>$('#'+i)).filter(check);if(bad.length){bad[0].focus();return}track('inquiry_sent',{yacht:$('#yacht').value,destination:$('#where-to').value});$('#done-name').textContent=$('#name').value.trim().split(' ')[0];fm.hidden=true;$('#done').hidden=false;$('#done').focus()});
$('#again').onclick=()=>{fm.hidden=false;$('#done').hidden=true;fm.reset();begun=false};

/* start: globe first, the bay while you read the headline */
const tick=()=>new Promise(r=>setTimeout(r,16));
async function start(){size();measure();
 const[earth,data,night]=await Promise.all([load('earth2k.webp'),load('earthdata.webp'),load('night.webp')]);globe=makeGlobe({earth,earthdata:data,night},Q);globe.U.nig.value=night;
 document.fonts.ready.then(measure);let last=performance.now(),slow=0,fast=0,n=0;
 kT=k=still?+qs.get('k')||0:where(scrollY);
 if(!still){const loop=now=>{requestAnimationFrame(loop);if(document.hidden){last=now;return}const dt=min(.1,(now-last)/1000);last=now;frame(now,dt);
   // keep it smooth: lower or raise the render resolution to suit the device
   n++;if(n>40&&bay){if(dt>.026)slow++;else if(dt<.0125)fast++;if(n%45===0){if(slow>24&&dpr>.75){dpr=max(.7,dpr*.84);size()}else if(fast>42&&dpr<min(devicePixelRatio,Q.dpr)*.97&&!wasSlow){dpr=min(devicePixelRatio,Q.dpr,dpr*1.12);size()}if(slow>24)wasSlow=true;slow=fast=0}}};let wasSlow=false;requestAnimationFrame(loop)}
 document.documentElement.classList.add('on');
 if(!phone||qs.has('hi'))load('earth8k.webp').then(t=>{R.initTexture(t);globe.U.day.value=t});
 const[rock,rockn,waven]=await Promise.all([load('rock.webp',{rep:1}),load('rockn.webp',{rep:1}),load('waven.webp',{rep:1})]);await document.fonts.load('500 20px Ysabeau').catch(()=>{});await tick();
 const b=makeBay(R,{rock,rockn,waven},Q);await tick();b.tod(0);mats=materials();const put=(o,x,z,r)=>{const y=yacht({...o,mats});y.position.set(x,0,z);y.rotation.y=r;b.scene.add(y);return y};
 boats=[put({name:'MERIDIANA'},0,0,0)];await tick();boats.push(put({scale:.78,hull:0x0c2236,boot:'.45,.07,.05',name:'CORRENTE',upper:1},168,70,-.5));await tick();boats.push(put({scale:.62,hull:0x93a5a0,name:'GIBIGIANA',upper:1},-142,56,.35));tend=tender(mats);tend.position.set(-34,.2,8.6);tend.rotation.y=.12;b.scene.add(tend);
 boats.forEach((y,i)=>{y.updateMatrixWorld();b.U.glow.value[i].set(y.position.x-26*y.userData.scale*Math.cos(y.rotation.y),y.position.z+26*y.userData.scale*Math.sin(y.rotation.y),12*y.userData.scale)});
 try{if(R.compileAsync&&!still)await R.compileAsync(b.scene,cam)}catch(e){}bay=b;size();document.documentElement.classList.add('ready');$$('[data-look]').forEach(e=>e.disabled=false);if(location.hash==='#look')open(0);
 window.__info=()=>({tris:R.info.render.triangles,calls:R.info.render.calls,boat:boats.map(b=>b.userData.tris),dpr})}
window.__shot=(kk,t=3,o)=>{if(o)Object.assign(SH[marks[Math.round(kk)].k],o);k=kT=kk;clock=t;lastTod=-1;P.reset();frame(0,1/60);return hud.alt};window.__look=(b,o)=>{open(b);if(o){look.tod=o.tod??look.tod;Object.assign(look.goal,o);look.shot={...look.shot,...look.goal,f:44}}lastTod=-1;P.reset();frame(0,1/60)};window.__marks=()=>marks;window.__hud=hud;
start();
