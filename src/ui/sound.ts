/** Every sound in the game is made here from arithmetic, so there are no audio
 * files to download, credit or keep offline. */
export const SOUND_CUES=['bat','power','block','edge','pad','glove','stumps','glass','clap','cheer','appeal','sigh','out'] as const;
export type SoundCue=typeof SOUND_CUES[number];
export const SOUND_RATE=22050;

/** Loudest sample for each cue: knocks stand out, the crowd stays behind them. */
const PEAK:Record<SoundCue,number>={bat:.74,power:.8,block:.35,edge:.3,pad:.35,glove:.35,stumps:.8,glass:.8,clap:.25,cheer:.5,appeal:.3,sigh:.28,out:.35};

const samples=(seconds:number)=>new Float32Array(Math.round(seconds*SOUND_RATE));

/** Band-pass filter: keeps the frequencies around `centre`. */
function band(input:Float32Array,centre:number,q:number):Float32Array{
  const w=2*Math.PI*centre/SOUND_RATE,alpha=Math.sin(w)/(2*q),a0=1+alpha;
  const b=alpha/a0,a1=-2*Math.cos(w)/a0,a2=(1-alpha)/a0;
  const out=new Float32Array(input.length);
  let x1=0,x2=0,y1=0,y2=0;
  for(let i=0;i<input.length;i++){
    const x=input[i],y=b*(x-x2)-a1*y1-a2*y2;
    x2=x1;x1=x;y2=y1;y1=y;out[i]=y;
  }
  return out;
}
function mix(into:Float32Array,from:Float32Array,gain:number){
  for(let i=0;i<Math.min(into.length,from.length);i++)into[i]+=from[i]*gain;
}
/** Something solid being struck: [frequency, decay in ms, level] for each ring. */
function knock(out:Float32Array,at:number,rings:readonly (readonly [number,number,number])[],snap:number,random:()=>number){
  const start=Math.round(at*SOUND_RATE);
  for(let i=start;i<out.length;i++){
    const t=(i-start)/SOUND_RATE;
    let value=snap*(random()*2-1)*Math.exp(-t/.003);
    for(const [frequency,decay,level] of rings)value+=level*Math.sin(2*Math.PI*frequency*t)*Math.exp(-t*1000/decay);
    out[i]+=value;
  }
}
/** Pushed until it just distorts: fuller and rougher, with no higher a peak. */
function press(out:Float32Array,drive:number){
  const top=out.reduce((most,value)=>Math.max(most,Math.abs(value)),0);
  if(top)for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]/top*drive);
}
/** One bounce back off the stand. */
function echo(out:Float32Array,after:number,level:number){
  const gap=Math.round(after*SOUND_RATE);
  for(let i=out.length-1;i>=gap;i--)out[i]+=out[i-gap]*level;
}
/** A scatter of hands. `strength` sets how busy it is as time passes. */
function applause(out:Float32Array,hands:number,strength:(progress:number)=>number,random:()=>number,gain=1){
  const groups=[1100,1500,1950,2500].map(centre=>({centre,raw:new Float32Array(out.length)}));
  for(let n=0;n<hands;n++){
    const at=random();
    if(random()>strength(at))continue;
    const {raw}=groups[Math.floor(random()*groups.length)],start=Math.floor(at*out.length),level=.35+random()*.65;
    const end=Math.min(out.length,start+Math.round(.05*SOUND_RATE));
    for(let i=start;i<end;i++)raw[i]+=level*(random()*2-1)*Math.exp(-(i-start)/SOUND_RATE/.008);
  }
  for(const {centre,raw} of groups)mix(out,band(raw,centre,1.6),gain);
}
/** Many voices on one vowel, each at its own pitch and starting when it likes. */
function voices(out:Float32Array,vowel:readonly number[],count:number,seconds:number,glide:(progress:number)=>number,random:()=>number,gain=1){
  const raw=new Float32Array(out.length);
  for(let n=0;n<count;n++){
    const base=(random()<.6?115:205)*(1+random()*.45),start=random()*.16,length=seconds*(.7+random()*.3);
    const wobble=4+random()*3,level=.5+random()*.5,offset=random()*6;
    let phase=random();
    for(let i=Math.round(start*SOUND_RATE);i<out.length;i++){
      const progress=(i/SOUND_RATE-start)/length;
      if(progress>=1)break;
      phase+=base*glide(progress)*(1+.02*Math.sin(2*Math.PI*wobble*i/SOUND_RATE+offset))/SOUND_RATE;
      raw[i]+=level*((phase%1)*2-1+(random()-.5)*.45)*Math.min(1,progress*7)*(1-progress)**.8;
    }
  }
  vowel.forEach((centre,i)=>mix(out,band(raw,centre,5),gain*[1,.6,.25][i]));
}
const AH=[760,1180,2600],OH=[480,880,2400],OO=[340,820,2200];

/** Draw one cue as a mono waveform. Pure, so it can be tested without a browser. */
export function renderSound(cue:SoundCue,random:()=>number=Math.random):Float32Array{
  let out:Float32Array;
  switch(cue){
    // CLOCK: a sharp click, then the hollow "o" of thick willow, low and short.
    case 'bat':
      out=samples(.42);
      knock(out,0,[[205,34,.75],[545,46,1.25],[1010,30,1],[1730,9,.5],[3300,2.5,.5]],1.5,random);
      echo(out,.074,.13);press(out,1.9);
      break;
    case 'power':
      out=samples(.55);
      knock(out,0,[[118,70,1],[212,48,.9],[468,58,1.3],[905,36,1.05],[1560,11,.5],[3100,3,.5]],1.9,random);
      echo(out,.082,.17);echo(out,.19,.08);press(out,2.5);
      break;
    case 'block':out=samples(.18);knock(out,0,[[290,32,1],[640,16,.5]],.3,random);break;
    case 'edge':out=samples(.1);knock(out,0,[[2300,9,.8],[3600,5,.5]],.8,random);break;
    case 'pad':out=samples(.2);knock(out,0,[[135,45,1],[240,22,.5]],.25,random);break;
    case 'glove':out=samples(.16);knock(out,0,[[190,26,1],[420,10,.6]],.7,random);break;
    case 'stumps':{
      // The ball thuds in, all three stumps clatter, then bits come to ground.
      out=samples(1.25);
      const stump=(at:number,pitch:number,level:number)=>knock(out,at,[[410*pitch,44,level],[960*pitch,24,.85*level],[1680*pitch,13,.6*level],[2750*pitch,7,.4*level]],1.1*level,random);
      knock(out,0,[[92,60,1.1],[170,42,.8]],1,random);
      stump(0,1,1.15);stump(.026,1.2,.95);stump(.058,.86,.9);stump(.105,1.1,.62);stump(.15,1.34,.48);
      for(const [at,level] of [[.27,.42],[.33,.24],[.46,.34],[.53,.2],[.68,.2],[.82,.1]] as const)stump(at+random()*.02,.9+random()*.75,level);
      press(out,2.4);
      break;
    }
    case 'glass':{
      // A windscreen going in: the thump of the ball, a wall of crunching
      // noise, then pieces landing. Ringing notes alone sound like a tinkle.
      out=samples(1.5);
      knock(out,0,[[78,85,1.5],[145,60,1.1],[310,26,.8]],1.6,random);
      const crunch=new Float32Array(out.length);
      const burst=(at:number,level:number,decay:number)=>{
        for(let i=Math.round(at*SOUND_RATE);i<out.length;i++){
          const t=i/SOUND_RATE-at;
          if(t>decay*7)break;
          // Uneven, so that it splinters instead of hissing.
          crunch[i]+=level*(random()*2-1)*Math.exp(-t/decay)*(random()<.22?2.6:.55);
        }
      };
      burst(0,1,.085);burst(.045,.85,.07);burst(.11,.6,.06);
      for(let n=0;n<16;n++){const at=.14+random()**1.5*.75;burst(at,.6*(1-at*.75),.01+random()*.028);}
      mix(out,band(crunch,900,.6),1.5);mix(out,band(crunch,2300,.7),1.7);mix(out,band(crunch,4800,.8),1.2);
      for(let n=0;n<46;n++){const at=.05+random()**1.4*.95;knock(out,at,[[1500+random()*3600,5+random()*16,(.1+random()*.16)*(1.1-at)]],.14*(1.1-at),random);}
      press(out,3.4);
      break;
    }
    case 'clap':out=samples(1.3);applause(out,70,t=>1-t,random);break;
    case 'cheer':
      out=samples(2.6);
      voices(out,AH,16,1.7,t=>1+.22*Math.sin(Math.min(1,t*1.5)*Math.PI/2),random);
      applause(out,420,t=>Math.min(1,t*5)*(1-t)**.7,random,1.6);
      break;
    case 'appeal':out=samples(.75);voices(out,AH,9,.5,t=>1+.3*t,random);break;
    case 'sigh':out=samples(1);voices(out,OO,10,.75,t=>1.1-.25*t,random);break;
    case 'out':
      out=samples(1.9);
      voices(out,OH,14,1.1,t=>1.12-.34*t,random);
      applause(out,110,t=>t<.35?0:(1-t)*1.2,random,1.2);
      break;
  }
  // Level every cue the same way, and end on silence so that it cannot click.
  let loudest=0;
  for(const value of out)loudest=Math.max(loudest,Math.abs(value));
  const gain=loudest?PEAK[cue]/loudest:0,tail=Math.round(.01*SOUND_RATE);
  for(let i=0;i<out.length;i++)out[i]*=gain*Math.min(1,(out.length-1-i)/tail);
  return out;
}

/** With no animation to follow, one sound sums up the ball. */
export function resultCue(delivery:{outcome:string;runs:number},out:boolean):SoundCue|undefined{
  if(out)return 'out';
  if(delivery.outcome==='six'||delivery.outcome==='four')return 'cheer';
  if(delivery.outcome==='appeal')return 'sigh';
  return delivery.runs>0?'clap':undefined;
}

/** Plays cues. Any failure is silent: sound must never get in the way of a ball. */
export class Sounds {
  enabled=true;
  private context?:AudioContext;
  private readonly buffers=new Map<SoundCue,AudioBuffer>();
  private readonly playing=new Set<{source:AudioBufferSourceNode;gain:GainNode}>();
  constructor(private readonly create:()=>AudioContext=()=>{
    // Mix with the player's own music, and obey a phone's silent switch.
    const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;
    if(session)session.type='ambient';
    return new AudioContext();
  }){}
  /** Browsers only allow sound once the player has tapped or pressed a key. */
  unlock(){
    if(!this.enabled)return;
    this.start();
    if(this.context&&this.context.state!=='running')void this.context.resume().catch(()=>{});
  }
  private start(){
    if(this.context)return;
    try{this.context=this.create();this.prepare();}catch{/* No sound on this device. */}
  }
  private buffer(context:AudioContext,cue:SoundCue):AudioBuffer{
    const ready=this.buffers.get(cue);
    if(ready)return ready;
    const wave=renderSound(cue),buffer=context.createBuffer(1,wave.length,SOUND_RATE);
    buffer.getChannelData(0).set(wave);
    this.buffers.set(cue,buffer);
    return buffer;
  }
  play(cue:SoundCue){if(this.enabled)this.sound(cue);}
  private sound(cue:SoundCue){
    const context=this.context;
    // A cue from before the sound was ready would only arrive late.
    if(!context||context.state!=='running')return;
    try{
      const buffer=this.buffer(context,cue);
      const source=context.createBufferSource(),gain=context.createGain();
      source.buffer=buffer;
      source.playbackRate.value=.96+Math.random()*.08;
      source.connect(gain).connect(context.destination);
      const voice={source,gain};
      this.playing.add(voice);
      source.onended=()=>this.playing.delete(voice);
      source.start();
    }catch{/* Play on without it. */}
  }
  /** Let the player hear a cue from Settings, even before the choice is saved. */
  sample(cue:SoundCue){
    this.start();
    void this.context?.resume().then(()=>this.sound(cue)).catch(()=>{});
  }
  /** Make each crowd sound ready beforehand, so that it cannot delay a frame. */
  private prepare(){
    const context=this.context;
    if(!context)return;
    const next=SOUND_CUES.find(cue=>!this.buffers.has(cue));
    if(!next)return;
    try{
      this.buffer(context,next);
      setTimeout(()=>this.prepare(),30);
    }catch{/* It will be tried again when played. */}
  }
  /** Fade out whatever is still sounding. */
  hush(){
    const now=this.context?.currentTime??0;
    for(const {source,gain} of this.playing){
      try{
        gain.gain.setValueAtTime(1,now);
        gain.gain.linearRampToValueAtTime(0,now+.15);
        source.stop(now+.16);
      }catch{/* Already finished. */}
    }
  }
  /** Silence straight away when the game is put in the background. */
  suspend(){void this.context?.suspend().catch(()=>{});}
}
