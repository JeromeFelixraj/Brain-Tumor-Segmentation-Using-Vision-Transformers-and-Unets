import {engine} from './live.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{max,min,abs,exp,sin,cos,PI,round,floor}=Math,lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>max(a,min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const qs=new URLSearchParams(location.search),still=qs.has('still'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(max-width:820px)').matches;
window.dataLayer=window.dataLayer||[];const track=(event,o={})=>window.dataLayer.push({event,...o});
/* ---- photos. f: point that stays in view (desktop, phone), z: crop, flow: water direction and speed, hz: horizon, tone: exposure, contrast, colour, cool; hide: a name on the real hull */
const U=(id,w)=>`https://images.unsplash.com/photo-${id}?w=${w}&q=82&auto=format&fit=max`;
const SC={
 T:{id:'1528154291023-a6525fabe5b4',ar:.798,f:[.5,.47],m:[.5,.56],z:1,lean:.022,flow:[.016,.01,.11],hz:-1,w:1,tone:[1.22,1.06,1.22,0],hide:[.5026,.6148,.017,.0045]},
 B:{id:'1783408360163-3ad59ed27c25',ar:1.6,f:[.52,.50],m:[.56,.5],z:1,lean:.05,flow:[.055,-.012,.21],hz:.372,w:1,tone:[1.02,1.02,1.05,0],hide:[.7055,.4035,.0125,.0125]},
 R:{id:'1598737285721-29346a5c9278',ar:1.6518,f:[.42,.55],m:[.5,.6],z:1.02,lean:.05,flow:[-.07,.055,.34],hz:.547,w:1.1,tone:[1.14,1,1.1,0]},
 A:{id:'1569263979104-865ab7cd8d13',ar:1.507,f:[.5,.62],m:[.52,.6],z:1,lean:.05,flow:[-.02,.002,.12],hz:.808,w:.9,tone:[.97,1.1,1.25,1]},
 H:{id:'1775440624960-71ad77cde889',ar:.6486,f:[.5,.505],m:[.55,.45],z:1,lean:.03,flow:[-.02,.0,.1],hz:.545,w:1,tone:[1.02,1.06,1.16,.25],hide:[.447,.5035,.026,.0075]},
 E:{id:'1562281302-809108fd533c',ar:1.5,f:[.5,.6],m:[.66,.55],z:1,lean:.045,flow:[-.016,.002,.1],hz:.757,w:.9,tone:[1.0,1.04,1.08,0],hide:[.4225,.5895,.017,.019]}};
for(const k in SC){const s=SC[k];s.T=new Float32Array(4);s.P=new Float32Array([0,0,.35,s.w]);s.F=new Float32Array([...s.flow,s.hz]);s.G=new Float32Array(s.tone);s.H=new Float32Array(s.hide||[9,9,.001,.001])}
const cv=$('#view'),sq=$('#seq'),cx=sq.getContext('2d',{alpha:false});const root=document.documentElement;let full=root.classList.contains('full')||still,E=null;if(still)root.classList.add('full');if(full)try{E=engine(cv)}catch(e){}if(!E){full=false;root.classList.remove('full')}
let W=0,H=0,dpr=1;const cap=1.25;dpr=min(devicePixelRatio||1,cap);
const img=(src,cors)=>new Promise((r,j)=>{const i=new Image;if(cors)i.crossOrigin='anonymous';i.decoding='async';i.onload=()=>i.decode().then(()=>r(i),()=>r(i));i.onerror=j;i.src=src});
const want={};const need=k=>want[k]??=(async()=>{const s=SC[k];if(!E){s.ok=true;return}const[a,b]=await Promise.all([img(U(s.id,2000),1),img(`map${k}.webp`)]);const up=i=>createImageBitmap(i,{premultiplyAlpha:'none'}).catch(()=>i);s.tex=E.tex(await up(a));s.mtex=E.tex(b);s.ar=a.naturalWidth/a.naturalHeight;s.ok=true})().catch(()=>{want[k]=null;delete want[k]});
/* ---- flight frames, blended so 60 pictures look like a continuous move */
const fr={d:[],m:[]},N={d:60,m:64};const getF=async(k,step)=>{for(let i=0;i<N[k];i+=step)if(!fr[k][i])await img(`f/${k}${String(i).padStart(2,'0')}.webp`).then(x=>fr[k][i]=x,()=>{})};
const near=(a,i)=>{for(let d=0;d<64;d++){if(a[i-d])return a[i-d];if(a[i+d])return a[i+d]}};let lastQ='';
const QW=(k,f)=>{const cover=max(W/1280,H/720),ph=W<821,w0=k==='m'?(ph?W*2.5/1280:cover*1.02):(ph?W*1.95/1280:cover),e=k==='d'?ss(.25,.7,f/59):0,s=lerp(w0,cover,e),ox=(k==='m'?.25:.22)*(ph?0:1)*(1-e)*W,y0=ph?lerp(k==='m'?0:H*.05,H/2-360*s,e):H/2-360*s;return[s,W/2-640*s+ox,y0]};
function seq(k,f){const key=k+f.toFixed(2)+W+fr[k].length;if(key===lastQ)return;lastQ=key;const i=floor(f),t=f-i,a=near(fr[k],i),b=fr[k][min(N[k]-1,i+1)];if(!a)return;const[s,x,y]=QW(k,f),r=sq.width/W;cx.setTransform(r,0,0,r,0,0);cx.fillStyle='#000';cx.fillRect(0,0,W,H);cx.globalAlpha=1;cx.drawImage(a,x,y,1280*s,720*s);if(t>.02&&b){cx.globalAlpha=t;cx.drawImage(b,x,y,1280*s,720*s);cx.globalAlpha=1}if(k==='m'&&W<821){const h=720*s,G=cx.createLinearGradient(0,h*.62,0,h);G.addColorStop(0,'rgba(0,0,0,0)');G.addColorStop(1,'#000');cx.fillStyle=G;cx.fillRect(0,h*.62,W,h*.39)}}
function size(){W=innerWidth;H=innerHeight;if(still)dpr=+(qs.get('dpr')||1);E&&E.size(round(W*dpr),round(H*dpr));const r=min(devicePixelRatio||1,1.25);sq.width=round(W*r);sq.height=round(H*r);lastQ=''}
/* ---- scroll */
const stops=$$('[data-shot]');let marks=[];
const measure=()=>marks=stops.map(e=>{const r=e.getBoundingClientRect(),t=r.top+scrollY,pin=e.dataset.pin;return pin?{k:e.dataset.shot,a:max(0,t),b:t+r.height-H}:{k:e.dataset.shot,a:max(0,t+r.height/2-H/2),b:max(0,t+r.height/2-H/2)}});
const where=y=>{for(let i=0;i<marks.length-1;i++){const m=marks[i],n=marks[i+1];if(y<=m.b)return i+(m.b>m.a?cl((y-m.a)/(m.b-m.a))*.0001:0);if(y<n.a)return i+cl((y-m.b)/(n.a-m.b))}return marks.length-1};
const pinP=()=>{const m=marks.find(x=>x.k==='B');return m?cl((scrollY-m.a)/(m.b-m.a)):0};
/* ---- lean: pointer on desktop, drag anywhere */
const L={x:0,y:0,tx:0,ty:0,dx:0,dy:0};let drag=null;const ui=e=>e.target.closest('a,button,input,select,textarea,summary,dialog,form');
addEventListener('pointermove',e=>{if(drag){L.dx=cl(L.dx-(e.clientX-drag[0])/W*2.4,-1.5,1.5);L.dy=cl(L.dy-(e.clientY-drag[1])/H*1.6,-1,1);drag=[e.clientX,e.clientY]}else if(e.pointerType==='mouse'){L.tx=(e.clientX/W-.5)*1.1;L.ty=(e.clientY/H-.5)*.7}},{passive:true});
addEventListener('pointerdown',e=>{if(ui(e)||e.button)return;drag=[e.clientX,e.clientY];if(e.pointerType==='mouse')document.body.classList.add('grab')});const un=()=>{drag=null;document.body.classList.remove('grab')};addEventListener('pointerup',un);addEventListener('pointercancel',un);
/* ---- parts of the yacht */
const spots=$$('.spot').map(e=>({e,at:e.dataset.at.split(',').map(Number),dep:+e.dataset.dep}));const Z={v:0,t:0,at:[.5,.5]};
/* ---- destinations */
const DEST=[{n:'Amalfi and Capri',la:40.6,lo:14.4},{n:'The Cyclades',la:37,lo:25.3},{n:'Côte d’Azur',la:43.5,lo:7.2},{n:'The Grenadines',la:12.9,lo:-61.2},{n:'The Maldives',la:3.9,lo:73.4}],pins=$$('.pin');let mf=33,mT=33;
const pin=(d,f)=>{const R=PI/180,lo=-72+f*2.6,c=(a,b,r)=>[cos(a*R)*cos(b*R)*r,sin(a*R)*r,-cos(a*R)*sin(b*R)*r],C=c(22,lo,2.45),P=c(d.la,d.lo,1.003),z=C.map(x=>x/2.45);let r=[z[2],0,-z[0]];const rl=Math.hypot(...r);r=r.map(x=>x/rl);const u=[z[1]*r[2]-z[2]*r[1],z[2]*r[0]-z[0]*r[2],z[0]*r[1]-z[1]*r[0]],q=P.map((x,i)=>x-C[i]),D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],dz=-D(q,z),k=1/Math.tan(18*R);return[640+D(q,r)/dz*k*360,360-D(q,u)/dz*k*360,D(P,z)>1/2.45+.03]};
/* ---- draw */
const place=(k,p,z,at,amt)=>{const s=SC[k],ph=W<821,f=ph?s.m:s.f,sa=W/H;let sw,shh;if(s.ar>sa){shh=1;sw=sa/s.ar}else{sw=1;shh=s.ar/sa}const zz=s.z*1.045*z*(1+p*.035);sw/=zz;shh/=zz;let cx=f[0],cy=f[1];if(amt){const px=ph?.5:.34,py=ph?.24:.5;cx=lerp(cx,at[0]+(.5-px)*sw,amt);cy=lerp(cy,at[1]+(.5-py)*shh,amt)}const mx=.5-sw/2,my=.5-shh/2;cx=.5+cl(cx-.5,-mx,mx);cy=.5+cl(cy-.5,-my,my);s.T.set([cx-sw/2,cy-shh/2,sw,shh]);const l=s.lean*(calm?0:1)*min(1,sw*1.5);s.P[0]=-L.x*l;s.P[1]=-L.y*l*.55;s.P[3]=calm?0:s.w};
let k=0,clock=0,dark=0;const html=document.documentElement,sc=$('#scrim');
function frame(dt){clock+=dt;const kT=where(scrollY);k+=(kT-k)*(calm||still?1:1-exp(-7*dt));if(abs(kT-k)<.0002)k=kT;const e=1-exp(-4.5*dt);if(!drag){const r=exp(-.55*dt);L.dx*=r;L.dy*=r}L.x+=(L.tx+L.dx+(calm?0:sin(clock*.21)*.14)-L.x)*e;L.y+=(L.ty+L.dy-L.y)*e;Z.v+=(Z.t-Z.v)*(still?1:1-exp(-4.2*dt));
 if(!marks.length)return;const i=min(marks.length-2,floor(k)),f=k-i,a=marks[i].k,b=marks[i+1].k;let op=0,wh=0;
 const gl=x=>x in SC;let A=a,B=b,x=ss(.3,.7,f);const pa=1+f*.8,pb=-(1-f)*.6;
 if(a==='hero'){seq('d',ss(0,1,min(1,f/.66))*59);op=1-ss(.64,.8,f);A=B='T';x=0;wh=1-ss(.66,.92,f);place('T',-1.4*(1-ss(.6,1,f)),1,0,0)}
 else if(a==='map'||b==='map'){mf+=(mT-mf)*(still?1:1-exp(-3*dt));seq('m',mf);op=a==='map'?1-ss(.32,.62,f):ss(.38,.68,f);A=a==='map'?b:a;B=null;place(A,a==='map'?pb:pa,1,0,0)}
 else{const pz=A==='B'||B==='B'?pinP():0;place(A,A==='B'?pz*1.2+f:pa,1+(A==='B'?Z.v*.75:0),Z.at,A==='B'?Z.v:0);if(x>0&&A!==B)place(B,B==='B'?-(1-f)*.6:pb,1,0,0)}
 sq.style.opacity=op;sq.style.visibility=op>0?'visible':'hidden';
 const dm=lerp(+(stops[i].dataset.dim||1),+(stops[i+1].dataset.dim||1),f);
 if(E){let sa=SC[A],sb=B&&SC[B];if(!sa?.ok&&sb?.ok){sa=sb;sb=null}if(sb&&!sb.ok)sb=null;if(sa?.ok&&op<1)E.draw(sa,A===B?null:sb,x,still?6:clock,wh,dm);}
 // preload what comes next
 for(const q of[i,i+1,i+2])if(marks[q]&&gl(marks[q].k))need(marks[q].k);if(i>=4&&!fr.m.length){fr.m.length=0;getF('m',4).then(()=>getF('m',2)).then(()=>getF('m',1)).then(()=>lastQ='')}
 // pinned labels
 const on=(a==='B'&&f<.12)||(b==='B'&&f>.9),s=SC.B;for(const p of spots){const vis=on&&!Z.t&&E;p.e.style.opacity=vis?1:0;p.e.style.visibility=vis?'visible':'hidden';if(vis){const X=(p.at[0]-s.T[0]-s.P[0]*(p.dep-.35))/s.T[2]*W,Y=(p.at[1]-s.T[1]-s.P[1]*(p.dep-.35))/s.T[3]*H;p.e.style.transform=`translate3d(${X}px,${Y}px,0)`;p.e.classList.toggle('l',X>W*.72);if(X<16||X>W-16)p.e.style.visibility='hidden'}}
 const mo=(a==='map'&&f<.25)||(b==='map'&&f>.8);pins.forEach((e,j)=>{const[X,Y,v]=mo?pin(DEST[j],mf):[0,0,0];e.style.opacity=v?1:0;e.style.visibility=v?'visible':'hidden';if(v){const[q,ox,oy]=QW('m',mf);e.style.transform=`translate3d(${ox+X*q}px,${oy+Y*q}px,0)`}})}
/* ---- panel */
const D=$('#panel'),PART=JSON.parse($('#parts').textContent);let opener=null;
function openPart(id,el){const p=PART[id];if(!p)return;opener=el;$('#p-t').textContent=p.t;$('#p-d').textContent=p.d;$('#p-g').innerHTML=p.s.map(s=>`<li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3L16 12l4 4"/></svg><b>Your image goes here</b><span>${s}</span></li>`).join('');const s=spots.find(x=>x.e.dataset.part===id);if(s){Z.at=s.at;Z.t=1}D.showModal();D.scrollTop=0;track('part_open',{part:p.t})}
$$('[data-part]').forEach(e=>e.addEventListener('click',()=>openPart(e.dataset.part,e)));$('#p-x').onclick=()=>D.close();D.addEventListener('click',e=>{if(e.target===D)D.close()});D.addEventListener('close',()=>{Z.t=0;if(opener)opener.style.visibility='visible';opener?.focus({preventScroll:true})});$('#p-ask').onclick=()=>{opener=null;D.close();go($('#inquire'))};
/* ---- page bits */
const go=t=>{const r=t.getBoundingClientRect();scrollTo({top:scrollY+r.top+(t.dataset.pin?0:r.height>H?0:(r.height-H)/2),behavior:calm?'auto':'smooth'})};
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();go(t);if(a.dataset.ev)track(a.dataset.ev);if(a.dataset.yacht)$('#yacht').value=a.dataset.yacht}));$$('[data-track]').forEach(e=>e.addEventListener('click',()=>track(e.dataset.track)));
$$('[data-dest]').forEach(e=>e.addEventListener('click',()=>{const d=DEST[+e.dataset.dest];mT=cl((d.lo+72)/2.6,0,56);$$('[data-dest]').forEach(o=>o.setAttribute('aria-pressed',o===e));if(!full){const g=$('#globe'),n=`f/m${String(round(mT)).padStart(2,'0')}.webp`,t=new Image;t.onload=()=>g.src=n;t.src=n}track('destination_view',{name:d.n});$('#where-to').value=d.n}));
const rail=$$('#rail a'),io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)rail.forEach(a=>a.dataset.r===e.target.dataset.rail?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-49% 0px -49% 0px'});$$('[data-rail]').forEach(e=>io.observe(e));
const fm=$('#form'),err=(f,m)=>{$('#e-'+f.id).textContent=m;f.setAttribute('aria-invalid',m?'true':'false');return m},check=f=>err(f,f.id==='email'?(!f.value.trim()?'Enter your email so we can reply.':/^\S+@\S+\.\S+$/.test(f.value.trim())?'':'That email looks incomplete. Check for an @ and a domain.'):f.value.trim()?'':'Enter your name.');
['name','email'].forEach(i=>$('#'+i).addEventListener('blur',e=>e.target.value&&check(e.target)));let begun=false;fm.addEventListener('input',()=>{if(!begun){begun=true;track('inquiry_start')}});
fm.addEventListener('submit',e=>{e.preventDefault();const bad=['name','email'].map(i=>$('#'+i)).filter(check);if(bad.length){bad[0].focus();return}track('inquiry_sent',{yacht:$('#yacht').value,destination:$('#where-to').value});$('#done-name').textContent=$('#name').value.trim().split(' ')[0];fm.hidden=true;$('#done').hidden=false;$('#done').focus()});$('#again').onclick=()=>{fm.hidden=false;$('#done').hidden=true;fm.reset();begun=false};
/* ---- start */
addEventListener('resize',()=>{size();measure()});size();measure();document.fonts.ready.then(measure);
/* plain website: no loop, no canvas, native scrolling */
const drop=()=>{if(!full)return;const i=round(where(scrollY)),e=stops[i];full=false;root.classList.remove('full');requestAnimationFrame(()=>e.scrollIntoView())};cv.addEventListener('webglcontextlost',drop);
if(full)(async()=>{if(E)E.noise(E.tex(await img('waven.webp'),1));k=where(scrollY);await getF('d',60);lastQ='';html.classList.add('on');
 if(!still){let last=performance.now(),slow=0,n=0,odd=0,busy=0,bad=0,ly=-1,lx=0;const loop=now=>{if(!full)return;requestAnimationFrame(loop);if(document.hidden){last=now;return}
  const gap=now-last,moving=scrollY!==ly||abs(L.tx-lx)>.001||drag||abs(Z.t-Z.v)>.01||abs(mT-mf)>.05;ly=scrollY;lx=L.tx;busy=moving?30:max(0,busy-1);
  if(D.open&&abs(Z.t-Z.v)<.004)return last=now;            // panel covers the yacht: rest
  if(!busy&&gap<28)return;                                 // nobody is moving: the water runs at half rate
  last=now;frame(min(.08,gap/1000));if(busy){n++;if(gap>24)slow++}
  if(n===30){if(slow>12){if(dpr>.72){dpr=max(.7,dpr*.8);size()}else if(++bad>3)return drop()}else bad=0;n=slow=0}};requestAnimationFrame(loop)}
 getF('d',6).then(()=>getF('d',2)).then(()=>getF('d',1)).then(()=>lastQ='');need('T').then(()=>need('B'));if(still){await getF('d',1);await getF('m',1);await Promise.all(Object.keys(SC).map(need));html.classList.add('ready')}})();
window.__d={go(kk,o={}){const i=floor(kk),f=kk-i,a=marks[i],b=marks[min(i+1,marks.length-1)];scrollTo(0,f?lerp(a.b,b.a,f):lerp(a.a,a.b,o.p??.4));if(o.lx!=null)L.tx=o.lx;L.x=L.tx;lastQ='';frame(.016);frame(.016)},marks:()=>marks,dpr:()=>dpr,SC};
