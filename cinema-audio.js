/* Original synchronized environmental sound for the opening film. */
(() => {
  'use strict';
  const duration=30;
  const smooth=(a,b,x)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
  const pulse=(t,at,decay,attack=.008)=>t<at?0:smooth(at,at+attack,t)*Math.exp(-(t-at)*decay);
  let context=null,buffer=null,gain=null,source=null,startedAt=0,offset=0,muted=false;
  function synthesize(ctx){
    // Stereo ocean, rain, thunder, timber, surf, footsteps and birds.
    let rate=22050,n=rate*duration,b=ctx.createBuffer(2,n,rate);
    let left=b.getChannelData(0),right=b.getChannelData(1);
    let seed=38419,low=0,lowR=0,mid=0,midR=0;
    let thunder=[11.5,15.4,18.1],steps=[22.4,23.1,23.9,24.7,25.5,26.3];
    let birds=[22.7,24.5,26.2,28.1],creaks=[2.8,5.9,9.8,12.6,14.1,16.4,18.8];
    function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
    for(let i=0;i<n;i++){
      let t=i/rate,w=noise(),wr=noise();
      low=.987*low+.013*w;lowR=.987*lowR+.013*wr;
      mid=.84*mid+.16*w;midR=.84*midR+.16*wr;
      let storm=smooth(8.1,10.4,t)*(1-smooth(20.1,22,t));
      let shore=smooth(20.5,22,t),wave=.52+.48*Math.sin(t*(1.55+storm*.35));
      let surf=.11+.20*wave+.13*storm,wind=.10+.20*storm;
      let wash=.5+.5*Math.sin(t*.74-.8);
      let l=(low*3.1+mid*.17)*surf*2.1+(low*2.6+mid*.15)*wind;
      let r=(lowR*3.1+midR*.17)*surf*2.1+(lowR*2.6+midR*.15)*wind;
      l+=(w-mid)*storm*.105+(w-mid)*shore*wash*.045;
      r+=(wr-midR)*storm*.105+(wr-midR)*shore*wash*.045;
      for(let at of thunder){
        let e=pulse(t,at,2.5,.03);
        if(e>.001){let boom=Math.sin(2*Math.PI*(43*(t-at)-2*(t-at)**2));
          l+=e*(low*5.0+boom*.12);r+=e*(lowR*5.0+boom*.12)}
      }
      let crash=pulse(t,19.65,1.35,.012);
      l+=crash*(w*.38+low*5+Math.sin((t-19.65)*225)*.075);
      r+=crash*(wr*.38+lowR*5+Math.sin((t-19.65)*225)*.075);
      for(let at of creaks){
        let e=pulse(t,at,7,.045);
        if(e>.002){
          let d=t-at,wood=Math.sin(2*Math.PI*(135*d+16*d*d)+Math.sin(d*70)*1.6);
          l+=wood*e*.065;r+=wood*e*.045;
        }
      }
      for(let at of steps){
        let e=pulse(t,at,23,.008);
        l+=e*(w*.11+low*1.1);r+=e*(wr*.11+lowR*1.1);
      }
      for(let at of birds){
        let d=t-at;
        if(d>0&&d<.42){
          let env=Math.sin(Math.PI*d/.42)**2;
          let chirp=Math.sin(2*Math.PI*(2200*d+1800*d*d)+Math.sin(d*45)*1.1)*env*.045;
          l+=chirp;r+=chirp*.64;
        }
      }
      left[i]=Math.max(-.86,Math.min(.86,l));right[i]=Math.max(-.86,Math.min(.86,r));
    }
    return b;
  }
  function decode(ctx){
    if(!window.CinemaSoundData||!window.atob)return null;
    try{
      let bytes=window.atob(window.CinemaSoundData),n=22050*duration;
      if(bytes.length!==n*2)return null;
      let b=ctx.createBuffer(2,n,22050),l=b.getChannelData(0),r=b.getChannelData(1);
      function sample(v){
        v=(~v)&255;let magnitude=(((v&15)<<3)+132)<<((v>>4)&7);
        magnitude-=132;return (v&128?-magnitude:magnitude)/32768;
      }
      for(let i=0;i<n;i++){l[i]=sample(bytes.charCodeAt(i*2));r[i]=sample(bytes.charCodeAt(i*2+1))}
      return b;
    }catch(e){return null}
  }
  function ensure(){
    if(context)return true;
    try{
      let AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return false;
      context=new AudioContext();gain=context.createGain();gain.gain.value=muted?0:.75;gain.connect(context.destination);
      buffer=decode(context)||synthesize(context);return true;
    }catch(e){context=null;buffer=null;gain=null;return false}
  }
  function stop(){
    if(source){try{source.stop()}catch(e){}source.disconnect();source=null}
  }
  function play(at){
    stop();offset=at;if(at>=duration||!ensure())return false;
    try{
      if(context.state==='suspended')context.resume().catch(()=>{});
      source=context.createBufferSource();source.buffer=buffer;source.connect(gain);
      startedAt=context.currentTime;source.start(0,Math.max(0,at));return true;
    }catch(e){stop();return false}
  }
  function time(){return source&&context&&context.state==='running'?Math.min(duration,offset+context.currentTime-startedAt):null}
  function mute(v){
    muted=!!v;if(context&&gain)gain.gain.setTargetAtTime(muted?0:.75,context.currentTime,.04);
  }
  window.CinemaAudio={play,stop,time,mute,get muted(){return muted}};
})();
