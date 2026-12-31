/* Original articulated characters and field tools. Geometry is in metres. */
(() => {
  'use strict';
  const {Mesh,model,mm,segment,loft,put,add,sub,mul,dot,cross,norm,mix,clamp,smooth}=G;
  const tau=Math.PI*2;
  const gauss=(x,y,a,b)=>Math.exp(-(x*x/(a*a)+y*y/(b*b)));
  function tube(m,pts,radii,col=[1,1,1],sides=7){
    let rings=[];
    for(let i=0;i<pts.length;i++){
      let t=norm(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
      let u=norm(cross(t,Math.abs(t[2])>.90?[1,0,0]:[0,0,1])),v=cross(t,u),r=radii[i];
      let row=[];
      for(let j=0;j<sides;j++){
        let a=j*tau/sides,n=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));
        row.push([add(pts[i],mul(n,r)),n]);
      }rings.push(row);
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){
      let a=rings[i][j],b=rings[i+1][j],c=rings[i+1][(j+1)%sides],d=rings[i][(j+1)%sides];
      m.tri(a[0],c[0],b[0],col,[a[1],c[1],b[1]]);
      m.tri(a[0],d[0],c[0],col,[a[1],d[1],c[1]]);
    }
  }
  function curve(points,n=9){
    let out=[];
    for(let i=0;i<points.length-1;i++)for(let j=0;j<n;j++){
      let t=j/n,t2=t*t,t3=t2*t,p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
      out.push(p1.map((v,k)=>.5*((2*v)+(-p0[k]+p2[k])*t+(2*p0[k]-5*v+4*p2[k]-p3[k])*t2+(-p0[k]+3*v-3*p2[k]+p3[k])*t3)));
    }out.push(points[points.length-1]);return out;
  }
  function strand(m,points,r,col=[1,1,1],n=4){
    let p=curve(points,n),rr=p.map((_,i)=>r*(.14+.86*Math.sin(Math.PI*(.08+.90*i/(p.length-1)))**.65));
    tube(m,p,rr,col,6);
  }
  function hairLock(m,points,width,thickness,col){
    let p=curve(points,5),rows=[];
    for(let i=0;i<p.length;i++){
      let t=norm(sub(p[Math.min(i+1,p.length-1)],p[Math.max(0,i-1)]));
      let outward=norm([p[i][0]*.85,p[i][1]*.75,p[i][2]]);
      let side=norm(cross(t,outward)),up=cross(side,t),f=Math.pow(Math.sin(Math.PI*(.025+.95*i/(p.length-1))),.65),row=[];
      for(let j=0;j<8;j++){
        let a=j*tau/8,n=norm(add(mul(side,Math.cos(a)/width),mul(up,Math.sin(a)/thickness)));
        row.push([add(p[i],add(mul(side,Math.cos(a)*width*f),mul(up,Math.sin(a)*thickness*f))),n]);
      }rows.push(row);
    }
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<8;j++){
      let a=rows[i][j],b=rows[i+1][j],c=rows[i+1][(j+1)%8],d=rows[i][(j+1)%8];
      m.tri(a[0],b[0],c[0],col,[a[1],b[1],c[1]]);m.tri(a[0],c[0],d[0],col,[a[1],c[1],d[1]]);
    }
  }
  function profile(y,rows){
    if(y<=rows[0][0])return rows[0].slice(1);
    for(let i=1;i<rows.length;i++)if(y<=rows[i][0]){
      let lo=i-1,hi=i,span=rows[hi][0]-rows[lo][0],t=(y-rows[lo][0])/span;
      function slope(j,k){
        let sec=(a,b)=>(rows[b][k]-rows[a][k])/(rows[b][0]-rows[a][0]);
        if(j===0)return sec(0,1);
        if(j===rows.length-1)return sec(j-1,j);
        let a=sec(j-1,j),b=sec(j,j+1);
        return a*b<=0?0:2*a*b/(a+b);
      }
      return rows[hi].slice(1).map((v,k)=>{
        let a=rows[lo][k+1],m=slope(lo,k+1)*span,n=slope(hi,k+1)*span;
        return (2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*v+(t**3-t*t)*n;
      });
    }return rows[rows.length-1].slice(1);
  }
  function faceAssets(feminine){
    let face=new Mesh(),detail=new Mesh(),eyes=new Mesh(),lids=new Mesh(),lips=new Mesh();
    let rows=[[-.135,.025,.038,.010],[-.120,.049,.058,.007],[-.092,.069,.075,.004],[-.055,.080,.087,.002],
      [-.018,.086,.092,0],[.023,.085,.091,0],[.061,.082,.091,.003],[.100,.071,.081,.007],[.128,.043,.052,.009],[.138,.006,.008,.009]];
    rows=rows.map(([y,x,z,o])=>{
      let jaw=1-smooth(-.10,-.035,y),cheek=Math.exp(-Math.pow((y+.025)/.030,2));
      return feminine?[y,x*(.95-.115*jaw+.065*cheek),z*(.97+.018*cheek),o]:
        [y,x*(1.025+.105*jaw),z*(1.015+.055*jaw),o-.002*jaw];
    });
    function point(theta,y){
      let [rx,rz,off]=profile(y,rows),x=Math.sin(theta)*rx,c=Math.cos(theta);
      let z=off-rz*(c>0?Math.pow(c,.62):c);
      if(c>0){
        let front=smooth(0,.65,c);
        let bridge=(feminine?.019:.024)*gauss(x,y+.006,feminine?.012:.016,.050);
        let tip=.013*gauss(x,y+.034,feminine?.013:.017,.014);
        let wings=.008*(gauss(x-.018,y+.039,.010,.012)+gauss(x+.018,y+.039,.010,.012));
        let nose=bridge+tip+wings;
        let brow=(feminine?.0033:.0060)*(gauss(x-.038,y-.047,.030,.013)+gauss(x+.038,y-.047,.030,.013));
        let socket=.005*(gauss(x-.036,y-.019,.025,.012)+gauss(x+.036,y-.019,.025,.012));
        let cheek=(feminine?.0075:.0055)*(gauss(x-.049,y+.025,.029,.024)+gauss(x+.049,y+.025,.029,.024));
        let mouth=.0045*gauss(x,y+.073,.040,.020);
        z+=front*(socket-nose-brow-cheek-mouth);
      }return [x,y,z];
    }
    function normal(t,y){
      return norm(cross(sub(point(t,Math.min(.138,y+.0005)),point(t,Math.max(-.135,y-.0005))),
        sub(point(t+.0005,y),point(t-.0005,y))));
    }
    function complexion(t,y){
      let x=point(t,y)[0],front=Math.max(0,Math.cos(t));
      let warmth=front*(gauss(x-.050,y+.026,.026,.023)+gauss(x+.050,y+.026,.026,.023))*.8+
        front*gauss(x,y+.035,.019,.024)*.35;
      return [1,1-.085*warmth,1-.105*warmth];
    }
    const n=64,h=58;
    for(let i=0;i<h;i++)for(let j=0;j<n;j++){
      let y=mix(-.135,.138,i/h),yy=mix(-.135,.138,(i+1)/h),a=j*tau/n,b=(j+1)*tau/n;
      let p=[point(a,y),point(a,yy),point(b,yy),point(b,y)],ns=[normal(a,y),normal(a,yy),normal(b,yy),normal(b,y)];
      let cs=[complexion(a,y),complexion(a,yy),complexion(b,yy),complexion(b,y)];
      face.tri(p[0],p[1],p[2],[1,1,1],[ns[0],ns[1],ns[2]],[cs[0],cs[1],cs[2]]);
      face.tri(p[0],p[2],p[3],[1,1,1],[ns[0],ns[2],ns[3]],[cs[0],cs[2],cs[3]]);
    }
    function front(x,y){
      let [rx]=profile(y,rows),theta=Math.asin(clamp(x/rx,-.998,.998));return point(theta,y)[2];
    }
    function faceN(x,y){
      let e=.00015;
      return norm([(front(x+e,y)-front(x-e,y))/(2*e),(front(x,y+e)-front(x,y-e))/(2*e),-1]);
    }
    const fp=(x,y,off=.001)=>[x,y,front(x,y)-off];
    function patch(a,b,c,col,target=detail){target.tri(a,c,b,col)}
    function disk(cx,cy,rx,ry,col,off,target=detail){
      let cen=fp(cx,cy,off);
      for(let j=0;j<24;j++){
        let a=j*tau/24,b=(j+1)*tau/24;
        patch(cen,fp(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,off),fp(cx+Math.cos(b)*rx,cy+Math.sin(b)*ry,off),col,target);
      }
    }
    for(let side of [-1,1]){
      let cx=side*.036,cy=.019,upper=[],lower=[];
      function bounds(x){
        let u=clamp((x-cx)/.024,-1,1),arc=Math.pow(Math.max(0,1-u*u),.72);
        let mid=cy+side*(x-cx)*.055;
        return [mid-(feminine?.0083:.0077)*arc,mid+(feminine?.0103:.0093)*arc,u];
      }
      function eyeZ(x,y){
        let [lo,hi,u]=bounds(x),v=clamp((y-(hi+lo)*.5)/Math.max(.0001,(hi-lo)*.5),-1,1);
        return front(x,y)-.0016-.0060*(1-u*u)*(1-v*v);
      }
      function eyeP(x,y,lift=0){return [x,y,eyeZ(x,y)-lift]}
      function eyeN(x,y){
        let e=.00015,dx=(eyeZ(x+e,y)-eyeZ(x-e,y))/(2*e),dy=(eyeZ(x,y+e)-eyeZ(x,y-e))/(2*e);
        return norm([dx,dy,-1]);
      }
      function eyeTri(a,b,c,col){
        eyes.tri(a,b,c,col,[eyeN(a[0],a[1]),eyeN(b[0],b[1]),eyeN(c[0],c[1])]);
      }
      for(let j=0;j<32;j++){
        let x=cx+(.048*j/32-.024),xx=cx+(.048*(j+1)/32-.024);
        let [lo,hi]=bounds(x),[loo,hii]=bounds(xx);
        upper.push(eyeP(x,hi));lower.push(eyeP(x,lo));
        for(let k=0;k<10;k++){
          let a=eyeP(x,mix(lo,hi,k/10)),b=eyeP(xx,mix(loo,hii,k/10));
          let c=eyeP(xx,mix(loo,hii,(k+1)/10)),d=eyeP(x,mix(lo,hi,(k+1)/10));
          eyeTri(a,c,b,'#d2c4b1');eyeTri(a,d,c,'#d2c4b1');
        }
        // A soft skin roll joins the lid to the eye opening.
        for(let edge of [-1,1]){
          let y=edge>0?hi:lo,yy=edge>0?hii:loo,spread=edge>0?.0045:.0035;
          let a=eyeP(x,y),b=eyeP(xx,yy),c=fp(xx,yy+edge*spread,.0005),d=fp(x,y+edge*spread,.0005);
          let na=eyeN(x,y),nb=eyeN(xx,yy),nc=faceN(c[0],c[1]),nd=faceN(d[0],d[1]);
          if(edge>0){
            lids.tri(a,b,c,[1,1,1],[na,nb,nc]);lids.tri(a,c,d,[1,1,1],[na,nc,nd]);
          }else{
            lids.tri(d,c,b,[1,1,1],[nd,nc,nb]);lids.tri(d,b,a,[1,1,1],[nd,nb,na]);
          }
        }
      }
      upper.push(eyeP(cx+.024,bounds(cx+.024)[1]));lower.push(eyeP(cx+.024,bounds(cx+.024)[0]));
      function irisP(r,a,lift){
        let x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,[lo,hi]=bounds(x);
        return eyeP(x,clamp(y,lo+.00015,hi-.00015),lift);
      }
      for(let ring=0;ring<5;ring++)for(let j=0;j<48;j++){
        let a=j*tau/48,b=(j+1)*tau/48,r0=.0083*ring/5,r1=.0083*(ring+1)/5;
        let col=ring<2?'#29251e':ring===4?'#514335':j%3===0?'#806744':'#695537';
        let p=irisP(r0,a,.00035),q=irisP(r1,a,.00035),r=irisP(r1,b,.00035),s=irisP(r0,b,.00035);
        eyeTri(p,r,q,col);eyeTri(p,s,r,col);
      }
      let glint=eyeP(cx-.0020,cy+.0024,.00065);
      for(let j=0;j<12;j++){
        let a=j*tau/12,b=(j+1)*tau/12;
        eyeTri(glint,eyeP(cx-.002+Math.cos(b)*.0011,cy+.0024+Math.sin(b)*.0011,.00065),
          eyeP(cx-.002+Math.cos(a)*.0011,cy+.0024+Math.sin(a)*.0011,.00065),'#eee8d8');
      }
      tube(eyes,upper,upper.map((_,j)=>.00065*Math.sin(Math.PI*(j+.4)/33)), '#765344',5);
      tube(eyes,lower,lower.map((_,j)=>.00045*Math.sin(Math.PI*(j+.4)/33)), '#a87560',5);
      let brow=[];
      for(let j=0;j<=8;j++){
        let u=j/8,x=side*(.014+u*.050),y=.047+Math.sin(u*Math.PI)*(feminine?.009:.004)-u*.006;
        brow.push(fp(x,y,.0028));
      }
      tube(detail,brow,brow.map((_,j)=>.0028*(.3+Math.sin(Math.PI*j/9)*.7)),'#443124',6);
      for(let j=0;j<13;j++){
        let u=j/13,x=side*(.016+u*.045),y=.047+Math.sin(u*Math.PI)*(feminine?.009:.004)-u*.006;
        tube(detail,[fp(x,y-.0018,.0034),fp(x+side*.0025,y+.0022,.0034)],[.00065,.00035],'#624735',4);
      }
      disk(side*.014,-.044,.0038,.0017,'#79503e',.0016);
      // Soft lower-lid folds and a few small freckles follow the face surface.
      let fold=[];
      for(let j=0;j<=10;j++){
        let u=j/10,x=cx+side*(u-.5)*.040,y=cy-.013-Math.sin(u*Math.PI)*.0025;
        fold.push(fp(x,y,.0008));
      }
      tube(detail,fold,fold.map((_,j)=>.00043*Math.sin(Math.PI*(j+.2)/10.4)),'#a3725d',5);
      for(let j=0;j<(feminine?10:5);j++){
        let x=side*(.024+(j*7%13)*.0033),y=-.014-(j*5%11)*.0021;
        disk(x,y,.00065+(j%3)*.00018,.00055,'#a4755e',.0009);
      }
    }
    function lipPoint(u,v,top){
      let x=u*(feminine?.0245:.027),arc=Math.max(0,1-u*u),seam=-.074+.0007*Math.cos(u*Math.PI);
      let height=top?arc*(.0041+.0015*Math.exp(-Math.pow((Math.abs(u)-.30)/.18,2))):-.0052*arc;
      let y=seam+height*v,relief=.0007+arc*(.0022*(1-v)+.0032*Math.sin(v*Math.PI));
      return fp(x,y,relief);
    }
    function lipN(u,v,top){
      let a=lipPoint(clamp(u+.001,-1,1),v,top),b=lipPoint(clamp(u-.001,-1,1),v,top);
      let c=lipPoint(u,clamp(v+.001,0,1),top),d=lipPoint(u,clamp(v-.001,0,1),top);
      let n=norm(cross(sub(a,b),sub(c,d)));if(Math.hypot(...n)<.01)return faceN(a[0],a[1]);return n[2]>0?mul(n,-1):n;
    }
    for(let top of [false,true])for(let j=0;j<28;j++)for(let k=0;k<5;k++){
      let u=j/14-1,uu=(j+1)/14-1,v=k/5,vv=(k+1)/5;
      let a=lipPoint(u,v,top),b=lipPoint(uu,v,top),c=lipPoint(uu,vv,top),d=lipPoint(u,vv,top);
      let na=lipN(u,v,top),nb=lipN(uu,v,top),nc=lipN(uu,vv,top),nd=lipN(u,vv,top);
      let col=top?'#9e6052':'#b57561';
      lips.tri(a,b,c,col,[na,nb,nc]);lips.tri(a,c,d,col,[na,nc,nd]);
    }
    disk(0,-.0733,.019,.0007,'#694437',.0032,lips);
    return {face,detail,eyes,lids,lips};
  }
  function hairMesh(mira){
    let m=new Mesh(),rx=mira?.091:.095,ry=.151,rz=.108;
    function limit(a){
      let front=(Math.cos(a)+1)*.5;
      let y=mix(-.109,.063,front**2)+.012*Math.sin(a*2+(mira?.8:1.6))*front;
      return Math.acos(clamp((y-.004)/ry,-1,1));
    }
    function pos(a,p,lift=0){
      let wave=(Math.sin(a*19+p*5)+Math.sin(a*31-p*4))*.0008;
      let r=1+(wave+lift)/.10;
      return [Math.sin(a)*rx*Math.sin(p)*r,.004+ry*Math.cos(p)*r,-Math.cos(a)*rz*Math.sin(p)*r+.007];
    }
    function hn(a,p){return norm([Math.sin(a)*Math.sin(p)/rx,Math.cos(p)/ry,-Math.cos(a)*Math.sin(p)/rz])}
    for(let i=0;i<18;i++)for(let j=0;j<72;j++){
      let a=j*tau/72,b=(j+1)*tau/72,p=limit(a)*i/18,q=limit(a)*(i+1)/18,
        pp=limit(b)*i/18,qq=limit(b)*(i+1)/18;
      let v=[pos(a,p),pos(a,q),pos(b,qq),pos(b,pp)],n=[hn(a,p),hn(a,q),hn(b,qq),hn(b,pp)];
      let col=[.89,.89,.89];
      m.tri(v[0],v[2],v[1],col,[n[0],n[2],n[1]]);m.tri(v[0],v[3],v[2],col,[n[0],n[3],n[2]]);
    }
    for(let j=0;j<110;j++){
      let a=j*tau/110,pts=[];
      for(let k=0;k<=7;k++){
        let t=k/7,ang=a+(mira?.60:.92)*(1-t)*Math.sin(a*.7+.8),p=.14+(limit(a)-.14)*t;
        pts.push(pos(ang,p,.0013));
      }
      strand(m,pts,.00065+(j%4)*.00021,j%6===0?[1,.91,.79]:[.74,.69,.62],2);
    }
    // Swept front locks follow the hairline.
    for(let j=0;j<8;j++){
      let a=-.95+j*.22,pts=[];
      for(let k=0;k<5;k++){let t=k/4;pts.push(pos(a+.6*(1-t),.67+(limit(a)-.67)*t,.0025))}
      strand(m,pts,.0035,[.92,.85,.75],3);
    }
    if(!mira){
      for(let j=0;j<10;j++){
        let q=j/9,z=-.087+q*.113,y=.079+q*.049;
        hairLock(m,[[.049,y,z+.012],[.023,y+.025,z-.007],[-.027,y+.029,z-.010],[-.074,y-.009,z+.015]],
          .012,.009,[.85+j%3*.055,.82+j%3*.045,.77+j%3*.04]);
      }
      for(let j=0;j<6;j++){
        let q=j/5;
        hairLock(m,[[.065-q*.012,.072+q*.013,-.071-q*.006],
          [.036-q*.018,.130+q*.018,-.092+q*.007],
          [-.016-q*.020,.162+q*.006,-.066+q*.012],
          [-.064-q*.012,.094-q*.012,-.050+q*.008]],
          .016,.010,[.94,.87,.77]);
      }
    }else{
      for(let j=0;j<8;j++){
        let q=j/7;
        hairLock(m,[[.055,.072+q*.03,-.065+q*.055],[.012,.107+q*.02,-.097+q*.022],
          [-.055,.073+q*.02,-.081+q*.018],[-.084,.008-q*.015,-.030+q*.032]],
          .011,.007,[.88,.82,.74]);
      }
    }
    if(mira){
      // Long, loose layers fall behind the shoulders to the middle of the back.
      for(let j=0;j<17;j++){
        let u=j/16*2-1,x=u*.084,depth=.105+Math.sqrt(1-u*u)*.020;
        let pts=[[x*.80,-.045,depth-.025],[x*1.16,-.16,depth+.025],
          [x*1.22+Math.sin(j*1.7)*.012,-.31,.165+Math.cos(j)*.012],
          [x*.96+Math.sin(j)*.018,-.47-(1-Math.abs(u))*.075,.176+Math.cos(j)*.010]];
        hairLock(m,pts,.016,.010,[.91,.84,.75]);
        for(let k=-1;k<=1;k++)strand(m,pts.map(p=>[p[0]+k*.005,p[1],p[2]+.009]),
          .0012,[.94,.86,.74],4);
      }
      // Loose strands frame the cheek and break the outline of the tied hair.
      for(let side of [-1,1])for(let j=0;j<4;j++){
        let q=j/3;
        strand(m,[[side*(.071+q*.007),.052,-.048+q*.018],
          [side*(.087+q*.005),.012,-.024+q*.018],
          [side*(.083+q*.006),-.045,.004+q*.019],
          [side*(.078+q*.009),-.082-q*.022,.027+q*.014]],.0022,[.85,.78,.68],4);
      }
      // A loose side braid gives Elena a distinct silhouette.
      for(let strandIndex=0;strandIndex<3;strandIndex++){
        let pts=[];
        for(let j=0;j<=28;j++){
          let t=j/28,a=t*Math.PI*8+strandIndex*tau/3;
          pts.push([.075+t*.074+Math.sin(a)*.011*(1-t*.45),
            -.045-t*.31,-.015-t*.105+Math.cos(a)*.010*(1-t*.45)]);
        }
        tube(m,pts,pts.map((_,j)=>.008*(1-j/40)),[.91,.83,.72],8);
        strand(m,pts.map(p=>[p[0]+.002,p[1],p[2]-.006]),.0013,[1,.91,.78],2);
      }
      tube(m,[[.148,-.347,-.121],[.150,-.360,-.122]],[.009,.008],[.68,.51,.30],8);
    }else{
      for(let side of [-1,1])for(let j=0;j<8;j++){
        let q=j/7;
        strand(m,[[side*(.072+q*.014),.074,-.055+q*.028],
          [side*(.092+q*.003),.045,-.026+q*.024],
          [side*(.089+q*.003),.003,.006+q*.022]],.0018,[.89,.81,.70],4);
      }
    }
    // Tapered temple hairs soften the edge of the scalp.
    for(let side of [-1,1])for(let j=0;j<10;j++){
      let q=j/9;
      strand(m,[[side*(.077+q*.008),.064-q*.018,-.047+q*.025],
        [side*(.088+q*.003),.031-q*.018,-.023+q*.020],
        [side*(.086+q*.003),-.015-q*.022,.005+q*.016]],.0015,[.80,.74,.66],3);
    }
    return m;
  }
  function scarfMesh(){
    let m=new Mesh();
    function p(a,t){
      let fold=.004*Math.sin(a*5+t*8),rx=.061+.013*Math.sin(t*Math.PI)+fold,rz=.057+.011*Math.sin(t*Math.PI)+fold;
      return [Math.cos(a)*rx,.533+t*.060+Math.sin(a*2)*.005,Math.sin(a)*rz+.002];
    }
    for(let i=0;i<12;i++)for(let j=0;j<48;j++){
      let a=j*tau/48,b=(j+1)*tau/48,t=i/12,tt=(i+1)/12;
      m.quad(p(a,t),p(a,tt),p(b,tt),p(b,t),[1,1,1]);
    }
    // Short folded ends sit over the field vest.
    for(let side of [-1,1])for(let j=0;j<12;j++){
      function q(t,edge){
        return [side*(.022+t*.039)+edge*(.012-.004*t),.545-t*(side>0?.068:.050),
          -.057-t*.038-Math.sin(t*Math.PI)*.008+Math.abs(edge)*.003];
      }
      let t=j/12,tt=(j+1)/12;
      m.quad(q(t,-1),q(tt,-1),q(tt,0),q(t,0),[.90,.90,.90]);
      m.quad(q(t,0),q(tt,0),q(tt,1),q(t,1),[1,1,1]);
    }
    return m;
  }
  function ears(feminine){
    let m=new Mesh();
    for(let side of [-1,1]){
      function p(r,a){
        let y=-.021+Math.sin(a)*.028*r,z=.008+Math.cos(a)*.017*r+Math.sin(a)*.004*r;
        let base=feminine?.080:.085,helix=.014*Math.exp(-Math.pow((r-.77)/.23,2));
        return [side*(base+.006+helix-r*r*.003),y,z];
      }
      function n(r,a){
        let dr=sub(p(Math.min(1,r+.0001),a),p(Math.max(0,r-.0001),a));
        let da=sub(p(r,a+.0001),p(r,a-.0001));
        return mul(norm(cross(dr,da)),-side);
      }
      function col(r){let w=(1-smooth(.35,.80,r));return [1,1-.20*w,1-.26*w]}
      for(let i=0;i<12;i++)for(let j=0;j<32;j++){
        let r=i/12,rr=(i+1)/12,a=j*tau/32,b=(j+1)*tau/32;
        let v=[p(r,a),p(rr,a),p(rr,b),p(r,b)],ns=[n(r,a),n(rr,a),n(rr,b),n(r,b)];
        let cs=[col(r),col(rr),col(rr),col(r)];
        let order=side>0?[[0,2,1],[0,3,2]]:[[0,1,2],[0,2,3]];
        for(let q of order)m.tri(v[q[0]],v[q[1]],v[q[2]],[1,1,1],q.map(k=>ns[k]),q.map(k=>cs[k]));
      }
    }
    return m;
  }
  function roundedProfile(rows,n=20,power=.72){
    let m=new Mesh();
    function pt(i,j){let [y,rx,rz,z=0]=rows[i],a=j*tau/n,c=Math.cos(a),s=Math.sin(a);
      return [Math.sign(c)*Math.abs(c)**power*rx,y,z+Math.sign(s)*Math.abs(s)**power*rz]}
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
      let a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
      m.quad(a,b,c,d);
    }return m;
  }
  function wardrobe(){
    let trim=new Mesh();
    for(let side of [-1,1]){
      strand(trim,[[side*.055,.02,-.098],[side*.063,.16,-.104],[side*.070,.30,-.11],[side*.088,.43,-.085]],.0022,[1,1,1],5);
      strand(trim,[[side*.13,.04,-.06],[side*.15,.20,-.07],[side*.19,.37,-.065]],.0014,[.8,.8,.8],5);
    }
    let shirt=new Mesh();
    let rows=[[.02,.050,-.098],[.13,.054,-.104],[.28,.060,-.112],[.40,.066,-.100],[.48,.045,-.072]];
    for(let i=0;i<rows.length-1;i++){
      let [y,w,z]=rows[i],[yy,ww,zz]=rows[i+1];
      shirt.quad([-w,y,z],[ -ww,yy,zz],[ww,yy,zz],[w,y,z],[1,1,1]);
    }
    let lapel=new Mesh();
    for(let s of [-1,1]){
      lapel.tri([s*.065,.49,-.073],[s*.112,.42,-.096],[s*.068,.32,-.111],[1,1,1]);
      lapel.tri([s*.065,.49,-.073],[s*.068,.32,-.111],[s*.053,.41,-.105],[.85,.85,.85]);
      for(let j=0;j<18;j++){
        let y=.035+j*.022,x=s*(.055+y*.062),z=-.099-Math.sin(y/.5*Math.PI)*.010;
        tube(trim,[[x,y,z],[x+s*.002,y+.006,z]],[.0008,.0008],[.76,.76,.76],4);
      }
    }
    return {trim,shirt,lapel};
  }
  function explorerClothes(){
    const rows=[[0,.137,.093],[.05,.145,.099],[.15,.153,.101],[.27,.177,.108],[.39,.201,.104],
      [.45,.206,.088],[.49,.168,.075],[.53,.079,.061]];
    const radius=y=>profile(y,rows);
    function surface(y,a,extra=.008){
      let [rx,rz]=radius(y),c=Math.cos(a),s=Math.sin(a);
      return [Math.sign(c)*Math.abs(c)**.88*(rx+extra),y,Math.sign(s)*Math.abs(s)**.88*(rz+extra)];
    }
    function normal(y,a){
      let u=sub(surface(Math.min(.53,y+.001),a),surface(Math.max(0,y-.001),a));
      let v=sub(surface(y,a+.001),surface(y,a-.001));return norm(cross(u,v));
    }
    function zAt(x,y,back=false,extra=.010){
      let [rx,rz]=radius(y);
      return (back?1:-1)*(rz+extra)*Math.pow(Math.max(.02,1-Math.pow(Math.abs(x)/(rx+extra),2/.88)),.88/2);
    }
    let vest=new Mesh(),seams=new Mesh(),collar=new Mesh(),shirtCollar=new Mesh(),pockets=new Mesh(),strap=new Mesh(),metal=new Mesh(),laces=new Mesh();
    function spans(y){
      let [rx]=radius(y),arm=.72*smooth(.24,.48,y),gap=Math.asin(clamp((.032+.038*smooth(.23,.48,y))/(rx+.008),0,.8));
      return [[arm,Math.PI-arm],[Math.PI+arm,Math.PI*1.5-gap],[Math.PI*1.5+gap,tau-arm]];
    }
    for(let i=0;i<28;i++){
      let y=.016+i*.462/28,yy=.016+(i+1)*.462/28,ss=spans(y),tt=spans(yy);
      for(let s=0;s<3;s++)for(let j=0;j<24;j++){
        let a=mix(ss[s][0],ss[s][1],j/24),b=mix(ss[s][0],ss[s][1],(j+1)/24);
        let aa=mix(tt[s][0],tt[s][1],j/24),bb=mix(tt[s][0],tt[s][1],(j+1)/24);
        let p=surface(y,a),q=surface(yy,aa),r=surface(yy,bb),v=surface(y,b);
        let n=normal(y,a),nn=normal(yy,aa),nr=normal(yy,bb),nv=normal(y,b);
        vest.tri(p,q,r,[1,1,1],[n,nn,nr]);vest.tri(p,r,v,[1,1,1],[n,nr,nv]);
      }
    }
    for(let s=0;s<3;s++)for(let edge of [0,1]){
      let p=[];for(let i=0;i<=28;i++){let y=.016+i*.462/28;p.push(surface(y,spans(y)[s][edge],.0095))}
      tube(seams,p,p.map(()=>.0018),'#a7a77b',5);
    }
    // Raised vest collar, open at the throat.
    for(let i=0;i<3;i++)for(let j=0;j<38;j++){
      function p(k,l){
        let t=k/3,a=-Math.PI*.5+.72+(tau-1.44)*l/38;
        return [Math.cos(a)*(.084+.037*t),.472+.102*t,Math.sin(a)*(.070+.025*t)+.008];
      }
      collar.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),[1,1,1]);
    }
    for(let side of [-1,1]){
      shirtCollar.tri([side*.028,.492,-.063],[side*.063,.505,-.055],[side*.065,.424,-.097],[1,1,1]);
      shirtCollar.tri([side*.028,.492,-.063],[side*.065,.424,-.097],[side*.020,.451,-.096],[.91,.91,.91]);
      // Flat pockets with pointed flaps sit on the vest panels.
      for(let y of [.105,.285]){
        let x=side*(y>.2?.112:.100),w=y>.2?.060:.057,h=.087;
        const p=(xx,yy,e=.014)=>[xx,yy,zAt(xx,yy,false,e)];
        let l=x-w/2,r=x+w/2;
        pockets.quad(p(l,y),p(r,y),p(r,y+h),p(l,y+h),[.88,.90,.83]);
        pockets.quad(p(l,y+h),p(r,y+h),p(r,y+h-.023,.020),p(l,y+h-.023,.020),[1,1,1]);
        pockets.tri(p(l,y+h-.023,.020),p(r,y+h-.023,.020),p(x,y+h-.034,.020),[1,1,1]);
        let z=zAt(x,y+h-.022,false,.023);
        let circ=[];for(let k=0;k<=12;k++){let a=k*tau/12;circ.push([x+Math.cos(a)*.006,y+h-.022+Math.sin(a)*.006,z])}
        tube(metal,circ,circ.map(()=>.0018),'#d1a45a',5);
      }
    }
    // A broad diagonal leather strap wraps over the shoulder and back.
    for(let back of [false,true]){
      let path=[];
      for(let j=0;j<=24;j++){
        let t=j/24,y=mix(.472,.025,t),x=mix(-.141,.132,t);
        path.push([x,y,zAt(x,y,back,.023)]);
      }
      for(let j=0;j<24;j++){
        let a=path[j],b=path[j+1],w=.020;
        strap.quad([a[0]-w,a[1]-.008,a[2]],[b[0]-w,b[1]-.008,b[2]],
          [b[0]+w,b[1]+.008,b[2]],[a[0]+w,a[1]+.008,a[2]],[1,1,1]);
      }
      for(let side of [-1,1])tube(seams,path.map(p=>[p[0]+side*.016,p[1]+side*.006,p[2]+(back?.001:-.001)]),
        path.map(()=>.0009),'#b59a6c',5);
      if(!back){
        let c=path[10],pts=[];
        for(let [x,y] of [[-.024,0],[0,.027],[.024,0],[0,-.027],[-.024,0]])
          pts.push([c[0]+x,c[1]+y,c[2]-.004]);
        tube(metal,pts,pts.map(()=>.003),'#d5a45a',7);
      }
    }
    for(let j=0;j<12;j++){
      function bridge(t,side){
        return [-.141+side*.020,.472+.025*Math.sin(t*Math.PI),mix(-.047,.047,t)];
      }
      strap.quad(bridge(j/12,-1),bridge((j+1)/12,-1),bridge((j+1)/12,1),bridge(j/12,1),[1,1,1]);
    }
    // Shirt buttons and crossed boot laces.
    for(let y=.075;y<.43;y+=.075){
      let z=zAt(0,y,false,.003),pts=[];
      for(let j=0;j<=12;j++){let a=j*tau/12;pts.push([Math.cos(a)*.004,y+Math.sin(a)*.004,z-.001])}
      tube(metal,pts,pts.map(()=>.0017),'#856344',5);
    }
    for(let j=0;j<4;j++){
      let y=-.045+j*.019,z=-.103+j*.012;
      tube(laces,[[-.033,y,z],[.033,y+.014,z+.003]],[.0025,.0025],'#b5925c',5);
      tube(laces,[[.033,y,z],[-.033,y+.014,z+.003]],[.0025,.0025],'#b5925c',5);
    }
    return {vest,seams,collar,shirtCollar,pockets,strap,metal,laces};
  }
  function fieldSeams(){
    let m=new Mesh();
    for(let side of [-1,1]){
      let paths=[
        [[side*.077,.29,-.104],[side*.102,.30,-.105],[side*.136,.295,-.094]],
        [[side*.148,.08,-.068],[side*.164,.19,-.080],[side*.181,.31,-.073],[side*.188,.40,-.051]],
        [[side*.078,.43,-.096],[side*.127,.44,-.075],[side*.180,.43,-.051]]
      ];
      for(let p of paths)strand(m,p,.0015,[1,1,1],4);
    }
    for(let j=0;j<24;j++){
      let y=.025+j*.009;
      tube(m,[[-.005,y,-.105],[.005,y+.002,-.105]],[.0012,.0012],[.84,.80,.69],5);
    }
    return m;
  }
  function foldedHood(){
    let m=new Mesh();
    for(let side of [-1,1]){
      let p=curve([[side*.07,.49,-.035],[side*.14,.48,.04],[side*.13,.43,.13],[0,.42,.17]],5);
      tube(m,p,p.map((_,i)=>.018+.014*Math.sin(Math.PI*i/(p.length-1))),[1,1,1],8);
    }
    return m;
  }
  function hand(side,curl=0){
    let m=new Mesh(),nails=new Mesh(),creases=new Mesh();
    function oval(mesh,center,scale,col){
      function at(a,b){
        let n=[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)];
        return [add(center,n.map((v,i)=>v*scale[i])),norm(n.map((v,i)=>v/scale[i]))];
      }
      for(let i=0;i<7;i++)for(let j=0;j<12;j++){
        let a=j*tau/12,aa=(j+1)*tau/12,b=i*Math.PI/7,bb=(i+1)*Math.PI/7;
        let p=at(a,b),q=at(aa,b),r=at(aa,bb),s=at(a,bb);
        mesh.tri(p[0],q[0],r[0],col,[p[1],q[1],r[1]]);mesh.tri(p[0],r[0],s[0],col,[p[1],r[1],s[1]]);
      }
    }
    let palm=roundedProfile([[-.069,.027,.013,-.003],[-.059,.034,.017,-.002],[-.040,.037,.020,-.002],
      [-.018,.031,.020,0],[.002,.025,.018,0],[.018,.022,.017,0]],20,.88);
    m.p.push(...palm.p);m.n.push(...palm.n);m.c.push(...palm.c);
    for(let j=0;j<4;j++){
      let x=side*(-.025+j*.016),l=[.050,.059,.055,.043][j],r=[.0084,.0088,.0083,.0070][j];
      let controls=[[x,-.056,0],[x*1.04,-.068,.0005],[x*1.07,-.057-l*.57,-.004],
        [x*1.06,-.057-l*.83,-.011],[x*1.02,-.057-l,-.014]];
      controls=controls.map(([xx,y,z],k)=>{
        let a=curl*[0,.10,.55,1.05,1.45][k],dy=y+.056;
        return [xx,-.056+Math.cos(a)*dy-Math.sin(a)*z,Math.sin(a)*dy+Math.cos(a)*z];
      });
      let p=curve(controls,4);
      tube(m,p,p.map((_,k)=>r*(1-.34*k/(p.length-1))),[1,1,1],9);
      let end=p[p.length-1];oval(m,end,[r*.64,r*.65,r*.64],[1,1,1]);
      oval(nails,[end[0],end[1]+.005,end[2]+r*.57],[r*.48,.006,r*.14],'#c58f78');
      oval(m,[x,-.063,.007],[r*.82,.008,.005],[1,1,1]);
      let q=p[Math.floor(p.length*.55)];
      tube(creases,[[q[0]-r*.55,q[1],q[2]+r*.88],[q[0],q[1]-.0007,q[2]+r],[q[0]+r*.55,q[1],q[2]+r*.88]],
        [.00025,.00038,.00025],'#9d6d54',5);
    }
    oval(m,[-side*.023,-.038,-.006],[.017,.025,.016],[1,1,1]);
    let p=curve([[-side*.025,-.026,0],[-side*(.041-curl*.003),-.039,-.005],
      [-side*(.048-curl*.014),-.053,-.013-curl*.011],
      [-side*(.045-curl*.024),-.065+curl*.010,-.020-curl*.013]],4);
    tube(m,p,p.map((_,k)=>.012*(1-.38*k/(p.length-1))),[1,1,1],10);
    let end=p[p.length-1];oval(m,end,[.0075,.008,.0075],[1,1,1]);
    oval(nails,[end[0]-side*.003,end[1]+.004,end[2]+.005],[.0045,.006,.002],'#c58f78');
    let lines=[
      [[-side*.020,-.022,-.019],[-side*.012,-.038,-.023],[-side*.013,-.051,-.020]],
      [[-side*.015,-.049,-.019],[side*.002,-.053,-.020],[side*.024,-.048,-.016]]
    ];
    for(let l of lines){let p=curve(l,4);tube(creases,p,p.map((_,i)=>.00035*Math.sin(Math.PI*(i+.5)/p.length)),'#a27058',5)}
    return {skin:m,nails,creases};
  }
  function sawMesh(){
    let m=new Mesh(),steel='#9caaa4',edge='#c0c7b6';
    // A compact carpenter's hand saw, kept for woodworking.
    let a=[-.020,-.03,0],b=[.020,-.03,0],c=[.011,-.37,0],d=[-.011,-.37,0];
    m.quad(a,b,c,d,steel);
    for(let j=0;j<17;j++){
      let y=-.04-j*.019;
      m.tri([-.020,y,0],[-.028,y-.010,0],[-.019,y-.019,0],edge);
    }
    let loop=curve([[-.022,-.02,0],[-.034,.025,0],[-.020,.070,0],[.021,.070,0],[.034,.02,0],[.020,-.02,0]],3);
    tube(m,loop,loop.map(()=>.008),'#765035',7);return m;
  }
  function gardenTool(){
    let m=new Mesh(),p=curve([[0,.065,0],[0,.015,0],[0,-.085,0]],4);
    tube(m,p,p.map((_,i)=>.016*(1-i/p.length*.27)),'#80613f',8);
    let a=[0,-.085,0],l=[-.043,-.15,-.009],r=[.043,-.15,-.009],tip=[0,-.218,0],mid=[0,-.15,-.016];
    m.tri(a,l,mid,'#9ba8a0');m.tri(a,mid,r,'#aab4a9');
    m.tri(l,tip,mid,'#a8b3a7');m.tri(mid,tip,r,'#929f98');return m;
  }
  function basketMesh(){
    let m=roundedProfile([[-.12,.075,.06],[-.10,.09,.075],[.075,.115,.09],[.09,.116,.092]],18);
    for(let j=0;j<7;j++){
      let y=-.09+j*.027,rx=mix(.09,.115,j/6),rz=mix(.075,.09,j/6),pts=[];
      for(let k=0;k<=24;k++){let a=k*tau/24;pts.push([Math.cos(a)*rx,y+Math.sin(a*12)*.002,Math.sin(a)*rz])}
      tube(m,pts,pts.map(()=>.004),[.78,.68,.46],5);
    }
    let h=curve([[-.105,.07,0],[-.085,.18,0],[0,.22,0],[.085,.18,0],[.105,.07,0]],4);
    tube(m,h,h.map(()=>.010),[.72,.59,.38],7);return m;
  }
  function fieldImplement(pick){
    let m=new Mesh(),p=curve([[0,.09,0],[.008,-.12,0],[0,-.42,0]],5);
    tube(m,p,p.map((_,i)=>.018-i/p.length*.004),'#866142',9);
    for(let j=0;j<4;j++){
      let y=-.19-j*.025;
      tube(m,[[0,y,0],[.001,y-.010,0]],[.018,.018],'#b09261',8);
    }
    let metal='#a7b3a7';
    if(pick){
      for(let side of [-1,1]){
        let pts=curve([[0,-.40,0],[side*.10,-.40,0],[side*.20,-.46,0]],4);
        tube(m,pts,pts.map((_,i)=>.030*(1-i/pts.length*.84)),metal,7);
      }
    }else{
      m.quad([-.028,-.38,-.024],[.055,-.36,-.024],[.17,-.40,-.018],[.16,-.49,-.018],metal);
      m.quad([-.028,-.38,.024],[.16,-.49,.018],[.17,-.40,.018],[.055,-.36,.024],metal);
      m.quad([.17,-.40,-.018],[.17,-.40,.018],[.16,-.49,.018],[.16,-.49,-.018],'#c4c9b9');
    }
    return m;
  }
  function heldModels(){
    const result={},ball=G.sphere(10,14),cyl=G.cylinder(1,12);
    function piece(m,src,p,s,col){
      let color=G.rgb(col);
      for(let i=0;i<src.p.length;i+=3){
        m.p.push(...p.map((v,k)=>v+src.p[i+k]*s[k]));
        let n=norm([0,1,2].map(k=>src.n[i+k]/s[k]));m.n.push(...n);
        m.c.push(...color.map((v,k)=>v*src.c[i+k]));
      }
    }
    const oval=(m,p,s,c)=>piece(m,ball,p,s,c);
    function make(id,fn){let m=new Mesh();fn(m);result[id]=m}
    make('fruit',m=>{
      oval(m,[0,0,0],[.062,.072,.055],'#df9138');
      oval(m,[-.018,.054,0],[.025,.012,.040],'#648645');
      tube(m,[[0,.055,0],[.012,.080,.004]],[.004,.003],'#735035');
    });
    for(let id of ['meat','cooked'])make(id,m=>{
      oval(m,[0,0,0],[.075,.028,.053],id==='meat'?'#b75c50':id==='cooked'?'#89502e':'#c67a30');
      for(let j=0;j<4;j++)oval(m,[-.043+j*.028,.023,0],[.004,.003,.038],'#65391f');
    });
    make('roasted',m=>{
      oval(m,[0,0,0],[.062,.072,.055],'#bd7731');
      for(let j=0;j<3;j++)oval(m,[-.033+j*.030,.027,.038],[.008,.017,.005],'#704323');
    });
    make('water',m=>{
      oval(m,[0,-.01,0],[.044,.075,.041],'#779d93');
      piece(m,cyl,[0,.057,0],[.022,.031,.022],'#936c40');
      piece(m,cyl,[0,.073,0],[.024,.018,.024],'#745332');
    });
    make('stone',m=>piece(m,G.sphere(5,8,.25),[0,0,0],[.065,.048,.058],'#878678'));
    for(let id of ['branch','log'])make(id,m=>{
      tube(m,[[0,-.10,0],[.01,0,0],[0,.11,0]],[id==='log'?.052:.018,id==='log'?.05:.015,id==='log'?.05:.01],'#795533',10);
      if(id==='log')oval(m,[0,.111,0],[.047,.004,.047],'#bc8f50');
    });
    make('leaf',m=>{
      oval(m,[0,0,0],[.044,.075,.009],'#789b48');
      tube(m,[[0,-.078,.004],[0,0,.010],[0,.072,.002]],[.002,.0015,.0005],'#b1bf69',5);
      for(let side of [-1,1])for(let j=0;j<4;j++)
        tube(m,[[0,-.042+j*.023,.009],[side*.032,-.021+j*.021,.005]],[.001,.0004],'#a6b861',5);
    });
    make('fiber',m=>{
      for(let j=0;j<12;j++){
        let x=(j-5.5)*.005,z=Math.sin(j*2.4)*.013;
        tube(m,[[x,-.075,z],[x*.65,0,z*.7],[x,.075,z]],[.003,.003,.002],'#b49c55',5);
      }
      tube(m,[[-.032,0,.01],[0,-.005,.019],[.032,0,.01]],[.004,.004,.004],'#765334',6);
    });
    make('rope',m=>{
      for(let j=0;j<3;j++){
        let pts=[];for(let k=0;k<=24;k++){let a=k*tau/24;pts.push([Math.cos(a)*(.051-j*.009),Math.sin(a)*(.051-j*.009),j*.008])}
        tube(m,pts,pts.map(()=>.006),'#b48c52',6);
      }
    });
    make('seed',m=>oval(m,[0,0,0],[.017,.029,.014],'#bb8950'));
    make('trailFeed',m=>{
      oval(m,[0,-.012,0],[.046,.052,.034],'#987242');
      piece(m,cyl,[0,.040,0],[.026,.024,.024],'#aa8550');
      tube(m,[[-.025,.026,.02],[0,.022,.032],[.025,.026,.02]],[.003,.003,.003],'#684b2c',6);
    });
    make('saddle',m=>{
      oval(m,[0,-.01,0],[.065,.022,.077],'#557366');
      oval(m,[0,.008,0],[.048,.023,.058],'#795839');
      for(let side of [-1,1])tube(m,[[side*.05,0,0],[side*.06,-.04,.008]],[.005,.004],'#957046',6);
    });
    result.basket=basketMesh();
    return result;
  }
  function register(r){
    for(let [tag,fem] of [['hero',false],['mira',true]]){
      let a=faceAssets(fem);
      r.register(tag+'Face',a.face,0,5);r.register(tag+'Detail',a.detail,0,0);r.register(tag+'Lids',a.lids,0,5);r.register(tag+'Eyes',a.eyes,0,9);
      r.register(tag+'Lips',a.lips,0,0);r.register(tag+'Hair',hairMesh(fem),0,6);r.register(tag+'Ears',ears(fem),0,5);
    }
    r.register('tailored',loft([[0,.137,.093],[.05,.145,.099],[.15,.153,.101],[.27,.177,.108],[.39,.201,.104],[.45,.206,.088],[.49,.168,.075],[.53,.079,.061]],28,.88),0,4);
    r.register('trousers',loft([[-.11,.148,.088],[-.07,.170,.101],[.015,.166,.105],[.06,.142,.093]],22),0,4);
    r.register('thigh',loft([[-.5,1,.90],[-.31,1.10,1.02],[0,1.03,.96],[.32,.82,.82],[.5,.75,.77]],14),0,4);
    r.register('shin',loft([[-.5,.77,.78],[-.24,.91,.87],[.02,.91,.88],[.34,.65,.66],[.5,.62,.62]],14),0,4);
    r.register('upperArm',loft([[-.5,.84,.87],[-.28,1.05,1.02],[.10,.88,.89],[.5,.68,.70]],12),0,4);
    r.register('forearm',loft([[-.5,.78,.80],[-.20,.93,.93],[.12,.78,.78],[.5,.56,.59]],12),0,5);
    r.register('shoulderCap',loft([[-.057,.040,.046],[-.032,.058,.061],[.003,.064,.068],
      [.028,.051,.056],[.045,.023,.031],[.049,.004,.006]],22,.88),0,4);
    r.register('flexCloth',loft([[-.5,.76,.81],[-.28,.94,.98],[0,1,1.04],
      [.28,.94,.95],[.5,.77,.79]],18,.90),0,4);
    r.register('bootShape',roundedProfile([[-.12,.057,.132,-.048],[-.103,.063,.143,-.049],[-.075,.064,.139,-.047],
      [-.035,.061,.115,-.036],[.018,.052,.068,-.005],[.045,.046,.054,.001]],20),0,7);
    r.register('bootSole',roundedProfile([[-.121,.057,.134,-.048],[-.113,.064,.144,-.049],[-.101,.064,.144,-.049]],20),0,7);
    for(let [tag,side] of [['handL',-1],['handR',1]]){
      for(let i=0;i<=3;i++){
        let name=tag+(i?'Grip'+i:''),h=hand(side,i/3);
        r.register(name,h.skin,0,5);r.register(name+'Nails',h.nails,0,5);r.register(name+'Lines',h.creases,0,0);
      }
    }
    let w=wardrobe();r.register('jacketTrim',w.trim,0,4);r.register('shirtPanel',w.shirt,0,4);r.register('lapel',w.lapel,0,4);
    r.register('fieldSeams',fieldSeams(),0,4);r.register('foldedHood',foldedHood(),0,4);
    let explorer=explorerClothes();
    for(let name of ['vest','seams','collar','shirtCollar','pockets','strap','metal','laces'])
      r.register('explorer_'+name,explorer[name],0,name==='strap'?7:name==='metal'?9:4);
    r.register('fieldSaw',sawMesh(),0,9);
    r.register('fieldAxe',fieldImplement(false),0,8);r.register('fieldPick',fieldImplement(true),0,8);
    r.register('neckWrap',loft([[0,.075,.069],[.025,.086,.075],[.063,.072,.068],[.072,.062,.060]],20),0,5);
    r.register('fieldScarf',scarfMesh(),0,4);
    r.register('fieldTrowel',gardenTool(),0,9);r.register('fieldBasket',basketMesh(),0,7);
    let skewer=new Mesh();tube(skewer,[[0,0,.06],[0,0,-.50],[0,0,-.56]],[.008,.006,.002],'#966940',7);
    r.register('cookStick',skewer,0,7);
    let buckle=new Mesh(),bp=[[-.031,-.020,0],[.031,-.020,0],[.031,.020,0],[-.031,.020,0],[-.031,-.020,0]];
    tube(buckle,bp,bp.map(()=>.0035),'#c89b54',7);tube(buckle,[[0,0,0],[.027,0,0]],[.0025,.0025],'#c89b54',6);
    r.register('beltBuckle',buckle,0,9);
    for(let [id,m] of Object.entries(heldModels()))r.register('held_'+id,m,0,7);
    r.register('pouch',roundedProfile([[-.5,.35,.34],[-.43,.48,.46],[.34,.50,.48],[.47,.42,.40],[.5,.30,.32]],16),0,7);
  }
  function draw(batch,o,opt={}){
    let t=opt.time||0,mira=!!opt.sister,scale=mira?.99:1.04,phase=o.phase||0,moving=!!o.moving;
    let gesture=opt.gesture,grip=gesture?Math.sin(Math.PI*clamp(gesture.progress,0,1)):0;
    let gather=gesture?.kind==='gather'?smooth(0,.34,gesture.progress)*(1-smooth(.65,1,gesture.progress)):0;
    let yaw=o.yaw,source=gesture?.source;
    if(gather&&source){
      let aim=Math.atan2(source.x-o.x,-(source.z-o.z));
      yaw+=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*gather;
    }
    let seat=clamp(opt.seatAmount||0,0,1);
    let base=(opt.baseY??W.height(o.x,o.z))+(o.jump||0)+(opt.ride?(opt.rideHeight??.52):0)-seat*.80;
    let root=model([o.x,base,o.z],[scale,scale,scale],[0,-yaw,0]);
    let skin=mira?'#c99173':'#ba886b',hair=mira?'#4b3026':'#493329';
    let jacket=mira?'#546b55':'#596346',shirt=mira?'#e5d9bb':'#eee5d2',
      pants=mira?'#594334':'#604737',boot=mira?'#61432e':'#65452f';
    let crouch=gather*.46,wave=moving?1:0,step=Math.sin(phase)*wave;
    let bob=moving?-.017-.013*Math.cos(phase*2):Math.sin(t*1.6)*.004;
    let twist=moving?Math.sin(phase)*.075:Math.sin(t*.8)*.012,lean=moving?-.045:.012;
    let torso=model([0,.86+bob-crouch,0],[1,1,1],[lean-gather*.99,twist,-step*.018]);
    let B=mm(root,torso);
    const place=(parent,name,p,s,c,r=[0,0,0])=>put(batch,name,mm(parent,model(p,s,r)),c);
    const beam=(parent,name,a,b,r,c,r2=r)=>put(batch,name,mm(parent,segment(a,b,r,r2)),c);
    const rootPart=(name,p,s,c,r)=>place(root,name,p,s,c,r);
    // Ivory rolled-sleeve shirt, olive field vest and leather equipment.
    rootPart('trousers',[0,.845+bob-crouch,0],[1,1,1],pants,[0,twist*.4,0]);
    place(B,'tailored',[0,0,0],[1,1,1],shirt);
    place(B,'explorer_vest',[0,0,0],[1,1,1],jacket);
    place(B,'explorer_collar',[0,0,0],[1,1,1],jacket);
    place(B,'explorer_shirtCollar',[0,0,0],[1,1,1],shirt);
    place(B,'explorer_pockets',[0,0,0],[1,1,1],jacket);
    place(B,'explorer_seams',[0,0,0],[1,1,1],'#ffffff');
    place(B,'explorer_strap',[0,0,0],[1,1,1],'#795337');
    place(B,'explorer_metal',[0,0,0],[1,1,1],'#ffffff');
    beam(B,'skinLimb',[0,.51,.003],[0,.61,.003],.047,skin);
    place(B,'fieldScarf',[0,0,0],[1,1,1],mira?'#427d75':'#b18b4f');
    // Belt and small field pouch.
    place(root,'leather',[0,.874+bob-crouch,0],[.166,.023,.102],'#66513b');
    place(root,'leatherSmall',[0,.874+bob-crouch,-.101],[.037,.025,.012],'#a79165');
    place(root,'beltBuckle',[0,.874+bob-crouch,-.113],[1,1,1],'#ffffff');
    place(root,'pouch',[.145,.805+bob-crouch,.03],[.10,.17,.095],'#725b43',[0,0,-.08]);
    place(root,'pouch',[-.16,.81+bob-crouch,.035],[.085,.14,.09],'#795438',[0,0,.10]);
    if(opt.tool==='basket'&&opt.held!=='basket')place(root,'fieldBasket',[.21,.79+bob,.05],[.85,.85,.85],'#ad915e',[0,0,-.08]);
    if(opt.tool==='saw'&&opt.held!=='saw'&&!(opt.chop>0))place(B,'fieldSaw',[-.10,.42,.205],[.72,.72,.72],'#ffffff',[0,0,-.45]);
    if(opt.tool==='trowel'&&opt.held!=='trowel'&&!(opt.work>0))place(root,'fieldTrowel',[-.17,.86,.07],[.85,.85,.85],'#ffffff',[0,0,.16]);
    if((opt.tool==='axe'||opt.tool==='pickaxe')&&opt.held!==opt.tool&&!(opt.chop>0))place(B,opt.tool==='axe'?'fieldAxe':'fieldPick',[-.11,.46,.19],[.78,.78,.78],'#ffffff',[0,0,-.45]);
    // Gaze and head turn independently of the torso.
    let look=mira?clamp(opt.lookYaw||0,-1.05,1.05):Math.sin(t*.65)*.025;
    let eat=opt.gesture?.kind==='eat'?Math.sin(Math.PI*clamp(opt.gesture.progress,0,1)):0;
    let pitch=(opt.talk&&mira?-.035:Math.sin(t*1.2)*.009)-eat*.12+(mira?0:(opt.lookPitch||0)*.26);
    let head=mm(B,model([0,.699,0],[1.045,1.045,1.045],[pitch,-look,Math.sin(t*.8)*.012+(mira?.012:0)]));
    let tag=mira?'mira':'hero';
    place(head,tag+'Face',[0,0,0],[1,1,1],skin);
    place(head,tag+'Detail',[0,0,0],[1,1,1],'#ffffff');
    place(head,tag+'Lids',[0,0,0],[1,1,1],skin);
    let blinkPhase=(t+(mira?1.3:0))%4.9,blink=blinkPhase<.16?1-.97*Math.sin(blinkPhase/.16*Math.PI):1;
    let eyesM=mm(mm(model([0,.019,0]),model([0,0,0],[1,blink,1])),model([0,-.019,0]));
    put(batch,tag+'Eyes',mm(head,eyesM),'#ffffff');
    let mouth=mira&&opt.talk?1+Math.max(0,Math.sin(t*14)*Math.sin(t*5))*.70:1+eat*Math.max(0,Math.sin(t*15))*.38;
    let lipsM=mm(mm(model([0,-.074,0]),model([0,0,0],[1,mouth,1])),model([0,.074,0]));
    put(batch,tag+'Lips',mm(head,lipsM),'#ffffff');
    place(head,tag+'Hair',[0,0,0],[1,1,1],hair);
    place(head,tag+'Ears',[0,0,0],[1,1,1],skin);
    if(opt.rain>.12){
      let wet=clamp((opt.rain-.1)*1.4,0,1);
      for(let j=0;j<10;j++){
        let side=j%2?1:-1,q=((t*(.23+(j%3)*.03)+j*.173)%1);
        let x=side*(.020+(j%5)*.011),y=.065-q*.135;
        // Small beads track down the temples and cheeks.
        let z=-.091-Math.sin(Math.PI*q)*.006;
        place(head,'dropBead',[x,y,z],[.0015*wet,.0028*wet,.0017*wet],'#bdd1c5');
      }
      for(let j=0;j<8;j++){
        let side=j%2?1:-1,q=(t*.3+j*.19)%1;
        place(B,'dropBead',[side*(.12+(j%4)*.022),.46-q*.24,-.097],[.0022*wet,.004*wet,.002*wet],'#a3b7a8');
      }
    }
    for(let side of [-1,1]){
      if(mira)place(head,'leatherSmall',[side*.086,-.049,.005],[.007,.010,.007],'#c1a06a');
    }
    for(let side of [-1,1]){
      let running=o.gait==='run',q=((phase+(side<0?0:Math.PI))/tau%1+1)%1;
      let stride=running?.38:.39,stance=running?.42:.62,z=side*.025,lift=0,pitchFoot=0;
      if(moving){
        if(q<stance){
          let u=q/stance;z=mix(-stride,stride,u);
          pitchFoot=-.10*(1-smooth(0,.22,u))+.19*smooth(.72,1,u);
        }else{
          let u=(q-stance)/(1-stance);z=mix(stride,-stride,smooth(0,1,u));
          lift=Math.pow(Math.sin(Math.PI*u),1.5)*(running?.17:.105);
          pitchFoot=mix(.19,-.10,smooth(0,1,u));
        }
      }
      let dx=side*.090*scale,dz=z*scale,wx=o.x+Math.cos(yaw)*dx-Math.sin(yaw)*dz;
      let wz=o.z+Math.sin(yaw)*dx+Math.cos(yaw)*dz;
      let slope=opt.baseY!=null?0:clamp((W.height(wx,wz)-W.height(o.x,o.z))/scale,-.12,.12);
      let hip=[side*.088,.85+bob-crouch,0],ankle=opt.ride?[side*.23,.29,.08]:[side*.090,.12+lift+slope,z];
      if(seat)ankle=ankle.map((v,i)=>mix(v,[side*.11,.45,-.38][i],seat));
      let dir=norm(sub(ankle,hip)),d=Math.max(.08,Math.min(.819,Math.hypot(...sub(ankle,hip)))),l1=.425,l2=.395;
      let along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
      let front=[0,0,-1],bend=norm(sub(front,mul(dir,dot(front,dir))));
      let knee=add(add(hip,mul(dir,along)),mul(bend,h));
      beam(root,'thigh',hip,knee,.084,pants,.088);
      let kneeAxis=norm(add(norm(sub(hip,knee)),norm(sub(knee,ankle))));
      beam(root,'flexCloth',add(knee,mul(kneeAxis,-.045)),add(knee,mul(kneeAxis,.045)),.062,pants,.065);
      beam(root,'shin',knee,ankle,.069,pants,.072);
      let bootTop=add(ankle,mul(sub(knee,ankle),.54));
      beam(root,'leatherLimb',ankle,bootTop,.064,boot,.075);
      let cuffLow=add(ankle,mul(sub(knee,ankle),.48)),cuffHigh=add(ankle,mul(sub(knee,ankle),.59));
      beam(root,'leatherLimb',cuffLow,cuffHigh,.082,'#79533a',.080);
      place(root,'bootShape',ankle,[1,1,1],boot,[pitchFoot,0,0]);
      place(root,'bootSole',ankle,[1,1,1],'#40382b',[pitchFoot,0,0]);
      place(root,'explorer_laces',ankle,[1,1,1],'#ffffff',[pitchFoot,0,0]);
      let pocket=add(hip,mul(sub(knee,hip),.42));
      place(root,'pouch',[side*.160,pocket[1],pocket[2]],[.040,.15,.115],pants);
      place(root,'pouch',[side*.177,pocket[1]+.048,pocket[2]],[.025,.055,.11],mira?'#526451':'#60634e');
      let hit=(opt.chop||0)>0?Math.sin((1-opt.chop/.48)*Math.PI):0;
      let shoulder=[torso[0]*side*.193+torso[4]*.431+torso[12],
        torso[1]*side*.193+torso[5]*.431+torso[13],torso[2]*side*.193+torso[6]*.431+torso[14]];
      let swing=moving?-z*.72:0;
      let elbow=[side*.246,1.040+bob+hit*.10,swing*.50-.028-hit*.20];
      let stroke=opt.tool==='saw'&&opt.chop>0?Math.sin((1-opt.chop/.48)*Math.PI*5)*.075:0;
      let wrist=[side*.237,.840+bob+hit*.27,swing-.054-hit*.43+stroke];
      if(seat>0){
        elbow=elbow.map((v,i)=>mix(v,[side*.23,.96,-.12][i],seat));
        wrist=wrist.map((v,i)=>mix(v,[side*.11,.80,-.28][i],seat));
      }else if(gather>0){
        let target=side===1?[.11,.19,-.45]:[side*.20,.75,-.12];
        if(side===1&&source){
          let dx=source.x-o.x,dz=source.z-o.z,c=Math.cos(yaw),s=Math.sin(yaw);
          let height=['fruit','leaf','fiber'].includes(source.type)?.47:.19;
          target=[(c*dx+s*dz)/scale,clamp((W.height(source.x,source.z)-base)/scale+height,.12,1.25),
            (-s*dx+c*dz)/scale];
        }
        wrist=wrist.map((v,i)=>mix(v,target[i],gather));
        let dir=norm(sub(wrist,shoulder)),dist=Math.max(.05,Math.min(.48,Math.hypot(...sub(wrist,shoulder))));
        wrist=add(shoulder,mul(dir,dist));
        let along=(.255**2-.225**2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,.255**2-along*along));
        let pole=[side*.5,-.6,.35],bend=norm(sub(pole,mul(dir,dot(pole,dir))));
        elbow=add(add(shoulder,mul(dir,along)),mul(bend,h));
      }else if(side===1&&opt.held&&!opt.ride&&gesture?.kind!=='gather'){
        let eating=gesture?.kind==='eat',cooking=gesture?.kind==='cook';
        let reach=eating?smooth(0,.70,grip):cooking?grip*(.78+.18*Math.sin(t*9)):.28;
        elbow=[.25,1.04+reach*.16,-.04-reach*.10];
        wrist=[.23-reach*.17,.84+reach*(eating?.62:.22),-.06-reach*(eating?.10:.36)];
      }else if(opt.talk&&mira&&side===1){elbow=[.26,1.12,-.08];wrist=[.25,1.23,-.20+Math.sin(t*2)*.025]}
      place(root,'shoulderCap',shoulder,[1,1,1],shirt,[0,0,-side*.18]);
      beam(root,'upperArm',shoulder,elbow,.062,shirt,.066);
      let elbowAxis=norm(sub(shoulder,elbow));
      beam(root,'flexCloth',add(elbow,mul(elbowAxis,-.022)),add(elbow,mul(elbowAxis,.033)),.046,shirt,.049);
      beam(root,'forearm',elbow,wrist,.044,skin,.046);
      let cuff=add(elbow,mul(sub(wrist,elbow),.14));
      beam(root,'clothLimb',elbow,cuff,.053,'#d9cdb5',.055);
      let curl=side===1?(gesture?.kind==='gather'
        ?smooth(.36,.53,gesture.progress)*(1-smooth(.86,1,gesture.progress))
        :opt.held||hit>0?.65:.12):.12;
      let level=Math.round(clamp(curl,0,1)*3);
      let handTag=(side<0?'handL':'handR')+(level?'Grip'+level:'');
      let handRot=[hit*1.0-gather*.65,side*1.15,side*.05];
      place(root,handTag,wrist,[1,1,1],skin,handRot);
      place(root,handTag+'Nails',wrist,[1,1,1],'#ffffff',handRot);
      place(root,handTag+'Lines',wrist,[1,1,1],'#ffffff',handRot);
      if(side===1&&opt.held&&(!gesture||gesture.kind!=='gather'||gesture.progress>=.48)&&(!hit||!['axe','pickaxe','saw'].includes(opt.held))){
        let name={axe:'fieldAxe',pickaxe:'fieldPick',saw:'fieldSaw',trowel:'fieldTrowel',basket:'fieldBasket'}[opt.held]||'held_'+opt.held;
        if(gesture?.kind==='cook'){
          place(root,'cookStick',wrist,[1,1,1],'#ffffff');
          place(root,name,add(wrist,[0,0,-.52]),[.72,.72,.72],'#ffffff',[0,0,0]);
        }else place(root,name,add(wrist,[0,-.025,-.037]),[1,1,1],'#ffffff',
          ['axe','pickaxe','saw','trowel'].includes(opt.held)?[1.05,0,.08]:[.18,0,0]);
      }
      if(side===1&&opt.tool==='saw'&&hit>0){
        place(root,'fieldSaw',add(wrist,[0,-.035,-.02]),[1,1,1],'#ffffff',[1.25+hit*.23,0,.10]);
      }
      if(side===1&&['axe','pickaxe'].includes(opt.tool)&&hit>0){
        place(root,opt.tool==='axe'?'fieldAxe':'fieldPick',add(wrist,[0,-.035,-.02]),[.82,.82,.82],'#ffffff',[1.25+hit*.23,0,.10]);
      }
      if(side===1&&opt.tool==='trowel'&&opt.work>0){
        place(root,'fieldTrowel',add(wrist,[0,-.035,-.02]),[1,1,1],'#ffffff',[.8+Math.sin(t*9)*.3,0,.08]);
      }
    }
    if(!opt.shadow&&opt.baseY==null)put(batch,'disc',model([o.x,W.height(o.x,o.z)+.035,o.z],[.32,1,.29]),'#35452e');
  }
  function hands(batch,o,opt={}){
    let y=W.height(o.x,o.z)+(o.jump||0)+(opt.ride?(opt.rideHeight??.52):0),root=model([o.x,y,o.z],[1,1,1],[0,-o.yaw,0]);
    let step=o.moving?Math.sin(o.phase)*.035:0,hit=(opt.chop||0)>0?Math.sin((1-opt.chop/.48)*Math.PI):0;
    for(let side of [-1,1]){
      let g=opt.gesture,reach=g?Math.sin(Math.PI*clamp(g.progress,0,1)):0;
      let a=[side*.30,1.19,-.27],b=[side*.27,1.38+step*side,-.61-hit*.08];
      if(side===1&&opt.held&&g){
        if(g.kind==='gather'){b[0]-=reach*.06;b[1]-=reach*.57;b[2]-=reach*.27}
        else{b[0]-=reach*.12;b[1]+=reach*.17;b[2]+=reach*.28}
      }
      put(batch,'upperArm',mm(root,segment(a,b,.050,.052)),'#414b58');
      let curl=side===1?(g?.kind==='gather'?smooth(.36,.53,g.progress)*(1-smooth(.86,1,g.progress)):opt.held||hit>0?.65:.12):.12;
      let level=Math.round(clamp(curl,0,1)*3),handTag=(side<0?'handL':'handR')+(level?'Grip'+level:'');
      let hm=mm(root,model(b,[1,1,1],[1.5,0,side*.08]));
      put(batch,handTag,hm,'#b98262');put(batch,handTag+'Nails',hm,'#ffffff');put(batch,handTag+'Lines',hm,'#ffffff');
      if(side===1&&opt.held&&!hit&&(!g||g.kind!=='gather'||g.progress>=.48)){
        let name={axe:'fieldAxe',pickaxe:'fieldPick',saw:'fieldSaw',trowel:'fieldTrowel',basket:'fieldBasket'}[opt.held]||'held_'+opt.held;
        if(g?.kind==='cook'){
          put(batch,'cookStick',mm(root,model(b)),'#ffffff');
          put(batch,name,mm(root,model(add(b,[0,0,-.52]),[.72,.72,.72])),'#ffffff');
        }else put(batch,name,mm(root,model(add(b,[0,-.025,-.035]),[1,1,1],[1.1,0,0])),'#ffffff');
      }
      if(side===1&&opt.tool==='saw'&&hit>0)put(batch,'fieldSaw',mm(root,model(b,[1,1,1],[1.4,0,.08])),'#ffffff');
      if(side===1&&['axe','pickaxe'].includes(opt.tool)&&hit>0)
        put(batch,opt.tool==='axe'?'fieldAxe':'fieldPick',mm(root,model(b,[.8,.8,.8],[1.4+hit*.25,0,.08])),'#ffffff');
    }
  }
  window.Characters={register,draw,hands,tube,strand};
})();
