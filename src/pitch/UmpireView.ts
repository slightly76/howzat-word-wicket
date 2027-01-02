import type { Delivery } from '../game/over';
import type { BowlingStyle } from '../game/bowling';
import { animationMultiplier, animationsAllowed, type AnimationSpeed } from '../game/settings';
import type { FieldSetting } from '../ui/fieldSettings';
import type { SoundCue } from '../ui/sound';
import { drawScene, PARTNER_TIMING, playTiming, Screen, VIEW_HEIGHT, type PlayKind, type PlayTiming } from './painter';

/** Every ball is one of these, as seen from behind the umpire. */
export function playKind(delivery:Pick<Delivery,'outcome'|'runs'>,out:boolean):PlayKind{
  if(out)return 'bowled';
  if(delivery.outcome==='six')return 'six';
  if(delivery.outcome==='appeal')return 'miss';
  if(delivery.outcome==='four'||delivery.runs>=4)return 'four';
  return delivery.runs===3?'runs3':delivery.runs===2?'runs2':delivery.runs===1?'runs1':'block';
}
export const PLAY_CAPTION:Readonly<Record<PlayKind,string>>={
  six:'Six!',four:'Four!',runs1:'One run',runs2:'Two runs',runs3:'Three runs',block:'',miss:'Not out',bowled:'Out!',
};
/** Sounds, in seconds after the ball reaches the batter. */
export function playSounds(kind:PlayKind,timing:PlayTiming):[number,SoundCue][]{
  const {contact,signal}=timing;
  switch(kind){
    case 'six':return [[contact,'power'],[contact+.85,'cheer']];
    case 'four':return [[contact,'bat'],[contact+.75,'cheer']];
    case 'block':return [[contact,'block']];
    case 'miss':return [[contact+.1,'glove'],[contact+.25,'appeal'],[signal,'sigh']];
    case 'bowled':return [[contact+.04,'stumps'],[contact+.25,'appeal'],[signal,'out']];
    default:return [[contact,'bat'],[signal,'clap']];
  }
}
type Running={kind:PlayKind;side:1|-1;started:number;pace:number;timing:PlayTiming;cues:[number,SoundCue][];asked:boolean;decided:boolean};
/** Dots on the field map: everyone but the batters and umpires. */
const MAP_FIELD:Record<FieldSetting,readonly (readonly [number,number])[]>={
  balanced:[[30,9],[24,11],[10,20],[50,24],[16,36],[46,40],[30,48],[7,31],[54,14]],
  attacking:[[30,11],[25,12],[21,14],[17,22],[43,21],[20,33],[41,34],[10,40],[48,44]],
  defensive:[[30,10],[7,13],[53,12],[4,29],[56,30],[12,45],[48,45],[30,50],[20,27]],
};

/** The pitch from the umpire's end. Presentation only: it reports when the
 * umpire signals, and never decides anything about the innings. */
export class UmpireView {
  private readonly screen:Screen;
  private readonly sky:CanvasRenderingContext2D|null;
  private readonly map:CanvasRenderingContext2D|null;
  private running?:Running;
  private partner?:{started:number;pace:number;reveal?:()=>void};
  private field:FieldSetting='balanced';
  private style:BowlingStyle='medium';
  private moving=true;
  private aloft=false;
  private lastDrawn=-1e9;
  private frame=0;
  constructor(private readonly view:HTMLCanvasElement,private readonly air:HTMLCanvasElement,map:HTMLCanvasElement,
    private readonly onDecision:(caption:string,final?:boolean)=>void,private readonly onSound?:(cue:SoundCue)=>void){
    this.screen=new Screen(view);
    this.sky=air.getContext('2d');this.map=map.getContext('2d');
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>this.fit()).observe(view);
    this.fit();
    const tick=(now:number)=>{this.frame=requestAnimationFrame(tick);this.step(now);};
    if(this.screen.ready)this.frame=requestAnimationFrame(tick);
  }
  /** The picture is a fixed height, so a wider screen simply shows more grass. */
  private fit(){
    const {width,height}=this.view.getBoundingClientRect();
    if(height<20)return;
    this.screen.resize(Math.max(120,Math.min(640,Math.round(width/height*VIEW_HEIGHT))));
    this.lastDrawn=-1e9;
  }
  canPlay(speed:AnimationSpeed='normal'):boolean{return this.screen.ready&&animationsAllowed(speed);}
  /** Everyone back in place for the next ball, in the current field. */
  rest(field:FieldSetting,style:BowlingStyle,speed:AnimationSpeed='normal'){
    this.running=undefined;this.partner=undefined;
    this.field=field;this.style=style;this.moving=animationsAllowed(speed);
    this.lastDrawn=-1e9;
  }
  stopAnimation(){this.running=undefined;this.partner=undefined;this.lastDrawn=-1e9;}
  /** Starts the shot and returns how long it lasts in milliseconds. */
  playShot(delivery:Pick<Delivery,'outcome'|'runs'>,out:boolean,style:BowlingStyle,field:FieldSetting,speed:AnimationSpeed='normal',random:()=>number=Math.random):number|false{
    if(!this.canPlay(speed))return false;
    const kind=playKind(delivery,out),timing=playTiming(kind,style),pace=animationMultiplier(speed);
    this.partner=undefined;this.field=field;this.style=style;this.moving=true;
    this.running={kind,timing,pace,side:random()<.5?-1:1,started:performance.now(),cues:playSounds(kind,timing),asked:false,decided:false};
    return timing.end*1000*pace;
  }
  /** The batters meet mid-pitch; the clue appears while they are talking. */
  playPartnerHint(style:BowlingStyle,field:FieldSetting,onReveal:()=>void,speed:AnimationSpeed='normal'):number|false{
    if(!this.canPlay(speed))return false;
    const pace=animationMultiplier(speed);
    this.running=undefined;this.field=field;this.style=style;this.moving=true;
    this.partner={started:performance.now(),pace,reveal:onReveal};
    return PARTNER_TIMING.end*1000*pace;
  }
  private step(now:number){
    const run=this.running,chat=this.partner,busy=run||chat;
    // Waiting needs only a gentle sway, which spares a phone's battery.
    if(!busy&&now-this.lastDrawn<(this.moving?80:1e6))return;
    this.lastDrawn=now;
    const t=run?(now-run.started)/1000/run.pace:0;
    if(run)this.report(run,t);
    if(this.running!==run)return;
    const talk=chat?(now-chat.started)/1000/chat.pace:undefined;
    if(chat&&talk!>=PARTNER_TIMING.reveal&&chat.reveal){const reveal=chat.reveal;chat.reveal=undefined;reveal();}
    drawScene(this.screen,{
      play:run?{kind:run.kind,side:run.side,timing:run.timing,t:Math.max(0,Math.min(t,run.timing.end))}:undefined,
      partner:talk===undefined?undefined:Math.max(0,Math.min(talk,PARTNER_TIMING.end)),
      clock:this.moving?now/1000:0,field:this.field,style:this.style,
    });
    this.drawAir(run);this.drawMap(run,t);
  }
  private report(run:Running,t:number){
    while(run.cues.length&&t>=run.cues[0][0])this.onSound?.(run.cues.shift()![1]);
    const {contact,signal}=run.timing;
    if(!run.asked&&(run.kind==='miss'||run.kind==='bowled')&&t>contact+.25&&t<signal){run.asked=true;this.onDecision('Howzat?');}
    if(!run.decided&&t>=signal){run.decided=true;this.onDecision(PLAY_CAPTION[run.kind],true);}
  }
  /** A six flies towards us, so it passes in front of the scoreboard: copy the
   * ball from the picture on to the layer above. */
  private drawAir(run?:Running){
    const g=this.sky,b=run?.kind==='six'?this.screen.near:null,{W}=this.screen;
    if(!g)return;
    if(!b||b.y>70||b.y+b.r<0){if(this.aloft){g.clearRect(0,0,this.air.width,this.air.height);this.aloft=false;}return;}
    if(this.air.width!==W||this.air.height!==VIEW_HEIGHT){this.air.width=W;this.air.height=VIEW_HEIGHT;}
    this.aloft=true;g.clearRect(0,0,W,VIEW_HEIGHT);
    const x0=Math.max(0,Math.floor(b.x-b.r)),y0=Math.max(0,Math.floor(b.y-b.r));
    const w=Math.min(W,Math.ceil(b.x+b.r)+1)-x0,h=Math.ceil(b.y+b.r)+1-y0;
    if(w<1||h<1)return;
    const img=g.createImageData(w,h),out=new Uint32Array(img.data.buffer);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)
      if((x0+x-b.x)**2+(y0+y-b.y)**2<=b.r*b.r)out[y*w+x]=this.screen.buf[(y0+y)*W+x0+x];
    g.putImageData(img,x0,y0);
  }
  private drawMap(run:Running|undefined,t:number){
    const g=this.map;
    if(!g)return;
    g.clearRect(0,0,60,54);
    g.fillStyle='rgba(12,48,18,.86)';g.strokeStyle='#f4f1e0';
    g.beginPath();g.ellipse(30,27,28.5,25.5,0,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#b9a557';g.fillRect(28,19,4,13);
    g.fillStyle='#8fb4ff';
    for(const [x,y] of MAP_FIELD[this.field])g.fillRect(x-1,y-1,3,3);
    if(!run||t<run.timing.contact)return;
    const u=Math.min(1,t-run.timing.contact),{kind,side}=run,runs=kind==='runs1'?1:kind==='runs2'?2:kind==='runs3'?3:0;
    const [x,y]=kind==='six'?[36,54]:kind==='four'?[30-side*23,44]:runs?[30+side*(12+runs*3),24+runs*2]:kind==='block'?[28,25]:[30,12];
    g.strokeStyle='#ffd93b';g.beginPath();g.moveTo(30,20);g.lineTo(30+(x-30)*u,20+(y-20)*u);g.stroke();
    g.fillStyle='#ff4b3a';g.fillRect(29+(x-30)*u,19+(y-20)*u,3,3);
  }
}
