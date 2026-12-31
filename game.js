/* Canopy — survival simulation, character animation and interface. */
(() => {
  'use strict';
  const {add,sub,mul,dot,len,norm,mix,clamp,smooth,rgb,tint,model,segment,mm,put,random,Mesh}=G;
  const $=id=>document.getElementById(id), canvas=$('scene');
  let renderer;
  try{
    renderer=new G.Renderer(canvas);W.register(renderer);W.pondGeometry(renderer);
    let sail=new Mesh();sail.tri([0,0,0],[0,1,0],[1,.08,0],'#ffffff');renderer.register('sail',sail);
    let rainMesh=new Mesh();
    rainMesh.tri([-.5,0,0],[0,1,0],[.5,0,0]);
    rainMesh.tri([0,0,-.5],[0,1,0],[0,0,.5]);
    renderer.register('rainDrop',rainMesh);
    renderer.register('dropBead',G.sphere(4,6),0,9);
    let ring=new Mesh();
    for(let j=0;j<20;j++){
      let a=j*Math.PI/10,bb=(j+1)*Math.PI/10,p=(q,r)=>[Math.cos(q)*r,0,Math.sin(q)*r];
      ring.quad(p(a,1),p(bb,1),p(bb,.88),p(a,.88));
    }
    renderer.register('rainRing',ring);
    renderer.register('glow',G.sphere(4,7),4);
    for(let n of ['skin','hair','fabric','leather'])renderer.register(n,G.sphere(10,14));
    renderer.register('fur',G.sphere(9,13),0,8);
    for(let n of ['skinSmall','leatherSmall'])renderer.register(n,G.sphere(6,9));
    for(let n of ['skinLimb','clothLimb','leatherLimb'])renderer.register(n,G.cylinder(.78,11));
    renderer.register('torso',G.loft([[-.5,.72,.80],[-.30,.82,.91],[.05,.90,1],[.32,1,.92],[.46,.79,.75],[.5,.46,.64]]));
    let notch=new Mesh();
    for(let i=0;i<14;i++){
      let a=-.92+i*1.84/14,c=-.92+(i+1)*1.84/14;
      let p=q=>[Math.sin(q),.10,Math.cos(q)],v=q=>[Math.sin(q),-.10,Math.cos(q)];
      notch.quad(p(a),p(c),[Math.sin(c)*.74,0,Math.cos(c)*.74],[Math.sin(a)*.74,0,Math.cos(a)*.74],'#d6a96b');
      notch.quad(v(c),v(a),[Math.sin(a)*.74,0,Math.cos(a)*.74],[Math.sin(c)*.74,0,Math.cos(c)*.74],'#b58a50');
    }
    renderer.register('notch',notch,0,7);
    Characters.register(renderer);Animals.register(renderer);
    renderer.setStatic(W.staticBatches());
  }catch(e){console.error(e);$('fatal').classList.remove('hidden');return}
  const defs={
    stone:['Stone','◆'],branch:['Branch','⌁'],leaf:['Leaf','❧'],fiber:['Fiber','≋'],log:['Log','▰'],
    fruit:['Fruit','●'],seed:['Seed','◈'],water:['Water','◉'],meat:['Raw meat','◇'],
    cooked:['Cooked meat','◒'],roasted:['Roasted fruit','◉'],rope:['Rope','◎'],
    saw:['Wood saw','⌁'],basket:['Gathering basket','▧'],trowel:['Garden trowel','⌄'],
    axe:['Woodcutting axe',''],pickaxe:['Mining pick',''],trailFeed:['Trail feed',''],saddle:['Riding saddle','']
  };
  const recipes=[
    {id:'rope',name:'Rope',desc:'Twist fibers into a durable length of rope.',cost:{fiber:3},out:2},
    {id:'cooked',name:'Cooked meat',desc:'Cook raw meat over a lit campfire.',cost:{meat:1},fire:true,out:1},
    {id:'roasted',name:'Roasted fruit',desc:'Warm fruit over a lit campfire.',cost:{fruit:1},fire:true,out:1},
    {id:'saw',name:'Wood saw',desc:'Break trees in two strikes while equipped.',cost:{branch:3,stone:2,fiber:2},bench:true,unique:true,out:1},
    {id:'basket',name:'Gathering basket',desc:'Carry an extra fruit, leaf or fiber from plants.',cost:{branch:2,fiber:4},bench:true,unique:true,out:1},
    {id:'trowel',name:'Garden trowel',desc:'Grow crops faster and gather more fruit.',cost:{branch:2,stone:2,rope:1},bench:true,unique:true,out:1},
    {id:'axe',name:'Woodcutting axe',desc:'Break a tree in two strikes while equipped.',cost:{branch:3,stone:3,rope:1},bench:true,unique:true,out:1},
    {id:'pickaxe',name:'Mining pick',desc:'Mine large boulders and stone deposits in three strikes for five stone.',cost:{branch:3,stone:3,rope:1},bench:true,unique:true,out:1},
    {id:'trailFeed',name:'Trail feed',desc:'Offer to deer or elk. Three offers build trust.',cost:{fruit:2,seed:1},bench:true,out:3},
    {id:'saddle',name:'Riding saddle',desc:'Fit to a tamed deer or elk before riding.',cost:{fiber:4,rope:3,leaf:3},bench:true,out:1}
  ];
  const plans=[
    {id:'fire',name:'Campfire',desc:'Provides warmth and lets you cook food.',cost:{stone:3,branch:3}},
    {id:'shelter',name:'Jungle shelter',desc:'A roof of woven leaves protects you from rain and wind.',cost:{branch:8,leaf:10,rope:2}},
    {id:'tent',name:'Canvas tent',desc:'A small A-frame camp tent with a walk-in entrance and rain cover.',cost:{branch:4,leaf:8,fiber:4,rope:2}},
    {id:'home',name:'Timber home',desc:'A roomy log cabin with a roof, windows and an open doorway.',cost:{log:12,stone:8,branch:8,rope:4,leaf:8}},
    {id:'farm',name:'Garden bed',desc:'Plant seeds here. Crops grow over time and can be harvested.',cost:{branch:3,stone:2}},
    {id:'bench',name:'Crafting workbench',desc:'A sturdy table for crafting and equipping field tools.',cost:{branch:5,stone:3}},
    {id:'boat',name:'Escape boat',desc:'Build at the shoreline, then complete three construction stages to escape.',cost:{log:18,branch:12,leaf:6,rope:6}}
  ];
  const inv={};for(let k of Object.keys(defs))inv[k]=0;
  Object.assign(inv,{fruit:2,water:2});
  const player={x:0,z:28,yaw:0,pitch:-.08,vy:0,jump:0,phase:0,moving:false};
  const sister={x:1.8,z:30.1,yaw:0,phase:0,moving:false};
  let structures=[],debris=[],falling=[],chips=[],chopTimer=0,debrisId=1,elapsed=0,stamina=100,health=100,hunger=100,thirst=100,warmth=100;
  const tools=['saw','basket','trowel','axe','pickaxe'];
  let view='third',panel='',placing=null,rotation=0,selected=null,action=0,actionId='',lastInteract=-Infinity,equipped='',selectedItem='fruit',mountedId=null;
  let hotSlots=['fruit','water',null,null,null,null,null,null],hotIndex=0,gesture=null,hotSignature='',recordChoice=0;
  function heldItem(){
    let k=hotSlots[hotIndex];return k&&inv[k]>0?k:'';
  }
  function freeHot(){return hotSlots.findIndex(k=>!k||!inv[k])}
  function assignHot(k){
    if(!k||!inv[k])return;
    let i=hotSlots.indexOf(k);
    if(i<0){i=freeHot();if(i<0)i=hotIndex;hotSlots[i]=k}
    hotIndex=i;hotSignature='';
  }
  function selectHot(i){
    if(i<0||i>=hotSlots.length)return;
    hotIndex=i;let k=heldItem();equipped=tools.includes(k)?k:'';hotSignature='';
    Soundscape.effect('select');
  }
  function animateAction(kind,item,duration,source=null){
    gesture={kind,item,start:elapsed,duration,source};
  }
  function faceFire(){
    let fire=nearby('fire',5);if(!fire)return;
    let angle=Math.atan2(player.x-fire.x,player.z-fire.z);
    for(let off of [0,.7,-.7,1.4,-1.4,2.1,-2.1,Math.PI]){
      let a=angle+off,x=fire.x+Math.sin(a)*1.30,z=fire.z+Math.cos(a)*1.30;
      if(!blocked(x,z,.27,player)){
        player.x=x;player.z=z;player.yaw=Math.atan2(fire.x-x,-(fire.z-z));return;
      }
    }
  }
  function gesturePose(){
    if(!gesture)return null;
    return {kind:gesture.kind,item:gesture.item,source:gesture.source,progress:clamp((elapsed-gesture.start)/gesture.duration,0,1)};
  }
  const mount=()=>W.animals.find(a=>a.id===mountedId&&a.alive&&a.tamed);
  const woodTool=()=>equipped==='saw'||equipped==='axe';
  let inspectAngle=0,inspectPitch=.10,inspectDistance=3.2;
  let talkTimer=0,talkClock=52,animalClock=4,dialogueFacing=0,dialogueLines=[];
  let keys=new Set(),mouseDown=false,miningHeld=false,dragX=0,dragY=0,noticeUntil=0,noticeTimer=0,weatherValue=0,weatherType='Fair',weatherName='Humid';
  let finished=false,dead=false,started=false,stepClock=0,birdClock=3,uiClock=0,saveClock=0,lightning=0,lightClock=0;
  let difficulty='normal',guideCache=null,ending=null,craftCategory='all',craftSelection='rope';
  const escapeDuration=19,requiredTools=['axe','pickaxe'];
  const escapeChapters=[
    {at:0,title:'01 / 04 · Departure',line:'Elena, it’s time. Let’s go.',role:'hero'},
    {at:4,title:'02 / 04 · The tide',line:'The tide lifts your boat from the shore.'},
    {at:8.5,title:'03 / 04 · Open water',line:'I can see the open sea. We made it.',role:'mira'},
    {at:14,title:'04 / 04 · Beyond the canopy',line:'The island slips behind you. You are free.'}
  ];
  for(let c of escapeChapters)if(c.role)Soundscape.registerLine(c.role,c.line);
  const R=random(9567), up=(x,z)=>W.height(x,z), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const fwd=y=>[Math.sin(y),0,-Math.cos(y)],right=y=>[Math.cos(y),0,Math.sin(y)];
  const point=(x,y,z)=>[x,y,z], yAt=o=>up(o.x,o.z);
  // Static colliders are indexed once. Trees and stone deposits can still disappear.
  const solidCells=new Map(),cellSize=8;
  function indexSolid(o,r,kind){
    let c={o,r,kind};
    for(let ix=Math.floor((o.x-r)/cellSize);ix<=Math.floor((o.x+r)/cellSize);ix++)
      for(let iz=Math.floor((o.z-r)/cellSize);iz<=Math.floor((o.z+r)/cellSize);iz++){
        let key=ix+','+iz;if(!solidCells.has(key))solidCells.set(key,[]);
        solidCells.get(key).push(c);
      }
  }
  for(let t of W.trees)indexSolid(t,t.r,'tree');
  for(let r of W.rocks)indexSolid(r,r.r,'rock');
  for(let n of W.nodes)if(n.type==='stone')indexSolid(n,n.deposit?.75:.32,'node');
  const rideable=a=>a&&['deer','elk'].includes(a.species);
  const animalRadius=a=>({deer:.52,elk:.65,boar:.48,tiger:.68,wolf:.48,fox:.32,rabbit:.22}[a.species]||.42);
  const rideHeight=()=>mount()?.species==='elk'?.83:.52;
  const iconNames={stone:'stone',branch:'log',leaf:'leaf',fiber:'leaf',log:'log',fruit:'fruit',seed:'fruit',water:'water',meat:'food',cooked:'food',roasted:'fruit',rope:'craft',
    fire:'warm',shelter:'build',tent:'tent',home:'home',farm:'leaf',boat:'map',bench:'craft',saw:'craft',basket:'pack',trowel:'leaf'};
  function icon(n){return '<svg class="uiIcon" aria-hidden="true"><use href="#i-'+(iconNames[n]||n)+'"/></svg>'}
  function local(x,z,yaw,dx,dz){return [x+Math.cos(yaw)*dx-Math.sin(yaw)*dz,z+Math.sin(yaw)*dx+Math.cos(yaw)*dz]}
  function notify(s){let el=$('notice');el.textContent=s;el.classList.remove('hidden');if(el.animate)el.animate([{opacity:0,transform:'translate(-50%, -8px)'},{opacity:1,transform:'translate(-50%, 0)'}],{duration:240,easing:'ease-out'});clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.add('hidden'),2600)}
  function canPay(cost){return Object.entries(cost).every(([k,v])=>inv[k]>=v)}
  function pay(cost){for(let [k,v] of Object.entries(cost))inv[k]-=v}
  function nearby(type,r=5){return structures.find(s=>s.type===type&&dist(s,player)<r)}
  const coverTypes=['shelter','tent','home'];
  function covered(o=player){
    return structures.some(s=>{
      if(!coverTypes.includes(s.type))return false;
      if(s.type==='shelter')return dist(s,o)<2.8;
      let dx=o.x-s.x,dz=o.z-s.z,c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
      let x=c*dx+sn*dz,z=-sn*dx+c*dz;
      return Math.abs(x)<(s.type==='home'?2.22:1.30)&&Math.abs(z)<(s.type==='home'?2.27:1.58);
    });
  }
  function addItem(k,n){
    inv[k]+=n;
    if(!hotSlots.includes(k)){let i=freeHot();if(i>=0)hotSlots[i]=k}
    hotSignature='';
  }
  function costText(cost){return Object.entries(cost).map(([k,v])=>defs[k][0]+' '+inv[k]+'/'+v).join(' · ')}
  function setDifficulty(mode){
    if(!['normal','story'].includes(mode))return;
    difficulty=mode;guideCache=null;
  }
  function missingTools(){return requiredTools.filter(k=>!inv[k])}
  function toolsReady(){return missingTools().length===0}
  function sumCosts(costs){
    let total={};for(let cost of costs)for(let [k,n] of Object.entries(cost))total[k]=(total[k]||0)+n;
    return total;
  }
  function supplyGoal(cost){
    let requirements={...cost},needs={};
    for(let [k,n] of Object.entries(cost)){
      if(k==='rope'&&inv.rope<n){
        let fiber=Math.ceil((n-inv.rope)/2)*3;requirements.fiber=fiber;
        if(inv.fiber<fiber)needs.fiber=fiber;
      }else if(inv[k]<n)needs[k]=n;
    }
    return {requirements,needs,ready:Object.keys(needs).length===0,canBuild:canPay(cost)};
  }
  function shoreWaypoint(){
    let best=null,range=Infinity;
    for(let i=0;i<96;i++){
      let a=i*Math.PI*2/96,dx=Math.cos(a),dz=Math.sin(a),r=W.coast(dx,dz)-7;
      let p={x:dx*r,z:dz*r,type:'shore',kind:'shore'},d=dist(p,player);
      if(d<range){best=p;range=d}
    }
    return best;
  }
  function storyObjective(){
    let boat=structures.find(s=>s.type==='boat'),shelter=structures.some(s=>coverTypes.includes(s.type));
    if(finished)return {title:'Expedition complete',desc:'You and Elena escaped the island.',step:4,requirements:{},needs:{},target:null};
    if((shelter||boat)&&!toolsReady()){
      let benches=structures.filter(s=>s.type==='bench').sort((a,b)=>dist(a,player)-dist(b,player));
      let bench=benches[0],missing=missingTools(),cost=bench?
        sumCosts(missing.map(k=>recipes.find(r=>r.id===k).cost)):plans.find(p=>p.id==='bench').cost;
      let supply=supplyGoal(cost),target=bench&&supply.canBuild?{...bench,type:'bench',kind:'structure'}:null;
      let desc=!bench?(supply.canBuild?'Press B and place a crafting workbench.':'Gather the highlighted workbench materials, then press B.'):
        supply.canBuild?(dist(bench,player)<5?'Open the workbench and craft the missing field tools.':'Return to the workbench to craft the field tools.'):
        'Gather the highlighted supplies for '+missing.map(k=>defs[k][0].toLowerCase()).join(' and ')+'. Craft rope with C when needed.';
      return {title:bench?'Craft field tools':'Build a workbench',desc,step:2,requirements:supply.requirements,
        needs:supply.needs,target,plan:bench?'tools':'bench'};
    }
    if(boat)return {title:boat.stage>=3?'Leave the island':'Assemble the boat',
      desc:boat.stage>=3?'Go to the boat and interact to sail away with Elena.':'Go to the boat and hold E to complete each construction stage.',
      step:boat.stage>=3?4:3,requirements:{},needs:{},target:{...boat,type:'boat',kind:'structure'},progress:boat.stage/3};
    let plan=plans.find(p=>p.id===(shelter?'boat':'shelter'));
    let {requirements,needs,ready,canBuild}=supplyGoal(plan.cost),step=shelter?3:1;
    let desc=canBuild?(shelter?'Press B, select Escape boat, and place it on clear ground near the shore.':'Press B, select Jungle shelter, and place it on clear ground.'):
      ready?'Press C to craft rope, then open B to place the structure.':
      'Gather the highlighted supplies. '+(inv.rope<plan.cost.rope?'Craft rope from fiber with C.':'') ;
    return {title:shelter?'Build the escape boat':'Build a jungle shelter',desc,step,requirements,needs,plan:plan.id,
      target:canBuild&&shelter?shoreWaypoint():null};
  }
  function storyTargets(goal){
    if(goal.target)return [goal.target];
    let targets=[];
    for(let type of Object.keys(goal.needs)){
      let list=[];
      for(let n of W.nodes)if(n.alive&&n.type===type&&(!n.deposit||inv.pickaxe))list.push({...n,kind:'node'});
      if(type==='stone'&&inv.pickaxe)for(let r of W.rocks)if(r.alive)list.push({...r,type:'stone',kind:'deposit'});
      for(let d of debris)if(d.ready<=elapsed&&d.type===type)list.push({...d,kind:'debris'});
      if(type==='log')for(let t of W.trees)if(!t.cut)list.push({x:t.x,z:t.z,y:t.y,type:'log',kind:'tree'});
      list.sort((a,b)=>dist(a,player)-dist(b,player));
      targets.push(...list.slice(0,4));
    }
    return targets.sort((a,b)=>dist(a,player)-dist(b,player));
  }
  function currentGuide(){
    if(difficulty!=='story')return null;
    let key=JSON.stringify([Math.floor(elapsed*3),Math.round(player.x*2),Math.round(player.z*2),inv,
      structures.map(s=>[s.type,s.x,s.z,s.stage]),finished]);
    if(guideCache&&guideCache.key===key)return guideCache;
    let goal=storyObjective(),targets=storyTargets(goal);
    return guideCache={key,goal,targets};
  }
  function resetAction(){action=0;actionId=''}
  function say(text,voice=true){
    talkTimer=7.5;$('sisterBubbleText').textContent=text;$('sisterBubble').classList.remove('hidden');
    if(voice)Soundscape.speak(text);
  }
  function openDialogue(){
    if(dist(player,sister)>7){notify('Elena is too far away to talk.');return}
    dialogueLines=[{who:'Elena',text:'Hey. I’m here. What’s on your mind?'}];
    setPanel('dialogue');say(dialogueLines[0].text);
  }
  const topics={status:'How are you holding up?',next:'What should we do next?',food:'How about food?',boat:'Let’s talk about the boat.'};
  function dialogueReply(topic){
    if(!topics[topic])return;
    let replies={
      status:weatherValue>.6?'I’m getting cold. A fire or shelter would help.':hunger<35?'I could use some food soon. We should gather more.':'I’m okay. Staying close to you makes this feel manageable.',
      next:!nearby('fire',1000)&&!structures.some(s=>s.type==='fire')?'Let’s gather stones and branches for a campfire first.':!structures.some(s=>s.type==='bench')?'We could build a workbench and make some useful tools.':!structures.some(s=>s.type==='shelter')?'We should build a shelter before the next storm.':'We have a camp. Let’s collect materials for the boat.',
      food:nearby('fire',5)?'There’s a fire nearby. We can cook what we’ve gathered.':'We can gather fruit and water. A campfire will let us cook food.',
      boat:structures.some(s=>s.type==='boat'&&s.stage>=3)?'The boat is ready. I’ll follow you to it.':structures.some(s=>s.type==='boat')?'The frame is in place. We can finish it together.':'We need logs, branches, leaves and rope. Then we can build at the shore.'
    };
    dialogueLines=[{who:'You',text:topics[topic]},{who:'Elena',text:replies[topic]}];
    say(replies[topic],false);Soundscape.conversation(topics[topic],replies[topic]);renderPanel();
  }
  function equip(k){
    if(k&&!tools.includes(k))return;
    if(k&&!inv[k])return;
    equipped=k;if(k)assignHot(k);else if(tools.includes(heldItem()))hotSlots[hotIndex]=null;
    hotSignature='';notify(k?defs[k][0]+' equipped.':'Tool put away.');
  }
  function cycleTool(){
    let list=['',...tools.filter(k=>inv[k]>0)];
    equip(list[(list.indexOf(equipped)+1)%list.length]);
  }
  function setPanel(p){
    if(finished&&!['win','restart'].includes(p))p='win';
    if(p!==panel&&['craft','cooking','workbench'].includes(p)){craftCategory='all';craftSelection='rope'}
    panel=p;keys.clear();resetAction();mouseDown=false;miningHeld=false;
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    $('overlay').classList.toggle('hidden',!p);
    if(p)renderPanel();
  }
  function changeView(){
    view=view==='third'?'first':view==='first'?'front':'third';
    let label=view==='third'?'Third person':view==='first'?'First person':'Character view';
    if(view==='front'){inspectAngle=0;inspectPitch=.10;inspectDistance=3.2}
    $('viewLabel').textContent=label;notify(label);
  }
  function openPlace(type){
    if(type==='boat'&&!toolsReady()){notify('Craft a woodcutting axe and mining pick at a workbench first.');return}
    placing=type;rotation=player.yaw;setPanel('');
    if(canvas.requestPointerLock&&document.pointerLockElement!==canvas){
      try{let p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}
    }
    notify('Point at clear ground. Right-click to place, R to rotate, Q to cancel.');
  }
  function sightRay(){
    let cam=camera();return {origin:cam.eye,direction:norm(sub(cam.target,cam.eye))};
  }
  function rayEllipsoid(ray,center,radii){
    let o=ray.origin.map((v,i)=>(v-center[i])/radii[i]),d=ray.direction.map((v,i)=>v/radii[i]);
    let a=dot(d,d),b=dot(o,d),c=dot(o,o)-1,disc=b*b-a*c;
    if(disc<0)return Infinity;
    let near=(-b-Math.sqrt(disc))/a,far=(-b+Math.sqrt(disc))/a;
    return far<0?Infinity:Math.max(0,near);
  }
  function groundSight(ray,max=22){
    let prev=0;
    for(let t=.2;t<=max;t+=.2){
      let p=add(ray.origin,mul(ray.direction,t));
      if(p[1]<=up(p[0],p[2])){
        let lo=prev,hi=t;
        for(let j=0;j<8;j++){
          let mid=(lo+hi)/2,q=add(ray.origin,mul(ray.direction,mid));
          if(q[1]>up(q[0],q[2]))lo=mid;else hi=mid;
        }
        return add(ray.origin,mul(ray.direction,hi));
      }
      prev=t;
    }
    return null;
  }
  function placement(){
    let d=fwd(player.yaw),ray=sightRay(),hit=groundSight(ray),x=hit?hit[0]:player.x+d[0]*4,z=hit?hit[2]:player.z+d[2]*4;
    let y=up(x,z),edge=W.coast(x,z)-Math.hypot(x,z);
    let valid=placing==='boat'?edge>1&&edge<15&&y>-.3&&y<3.2:y>1&&edge>10;
    if(!hit||Math.hypot(x-player.x,z-player.z)<1.5||Math.hypot(x-player.x,z-player.z)>12)valid=false;
    if(hit){
      let distance=len(sub(hit,ray.origin));
      if(W.trees.some(t=>!t.cut&&rayEllipsoid(ray,[t.x,t.y+5,t.z],[t.r,5,t.r])<distance-.1))valid=false;
    }
    let clearance=placing==='home'?3.7:placing==='tent'?2.8:placing==='boat'?4:2.4;
    if(W.trees.some(t=>Math.hypot(t.x-x,t.z-z)<clearance+t.r*(t.cut?.78:1)))valid=false;
    if(W.rocks.some(r=>r.alive&&Math.hypot(r.x-x,r.z-z)<clearance+r.r))valid=false;
    if(W.nodes.some(n=>n.alive&&n.deposit&&Math.hypot(n.x-x,n.z-z)<clearance+.75))valid=false;
    if(structures.some(t=>Math.hypot(t.x-x,t.z-z)<(placing==='boat'||placing==='home'||t.type==='home'?7:4)))valid=false;
    return {x,z,y,valid};
  }
  function confirmPlace(){
    let p=placement(),plan=plans.find(v=>v.id===placing);
    if(placing==='boat'&&!toolsReady()){placing=null;notify('Craft both field tools before building the boat.');return}
    if(!p.valid){notify(placing==='boat'?'Find clear ground close to the shoreline.':'Find clear, dry ground away from trees and structures.');return}
    if(!canPay(plan.cost)){notify('Missing materials.');placing=null;return}
    pay(plan.cost);structures.push({type:placing,x:p.x,z:p.z,y:p.y,yaw:rotation,stage:0,crop:0});
    if(placing==='bench')say('That workbench will help us make field tools.');
    if(placing==='fire')say('A fire. We can cook here and warm up when the rain comes.');
    Soundscape.effect('build');notify(placing==='boat'?'Boat frame placed. Hold E to assemble it.':plan.name+' built.');placing=null;resetAction();
  }
  function findTarget(){
    if(mount())return {kind:'dismount',name:'Dismount deer',id:'dismount',duration:0};
    if(placing)return {kind:'place',name:'Place '+plans.find(p=>p.id===placing).name,id:'place',duration:0};
    if(view==='front')return null;
    let best=null,score=Infinity,forward=fwd(player.yaw),ray=sightRay();
    const consider=(o,kind,name,r,duration=0)=>{
      let dx=o.x-player.x,dz=o.z-player.z,d=Math.hypot(dx,dz);
      if(d>r)return;
      let facing=d>.1?(dx*forward[0]+dz*forward[2])/d:1;
      if(facing<-.50&&d>1.1)return;
      let y=up(o.x,o.z),radius,cy;
      if(kind==='tree'){radius=[o.r+.08,1.65,o.r+.08];cy=y+1.65}
      else if(kind==='deposit'){
        radius=[o.r*1.22,Math.max(.4,o.r*.95),o.r*1.22];cy=y+o.r*.25;
      }else if(kind==='node'||kind==='debris'){
        let tall=['fruit','leaf','fiber'].includes(o.type);
        radius=o.deposit?[.88,.65,.88]:kind==='debris'&&o.type==='log'?[.95,.28,.95]:tall?[.62,.55,.62]:[.48,.30,.48];
        cy=y+(o.deposit?.48:tall?.48:.19);
      }else if(['fire','shelter','farm','bench','boat'].includes(kind)){
        let size=kind==='shelter'?1.9:kind==='boat'?2.0:kind==='bench'||kind==='farm'?1.15:.65;
        radius=[size,kind==='shelter'?1.45:kind==='boat'?.95:.65,size];cy=y+radius[1];
      }else{
        // Animal interactions remain available with E when nearby.
        radius=null;
      }
      let s=radius?rayEllipsoid(ray,[o.x,cy,o.z],radius):Infinity;
      if(!Number.isFinite(s))return;
      if(W.trees.some(t=>!t.cut&&t!==o&&rayEllipsoid(ray,[t.x,t.y+5,t.z],[t.r,5,t.r])<s-.15))return;
      if(s<score){score=s;best={kind,name,id:kind+':'+(o.id??structures.indexOf(o)),obj:o,duration}}
    };
    const stoneName=n=>'Stone deposit · '+(equipped==='pickaxe'?(n.mineHits||0)+'/3':'equip mining pick');
    for(let n of W.nodes)if(n.alive)consider(n,'node',n.deposit?stoneName(n):'Gather '+defs[n.type][0].toLowerCase(),n.deposit?3.0:2.35);
    for(let r of W.rocks)if(r.alive)consider(r,'deposit',stoneName(r),r.r+2.1);
    for(let t of W.trees)if(!t.cut)consider(t,'tree','Break tree · '+(t.hits||0)+'/'+(t.required||(woodTool()?2:3)),3.15,0);
    for(let d of debris)if(d.ready<=elapsed)consider(d,'debris','Gather '+defs[d.type][0].toLowerCase(),2.3);
    for(let s of structures){
      if(s.type==='fire')consider(s,'fire','Cook at campfire',2.5);
      if(coverTypes.includes(s.type))consider(s,'shelter','Shelter from weather',s.type==='home'?4.5:3.1);
      if(s.type==='farm')consider(s,'farm',s.crop===0?'Plant seed':s.crop>=75?'Harvest crop':'Check crop',2.6);
      if(s.type==='bench')consider(s,'bench','Use crafting workbench',2.5);
      if(s.type==='boat')consider(s,'boat',s.stage<3?'Assemble boat':'Escape the island',4,s.stage<3?2:0);
    }
    // Give the crosshair a small vertical tolerance for low rocks in third person.
    if(!best&&equipped==='pickaxe'){
      let h=ray.direction[0]**2+ray.direction[2]**2,assist=Infinity;
      const assistStone=(o,kind,r)=>{
        if(h<.05)return;
        let dx=o.x-ray.origin[0],dz=o.z-ray.origin[2],s=(dx*ray.direction[0]+dz*ray.direction[2])/h;
        let d=Math.hypot(o.x-player.x,o.z-player.z);
        if(s<0||d>r)return;
        let p=add(ray.origin,mul(ray.direction,s)),side=Math.hypot(p[0]-o.x,p[2]-o.z);
        let cy=up(o.x,o.z)+(kind==='deposit'?o.r*.25:.19);
        if(side>(kind==='deposit'?o.r*1.15:.48)+.16||Math.abs(p[1]-cy)>1.15)return;
        if(W.trees.some(t=>!t.cut&&rayEllipsoid(ray,[t.x,t.y+5,t.z],[t.r,5,t.r])<s-.15))return;
        let rank=side+Math.abs(p[1]-cy)*.25;
        if(rank<assist){assist=rank;best={kind,name:o.deposit?stoneName(o):'Mine stone',id:kind+':'+o.id,obj:o,duration:0}}
      };
      for(let r of W.rocks)if(r.alive)assistStone(r,'deposit',r.r+2.1);
      for(let n of W.nodes)if(n.alive&&n.type==='stone')assistStone(n,'node',n.deposit?3:2.35);
    }
    let pd=Math.hypot((player.x-W.pond[0])*1.05,(player.z-W.pond[1])*1.3);
    let waterHit=pd>4.2&&pd<8.2?groundSight(ray):null;
    if(pd>4.2&&pd<8.2&&waterHit&&Math.hypot(waterHit[0]-W.pond[0],waterHit[2]-W.pond[1])<7&&!best)
      best={kind:'water',name:'Collect fresh water',id:'water',duration:0};
    return best;
  }
  function nearbyAnimal(){
    if(view==='front'||placing||mount())return null;
    let f=fwd(player.yaw),best=null,score=Infinity;
    for(let a of W.animals)if(a.alive){
      let dx=a.x-player.x,dz=a.z-player.z,d=Math.hypot(dx,dz);
      let range=rideable(a)?3.1:['wolf','tiger'].includes(a.species)?2.7:2.45;
      if(d>range||d>1.1&&(dx*f[0]+dz*f[2])/d<-.5)continue;
      if(d>=score)continue;
      let kind=rideable(a)?(a.tamed?'mount':'tame'):['wolf','tiger'].includes(a.species)?'observe':'animal';
      let name=kind==='mount'?(a.saddled?'Ride '+a.species:inv.saddle?'Saddle and ride '+a.species:a.species+' · saddle required'):
        kind==='tame'?(inv.trailFeed?'Offer trail feed · trust '+(a.bond||0)+'/3':a.species+' · trail feed required'):
        kind==='observe'?'Observe '+a.species:'Catch '+a.species;
      best={kind,name,id:kind+':'+a.id,obj:a,duration:kind==='animal'?1.15:0};score=d;
    }
    return best;
  }
  function dismantle(s){
    let i=structures.indexOf(s),plan=plans.find(p=>p.id===s.type);
    if(i<0||!plan)return;
    structures.splice(i,1);
    for(let [k,n] of Object.entries(plan.cost))if(Math.floor(n/2)>0)addItem(k,Math.floor(n/2));
    Soundscape.effect('build');notify(plan.name+' dismantled. Some materials recovered.');
    resetAction();
  }
  function clickGather(){
    let t=findTarget();
    if(!t||panel||dead||finished||placing)return;
    if(['tree','node','deposit','debris','water'].includes(t.kind))perform(t);
    else if(t.kind==='boat'){
      if(t.obj.stage>=3)perform(t);else notify('Hold E to finish assembling the boat.');
    }
    else if(['fire','shelter','farm','bench'].includes(t.kind))dismantle(t.obj);
  }
  function beginEscape(boat,replay=false){
    if(!boat||boat.stage<3)return false;
    if(!replay&&!toolsReady()){notify('Craft both field tools at a workbench before leaving.');return false}
    finished=false;setPanel('');
    ending={time:0,chapter:0,boat:{...boat},hero:{...player},mira:{...sister}};
    finished=true;$('hud').classList.add('hidden');$('escapeOverlay').classList.remove('hidden');
    $('escapeChapter').textContent=escapeChapters[0].title;$('escapeCaption').textContent=escapeChapters[0].line;
    Soundscape.weather(0);Soundscape.effect('build');Soundscape.speak(escapeChapters[0].line,'hero');save();return true;
  }
  function escapeFrame(time){
    if(!ending)return null;
    let {boat,hero,mira}=ending,t=clamp(time,0,escapeDuration),out=norm([boat.x,0,boat.z]);
    if(Math.hypot(boat.x,boat.z)<1)out=fwd(boat.yaw);
    let heading=Math.atan2(out[0],-out[2]),turn=Math.atan2(Math.sin(heading-boat.yaw),Math.cos(heading-boat.yaw));
    let travel=smooth(4,18.7,t)*95,turnQ=smooth(3.5,7,t),x=boat.x+out[0]*travel,z=boat.z+out[2]*travel;
    let water=smooth(0,12,travel),ground=Math.max(.05,up(x,z)+.03);
    let y=mix(boat.y+.03,ground,water)+water*(.035*Math.sin(t*2.4));
    let vessel={...boat,x,z,y:y-.03,yaw:boat.yaw+turn*turnQ};
    let board=smooth(.15,3.85,t),seat=smooth(.58,1,board);
    function rider(start,side,along){
      let [tx,tz]=local(vessel.x,vessel.z,vessel.yaw,side,along);
      let xx=mix(start.x,tx,board),zz=mix(start.z,tz,board);
      let angle=Math.atan2(tx-start.x,-(tz-start.z));
      let delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
      let yaw=start.yaw+delta(start.yaw,angle)*smooth(0,.25,board);
      yaw+=delta(yaw,vessel.yaw)*smooth(.60,1,board);
      return {x:xx,z:zz,yaw,phase:t*11,moving:board>0&&board<.83,
        baseY:mix(up(start.x,start.z),vessel.y+.64,board),seatAmount:seat};
    }
    return {boat:vessel,hero:rider(hero,.34,-1),mira:rider(mira,-.34,1),travel,board,
      chapter:Math.max(0,escapeChapters.findLastIndex(c=>t>=c.at))};
  }
  function escapeCamera(){
    let s=escapeFrame(ending.time),v=s.boat,t=ending.time;
    let chapter=s.chapter,start=escapeChapters[chapter].at,end=escapeChapters[chapter+1]?.at||escapeDuration;
    let q=smooth(start,end,t),shots=[
      [[6.8,3.4,5.3],[4.8,2.6,3.8]],
      [[7.4,2.5,-2.5],[6.0,2.2,-5.0]],
      [[5.4,3.0,-7.0],[4.1,2.8,-9.0]],
      [[5.2,3.0,-9.0],[7.8,5.0,-13.0]]
    ];
    let offset=shots[chapter][0].map((v,i)=>mix(v,shots[chapter][1][i],q));
    let [ex,ez]=local(v.x,v.z,v.yaw,offset[0],offset[2]);
    return {eye:[ex,v.y+offset[1]+Math.sin(t*.7)*.12,ez],
      target:[v.x,v.y+(chapter===0?1.0:1.35),v.z],fov:Math.PI*54/180};
  }
  function finishEscape(){
    if(!ending)return;
    Soundscape.stopDialogue();
    ending=null;$('hud').classList.remove('hidden');$('escapeOverlay').classList.add('hidden');
    setPanel('win');save();
  }
  function tickEscape(dt){
    if(!ending)return;
    ending.time+=dt;
    if(ending.time>=escapeDuration){finishEscape();return}
    let chapter=escapeFrame(ending.time).chapter;
    if(chapter!==ending.chapter){
      ending.chapter=chapter;let c=escapeChapters[chapter];
      $('escapeChapter').textContent=c.title;$('escapeCaption').textContent=c.line;
      if(c.role)Soundscape.speak(c.line,c.role);
    }
  }
  function hitTree(t){
    if(t.cut)return;
    t.hits=(t.hits||0)+1;
    if(t.hits===1){t.notch=Math.atan2(player.x-t.x,player.z-t.z);t.required=woodTool()?2:3}
    chopTimer=.48;
    let dx=Math.sin(t.notch),dz=Math.cos(t.notch);
    for(let i=0;i<12;i++){
      chips.push({x:t.x+dx*t.r,y:t.y+.5+R()*.35,z:t.z+dz*t.r,
        vx:dx*(1+R()*2)+(R()-.5)*1.8,vy:1.4+R()*2.1,vz:dz*(1+R()*2)+(R()-.5)*1.8,
        life:.65+R()*.4,spin:R()*6.28,size:.025+R()*.035});
    }
    Soundscape.effect(equipped==='saw'?'saw':'chop');
    if(t.hits<t.required){notify('Trunk notch · '+t.hits+'/'+t.required);return}
    // Choose a clear direction for the falling trunk.
    let away=Math.atan2(t.x-player.x,t.z-player.z),best=-Infinity,dir=[0,0,1];
    for(let i=0;i<12;i++){
      let a=away+i*Math.PI/6,x=Math.sin(a),z=Math.cos(a),score=Math.cos(a-away)*2;
      for(let other of W.trees)if(other!==t&&!other.cut){
        let ox=other.x-t.x,oz=other.z-t.z,along=ox*x+oz*z;
        if(along>0&&along<12)score-=Math.max(0,3-Math.abs(ox*z-oz*x));
      }
      if(score>best){best=score;dir=[x,0,z]}
    }
    t.cut=true;falling.push({id:t.id,pivot:[t.x,t.y+.32,t.z],dir,start:elapsed});
    let yaw=Math.atan2(dir[0],-dir[2]);
    for(let i=0;i<8;i++){
      let along=i<4?1.8+i*2.0:5.4+(i-4)*1.0,side=i<4?0:(i%2?1:-1)*(1.1+(i-4)*.22);
      let x=t.x+dir[0]*along+dir[2]*side,z=t.z+dir[2]*along-dir[0]*side;
      debris.push({id:debrisId++,type:i<4?'log':i<6?'branch':'leaf',x,z,yaw:yaw+(R()-.5)*.35,ready:elapsed+1.40+i*.035});
    }
    renderer.setStatic(W.staticBatches());
    notify('Tree falling · Collect the fallen pieces.');Soundscape.effect('fall');
  }
  function mineDeposit(n){
    if(equipped!=='pickaxe'){notify('Equip a mining pick to mine this stone.');return}
    if(chopTimer>0)return;
    n.mineHits=(n.mineHits||0)+1;chopTimer=.48;
    for(let i=0;i<10;i++){
      let a=R()*Math.PI*2;
      chips.push({x:n.x+Math.cos(a)*.45,y:n.y+.45+R()*.25,z:n.z+Math.sin(a)*.45,
        vx:Math.cos(a)*(1+R()*1.5),vy:1.3+R()*1.8,vz:Math.sin(a)*(1+R()*1.5),
        life:.45+R()*.35,spin:R()*6.28,size:.025+R()*.045,stone:true});
    }
    Soundscape.effect('mineral');
    let required=n.deposit?3:1;
    if(n.mineHits<required){notify('Stone deposit · '+n.mineHits+'/'+required);return}
    n.mineHits=0;n.alive=false;n.respawn=elapsed+180+R()*80;
    let amount=n.deposit?5:2;
    addItem('stone',amount);notify('Mined '+amount+' stone.');Soundscape.effect('collect');
  }
  function perform(t){
    if(!t||finished)return;
    if(t.kind==='place'){confirmPlace();return}
    if(t.kind==='deposit'){mineDeposit(t.obj);return}
    if(t.kind==='node'){
      if(t.obj.deposit||(t.obj.type==='stone'&&equipped==='pickaxe')){mineDeposit(t.obj);return}
      let n=t.obj,amount=(n.type==='fiber'?2:1)+(equipped==='basket'&&['fruit','leaf','fiber'].includes(n.type)?1:0)+(equipped==='pickaxe'&&n.type==='stone'?1:0);addItem(n.type,amount);
      if(equipped==='pickaxe'&&n.type==='stone')chopTimer=.48;
      else animateAction('gather',n.type,.90,{x:n.x,z:n.z,type:n.type,phase:n.phase});
      if(n.type==='fruit')addItem('seed',1);
      n.alive=false;n.respawn=elapsed+150+R()*100;notify('Gathered '+amount+' '+defs[n.type][0].toLowerCase()+(n.type==='fruit'?' and a seed':'')+'.');
      Soundscape.effect('collect');
    }else if(t.kind==='tree'){
      hitTree(t.obj);
    }else if(t.kind==='debris'){
      let d=t.obj;addItem(d.type,1);debris=debris.filter(v=>v.id!==d.id);
      animateAction('gather',d.type,1.05,{...d,debris:true});
      notify('Gathered '+defs[d.type][0].toLowerCase()+'.');Soundscape.effect('collect');
    }else if(t.kind==='tame'){
      let a=t.obj;if(!inv.trailFeed){notify('Craft trail feed at the workbench.');return}
      inv.trailFeed--;a.bond=Math.min(3,(a.bond||0)+1);
      if(a.bond===3){a.tamed=true;notify('Animal befriended! Fit a saddle to ride.');say('Look at that. It trusts us now.');}
      else notify('Deer trust · '+a.bond+'/3');
      Soundscape.effect('collect');
    }else if(t.kind==='mount'){
      let a=t.obj;if(!a.saddled){if(!inv.saddle){notify('Craft a riding saddle at the workbench.');return}inv.saddle--;a.saddled=true}
      mountedId=a.id;player.x=a.x;player.z=a.z;player.yaw=a.yaw;player.jump=0;player.vy=0;notify('Riding '+a.species+' · E to dismount.');
    }else if(t.kind==='dismount'){
      let a=mount();mountedId=null;
      if(a){let p=local(a.x,a.z,a.yaw,1.3,0);if(!blocked(p[0],p[1],.27,player)){player.x=p[0];player.z=p[1]}}
      notify('Dismounted.');
    }else if(t.kind==='observe'){
      notify('Wild '+t.obj.species+' nearby. Give it space.');
    }else if(t.kind==='animal'){
      t.obj.alive=false;t.obj.respawn=elapsed+220;addItem('meat',2);notify('Wildlife caught · +2 raw meat');Soundscape.effect('collect');
    }else if(t.kind==='water'){
      if(inv.water>=8){notify('Water supply is full.');return}
      addItem('water',Math.min(3,8-inv.water));notify('Fresh water collected.');Soundscape.effect('collect');
    }else if(t.kind==='fire'){setPanel('cooking');}
    else if(t.kind==='bench'){setPanel('workbench');}
    else if(t.kind==='shelter'){warmth=Math.min(100,warmth+8);notify('Taking shelter from the weather.');}
    else if(t.kind==='farm'){
      let s=t.obj;
      if(s.crop===0){if(!inv.seed){notify('Gather fruit to find seeds.');return}inv.seed--;s.crop=.01;notify('Seed planted.');Soundscape.effect('collect')}
      else if(s.crop>=75){let n=equipped==='trowel'?5:3;s.crop=0;addItem('fruit',n);addItem('seed',1);notify('Harvested '+n+' fruit and a seed.');Soundscape.effect('collect')}
      else notify('Crop growth · '+Math.round(s.crop/75*100)+'%');
    }else if(t.kind==='boat'){
      if(t.obj.stage<3){t.obj.stage++;Soundscape.effect('build');notify('Boat construction · '+t.obj.stage+'/3 stages')}
      else beginEscape(t.obj);
    }
  }
  function useItem(k){
    if(!inv[k])return;
    if(!['water','fruit','cooked','roasted'].includes(k))return;
    assignHot(k);equipped='';animateAction('eat',k,1.8);
    if(k==='water'){inv[k]--;thirst=Math.min(100,thirst+30);notify('Drank fresh water.')}
    else if(k==='fruit'){inv[k]--;hunger=Math.min(100,hunger+13);thirst=Math.min(100,thirst+3);notify('Ate fruit.')}
    else if(k==='cooked'||k==='roasted'){inv[k]--;hunger=Math.min(100,hunger+(k==='cooked'?35:20));health=Math.min(100,health+5);notify('Ate '+defs[k][0].toLowerCase()+'.')}
    else return;
    Soundscape.effect('eat');setPanel('');
  }
  function respawnTogether(){
    let camp=structures.filter(s=>coverTypes.includes(s.type)||s.type==='fire').sort((a,b)=>dist(a,player)-dist(b,player))[0];
    let cx=camp?camp.x:0,cz=camp?camp.z:28,spot=null;
    for(let r=1.7;r<12&&!spot;r+=.8)for(let j=0;j<12&&!spot;j++){
      let a=j*Math.PI/6,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      if(!blocked(x,z,.3))spot=[x,z];
    }
    if(!spot)spot=[0,28];
    [player.x,player.z]=spot;player.jump=0;player.vy=0;player.moving=false;
    let companionSpot=null;
    for(let r=.9;r<5&&!companionSpot;r+=.5)for(let j=0;j<12&&!companionSpot;j++){
      let a=j*Math.PI/6,x=spot[0]+Math.cos(a)*r,z=spot[1]+Math.sin(a)*r;
      if(!blocked(x,z,.24,sister))companionSpot=[x,z];
    }
    [sister.x,sister.z]=companionSpot||[spot[0]+.7,spot[1]+.5];sister.moving=false;sister.yaw=player.yaw;
    mountedId=null;gesture=null;health=100;hunger=65;thirst=65;warmth=75;stamina=100;
    dead=false;setPanel('');notify('You and Elena are back together.');save();
  }
  function recipeCard(r,kind){
    let ok=canPay(r.cost)&&(!r.fire||!!nearby('fire',5))&&(!r.bench||!!nearby('bench',5))&&(!r.unique||!inv[r.id])&&(r.id!=='boat'||toolsReady());
    let label=kind==='build'?'Place':r.out?'Craft '+r.out:'Craft';
    let materials=Object.entries(r.cost).map(([k,n])=>'<span class="buildMaterial '+(inv[k]>=n?'enough':'missing')+'" title="'+defs[k][0]+'">'+ItemArt.svg(k)+'<b>'+inv[k]+'/'+n+'</b></span>').join('');
    return '<article class="card buildCard">'+structureArt(r.id)+'<h3>'+r.name+'</h3><p>'+r.desc+'</p><div class="buildMaterials">'+materials+'</div>'+
      (r.id==='boat'&&!toolsReady()?'<div class="cost">Craft both field tools first</div>':'')+
      '<button data-action="'+kind+'" data-id="'+r.id+'" '+(ok?'':'disabled')+'>'+label+'</button></article>';
  }
  function structureArt(id){
    let art={
      fire:'<g stroke="#64492e" stroke-width="7" stroke-linecap="round"><path d="M54 68l48 10m-43 5 38-19"/></g><path d="M62 66q-8-15 10-30-1 13 7 17 8-9 9-24 22 22 12 37z" fill="#d88438"/><path d="M73 67q-4-9 8-22 0 11 7 15l3 7z" fill="#ffd47d"/><g fill="#818579"><ellipse cx="53" cy="76" rx="9" ry="5"/><ellipse cx="72" cy="82" rx="9" ry="5"/><ellipse cx="94" cy="79" rx="10" ry="5"/><ellipse cx="107" cy="72" rx="8" ry="5"/></g>',
      shelter:'<g stroke="#80633c" stroke-width="5"><path d="M45 76V46m70 31V47m-53 26V43m42 26V40"/></g><path d="M35 48l27-20 62 13-12 15-69-1z" fill="url(#PLANT)" stroke="#557142" stroke-width="2"/><path d="M43 48l66 5m-53-13 62 6m-48-12 47 7" stroke="#a9b36a" fill="none"/>',
      tent:'<path d="M34 77l35-43 28 8 30 35z" fill="#9b8555"/><path d="M34 77l35-43 32 43z" fill="#d2bb80" stroke="#76603c" stroke-width="2"/><path d="M52 76l17-29 17 29z" fill="#544b35"/><path d="M69 34l28 8 30 35-26 0z" fill="#ab955f"/>',
      home:'<path d="M39 47l42-24 43 23v31l-43 9-42-9z" fill="url(#WOOD)" stroke="#67472b" stroke-width="2"/><path d="M32 47l48-31 50 29-8 7-42-22-41 23z" fill="#687951"/><path d="M68 81V53l15-6v36z" fill="#60482f"/><path d="M94 49l18-4v15l-18 4z" fill="#a9c1a7"/><path d="M39 59l29 4m-29 5 29 4m17-15 37-8m-37 17 37-8" stroke="#795735" fill="none"/>',
      farm:'<path d="M32 67l48-27 51 22-46 23z" fill="#8b6841" stroke="#644a30" stroke-width="3"/><g stroke="#c4a16b" fill="none"><path d="M43 68l42-24m-26 30 43-25m-27 31 42-25"/></g><g fill="url(#PLANT)"><ellipse cx="62" cy="58" rx="8" ry="5"/><ellipse cx="82" cy="61" rx="8" ry="5"/><ellipse cx="99" cy="65" rx="8" ry="5"/></g>',
      bench:'<g stroke="#785433" stroke-width="6"><path d="M43 53v27m63-29v27m-44-20v26m52-28v22"/></g><path d="M32 47l64-14 33 15-65 18z" fill="url(#WOOD)" stroke="#795634" stroke-width="2"/><path d="M45 49l63-14m-48 21 63-15" stroke="#9d7549"/>',
      boat:'<path d="M26 62q47 16 108-3l-18 19q-44 9-76-2z" fill="url(#WOOD)" stroke="#674b30" stroke-width="2"/><path d="M79 66V18" stroke="#725336" stroke-width="4"/><path d="M83 20q23 12 36 37H83z" fill="#e2d4a5" stroke="#ad9966"/><path d="M75 27L48 57h27z" fill="#c8b781"/><path d="M17 82q24-4 49 0t50 0 36 0" fill="none" stroke="#84aaa0" stroke-width="2"/>'
    }[id]||'';
    let w='wood-'+id,p='plant-'+id;
    return '<div class="structureArt" aria-hidden="true"><svg viewBox="0 0 160 92">'+
      '<defs><linearGradient id="'+w+'" x2=".8" y2="1"><stop stop-color="#d6a86a"/><stop offset="1" stop-color="#8b6037"/></linearGradient>'+
      '<linearGradient id="'+p+'" x2="1" y2="1"><stop stop-color="#a7b66e"/><stop offset="1" stop-color="#526b40"/></linearGradient></defs>'+
      '<path fill="#314b39" d="M0 0h160v92H0z"/><circle cx="126" cy="19" r="12" fill="#d5bd7e" opacity=".65"/>'+
      '<path d="M0 62l24-15 16 8 24-19 25 20 25-11 46 17v30H0z" fill="#405c42"/>'+
      '<path d="M0 76q35-10 72-1t88-3v20H0z" fill="#293e30"/>'+
      art.replaceAll('url(#WOOD)','url(#'+w+')').replaceAll('url(#PLANT)','url(#'+p+')')+'</svg></div>';
  }
  function craftGroup(r){
    if(r.fire)return 'food';
    if(['trailFeed','saddle'].includes(r.id))return 'animal';
    if(r.id==='rope')return 'supplies';
    return 'tools';
  }
  function craftStudio(){
    let available=recipes.filter(r=>panel==='cooking'?r.fire:panel==='workbench'?r.bench:true);
    let groups=[['all','All recipes'],['supplies','Supplies'],['tools','Field tools'],['food','Cooking'],['animal','Animal care']];
    let present=groups.filter(([k])=>k==='all'||available.some(r=>craftGroup(r)===k));
    if(!present.some(([k])=>k===craftCategory))craftCategory='all';
    let list=available.filter(r=>craftCategory==='all'||craftGroup(r)===craftCategory);
    let selectedRecipe=list.find(r=>r.id===craftSelection)||list[0];
    if(!selectedRecipe)return '<p>No recipes available.</p>';
    craftSelection=selectedRecipe.id;
    let r=selectedRecipe,station=r.fire?'Campfire':r.bench?'Workbench':'Field crafting';
    let near=!r.fire&&!r.bench||(r.fire&&!!nearby('fire',5))||(r.bench&&!!nearby('bench',5));
    let owned=r.unique&&!!inv[r.id],ready=canPay(r.cost)&&near&&!owned;
    let tabs=present.map(([k,label])=>'<button data-action="craftCategory" data-id="'+k+'" aria-pressed="'+(k===craftCategory)+'">'+label+'</button>').join('');
    let tiles=list.map(v=>'<button class="recipeTile '+(v.id===r.id?'selected':'')+'" data-action="selectRecipe" data-id="'+v.id+'" aria-pressed="'+(v.id===r.id)+'">'+
      '<span class="recipeImage">'+ItemArt.svg(v.id)+'</span><b>'+v.name+'</b><small>'+(v.unique&&inv[v.id]?'Owned':v.fire?'Campfire':v.bench?'Workbench':'Field crafting')+'</small></button>').join('');
    let materials=Object.entries(r.cost).map(([k,n])=>'<div class="materialRow '+(inv[k]>=n?'enough':'missing')+'">'+ItemArt.svg(k)+
      '<span>'+defs[k][0]+'</span><b>'+inv[k]+' / '+n+'</b></div>').join('');
    return '<div class="craftStudio"><div class="studioIntro"><span>FIELD JOURNAL</span><p>Choose a recipe to inspect its materials and crafting station.</p></div>'+
      '<div class="craftTabs" aria-label="Recipe categories">'+tabs+'</div><div class="studioBody"><div class="recipeShelf">'+tiles+'</div>'+
      '<aside class="recipeInspector"><div class="inspectArt">'+ItemArt.svg(r.id)+'</div><div class="inspectCopy"><small>'+station+'</small><h2>'+r.name+'</h2><p>'+r.desc+'</p></div>'+
      '<h3>Materials</h3><div class="materialList">'+materials+'</div>'+
      (owned&&tools.includes(r.id)?'<button class="craftConfirm" data-action="equipClose" data-id="'+r.id+'">Equip &amp; return to island</button>':
      '<button class="craftConfirm" data-action="craft" data-id="'+r.id+'" '+(ready?'':'disabled')+'>'+
      (owned?'Already crafted':!near?'Visit '+station.toLowerCase():!canPay(r.cost)?'More materials needed':'Craft '+r.out)+'</button>')+
      (r.id==='pickaxe'?'<p>Equip the mining pick, aim at a rock and hold the left mouse button or E. Large deposits take three strikes.</p>':'')+'</aside></div>'+
      '<button class="panelAction" data-action="guide">Full crafting guide</button></div>';
  }
  function endingArt(){
    return '<div class="endingArt" aria-hidden="true"><svg viewBox="0 0 600 190" preserveAspectRatio="xMidYMid slice">'+
      '<defs><linearGradient id="endSky" x2="0" y2="1"><stop stop-color="#426c71"/><stop offset=".65" stop-color="#e8bc7b"/><stop offset="1" stop-color="#f6d79a"/></linearGradient>'+
      '<linearGradient id="endSea" x2="0" y2="1"><stop stop-color="#668f86"/><stop offset="1" stop-color="#234d4b"/></linearGradient>'+
      '<radialGradient id="endSun"><stop stop-color="#fff0be" stop-opacity=".9"/><stop offset="1" stop-color="#f7cd8c" stop-opacity="0"/></radialGradient></defs>'+
      '<path fill="url(#endSky)" d="M0 0h600v115H0z"/><circle cx="422" cy="57" r="54" fill="url(#endSun)"/><circle cx="422" cy="57" r="15" fill="#f7d99b"/>'+
      '<path fill="#769082" d="M0 104l44-30 27 8 37-29 31 16 42-33 45 40 34-9 54 37z"/>'+
      '<path fill="#3c6558" d="M0 110l31-17 22 4 29-19 17 8 23-18 30 25 28-12 33 19 42 8 57 6H0z"/>'+
      '<path fill="url(#endSea)" d="M0 109h600v81H0z"/>'+
      '<g stroke="#c1cfad" fill="none" opacity=".48"><path d="M0 124q38-5 78 0t85 0m24 11q40-5 81 0t75 0m-323 25q47-5 91 0t80 0m166 9q45-4 92 0t76 0m-94-45q36-3 77 0t64 0"/>'+
      '<path d="M382 113h78m-64 5h57m-76 5h86m-70 6h61m-81 7h93" stroke="#f4d59a"/></g>'+
      '<g transform="translate(304 127)"><path fill="#473e2c" d="M-43 6q40 11 83-2l-9 12h-61z"/><path d="M-1 4v-51" stroke="#51432e" stroke-width="3"/>'+
      '<path d="M2-44Q18-33 36-5L2-5z" fill="#e5d2a0" stroke="#8c7954"/><path d="M-4-38l-22 32h22z" fill="#cbb783"/>'+
      '<circle cx="-11" cy="2" r="3" fill="#3a3328"/><circle cx="10" cy="2" r="3" fill="#3a3328"/></g>'+
      '<path d="M470 35q5-5 10 0 5-5 10 0m-25 9q4-4 8 0 4-4 8 0" fill="none" stroke="#6f7967" stroke-width="1.4"/>'+
      '</svg></div>';
  }
  const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const itemNotes={
    stone:'A hard stone used for building and field tools.',branch:'A sturdy branch for fires, tools and structures.',
    leaf:'Broad jungle leaves for roofing and crafting.',fiber:'Plant fibers that can be twisted into rope.',
    log:'A section of tree trunk used to build the escape boat.',fruit:'Fresh jungle fruit restores hunger and a little thirst.',
    seed:'Plant in a garden bed or use to prepare trail feed.',water:'Fresh drinking water restores thirst.',
    meat:'Raw food. Cook it at a campfire before eating.',cooked:'Cooked food restores hunger and health.',
    roasted:'Warm fruit restores hunger and health.',rope:'Twisted fiber for construction and crafting.',
    axe:'A field tool for cutting trees in fewer strikes.',pickaxe:'Equip this tool, aim at a boulder and hold the left mouse button or E to mine it.',
    saw:'A compact woodworking tool for cutting trees.',basket:'Carry extra supplies from plants.',
    trowel:'A gardening tool that helps crops grow and improves harvests.',
    trailFeed:'Offer three portions to a deer to earn its trust.',saddle:'Fit to a befriended deer to ride it.'
  };
  const gatheringGuide=[
    ['stone','Gather small stones by hand. Equip the mining pick, aim at a boulder and hold the left mouse button or E for three strikes. Each boulder yields five stone.'],
    ['branch','Gather fallen branches on the ground, or collect branches from a felled tree. Press E to collect each piece.'],
    ['leaf','Look for broad leafy plants. Press E near a plant, or collect leaves from a felled tree.'],
    ['fiber','Gather the tall fibrous plants with E. Use C to turn three fibers into two ropes.'],
    ['log','Stand near a tree and tap E until it falls. Walk along the fallen trunk and press E on each log.'],
    ['fruit','Gather fruit from fruit plants with E. Each harvest also gives a seed.'],
    ['seed','Gather fruit to get seeds. Plant a seed in a garden bed or use it to make trail feed.'],
    ['water','Find the pond on the map with M. Stand near its edge and press E to collect fresh water.'],
    ['meat','Catch small wildlife by holding E nearby. Build a campfire and cook raw meat there.']
  ];
  const buildSteps={
    fire:'Press B, choose Campfire, then right-click clear dry ground. Walk up to the fire and hold E to open cooking.',
    shelter:'Craft rope with C first. Press B, choose Jungle shelter and right-click clear ground. Stand beneath the roof to stay warm.',
    tent:'Craft rope with C and gather branches, leaves and fiber. Press B, choose Canvas tent and right-click clear ground. Walk through the open front for cover.',
    home:'Gather logs, stone, branches and leaves, then craft rope. Press B, choose Timber home and right-click a wide, clear patch. Enter through the front doorway.',
    farm:'Press B, choose Garden bed and right-click clear ground. Hold E at the bed to plant a seed. Return when it has grown to harvest.',
    bench:'Gather five branches and three stones. Press B, choose Crafting workbench and right-click clear ground. Walk up and hold E to open the bench.',
    boat:'Craft a woodcutting axe and mining pick at a workbench first. Gather logs, branches and leaves, then craft rope. Press B and choose Escape boat. Right-click clear ground near the shoreline to place the frame. Hold E three times to assemble it, then press E to watch you and Elena sail away.'
  };
  function guidePanel(){
    const cost=r=>Object.entries(r.cost).map(([k,n])=>n+' '+defs[k][0].toLowerCase()).join(' · ');
    const craftStep=r=>r.fire?'Build a campfire, stand near it, then hold E to open cooking and choose this recipe.':
      r.bench?'Build a workbench with B, stand near it, then hold E and choose this recipe.':
      'Press C and choose this recipe. The materials are taken from your inventory.';
    const entry=(name,materials,steps,art='')=>'<details class="guideEntry"><summary>'+art+'<span>'+name+'</span><small>'+materials+'</small></summary><p>'+steps+'</p></details>';
    return '<p>Open any entry for instructions. Gather materials first, then use the listed menu or nearby station.</p>'+
      '<div class="guideNav"><button data-action="showCraft">Craft menu</button><button data-action="showBuild">Build menu</button></div>'+
      '<h2 class="guideHeading">Gather materials</h2>'+gatheringGuide.map(([k,s])=>entry(defs[k][0],'Gather',s,ItemArt.svg(k))).join('')+
      '<h2 class="guideHeading">Craft and cook</h2>'+recipes.map(r=>entry(r.name,cost(r)+' · Makes '+r.out,craftStep(r)+' '+r.desc,ItemArt.svg(r.id))).join('')+
      '<h2 class="guideHeading">Build structures</h2>'+plans.map(r=>entry(r.name,cost(r),buildSteps[r.id]+' Rotate with R or cancel with Q while placing.',icon(r.id))).join('');
  }
  function voiceSettings(){
    let voices=Soundscape.voiceList();
    return ['hero','mira'].map(role=>{
      let opts='<option value="">Automatic</option>'+voices.map(v=>'<option value="'+escapeHTML(v.voiceURI)+'" '+(Soundscape.getVoice(role)===v.voiceURI?'selected':'')+'>'+escapeHTML(v.name+' · '+v.lang+(v.localService?'':' · Online'))+'</option>').join('');
      return '<div class="voiceSetting"><label for="voice-'+role+'">'+(role==='hero'?'Your male voice':'Elena’s female voice')+'</label><div><select id="voice-'+role+'" data-voice-role="'+role+'">'+opts+'</select><button data-action="preview" data-id="'+role+'">Preview</button></div></div>';
    }).join('')+'<div class="settingsRow"><span>Include online voices</span><button class="panelAction" data-action="onlineVoice">'+(Soundscape.onlineVoices?'On':'Off')+'</button></div><p>Online voices may send dialogue to your browser’s voice provider.</p>'+
      (voices.length>1?'':voices.length?' <p>Only one voice is available. Both characters will share it until another voice is enabled.</p>':'<p>No English voices are available. Dialogue remains visible on screen.</p>');
  }
  function recordingSettings(){
    let lines=Soundscape.recordingLines();recordChoice=clamp(recordChoice,0,Math.max(0,lines.length-1));
    let [role,text]=lines[recordChoice]||['mira',''];
    let options=lines.map(([r,t],i)=>'<option value="'+i+'" '+(i===recordChoice?'selected':'')+'>'+escapeHTML((r==='hero'?'You':'Elena')+' · '+t)+'</option>').join('');
    return '<div class="voiceSetting"><label for="recordLine">Recorded dialogue</label><select id="recordLine" data-record-choice>'+options+'</select>'+
      '<p>Choose a line and add your own audio recording. It stays on this device.</p><input type="file" accept="audio/*" data-record-file aria-label="Add audio recording">'+
      (Soundscape.hasClip(role,text)?'<div><button data-action="recordPreview">Play recording</button><button data-action="recordRemove">Remove</button></div>':'')+'</div>';
  }
  function renderPanel(){
    if(!panel)return;
    let title='',body='',kicker='FIELD JOURNAL';
    if(panel==='inventory'){
      title='Inventory';let owned=Object.keys(defs).filter(k=>inv[k]>0);
      if(!owned.includes(selectedItem))selectedItem=owned[0]||'';
      body='<p>Select a slot to inspect its contents.</p><div class="packGrid">';
      for(let k of owned)body+='<button class="packSlot '+(selectedItem===k?'active':'')+'" data-action="selectItem" data-id="'+k+'" aria-label="'+defs[k][0]+', '+inv[k]+'">'+ItemArt.svg(k)+'<b>'+inv[k]+'</b><span>'+defs[k][0]+'</span></button>';
      for(let i=owned.length;i<Math.max(20,Math.ceil(owned.length/5)*5);i++)body+='<div class="packSlot empty" aria-hidden="true"></div>';
      body+='</div>';
      if(selectedItem){let k=selectedItem;body+='<div class="itemDetail">'+ItemArt.svg(k)+'<div><h3>'+defs[k][0]+'</h3><p>'+itemNotes[k]+'</p>';
        body+='<button data-action="hold" data-id="'+k+'">Hold</button>';
        if(['water','fruit','cooked','roasted'].includes(k))body+='<button data-action="use" data-id="'+k+'">'+(k==='water'?'Drink':'Eat')+'</button>';
        if(tools.includes(k))body+='<button data-action="equip" data-id="'+(equipped===k?'':k)+'">'+(equipped===k?'Put away':'Equip')+'</button>';
        body+='</div></div>';
      }
    }else if(panel==='craft'||panel==='cooking'||panel==='workbench'){
      title=panel==='cooking'?'Campfire cooking':panel==='workbench'?'Crafting workbench':'Craft supplies';
      body=craftStudio();
    }else if(panel==='build'){
      title='Build structures';body='<p>Choose a structure, aim at clear ground, then right-click to place it.</p><button class="panelAction" data-action="guide">Full crafting guide</button><div class="panelGrid buildStudio">'+plans.map(r=>recipeCard(r,'build')).join('')+'</div>';
    }else if(panel==='guide'){
      title='Crafting guide';body=guidePanel();
    }else if(panel==='map'){
      title='Island map';body='<p>Gold marks you, pale green marks Elena, and squares mark your structures. The southern coast is a good place to build the escape boat.</p><canvas id="largeMap" class="panelMap" width="420" height="420"></canvas>';
    }else if(panel==='help'){
      title='Field guide';body='<p>Survive the jungle together. Gather materials, build a camp, and assemble a boat on the shore.</p><button class="panelAction" data-action="guide">Full crafting guide</button>';
      let rows=[['W A S D','Move. Hold Shift to sprint and Space to jump.'],['Mouse','Click the game to lock the pointer and look. Press Esc to release. Right-drag also looks around.'],['E','Tap E at a tree to break it. Gather each fallen piece separately. Hold E to catch wildlife or interact with structures.'],['I / C / B','Open inventory, craft supplies or cook near a fire, and build structures.'],['G','Cycle equipped field tools. Craft a saw, basket, or trowel at the workbench.'],['T','Talk with Elena and choose a conversation topic.'],['V / M','Cycle third-person, first-person and character views with V. In character view, drag to orbit and scroll to zoom. M opens the map.'],['R / Q','Rotate or cancel a structure while placing it.'],['Weather','Rain and storms reduce warmth. Shelter and campfires keep you safe.'],['Escape','Gather logs from fallen trees, fibers for rope, and build a boat near the coast. Hold E to assemble each stage, then press E to leave.']];
      rows[2][1]='Tap E at a tree to break it. Gather each fallen piece separately. Hold E to interact with structures.';
      rows[1][1]='Click to lock the pointer and look. Left-click to gather, mine, cut trees, or start the completed boat escape. Right-click to place a selected build. Right-drag also looks around when not placing.';
      rows[2][1]='Tap E or click a tree to break it in stages. Equip a mining pick and hold left click or E while aiming at a boulder. Gather fallen pieces separately.';
    rows[4][1]='Cycle equipped field tools. Craft gathering tools at the workbench.';
      rows.splice(3,0,['Deer & elk','Craft trail feed and a saddle at the workbench. Carry feed to approach a deer or elk, then tap E three times to earn its trust. Press E again to saddle and ride. Press E to dismount.']);
      rows.splice(5,0,['1–8 / F','Select a hotbar slot to hold its item. Press F to eat or drink. Use Hold in the inventory to replace a slot.']);
      rows.push(['J','Open all gathering, crafting and building recipes with material counts and instructions.']);
      rows.push(['Wildlife','Wolves and tigers pursue survivors in Normal mode. In Story mode wildlife is peaceful. Both survivors share health and respawn together.']);
      body+=rows.map(([a,b])=>'<div class="guideRow"><b>'+a+'</b><span>'+b+'</span></div>').join('');
    }else if(panel==='dialogue'){
      title='Conversation with Elena';kicker='COMPANION';
      body='<div class="dialogueLines">'+dialogueLines.map(l=>'<div class="dialogueLine '+(l.who==='You'?'you':'mira')+'"><b>'+l.who+'</b><span>'+l.text+'</span></div>').join('')+'</div>';
      body+='<div class="dialogueOptions">'+Object.entries(topics).map(([k,v])=>'<button data-action="reply" data-id="'+k+'">'+v+'</button>').join('')+'<button data-action="endTalk">Let’s keep moving.</button></div>';
    }else if(panel==='pause'){
      title='Game paused';body='<p>Your expedition is paused.</p><div class="settingsRow"><span>Graphics quality</span><button class="panelAction" data-action="graphics">'+({auto:'Adaptive',high:'High',ultra:'Ultra',performance:'Performance'}[renderer.quality])+'</button></div><p>Cycle graphics quality to Ultra for extra resolution. Higher settings need a faster graphics card.</p><div class="settingsRow"><span>Dialogue voices</span><button class="panelAction" data-action="voice">'+(Soundscape.voiceEnabled?'On':'Off')+'</button></div><p>Choose and preview the voices available in your browser.</p>'+voiceSettings()+recordingSettings()+'<button class="panelAction" data-action="resume">Resume</button><button class="panelAction" data-action="save">Save game</button><button class="panelAction" data-action="load">Load save</button><button class="panelAction" data-action="restart">New expedition</button>';
      body='<div class="settingsRow"><span>Game mode</span></div><div class="modeOptions">'+
        ['normal','story'].map(m=>'<button data-action="setMode" data-id="'+m+'" aria-pressed="'+(difficulty===m)+'">'+
          (m==='story'?'Story · Guided':'Normal · Standard')+'</button>').join('')+'</div>'+
        '<p>Story mode slows survival needs and highlights supplies and destinations.</p>'+body;
      body+='<button class="panelAction" data-action="story">Replay opening story</button>';
    }else if(panel==='restart'){
      title='Start a new expedition?';body='<p>This replaces your current progress and saved expedition.</p><button class="panelAction" data-action="reset">Start over</button><button class="panelAction" data-action="resume">Cancel</button>';
    }else if(panel==='win'){
      kicker='EXPEDITION COMPLETE';title='Successfully escaped';body=endingArt()+
        '<div class="endingStory"><small>EPILOGUE · BEYOND THE CANOPY</small><p>The jungle gave way to open water. You and Elena sailed the boat you built into the golden light, leaving the island behind together.</p></div>'+
        '<button class="panelAction" data-action="replayEscape">Replay escape</button><button class="panelAction" data-action="restart">New expedition</button>';
    }else if(panel==='dead'){
      title='Both survivors have fallen';body='<p>You and Elena share survival health. Respawn together near camp, keeping your supplies and structures.</p><button class="panelAction" data-action="respawn">Respawn together</button><button class="panelAction" data-action="restart">New expedition</button><button class="panelAction" data-action="load">Load save</button>';
    }
    $('panelTitle').textContent=title;$('panelKicker').textContent=kicker;$('panelBody').innerHTML=body;
    $('closePanel').style.display=panel==='dead'||panel==='win'?'none':'grid';
    if(panel==='map')drawMap($('largeMap'),true);
  }
  $('panelBody').addEventListener('click',e=>{
    let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
    let a=b.dataset.action,id=b.dataset.id;
    if(a==='guide')setPanel('guide');
    else if(a==='showCraft')setPanel('craft');
    else if(a==='showBuild')setPanel('build');
    else if(a==='selectItem'){selectedItem=id;renderPanel();}
    else if(a==='craftCategory'){craftCategory=id;renderPanel();}
    else if(a==='selectRecipe'){craftSelection=id;renderPanel();}
    else if(a==='equipClose'){equip(id);setPanel('');canvas.focus();if(id==='pickaxe')notify('Mining pick equipped. Aim at a rock and hold LMB or E.');}
    else if(a==='hold'){assignHot(id);selectHot(hotIndex);setPanel('');}
    else if(a==='preview')Soundscape.previewVoice(id);
    else if(a==='setMode'){
      setDifficulty(id);if(started&&!dead&&!finished)save();renderPanel();
    }
    else if(a==='onlineVoice'){Soundscape.toggleOnline();renderPanel();}
    else if(a==='recordPreview'||a==='recordRemove'){
      let [role,line]=Soundscape.recordingLines()[recordChoice];
      if(a==='recordPreview')Soundscape.speak(line,role);
      else Soundscape.removeClip(role,line).then(ok=>{notify(ok?'Recording removed.':'Could not remove recording.');if(panel==='pause')renderPanel()});
    }
    else if(a==='use')useItem(id);
    else if(a==='craft'){
      let r=recipes.find(x=>x.id===id);if(!r||!canPay(r.cost)||(r.fire&&!nearby('fire',5))||(r.bench&&!nearby('bench',5))||(r.unique&&inv[id]))return;
      pay(r.cost);addItem(id,r.out);if(r.unique)equip(id);
      if(r.fire){
        let ingredient=id==='cooked'?'meat':'fruit';faceFire();animateAction('cook',ingredient,2.5);setPanel('');Soundscape.effect('cook');
      }else Soundscape.effect('collect');
      notify(id==='pickaxe'?'Mining pick crafted and equipped. Return to the island to mine.':'Crafted '+defs[id][0]+'.');renderPanel();
    }else if(a==='build'){let p=plans.find(x=>x.id===id);if(p&&canPay(p.cost))openPlace(id);}
    else if(a==='resume')setPanel('');
    else if(a==='story'){setPanel('');openStory(true);}
    else if(a==='replayEscape')beginEscape(structures.find(s=>s.type==='boat'&&s.stage>=3),true);
    else if(a==='respawn'&&dead)respawnTogether();
    else if(a==='equip'){equip(id);renderPanel();}
    else if(a==='reply')dialogueReply(id);
    else if(a==='endTalk'){say('I’m right behind you.');setPanel('');}
    else if(a==='graphics'){
      let options=['auto','high','ultra','performance'];renderer.quality=options[(options.indexOf(renderer.quality)+1)%options.length];
      try{localStorage.setItem(GRAPHICS,renderer.quality)}catch(e){}renderPanel();
    }
    else if(a==='voice'){Soundscape.voiceToggle();renderPanel();}
    else if(a==='save'){notify(save()?'Expedition saved on this device.':'Saving is unavailable in this browser.');}
    else if(a==='load'){if(load()){setPanel('');notify('Saved expedition loaded.')}else notify('No readable save found.');}
    else if(a==='restart')setPanel('restart');
    else if(a==='reset'){try{localStorage.removeItem(SAVE)}catch(e){}location.reload();}
  });
  $('panelBody').addEventListener('change',e=>{
    let role=e.target.dataset.voiceRole;if(role)Soundscape.setVoice(role,e.target.value);
    if(e.target.hasAttribute('data-record-choice')){recordChoice=Number(e.target.value)||0;renderPanel()}
    if(e.target.hasAttribute('data-record-file')&&e.target.files[0]){
      let [r,line]=Soundscape.recordingLines()[recordChoice];
      Soundscape.saveClip(r,line,e.target.files[0]).then(ok=>{
        notify(ok?'Recording saved on this device.':'Could not save. Choose an audio file under 8 MB and check browser storage.');
        if(panel==='pause')renderPanel();
      });
    }
  });
  $('hotbar').addEventListener('click',e=>{
    let b=e.target.closest('button[data-slot]');if(b)selectHot(Number(b.dataset.slot));
  });
  if(window.speechSynthesis)window.speechSynthesis.addEventListener('voiceschanged',()=>{if(panel==='pause')renderPanel()});
  document.querySelectorAll('[data-panel]').forEach(b=>b.addEventListener('click',()=>setPanel(b.dataset.panel)));
  $('helpButton').onclick=()=>setPanel('help');$('pauseButton').onclick=()=>setPanel('pause');
  $('closePanel').onclick=()=>{if(panel!=='dead'&&panel!=='win')setPanel('')};
  $('viewButton').onclick=changeView;
  $('talkButton').onclick=openDialogue;$('toolButton').onclick=()=>mount()?perform({kind:'dismount'}):cycleTool();
  $('soundButton').onclick=()=>{Soundscape.toggle();updateSound()};
  $('skipEscape').onclick=finishEscape;
  function updateSound(){$('soundButton').innerHTML=icon(Soundscape.enabled?'sound':'mute');$('soundButton').title=Soundscape.enabled?'Mute sound':'Enable sound'}
  function openStory(resume){
    Soundscape.setSceneFocus(true);
    Intro.open({resume,mode:difficulty,onModeChange:setDifficulty,onFinish:()=>{
      Soundscape.setSceneFocus(false);
      if(finished){setPanel('win');return}
      setPanel('');activate();canvas.focus();
    }});
  }
  function activate(){if(!Intro.active&&!started){started=true;Soundscape.start();updateSound();say('Stay close. We’ll figure this out together.')}}
  document.addEventListener('keydown',e=>{
    if(ending){if(e.code==='Escape'){e.preventDefault();finishEscape()}return}
    if(Intro.active){Intro.handleKey(e);return}
    let k=e.code;
    if(!panel&&['Space','KeyW','KeyA','KeyS','KeyD','KeyE','KeyI','KeyC','KeyB','KeyM','KeyV','KeyH','KeyJ','KeyR','KeyQ','KeyT','KeyG','KeyF','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();
    activate();
    if(e.repeat)return;
    if(panel){if(k==='Escape'&&panel!=='dead')setPanel('');else if(k==='KeyH'&&panel==='help')setPanel('');return}
    if(k==='KeyI'||k==='Tab'){setPanel('inventory');return}
    if(k==='KeyC'){setPanel('craft');return}if(k==='KeyB'){setPanel('build');return}
    if(k==='KeyM'){setPanel('map');return}if(k==='KeyH'){setPanel('help');return}
    if(k==='KeyJ'){setPanel('guide');return}
    if(k==='KeyV'){changeView();return}
    if(/^Digit[1-8]$/.test(k)){selectHot(Number(k.slice(-1))-1);return}
    if(k==='KeyF'){let item=heldItem();if(['water','fruit','cooked','roasted'].includes(item))useItem(item);return}
    if(k==='KeyT'){openDialogue();return}if(k==='KeyG'){cycleTool();return}
    if(k==='Escape'){if(!document.pointerLockElement)setPanel('pause');return}
    if(placing&&k==='KeyR'){rotation+=Math.PI/4;return}
    if(placing&&k==='KeyQ'){placing=null;notify('Placement cancelled.');return}
    if(k==='KeyE'){
      let target=findTarget()||nearbyAnimal();
      if(['tree','tame','mount','dismount'].includes(target?.kind)||(target?.kind==='boat'&&target.obj.stage>=3)){perform(target);return}
    }
    keys.add(k);
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();mouseDown=false;miningHeld=false});
  canvas.addEventListener('mousedown',e=>{
    if(ending||finished)return;
    activate();canvas.focus();
    if(panel)return;
    if(e.button===2){
      e.preventDefault();
      if(placing&&view!=='front'){confirmPlace();return}
      mouseDown=true;dragX=e.clientX;dragY=e.clientY;return;
    }
    if(e.button===0&&!placing&&view!=='front'){
      miningHeld=equipped==='pickaxe';
      if(elapsed-lastInteract>=.20){clickGather();lastInteract=elapsed}
      if(ending||finished)return;
      if(document.pointerLockElement!==canvas){
        try{let p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>notify('Pointer lock unavailable. Right-drag to look.'))}catch(e){notify('Right-drag to look.')}
      }
    }
  });
  document.addEventListener('mouseup',()=>{mouseDown=false;miningHeld=false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('mousemove',e=>{
    if(panel||ending||finished)return;
    let dx=0,dy=0;
    if(document.pointerLockElement===canvas||placing){dx=e.movementX||0;dy=e.movementY||0}
    else if(mouseDown){dx=e.clientX-dragX;dy=e.clientY-dragY;dragX=e.clientX;dragY=e.clientY}
    if(view==='front'){
      inspectAngle+=dx*.004;inspectPitch=clamp(inspectPitch-dy*.003,-.45,.7);
    }else{
      player.yaw+=dx*.0026;player.pitch=clamp(player.pitch-dy*.0026,-1.1,.85);
    }
  });
  canvas.addEventListener('wheel',e=>{if(view==='front'){e.preventDefault();inspectDistance=clamp(inspectDistance+e.deltaY*.003,2.1,5.5)}},{passive:false});
  const SAVE='canopy-survival-v1';
  const GRAPHICS='canopy-graphics';
  try{let q=localStorage.getItem(GRAPHICS);if(['auto','high','ultra','performance'].includes(q))renderer.quality=q}catch(e){}
  function save(){
    try{localStorage.setItem(SAVE,JSON.stringify({version:1,mode:difficulty,inv,player,sister,structures,elapsed,stamina,health,hunger,thirst,warmth,finished,equipped,hotSlots,hotIndex,
      trees:W.trees.filter(t=>t.cut).map(t=>t.id),treeHits:W.trees.filter(t=>t.hits).map(t=>[t.id,t.hits,t.notch,t.required]),debris,debrisId,
      mountedId,nodes:W.nodes.map(n=>[n.alive,n.respawn,n.mineHits||0]),rocks:W.rocks.map(r=>[r.alive,r.respawn,r.mineHits||0]),animals:W.animals.map(a=>[a.x,a.z,a.alive,a.respawn,!!a.tamed,a.bond||0,!!a.saddled,a.yaw])}));return true}catch(e){return false}
  }
  function load(){
    try{
      let s=JSON.parse(localStorage.getItem(SAVE));if(!s||s.version!==1||!s.player||!Array.isArray(s.structures)||!Array.isArray(s.nodes)||s.nodes.length!==W.nodes.length)return false;
      ending=null;$('hud').classList.remove('hidden');$('escapeOverlay').classList.add('hidden');
      setDifficulty(s.mode==='story'?'story':'normal');
      for(let k of Object.keys(defs))inv[k]=Math.max(0,Number(s.inv[k])||0);
      Object.assign(player,s.player,{vy:0,jump:0});Object.assign(sister,s.sister);
      structures=s.structures;elapsed=s.elapsed||0;stamina=s.stamina;health=s.health;hunger=s.hunger;thirst=s.thirst;warmth=s.warmth;finished=!!s.finished;dead=false;
      equipped=tools.includes(s.equipped)&&inv[s.equipped]?s.equipped:'';
      if(Array.isArray(s.hotSlots)&&s.hotSlots.length===8){
        hotSlots=s.hotSlots.map(k=>Object.hasOwn(defs,k)?k:null);hotIndex=clamp(Number(s.hotIndex)||0,0,7);
      }else{
        hotSlots=['fruit','water',null,null,null,null,null,null];hotIndex=0;if(equipped)assignHot(equipped);
      }
      hotSignature='';gesture=null;
      let cuts=new Set(s.trees),hits=new Map((s.treeHits||[]).map(v=>[v[0],v]));
      W.trees.forEach(t=>{t.cut=cuts.has(t.id);t.hits=hits.get(t.id)?.[1]||0;t.notch=hits.get(t.id)?.[2]||0;t.required=hits.get(t.id)?.[3]||3});
      debris=s.debris||[];debrisId=s.debrisId||1;falling=[];chips=[];chopTimer=0;
      debris.forEach(d=>d.ready=Math.min(d.ready,elapsed));
      W.nodes.forEach((n,i)=>{n.alive=s.nodes[i][0];n.respawn=s.nodes[i][1];n.mineHits=s.nodes[i][2]||0});
      W.rocks.forEach((r,i)=>{let v=s.rocks?.[i];r.alive=v?v[0]:true;r.respawn=v?v[1]:0;r.mineHits=v?v[2]||0:0});
      if(s.animals)W.animals.forEach((a,i)=>{if(s.animals[i]){
        let v=s.animals[i];[a.x,a.z,a.alive,a.respawn]=v;
        a.tamed=!!v[4];a.bond=v[5]||0;a.saddled=!!v[6];if(Number.isFinite(v[7]))a.yaw=v[7];
      }});
      mountedId=s.mountedId??null;if(!mount())mountedId=null;
      renderer.setStatic(W.staticBatches());return true;
    }catch(e){return false}
  }
  // Local-space character and structure geometry.
  function pose(batch,x,y,z,yaw,scale=1){
    let p=(a,b,c)=>{let [xx,zz]=local(x,z,yaw,a*scale,c*scale);return [xx,y+b*scale,zz]};
    return {
      p,
      ell:(name,a,b,c,s,col,rot=[0,0,0])=>put(batch,name,model(p(a,b,c),s.map(v=>v*scale),[rot[0],-yaw+rot[1],rot[2]]),col),
      beam:(name,a,b,r,col,r2=r)=>put(batch,name,segment(p(...a),p(...b),r*scale,r2*scale),col),
      box:(a,b,c,s,col,rot=[0,0,0])=>put(batch,'box',mm(model([x,y,z],[scale,scale,scale],[0,-yaw,0]),model([a,b,c],s,rot)),col)
    };
  }
  function character(batch,o,isSister,t){
    let target=Math.atan2(player.x-o.x,-(player.z-o.z));
    let delta=Math.atan2(Math.sin(target-o.yaw),Math.cos(target-o.yaw));
    let actor=isSister?{...o,yaw:o.yaw+delta*dialogueFacing}:o;
    let lookYaw=delta*(1-dialogueFacing);
    Characters.draw(batch,actor,{sister:isSister,time:t,chop:isSister?0:chopTimer,
        lookPitch:isSister?0:player.pitch,
      tool:isSister?'':equipped,held:isSister?'':gesture?.item||heldItem(),gesture:isSister?null:gesturePose(),
      ride:!isSister&&!!mount(),rideHeight:rideHeight(),rain:weatherValue,work:!isSister&&action>0&&selected?.kind==='farm'?action:0,
      lookYaw:isSister&&dist(o,player)<7?lookYaw:0,talk:panel==='dialogue'||talkTimer>0,shadow:!!renderer.shadow});
  }
  function resource(b,n,t,showMarker=true){
    let y=up(n.x,n.z),P=pose(b,n.x,y,n.z,n.phase);
    let distant=dist(n,player)>23,broad=distant?'broadFar':'broad',fern=distant?'fernFar':'fern';
    if(n.type==='stone'&&n.deposit){
      P.ell('rock',0,.43,0,[.86,.67,.79],'#777b74');
      P.ell('rock',-.48,.21,.24,[.43,.36,.45],'#646d65');
      P.ell('rock',.47,.23,-.20,[.44,.38,.40],'#898a7e');
      for(let i=0;i<5;i++){
        let a=i*1.4;
        P.ell('rock',Math.cos(a)*.46,.63+Math.sin(i*3)*.08,Math.sin(a)*.42,[.14,.15,.17],
          n.mineHits?'#b5a77c':'#9a9c87',[0,a,0]);
      }
      P.beam('taper',[-.46,.77,-.28],[-.03,.98,-.05],.045,'#b6c8af',.027);
      P.beam('taper',[-.03,.98,-.05],[.40,.75,.26],.027,'#a7bfaf',.014);
    }else if(n.type==='stone'){
      P.ell('rock',0,.16,0,[.37,.24,.31],'#888778');P.ell('rock',.27,.08,.15,[.18,.13,.16],'#73796c');
    }else if(n.type==='branch'){
      P.beam('taper',[-.55,.09,-.14],[.52,.16,.15],.072,'#796244');
      P.beam('taper',[.04,.13,0],[.35,.23,-.33],.04,'#88704b');
      P.beam('taper',[-.28,.13,.05],[.32,.10,.34],.043,'#776044');
    }else if(n.type==='leaf'||n.type==='fiber'){
      let col=n.type==='leaf'?'#79964e':'#a3a65b';
      P.ell(n.type==='leaf'?broad:fern,0,0,0,[.54,.56,.54],col);
    }else if(n.type==='fruit'){
      P.ell(broad,0,.06,0,[.76,.78,.76],'#678b46');
      for(let k=0;k<5;k++){let a=k*1.257;P.ell('small',Math.cos(a)*.32,.40+Math.sin(k)*.10,Math.sin(a)*.32,[.15,.18,.15],'#d49546')}
    }else if(n.type==='seed')P.ell('small',0,.1,0,[.1,.1,.1],'#cba46d');
    if(showMarker&&dist(n,player)<12){
      let h=(n.type==='fruit'||n.type==='leaf'||n.type==='fiber')?.95:.48;
      let a=.032+Math.sin(t*2+n.phase)*.008;
      put(b,'small',model([n.x,y+h+.08*Math.sin(t*1.8+n.phase),n.z],[a,a,a]),'#e8ce85');
    }
  }
  function wildlife(b,a,t){
    let y=up(a.x,a.z),P=pose(b,a.x,y,a.z,a.yaw,a.species==='elk'?1.22:1),s=Math.sin(t*6+a.phase)*(a.moving?.10:.012);
    if(rideable(a)){
      if(!renderer.shadow)put(b,'disc',model([a.x,y+.045,a.z],[.74,1,.43]),'#35452e');
      let coat='#a37b4f',light='#cfb188',dark='#735639';
      P.ell('fur',0,1.03,.02,[.29,.34,.63],coat);
      P.ell('fur',0,1.02,-.37,[.26,.35,.31],'#ad8557');
      P.beam('taper',[0,1.09,-.43],[0,1.52,-.69],.17,coat,.13);
      P.ell('fur',0,1.54,-.74,[.16,.21,.24],coat);
      P.ell('skinSmall',0,1.46,-.91,[.12,.12,.20],light);
      P.ell('small',0,1.49,-1.06,[.09,.067,.07],'#49392b');
      P.beam('taper',[0,1.07,.53],[0,1.19,.75],.075,light,.035);
      if(a.species==='elk')for(let side of [-1,1]){
        P.beam('taper',[side*.11,1.66,-.67],[side*.34,2.03,-.48],.052,'#b79a68',.035);
        P.beam('taper',[side*.34,2.03,-.48],[side*.45,2.27,-.26],.035,'#c4a978',.015);
        P.beam('taper',[side*.28,1.94,-.53],[side*.52,2.12,-.62],.026,'#c4a978',.012);
      }
      for(let side of [-1,1]){
        P.ell('fur',side*.18,1.68,-.66,[.075,.17,.075],coat,[0,0,-side*.48]);
        P.ell('small',side*.20,1.70,-.715,[.045,.11,.025],'#9e7556',[0,0,-side*.48]);
        P.ell('small',side*.14,1.57,-.85,[.032,.032,.034],'#302920');
        for(let z of [-.36,.36]){
          let q=s*side*(z>0?1:-1),x=side*.17;
          P.beam('taper',[x,.96,z],[x,.52,z+q*.7],.09,coat,.064);
          P.beam('taper',[x,.52,z+q*.7],[x,.11,z+q],.047,light,.033);
          P.ell('small',x,.075,z+q-.025,[.055,.072,.091],'#534332');
        }
        for(let k=0;k<5;k++)P.ell('small',side*(.255-Math.abs(k-2)*.012),1.15+(k%2)*.04,-.19+k*.12,[.019,.032,.038],light);
      }
      if(a.saddled){
        P.ell('leather',0,1.28,.06,[.32,.12,.45],'#506d61');
        P.ell('leather',0,1.38,.04,[.24,.095,.32],'#78563a');
        for(let side of [-1,1]){
          P.beam('leatherLimb',[side*.23,1.31,.08],[side*.32,.81,.08],.028,'#755638');
          P.ell('leatherSmall',side*.32,.78,.08,[.07,.06,.035],'#b49a67');
        }
      }
      return;
    }
    if(['rabbit','fox','wolf','tiger'].includes(a.species)){
    Animals.draw(b,{...a,lunge:difficulty==='normal'&&a.lungeUntil>elapsed?
      Math.sin(clamp(1-(a.lungeUntil-elapsed)/.32,0,1)*Math.PI):0},y,t);
      if(!renderer.shadow)put(b,'disc',model([a.x,y+.045,a.z],[.55,1,.34]),'#35452e');
      return;
    }
    if(!renderer.shadow)put(b,'disc',model([a.x,y+.05,a.z],[.66,1,.45]),'#35452e');
    P.ell('fur',0,.58,0,[.27,.30,.52],'#866440');
    P.ell('fur',0,.65,-.41,[.23,.25,.26],'#94714b');
    P.ell('skinSmall',0,.56,-.61,[.17,.15,.17],'#ab8760');
    P.beam('taper',[0,.58,.46],[.05,.67,.68],.035,'#80613e');
    for(let j=0;j<5;j++)P.ell('fur',0,.84-Math.abs(j-2)*.025,-.30+j*.14,[.075,.075,.13],'#715334');
    for(let side of [-1,1]){
      P.ell('small',side*.16,.86,-.42,[.07,.13,.08],'#795535');
      P.ell('small',side*.19,.70,-.57,[.035,.034,.035],'#302a22');
      for(let z of [-.28,.28]){
        let q=s*side*(z>0?1:-1);
        P.beam('taper',[side*.16,.47,z],[side*.17,.09,z+q],.067,'#765639');
        P.ell('small',side*.17,.07,z+q-.025,[.065,.07,.09],'#51402d');
      }
    }
  }
  function structure(b,s,t){
    let P=pose(b,s.x,s.y+.03,s.z,s.yaw),wood='#806947',light='#aa8c5b',dark='#655238';
    if(s.type==='fire'){
      for(let i=0;i<9;i++){let a=i*.698;P.ell('rock',Math.cos(a)*.58,.13,Math.sin(a)*.58,[.21,.15,.21],'#777768')}
      P.beam('cyl',[-.42,.17,0],[.42,.17,0],.12,dark);P.beam('cyl',[0,.18,-.4],[0,.18,.4],.12,wood);
      for(let k=0;k<5;k++){
        let a=t*2+k*1.7,h=.38+.12*Math.sin(t*5+k*2);
        P.ell('glow',Math.cos(a)*.13,h,Math.sin(a)*.13,[.12,.25+.09*Math.sin(t*7+k),.12],k%2?'#ffba4e':'#e8772d');
      }
      P.ell('glow',0,.39,0,[.14,.20,.14],'#ffe49c');
      for(let k=0;k<5;k++){let q=(t*.21+k*.2)%1;P.ell('small',Math.sin(k*4+q*3)*q*.38,.70+q*1.8,Math.cos(k*5)*q*.25,[.04+q*.10,.05+q*.13,.04+q*.10],q<.4?'#aa936d':'#899080')}
    }else if(s.type==='bench'){
      for(let x of [-.78,.78])for(let z of [-.31,.31]){
        P.box(x,.46,z,[.15,.92,.15],dark);
        P.ell('small',x,.78,z-.085,[.028,.028,.012],'#b6a17a');
      }
      for(let z of [-.31,.31]){
        P.box(0,.26,z,[1.7,.12,.12],wood);
        P.beam('taper',[-.72,.32,z],[.65,.79,z],.055,wood);
      }
      for(let x of [-.78,.78])P.box(x,.35,0,[.12,.12,.66],wood);
      for(let j=0;j<5;j++)P.box(0,.94,-.40+j*.20,[1.98,.14,.19],j%2?wood:light);
      P.box(0,.78,-.42,[1.75,.18,.10],wood);
      P.ell('fieldSaw',-.42,1.035,0,[.75,.75,.75],'#ffffff',[-Math.PI/2,0,Math.PI/2]);
      P.ell('fieldTrowel',.30,1.035,0,[.8,.8,.8],'#ffffff',[-Math.PI/2,0,.8]);
      P.ell('fieldBasket',.68,1.12,.10,[.55,.55,.55],'#ad915e');
    }else if(s.type==='tent'){
      let canvas='#b5a06e',shade='#978257',rope='#ad9058';
      P.box(0,.045,0,[2.65,.08,3.1],'#746443');
      for(let z of [-1.55,1.55]){
        P.beam('taper',[-1.35,.06,z],[0,1.82,z],.035,rope);
        P.beam('taper',[0,1.82,z],[1.35,.06,z],.035,rope);
      }
      P.beam('taper',[0,1.82,-1.65],[0,1.82,1.65],.04,rope);
      for(let side of [-1,1]){
        P.box(side*.67,.94,0,[2.18,.055,3.25],side<0?canvas:shade,[0,0,-side*.91]);
        for(let z of [-1.4,0,1.4])P.beam('taper',[0,1.83,z],[side*1.38,.06,z],.012,rope);
        P.beam('taper',[side*1.20,.10,-1.50],[side*.38,1.20,-1.55],.025,canvas);
        P.beam('taper',[0,1.82,side*1.55],[0,.10,side*2.22],.015,rope);
      }
      for(let j=0;j<9;j++){
        let y=.13+j*.19,half=1.30*(1-y/1.85);
        P.box(0,y,1.55,[half*2,.20,.045],shade);
        if(j<6)for(let side of [-1,1]){
          let x=side*(half-.19);
          P.box(x,y,-1.55,[.37,.19,.035],canvas);
        }
      }
    }else if(s.type==='home'){
      P.box(0,.08,0,[4.55,.16,4.65],'#776043');
      for(let x of [-2.12,2.12])for(let z of [-2.15,2.15])
        P.beam('cyl',[x,.10,z],[x,2.36,z],.13,dark);
      for(let j=0;j<9;j++){
        let y=.25+j*.25,col=j%2?wood:light;
        P.beam('cyl',[-2.12,y,2.15],[2.12,y,2.15],.14,col);
        for(let side of [-1,1]){
          let x=side*2.12;
          if(j>=3&&j<=6){
            P.beam('cyl',[x,y,-2.15],[x,y,-.67],.14,col);
            P.beam('cyl',[x,y,.67],[x,y,2.15],.14,col);
          }else P.beam('cyl',[x,y,-2.15],[x,y,2.15],.14,col);
          if(j<8)P.beam('cyl',[side*.66,y,-2.15],[side*2.12,y,-2.15],.14,col);
        }
      }
      for(let side of [-1,1]){
        for(let z of [-.70,.70])P.box(side*2.14,1.38,z,[.18,1.10,.11],dark);
        for(let y of [.86,1.90])P.box(side*2.14,y,0,[.18,.12,1.50],dark);
        P.box(side*2.14,1.38,0,[.14,.98,.07],light);
        P.box(side*.66,1.14,-2.15,[.14,2.15,.17],dark);
        for(let j=0;j<6;j++){
          let x=side*(.23+j*.43),y=3.52-j*.22;
          P.box(x,y,0,[.58,.15,5.0],j%2?'#776449':'#8b7450',[0,0,-side*.46]);
        }
      }
      P.box(0,2.23,-2.15,[1.5,.17,.20],dark);
      for(let j=0;j<5;j++){
        let y=2.42+j*.23,half=2.12*(1-(y-2.25)/1.30);
        if(half>0)for(let z of [-2.15,2.15])P.beam('cyl',[-half,y,z],[half,y,z],.13,j%2?wood:light);
      }
      P.beam('cyl',[0,3.57,-2.55],[0,3.57,2.55],.11,dark);
    }else if(s.type==='shelter'){
      for(let z of [-1.35,1.35]){
        P.beam('taper',[-1.65,0,z],[-1.65,1.1,z],.09,wood);
        P.beam('taper',[1.65,0,z],[1.65,1.1,z],.09,wood);
        P.beam('taper',[-1.8,1.0,z],[0,2.65,z],.09,wood);
        P.beam('taper',[0,2.65,z],[1.8,1.0,z],.09,wood);
      }
      P.beam('cyl',[0,2.65,-1.7],[0,2.65,1.7],.11,dark);
      for(let side of [-1,1])for(let j=0;j<7;j++){
        let x=side*(.17+j*.265),y=2.58-j*.248;
        P.box(x,y,0,[.49,.14,3.4],j%2?'#667d42':'#758b4c',[0,0,-side*.75]);
      }
      P.box(0,.06,0,[2.8,.08,2.5],'#8b774e');
    }else if(s.type==='farm'){
      P.box(0,.10,0,[2.15,.18,2.15],'#664b32');
      for(let side of [-1,1]){
        P.box(side*1.11,.17,0,[.13,.24,2.35],wood);
        P.box(0,.17,side*1.11,[2.25,.24,.13],wood);
      }
      if(s.crop>0)for(let x of [-.64,0,.64])for(let z of [-.64,0,.64]){
        let g=clamp(s.crop/75,.05,1),sz=.12+g*.25;
        P.ell('broad',x,.2,z,[sz,sz*1.4,sz],'#77964b');
        if(g>=1)P.ell('small',x,.39,z,[.09,.1,.09],'#d49b4d');
      }
    }else if(s.type==='boat'){
      for(let z of [-2,-1,0,1,2]){
        let width=1.02*(1-Math.pow(Math.abs(z)/2.9,2)*.65);
        P.beam('cyl',[-width,.22,z],[0,.04,z],.082,wood);
        P.beam('cyl',[0,.04,z],[width,.22,z],.082,wood);
        if(s.stage>=1)for(let side of [-1,1])P.beam('cyl',[side*width,.22,z],[side*(width+.20),.82,z],.075,light);
      }
      for(let side of [-1,1])for(let j=0;j<(s.stage>=2?4:1);j++){
        let x=side*(.34+j*.23),y=.15+j*.20;
        for(let z of [-1.5,0,1.5])P.box(x*(z===0?1:.82),y,z,[.18,.13,1.58],j%2?wood:light);
      }
      if(s.stage>=2){
        for(let x of [-.39,-.13,.13,.39])P.box(x,.16,0,[.24,.10,3.7],wood);
        for(let z of [-1,0,1]){
          P.box(0,.64,z,[1.7,.10,.35],light);
          for(let x of [-.60,.60])P.box(x,.39,z,[.09,.46,.14],dark);
        }
      }
      if(s.stage>=3){
        P.beam('cyl',[0,.3,0],[0,3.8,0],.075,dark);
        let a=P.p(0,1.4,0),m=mm(model(a,[1,1,1],[0,-s.yaw,0]),
          model([0,0,0],[1.9,2.2,1],[0,Math.sin(t*1.8)*.018,0]));
        put(b,'sail',m,'#e3d4a3');
      }
    }
  }
  function firstHands(b,t){
    Characters.hands(b,player,{chop:chopTimer,tool:equipped,ride:!!mount(),rideHeight:rideHeight(),held:gesture?.item||heldItem(),gesture:gesturePose()});
  }
  function fallenPiece(b,d,t){
    if(d.type!=='log'){resource(b,{...d,phase:d.yaw},t);return}
    let P=pose(b,d.x,up(d.x,d.z),d.z,d.yaw);
    P.beam('cyl',[0,.23,-.85],[0,.23,.85],.22,'#805b38');
    P.beam('taper',[.08,.30,.1],[.29,.39,.37],.075,'#785535');
    if(dist(d,player)<12){
      let y=up(d.x,d.z)+.65+Math.sin(t*2+d.id)*.05;
      put(b,'glow',model([d.x,y,d.z],[.025,.025,.025]),'#d9bc78');
    }
  }
  function dynamicScene(t){
    let b={};
    for(let r of W.rocks)if(r.alive&&dist(r,player)<125)put(b,'rock',r.matrix,r.color);
    if(equipped==='pickaxe'&&selected&&(selected.kind==='deposit'||selected.kind==='node'&&selected.obj.type==='stone')){
      let r=selected.obj,size=selected.kind==='deposit'?r.r*1.24:r.deposit?1.05:.55;
      put(b,'rainRing',model([r.x,up(r.x,r.z)+.045,r.z],[size,1,size]),'#d9bc78');
    }
    let pickup=gesturePose();
    if(pickup?.kind==='gather'&&pickup.source&&pickup.progress<.48){
      let s=pickup.source;
      if(s.debris)fallenPiece(b,s,t);
      else resource(b,s,t,false);
    }
    if(weatherValue>.08&&!ending){
      let cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),base=up(player.x,player.z);
      const hash=(a,b,c)=>{let v=Math.imul(a+371,73856093)^Math.imul(b+197,19349663)^Math.imul(c+83,83492791);return (v>>>0)/4294967296};
      for(let ix=cx-1;ix<=cx+1;ix++)for(let iz=cz-1;iz<=cz+1;iz++)for(let j=0;j<36;j++){
        if(hash(ix,iz,j+800)>weatherValue)continue;
        let x=ix*16+hash(ix,iz,j*3)*16,z=iz*16+hash(ix,iz,j*3+1)*16;
        let phase=hash(ix,iz,j*3+2),y=base+((phase*19-t*(7+phase*3))%19+19)%19;
        if(covered({x,z}))continue;
        put(b,'rainDrop',model([x+Math.sin(t*.7+phase)*.10,y,z],[.010+phase*.006,.24+phase*.18,.013],[0,0,.14]),'#a7bdb6');
      }
      for(let j=0;j<30;j++){
        let x=player.x+(hash(1,j,3)-.5)*15,z=player.z+(hash(2,j,4)-.5)*15;
        let life=(t*(1.1+hash(4,j,3)*.5)+hash(3,j,5))%1;
        if(life>.65||hash(4,j,9)>weatherValue||blocked(x,z,.04))continue;
        let size=.018+life*.16;
        put(b,'rainRing',model([x,up(x,z)+.035,z],[size,1,size]),'#a4b6a3');
      }
    }
    for(let n of W.nodes)if(n.alive&&dist(n,player)<62)resource(b,n,t);
    for(let a of W.animals)if(a.alive&&dist(a,player)<65)wildlife(b,a,t);
    for(let tree of W.trees)if(!tree.cut&&tree.hits&&dist(tree,player)<55){
      let r=tree.r*1.10;
      put(b,'notch',model([tree.x,tree.y+.60,tree.z],[r,.55+tree.hits*.42,r],[0,tree.notch,0]),'#ffffff');
    }
    for(let f of falling){
      let q=clamp((elapsed-f.start)/1.65,0,1),angle=smooth(0,1,q)*Math.PI*.48;
      let m=G.around(f.pivot,[f.dir[2],0,-f.dir[0]],angle);
      let split=smooth(.70,1,q);
      for(let [name,part,col] of W.treeGeometry(f.id)){
        let section=clamp(Math.floor((part[13]-f.pivot[1])/4),0,4);
        let side=(section%2?1:-1)*section*.12*split;
        let shift=[f.dir[0]*section*.32*split+f.dir[2]*side,Math.sin(split*Math.PI)*.13,
          f.dir[2]*section*.32*split-f.dir[0]*side];
        put(b,name,mm(model(shift),mm(m,part)),col);
      }
    }
    for(let d of debris)if(d.ready<=elapsed&&dist(d,player)<65)fallenPiece(b,d,t);
    for(let c of chips){
      put(b,'box',model([c.x,c.y,c.z],[c.size*1.6,c.size*.65,c.size*.7],[c.spin,c.spin*.7,c.spin*.4]),c.stone?'#a9a99a':'#caa16b');
    }
    for(let s of structures)if(dist(s,player)<125&&!(ending&&s.type==='boat'&&dist(s,ending.boat)<.1))structure(b,s,t);
    let guide=ending?null:currentGuide();
    if(guide)for(let target of guide.targets){
      if(dist(target,player)>58)continue;
      let y=up(target.x,target.z),pulse=.5+.5*Math.sin(t*3+(target.x+target.z)*.3);
      let radius=target.kind==='structure'||target.kind==='shore'?2.2:target.kind==='tree'?.88:.58;
      put(b,'rainRing',model([target.x,y+.055,target.z],[radius*(1+pulse*.08),1,radius*(1+pulse*.08)]),'#ffd17a');
      let h=target.kind==='tree'?2.65:target.kind==='structure'?2.8:target.kind==='shore'?1.8:1.35;
      let size=.105+pulse*.025;
      put(b,'glow',model([target.x,y+h+Math.sin(t*2)*.12,target.z],[size,size*1.45,size]),'#ffd078');
    }
    if(ending){
      let s=escapeFrame(ending.time);
      structure(b,s.boat,t);
      for(let [actor,mira] of [[s.hero,false],[s.mira,true]]){
        Characters.draw(b,actor,{sister:mira,time:t,baseY:actor.baseY,seatAmount:actor.seatAmount,shadow:true,rain:0});
      }
      if(s.travel>1){
        let v=s.boat;
        for(let i=0;i<28;i++){
          let q=i/28,side=i%2?1:-1,[x,z]=local(v.x,v.z,v.yaw,side*(.8+q*3),2+q*12);
          let r=(1-q)*(.65+.15*Math.sin(t*3+i));
          put(b,'rainRing',model([x,.035,z],[r*.28,1,r*.68]),'#c1d9cb');
        }
      }
    }else{
      if(view!=='first')character(b,player,false,t);else firstHands(b,t);
      character(b,sister,true,t);
    }
    let hour=(9+20/60+elapsed/30)%24;
    if(hour<6||hour>18){
      let cx=Math.floor(player.x/8),cz=Math.floor(player.z/8);
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        let a=cx+i,c=cz+j,seed=W.noise(a*7+21,c*7-15);
        if(seed<.35)continue;
        let x=a*8+seed*7+Math.sin(t*1.1+a)*.7,z=c*8+W.noise(a-8,c+5)*7+Math.cos(t*.9+c)*.7;
        let y=up(x,z)+.8+seed*1.8+Math.sin(t*1.8+a+c)*.4,sz=.018+.018*(.5+.5*Math.sin(t*3+a*4+c));
        put(b,'glow',model([x,y,z],[sz,sz,sz]),'#d5e78b');
      }
    }
    if(placing&&!ending){
      let p=placement(),c=p.valid?'#b0bb76':'#b97656';
      put(b,'disc',model([p.x,p.y+.06,p.z],[placing==='boat'?2.7:1.7,1,placing==='boat'?2.7:1.7]),c);
      structure(b,{type:placing,x:p.x,y:p.y+.06,z:p.z,yaw:rotation,stage:0,crop:0},t);
    }
    return b;
  }
  function blocked(x,z,r=.3,ignore=null,from=null){
    if(W.coast(x,z)-Math.hypot(x,z)<-1||up(x,z)<.02)return true;
    const circle=(cx,cz,cr)=>{
      let d=Math.hypot(x-cx,z-cz),limit=r+cr;
      if(d>=limit)return false;
      return !from||d<=Math.hypot(from[0]-cx,from[1]-cz)+.00001;
    };
    for(let ix=Math.floor((x-r)/cellSize);ix<=Math.floor((x+r)/cellSize);ix++)
      for(let iz=Math.floor((z-r)/cellSize);iz<=Math.floor((z+r)/cellSize);iz++){
        for(let c of solidCells.get(ix+','+iz)||[]){
          if((c.kind==='node'||c.kind==='rock')&&!c.o.alive)continue;
          if(circle(c.o.x,c.o.z,c.kind==='tree'&&c.o.cut?c.r*.78:c.r))return true;
        }
      }
    for(let s of structures){
      if(Math.hypot(s.x-x,s.z-z)>5+r)continue;
      let c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
      const loc=(xx,zz)=>[c*(xx-s.x)+sn*(zz-s.z),-sn*(xx-s.x)+c*(zz-s.z)];
      const [lx,lz]=loc(x,z),old=from?loc(...from):null;
      const box=(cx,cz,hx,hz)=>{
        const sdf=(a,b)=>{let dx=Math.abs(a-cx)-hx,dz=Math.abs(b-cz)-hz;
          return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(Math.max(dx,dz),0)};
        let d=sdf(lx,lz);return d<r&&(!old||d<=sdf(...old)+.00001);
      };
      if(s.type==='home'){
        if(box(-2.12,0,.14,2.3)||box(2.12,0,.14,2.3)||box(0,2.15,2.25,.14)||
          box(-1.45,-2.15,.67,.14)||box(1.45,-2.15,.67,.14))return true;
      }else if(s.type==='tent'){
        if(box(-1.24,0,.06,1.55)||box(1.24,0,.06,1.55)||box(0,1.55,1.3,.05))return true;
      }else if(s.type==='shelter'){
        for(let a of [-1,1])for(let b of [-1,1])if(box(a*1.2,b*1.2,.08,.08))return true;
      }else if(s.type==='boat'){if(box(0,0,.95,2.25))return true}
      else if(s.type==='bench'||s.type==='farm'){if(box(0,0,1.05,.85))return true}
      else if(circle(s.x,s.z,.65))return true;
    }
    let mountedIgnore=ignore===player?mountedId:ignore?.id===mountedId?mountedId:null;
    if(ignore!==player&&!(mountedIgnore!=null&&ignore?.id===mountedIgnore)&&circle(player.x,player.z,.27))return true;
    if(ignore!==sister&&circle(sister.x,sister.z,.24))return true;
    for(let a of W.animals)if(a.alive&&a!==ignore&&a.id!==mountedIgnore&&circle(a.x,a.z,animalRadius(a)))return true;
    return false;
  }
  function moveBody(o,dx,dz,r){
    // Short steps prevent tunnelling, including on slower frames.
    let steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.20)),sx=dx/steps,sz=dz/steps;
    for(let i=0;i<steps;i++){
      if(sx&&!blocked(o.x+sx,o.z,r,o,[o.x,o.z]))o.x+=sx;
      if(sz&&!blocked(o.x,o.z+sz,r,o,[o.x,o.z]))o.z+=sz;
    }
  }
  function updateWeather(dt){
    let phases=[
      [55,0,'Fair'],[42,.48,'Rain'],[60,1,'Thunderstorm'],[55,.35,'Rain'],
      [65,0,'Fair'],[52,.78,'Heavy rain'],[85,0,'Fair']
    ],cycle=phases.reduce((a,b)=>a+b[0],0),p=elapsed%cycle,phase=phases[0];
    for(let v of phases){phase=v;if(p<v[0])break;p-=v[0]}
    let old=weatherType;
    weatherValue=mix(weatherValue,phase[1],1-Math.exp(-dt*.42));weatherType=phase[2];
    if(old!==weatherType&&weatherType==='Thunderstorm')say('The storm is getting close. Let’s find cover.');
    if(old!==weatherType&&weatherType==='Fair')say('The rain is easing. We can move on.');
    weatherName=weatherType==='Fair'?'Humid':weatherType;
    Soundscape.weather(weatherValue);
    if(weatherValue>.72){
      lightClock-=dt;if(lightClock<=0){lightning=1;lightClock=5+R()*11}
    }else lightClock=2;
    lightning=Math.max(0,lightning-dt*3.7);
  }
  function simulation(dt){
    if(Intro.active||!started||panel||dead||finished)return;
    elapsed+=dt;updateWeather(dt);
    if(gesture&&elapsed-gesture.start>=gesture.duration)gesture=null;
    talkTimer=Math.max(0,talkTimer-dt);
    if(!talkTimer)$('sisterBubble').classList.add('hidden');
    talkClock-=dt;
    if(talkClock<=0&&dist(player,sister)<6){
      let lines=weatherValue>.5?['Watch your footing. The ground is slick.','I hope we find dry ground soon.']:
        thirst<40?['We should refill our water soon.']:hunger<40?['Let’s look for some food.']:
        ['The jungle is dense here. I’m right behind you.','Keep an eye out for branches and stones.','We’ll get off this island together.'];
      say(lines[Math.floor(R()*lines.length)]);talkClock=60+R()*50;
    }
    chopTimer=Math.max(0,chopTimer-dt);
    for(let f of falling)if(!f.impact&&elapsed-f.start>1.28){
      f.impact=true;
      for(let i=0;i<18;i++){
        let x=f.pivot[0]+f.dir[0]*5+(R()-.5)*2,z=f.pivot[2]+f.dir[2]*5+(R()-.5)*2;
        chips.push({x,y:up(x,z)+.22,z,vx:(R()-.5)*3,vy:1+R()*2.5,vz:(R()-.5)*3,
          life:.5+R()*.4,spin:R()*6.28,size:.025+R()*.035});
      }
      Soundscape.effect('chop');
    }
    falling=falling.filter(f=>elapsed-f.start<1.65);
    chips=chips.filter(c=>{
      c.life-=dt;c.vy-=9.8*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.spin+=dt*7;
      return c.life>0&&c.y>up(c.x,c.z);
    });
    let fb=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    let lr=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    let mag=Math.hypot(fb,lr),run=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&stamina>3&&mag>0;
    let ridden=mount(),f=fwd(player.yaw),r=right(player.yaw),speed=ridden?(run?7.2:5.0):(run?4.8:2.35);
    player.moving=mag>0&&!ridden;player.gait=run?'run':'walk';
    if(mag){
      let dx=(f[0]*fb+r[0]*lr)/mag*speed*dt,dz=(f[2]*fb+r[2]*lr)/mag*speed*dt;
      if(ridden){
        moveBody(ridden,dx,dz,animalRadius(ridden));ridden.yaw=Math.atan2(dx,-dz);ridden.moving=true;player.x=ridden.x;player.z=ridden.z;player.yaw=ridden.yaw;
      }else moveBody(player,dx,dz,.27);
      player.phase+=dt*(run?17:11.8);
      stepClock-=dt;if(stepClock<=0){Soundscape.effect('step');stepClock=run?.29:.42}
    }
    stamina=clamp(stamina+dt*(run?(difficulty==='story'?-12:-19):(difficulty==='story'?15:12)),0,100);
    if(keys.has('Space')&&!ridden&&player.jump===0&&player.vy===0&&stamina>12){player.vy=4.2;stamina-=8}
    if(player.vy!==0||player.jump>0){
      player.vy-=9.8*dt;player.jump+=player.vy*dt;
      if(player.jump<=0){player.jump=0;player.vy=0}
    }
    // Elena aims for a position just behind the player, steering around trunks.
    let [tx,tz]=local(player.x,player.z,player.yaw,1.25,2.0),dx=tx-sister.x,dz=tz-sister.z,d=Math.hypot(dx,dz);
    sister.moving=d>.6;
    if(d>.6){
      let a=Math.atan2(dx,-dz),v=Math.min(5.4,2.7+d*.55)*dt,ok=false;
      for(let off of [0,.55,-.55,1.1,-1.1,1.7,-1.7,2.3,-2.3]){
        let q=a+off,nx=sister.x+Math.sin(q)*v,nz=sister.z-Math.cos(q)*v;
        if(!blocked(nx,nz,.24,sister,[sister.x,sister.z])){
          moveBody(sister,nx-sister.x,nz-sister.z,.24);sister.yaw=q;ok=true;break
        }
      }
      if(ok){sister.gait=v/dt>4?'run':'walk';sister.phase+=dt*(sister.gait==='run'?17:11.8)}
    }else{
      let dif=Math.atan2(Math.sin(player.yaw-sister.yaw),Math.cos(player.yaw-sister.yaw));
      sister.yaw+=dif*Math.min(1,dt*3);
    }
    for(let n of W.nodes)if(!n.alive&&elapsed>n.respawn){n.alive=true;n.mineHits=0}
    for(let r of W.rocks)if(!r.alive&&elapsed>r.respawn){r.alive=true;r.mineHits=0}
    let wildlifeDanger=0;
    for(let a of W.animals){
      if(!a.alive){if(elapsed>a.respawn)a.alive=true;continue}
      if(a===ridden){a.moving=mag>0;continue}
      let d=dist(a,player),dx=a.x-player.x,dz=a.z-player.z,angle=a.yaw,sp=0;
      if(['wolf','tiger'].includes(a.species)&&difficulty!=='story'){
        let near=Math.min(d,dist(a,sister));
        if(near<1.65)wildlifeDanger+=a.species==='tiger'?16:9;
        if(near<12){
          let victim=d<dist(a,sister)?player:sister,ax=victim.x-a.x,az=victim.z-a.z;
          angle=Math.atan2(ax,-az);sp=near>1.25?(a.species==='tiger'?2.7:2.1):0;
          if(near<1.65&&(!a.nextLunge||elapsed>=a.nextLunge)){
            a.nextLunge=elapsed+1.1;a.lungeUntil=elapsed+.32;
          }
        }
        else if(Math.sin(elapsed*.32+a.phase)>.3){angle=a.phase+Math.sin(elapsed*.18+a.phase)*2;sp=.75}
      }else if(a.tamed){
        if(d>4){angle=Math.atan2(-dx,dz);sp=Math.min(3.4,1+d*.20)}
      }else if(rideable(a)&&inv.trailFeed>0&&d<12){
        if(d>2.15){angle=Math.atan2(-dx,dz);sp=1.05}
      }else if(d<8&&d>.01){angle=Math.atan2(dx,-dz);sp=2.0*(d<3&&keys.has('KeyE')?.25:1)}
      else if(Math.sin(elapsed*.65+a.phase)>.65){angle=a.phase+Math.sin(elapsed*.23+a.phase)*2;sp=.5}
      a.moving=!!sp;
      if(sp){let x=a.x+Math.sin(angle)*sp*dt,z=a.z-Math.cos(angle)*sp*dt;
        if(a.tamed||(['wolf','tiger'].includes(a.species)&&difficulty!=='story'&&Math.min(d,dist(a,sister))<12)||Math.hypot(x-a.homeX,z-a.homeZ)<24){
          moveBody(a,x-a.x,z-a.z,animalRadius(a));a.yaw=angle;
        }
      }
    }
    animalClock-=dt;
    if(animalClock<=0){
      let a=W.animals.filter(v=>v.alive&&dist(v,player)<38).sort((a,b)=>dist(a,player)-dist(b,player))[0];
      if(a){let d=Math.max(.1,dist(a,player)),r=right(player.yaw);Soundscape.animal(d,((a.x-player.x)*r[0]+(a.z-player.z)*r[2])/d,a.species)}
      animalClock=5+R()*8;
    }
    for(let s of structures)if(s.type==='farm'&&s.crop>0&&s.crop<75)s.crop=Math.min(75,s.crop+dt*(1+weatherValue*.25)*(equipped==='trowel'?1.4:1));
    let fire=!!nearby('fire',5),shelter=covered();
    let story=difficulty==='story';
    hunger=clamp(hunger-dt*(story?.008:.075),0,100);thirst=clamp(thirst-dt*(story?.012:.12),0,100);
    warmth=clamp(warmth+dt*(fire?1.8:shelter?1.1:weatherValue>.15?-(story?.025:.30)*weatherValue:.22),0,100);
    if(hunger<8||thirst<8||warmth<10)health=clamp(health-dt*(story?.15:1.4),0,100);
    else if(hunger>65&&thirst>65&&warmth>65)health=clamp(health+dt*(story?.35:.08),0,100);
    health=clamp(health-wildlifeDanger*dt,0,100);
    if(health<=0){dead=true;setPanel('dead');return}
    selected=findTarget()||nearbyAnimal();
    if(miningHeld&&equipped==='pickaxe'&&chopTimer<=0&&selected&&
      (selected.kind==='deposit'||selected.kind==='node'&&selected.obj.type==='stone'))perform(selected);
    if(keys.has('KeyE')&&selected&&selected.kind!=='tree'&&!(selected.kind==='boat'&&selected.obj.stage>=3)){
      if(actionId!==selected.id){action=0;actionId=selected.id}
      action+=dt;
      if(action>=Math.max(.32,selected.duration)){
        let target=selected;resetAction();perform(target);
        // Repeat only after a short delay for instantaneous interactions.
        if(target.duration===0){actionId=target.id;action=-.5}
      }
    }else resetAction();
    birdClock-=dt;if(birdClock<=0){Soundscape.effect('bird');birdClock=4+R()*9}
    saveClock+=dt;if(saveClock>30){saveClock=0;save()}
  }
  function camera(){
    let y=up(player.x,player.z)+player.jump+(mount()?rideHeight():0),f=fwd(player.yaw),r=right(player.yaw),p=player.pitch;
    if(view==='front'){
      let d=fwd(player.yaw+inspectAngle),distance=inspectDistance;
      for(let i=1;i<=10;i++){
        let s=distance*i/10,x=player.x+d[0]*s,z=player.z+d[2]*s;
        if(W.trees.some(t=>!t.cut&&Math.hypot(t.x-x,t.z-z)<t.r+.22)){distance=Math.max(1.2,s-.4);break}
      }
      let x=player.x+d[0]*distance,z=player.z+d[2]*distance;
      return {eye:[x,Math.max(up(x,z)+.45,y+1.05+Math.sin(inspectPitch)*distance),z],
        target:[player.x,y+.96,player.z],fov:Math.PI*55/180};
    }
    if(view==='first'){
      let bob=player.moving?Math.sin(player.phase*2)*.022:0;
      let eye=[player.x,y+1.68+bob,player.z],target=add(eye,[f[0]*Math.cos(p),Math.sin(p),f[2]*Math.cos(p)]);
      return {eye,target,fov:Math.PI*65/180};
    }
    let back=5.7,offset=.85,ex=player.x-f[0]*back+r[0]*offset,ez=player.z-f[2]*back+r[2]*offset;
    let ey=y+1.5+.77-Math.sin(p)*4.5;
    // Pull the camera in when a trunk lies between it and the survivor.
    let factor=1;
    for(let i=1;i<=12;i++){
      let t=i/12,x=mix(player.x,ex,t),z=mix(player.z,ez,t);
      if(W.trees.some(v=>!v.cut&&Math.hypot(v.x-x,v.z-z)<v.r+.25)){factor=Math.max(.22,t-.12);break}
    }
    ex=mix(player.x,ex,factor);ez=mix(player.z,ez,factor);ey=mix(y+1.55,ey,factor);
    ey=Math.max(ey,up(ex,ez)+.45);
    let target=[player.x+f[0]*2.3,y+1.45+Math.sin(p)*3.8,player.z+f[2]*2.3];
    return {eye:[ex,ey,ez],target,fov:Math.PI*65/180};
  }
  function environment(){
    let hour=(9+20/60+elapsed/30)%24;
    let elevation=Math.sin((hour-6)/12*Math.PI);
    let daylight=clamp((elevation+.25)/1.05,0,1),night=1-daylight;
    let storm=weatherValue,sun=norm([-Math.sin((hour-12)/12*Math.PI)*.9,Math.max(.08,elevation*.88),-.48]);
    let golden=(1-smooth(.08,.60,Math.max(0,elevation)))*daylight;
    let fog=[mix(.16,.69,daylight),mix(.23,.78,daylight),mix(.30,.67,daylight)];
    fog=fog.map((v,i)=>mix(v,[.94,.61,.36][i],golden*.68));
    fog=fog.map((v,i)=>mix(v,[.47,.55,.52][i],storm*.48)+lightning*.17);
    let ambient=[.35,.40,.34].map((v,i)=>mix([.15,.20,.27][i],v,daylight)*(1-storm*.12)+lightning*.1);
    let light=[.69,.62,.46].map((v,i)=>mix(mix([.14,.17,.25][i],v,daylight),[.90,.53,.29][i],golden)*(1-storm*.55)+lightning*.42);
    let fire=structures.filter(s=>s.type==='fire').sort((a,b)=>dist(a,player)-dist(b,player))[0];
    return {hour,night,storm,fog,sun,ambient,light,fogNear:22-storm*8,fogFar:112-storm*39,
      point:fire?[fire.x,fire.y+1.1,fire.z]:[0,-100,0],pointPower:fire?2.5+Math.sin(elapsed*13)*.35:0};
  }
  function weatherScreen(env,t){
    let c=$('weatherFX'),w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
    let ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(env.storm>.04){
      ctx.lineWidth=1;ctx.strokeStyle='rgba(212,232,225,'+(.10+env.storm*.27)+')';ctx.beginPath();
      for(let i=0;i<Math.floor(65*env.storm);i++){
        let x=((i*127.13+t*(80+i%5*8))%(w+100))-50;
        let y=((i*73.71+t*(490+i%7*24))%(h+80))-40,l=11+i%9;
        ctx.moveTo(x,y);ctx.lineTo(x-3.5,y+l);
      }ctx.stroke();
    }
    let g=ctx.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.25,w*.5,h*.5,Math.max(w,h)*.72);
    g.addColorStop(0,'rgba(18,29,19,0)');g.addColorStop(1,'rgba(12,25,19,'+(.16+env.storm*.12)+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    if(lightning>0&&!ending){ctx.fillStyle='rgba(222,235,240,'+lightning*.32+')';ctx.fillRect(0,0,w,h)}
  }
  let mapBase=null;
  function makeMap(){
    let c=document.createElement('canvas'),n=320;c.width=c.height=n;let ctx=c.getContext('2d'),im=ctx.createImageData(n,n),heights=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]=up((i/n-.5)*238,(j/n-.5)*238);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let x=(i/n-.5)*238,z=(j/n-.5)*238,h=heights[j*n+i],edge=W.coast(x,z)-Math.hypot(x,z);
      let left=heights[j*n+Math.max(0,i-1)],right=heights[j*n+Math.min(n-1,i+1)];
      let north=heights[Math.max(0,j-1)*n+i],south=heights[Math.min(n-1,j+1)*n+i];
      let shade=clamp(1+(left-right+north-south)*.105,.69,1.23);
      let grain=((Math.imul(i+23,374761393)^Math.imul(j+17,668265263))>>>0)%101/100;
      let col=h<0?[48,92,101]:edge<8?[181,158,106]:[68+h*1.5,100+h*1.7,58+h*.9];
      let contour=h>1&&Math.floor(h/1.6)!==Math.floor(left/1.6)||h>1&&Math.floor(h/1.6)!==Math.floor(north/1.6);
      let coast=h>0&&(left<=0||north<=0),light=shade*(.96+grain*.08)*(contour?.83:1);
      if(coast){col=[200,180,124];light=1}
      let k=(j*n+i)*4;for(let v=0;v<3;v++)im.data[k+v]=clamp(col[v]*light,0,255);im.data[k+3]=255;
    }
    ctx.putImageData(im,0,0);return c;
  }
  function drawMap(canvas,large=false){
    if(!canvas)return;if(!mapBase)mapBase=makeMap();
    let ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,sc=w/(large?238:76);
    let ox=large?0:player.x,oz=large?0:player.z,px=x=>w/2+(x-ox)*sc,pz=z=>h/2+(z-oz)*sc;
    ctx.clearRect(0,0,w,h);ctx.save();
    if(!large){ctx.beginPath();ctx.arc(w/2,h/2,w/2,0,Math.PI*2);ctx.clip()}
    ctx.fillStyle='#305c65';ctx.fillRect(0,0,w,h);
    ctx.drawImage(mapBase,px(-119),pz(-119),238*sc,238*sc);
    ctx.fillStyle='#477c80';ctx.beginPath();ctx.ellipse(px(W.pond[0]),pz(W.pond[1]),8.5*sc,6.8*sc,0,0,Math.PI*2);ctx.fill();
    if(large){
      ctx.strokeStyle='#e2dbab22';ctx.lineWidth=1;
      for(let k=1;k<12;k++){let p=w*k/12;ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,h);ctx.moveTo(0,p);ctx.lineTo(w,p);ctx.stroke()}
      ctx.fillStyle='#eadcb3';ctx.font='11px Segoe UI, sans-serif';ctx.fillText('20 m',12,h-15);
      ctx.fillRect(12,h-10,20*sc,2);
    }
    for(let s of structures){ctx.fillStyle='#f3e0a5';let size=large?6:3;ctx.fillRect(px(s.x)-size/2,pz(s.z)-size/2,size,size)}
    let guide=currentGuide();
    if(guide)for(let m of guide.targets){
      ctx.fillStyle='#ffcf73';ctx.strokeStyle='#4a3821';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(px(m.x),pz(m.z),large?4:3,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='#b6dfac';ctx.beginPath();ctx.arc(px(sister.x),pz(sister.z),large?4:3,0,6.283);ctx.fill();
    ctx.save();ctx.translate(px(player.x),pz(player.z));ctx.rotate(player.yaw);
    ctx.fillStyle='#f5cf74';ctx.strokeStyle='#283e2d';ctx.lineWidth=1.5;let a=large?9:6;
    ctx.beginPath();ctx.moveTo(0,-a);ctx.lineTo(a*.68,a*.75);ctx.lineTo(0,a*.38);ctx.lineTo(-a*.68,a*.75);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.restore();
    if(large){ctx.fillStyle='#f5e4b5';ctx.font='bold 13px Segoe UI, sans-serif';ctx.fillText('N',w/2-5,17)}
    else{ctx.strokeStyle='#ead8a988';ctx.lineWidth=1;for(let j=0;j<24;j++){
      let a=j*Math.PI/12,r=w/2-2;ctx.beginPath();ctx.moveTo(w/2+Math.sin(a)*r,h/2+Math.cos(a)*r);
      ctx.lineTo(w/2+Math.sin(a)*(r-(j%6===0?6:3)),h/2+Math.cos(a)*(r-(j%6===0?6:3)));ctx.stroke();
    }}
  }
  const vitalSpec=[['Health','#d57d65','heart'],['Hunger','#d5a65e','food'],['Thirst','#7ebcc2','water'],['Warmth','#b6a0ca','warm'],['Stamina','#a2ba72','energy']];
  $('vitalRows').innerHTML=vitalSpec.map(([n,c,ic],i)=>'<div class="vital"><span class="vitalName">'+icon(ic)+n+'</span><div class="vitalTrack"><i id="vbar'+i+'" style="background:'+c+'"></i></div><small id="vnum'+i+'"></small></div>').join('');
  function updateUI(env){
    [health,hunger,thirst,warmth,stamina].forEach((v,i)=>{$('vbar'+i).style.width=v+'%';$('vnum'+i).textContent=Math.round(v)});
    $('weatherName').textContent=weatherType==='Fair'?'Humid · Fair':weatherName;
    let total=9*60+20+Math.floor(elapsed*2),day=1+Math.floor(total/1440),hour=Math.floor(total/60)%24,minute=total%60;
    $('clockText').textContent='Day '+day+' · '+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
    let headings=['N','NE','E','SE','S','SW','W','NW'],idx=((Math.round(player.yaw/(Math.PI/4))%8)+8)%8;
    $('heading').textContent=headings[idx];$('compassLeft').textContent=headings[(idx+7)%8];$('compassRight').textContent=headings[(idx+1)%8];
    $('sisterStatus').textContent=dist(player,sister)>8?'Catching up':sister.moving?'Following':'Nearby';
    $('toolLabel').textContent=mount()?'Riding '+mount().species:equipped?defs[equipped][0]:'No tool equipped';
    $('toolKey').textContent=mount()?'E':'G';
    let signature=JSON.stringify([hotIndex,hotSlots.map(k=>k?inv[k]:0),hotSlots]);
    if(signature!==hotSignature){
      hotSignature=signature;
      $('hotbar').innerHTML=hotSlots.map((k,i)=>'<button class="hotSlot '+(i===hotIndex?'active ':'')+(!k||!inv[k]?'vacant':'')+'" data-slot="'+i+'" title="'+(k&&inv[k]?defs[k][0]:'Empty slot')+'"><kbd>'+(i+1)+'</kbd>'+(k&&inv[k]?ItemArt.svg(k)+'<b>'+inv[k]+'</b>':'')+'</button>').join('');
    }
    $('hotbar').setAttribute('aria-label',heldItem()?'Held item · '+defs[heldItem()][0]+' · F to use food':'No item held');
    let boat=structures.find(s=>s.type==='boat'),fire=structures.some(s=>s.type==='fire'),shelter=structures.some(s=>coverTypes.includes(s.type));
    let title,desc;
    if(finished){title='Expedition complete';desc='You and Elena escaped the island.'}
    else if((shelter||boat)&&!toolsReady()){title='Prepare field tools';desc='Build a workbench and craft a woodcutting axe and mining pick before leaving.'}
    else if(boat){title=boat.stage===3?'Leave the island':'Assemble the boat';desc=boat.stage===3?'Press E at the boat to escape with Elena.':'Hold E at the boat to complete the construction stages.'}
    else if(!fire){title='Secure your first camp';desc='Gather 3 stones and 3 branches, then build a campfire.'}
    else if(!shelter){title='Find shelter';desc='Gather leaves and branches. Craft rope from fiber to build a shelter.'}
    else{title='Escape the island';desc='Collect logs, branches, leaves and rope. Build a boat near the shore.'}
    let guide=currentGuide();
    $('modeBadge').textContent=difficulty==='story'?'Story mode':'Normal mode';
    $('storyGuide').hidden=!guide;
    if(guide){
      let goal=guide.goal;title=goal.title;desc=goal.desc;
      $('storyChecklist').innerHTML=Object.entries(goal.requirements).map(([k,n])=>
        '<div class="storyCheck '+(inv[k]>=n?'complete':'')+'"><span>'+(inv[k]>=n?'✓':'◇')+' '+defs[k][0]+'</span><b>'+Math.min(inv[k],n)+' / '+n+'</b></div>').join('');
      let target=guide.targets[0],direction=$('storyArrow');
      if(target){
        let angle=Math.atan2(target.x-player.x,-(target.z-player.z))-player.yaw;
        direction.style.transform='rotate('+angle+'rad)';
        let name=target.kind==='tree'?'Tree for logs':target.kind==='shore'?'Shoreline':target.kind==='structure'?
          (target.type==='bench'?'Crafting workbench':'Escape boat'):defs[target.type][0];
        $('storyWaypoint').textContent=name+' · '+Math.round(dist(target,player))+' m';
        direction.style.display='inline-block';
      }else{
        direction.style.display='none';
        $('storyWaypoint').textContent=goal.step===4?'Expedition complete':
          Object.keys(goal.needs).length?'Supplies will regrow over time.':'Open the indicated menu to continue.';
      }
    }
    $('objectiveTitle').textContent=title;$('objectiveText').textContent=desc;
    let step=finished?4:boat?3:fire?2:1,progress=finished?1:boat?(boat.stage/3):fire?(shelter?1:.5):Math.min(1,(Math.min(inv.stone,3)+Math.min(inv.branch,3))/6);
    if(guide){step=guide.goal.step;progress=finished?1:step===4?.9:step===3?(boat?.stage?(.5+boat.stage/12):.5):step===2?.25:0}
    $('objectiveIndex').textContent=String(step).padStart(2,'0')+' / 04';
    $('objectiveProgress').style.width=progress*100+'%';
    drawMap($('minimap'));
    let t=selected;
    $('interaction').classList.toggle('hidden',!t||!!panel||view==='front');
    if(t){
      let dismantle=['fire','shelter','farm','bench'].includes(t.kind);
      $('interactionKey').textContent=placing?'RMB':['tree','node','deposit','debris','water'].includes(t.kind)||(t.kind==='boat'&&t.obj.stage>=3)?'LMB':'E';
      $('interactionText').textContent=placing?(placement().valid?t.name:'Invalid placement'):
        t.name+(t.kind==='deposit'&&equipped==='pickaxe'?' · Hold LMB or E':t.kind==='boat'&&t.obj.stage>=3?' · Click or press E':dismantle?' · LMB dismantle':t.duration>0?' · Hold':'');
      $('actionProgress').style.width=(t.kind==='tree'?(t.obj.hits||0)/(t.obj.required||3)*100:
        (t.kind==='deposit'||t.kind==='node'&&t.obj.deposit)?(t.obj.mineHits||0)/3*100:t.duration>0&&actionId===t.id?clamp(action/t.duration,0,1)*100:0)+'%';
      if($('interaction').dataset)$('interaction').dataset.kind=t.kind;
    }
    let reticle=$('crosshair');
    reticle.style.opacity=view==='front'?0:1;
    if(reticle.dataset)reticle.dataset.mode=placing?(placement().valid?'valid':'invalid'):
      t&&['tree','node','deposit','debris','water','fire','shelter','farm','bench','boat'].includes(t.kind)?'active':'idle';
  }
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#soundButton'))activate()},true);
  // Restore the last expedition when one exists on this device.
  let restored=load();
  openStory(restored);
  updateSound();
  let last=performance.now(),uiAccum=1,visTime=0;
  function frame(now){
    let dt=clamp((now-last)/1000,0,.06);last=now;visTime+=dt;
    if(Intro.active){Intro.tick(dt);requestAnimationFrame(frame);return}
    if(ending)tickEscape(dt);
    dialogueFacing=mix(dialogueFacing,panel==='dialogue'?1:talkTimer>0?.45:0,1-Math.exp(-dt*5));
    simulation(dt);
    if(!started)selected=findTarget()||nearbyAnimal();
    let env=environment(),cam=ending?escapeCamera():camera();
    if(ending){
      env.storm=0;env.fogFar=175;env.pointPower=0;
      env.sun=norm([-.55,.42,-.72]);env.fog=[.76,.73,.59];
      env.ambient=[.38,.43,.36];env.light=[.80,.64,.43];
    }
    renderer.render(cam,env,dynamicScene(visTime),visTime);
    weatherScreen(env,visTime);
    uiAccum+=dt;if(uiAccum>.12&&!ending){uiAccum=0;updateUI(env)}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
