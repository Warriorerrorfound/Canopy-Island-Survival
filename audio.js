/* Original procedural ambient score and environmental sound. No external audio. */
(() => {
  'use strict';
  let ctx=null,master=null,music=null,wind=null,rainGain=null,noiseClip=null,enabled=false,muted=false,timer=null,beat=0,next=0,storm=0,lastWeather=-1,voiceEnabled=true,sceneFocus=false;
  function setSceneFocus(on){
    sceneFocus=!!on;
    if(master&&ctx)master.gain.setTargetAtTime(muted||sceneFocus?0:.62,ctx.currentTime,.08);
    if(sceneFocus)cancelSpeech();
  }
  let seed=4813;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const hz=n=>440*Math.pow(2,(n-69)/12);
  function tone(note,at,dur,volume,type,dest,attack=.04){
    let o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz(note);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g);g.connect(dest);o.start(at);o.stop(at+dur+.05);
  }
  function bell(note,at,vol=.06){
    tone(note,at,1.65,vol,'sine',music,.012);
    tone(note+19,at,.52,vol*.23,'sine',music,.008);
    tone(note+12,at,.85,vol*.16,'sine',music,.01);
  }
  const chords=[[50,57,60,64],[46,53,57,62],[43,50,57,58],[48,55,60,62]];
  const melody=[0,2,3,4,7,9,12];
  function schedule(){
    if(!ctx||!enabled)return;
    while(next<ctx.currentTime+.35){
      let bar=Math.floor(beat/8)%4,step=beat%8,c=chords[bar];
      if(step===0){
        for(let n of c.slice(0,3)){tone(n,next,4.1,.012,'sine',music,.75);tone(n+12,next,3.8,.004,'triangle',music,.8)}
        tone(c[0]-12,next,1.5,.034,'sine',music,.07);
      }
      if(step===2||step===5||step===7){
        if(rand()>.22){let n=bar===1?46:bar===2?43:bar===3?48:50;
          bell(n+12+melody[Math.floor(rand()*melody.length)],next,.025+rand()*.035)}
      }
      if(step===0||step===4)tone(c[0]-12,next,.25,.018,'sine',music,.012);
      next+=.48;beat++;
    }
  }
  function noiseSource(){
    let b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0),last=0;
    for(let i=0;i<d.length;i++){last=(last+.02*(rand()*2-1))/1.02;d[i]=last*3}
    let s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.start();return s;
  }
  function start(){
    if(muted)return false;
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return enabled}
    try{
      let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
      ctx=new AC();master=ctx.createGain();master.gain.value=sceneFocus?0:.62;master.connect(ctx.destination);
      music=ctx.createGain();music.gain.value=.72;music.connect(master);
      let n=noiseSource(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=600;
      wind=ctx.createGain();wind.gain.value=.13;n.connect(filter);filter.connect(wind);wind.connect(master);
      let rn=noiseSource(),rf=ctx.createBiquadFilter();rf.type='highpass';rf.frequency.value=1200;
      rainGain=ctx.createGain();rainGain.gain.value=0;rn.connect(rf);rf.connect(rainGain);rainGain.connect(master);
      enabled=true;next=ctx.currentTime+.08;schedule();timer=setInterval(schedule,120);
      ctx.resume().catch(()=>{});return true;
    }catch(e){return false}
  }
  function toggle(){
    if(!ctx){muted=false;return start()}
    muted=!muted;enabled=!muted;
    master.gain.setTargetAtTime(muted||sceneFocus?0:.62,ctx.currentTime,.1);
    if(enabled){next=ctx.currentTime+.08;ctx.resume().catch(()=>{})}
    else cancelSpeech();
    return enabled;
  }
  function rustle(at,dur,frequency,volume){
    if(!noiseClip){
      noiseClip=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.8),ctx.sampleRate);
      let d=noiseClip.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rand()*2-1;
    }
    let s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noiseClip;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.8;
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+dur*.18);
    g.gain.exponentialRampToValueAtTime(.0001,at+dur);
    s.connect(f);f.connect(g);g.connect(master);s.start(at,rand()*.3);s.stop(at+dur+.02);
  }
  function effect(kind){
    if(!ctx||!enabled)return;
    let t=ctx.currentTime+.01;
    if(kind==='collect'){bell(74,t,.075);bell(81,t+.09,.035)}
    else if(kind==='build'){[62,69,74,78].forEach((n,i)=>bell(n,t+i*.12,.06))}
    else if(kind==='eat'){for(let j=0;j<4;j++)rustle(t+j*.17,.11,850+j*150,.045)}
    else if(kind==='select'){tone(65,t,.06,.025,'sine',master,.008)}
    else if(kind==='mineral'){
      rustle(t,.14,2400,.11);
      tone(83,t,.12,.045,'triangle',master,.003);
      tone(90,t+.018,.08,.018,'sine',master,.003);
    }
    else if(kind==='cook'){
      for(let i=0;i<4;i++){let s=noiseSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
        f.type='highpass';f.frequency.value=1400;g.gain.setValueAtTime(.04,t+i*.13);
        g.gain.exponentialRampToValueAtTime(.0001,t+i*.13+.12);s.connect(f);f.connect(g);g.connect(master);s.stop(t+i*.13+.14)}
    }
    else if(kind==='step'){rustle(t,.14,storm>.4?650:950,.06);tone(37,t,.08,.018,'sine',master,.006)}
    else if(kind==='chop'||kind==='fall'||kind==='saw'){
      let s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(),dur=kind==='fall'?1.1:.19;
      let b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=(rand()*2-1)*Math.exp(-i/d.length*(kind==='fall'?2:8));
      s.buffer=b;f.type=kind==='saw'?'bandpass':'lowpass';f.frequency.value=kind==='fall'?390:kind==='saw'?1250:850;
      g.gain.value=kind==='fall'?.27:kind==='saw'?.32:.20;
      s.connect(f);f.connect(g);g.connect(master);s.start(t);
    }
    else if(kind==='bird'){
      let o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(1600,t);o.frequency.exponentialRampToValueAtTime(2400,t+.07);o.frequency.exponentialRampToValueAtTime(1750,t+.15);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.018,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(master);o.start(t);o.stop(t+.2);
    }
  }
  function weather(s){storm=s;if(ctx&&rainGain&&Math.abs(s-lastWeather)>.025){lastWeather=s;rainGain.gain.setTargetAtTime(.01+s*.25,ctx.currentTime,2);wind.gain.setTargetAtTime(.11+s*.10,ctx.currentTime,2)}}
  function animal(distance,pan=0,species='boar'){
    if(!ctx||!enabled||distance>38)return;
    let t=ctx.currentTime+.02,amp=.16*Math.pow(1-distance/40,1.5);
    let gain=ctx.createGain(),filter=ctx.createBiquadFilter(),panner=ctx.createStereoPanner?ctx.createStereoPanner():null;
    let pitches={deer:[410,260],rabbit:[710,480],fox:[570,320],wolf:[285,180],tiger:[115,58],boar:[145,73]};
    let [high,low]=pitches[species]||pitches.boar;
    filter.type='lowpass';filter.frequency.value=species==='tiger'?500:1600;gain.gain.value=amp;
    filter.connect(gain);if(panner){panner.pan.value=Math.max(-1,Math.min(1,pan));gain.connect(panner);panner.connect(master)}else gain.connect(master);
    let calls=rand()>.5?2:3;
    for(let j=0;j<calls;j++){
      let at=t+j*.24,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';
      o.frequency.setValueAtTime(high+rand()*22,at);o.frequency.exponentialRampToValueAtTime(low,at+.18);
      g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.8,at+.035);g.gain.exponentialRampToValueAtTime(.001,at+.21);
      o.connect(g);g.connect(filter);o.start(at);o.stop(at+.23);
    }
  }
  let prefs={hero:'',mira:''},onlineVoices=false;
  let clips=new Map(),lines=[
    ['hero','How are you holding up?'],['hero','What should we do next?'],['hero','How about food?'],['hero','Let’s talk about the boat.'],
    ['mira','Hey. I’m here. What’s on your mind?'],['mira','Stay close. We’ll figure this out together.'],
    ['mira','I’m right behind you.'],['mira','The storm is getting close. Let’s find cover.']
  ],dbPromise=null,playing=null,speechRun=0;
  function remember(role,text){
    if(!lines.some(v=>v[0]===role&&v[1]===text))lines.push([role,text]);
  }
  const clipKey=(role,text)=>role+'|'+text;
  function clipDB(){
    if(dbPromise)return dbPromise;
    dbPromise=new Promise(resolve=>{
      try{
        if(!window.indexedDB){resolve(null);return}
        let req=window.indexedDB.open('canopy-dialogue',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('clips');
        req.onerror=()=>resolve(null);req.onblocked=()=>resolve(null);
        req.onsuccess=()=>{
          let db=req.result,tx=db.transaction('clips','readonly'),store=tx.objectStore('clips'),cur=store.openCursor();
          cur.onsuccess=()=>{let c=cur.result;if(c){clips.set(c.key,c.value);let split=c.key.indexOf('|');remember(c.key.slice(0,split),c.key.slice(split+1));c.continue()}};
          tx.oncomplete=()=>resolve(db);tx.onerror=()=>resolve(db);
        };
      }catch(e){resolve(null)}
    });return dbPromise;
  }
  async function saveClip(role,text,file){
    if(!['hero','mira'].includes(role)||!file||!file.type.startsWith('audio/')||file.size>8*1024*1024)return false;
    let db=await clipDB();if(!db)return false;
    return new Promise(resolve=>{
      try{
        let key=clipKey(role,text),tx=db.transaction('clips','readwrite');
        tx.objectStore('clips').put(file,key);
        tx.oncomplete=()=>{clips.set(key,file);remember(role,text);resolve(true)};tx.onerror=()=>resolve(false);
      }catch(e){resolve(false)}
    });
  }
  async function removeClip(role,text){
    let db=await clipDB();if(!db)return false;
    return new Promise(resolve=>{
      try{
        let key=clipKey(role,text),tx=db.transaction('clips','readwrite');tx.objectStore('clips').delete(key);
        tx.oncomplete=()=>{clips.delete(key);resolve(true)};tx.onerror=()=>resolve(false);
      }catch(e){resolve(false)}
    });
  }
  clipDB();
  try{let saved=JSON.parse(localStorage.getItem('canopy-voices')||'{}');for(let k of ['hero','mira'])if(typeof saved[k]==='string')prefs[k]=saved[k];onlineVoices=saved.online===true}catch(e){}
  function saveVoices(){try{localStorage.setItem('canopy-voices',JSON.stringify({...prefs,online:onlineVoices}))}catch(e){}}
  function voiceList(){
    if(!window.speechSynthesis)return [];
    return window.speechSynthesis.getVoices().filter(v=>(v.localService||onlineVoices)&&/^en(?:[-_]|$)/i.test(v.lang));
  }
  function pickVoice(role){
    let voices=voiceList(),chosen=voices.find(v=>v.voiceURI===prefs[role]);if(chosen)return chosen;
    // Voice metadata does not include gender. Names are a best-effort hint.
    let male=/\b(david|mark|guy|ryan|daniel|james|george|alex|andrew|brian|eric|christopher|roger|tom|fred|aaron|arthur|liam|oliver|matthew)\b/i;
    let female=/\b(zira|jenny|aria|samantha|susan|sara|sarah|hazel|sonia|ava|emma|jane|victoria|karen|moira|allison|salli|joanna|kendra|kimberly|ivy)\b/i;
    let want=role==='hero'?male:female,other=role==='hero'?female:male;
    const score=v=>(want.test(v.name)?20:other.test(v.name)?-30:0)+
      (/natural|neural|premium|enhanced|online/i.test(v.name)?5:0)+(v.localService?3:0)+
      (/^en-US$/i.test(v.lang)?2:0);
    let ranked=voices.slice().sort((a,b)=>score(b)-score(a));
    let otherRole=voices.find(v=>v.voiceURI===prefs[role==='hero'?'mira':'hero']);
    let available=ranked.filter(v=>v!==otherRole);
    if(role==='mira'&&available.length>1&&!available.some(v=>female.test(v.name))){
      return available.find(v=>v!==pickVoice('hero'))||available[0];
    }
    return available[0]||ranked[0];
  }
  function voiceParameters(role){
    let shared=pickVoice('hero')===pickVoice('mira');
    return {rate:role==='hero'?.94:.96,pitch:shared?(role==='hero'?.88:1.06):1,volume:.9};
  }
  function setVoice(role,uri){
    if(!['hero','mira'].includes(role))return;
    prefs[role]=uri||'';
    saveVoices();
  }
  function toggleOnline(){onlineVoices=!onlineVoices;saveVoices();return onlineVoices}
  function cancelSpeech(){
    speechRun++;
    if(playing){playing.pause();URL.revokeObjectURL(playing.src);playing=null}
    if(window.speechSynthesis)window.speechSynthesis.cancel();
  }
  function queueLine(text,role,run,done=()=>{}){
    if(run!==speechRun)return;
    let clip=clips.get(clipKey(role,text));
    if(clip&&window.Audio){
      let url=URL.createObjectURL(clip),a=new window.Audio(url);playing=a;
      let ended=false,finish=()=>{if(ended)return;ended=true;URL.revokeObjectURL(url);if(playing===a)playing=null;if(run===speechRun)done()};
      a.onended=finish;a.onerror=finish;a.play().catch(finish);return;
    }
    let voice=pickVoice(role);if(!voice||!window.SpeechSynthesisUtterance){done();return}
    let line=new window.SpeechSynthesisUtterance(text);line.voice=voice;line.lang=voice.lang;
    Object.assign(line,voiceParameters(role));
    line.onend=()=>{if(run===speechRun)done()};line.onerror=()=>{if(run===speechRun)done()};
    window.speechSynthesis.speak(line);
  }
  function speak(text,role='mira'){
    remember(role,text);
    if(!enabled||!voiceEnabled)return;
    try{cancelSpeech();queueLine(text,role,speechRun)}catch(e){}
  }
  function conversation(playerLine,miraLine){
    remember('hero',playerLine);remember('mira',miraLine);
    if(!enabled||!voiceEnabled)return;
    try{
      cancelSpeech();let run=speechRun;
      if(!pickVoice('hero')&&!clips.has(clipKey('hero',playerLine)))queueLine(miraLine,'mira',run);
      else queueLine(playerLine,'hero',run,()=>setTimeout(()=>{if(run===speechRun)queueLine(miraLine,'mira',run)},180));
    }catch(e){}
  }
  function previewVoice(role){speak(role==='hero'?'Let’s find a safe place to camp.':'I’m here. We’ll find a way out together.',role)}
  function voiceToggle(){voiceEnabled=!voiceEnabled;if(!voiceEnabled)cancelSpeech();return voiceEnabled}
  function playSceneLine(text,role,done){
    if(!voiceEnabled||(!clips.has(clipKey(role,text))&&(!pickVoice(role)||!window.SpeechSynthesisUtterance)))return false;
    cancelSpeech();queueLine(text,role,speechRun,done);return true;
  }
  window.Soundscape={start,toggle,effect,weather,animal,speak,conversation,voiceToggle,voiceList,setVoice,previewVoice,toggleOnline,saveClip,removeClip,setSceneFocus,
    resolvedVoice:pickVoice,voiceParameters,playSceneLine,stopDialogue:cancelSpeech,registerLine:remember,
    recordingLines:()=>lines.slice(),hasClip:(role,text)=>clips.has(clipKey(role,text)),
    get onlineVoices(){return onlineVoices},getVoice:role=>prefs[role],get voiceEnabled(){return voiceEnabled},
    get enabled(){return enabled},get muted(){return muted}};
})();
