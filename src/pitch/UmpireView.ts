import type { Delivery } from '../game/over';
import type { BowlingStyle } from '../game/bowling';
import { animationMultiplier, animationsAllowed, type AnimationSpeed } from '../game/settings';
import type { FieldSetting } from '../ui/fieldSettings';
import type { SoundCue } from '../ui/sound';
import { drawScene, PARTNER_TIMING, playTiming, Screen, VIEW_HEIGHT } from './painter';
import { OUTFIELD, type OutfieldView } from './outfield';
import { CAR_PARK, choosePlay, PLAYS, playSounds, type PlayKind, type PlayTiming } from './plays';

type Running={kind:PlayKind;side:1|-1;started:number;pace:number;timing:PlayTiming;cues:[number,SoundCue][];asked:boolean;decided:boolean};
/** Dots on the field map: everyone but the batters and umpires. */
const MAP_FIELD:Record<FieldSetting,readonly (readonly [number,number])[]>={
  // Keeper and bowler, then slip, point, cover, mid-off, mid-on, midwicket, square leg, fine leg, third man.
  balanced:[[30,13],[27,36],[25,12],[9,18],[11,31],[21,43],[39,43],[49,32],[51,19],[44,6],[14,8]],
  // Three slips, gully, silly point, short leg, cover, mid-off and midwicket.
  attacking:[[30,13],[27,36],[26,12],[22,12],[18,13],[13,16],[25,22],[35,21],[12,31],[21,42],[48,32]],
  // Everyone back on the rope but cover.
  defensive:[[30,13],[27,36],[12,8],[4,20],[7,38],[20,49],[40,49],[53,38],[56,20],[46,7],[16,29]],
};

/** The pitch from the umpire's end. Presentation only: it reports when the
 * umpire signals, and never decides anything about the innings. */
export class UmpireView {
  private readonly screen:Screen;
  private readonly sky:CanvasRenderingContext2D|null;
  private readonly map:CanvasRenderingContext2D|null;
  private running?:Running;
  private partner?:{started:number;pace:number;reveal?:()=>void};
  /** How the ball is followed once it leaves the picture. */
  outfield:OutfieldView='inset';
  private previous?:PlayKind;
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
  /** Starts the shot and returns how long it lasts in milliseconds.
   * A kind is only given by the development previews. */
  playShot(delivery:Pick<Delivery,'outcome'|'runs'>,out:boolean,style:BowlingStyle,field:FieldSetting,speed:AnimationSpeed='normal',random:()=>number=Math.random,kind=choosePlay(delivery,out,field,random,this.previous)):number|false{
    if(!this.canPlay(speed))return false;
    const timing=playTiming(kind,style),pace=animationMultiplier(speed);
    this.previous=kind;this.partner=undefined;this.field=field;this.style=style;this.moving=true;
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
    drawScene(this.screen,{view:this.outfield,
      play:run?{kind:run.kind,side:run.side,timing:run.timing,t:Math.max(0,Math.min(t,run.timing.end))}:undefined,
      partner:talk===undefined?undefined:Math.max(0,Math.min(talk,PARTNER_TIMING.end)),
      clock:this.moving?now/1000:0,field:this.field,style:this.style,
    });
    this.drawAir(run);this.drawMap(run,t);
  }
  private report(run:Running,t:number){
    while(run.cues.length&&t>=run.cues[0][0])this.onSound?.(run.cues.shift()![1]);
    const {contact,signal}=run.timing,{caption,moment=0,asks}=PLAYS[run.kind];
    if(!run.asked&&asks&&t>contact+moment+.13&&t<signal){run.asked=true;this.onDecision('Howzat?');}
    if(!run.decided&&t>=signal){run.decided=true;this.onDecision(caption,true);}
  }
  /** A six flies towards us, so it passes in front of the scoreboard: copy the
   * ball from the picture on to the layer above. */
  private drawAir(run?:Running){
    const g=this.sky,b=run&&PLAYS[run.kind].sign==='six'?this.screen.near:null,{W}=this.screen;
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
    const away=run?t-run.timing.contact:0;
    const shown=run&&(run.kind==='six-car'?[CAR_PARK.from,CAR_PARK.to] as const:OUTFIELD[run.kind]);
    if(shown&&away>shown[0]&&away<shown[1])return;
    g.fillStyle='rgba(12,48,18,.86)';g.strokeStyle='#f4f1e0';
    g.beginPath();g.ellipse(30,27,28.5,25.5,0,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#b9a557';g.fillRect(28,19,4,13);
    g.fillStyle='#8fb4ff';
    for(const [x,y] of MAP_FIELD[this.field])g.fillRect(x-1,y-1,3,3);
    if(!run||t<run.timing.contact)return;
    const u=Math.min(1,t-run.timing.contact),{kind,side}=run,runs=kind==='runs1'||kind==='run-out'?1:kind==='runs2'?2:kind==='runs3'?3:0;
    const ends:Partial<Record<PlayKind,readonly [number,number]>>={six:[36,54],'six-car':[36,54],'six-pull':[59,26],'six-ramp':[32,0],four:[30-side*23,44],'four-cut':[6,10],'four-pull':[57,34],
      caught:[30+side*17,25],block:[28,25],pad:[30,22],lbw:[30,22],'caught-slip':[25,12],'caught-bowled':[27,32]};
    const [x,y]=runs?[30+side*(12+runs*3),24+runs*2]:ends[kind]??[30,10];
    g.strokeStyle='#ffd93b';g.beginPath();g.moveTo(30,20);g.lineTo(30+(x-30)*u,20+(y-20)*u);g.stroke();
    g.fillStyle='#ff4b3a';g.fillRect(29+(x-30)*u,19+(y-20)*u,3,3);
  }
}
