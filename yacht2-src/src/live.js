// Live photo: one photo, one small depth map, one full-screen quad. The water flows, the yacht leans as you move.
const V=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;
const F=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D a,am,b,bm,n;uniform vec4 ta,tb;uniform vec4 pa,pb;uniform vec4 fa,fb;uniform vec4 ga,gb;uniform vec4 ha,hb;uniform float t,x,wh,dim;
vec2 N(vec2 u){return texture(n,u).xy*2.-1.;}
vec3 S(sampler2D im,sampler2D mp,vec4 T,vec4 P,vec4 F_,vec4 G,vec4 H){
 vec2 u=T.xy+v*T.zw,q=u;                       // screen -> photo
 for(int i=0;i<3;i++)q=u+P.xy*(texture(mp,q).r-P.z);  // lean: near things move more than far ones
 vec3 m=texture(mp,q).rgb;vec2 w=vec2(0.);vec3 c;
 float per=F_.w<0.?1.:smoothstep(0.,1.,(q.y-F_.w)/(1.-F_.w))*.94+.06;
 if(m.g>.01&&P.w>0.){float k=P.w*m.g*per;
  vec2 s=vec2(1.,F_.w<0.?1.:1./max(per,.12)*1.6);
  vec2 r=(N(q*s*2.1+vec2(t*.021,t*.013))+N(q*s*3.7-vec2(t*.017,-t*.019))*.7)*.0036*k;     // swell
  float f0=fract(t*F_.z),f1=fract(t*F_.z+.5);vec2 d=F_.xy*k;                               // endless flow: two copies, cross-faded
  vec3 c0=texture(im,q+r-d*(f0-.5)).rgb,c1=texture(im,q+r-d*(f1-.5)).rgb;c=mix(c0,c1,abs(f0*2.-1.));
  vec2 g=N(q*s*9.+t*.05)+N(q*s*13.-t*.04);c*=1.+.16*k*g.x;c+=vec3(.9,.95,1.)*pow(max(0.,g.y*.6+.1),5.)*.5*k*smoothstep(.18,.6,dot(c,vec3(.33)));
 }else c=texture(im,q).rgb;
 vec2 e=abs(q-H.xy)/max(H.zw,vec2(1e-4));float hide=smoothstep(1.15,.85,max(e.x,e.y));if(hide>0.)c=mix(c,textureLod(im,q,6.).rgb,hide);
 c=(c-.5)*G.y+.5;float l=dot(c,vec3(.3,.59,.11));c=l+(c-l)*G.z;c*=G.x;if(G.w>0.&&q.y<F_.w)c*=mix(vec3(1.),mix(vec3(.34,.60,.90),vec3(.80,.92,1.),smoothstep(0.,F_.w,q.y)),G.w*(1.-m.b));return c;}
void main(){vec3 c=x<.999?S(a,am,ta,pa,fa,ga,ha):vec3(0.);if(x>.001)c=mix(c,S(b,bm,tb,pb,fb,gb,hb),x);
 vec2 q=v-.5;c*=1.-dot(q,q)*.34;c*=dim;c=mix(c,vec3(.93,.945,.955),wh);o=vec4(clamp(c,0.,1.),1.);}`;
export function engine(cv,Q){
 const g=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance',desynchronized:true});if(!g)return null;
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 const P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,V));g.attachShader(P,sh(g.FRAGMENT_SHADER,F));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw Error(g.getProgramInfoLog(P));g.useProgram(P);
 const bf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,bf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(P,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
 const U={},n=g.getProgramParameter(P,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=g.getActiveUniform(P,i);U[u.name]=g.getUniformLocation(P,u.name)}['a','am','b','bm','n'].forEach((k,i)=>g.uniform1i(U[k],i));
 const an=g.getExtension('EXT_texture_filter_anisotropic');
 const tex=(im,rep)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);const w=rep?g.REPEAT:g.MIRRORED_REPEAT;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);an&&g.texParameteri(g.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
 const bind=(i,t)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t)};
 return{tex,noise(t){bind(4,t)},size(w,h){cv.width=w;cv.height=h;g.viewport(0,0,w,h)},draw(A,B,x,t,wh,dim){
  for(const[s,k,i]of[[A,'a',0],[B||A,'b',2]]){bind(i,s.tex);bind(i+1,s.mtex);g.uniform4fv(U['t'+k],s.T);g.uniform4fv(U['p'+k],s.P);g.uniform4fv(U['f'+k],s.F);g.uniform4fv(U['g'+k],s.G);g.uniform4fv(U['h'+k],s.H)}
  g.uniform1f(U.x,B?x:0);g.uniform1f(U.t,t);g.uniform1f(U.wh,wh);g.uniform1f(U.dim,dim);g.drawArrays(g.TRIANGLES,0,3)}}}
