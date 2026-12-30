import Phaser from 'phaser';
import type { Outcome } from '../game/over';
import { SHOT_MOTION_SCALE } from '../ui/shotOverlay';

/** Original, deliberately temporary pixel-art wicket. The animation is feedback,
 * not an input/timing mechanic; the rules engine determines the result first.
 */
export class StadiumScene extends Phaser.Scene {
  private bowler?: Phaser.GameObjects.Container;
  private batter?: Phaser.GameObjects.Container;
  private bat?: Phaser.GameObjects.Container;
  private ball?: Phaser.GameObjects.Rectangle;
  private stumps?: Phaser.GameObjects.Container;
  private active: Phaser.Tweens.Tween[] = [];
  constructor() { super('stadium'); }
  create() {
    const g = this.add.graphics();
    const rect = (x:number,y:number,w:number,h:number,colour:number)=>g.fillStyle(colour).fillRect(x,y,w,h);
    rect(0,0,320,104,0xafd1c8);
    rect(13,14,70,26,0xb69067);rect(9,12,78,4,0x774833);rect(17,9,60,4,0x774833);
    for(let x=19;x<76;x+=12)rect(x,19,7,14,0x384c46);
    rect(234,18,71,22,0xd5c9a0);rect(230,16,78,4,0x66563e);
    for(let x=239;x<303;x+=12)rect(x,23,7,13,0x384c46);
    rect(0,34,320,11,0x36534a);
    for(let y=35;y<44;y+=4)for(let x=2;x<320;x+=5)rect(x,y,3,3,[0xe6d9ac,0xc78053,0x769b8c,0x253b38][(x*3+y)%4]);
    rect(0,45,320,59,0x42794e);
    for(let x=0;x<320;x+=40)rect(x,45,20,59,0x4b8b57);
    rect(72,66,184,27,0xb9a478);rect(72,66,184,2,0xd5c293);
    rect(83,67,2,25,0xf5e6b9);rect(243,67,2,25,0xf5e6b9);
    const player=(x:number,y:number,hat:number)=>{
      const body=this.add.graphics();
      const r=(a:number,b:number,w:number,h:number,c:number)=>body.fillStyle(c).fillRect(a,b,w,h);
      r(-3,-19,6,6,0xd8a47b);r(-5,-21,10,3,hat);
      r(-5,-13,10,10,0xf0e7ce);r(-7,-11,2,8,0xd8a47b);r(5,-11,2,8,0xd8a47b);
      r(-4,-3,3,9,0xfaf4dd);r(1,-3,3,9,0xfaf4dd);r(-5,6,4,2,0x35403a);r(1,6,5,2,0x35403a);
      return this.add.container(x,y,[body]);
    };
    this.bowler=player(74,79,0xe6dab4);
    this.batter=player(224,79,0x283b40);
    const batSprite=this.add.rectangle(0,8,3,19,0xb47742);
    this.bat=this.add.container(230,72,[batSprite]);
    const wicket=(x:number)=>{
      const bars=[] as Phaser.GameObjects.Rectangle[];
      for(let i=0;i<3;i++) bars.push(this.add.rectangle(i*3,0,2,17,0xf0dfb3));
      bars.push(this.add.rectangle(3,-9,9,2,0xf4e8cb));
      return this.add.container(x,79,bars);
    };
    wicket(89);this.stumps=wicket(245);
    player(94,57,0x3c3e39); // umpire
    player(278,63,0x6c5037); // fielder
    this.ball=this.add.rectangle(78,68,4,4,0xad3d38).setVisible(false);
  }
  playShot(outcome:Outcome, out:boolean) {
    if(!this.bowler||!this.batter||!this.bat||!this.ball||!this.stumps)return false;
    const bowler=this.bowler,bat=this.bat,ball=this.ball,stumps=this.stumps;
    for(const tween of this.active)tween.stop();
    this.active=[];
    bowler.setPosition(74,79);bat.setAngle(0);stumps.setAngle(0);
    ball.setVisible(false).setPosition(78,68);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
    const tween=(config:Phaser.Types.Tweens.TweenBuilderConfig & {duration:number})=>
      this.active.push(this.tweens.add({...config,duration:config.duration*SHOT_MOTION_SCALE}));
    tween({targets:bowler,x:96,duration:170,delay:100,onComplete:()=>{
      ball.setVisible(true).setPosition(103,68);
      tween({targets:ball,x:164,y:88,duration:165,onComplete:()=>{
        tween({targets:ball,x:224,y:73,duration:180,onComplete:()=>{
          if(outcome==='appeal'){
            tween({targets:ball,x:248,y:78,duration:100,onComplete:()=>{
              if(out)tween({targets:stumps,angle:70,duration:180});
              ball.setVisible(false);
            }});
          }else{
            tween({targets:bat,angle:-95,duration:100,yoyo:true});
            const boundary=outcome==='four'||outcome==='six';
            tween({targets:ball,x:boundary?320:282,y:outcome==='six'?-5:boundary?52:89,duration:280,onComplete:()=>ball.setVisible(false)});
          }
        }});
      }});
      tween({targets:bowler,x:74,duration:400});
    }});
    return true;
  }
}
