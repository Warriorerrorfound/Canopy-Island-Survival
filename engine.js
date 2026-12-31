/* Small, dependency-free instanced WebGL renderer and mesh tools. */
(() => {
  'use strict';
  const V = (x=0,y=0,z=0) => [x,y,z];
  const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const len=a=>Math.hypot(...a), norm=a=>mul(a,1/(len(a)||1));
  const mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  const rgb=h=>{if(Array.isArray(h))return h;let n=parseInt(h.replace('#',''),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
  const tint=(h,s)=>rgb(h).map(v=>clamp(v*s,0,1));
  const blend=(a,b,t)=>rgb(a).map((v,i)=>mix(v,rgb(b)[i],t));
  const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function mm(a,b){let c=new Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
  function model(p=[0,0,0],s=[1,1,1],r=[0,0,0]){
    let [x,y,z]=r, cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
    let X=[cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1];
    let Y=[1,0,0,0,0,cx,sx,0,0,-sx,cx,0,0,0,0,1];
    let Z=[cz,sz,0,0,-sz,cz,0,0,0,0,1,0,0,0,0,1];
    let m=mm(mm(X,Y),Z);for(let j=0;j<3;j++)for(let i=0;i<3;i++)m[j*4+i]*=s[j];
    m[12]=p[0];m[13]=p[1];m[14]=p[2];return m;
  }
  function segment(a,b,r1,r2=r1){
    let y=norm(sub(b,a)), ref=Math.abs(y[2])>.94?[1,0,0]:[0,0,1];
    let x=norm(cross(y,ref)),z=cross(x,y),p=mul(add(a,b),.5),l=len(sub(b,a));
    return [x[0]*r1,x[1]*r1,x[2]*r1,0,y[0]*l,y[1]*l,y[2]*l,0,z[0]*r2,z[1]*r2,z[2]*r2,0,...p,1];
  }
  function look(eye,target){
    let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
    return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
  }
  function persp(fov,aspect,near,far){let f=1/Math.tan(fov/2),n=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*n,-1,0,0,2*far*near*n,0]}
  function ortho(r,near,far){return [1/r,0,0,0,0,1/r,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1]}
  function rotateAxis(axis,a){
    let [x,y,z]=norm(axis),c=Math.cos(a),s=Math.sin(a),t=1-c;
    return [t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1];
  }
  function around(p,axis,a){return mm(mm(model(p),rotateAxis(axis,a)),model(mul(p,-1)))}
  function random(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
  class Mesh {
    constructor(){this.p=[];this.n=[];this.c=[]}
    tri(a,b,c,col=[1,1,1],ns=null,cs=null){
      let n=norm(cross(sub(b,a),sub(c,a)));
      [a,b,c].forEach((p,i)=>{this.p.push(...p);this.n.push(...(ns?ns[i]:n));this.c.push(...(cs?rgb(cs[i]):rgb(col)))});
    }
    quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
  }
  function cylinder(top=1,n=9){
    let m=new Mesh();
    for(let i=0;i<n;i++){
      let a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;
      let u=[Math.cos(a),0,Math.sin(a)],v=[Math.cos(b),0,Math.sin(b)];
      let p=[u[0],-.5,u[2]],q=[v[0],-.5,v[2]],r=[v[0]*top,.5,v[2]*top],s=[u[0]*top,.5,u[2]*top];
      let un=norm([u[0],1-top,u[2]]),vn=norm([v[0],1-top,v[2]]);
      m.tri(p,r,q,[1,1,1],[un,vn,vn]);m.tri(p,s,r,[1,1,1],[un,un,vn]);
      m.tri([0,.5,0],r,s);m.tri([0,-.5,0],p,q);
    }return m;
  }
  function sphere(lat=7,lon=10,rough=0,seed=1){
    let m=new Mesh(),rnd=random(seed),phase=rnd()*6;
    function pt(i,j){let a=Math.PI*i/lat,b=2*Math.PI*j/lon;let n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
      let r=1+rough*(Math.sin(n[0]*9+phase)*Math.cos(n[2]*8+2*n[1])+Math.sin(n[1]*12+phase))*.5;return [mul(n,r),n]}
    for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){
      let [a,an]=pt(i,j),[b,bn]=pt(i+1,j),[c,cn]=pt(i+1,j+1),[d,dn]=pt(i,j+1);
      let col=tint([1,1,1],.87+.13*(.5+.5*Math.sin(i*17+j*9+seed)));
      if(i>0)m.tri(a,d,b,col,[an,dn,bn]);if(i<lat-1)m.tri(b,d,c,col,[bn,dn,cn]);
    }return m;
  }
  function loft(rings,n=14,power=1){
    let m=new Mesh();
    function p(i,j){let [y,x,z,off=0]=rings[i],a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      return [Math.sign(c)*Math.abs(c)**power*x,y,Math.sign(s)*Math.abs(s)**power*z+off]}
    function normal(i,j){
      let lo=p(Math.max(0,i-1),j),hi=p(Math.min(rings.length-1,i+1),j);
      let tangent=sub(p(i,j+.001),p(i,j-.001)),up=sub(hi,lo);
      return norm(cross(up,tangent));
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
      let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
      m.tri(a,b,c,[1,1,1],[normal(i,j),normal(i+1,j),normal(i+1,j+1)]);
      m.tri(a,c,d,[1,1,1],[normal(i,j),normal(i+1,j+1),normal(i,j+1)]);
    }return m;
  }
  function frond(seed=3,wide=false,low=false){
      let m=new Mesh(),r=random(seed),count=low?5:wide?8:7;
    function blade(base,tip,width,arch,steps,split,shade){
      let d=sub(tip,base),side=norm([-d[2],0,d[0]]);
      function p(t,u){
        let q=Math.max(0,Math.sin(Math.PI*t)),w=width*Math.pow(q,.72);
        if(split)w*=1-.24*Math.pow(Math.max(0,Math.sin(t*47+split)),18)*Math.abs(u);
        let c=add(add(base,mul(d,t)),[0,arch*q,0]);
        return add(add(c,mul(side,u*w)),[0,-Math.abs(u)*w*.32+Math.sin(t*45-Math.abs(u)*3)*w*.035*Math.abs(u),0]);
      }
      function n(t,u){
        let along=sub(p(clamp(t+.001,0,1),u),p(clamp(t-.001,0,1),u));
        let across=sub(p(t,clamp(u+.001,-1,1)),p(t,clamp(u-.001,-1,1)));
        let v=norm(cross(across,along));return Math.hypot(...v)<.1?[0,1,0]:v;
      }
      function col(t,u){
        let rib=Math.abs(u)<.06?1:.84-.10*Math.abs(u),vein=.96+.04*Math.cos(t*53-Math.abs(u)*4);
        return [rib*shade*vein,rib*shade*vein,Math.min(1,rib*shade*.89)];
      }
        let us=low?[-1,0,1]:wide?[-1,-.48,-.055,.055,.48,1]:[-1,0,1];
      for(let j=0;j<steps;j++)for(let k=0;k<us.length-1;k++){
        let t=j/steps,tt=(j+1)/steps,u=us[k],v=us[k+1];
        let a=p(t,u),b=p(t,v),c=p(tt,v),e=p(tt,u),na=n(t,u),nb=n(t,v),nc=n(tt,v),ne=n(tt,u);
        let ca=col(t,u),cb=col(t,v),cc=col(tt,v),ce=col(tt,u);
        m.tri(a,b,c,[1,1,1],[na,nb,nc],[ca,cb,cc]);m.tri(a,c,e,[1,1,1],[na,nc,ne],[ca,cc,ce]);
      }
    }
    for(let k=0;k<count;k++){
      let a=k*2.399+r()*.24,dx=Math.cos(a),dz=Math.sin(a),tx=-dz,tz=dx;
      let L=.69+r()*.57,H=.50+r()*.56,shade=.80+r()*.20;
      if(wide){
        blade([0,0,0],[dx*L,H*.76,dz*L],.18+r()*.07,H*.35,low?4:11,k+1,shade);
      }else{
        let tip=[dx*L,H*.76,dz*L];
        blade([0,0,0],tip,.013,H*.32,low?3:8,0,shade);
        for(let j=0;j<(low?3:6);j++)for(let side of [-1,1]){
          let t=.25+j*(low?.24:.115),yy=H*.76*t+H*.32*Math.sin(Math.PI*t);
          let base=[dx*L*t,yy,dz*L*t],len=L*(.18*(1-t)+.035);
          let end=add(base,[dx*len*.65+tx*side*len,len*.08,dz*len*.65+tz*side*len]);
          blade(base,end,len*.22,len*.09,low?2:4,0,shade);
        }
      }
    }
    return m;
  }
  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aColor;
  layout(location=3) in mat4 aModel; layout(location=7) in vec3 aTint;
  uniform mat4 uVP,uShadowVP; uniform float uTime; uniform float uKind;
  out vec3 vWorld; out vec3 vNormal; out vec3 vColor; out vec3 vLocal; out vec3 vObject;
  out float vLocalNy; out vec4 vShadow;
  void main(){
    vec4 w=aModel*vec4(aPos,1.0);
    if(uKind==3.0){w.x+=sin(uTime*1.25+w.z*.52+w.x*.3)*.07*max(aPos.y,0.0);w.z+=cos(uTime*.9+w.x*.4)*.035*max(aPos.y,0.0);}
    if(uKind==1.0){w.y+=sin(w.x*.6+uTime*1.1)*.035+cos(w.z*.7-uTime*.8)*.025;}
    mat3 M=mat3(aModel);
    vec3 scale2=vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]));
    vNormal=normalize(M*(aNormal/max(scale2,vec3(.0001))));
    vWorld=w.xyz;vColor=aColor*aTint;vLocal=aPos;
    vObject=aPos*sqrt(scale2);vLocalNy=aNormal.y;vShadow=uShadowVP*w;gl_Position=uVP*w;
  }`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 vWorld; in vec3 vNormal; in vec3 vColor; in vec3 vLocal; in vec3 vObject;
  in float vLocalNy; in vec4 vShadow;
  uniform vec3 uEye,uFog,uSun,uLight,uAmbient,uPoint;
  uniform float uTime,uKind,uMaterial,uFogNear,uFogFar,uPointPower,uShadowEnabled,uWet;
  uniform sampler2D uShadowMap;
  out vec4 outColor;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float shadowAmount(vec3 N,vec3 L){
    if(uShadowEnabled<.5)return 1.;
    vec3 p=vShadow.xyz/vShadow.w*.5+.5;
    if(p.x<.002||p.x>.998||p.y<.002||p.y>.998||p.z<0.||p.z>1.)return 1.;
    float bias=max(.00035,.0011*(1.-max(dot(N,L),0.))),sum=0.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      float d=texture(uShadowMap,p.xy+vec2(float(x),float(y))/2048.).r;
      sum+=p.z-bias<=d?1.:0.;
    }
    float edge=smoothstep(0.,.075,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
    return mix(1.,sum/9.,edge);
  }
  vec3 bumpNormal(vec3 N,float h,float amount){
    vec3 dx=dFdx(vWorld),dy=dFdy(vWorld),a=cross(dy,N),b=cross(N,dx);
    float det=dot(dx,a);
    if(abs(det)<1e-12)return N;
    vec3 grad=sign(det)*(dFdx(h)*a+dFdy(h)*b);
    return normalize(abs(det)*N-grad*amount);
  }
  void main(){
    vec3 N=normalize(vNormal);if(!gl_FrontFacing)N=-N;
    vec3 L=normalize(uSun);float d=max(dot(N,L),0.0);
    vec3 base=vColor;float heightField=0.,rough=.83;
    float detail=1.-smoothstep(9.,26.,length(vWorld-uEye));
    if(uMaterial==1.){
      float angle=atan(vLocal.z,vLocal.x);
      float fibers=noise(vec2(sin(angle*7.)*3.+cos(angle*3.),vObject.y*1.8));
      float groove=pow(abs(sin(angle*29.+fibers*4.)),8.);
      float endgrain=.5+.5*sin(length(vLocal.xz)*42.+noise(vLocal.xz*6.)*2.);
      heightField=mix(fibers*.55+groove*.45,endgrain,smoothstep(.72,.92,abs(vLocalNy)));
      base*=mix(.66,1.22,heightField);rough=.9;
      N=bumpNormal(N,heightField,.035*detail);
    }else if(uMaterial==2.){
      vec2 p=vWorld.xz*3.+vWorld.y*vec2(1.7,2.3);
      float fleck=noise(p*4.)*.4+noise(p)*.6;
      float vein=1.-smoothstep(.025,.12,abs(noise(p*.38)-.5));
      heightField=fleck*.75+vein*.25;base*=.73+fleck*.42+vein*.12;rough=.86;
      N=bumpNormal(N,heightField,.025*detail);
    }else if(uMaterial==3.){
      float vein=.5+.5*sin(vObject.y*24.+vObject.x*18.+noise(vWorld.xz*2.)*2.);
      heightField=noise(vWorld.xz*4.+vWorld.y)*.65+vein*.35;
      base*=.82+heightField*.29;rough=.66;
      N=bumpNormal(N,heightField,.012*detail);
    }else if(uMaterial==4.){
      float footprint=max(length(dFdx(vObject)),length(dFdy(vObject)));
      float weave=sin(vObject.y*210.)*sin((vObject.x+vObject.z)*190.)*(1.-smoothstep(.004,.016,footprint));
      heightField=weave*.18+noise(vObject.xy*27.)*.35;
      base*=1.+heightField*.15*detail;rough=.95;N=bumpNormal(N,heightField,.008*detail);
    }else if(uMaterial==5.){
      heightField=noise(vObject.xy*43.+vObject.z*17.);
      base*=.97+heightField*.06*detail;rough=.62;N=bumpNormal(N,heightField,.002*detail);
    }else if(uMaterial==6.){
      float footprint=max(length(dFdx(vObject)),length(dFdy(vObject)));
      float fine=1.-smoothstep(.0015,.008,footprint);
      float lock=noise(vec2((vObject.x+vObject.z)*34.,vObject.y*8.));
      float strand=.5+.5*sin((vObject.x+vObject.z)*240.+lock*8.);
      heightField=lock*.65+strand*.35*fine;
      base*=.82+lock*.23+(strand-.5)*.13*fine;
      rough=.61;N=bumpNormal(N,heightField,.0035*detail);
    }else if(uMaterial==7.){
      heightField=noise(vObject.xz*vec2(22.,2.5)+vObject.y*3.);
      base*=.73+heightField*.42;rough=.78;N=bumpNormal(N,heightField,.014*detail);
    }else if(uMaterial==8.){
      heightField=noise(vObject.xy*vec2(55.,20.)+vObject.z*24.);
      base*=.82+heightField*.27;rough=.9;N=bumpNormal(N,heightField,.009*detail);
    }else if(uMaterial==9.){
      heightField=noise(vObject.xy*vec2(90.,12.)+vObject.z*27.);
      base*=.94+heightField*.09;rough=.34;N=bumpNormal(N,heightField,.002*detail);
    }else if(uMaterial==10.){
      float footprint=max(length(dFdx(vObject)),length(dFdy(vObject)));
      float fine=1.-smoothstep(.002,.012,footprint);
      float guard=noise(vec2(vObject.x*125.+vObject.y*91.,vObject.z*24.));
      float under=noise(vec2(vObject.x*36.+vObject.y*27.,vObject.z*9.));
      heightField=guard*.65*fine+under*.35;
      base*=.87+under*.17+(guard-.5)*.17*fine;
      rough=.88;N=bumpNormal(N,heightField,.009*detail);
    }
    if(uKind==2.0){
      float grain=noise(vWorld.xz*7.0)*.09+noise(vWorld.xz*1.4)*.12;
      float canopy=noise(vWorld.xz*.26)*.62+noise(vWorld.xz*.83)*.38;
      base*=(.88+grain)*mix(.76,1.08,smoothstep(.30,.66,canopy));
      N=bumpNormal(N,grain,.06*detail);rough=.95;
    }
    if(uKind==1.0){
      float wave=sin(vWorld.x*2.0+uTime*.8+sin(vWorld.z*.9))*sin(vWorld.z*1.8-uTime*.7);
      N=normalize(N+vec3(wave*.10,0.,cos(vWorld.x*1.1+vWorld.z*2.+uTime)*.09));
      base*=.94+.10*wave;
      float radius=length(vWorld.xz);
      if(radius>75.&&radius<125.){
        float a=atan(vWorld.z,vWorld.x);
        float coast=100.+5.*sin(a*3.+.7)+3.*cos(a*5.-1.)+2.*sin(a*8.);
        float shore=radius-coast;
        float shallow=1.-smoothstep(2.,18.,shore);
        base=mix(base,vec3(.35,.67,.57),shallow*.38);
        float surf=abs(shore-3.5-sin(uTime*.9+a*18.)*.65);
        float foam=(1.-smoothstep(.16,.85,surf))*(.58+.42*wave);
        base=mix(base,vec3(.82,.86,.72),foam*.78);
      }
    }
    if(uWet>.01&&(uKind==2.||uMaterial==1.||uMaterial==2.||uMaterial==3.||uMaterial==4.||uMaterial==5.||uMaterial==6.||uMaterial==7.||uMaterial==8.||uMaterial==10.)){
      float damp=uWet*(.55+.45*noise(vWorld.xz*1.6));
      float wetRough = uMaterial == 5. ? 0.51 : (uMaterial == 4. ? 0.58 : (uMaterial == 6. ? 0.43 : 0.34));
      base *= 1. - damp * (uMaterial == 5. ? 0.06 : 0.16);
      rough = mix(rough, wetRough, damp * 0.85);
    }
    d=max(dot(N,L),0.);float shade=shadowAmount(N,L);
    base=pow(max(base,vec3(0.)),vec3(2.2));
    vec3 H=normalize(L+normalize(uEye-vWorld));
    float spec=pow(max(dot(N,H),0.),mix(75.,7.,rough))*(1.-rough)*.19*shade;
    vec3 lit=base*(uAmbient+uLight*d*shade)+uLight*spec;
    if(uMaterial==5.)lit+=base*vec3(1.,.55,.36)*.055*pow(max(dot(-N,L),0.),2.);
    if(uKind==3.0)lit+=base*.10*max(0.,dot(-N,L));
    vec3 P=uPoint-vWorld;float pd=length(P);
    lit+=base*vec3(1.,.48,.16)*uPointPower*max(dot(N,normalize(P)),.18)/(1.+pd*pd*.7);
    if(uKind==1.0){vec3 H=normalize(L+normalize(uEye-vWorld));lit+=uLight*vec3(.72,.83,.75)*pow(max(dot(N,H),0.),38.)*.48*shade;}
    if(uKind==4.0)lit=base*1.25;
    lit=pow(max(lit,vec3(0.)),vec3(1./2.2));
    float dist=length(vWorld-uEye);float fog=smoothstep(uFogNear,uFogFar,dist);
    outColor=vec4(mix(lit,uFog,fog),1.);
  }`;
  const depthV=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;layout(location=3) in mat4 aModel;
  uniform mat4 uShadowVP;uniform float uTime,uKind;
  void main(){vec4 w=aModel*vec4(aPos,1.);
    if(uKind==3.){w.x+=sin(uTime*1.25+w.z*.52+w.x*.3)*.07*max(aPos.y,0.);w.z+=cos(uTime*.9+w.x*.4)*.035*max(aPos.y,0.);}
    gl_Position=uShadowVP*w;}`;
  const depthF=`#version 300 es
  precision highp float;void main(){}`;
  const skyV=`#version 300 es
  out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p*2.-1.;gl_Position=vec4(uv,1.,1.);}`;
  const skyF=`#version 300 es
  precision highp float;in vec2 uv;out vec4 outColor;
  uniform vec3 uForward,uRight,uUp,uFog,uSun;uniform float uAspect,uTan,uTime,uStorm,uNight;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 ray=normalize(uForward+uRight*uv.x*uAspect*uTan+uUp*uv.y*uTan);
    float h=clamp(ray.y*1.5,0.,1.);
    vec3 top=mix(vec3(.26,.55,.62),vec3(.055,.10,.20),uNight);
    vec3 col=mix(uFog,top,pow(h,.65));
    float sun=max(dot(ray,normalize(uSun)),0.);
    float gold=1.-smoothstep(.12,.60,uSun.y);
    vec3 sunlight=mix(vec3(1.,.82,.50),vec3(1.,.52,.22),gold);
    col+=sunlight*pow(sun,12.)*(.23+gold*.23)*(1.-uNight);
    col+=mix(vec3(1.,.92,.68),sunlight,gold)*smoothstep(.9975,.9987,sun)*.8*(1.-uStorm)*(1.-uNight);
    if(ray.y>.005){vec2 p=ray.xz/(ray.y+.12)*2.1+vec2(uTime*.007,uTime*.002);
      float n=noise(p)*.53+noise(p*2.1)*.27+noise(p*4.2)*.14+noise(p*8.4)*.06;
      float cloud=smoothstep(.46-uStorm*.13,.75-uStorm*.10,n)*smoothstep(.005,.14,ray.y);
      float rim=pow(sun,10.)*(1.-uNight);
      vec3 cloudColor=mix(vec3(.87,.89,.78),vec3(.30,.36,.37),uStorm);
      cloudColor=mix(cloudColor,sunlight,rim*(.25+gold*.48));
      col=mix(col,cloudColor,cloud*(.58+uStorm*.35)*(1.-uNight*.65));}
    outColor=vec4(col,1.);
  }`;
  const postV=`#version 300 es
  precision highp float;
  out vec2 uv;
  void main(){
    vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
  }`;
  const postF=`#version 300 es
  precision highp float;
  uniform sampler2D uScene;uniform vec2 texel,uSunUV;uniform float uRays;
  in vec2 uv;out vec4 color;
  float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){
    vec3 c=texture(uScene,uv).rgb;
    float m=luma(c);
    float n=luma(texture(uScene,uv+vec2(0.,texel.y)).rgb);
    float s=luma(texture(uScene,uv-vec2(0.,texel.y)).rgb);
    float e=luma(texture(uScene,uv+vec2(texel.x,0.)).rgb);
    float w=luma(texture(uScene,uv-vec2(texel.x,0.)).rgb);
    float range=max(m,max(max(n,s),max(e,w)))-min(m,min(min(n,s),min(e,w)));
    if(range>=max(.035,m*.095)){
      vec2 dir=vec2(n-s,w-e);
      dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.035),vec2(-2.),vec2(2.))*texel*.65;
      vec3 aa=.5*(texture(uScene,uv+dir*.33).rgb+texture(uScene,uv-dir*.33).rgb);
      c=mix(c,aa,.72);
    }
    if(uRays>.001){
      vec2 stepUV=(uSunUV-uv)/9.;vec2 p=uv;float rays=0.;
      for(int i=0;i<8;i++){
        p+=stepUV;
        vec3 v=texture(uScene,clamp(p,vec2(0.),vec2(1.))).rgb;
        rays+=smoothstep(.73,.96,min(v.r,v.g))*smoothstep(.02,.18,v.r-v.b);
      }
      c+=vec3(1.,.74,.39)*rays*.125*uRays*exp(-length(uv-uSunUV)*1.8);
    }
    color=vec4(c,1.);
  }`;
  class Renderer {
    constructor(canvas){
      this.canvas=canvas;let gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
      if(!gl)throw Error('WebGL 2 is required');this.gl=gl;this.meshes={};
      const prog=(v,f)=>{let p=gl.createProgram();for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
      this.main=prog(vertex,fragment);this.sky=prog(skyV,skyF);this.loc=new Map();
      this.shadow=null;this.shadowVP=identity();this.shadowAt=-100;this.shadowEye=null;
      this.quality='auto';this.scale=1.0;this.frameMs=16.7;this.adjustAt=0;this.lastFrame=0;this.shadowSize=1536;
      try{
        let tex=gl.createTexture();
        if(tex){
          let fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,this.shadowSize,this.shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
          for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
          for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
          gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
          gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)this.shadow={tex,fb,program:prog(depthV,depthF)};
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);
        }
      }catch(e){gl.bindFramebuffer(gl.FRAMEBUFFER,null);console.warn('Shadow map unavailable',e)}
      this.post=null;
      try{this.post={program:prog(postV,postF),width:0,height:0}}catch(e){console.warn('Post-processing unavailable',e)}
      gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    }
    releasePost(){
      let gl=this.gl,p=this.post;if(!p)return;
      if(p.target)gl.deleteFramebuffer(p.target);if(p.ms)gl.deleteFramebuffer(p.ms);
      if(p.tex)gl.deleteTexture(p.tex);
      for(let b of [p.color,p.depth])if(b)gl.deleteRenderbuffer(b);
      p.target=p.ms=p.tex=p.color=p.depth=null;p.width=p.height=0;
    }
    sceneTarget(w,h){
      let gl=this.gl,p=this.post;if(!p)return null;
      if(p.width===w&&p.height===h)return p;
      this.releasePost();
      try{
        p.target=gl.createFramebuffer();p.tex=gl.createTexture();
        if(!p.target||!p.tex)throw Error('Framebuffer allocation failed');
        gl.bindTexture(gl.TEXTURE_2D,p.tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
        for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER,p.target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,p.tex,0);
        let samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)||0);
        if(samples>=2){
          try{
            p.ms=gl.createFramebuffer();p.color=gl.createRenderbuffer();p.depth=gl.createRenderbuffer();
            if(!p.ms||!p.color||!p.depth)throw Error('Multisample allocation failed');
            gl.bindFramebuffer(gl.FRAMEBUFFER,p.ms);
            gl.bindRenderbuffer(gl.RENDERBUFFER,p.color);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,w,h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,p.color);
            gl.bindRenderbuffer(gl.RENDERBUFFER,p.depth);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,p.depth);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Multisample framebuffer incomplete');
          }catch(e){
            if(p.ms)gl.deleteFramebuffer(p.ms);
            if(p.color)gl.deleteRenderbuffer(p.color);if(p.depth)gl.deleteRenderbuffer(p.depth);
            p.ms=p.color=p.depth=null;
          }
        }
        if(!p.ms){
          gl.bindFramebuffer(gl.FRAMEBUFFER,p.target);
          p.depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,p.depth);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,p.depth);
        }
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer');
        p.width=w;p.height=h;return p;
      }catch(e){
        this.releasePost();this.post=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        console.warn('Post-processing unavailable',e);return null;
      }
    }
    present(p,w,h,sunUV=[.5,.5],rays=0){
      let gl=this.gl;
      if(p.ms){
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,p.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,p.target);
        gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
      gl.disable(gl.DEPTH_TEST);gl.useProgram(p.program);gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.tex);
      gl.uniform1i(gl.getUniformLocation(p.program,'uScene'),0);
      gl.uniform2f(gl.getUniformLocation(p.program,'texel'),1/w,1/h);
      gl.uniform2f(gl.getUniformLocation(p.program,'uSunUV'),sunUV[0],sunUV[1]);
      gl.uniform1f(gl.getUniformLocation(p.program,'uRays'),rays);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    }
    uniform(p,n,v){let gl=this.gl,k=p+':'+n;let cache=this.loc.get(p);if(!cache){cache={};this.loc.set(p,cache)}let l=cache[n];if(l===undefined)l=cache[n]=gl.getUniformLocation(p,n);if(l===null)return;
      if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===16)gl.uniformMatrix4fv(l,false,v);else gl.uniform3fv(l,v);
    }
    register(name,m,kind=0,material=null){
      let gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);
      for(let [i,arr] of [m.p,m.n,m.c].entries()){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)}
      let ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);
      for(let j=0;j<4;j++){gl.enableVertexAttribArray(3+j);gl.vertexAttribPointer(3+j,4,gl.FLOAT,false,76,j*16);gl.vertexAttribDivisor(3+j,1)}
      gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,3,gl.FLOAT,false,76,64);gl.vertexAttribDivisor(7,1);
      const mats={taper:1,cyl:1,cone:1,rock:2,crown:3,fern:3,broad:3,grass:3,box:7,skin:5,skinSmall:5,skinLimb:5,hair:6,fabric:4,torso:4,clothLimb:4,leather:7,leatherSmall:7,leatherLimb:7,fur:8};
      this.meshes[name]={vao,ib,bound:ib,count:m.p.length/3,kind,material:material??mats[name]??0,staticData:null};
    }
    setStatic(batches){for(let [name,m] of Object.entries(this.meshes)){m.staticList=(name==='disc'&&this.shadow)?[]:batches[name]||[];m.staticData=null;}this.cullEye=null;this.shadowAt=-100;this.shadowEye=null;}
    cull(cam){
      let e=cam.eye,f=norm(sub(cam.target,cam.eye));f=norm([f[0],0,f[2]]);
      if(this.cullEye&&len(sub(e,this.cullEye))<3&&dot(f,this.cullForward)>.99)return;
      this.cullEye=e.slice();this.cullForward=f;
        const lod={crown:['crownFar',38],fern:['fernFar',21],broad:['broadFar',24]};
      for(let [name,m] of Object.entries(this.meshes)){
          if(['crownFar','fernFar','broadFar'].includes(name))continue;
        if(!m.staticList)continue;
        let a=m.staticList;
        if(!['terrain','ocean','pond'].includes(name))a=a.filter(([mat])=>{
          let dx=mat[12]-e[0],dz=mat[14]-e[2],d=Math.hypot(dx,dz);
          let radius=Math.max(Math.hypot(mat[0],mat[1],mat[2]),Math.hypot(mat[4],mat[5],mat[6]),Math.hypot(mat[8],mat[9],mat[10]));
          return d<125+radius&&(d<17+radius||dx*f[0]+dz*f[2]>-.15*d-radius*2);
        });
          let distance=([mat])=>Math.hypot(mat[12]-e[0],mat[14]-e[2]);
          if(lod[name]){
            let [farName,limit]=lod[name],far=a.filter(v=>distance(v)>=limit);
            a=a.filter(v=>distance(v)<limit);
            let farMesh=this.meshes[farName];
            farMesh.staticData=this.pack(far);farMesh.shadowData=this.pack(far.filter(v=>distance(v)<57));
          }
          m.staticData=this.pack(a);
          let nearby=name==='terrain'?a:a.filter(v=>distance(v)<57);
        m.shadowData=this.pack(nearby);
      }
    }
    pack(arr){let out=new Float32Array(arr.length*19);arr.forEach((o,i)=>{out.set(o[0],i*19);out.set(rgb(o[1]),i*19+16)});return out}
    bindInstances(m,data,cache){
      let gl=this.gl,buffer=m.ib;
      gl.bindVertexArray(m.vao);
      if(cache){
        if(!m[cache+'Buffer'])m[cache+'Buffer']=gl.createBuffer();
        buffer=m[cache+'Buffer'];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      if(!cache||m[cache+'Source']!==data){
        gl.bufferData(gl.ARRAY_BUFFER,data,cache?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
        if(cache)m[cache+'Source']=data;
      }
      if(m.bound!==buffer){
        for(let j=0;j<4;j++)gl.vertexAttribPointer(3+j,4,gl.FLOAT,false,76,j*16);
        gl.vertexAttribPointer(7,3,gl.FLOAT,false,76,64);m.bound=buffer;
      }
    }
    drawBatch(name,data){let gl=this.gl,m=this.meshes[name];if(!m||!data||!data.length)return;
      this.bindInstances(m,data,data===m.staticData?'static':null);
      this.uniform(this.main,'uKind',m.kind);this.uniform(this.main,'uMaterial',m.material);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,data.length/19);
    }
    drawShadow(name,data){
      let gl=this.gl,m=this.meshes[name];if(!data||!data.length||['ocean','pond','disc','grass','glow','rainDrop','rainRing','dropBead'].includes(name))return;
      this.bindInstances(m,data,data===m.shadowData?'shadow':null);
      this.uniform(this.shadow.program,'uKind',m.kind);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,data.length/19);
    }
    updateShadow(cam,env,packed,time){
      if(!this.shadow)return;
      if(this.shadowEye&&len(sub(cam.eye,this.shadowEye))<.9&&time-this.shadowAt<(this.quality==='performance'?.30:.14))return;
      let gl=this.gl,s=this.shadow,f=norm(sub(cam.target,cam.eye)),center=add(cam.eye,mul(f,9));
      center[1]=cam.eye[1]-1.5;
      let eye=add(center,mul(env.sun,82));
      this.shadowVP=mm(ortho(36,.1,165),look(eye,center));
      this.shadowAt=time;this.shadowEye=cam.eye.slice();
        gl.bindFramebuffer(gl.FRAMEBUFFER,s.fb);gl.viewport(0,0,this.shadowSize,this.shadowSize);
      gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(s.program);
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);
      this.uniform(s.program,'uShadowVP',this.shadowVP);this.uniform(s.program,'uTime',time);
      for(let [name,m] of Object.entries(this.meshes)){
        this.drawShadow(name,m.shadowData);this.drawShadow(name,packed[name]);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    render(cam,env,dynamic,time){
      this.cull(cam);
      let packed={};for(let [n,a] of Object.entries(dynamic))packed[n]=this.pack(a);
      this.updateShadow(cam,env,packed,time);
      let now=performance.now();
      if(this.lastFrame){let delta=clamp(now-this.lastFrame,1,100);this.frameMs=this.frameMs*.94+delta*.06}
      this.lastFrame=now;
      if(this.quality==='auto'&&now-this.adjustAt>1200){
        if(this.frameMs>26)this.scale=Math.max(.65,this.scale-.07);
        else if(this.frameMs<19)this.scale=Math.min(1.15,this.scale+.035);
        this.adjustAt=now;
      }
      let scale=this.quality==='ultra'?1.45:this.quality==='high'?1.10:this.quality==='performance'?.72:this.scale;
      let gl=this.gl,c=this.canvas,dpr=Math.min(devicePixelRatio||1,2)*scale;
      let pixels=Math.max(1,c.clientWidth*c.clientHeight*dpr*dpr),cap=this.quality==='ultra'?10000000:this.quality==='high'?6500000:this.quality==='performance'?3000000:4500000;
      dpr*=Math.min(1,Math.sqrt(cap/pixels));
      let w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
      if(c.width!==w||c.height!==h){c.width=w;c.height=h}
      let post=this.sceneTarget(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,post?(post.ms||post.target):null);gl.viewport(0,0,w,h);
      let forward=norm(sub(cam.target,cam.eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),aspect=w/h,fov=cam.fov||Math.PI/3;
      gl.clearColor(...env.fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);gl.useProgram(this.sky);gl.bindVertexArray(null);
      for(let [k,v] of Object.entries({uForward:forward,uRight:right,uUp:up,uFog:env.fog,uSun:env.sun,uAspect:aspect,uTan:Math.tan(fov/2),uTime:time,uStorm:env.storm,uNight:env.night}))this.uniform(this.sky,k,v);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.useProgram(this.main);
      let vp=mm(persp(fov,aspect,.08,360),look(cam.eye,cam.target));
      if(this.shadow){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.shadow.tex)}
      for(let [k,v] of Object.entries({uVP:vp,uShadowVP:this.shadowVP,uShadowEnabled:this.shadow?1:0,uWet:env.storm,uEye:cam.eye,uFog:env.fog,uSun:env.sun,uLight:env.light,uAmbient:env.ambient,uTime:time,uFogNear:env.fogNear,uFogFar:env.fogFar,uPoint:env.point||[0,-100,0],uPointPower:env.pointPower||0}))this.uniform(this.main,k,v);
      for(let [name,m] of Object.entries(this.meshes)){if(m.staticData)this.drawBatch(name,m.staticData);if(packed[name])this.drawBatch(name,packed[name]);}
      if(post){
        let facing=dot(env.sun,forward),den=Math.max(.001,facing)*Math.tan(fov/2);
        let uv=[.5+.5*dot(env.sun,right)/(den*aspect),.5+.5*dot(env.sun,up)/den];
        let visible=facing>0&&uv[0]>-.15&&uv[0]<1.15&&uv[1]>-.15&&uv[1]<1.15;
        this.present(post,w,h,uv,visible?.24*(1-env.night)*(1-env.storm*.8):0);
      }
    }
  }
  const put=(batch,name,m,col)=>{(batch[name]||(batch[name]=[])).push([m,rgb(col)])};
  window.G={V,add,sub,mul,dot,cross,len,norm,mix,clamp,smooth,rgb,tint,blend,identity,mm,model,segment,around,random,Mesh,cylinder,sphere,loft,frond,Renderer,put};
})();
