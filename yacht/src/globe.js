import * as T from 'three';
export const ll=(la,lo,r=1)=>{const a=la*Math.PI/180,b=lo*Math.PI/180;return new T.Vector3(Math.cos(a)*Math.cos(b)*r,Math.sin(a)*r,-Math.cos(a)*Math.sin(b)*r)};
export function makeGlobe(tx,Q){const S=new T.Scene();
 const U={day:{value:tx.earth},dat:{value:tx.earthdata},nig:{value:tx.night},sun:{value:new T.Vector3(1,.4,.5).normalize()},t:{value:0},near:{value:0}};
 const e=new T.Mesh(new T.SphereGeometry(1,Q.globe,Q.globe/2),new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D day,dat,nig;uniform vec3 sun;uniform float t,near;varying vec2 u;varying vec3 n,p;
 void main(){vec3 N=normalize(n),V=normalize(cameraPosition-p);vec3 d=texture2D(dat,u).rgb;vec2 px=vec2(1./4096.,1./2048.);
  float hx=texture2D(dat,u+vec2(px.x,0.)).r-texture2D(dat,u-vec2(px.x,0.)).r,hy=texture2D(dat,u+vec2(0.,px.y)).r-texture2D(dat,u-vec2(0.,px.y)).r;
  vec3 E=normalize(cross(vec3(0,1,0),N)),No=cross(N,E);vec3 B=normalize(N-(E*hx+No*hy)*.85);
  vec3 c=pow(texture2D(day,u).rgb,vec3(2.2));float w=smoothstep(.62,.30,d.g);c=mix(c*1.35,c*vec3(.42,.82,.95)+vec3(.0,.006,.016),w);
  float nl=dot(N,sun),l=max(dot(mix(B,N,w),sun),0.);float cs=texture2D(dat,u+vec2(t*.0006,0.)-vec2(dot(sun,E),-dot(sun,No))*.0028).b;
  float cl=texture2D(dat,u+vec2(t*.0006,0.)).b;cl=smoothstep(.18,.95,cl)*(1.-near*.65);
  vec3 o=c*l*2.9*(1.-.55*smoothstep(.2,.9,cs)*(1.-near*.7));vec3 H=normalize(V+sun);float sp=pow(max(dot(N,H),0.),60.)*w*.20+pow(max(dot(N,H),0.),9.)*w*.05;o+=vec3(1.,.9,.74)*sp*step(0.,nl);
  o=mix(o,vec3(1.)*(l*2.5+.012),cl*.93);float tw=smoothstep(.18,-.02,nl)*smoothstep(-.25,.02,nl);o=mix(o,o*vec3(1.35,.72,.5),tw*.6);
  vec3 ng=pow(texture2D(nig,u).rgb,vec3(1.9));o+=ng*vec3(1.5,1.05,.6)*smoothstep(.06,-.14,nl)*2.4*(1.-cl*.7);
  float f=pow(1.-max(dot(N,V),0.),3.2);o+=vec3(.20,.47,1.)*f*smoothstep(-.25,.5,nl)*1.25;gl_FragColor=vec4(o,1.);}`}));S.add(e);
 const at=new T.Mesh(new T.SphereGeometry(1.045,96,64),new T.ShaderMaterial({uniforms:U,side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sun;varying vec3 p;void main(){vec3 V=normalize(p-cameraPosition);float b=length(cross(V,cameraPosition));float h=(b-1.)/.045;float a=exp(-max(h,0.)*4.6)*smoothstep(1.,.75,h);vec3 q=normalize(cameraPosition-V*dot(cameraPosition,V));float l=smoothstep(-.28,.45,dot(q,sun));gl_FragColor=vec4(mix(vec3(.9,.36,.14),vec3(.22,.52,1.),smoothstep(.1,.5,l))*a*l*1.9,1.);}`}));S.add(at);
 const n=3600,sp=new Float32Array(n*3),sc=new Float32Array(n*3);for(let i=0;i<n;i++){const z=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-z*z)*90;sp.set([r*Math.cos(a),z*90,r*Math.sin(a)],i*3);const b=Math.pow(Math.random(),5)*1.6+.07;sc.set([b,b*(.88+Math.random()*.15),b*(.85+Math.random()*.3)],i*3)}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('color',new T.BufferAttribute(sc,3));S.add(new T.Points(sg,new T.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,depthWrite:false})));
 return{scene:S,U,earth:e}}
