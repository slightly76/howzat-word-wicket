import { animationsAllowed, animationMultiplier, type AnimationSpeed } from '../game/settings';
import type { Delivery } from '../game/over';
import { CommentatorPicture } from '../pitch/portraits';

export type CommentaryMood = 'neutral' | 'pleased' | 'concerned' | 'out';

export function commentaryMood(delivery?: Pick<Delivery,'outcome'|'runs'>, dismissed=false): CommentaryMood {
  if(dismissed)return 'out';
  if(delivery?.outcome==='appeal')return 'concerned';
  if(delivery && delivery.runs>0)return 'pleased';
  return 'neutral';
}

/** Time between letters as the spoken line is typed out. */
export const TYPE_MS=36;
export function speechDuration(message:string):number {
  return Math.min(2400,Math.max(550,message.length*TYPE_MS));
}

export function mouthOpen(elapsed:number,duration:number):boolean {
  return elapsed>=0 && elapsed<duration && Math.floor(elapsed/115)%4!==0 && Math.floor(elapsed/115)%4!==3;
}

/** Type a line out. Every letter is laid out from the start and only becomes
 * visible in turn, so words never jump between rows as they appear. */
export function typeLine(line:HTMLElement,message:string,speed:AnimationSpeed){
  if(!animationsAllowed(speed)){line.textContent=message;return;}
  const step=TYPE_MS*animationMultiplier(speed);
  line.replaceChildren(...[...message].map((letter,i)=>{
    const span=document.createElement('span');
    span.textContent=letter;
    span.style.animationDelay=`${Math.round(i*step)}ms`;
    return span;
  }));
}

export class Commentator {
  private message='';
  private mood:CommentaryMood='neutral';
  private frame=0;
  private readonly picture:CommentatorPicture;
  constructor(canvas:HTMLCanvasElement){
    this.picture=new CommentatorPicture(canvas);
    if(this.picture.ready)this.picture.draw(this.mood);
  }
  show(message:string,mood:CommentaryMood,replay=false,speed:AnimationSpeed='normal'){
    if(!replay && this.message===message && this.mood===mood)return;
    this.message=message;this.mood=mood;
    cancelAnimationFrame(this.frame);
    const {picture}=this;
    if(!picture.ready)return;
    picture.draw(mood);
    if(!message || !animationsAllowed(speed))return;
    const start=performance.now(),duration=speechDuration(message);
    let showing=false;
    const tick=(now:number)=>{
      const elapsed=(now-start)/animationMultiplier(speed);
      const open=mouthOpen(elapsed,duration)&&elapsed<duration;
      if(open!==showing)picture.draw(mood,showing=open);
      if(elapsed<duration)this.frame=requestAnimationFrame(tick);
    };
    this.frame=requestAnimationFrame(tick);
  }
}
