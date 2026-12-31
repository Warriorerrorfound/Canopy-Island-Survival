/* Deterministic island generation. All scenery is built locally from meshes. */
(() => {
  'use strict';
  const {Mesh,model,segment,put,random,rgb,tint,blend,mix,clamp,smooth,identity}=G;
  const R=random(48271), rand=(a,b)=>mix(a,b,R()), pick=a=>a[Math.floor(R()*a.length)];
  function hash(x,z){let n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)}
  function noise(x,z){let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
  function coast(x,z){let a=Math.atan2(z,x);return 100+5*Math.sin(a*3+.7)+3*Math.cos(a*5-1)+2*Math.sin(a*8)}
  const pond=[-20,7];
  function height(x,z){
    let d=Math.hypot(x,z),edge=coast(x,z)-d;
    let hills=(noise(x*.025+2,z*.025-3)*2.6+noise(x*.067,z*.067)*1.25+noise(x*.19,z*.19)*.35);
    let ridge=7*Math.exp(-((x+12)**2/1250+(z+54)**2/550));
    let h=2.2+hills+ridge;
    h=mix(-3.8,h,smooth(-13,14,edge));
    let beach=1.1+noise(x*.12,z*.12)*.18;
    if(edge>-5&&edge<11)h=mix(beach,h,smooth(3,14,edge));
    h=mix(-3.8,h,smooth(-13,-2,edge));
    let pd=Math.hypot((x-pond[0])*1.05,(z-pond[1])*1.3);
    h=mix(-.45,h,smooth(5,10,pd));
    let flat=1-smooth(8,19,Math.hypot(x,z-28));
    return mix(h,3.35+noise(x*.22,z*.22)*.12,flat);
  }
  function groundColor(x,z,y){
    let edge=coast(x,z)-Math.hypot(x,z), n=noise(x*.14,z*.14), broad=noise(x*.044+7,z*.044);
    let green=blend('#405537','#68764b',broad*.65+n*.35);
    let dark=blend(green,'#38482e',smooth(.60,.9,n)*.30);
    let sand=blend('#a18e63','#d3bd86',n*.5+broad*.5);
    let c=blend(sand,dark,smooth(5,15,edge));
    let trail=Math.abs(x-3*Math.sin(z*.09));
    let t=(1-smooth(1.2,3.4,trail))*(1-smooth(26,39,z))*(1-smooth(47,62,-z));
    c=blend(c,'#9a875e',t*.55);
    let pd=Math.hypot((x-pond[0])*1.05,(z-pond[1])*1.3);
    return blend(c,'#9e895f',(1-smooth(7,11,pd))*.75);
  }
  function terrain(){
    let m=new Mesh(),step=1.6,N=170,pts=[],cols=[],ns=[];
    for(let j=0;j<=N;j++){pts[j]=[];cols[j]=[];ns[j]=[];for(let i=0;i<=N;i++){
      let x=(i-N/2)*step,z=(j-N/2)*step,y=height(x,z);
      pts[j][i]=[x,y,z];cols[j][i]=groundColor(x,z,y);
      let dx=height(x+.18,z)-height(x-.18,z),dz=height(x,z+.18)-height(x,z-.18),l=Math.hypot(dx,.36,dz);
      ns[j][i]=[-dx/l,.36/l,-dz/l];
    }}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      let ids=[[j,i],[j+1,i],[j+1,i+1],[j,i+1]];
      for(let tri of [[0,1,2],[0,2,3]]){
        let a=tri.map(k=>ids[k]);m.tri(...a.map(([v,u])=>pts[v][u]),[1,1,1],a.map(([v,u])=>ns[v][u]),a.map(([v,u])=>cols[v][u]));
      }
    }return m;
  }
  function water(){
    let m=new Mesh(),n=90,s=8;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let x=(i-n/2)*s,z=(j-n/2)*s,a=[x,0,z],b=[x,0,z+s],c=[x+s,0,z+s],d=[x+s,0,z];
      m.quad(a,b,c,d,'#529c96');
    }return m;
  }
  function disc(n=20){
    let m=new Mesh();for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
      m.tri([0,0,0],[Math.cos(b),0,Math.sin(b)],[Math.cos(a),0,Math.sin(a)])}return m;
  }
  function box(){
    let m=new Mesh(),v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
    for(let f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])m.quad(...f.map(i=>v[i]));return m;
  }
  function grass(){
    let m=new Mesh(),r=random(93);
    for(let i=0;i<11;i++){let a=r()*6.28,dx=Math.cos(a),dz=Math.sin(a),x=dx*r()*.22,z=dz*r()*.22,h=.19+r()*.39,w=.025+r()*.025;
      let l=[x-dz*w,0,z+dx*w],rr=[x+dz*w,0,z-dx*w],mid=[x+dx*.06,h*.55,z+dz*.06],tip=[x+dx*.18,h,z+dz*.18];
      m.tri(l,rr,mid,'#a2ad73');m.tri(l,mid,tip,'#d0d39b');m.tri(mid,rr,tip,'#aab575');
    }return m;
  }
  function canopy(low=false){
    let m=new Mesh(),r=random(644);
    function append(src,center,scale,brightness){
      for(let i=0;i<src.p.length;i+=3){
        m.p.push(center[0]+src.p[i]*scale[0],center[1]+src.p[i+1]*scale[1],center[2]+src.p[i+2]*scale[2]);
        let n=[src.n[i]/scale[0],src.n[i+1]/scale[1],src.n[i+2]/scale[2]],l=Math.hypot(...n)||1;
        m.n.push(n[0]/l,n[1]/l,n[2]/l);
        m.c.push(src.c[i]*brightness,src.c[i+1]*brightness,src.c[i+2]*brightness);
      }
    }
    append(G.sphere(5,9,.32,8),[0,0,0],[.48,.53,.48],.70);
    let lobe=G.sphere(low?3:4,low?5:7,.35,37),lobes=low?5:8;
    for(let i=0;i<lobes;i++){
      let a=i*2.399,yy=(i/(lobes-1)-.5)*.85,rr=.52+r()*.13;
      append(lobe,[Math.cos(a)*rr*.78,yy*.76,Math.sin(a)*rr*.78],[.26+r()*.12,.27+r()*.15,.26+r()*.12],.72+r()*.14);
    }
    for(let i=0;i<(low?32:125);i++){
      let a=i*2.399+r()*.34,y=r()*1.35-.63,rr=(.72+r()*.16)*Math.sqrt(Math.max(.15,1-y*y));
      let base=[Math.cos(a)*rr,y,Math.sin(a)*rr],angle=a+(r()-.5)*1.8,dx=Math.cos(angle),dz=Math.sin(angle);
      let length=.13+r()*.15,width=length*(.19+r()*.13),rise=(r()-.30)*.15;
      let prev=null,shade=.70+r()*.28;
      let segments=low?2:4;
      for(let j=0;j<=segments;j++){
        let t=j/segments,w=width*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.73);
        let c=[base[0]+dx*length*t,base[1]+rise*t+.045*Math.sin(t*Math.PI),base[2]+dz*length*t];
        let left=[c[0]-dz*w,c[1]-w*.22,c[2]+dx*w],right=[c[0]+dz*w,c[1]-w*.22,c[2]-dx*w];
        if(prev){
          let col=[shade*.90,shade,shade*.83],dark=[shade*.75,shade*.88,shade*.73];
          m.quad(prev[0],left,c,prev[1],col);m.quad(prev[1],c,right,prev[2],dark);
        }
        prev=[left,c,right];
      }
    }
    return m;
  }
  function barkTrunk(){
    let m=new Mesh(),n=22,rows=9;
    function p(t,a){
      let taper=1-.28*t,groove=1+.095*Math.sin(a*7+t*2)+.055*Math.sin(a*13-t*3);
      let rad=taper*groove*(1+.12*Math.exp(-t*12));
      return [Math.cos(a)*rad,t-.5,Math.sin(a)*rad];
    }
    function normal(t,a){
      let up=G.sub(p(Math.min(1,t+.001),a),p(Math.max(0,t-.001),a));
      let side=G.sub(p(t,a+.001),p(t,a-.001));return G.norm(G.cross(up,side));
    }
    for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
      let t=i/rows,tt=(i+1)/rows,a=j*6.2831853/n,b=(j+1)*6.2831853/n;
      let v=[p(t,a),p(tt,a),p(tt,b),p(t,b)],ns=[normal(t,a),normal(tt,a),normal(tt,b),normal(t,b)];
      m.tri(v[0],v[1],v[2],[1,1,1],[ns[0],ns[1],ns[2]]);
      m.tri(v[0],v[2],v[3],[1,1,1],[ns[0],ns[2],ns[3]]);
    }
    return m;
  }
  function litter(){
    let m=new Mesh(),r=random(912);
    for(let i=0;i<6;i++){
      let a=r()*6.283,x=(r()-.5)*.75,z=(r()-.5)*.75,dx=Math.cos(a)*(.10+r()*.08),dz=Math.sin(a)*(.10+r()*.08);
      let base=[x-dx,.01,z-dz],tip=[x+dx,.012,z+dz],mid=[x,.035,z],l=[x-dz*.46,.012,z+dx*.46],rr=[x+dz*.46,.012,z-dx*.46];
      m.tri(base,l,mid,'#bdad73');m.tri(l,tip,mid,'#d1bb79');m.tri(base,mid,rr,'#958d55');m.tri(mid,tip,rr,'#b5a369');
    }return m;
  }
  function register(renderer){
    renderer.register('terrain',terrain(),2);renderer.register('ocean',water(),1);
    renderer.register('sphere',G.sphere(8,11));renderer.register('small',G.sphere(5,8));
    renderer.register('rock',G.sphere(7,11,.36,31));renderer.register('crown',canopy(),3);
    renderer.register('crownFar',canopy(true),3,3);
    renderer.register('cyl',G.cylinder(1,9));renderer.register('taper',G.cylinder(.72,9));
    renderer.register('barkTrunk',barkTrunk(),0,1);
    renderer.register('cone',G.cylinder(.05,9));renderer.register('box',box());renderer.register('disc',disc());
    renderer.register('fern',G.frond(77,false),3);renderer.register('broad',G.frond(28,true),3);
    renderer.register('fernFar',G.frond(77,false,true),3,3);renderer.register('broadFar',G.frond(28,true,true),3,3);
    renderer.register('grass',grass(),3);
    renderer.register('litter',litter(),0,3);
  }
  let stat={},treeParts=[],trees=[],rocks=[],nodes=[],animals=[],nextId=1;
  function S(name,m,c){put(stat,name,m,c)}
  function shadow(x,z,rx,rz,level=0){let y=height(x,z)+.035+level;S('disc',model([x,y,z],[rx,1,rz]),'#35452e')}
  function tree(x,z){
    let y=height(x,z),H=rand(10,17),r=rand(.49,.84),leanX=rand(-1.2,1.2),leanZ=rand(-1.1,1.1),id=nextId++;
    let parts=[],T=(name,m,c)=>parts.push([name,m,rgb(c)]);
    let base=[x,y,z],mid=[x+leanX*.36,y+H*.55,z+leanZ*.36],top=[x+leanX,y+H,z+leanZ];
    if(hash(x+43,z)>.76){
      r*=.68;
      let bend=[x+leanX*.18,y+H*.32,z+leanZ*.18];
      T('barkTrunk',segment(base,bend,r),'#796a4e');
      T('barkTrunk',segment(bend,mid,r*.79),'#857453');
      T('barkTrunk',segment(mid,top,r*.58),'#8b7955');
      for(let k=0;k<5;k++){
        let f=k/5,px=mix(x,top[0],f),pz=mix(z,top[2],f),py=y+H*f;
        T('cyl',model([px,py+.25,pz],[r*(1-f*.42)*1.06,.10,r*(1-f*.42)*1.06]),'#675b41');
      }
      T('broad',model(top,[3.5,2.0,3.5],[0,R()*6.28,0]),'#63894b');
      T('fern',model([top[0],top[1]-.18,top[2]],[3.6,1.4,3.6],[0,R()*6.28,0]),'#527945');
      for(let k=0;k<3;k++)T('small',model([top[0]+Math.cos(k*2.1)*.26,top[1]-.26,top[2]+Math.sin(k*2.1)*.26],[.2,.24,.2]),'#817242');
      treeParts.push({id,parts});trees.push({id,x,z,y,r,cut:false});
      S('taper',model([x,y+.22,z],[r*1.08,.44,r*1.08]),'#786246');shadow(x,z,r*3.3,r*3.1);
      return;
    }
    T('barkTrunk',segment(base,mid,r),pick(['#69583e','#766148','#64573f']));
    T('barkTrunk',segment(mid,top,r*.73),'#77634a');
    for(let k=0;k<5;k++){
      let a=k*1.257+R()*.3,ex=x+Math.cos(a)*r*2.4,ez=z+Math.sin(a)*r*2.4;
      T('taper',segment([ex,height(ex,ez)+.03,ez],[x,y+rand(.8,1.8),z],r*.34),'#65583e');
    }
    let greens=['#426c42','#517847','#5c8049','#3b6845','#66834b'];
    for(let k=0;k<4;k++){
      let a=k*1.57+R()*.6,rr=rand(2,3.6),end=[top[0]+Math.cos(a)*rr,y+H-rand(.5,2.8),top[2]+Math.sin(a)*rr];
      T('taper',segment([mid[0],y+H*.7,mid[2]],end,r*.4),'#6b593f');
      T('crown',model(end,[rand(2.5,4.2),rand(1.7,2.7),rand(2.5,4.2)],[0,R()*6,0]),pick(greens));
    }
    T('crown',model([top[0],top[1]+.3,top[2]],[3.7,2.5,3.5]),pick(greens));
    if(hash(x,z+31)>.55){
      for(let k=0;k<2;k++){
        let a=k*2.6+x,xx=top[0]+Math.cos(a)*2.3,zz=top[2]+Math.sin(a)*2.3;
        let prev=[xx,top[1]-.6,zz],drop=3.1+k*1.5;
        for(let j=1;j<=4;j++){
          let q=j/4,p=[xx+Math.sin(q*4+a)*.28,top[1]-.6-drop*q,zz+Math.cos(q*4+a)*.22];
          T('cyl',segment(prev,p,.035),'#526b39');
          if(j%2===0)T('small',model(p,[.13,.23,.12],[0,a,.3]),'#658044');
          prev=p;
        }
      }
    }
    treeParts.push({id,parts});trees.push({id,x,z,y,r,cut:false});
    S('taper',model([x,y+.22,z],[r*1.08,.44,r*1.08]),'#786246');
    shadow(x,z,r*3.3,r*3.1);
  }
  for(let [x,z] of [[-9,16],[11,14],[-15,29],[15,30],[-7,4],[8,1],[-15,40],[17,42]])tree(x,z);
  for(let i=0;i<440;i++){
    let a=R()*Math.PI*2,d=Math.sqrt(R())*94,x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(coast(x,z)-d<13||Math.hypot(x,z-28)<21||Math.hypot(x-pond[0],z-pond[1])<12)continue;
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<4.4))continue;
    tree(x,z);
  }
  for(let i=0;i<1750;i++){
    let a=R()*6.283,d=Math.sqrt(R())*101,x=Math.cos(a)*d,z=Math.sin(a)*d,y=height(x,z);
    if(y<.8||coast(x,z)-d<7||Math.hypot(x-pond[0],z-pond[1])<7)continue;
    let s=rand(.48,1.65),col=pick(['#628846','#74934c','#4b7846','#537d3a','#819b54']);
    S(R()<.54?'fern':'broad',model([x,y+.015,z],[s,s*rand(.75,1.2),s],[0,R()*6.28,0]),col);
  }
  for(let i=0;i<6500;i++){
    let a=R()*6.283,d=Math.sqrt(R())*103,x=Math.cos(a)*d,z=Math.sin(a)*d,y=height(x,z);
    if(y<.35||Math.hypot(x-pond[0],z-pond[1])<6)continue;
    let s=rand(.55,1.45);
    S('grass',model([x,y-.035,z],[s,s,s],[0,R()*6.28,0]),pick(['#78864b','#657c42','#829451','#a09a59']));
  }
  for(let i=0;i<155;i++){
    let a=R()*6.283,d=rand(12,104),x=Math.cos(a)*d,z=Math.sin(a)*d,y=height(x,z);
    if(y<-.1||Math.hypot(x,z-28)<8)continue;
    let s=rand(.3,1.4),matrix=model([x,y+s*.23,z],[s,s*rand(.45,.95),s*rand(.7,1.2)],[R()*.25,R()*6.28,0]);
    let color=pick(['#707467','#77796b','#858375']);
    rocks.push({id:rocks.length,x,z,y,r:s*.88,matrix,color,alive:true,respawn:0,mineHits:0,deposit:true});
  }
  // Flowering plants and shoreline details.
  for(let i=0;i<190;i++){
    let a=R()*6.283,d=Math.sqrt(R())*83,x=Math.cos(a)*d,z=Math.sin(a)*d,y=height(x,z);
    if(y<1.2)continue;
    S('broad',model([x,y,z],[.42,.52,.42],[0,R()*6,0]),'#67924f');
    let c=pick(['#d8ac59','#c8856b','#d9c78a','#b47b83']);
    for(let k=0;k<3;k++)S('small',model([x+rand(-.17,.17),y+rand(.32,.56),z+rand(-.17,.17)],[.095,.13,.095]),c);
  }
  // Taller broad-leaved understory near the clearing and throughout the forest.
  for(let i=0;i<115;i++){
    let a=R()*6.283,d=i<20?rand(12,25):rand(25,86),x=Math.cos(a)*d,z= i<20?28+Math.sin(a)*d:Math.sin(a)*d,y=height(x,z);
    if(y<1.2)continue;
    let h=rand(.9,1.8);
    S('taper',segment([x,y,z],[x,y+h*.65,z],.07),'#70804a');
    S('broad',model([x,y+h*.48,z],[h*.9,h*.9,h*.9],[0,R()*6.28,0]),pick(['#648849','#749550','#557e40']));
  }
  S('disc',model([pond[0],.16,pond[1]],[9,1,7.3]),'#58988a'); // pond surface is animated separately below
  // Shallow-water plane occupies the depressed pond basin.
  stat.disc.pop();
  let pondMesh=new Mesh();for(let i=0;i<32;i++){
    let a=i*6.283/32,b=(i+1)*6.283/32;
    pondMesh.tri([pond[0],.17,pond[1]],[pond[0]+Math.cos(b)*9,.17,pond[1]+Math.sin(b)*7.3],[pond[0]+Math.cos(a)*9,.17,pond[1]+Math.sin(a)*7.3]);
  }
  function node(type,x,z){
    nodes.push({id:nextId++,type,x,z,y:height(x,z),alive:true,respawn:0,phase:R()*6.28,
      deposit:type==='stone'&&Math.hypot(x,z-28)>12&&hash(x+13,z-9)>.48,mineHits:0});
  }
  [['stone',-2,23],['stone',3,23],['branch',-3,26],['branch',2,25],['leaf',4,28],['fruit',-5,21],['fiber',-4,29],['branch',5,20],['leaf',-6,24]].forEach(v=>node(...v));
  let types=['stone','branch','branch','leaf','leaf','fruit','fiber'];
  for(let i=0;i<330;i++){
    let a=R()*6.283,d=Math.sqrt(R())*93,x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(height(x,z)>1.1&&Math.hypot(x,z-28)>9)node(pick(types),x,z);
  }
  for(let i=0;i<22;i++){
    let a=R()*6.283,d=rand(14,79),x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(height(x,z)>1.1)animals.push({id:nextId++,x,z,homeX:x,homeZ:z,yaw:R()*6.28,phase:R()*6.28,alive:true,respawn:0});
  }
  animals.push({id:nextId++,x:-10,z:12,homeX:-10,homeZ:12,yaw:1,phase:1,alive:true,respawn:0});
  // Island deer can be befriended and ridden. The starting area has one nearby.
  const fauna=['deer','rabbit','fox','boar','deer','wolf','rabbit','tiger'];
  animals.forEach((a,i)=>{
    a.species=i===animals.length-1?'deer':fauna[i%fauna.length];
    if(a.species==='deer'&&i>0&&i<animals.length-1&&i%3===1)a.species='elk';
    a.bond=0;a.tamed=false;a.saddled=false;
  });
  // Fallen leaves break up the soil at walking distance.
  for(let i=0;i<3300;i++){
    let a=R()*6.283,d=Math.sqrt(R())*94,x=Math.cos(a)*d,z=Math.sin(a)*d,y=height(x,z);
    if(y<1.4)continue;
    let s=rand(.55,1.35);
    S('litter',model([x,y+.025,z],[s,s,s],[0,R()*6.283,0]),pick(['#807745','#8d794a','#776a3b','#68734a']));
  }
  function staticBatches(){
    let b={};for(let [name,arr] of Object.entries(stat))b[name]=arr.slice();
    let cut=new Set(trees.filter(t=>t.cut).map(t=>t.id));
    for(let t of treeParts)if(!cut.has(t.id))for(let [name,m,c] of t.parts)put(b,name,m,c);
    put(b,'terrain',identity(),[1,1,1]);put(b,'ocean',identity(),[1,1,1]);
    return b;
  }
  function pondGeometry(renderer){renderer.register('pond',pondMesh,1)}
  window.W={height,coast,pond,trees,rocks,nodes,animals,register,pondGeometry,staticBatches,noise,
    treeGeometry:id=>treeParts.find(t=>t.id===id)?.parts||[]};
})();
