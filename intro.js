/* Illustrated, locally rendered opening chapters for Canopy. */
(() => {
  'use strict';
  const chapters=[
    {label:'The voyage',title:'Beyond the charts',text:'You and your sister Elena set out aboard a small survey boat to explore the remote island highlands.',scene:'voyage'},
    {label:'The storm',title:'The sea turns',text:'A sudden storm drives the boat toward the cliffs. The engine falls silent, and the waves carry you into the dark.',scene:'storm'},
    {label:'The shoreline',title:'Cast ashore',text:'At dawn, you both wake on a jungle beach. The boat is wrecked, the radio is gone, and the island stretches into the mountains.',scene:'shore'},
    {label:'The mission',title:'Build a boat. Escape together.',text:'Gather materials, find food and shelter, and build a new boat near the shore. Once it is ready, sail away with Elena to complete the expedition.',scene:'mission'}
  ];
  const starts=[0,9,21,30],duration=30;
  const lines=[
    {at:1.4,end:5.1,role:'hero',text:'Those are the highlands, Elena. We made it.'},
    {at:5.8,end:8.8,role:'mira',text:'The cliffs are closer than the chart says.'},
    {at:12.3,end:15.8,role:'mira',text:'The engine is gone! Hold on!'},
    {at:16.4,end:19.5,role:'hero',text:'Elena, hold tight!'},
    {at:22.4,end:26.5,role:'mira',text:'We’re alive. We can build another boat.'},
    {at:27.1,end:29.8,role:'hero',text:'Then let’s get home.'}
  ];
  for(let c of lines)window.Soundscape?.registerLine(c.role,c.text);
  function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
  const defs=`<defs>
    <linearGradient id="iSky" x2="0" y2="1"><stop stop-color="#315b60"/><stop offset=".58" stop-color="#90aaa0"/><stop offset="1" stop-color="#e3c18a"/></linearGradient>
    <linearGradient id="iStorm" x2="0" y2="1"><stop stop-color="#172c3b"/><stop offset=".6" stop-color="#42626b"/><stop offset="1" stop-color="#80918a"/></linearGradient>
    <linearGradient id="iDawn" x2="0" y2="1"><stop stop-color="#385968"/><stop offset=".54" stop-color="#b3ad91"/><stop offset="1" stop-color="#e7bb79"/></linearGradient>
    <linearGradient id="iSea" x2=".2" y2="1"><stop stop-color="#789994"/><stop offset=".42" stop-color="#397777"/><stop offset="1" stop-color="#173e49"/></linearGradient>
    <linearGradient id="iRough" x2=".1" y2="1"><stop stop-color="#57747a"/><stop offset=".4" stop-color="#294c5b"/><stop offset="1" stop-color="#142d40"/></linearGradient>
    <linearGradient id="iSand" x2=".3" y2="1"><stop stop-color="#c6aa75"/><stop offset=".55" stop-color="#a68c61"/><stop offset="1" stop-color="#715e46"/></linearGradient>
    <linearGradient id="iRock" x2=".8" y2="1"><stop stop-color="#748577"/><stop offset=".48" stop-color="#405e53"/><stop offset="1" stop-color="#233d38"/></linearGradient>
    <radialGradient id="iSun"><stop stop-color="#fff1c1" stop-opacity=".92"/><stop offset=".22" stop-color="#f9d994" stop-opacity=".65"/><stop offset="1" stop-color="#f3b86c" stop-opacity="0"/></radialGradient>
    <linearGradient id="iShade" x2="0" y2="1"><stop stop-color="#102722" stop-opacity="0"/><stop offset="1" stop-color="#101e1b" stop-opacity=".8"/></linearGradient>
    <filter id="iGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/></filter>
    <g id="iPalm">
      <path d="M-7 0 Q-1-78 17-143 L24-144 Q8-75 5 0Z" fill="#3f4736"/>
      <path d="M-3-9 6-12 M0-29 8-32 M3-49 11-52 M7-71 15-73 M12-96 20-98" stroke="#727251" stroke-width="2" opacity=".6"/>
      <g fill="#294b3c">
        <path d="M20-143 Q-32-184-78-148 Q-33-155 15-136Z"/>
        <path d="M20-143 Q-30-150-61-108 Q-19-132 19-136Z"/>
        <path d="M20-143 Q-1-188-41-192 Q-4-170 19-139Z"/>
        <path d="M20-143 Q43-184 84-176 Q49-166 25-139Z"/>
        <path d="M20-143 Q68-167 104-140 Q59-148 23-136Z"/>
        <path d="M20-143 Q60-143 73-100 Q44-128 21-137Z"/>
        <path d="M20-143 Q14-161 1-168 Q7-146 19-137Z"/>
      </g>
      <g fill="none" stroke="#63734c" stroke-width="1.4" opacity=".75">
        <path d="M19-141 Q-29-163-73-149 M19-141 Q-21-145-57-111 M19-143 Q-3-169-37-188 M22-141 Q50-169 80-174 M22-141 Q61-155 99-141 M22-140 Q51-137 70-104"/>
      </g>
    </g>
    <g id="iBoat">
      <path d="M-167 0 Q-145 42-104 52 L99 52 Q145 41 173-2 Q87 15-167 0Z" fill="#29393b" stroke="#182b30" stroke-width="3"/>
      <path d="M-157 10 Q-52 27 154 10 L146 22 Q18 41-143 24Z" fill="#a77b4d"/>
      <path d="M-137 34 Q-25 49 131 34" fill="none" stroke="#58706c" stroke-width="3"/>
      <path d="M-158-1 Q-26 12 169-2 L151 6 Q-4 21-157 7Z" fill="#c0a071"/>
      <path d="M-67-5-58-49 40-49 54 2Z" fill="#c5c4a5" stroke="#36494a" stroke-width="3"/>
      <path d="M-63-49 43-49 52-42-66-42Z" fill="#52645e"/>
      <path d="M-52-36-29-36-29-15-55-15ZM-21-36 3-36 5-15-21-15ZM12-36 33-36 39-15 13-15Z" fill="#365563" stroke="#72847b" stroke-width="2"/>
      <path d="M-17-50-17-117 M-42-83 12-83 M-17-110-115-3 M-17-110 117 2" stroke="#394b49" stroke-width="3" fill="none"/>
      <path d="M-14-113 Q5-119 23-109 L-14-101Z" fill="#b88c58"/>
      <path d="M-139-4-139-18-77-12 M61-4 135-12 145-20 M-126-4-126-17 M-100-4-100-15 M90-3 90-10 M119-4 119-13" fill="none" stroke="#a3ab91" stroke-width="2.5"/>
      <path d="M-108 0-94-15-76-12-70 2" fill="#776b53"/>
    </g>
    <g id="iHero">
      <path d="M-12 3 Q-14-20-10-43 L-3-46 2-17 5 2Z" fill="#403b33"/>
      <path d="M4-42 15-43 19-15 26 3 17 5 8-12Z" fill="#51483a"/>
      <path d="M-15 0-4 0 1 5-16 6Z M16 1 25 0 31 5 17 6Z" fill="#332e28"/>
      <path d="M-13-44 Q-22-58-16-75 L-7-82 9-81 18-73 15-46 9-40Z" fill="#d1c8a8"/>
      <path d="M-13-76-3-82 2-71 8-81 15-76 13-48-12-43Z" fill="#596444"/>
      <path d="M-16-74-22-60-22-47-18-44-15-50-13-64Z M14-74 21-63 24-48 20-45 16-60 12-66Z" fill="#bb8663"/>
      <path d="M-11-75 11-46" stroke="#79593c" stroke-width="4"/>
      <path d="M-6-83-7-92 6-95 10-85 6-79Z" fill="#b98465"/>
      <path d="M-9-96 Q-10-108 1-109 Q13-110 13-97 L16-92 10-88 2-86-6-90Z" fill="#c29370"/>
      <path d="M-10-96 Q-17-104-8-111 Q0-118 10-110 L15-107 9-102 0-104-5-96Z" fill="#39312a"/>
      <path d="M5-98 10-98" stroke="#47362b" stroke-width="2"/>
      <path d="M-15-74 Q-24-72-24-57 L-20-46-15-47Z" fill="#69553b"/>
    </g>
    <g id="iElena">
      <path d="M-11 3-10-20-8-42 1-44 2-17 0 3Z M4-44 15-42 18-18 23 3 15 5 8-15Z" fill="#4b4337"/>
      <path d="M-14 0-2 0 3 5-15 6Z M15 1 23 0 29 5 16 6Z" fill="#322b25"/>
      <path d="M-13-44 Q-16-59-12-74 L-4-80 9-80 15-74 13-45 7-41Z" fill="#526f58"/>
      <path d="M-12-73-19-60-21-45-17-43-13-57-9-64Z M12-73 19-63 24-50 21-45 15-57 10-64Z" fill="#c79270"/>
      <path d="M-11-73 10-46" stroke="#8a6546" stroke-width="3.5"/>
      <path d="M-5-79-5-89 7-91 9-81 4-77Z" fill="#bf8968"/>
      <path d="M-8-98 Q-6-108 4-107 Q12-105 12-97 L15-92 9-88 1-87-5-91Z" fill="#ce9976"/>
      <path d="M-9-96 Q-16-109-4-113 Q6-117 12-106 L5-103-3-99-5-87-13-70-17-63 Q-12-82-13-94Z" fill="#443029"/>
      <path d="M-8-101 Q-14-88-15-72 L-22-62" fill="none" stroke="#654333" stroke-width="2"/>
      <path d="M5-98 10-98" stroke="#553b2d" stroke-width="1.6"/>
    </g>
  </defs>`;
  function clouds(storm){
    let r=rng(73),out='';
    for(let i=0;i<19;i++){
      let x=r()*1560-60,y=35+r()*235,w=65+r()*190,h=12+r()*33;
      out+=`<path d="M${x-w} ${y} Q${x-w*.72} ${y-h*.7} ${x-w*.41} ${y-h*.60} Q${x-w*.13} ${y-h*1.8} ${x+w*.2} ${y-h*.8} Q${x+w*.58} ${y-h*.7} ${x+w} ${y} Q${x+w*.18} ${y+h*.52} ${x-w} ${y}Z" fill="${storm?(i%2?'#263c49':'#344d58'):(i%2?'#d1c5a2':'#a8b3a2')}" opacity="${storm?.66:.30}"/>`;
    }
    return `<g class="introClouds">${out}</g>`;
  }
  function mountains(dawn=false){
    let out=`<path d="M0 375 0 318 71 298 128 278 185 299 251 260 299 250 345 204 381 227 416 189 457 206 505 170 540 195 584 217 629 183 666 201 713 163 750 180 787 219 832 207 878 247 924 227 971 248 1038 227 1092 256 1140 241 1214 274 1296 251 1375 286 1440 275 1440 375Z" fill="${dawn?'#71877a':'#79948b'}"/>`;
    out+=`<path d="M0 382 0 351 96 328 158 339 231 302 304 313 357 271 398 281 449 234 478 244 514 212 549 249 572 242 611 271 660 239 696 217 719 230 746 207 786 254 813 247 859 283 901 258 950 289 1008 277 1060 303 1125 277 1206 315 1271 301 1367 329 1440 317 1440 382Z" fill="url(#iRock)"/>`;
    out+=`<g fill="#9a9b78" opacity=".23"><path d="m449 234 29 10 36-32-15 54-47 40-45 14Z"/><path d="m746 207 40 47 27-7 26 28-48-14-24-20Z"/><path d="m357 271 41 10-25 24-57 15Z"/></g>`;
    return out;
  }
  function sea(storm){
    let r=rng(storm?56:91),lines='';
    for(let i=0;i<190;i++){
      let y=360+r()*440,x=r()*1500-30,w=8+r()*(y-300)*.26;
      lines+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(w*.5).toFixed(1)} ${(-2-r()*5).toFixed(1)} ${w.toFixed(1)} 0" stroke="${i%4===0?'#c4c6a3':'#95b5a6'}" stroke-width="${(.7+r()*1.8).toFixed(1)}" opacity="${(.12+r()*.29).toFixed(2)}"/>`;
    }
    return `<path d="M0 356 Q360 349 720 356 T1440 356 V800 H0Z" fill="url(#${storm?'iRough':'iSea'})"/>
      <g fill="none" class="introWater">${lines}</g>`;
  }
  function jungle(){
    let r=rng(614),out='';
    for(let i=0;i<64;i++){
      let x=-25+i*24,y=326+r()*33,s=.23+r()*.39;
      out+=`<use href="#iPalm" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})" opacity=".8"/>`;
    }
    return out;
  }
  function rain(){
    let r=rng(87),out='';
    for(let i=0;i<110;i++){
      let x=r()*1500,y=r()*800;
      out+=`<path d="m${x.toFixed(1)} ${y.toFixed(1)} -9 25" opacity="${(.12+r()*.25).toFixed(2)}"/>`;
    }
    return `<g class="introRain" stroke="#bbd2cb" stroke-width="1.5">${out}</g>`;
  }
  function shore(){
    let r=rng(27),sand='';
    for(let i=0;i<110;i++){
      let x=r()*1440,y=475+r()*325;
      sand+=`<path d="m${x.toFixed(1)} ${y.toFixed(1)}  ${(2+r()*10).toFixed(1)} -2" stroke="#6e6049" opacity=".28" stroke-width="1.5"/>`;
    }
    return `<path d="M0 447 Q245 412 471 432 T945 457 Q1150 461 1440 416 V800 H0Z" fill="url(#iSand)"/>
      <path d="M0 438 Q240 406 471 424 T945 449 Q1150 453 1440 410" fill="none" stroke="#d3d4ad" stroke-width="8" opacity=".72"/>
      ${sand}`;
  }
  function foliage(){
    return `<g opacity=".98">
      <use href="#iPalm" transform="translate(52 501) scale(2.2)"/>
      <use href="#iPalm" transform="translate(1420 500) scale(-2.6 2.6)"/>
      <use href="#iPalm" transform="translate(1335 455) scale(1.45)"/>
      <path d="M0 534 Q65 450 129 482 Q165 439 212 475 L244 529 0 630Z M1440 513 Q1377 439 1317 476 Q1262 450 1228 498 L1184 550 1440 620Z" fill="#294a39"/>
      <path d="M0 574 Q88 488 178 522 L235 571 0 662Z M1440 560 Q1350 490 1289 526 L1213 574 1440 660Z" fill="#203e32"/>
    </g>`;
  }
  function art(scene){
    let storm=scene==='storm',dawn=scene==='shore'||scene==='mission';
    let base=`<rect width="1440" height="800" fill="url(#${storm?'iStorm':dawn?'iDawn':'iSky'})"/>`;
    if(!storm)base+=`<circle cx="${dawn?1005:1010}" cy="230" r="172" fill="url(#iSun)"/><circle cx="${dawn?1005:1010}" cy="230" r="24" fill="#f9db9f" opacity=".82"/>`;
    base+=clouds(storm);
    if(!dawn)base+=mountains();
    else base+=mountains(true)+jungle();
    base+=sea(storm);
    if(scene==='voyage'){
      base+=`<g class="introVoyage">
        <g transform="translate(660 482) scale(1.15)"><g class="introShip"><use href="#iBoat"/></g></g>
        <path d="M418 543 Q537 530 661 545 T918 540" fill="none" stroke="#b0c4af" stroke-width="5" opacity=".55"/>
        </g>`;
    }else if(storm){
      base+=`<path d="m1104 62-51 100 32-8-54 99 79-116-30 5 42-79" fill="#d9dfbd" opacity=".76"/>
        <path d="M1105 386 1140 330 1161 311 1189 261 1210 274 1250 227 1290 242 1326 204 1381 225 1440 183 V465 L1292 444 1190 424Z" fill="url(#iRock)"/>
        <path d="m1190 262 20 12 40-47-14 49-58 72-39 30Z M1326 205l55 20 59-42-55 68-48 35Z" fill="#708174" opacity=".55"/>
        <g transform="translate(710 474) rotate(-11) scale(1.25)"><g class="introStormDrift"><g class="introShip stormShip"><use href="#iBoat"/></g></g></g>
        <g class="introImpact" fill="none" stroke="#d8dfc5" stroke-linecap="round">
          <path d="M1095 435q-32-38-65-36m69 37q12-49 39-61m-36 64q45-23 68-16m-74 15q-35-15-59 2" stroke-width="6"/>
          <path d="M1081 418l-17-28m53 26 18-36m-6 57 29-9" stroke-width="3"/>
        </g>
        <path d="M0 522 Q88 484 167 515 T330 518 Q418 479 510 520 T691 519 Q777 479 875 520 T1064 515 Q1178 476 1267 515 T1440 512 V571 H0Z" fill="#345662" stroke="#819996" stroke-width="4"/>
        ${rain()}`;
    }else{
      base+=shore();
      if(scene==='shore'){
        base+=`<g transform="translate(1010 462) rotate(12) scale(.58)" opacity=".92"><use href="#iBoat"/><path d="M-156 32 45-34" stroke="#332d24" stroke-width="7"/></g>
          <path d="M720 533 Q735 494 728 464" stroke="#79664b" stroke-width="5" fill="none"/>
        <g class="introWalkers"><g transform="translate(530 544) scale(1.05)"><use href="#iHero"/></g>
          <g transform="translate(586 547) scale(.99)"><use href="#iElena"/></g></g>`;
      }else{
        base+=`<path d="M0 598 Q216 532 399 525 Q511 518 645 565 L746 630 0 708Z" fill="#6d674a"/>
          <g transform="translate(430 552) scale(1.42)"><use href="#iHero"/></g>
          <g transform="translate(499 558) scale(1.34)"><use href="#iElena"/></g>
          <g transform="translate(1015 458) scale(.47)" opacity=".77"><use href="#iBoat"/></g>`;
      }
      base+=foliage();
    }
    return `<svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}<g class="introCamera">${base}</g>
      ${storm?'<rect class="introLightning" width="1440" height="800" fill="#e1e9d5"/>':''}
      <rect width="1440" height="800" fill="url(#iShade)" opacity=".48"/>
      <rect width="1440" height="800" filter="url(#iGrain)" opacity=".075" style="mix-blend-mode:soft-light;pointer-events:none"/>
    </svg>`;
  }
  let page=0,active=false,resuming=false,callback=null,position=0,playing=false;
  let sound=true,dialogue=true,lastCue=-1,startedOnce=false,voiceActive=false,voiceGeneration=0,audioReady=false;
  let mode='normal',onModeChange=null;
  const $=id=>document.getElementById(id);
  function cancelVoice(){
    voiceGeneration++;
    if(voiceActive)window.Soundscape?.stopDialogue();
    voiceActive=false;
  }
  function cueAt(t){return lines.findIndex(c=>t>=c.at&&t<c.end)}
  function speakCue(i){
    if(i<0||!sound||!dialogue||!window.Soundscape)return;
    if(window.Soundscape&&!window.Soundscape.voiceEnabled)return;
    let c=lines[i];if(c.end-position<1.4)return;
    try{
      cancelVoice();let generation=voiceGeneration;
      voiceActive=window.Soundscape.playSceneLine(c.text,c.role,()=>{if(generation===voiceGeneration)voiceActive=false});
    }catch(e){voiceActive=false}
  }
  function shotAt(t){return t>=duration?3:t>=starts[2]?2:t>=starts[1]?1:0}
  function format(t){let s=Math.floor(Math.max(0,t));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
  function paint(){
    let c=chapters[page],offset=position-starts[page],length=page===3?1:starts[page+1]-starts[page];
    $('introArt').style.cssText='--shot-delay:-'+Math.max(0,offset)+'s;--shot-duration:'+length+'s';
    $('introArt').setAttribute('data-scene',c.scene);
    $('introArt').innerHTML=art(c.scene);
    $('introChapter').textContent='CHAPTER '+String(page+1).padStart(2,'0')+' / 04 · '+c.label.toUpperCase();
    $('introTitle').textContent=c.title;$('introText').textContent=c.text;
    $('introSteps').style.display=page===3?'flex':'none';
    for(let i=0;i<4;i++){
      let dot=$('introDot'+i);dot.classList.toggle('current',i===page);
      dot.setAttribute('aria-current',i===page?'step':'false');
    }
    controls();
  }
  function controls(){
    $('intro').setAttribute('data-playing',String(playing));
    $('introNext').textContent=page===3?(resuming?'Continue expedition':'Start expedition'):
      playing?'Pause':startedOnce?'Resume':'Play opening ▶';
    $('introBack').textContent='↺ Replay';
    $('introSkip').style.display=page===3?'none':'';
    $('introSound').textContent=sound?(startedOnce&&!audioReady?'Sound unavailable':'Sound on'):'Sound off';
    $('introAuto').textContent=dialogue?'Dialogue on':'Dialogue off';
    $('introAuto').setAttribute('aria-pressed',String(dialogue));
    $('introSeek').value=String(position);
    $('introTime').textContent=format(position)+' / '+format(duration);
    let i=playing?cueAt(position):-1,c=i>=0?lines[i]:null;
    $('introDialogue').style.display=c?'block':'none';
    $('introDialogue').textContent=c?(c.role==='hero'?'YOU':'ELENA')+'  ·  '+c.text:'';
    $('introText').style.display=playing?'none':'';
    $('introModes').style.display=page===3?'flex':'none';
    $('introNormal').setAttribute('aria-pressed',String(mode==='normal'));
    $('introStory').setAttribute('aria-pressed',String(mode==='story'));
  }
  function stopPlayback(){CinemaAudio.stop();cancelVoice();playing=false}
  function begin(){
    if(position>=duration)return;
    playing=true;startedOnce=true;CinemaAudio.mute(!sound);
    audioReady=CinemaAudio.play(position);lastCue=-1;
    paint();updateCue();
  }
  function updateCue(){
    let i=playing?cueAt(position):-1;
    if(i!==lastCue){cancelVoice();lastCue=i;if(i>=0)speakCue(i);controls()}
  }
  function pause(){stopPlayback();paint()}
  function seek(t,continuePlaying=playing){
    stopPlayback();position=Math.max(0,Math.min(duration,t));page=shotAt(position);lastCue=-1;
    if(continuePlaying&&position<duration){begin();return}
    paint();
  }
  function primary(){
    if(page===3){
      stopPlayback();active=false;$('intro').classList.add('hidden');
      let done=callback;callback=null;if(done)done();return;
    }
    if(playing)pause();else begin();
  }
  function open(options={}){
    stopPlayback();active=true;resuming=!!options.resume;callback=options.onFinish||null;
    mode=options.mode==='story'?'story':'normal';onModeChange=options.onModeChange||null;
    page=0;position=0;startedOnce=false;audioReady=false;lastCue=-1;sound=true;
    dialogue=window.Soundscape?.voiceEnabled!==false;
    $('intro').classList.remove('hidden');
    $('introNext').onclick=primary;$('introBack').onclick=()=>{seek(0,false);begin()};
    const choose=m=>{mode=m;if(onModeChange)onModeChange(m);controls()};
    $('introNormal').onclick=()=>choose('normal');$('introStory').onclick=()=>choose('story');
    $('introSkip').onclick=()=>seek(duration,false);
    $('introAuto').onclick=()=>{
      dialogue=!dialogue;cancelVoice();if(dialogue&&playing)speakCue(cueAt(position));controls();
    };
    $('introSound').onclick=()=>{
      sound=!sound;CinemaAudio.mute(!sound);cancelVoice();
      if(sound&&playing)speakCue(cueAt(position));controls();
    };
    $('introSeek').oninput=e=>seek(Number(e.target.value),playing);
    for(let i=0;i<4;i++)$('introDot'+i).onclick=()=>seek(starts[i],playing&&i<3);
    paint();$('introNext').focus();
  }
  function handleKey(e){
    if(!active)return false;
    if(e.target?.tagName==='INPUT'&&e.code!=='Escape')return true;
    if((e.code==='Enter'||e.code==='Space')&&e.target?.tagName==='BUTTON')return true;
    if(['Enter','Space','ArrowRight','ArrowLeft','Escape'].includes(e.code)){
      e.preventDefault();if(e.repeat)return true;
      if(e.code==='Escape')seek(duration,false);
      else if(e.code==='ArrowLeft')seek(position-5,playing);
      else if(e.code==='ArrowRight')seek(position+5,playing);
      else primary();
    }
    return true;
  }
  function tick(dt){
    if(!active||!playing)return;
    let audioTime=CinemaAudio.time();
    position=audioTime===null?Math.min(duration,position+dt):audioTime;
    let nextPage=shotAt(position);
    if(nextPage!==page){
      page=nextPage;lastCue=-1;cancelVoice();
      if(page===3)stopPlayback();
      paint();
    }
    updateCue();
    $('introSeek').value=String(position);
    $('introTime').textContent=format(position)+' / '+format(duration);
  }
  window.Intro={open,handleKey,tick,get active(){return active},get page(){return page},
    get position(){return position},get playing(){return playing}};
})();
