/* Render the original opening ambience to compact, stereo μ-law samples. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname;
let rendered;
class RenderContext {
  constructor(){this.currentTime=0;this.state='running';this.destination={}}
  createGain(){return {gain:{value:0},connect(){}}}
  createBuffer(channels,length,sampleRate){
    let data=Array.from({length:channels},()=>new Float32Array(length));
    rendered={sampleRate,length,getChannelData:i=>data[i]};return rendered;
  }
  createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}}}
}
let box={window:{AudioContext:RenderContext}};vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(root,'cinema-audio.js'),'utf8'),box);
if(!box.window.CinemaAudio.play(0))throw Error('Could not render opening audio');
function mulaw(x){
  let sign=x<0?128:0,m=Math.min(32635,Math.round(Math.abs(x)*32768))+132;
  let exp=7,mask=16384;while(exp>0&&!(m&mask)){exp--;mask>>=1}
  return (~(sign|(exp<<4)|((m>>(exp+3))&15)))&255;
}
let out=Buffer.alloc(rendered.length*2),l=rendered.getChannelData(0),r=rendered.getChannelData(1);
for(let i=0;i<rendered.length;i++){out[i*2]=mulaw(l[i]);out[i*2+1]=mulaw(r[i])}
fs.writeFileSync(path.join(root,'cinema-data.js'),
  '/* Original Canopy opening ambience, stereo μ-law at 22050 Hz. */\nwindow.CinemaSoundData="'+out.toString('base64')+'";\n');
console.log('Rendered cinema-data.js');
