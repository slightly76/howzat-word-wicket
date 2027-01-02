import { animationsAllowed, animationMultiplier, type AnimationSpeed } from '../game/settings';
import type { Delivery } from '../game/over';
import type { BowlingStyle } from '../game/bowling';
import type { FieldSetting } from './fieldSettings';

export type CommentaryMood = 'neutral' | 'pleased' | 'concerned' | 'out';

export function commentaryMood(delivery?: Pick<Delivery,'outcome'|'runs'>, dismissed=false): CommentaryMood {
  if(dismissed)return 'out';
  if(delivery?.outcome==='appeal')return 'concerned';
  if(delivery && delivery.runs>0)return 'pleased';
  return 'neutral';
}

const BOWLING_COMMENTARY:Record<BowlingStyle,string>={
  medium:'Medium pace',fast:'Fast bowling',swing:'Swing bowling',spin:'Spin bowling',
};
const FIELD_COMMENTARY:Record<FieldSetting,string>={
  balanced:'Balanced field',attacking:'Attacking field',defensive:'Defensive field',
};

export function overCommentary(style:BowlingStyle,field:FieldSetting,wordLength:number,
  resumed:boolean,occasion:'opening'|'rotation'|'new-attack',previousField?:FieldSetting):string {
  const bowler=BOWLING_COMMENTARY[style];
  const introduction=occasion==='opening'?`${bowler} to open.`:
    occasion==='new-attack'?`New attack: ${bowler.toLowerCase()}.`:`${bowler} from the other end.`;
  const formation=previousField===field?`Still a ${FIELD_COMMENTARY[field].toLowerCase()}.`:`${FIELD_COMMENTARY[field]}.`;
  const word=resumed?`Resume your ${wordLength}-letter word; see earlier guesses.`:`Find a ${wordLength}-letter word.`;
  return `${introduction} ${formation} ${word}`;
}

export function speechDuration(message:string):number {
  return Math.min(2400,Math.max(550,message.length*24));
}

export function mouthOpen(elapsed:number,duration:number):boolean {
  return elapsed>=0 && elapsed<duration && Math.floor(elapsed/115)%4!==0 && Math.floor(elapsed/115)%4!==3;
}

// Original 62 × 46 pixel-art portrait: a commentator in the pavilion.
function drawPortrait(g:CanvasRenderingContext2D,mood:CommentaryMood,talking=false){
  const r=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  r(0,0,62,46,'#a4c5d8');r(0,17,62,19,'#588758');r(0,19,62,4,'#436b50');
  r(4,11,15,9,'#9a8a7a');r(2,9,19,3,'#555f69');r(6,14,3,5,'#405553');r(12,14,3,5,'#405553');
  r(45,11,15,9,'#c1b5a3');r(43,9,17,3,'#646e76');r(47,14,3,5,'#405553');r(53,14,3,5,'#405553');
  r(0,32,62,14,'#263f35');r(0,0,2,46,'#35463e');r(60,0,2,46,'#35463e');r(0,0,62,2,'#35463e');
  r(19,32,24,11,'#283944');r(17,35,4,8,'#283944');r(43,35,4,8,'#283944');r(23,32,16,11,'#41515a');r(26,32,10,11,'#e1ded4');r(29,34,4,9,'#8a594b');
  r(27,27,8,7,'#b88363');r(23,11,16,17,'#d1a17c');r(25,13,12,15,'#dcb28f');
  r(23,10,16,4,'#a4a8a4');r(22,12,4,9,'#858e8e');r(36,11,4,7,'#858e8e');
  r(23,9,16,2,'#36454a');r(21,11,2,8,'#36454a');r(39,11,2,8,'#36454a');r(19,18,5,9,'#263338');r(39,18,5,9,'#263338');
  if(mood==='concerned'||mood==='out'){
    r(26,16,3,1,'#7e6960');r(34,16,3,1,'#7e6960');r(29,15,1,1,'#7e6960');r(33,15,1,1,'#7e6960');
  }else if(mood==='pleased'){
    r(26,16,4,1,'#8b7567');r(33,16,4,1,'#8b7567');
  }
  r(25,18,5,1,'#475259');r(32,18,5,1,'#475259');r(30,19,2,1,'#475259');
  r(26,20,2,mood==='out'?1:2,'#283837');r(34,20,2,mood==='out'?1:2,'#283837');
  r(29,22,2,2,'#ae7e5e');
  if(talking){
    r(28,25,5,3,'#775746');r(29,25,3,1,'#f0d7bd');
  }else if(mood==='pleased'){
    r(28,25,1,1,'#775746');r(29,26,4,1,'#775746');r(33,25,1,1,'#775746');
  }else if(mood==='out'){
    r(28,27,1,1,'#775746');r(29,26,4,1,'#775746');r(33,27,1,1,'#775746');
  }else r(29,26,5,1,'#775746');
  r(39,26,2,3,'#263338');r(35,28,6,2,'#263338');r(34,28,3,2,'#1e282c');
  r(0,42,62,4,'#746653');r(0,42,62,1,'#b2a48e');r(44,39,8,3,'#ddd9ce');r(47,35,3,4,'#ddd9ce');
}

export class Commentator {
  private message='';
  private mood:CommentaryMood='neutral';
  private frame=0;
  private readonly context:CanvasRenderingContext2D|null;
  constructor(canvas:HTMLCanvasElement){
    this.context=canvas.getContext('2d');
    if(this.context)drawPortrait(this.context,this.mood);
  }
  show(message:string,mood:CommentaryMood,replay=false,speed:AnimationSpeed='normal'){
    if(!replay && this.message===message && this.mood===mood)return;
    this.message=message;this.mood=mood;
    cancelAnimationFrame(this.frame);
    const g=this.context;
    if(!g)return;
    drawPortrait(g,mood);
    if(!message || !animationsAllowed(speed))return;
    const start=performance.now(),duration=speechDuration(message);
    const tick=(now:number)=>{
      const elapsed=(now-start)/animationMultiplier(speed);
      drawPortrait(g,mood,mouthOpen(elapsed,duration));
      if(elapsed<duration)this.frame=requestAnimationFrame(tick);
    };
    this.frame=requestAnimationFrame(tick);
  }
}
