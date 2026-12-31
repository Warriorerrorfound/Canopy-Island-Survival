/* Anatomical wildlife meshes for Canopy. Local coordinates face toward -Z. */
(() => {
  'use strict';
  const {Mesh,add,sub,mul,cross,norm,clamp,mix,smooth,rgb,model,mm,put}=G;
  const tau=Math.PI*2;
  const palettes={
    tiger:['#bd7935','#e0c594','#443323','#ad743d'],
    wolf:['#77796e','#b8b7a6','#46463c','#858478'],
    fox:['#aa5f32','#ddc4a0','#493526','#b06d3d'],
    rabbit:['#93775a','#c6b193','#60503e','#9f8569']
  };
  function surface(mesh,fn,paint,nu,nv){
    function normal(u,v){
      let du=sub(fn(clamp(u+.0002,0,1),v),fn(clamp(u-.0002,0,1),v));
      let dv=sub(fn(u,v+.0002),fn(u,v-.0002));
      return norm(cross(du,dv));
    }
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      let u=i/nu,uu=(i+1)/nu,v=j*tau/nv,vv=(j+1)*tau/nv;
      let p=[fn(u,v),fn(uu,v),fn(uu,vv),fn(u,vv)];
      let n=[normal(u,v),normal(uu,v),normal(uu,vv),normal(u,vv)];
      let c=p.map(paint);
      mesh.tri(p[0],p[1],p[2],[1,1,1],[n[0],n[1],n[2]],[c[0],c[1],c[2]]);
      mesh.tri(p[0],p[2],p[3],[1,1,1],[n[0],n[2],n[3]],[c[0],c[2],c[3]]);
    }
  }
  function profile(rows,t){
    let x=clamp(t,0,.999999)*(rows.length-1),i=Math.floor(x),f=x-i;
    let a=rows[Math.max(0,i-1)],b=rows[i],c=rows[Math.min(rows.length-1,i+1)],d=rows[Math.min(rows.length-1,i+2)];
    return b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*f+(2*a[k]-5*v+4*c[k]-d[k])*f*f+
      (-a[k]+3*v-3*c[k]+d[k])*f*f*f));
  }
  function blend(a,b,t){return a.map((v,i)=>mix(v,b[i],clamp(t,0,1)))}
  function paintFor(species){
    let [base,pale,dark,mid]=palettes[species].map(rgb);
    return ([x,y,z])=>{
      let belly=1-smooth(.40,.60,y),col=blend(base,pale,belly*.90);
      let spine=smooth(.67,.85,y);
      let muzzle=(1-smooth(-.69,-.60,z))*(1-smooth(.60,.68,y));
      col=blend(col,pale,muzzle*.86);
      if(species==='tiger'){
        // Curved bands narrow toward the belly and break into smaller forks.
        let wave=z*43+Math.sin(y*14+z*4)*1.7+Math.sin(y*24-x*7)*.55;
        let band=smooth(.57,.88,Math.cos(wave))*(.30+.70*smooth(.40,.63,y));
        let fork=smooth(.86,.99,Math.cos(wave*1.97+.8))*smooth(.59,.73,y)*.35;
        col=blend(col,dark,Math.max(band,fork)*.94);
      }else{
        col=blend(col,dark,spine*(species==='wolf'?.66:.25));
        let guard=(Math.sin(z*37+y*24+x*19)+Math.sin(z*71-y*13))*.025;
        col=blend(col,mid,Math.abs(guard));
      }
      let grain=1+.025*Math.sin(z*107+x*79+y*93);
      return col.map(v=>clamp(v*grain,0,1));
    };
  }
  function solid(mesh,center,scale,col,rows=8,cols=12){
    const fn=(u,v)=>{
      let a=Math.PI*(.0001+u*.9998),s=Math.sin(a);
      return [center[0]+scale[0]*s*Math.sin(v),center[1]+scale[1]*Math.cos(a),
        center[2]+scale[2]*s*Math.cos(v)];
    };
    surface(mesh,fn,()=>rgb(col),rows,cols);
  }
  function body(species){
    let mesh=new Mesh(),paint=paintFor(species);
    let wolf=species==='wolf',rabbit=species==='rabbit',fox=species==='fox';
    // Nose, jaw, cheek, neck, chest, shoulder, waist and haunch form one surface.
    let rows=rabbit?[
      [-.68,.66,.025,.030],[-.62,.68,.095,.088],[-.53,.70,.13,.13],[-.44,.67,.13,.14],
      [-.35,.57,.15,.17],[-.22,.52,.19,.22],[0,.52,.22,.24],[.22,.54,.23,.25],[.40,.55,.16,.19],[.48,.55,.015,.045]
    ]:[
      [-.79,.59,.028,.035],[-.74,.60,.090,.074],[-.66,.63,.115,.100],
      [-.57,.66,.155,.145],[-.48,.66,.172,.172],[-.39,.62,.16,.17],
      [-.30,.58,wolf?.19:.205,wolf?.235:.24],[-.15,.56,.215,.245],
      [.03,.54,wolf?.165:.18,wolf?.19:.20],[.20,.55,.19,.21],
      [.35,.55,.20,.22],[.48,.55,.14,.16],[.54,.55,.025,.045]
    ];
    if(!rabbit)rows=rows.map(([z,y,rx,ry])=>{
      let muzzle=1-smooth(-.77,-.48,z);
      return [z+(species==='tiger'?.050:wolf?-.025:0)*muzzle,y,
        rx*(1+(species==='tiger'?.12:species==='fox'?-.10:0)*muzzle),ry];
    });
    const fn=(u,a)=>{
      let [z,y,rx,ry]=profile(rows,u),c=Math.cos(a),s=Math.sin(a);
      let x=Math.max(.001,rx)*Math.sign(s)*Math.pow(Math.abs(s),.87);
      return [x,y+Math.max(.001,ry)*c,z];
    };
    surface(mesh,fn,paint,104,40);
    let nose=rabbit?[0,.665,-.679]:[0,.605,-.785+(species==='tiger'?.050:wolf?-.025:0)];
    solid(mesh,nose,rabbit?[.035,.022,.018]:[.050,.030,.025],'#44352e');
    for(let side of [-1,1]){
      let ex=rabbit?.114:.128,ey=rabbit?.736:.692,ez=rabbit?-.571:-.611;
      solid(mesh,[side*ex,ey,ez],[.032,.022,.031],species==='tiger'?'#59462b':'#4b3927');
      solid(mesh,[side*(ex+.014),ey+.001,ez-.009],[.016,.017,.021],species==='tiger'?'#aa884b':'#795b31');
      solid(mesh,[side*(ex+.023),ey+.001,ez-.014],[.005,.013,.010],'#29251c',6,9);
      solid(mesh,[side*(ex+.025),ey+.008,ez-.020],[.003,.003,.003],'#d8cba9',5,7);
      solid(mesh,[side*(ex-.002),ey+.025,ez+.012],[.036,.009,.043],palettes[species][3],7,12);
      // Short cheek fur sweeps back from the jaw.
      if(!rabbit)for(let j=0;j<4;j++){
        let y=.61+j*.027,z=-.54+j*.012,x=side*(.143+j*.005);
        let fn=(u,a)=>{
          let w=(1-u)*.024+.0003;
          return [x+side*u*.032+Math.sin(a)*w*.30,y-u*.015+Math.cos(a)*w,z+u*.080];
        };
        surface(mesh,fn,()=>rgb(species==='tiger'?'#d7bb89':palettes[species][3]),5,8);
      }
      let height=rabbit?.32:fox?.15:wolf?.13:.095;
      let z=rabbit?-.46:-.49,y=rabbit?.79:.77,x=side*(rabbit?.072:.102);
      // Ears have a thin, cupped surface and a darker outer rim.
      const ear=(u,a)=>{
        let taper=species==='tiger'?Math.pow(1-u,.58):1-u;
        let w=(.052*taper+.002)*Math.sin(Math.PI*(.19+.80*u));
        return [x+side*u*.035+Math.sin(a)*w,y+u*height,z+Math.cos(a)*w*.40+u*.025];
      };
      surface(mesh,ear,p=>{
        let t=clamp((p[1]-y)/height,0,1),front=1-smooth(z+t*.025-.012,z+t*.025,p[2]);
        let inner=smooth(.12,.30,t)*(1-smooth(.77,.98,t))*front;
        return blend(rgb(palettes[species][3]),rgb('#a77968'),inner*.90);
      },14,14);
      if(species==='tiger'||species==='fox')for(let j=0;j<4;j++){
        let yy=.56+j*.015,zz=nose[2]+.045;
        let whisker=(u,a)=>{
          let r=.0016*(1-u)+.00015;
          return [side*(.065+u*.17),yy+u*(j-1.5)*.018-u*u*.018+Math.cos(a)*r,
            zz+u*.045+Math.sin(a)*r];
        };
        surface(mesh,whisker,()=>rgb('#bcae94'),6,5);
      }
    }
    return mesh;
  }
  function leg(species,hind){
    let mesh=new Mesh(),paint=paintFor(species),width=species==='tiger'?1.12:species==='rabbit'?1.05:.90;
    let rows=[
      [0,.095,.105,0],[.10,hind?.095:.082,hind?.115:.095,hind?.025:0],
      [.23,.060,.070,hind?.035:-.005],[.34,.042,.052,hind?.025:.005],
      [.43,.046,.060,-.005],[.47,.064,.095,-.030],[.50,.052,.074,-.035],[.505,.018,.025,-.035]
    ];
    const fn=(u,a)=>{
      let [down,rx,rz,z]=profile(rows,u);
      return [Math.sin(a)*rx*width,-down,z+Math.cos(a)*rz*width];
    };
    surface(mesh,fn,p=>paint([p[0],.54+p[1]*.40,p[2]-.18]),34,18);
    return mesh;
  }
  function tail(species){
    let mesh=new Mesh(),paint=paintFor(species),rabbit=species==='rabbit',tiger=species==='tiger';
    let length=rabbit?.16:tiger?.78:.48;
    const fn=(u,a)=>{
      let radius=rabbit?.09*Math.sin(Math.PI*(.10+.89*u)):
        (.105*(1-u)+.038*u)*Math.pow(Math.max(.0001,Math.sin(Math.PI*(.18+.82*u))),.32);
      let x=Math.sin(u*Math.PI*.8)*.055,y=-Math.sin(u*Math.PI*.85)*(tiger?.18:.15);
      return [x+Math.sin(a)*radius,y+Math.cos(a)*radius,u*length];
    };
    surface(mesh,fn,p=>{
      let c=paint([p[0],.64+p[1]*.45,p[2]+.43]);
      return blend(c,rgb(palettes[species][2]),smooth(length*.83,length,p[2])*.65);
    },42,18);
    return mesh;
  }
  function register(renderer){
    for(let species of Object.keys(palettes)){
      renderer.register('animal_'+species+'_body',body(species),0,10);
      renderer.register('animal_'+species+'_front',leg(species,false),0,10);
      renderer.register('animal_'+species+'_hind',leg(species,true),0,10);
      renderer.register('animal_'+species+'_tail',tail(species),0,10);
    }
  }
  function draw(batch,a,y,t){
    let species=a.species,scale={rabbit:.55,fox:1,wolf:1.42,tiger:1.83}[species];
    let lunge=a.lunge||0,root=model([a.x+Math.sin(a.yaw)*lunge*.10,y+lunge*.035,a.z-Math.cos(a.yaw)*lunge*.10],
      [scale,scale,scale],[-lunge*.16,-a.yaw,0]),prefix='animal_'+species+'_';
    put(batch,prefix+'body',root,'#ffffff');
    let phase=t*6+a.phase;
    for(let side of [-1,1])for(let hind of [false,true]){
      let swing=Math.sin(phase)*(a.moving?.26:.015)*side*(hind?-1:1)+(hind?-1:1)*lunge*.34;
      let pos=[side*(species==='rabbit'?.13:.14),.505,hind?.30:-.27];
      put(batch,prefix+(hind?'hind':'front'),mm(root,model(pos,[1,1,1],[swing,0,0])),'#ffffff');
    }
    let swish=Math.sin(t*1.8+a.phase)*(a.moving?.18:.07);
    put(batch,prefix+'tail',mm(root,model([0,.56,.43],[1,1,1],[0,swish,0])),'#ffffff');
  }
  window.Animals={register,draw};
})();
