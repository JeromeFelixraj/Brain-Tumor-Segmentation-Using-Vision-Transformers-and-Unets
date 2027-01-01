import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
const V=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export function makePost(R,cam,Q){
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:Q.msaa});rt.depthTexture=new T.DepthTexture(4,4);rt.depthTexture.type=T.UnsignedIntType;
 const C=new EffectComposer(R,rt),rp=new RenderPass(new T.Scene(),cam);C.addPass(rp);
 // camera motion blur: rebuild each pixel's world position from depth, project it with last frame's camera, smear along the difference
 const mb=new ShaderPass(new T.ShaderMaterial({defines:{S:Q.blur},uniforms:{tDiffuse:{value:null},dep:{value:null},inv:{value:new T.Matrix4()},prev:{value:new T.Matrix4()},k:{value:.5},off:{value:0}},vertexShader:V,
  fragmentShader:`uniform sampler2D tDiffuse,dep;uniform mat4 inv,prev;uniform float k,off;varying vec2 vUv;float r(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
  void main(){float d=texture2D(dep,vUv).r;vec4 c=vec4(vUv*2.-1.,d*2.-1.,1.),w=inv*c;w/=w.w;vec4 q=prev*w;vec2 v=(c.xy-q.xy/q.w)*.5*k*(1.-off);float l=length(v);v*=min(1.,.07/max(l,1e-5));
   vec3 o=vec3(0.);float j=r(gl_FragCoord.xy);if(l<.0006){gl_FragColor=texture2D(tDiffuse,vUv);return;}for(int i=0;i<S;i++){float t=(float(i)+j)/float(S)-.5;o+=min(texture2D(tDiffuse,clamp(vUv+v*t,0.,1.)).rgb,vec3(30.));}gl_FragColor=vec4(o/float(S),1.);}`}));C.addPass(mb);
 const bl=new UnrealBloomPass(new T.Vector2(256,256),.22,.55,1.15);bl.highPassUniforms.smoothWidth.value=2.2;C.addPass(bl);
 const gr=new ShaderPass(new T.ShaderMaterial({uniforms:{tDiffuse:{value:null},ex:{value:1},veil:{value:0},vc:{value:new T.Color(.93,.96,1.)},t:{value:0},asp:{value:1.6},fade:{value:0}},vertexShader:V,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float ex,veil,t,asp,fade;uniform vec3 vc;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+3.1;a*=.5;}return s;}
  vec3 agx(vec3 v){const mat3 M=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142);v=max(M*v,vec3(1e-10));v=clamp((log2(v)+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
   float l=pow(dot(v,vec3(.2126,.7152,.0722)),1.42);v=pow(max(v,0.),vec3(1.42));v=l+(v-l)*1.30;const mat3 I=mat3(1.196879,-.0528968,-.0529716,-.0980208,1.151903,-.0980434,-.0990297,-.0989611,1.151073);return clamp(I*v,0.,1.);}
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*ex;if(veil>.001){vec2 p=(vUv-.5)*vec2(asp,1.);float z=1./(.25+veil);float f=fb(p*2.6*z+vec2(t*.03,veil*1.7))*.75+fb(p*6.*z-veil)*.35;float m=smoothstep(1.-veil*1.3,1.38-veil*1.3,f+.22);float sh=fb(p*2.6*z+vec2(t*.03+.05,veil*1.7+.07))*.75;c=mix(c,vc*(2.6+(f-sh)*5.5+f*2.2),m);}
   c=agx(c);vec2 q=vUv-.5;c*=1.-dot(q,q)*.28;c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.012;c*=1.-fade;gl_FragColor=vec4(c,1.);}`}));C.addPass(gr);
 const pv=new T.Matrix4(),cur=new T.Matrix4();let have=false;
 return{C,bl,gr,reset(){have=false},render(scene,camera,dt){rp.scene=scene;rp.camera=camera;cur.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);mb.uniforms.inv.value.copy(cur).invert();mb.uniforms.prev.value.copy(have?pv:cur);mb.uniforms.k.value=Math.min(1,.5*.0167/Math.max(dt,.004))*1.25;
   C.render(dt);pv.copy(cur);have=true},depth(){const o=mb.render;mb.render=function(r,w,rd,a,b){this.uniforms.dep.value=rd.depthTexture;o.call(this,r,w,rd,a,b)}}}}
