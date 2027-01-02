import Phaser from 'phaser';
import type { Delivery, PartnerHint } from '../game/over';
import type { BowlingStyle } from '../game/bowling';
import type { WordLength } from '../game/words';
import { FIELD_FORMATIONS, FIELD_SETTINGS, type FieldSetting, type FieldPosition } from '../ui/fieldSettings';
import { deliveryFlight, deliveryTarget, DELIVERY_PROFILES, RELEASE, STRIKER_ORIGIN, NON_STRIKER_ORIGIN, type Position } from '../ui/deliveryMotion';
import { bowlingPose, followThroughMs } from '../ui/bowlingPose';
import { fieldingState, FIELDING_TIMELINE, FIELDING_TIME_SCALE, type FieldingKind, type FieldingState } from '../ui/fieldingPose';
import { runnerPose, runningBatTip, RUN_CREASE, RUN_TIMELINE, RUNNING_TIME_SCALE, partnerPose, PARTNER_TIMELINE_MS, PARTNER_MEET_MS, PARTNER_REVEAL_MS, PARTNER_RETURN_MS, type RunnerPose, type RunCount } from '../ui/runningPose';
import { keeperState, keeperBall, KEEPER_POST_MS, KEEPER_TIME_SCALE, type KeeperPose, type KeeperAction } from '../ui/keeperPose';
import { battingPose, batPoint, type BattingAction } from '../ui/battingPose';
import { chooseStroke, strokeFlight, outfieldView, SHOT_EXIT_MS, CAUGHT_EXIT_MS, type Stroke } from '../ui/shotDirection';
import { SHOT_MOTION_SCALE } from '../ui/shotOverlay';
import { animationMultiplier, animationsAllowed, type AnimationSpeed } from '../game/settings';
import { FOUR_SIGNAL_MS } from '../ui/umpirePose';
import { shotVisual, dotBallAction, umpireSignalForVisual, boundarySignalCaption, isDismissalVisual, isBowledVisual, dismissalCaption, type DismissalVisual, type ShotVisual } from '../ui/shotVisual';

import { UmpireInset } from './UmpireInset';
import { CarParkCutaway } from './CarParkCutaway';
import { SpectatorCrowd } from './SpectatorCrowd';
import type { SoundCue } from '../ui/sound';
import { crowdCue, crowdPlacard, OUT_FIELD_ROPE_EDGE, CROWD_REACTION_MS, type CrowdCue } from '../ui/crowdReaction';

type Player = { body: Phaser.GameObjects.Container; core: Phaser.GameObjects.Graphics; legs: Phaser.GameObjects.Graphics; arms: Phaser.GameObjects.Graphics; padded?:boolean };
type CloseFielder = {body:Phaser.GameObjects.Container;graphic:Phaser.GameObjects.Graphics;position:FieldPosition};
type FieldGroup = {farBody:Phaser.GameObjects.Container;nearBody:Phaser.GameObjects.Container;slip?:CloseFielder};
type Wicket = { body:Phaser.GameObjects.Container; stumps:Phaser.GameObjects.Container[]; bails:Phaser.GameObjects.Rectangle[] };
type Motion = Phaser.Types.Tweens.TweenBuilderConfig & {duration:number};

/** Original pixel-art pitch and outfield. All scenes are visual feedback only;
 * neither the animation nor the cutaway can change the innings. */
/** What the bat sounds like when the ball reaches it. Leaves and misses are silent. */
const CONTACT_SOUND:Partial<Record<BattingAction,SoundCue>>={strike:'bat',power:'power',defend:'block',edge:'edge',pad:'pad'};

export class StadiumScene extends Phaser.Scene {
  private pitch!: Phaser.GameObjects.Container;
  private outfield!: Phaser.GameObjects.Container;
  private pitchCrowd!: SpectatorCrowd;
  private outfieldCrowd!: SpectatorCrowd;
  private crowdReacted=false;
  private verdictGiven=false;
  private bowler!: Player;
  private bowlingGraphic!: Phaser.GameObjects.Graphics;
  private batter!: Player;
  private nonStriker!: Player;
  private fielder!: Player;
  private fieldingGraphic!: Phaser.GameObjects.Graphics;
  private keeperGraphic!: Phaser.GameObjects.Graphics;
  private readonly fieldGroups=new Map<FieldSetting,FieldGroup>();
  private activeField:FieldSetting='balanced';
  private dotsPlayed = 0;
  private bat!: Phaser.GameObjects.Container;
  private battingGraphic!: Phaser.GameObjects.Graphics;
  private runningGraphic!: Phaser.GameObjects.Graphics;
  private runningBehindBowler!: Phaser.GameObjects.Graphics;
  private partnerBubble!: Phaser.GameObjects.Container;
  private partnerBubbleTitle!: Phaser.GameObjects.Text;
  private partnerBubbleLetter!: Phaser.GameObjects.Text;
  private activeLength:WordLength=5;
  private battingAction:BattingAction='strike';
  private stroke?:Stroke;
  private outfieldMirrored=false;
  private outfieldLane=0;
  private ball!: Phaser.GameObjects.Rectangle;
  private ballShadow!: Phaser.GameObjects.Rectangle;
  private fieldBall!: Phaser.GameObjects.Rectangle;
  private fieldBallShadow!: Phaser.GameObjects.Rectangle;
  private umpire!: UmpireInset;
  private carPark!: CarParkCutaway;
  private bowlingWicket!: Wicket;
  private stumps!: Wicket;
  private active: Phaser.Tweens.Tween[] = [];
  private shotId = 0;
  private pendingBoundaryCaption?:string;
  private ready = false;
  private motionMultiplier=1;
  stopAnimation(){
    this.shotId++;
    for(const tween of this.active)tween.stop();
    this.active=[];
  }
  canPlay(speed:AnimationSpeed):boolean{return this.ready&&animationsAllowed(speed);}
  /** Clear any shot and show the players waiting for the next ball. */
  rest(field:FieldSetting,style:BowlingStyle,length:WordLength){
    if(!this.ready)return;
    this.activeLength=length;
    this.reset(field,style);
  }
  constructor(private readonly onReady?:()=>void, private readonly onDecision?:(caption:string,final?:boolean)=>void, private readonly onSound?:(cue:SoundCue)=>void) { super('stadium'); }

  private graphics(parent: Phaser.GameObjects.Container) {
    const g=this.add.graphics();
    parent.add(g);
    return g;
  }
  private rect(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,colour:number){
    g.fillStyle(colour).fillRect(x,y,w,h);
  }
  private drawLegs(player:Player, frame=0){
    const g=player.legs;g.clear();
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,x,y,w,h,c);
    if(frame===0){
      r(-4,-3,3,9,0xfaf4dd);r(1,-3,3,9,0xfaf4dd);
      r(-5,6,4,2,0x35403a);r(1,6,5,2,0x35403a);
      if(player.padded){r(-4,-3,3,9,0xece9d9);r(1,-3,3,9,0xece9d9);r(-3,-2,1,7,0xbebbae);r(2,-2,1,7,0xbebbae);}
    }else{
      const direction=frame===1?1:-1;
      r(-4,-3,3,5,0xfaf4dd);r(1,-3,3,5,0xfaf4dd);
      r(-4-3*direction,2,3,4,0xfaf4dd);r(1+3*direction,2,3,4,0xfaf4dd);
      r(-5-3*direction,6,5,2,0x35403a);r(1+3*direction,6,5,2,0x35403a);
    }
  }
  private player(parent:Phaser.GameObjects.Container,x:number,y:number,hat:number,padded=false):Player {
    const body=this.add.container(x,y);
    parent.add(body);
    const g=this.graphics(body),legs=this.graphics(body),arms=this.graphics(body);
    const r=(a:number,b:number,w:number,h:number,c:number)=>this.rect(g,a,b,w,h,c);
    r(-3,-19,6,6,0xd8a47b);r(-5,-21,10,3,hat);
    r(-5,-13,10,10,0xf0e7ce);
    const player={body,core:g,legs,arms,padded};this.drawLegs(player);this.drawArms(player);
    return player;
  }
  private drawCloseFielder(fielder:CloseFielder,pose:'ready'|'catch'|'cheer'='ready'){
    const {body,graphic:g,position}=fielder;
    g.clear();
    body.setPosition(position.x,position.y-(pose==='ready'?0:2));
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,x,y,w,h,c);
    r(-6,-17,10,3,0xe6dab4);r(-4,-15,6,6,0xd8a47b);
    r(-5,-9,10,8,0xf0e7ce);
    g.lineStyle(3,0xfaf4dd).lineBetween(-3,-2,-7,5);
    g.lineStyle(3,0xfaf4dd).lineBetween(3,-2,7,5);
    r(-9,5,5,2,0x35403a);r(5,5,5,2,0x35403a);
    if(pose==='catch'){
      g.lineStyle(2,0xd8a47b).lineBetween(-4,-7,-11,-9);
      g.lineStyle(2,0xd8a47b).lineBetween(4,-7,-10,-8);
      r(-12,-10,4,3,0xd8a47b);
    }else if(pose==='cheer'){
      g.lineStyle(2,0xf0e7ce).lineBetween(-4,-7,-9,-20);
      g.lineStyle(2,0xf0e7ce).lineBetween(4,-7,8,-21);
      r(-10,-21,3,3,0xd8a47b);r(7,-22,3,3,0xd8a47b);
    }else{
      g.lineStyle(2,0xd8a47b).lineBetween(-5,-7,-7,-2);
      g.lineStyle(2,0xd8a47b).lineBetween(4,-7,1,-2);
      r(-6,-3,6,3,0xd8a47b);
    }
  }
  private createFieldGroups(farLayer:Phaser.GameObjects.Container,nearLayer:Phaser.GameObjects.Container){
    for(const setting of FIELD_SETTINGS){
      const farBody=this.add.container(0,0).setVisible(setting==='balanced');
      const nearBody=this.add.container(0,0).setVisible(setting==='balanced');
      farLayer.add(farBody);nearLayer.add(nearBody);
      const group:FieldGroup={farBody,nearBody};
      for(const position of FIELD_FORMATIONS[setting]){
        // Field positions use the same baseline as the bowler (y=79).
        // Far-side fielders must not cover the bowler's run-up.
        const body=position.y<79?farBody:nearBody;
        if(position.role==='slip'||position.role==='close'){
          const sprite=this.add.container(position.x,position.y).setScale(position.scale);
          body.add(sprite);
          const fielder={body:sprite,graphic:this.graphics(sprite),position};
          this.drawCloseFielder(fielder);
          if(position.primary)group.slip=fielder;
        }else this.player(body,position.x,position.y,0xe6dab4).body.setScale(position.scale);
      }
      this.fieldGroups.set(setting,group);
    }
  }
  private setField(setting:FieldSetting){
    this.activeField=setting;
    for(const [name,group] of this.fieldGroups){
      group.farBody.setVisible(name===setting);group.nearBody.setVisible(name===setting);
      if(group.slip)this.drawCloseFielder(group.slip);
    }
  }
  private drawArms(player:Player,pose:'normal'|'overhead'|'forward'='normal'){
    const g=player.arms;g.clear();
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,x,y,w,h,c);
    if(pose==='normal'){r(-7,-11,2,8,0xd8a47b);r(5,-11,2,8,0xd8a47b);return;}
    const h=pose==='overhead'?{x:6,y:-25}:{x:11,y:-12};
    for(const x of [-5,5]){
      g.lineStyle(3,0xf0e7ce).beginPath().moveTo(x,-11).lineTo(h.x,h.y).strokePath();
    }
    r(h.x-2,h.y-2,5,4,0xd8a47b);
  }
  private drawBowling(style:BowlingStyle,time:number){
    const p=bowlingPose(style,time),g=this.bowlingGraphic,player=this.bowler;
    const x=p.hip.x,y=79;
    player.body.setPosition(x,y);
    player.core.setVisible(false);player.legs.setVisible(false);player.arms.setVisible(false);
    g.clear().setVisible(true);
    const r=(a:number,b:number,w:number,h:number,c:number)=>this.rect(g,Math.round(a-x),Math.round(b-y),w,h,c);
    const line=(a:Position,b:Position,c:number,w:number)=>g.lineStyle(w,c).lineBetween(Math.round(a.x-x),Math.round(a.y-y),Math.round(b.x-x),Math.round(b.y-y));
    const limb=(a:Position,b:Position,c:Position,colour:number,w=3)=>{line(a,b,colour,w);line(b,c,colour,w);};
    // Far limbs behind the torso, near limbs above it. The whole bowler
    // remains behind the foreground non-striker throughout the run-up.
    limb({x:p.hip.x+1,y:p.hip.y},p.kb,p.back,0xd8d7c6);
    r(p.back.x-2,p.back.y-1,5,2,0x36433c);
    line({x:p.sh.x-2,y:p.sh.y+1},p.far[0],0xdad9c7,3);
    line(p.far[0],p.far[1],0xc78f67,2);
    limb({x:p.hip.x-1,y:p.hip.y},p.kf,p.front,0xfaf4dd);
    r(p.front.x-2,p.front.y-1,6,2,0x36433c);
    line(p.hip,p.sh,0xf0e7ce,7);
    r(p.sh.x-3,p.sh.y-1,7,3,0xfaf4dd);
    r(p.head.x-3,p.head.y-3,6,6,0xd8a47b);
    r(p.head.x-4,p.head.y-5,8,3,0xe6dab4);r(p.head.x+2,p.head.y-3,4,1,0xe6dab4);
    r(p.head.x+2,p.head.y,1,1,0x4c4137);
    line(p.sh,p.near[0],0xfaf4dd,3);line(p.near[0],p.near[1],0xd8a47b,2);
    r(p.near[1].x-1,p.near[1].y-1,3,3,0xd8a47b);
    if(time<DELIVERY_PROFILES[style].approachMs)r(p.near[1].x-2,p.near[1].y-2,4,4,0xad3d38);
  }
  private resetBowlerGraphic(){
    this.bowlingGraphic.clear().setVisible(false);
    this.bowler.core.setVisible(true);this.bowler.legs.setVisible(true);this.bowler.arms.setVisible(true);
  }
  private drawBatting(progress=0,follow=0,recover=0){
    const p=battingPose(this.activeLength,progress,follow,this.battingAction,recover,this.stroke);
    const g=this.battingGraphic;g.clear().setVisible(true);
    this.batter.core.setVisible(false);this.batter.legs.setVisible(false);this.batter.arms.setVisible(false);this.bat.setVisible(false);
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,Math.round(x),Math.round(y),w,h,c);
    const line=(a:{x:number;y:number},b:{x:number;y:number},c:number,w:number)=>g.lineStyle(w,c).lineBetween(Math.round(a.x),Math.round(a.y),Math.round(b.x),Math.round(b.y));
    for(const [hip,knee,foot] of [[{x:p.hips.x+3,y:p.hips.y},p.kneeBack,p.back],[{x:p.hips.x-3,y:p.hips.y},p.kneeFront,p.front]]){
      line(hip,knee,0xf1ead7,4);line(knee,{x:foot.x,y:foot.y-1},0xe7e6d7,4);
      line({x:knee.x-1,y:knee.y+1},{x:foot.x-1,y:foot.y-1},0xb7bcb1,1);
      r(foot.x-3,foot.y-1,6,2,0x35403a);
    }
    line({x:p.shoulders.x,y:p.shoulders.y+1},p.hips,0xf0e7ce,7);
    r(p.shoulders.x-3,p.shoulders.y,7,3,0xfaf4dd);
    r(p.head.x-3,p.head.y,6,6,0xd8a47b);r(p.head.x-5,p.head.y-3,9,4,0x283b40);r(p.head.x-6,p.head.y,10,2,0x283b40);
    r(p.head.x-4,p.head.y+2,2,1,0x3b3d38);
    line({x:p.head.x-5,y:p.head.y+2},{x:p.head.x-5,y:p.head.y+5},0x8e9d9a,1);
    line({x:p.head.x-5,y:p.head.y+5},{x:p.head.x,y:p.head.y+5},0x8e9d9a,1);
    line({x:p.shoulders.x+2,y:p.shoulders.y+2},p.farElbow,0xf0e7ce,3);line(p.farElbow,p.grip,0xd8a47b,2);
    line({x:p.shoulders.x-2,y:p.shoulders.y+2},p.nearElbow,0xf9f2db,3);line(p.nearElbow,p.grip,0xd8a47b,2);
    line(batPoint(p.grip,p.angle,-3),batPoint(p.grip,p.angle,4),0x5b4836,2);
    line(batPoint(p.grip,p.angle,4),batPoint(p.grip,p.angle,17),0xb47742,4);
    const a=batPoint(p.grip,p.angle,5),b=batPoint(p.grip,p.angle,16);line({x:a.x-1,y:a.y},{x:b.x-1,y:b.y},0xd1a36c,1);
    r(p.grip.x-2,p.grip.y-2,4,3,0xf6f1e2);r(p.grip.x-1,p.grip.y+1,3,2,0xd0d4c9);
  }
  private finishStroke(duration=150){
    const stroke={progress:0};
    this.motion({targets:stroke,progress:1,duration,ease:'Sine.easeOut',
      onUpdate:()=>this.drawBatting(1,stroke.progress),
      onComplete:()=>this.drawBatting(1,1)});
  }
  private wicket(x:number):Wicket{
    const parent=this.add.container(x,87);
    this.pitch.add(parent);
    const stumps=Array.from({length:3},(_,i)=>{
      const wood=this.add.rectangle(0,-8.5,2,17,0xf0dfb3);
      const stump=this.add.container(i*3,0,[wood]);
      parent.add(stump);
      return stump;
    });
    const bails=[1.5,4.5].map(offset=>{
      const bail=this.add.rectangle(offset,-18,4,2,0xf4e8cb);
      parent.add(bail);return bail;
    });
    return {body:parent,stumps,bails};
  }
  private resetWicket(){
    this.bowlingWicket.body.setVisible(true);this.stumps.body.setVisible(true);
    this.stumps.stumps.forEach((stump,i)=>stump.setPosition(i*3,0).setAngle(0));
    this.stumps.bails.forEach((bail,i)=>bail.setPosition(1.5+i*3,-18).setAngle(0));
  }
  private breakWicket(uprooted:boolean){
    this.stumps.stumps.forEach((stump,i)=>{
      if(uprooted&&i===2){
        this.motion({targets:stump,x:17,y:-13,angle:55,duration:170,ease:'Sine.easeOut',onComplete:()=>{
          this.motion({targets:stump,x:24,y:0,angle:84,duration:200,ease:'Quad.easeIn'});
        }});
      }else{
        this.motion({targets:stump,angle:[-4,7,11][i],duration:110,ease:'Sine.easeOut',onComplete:()=>{
          this.motion({targets:stump,angle:[-2,3,5][i],duration:180});
        }});
      }
    });
    this.stumps.bails.forEach((bail,i)=>{
      const direction=i===0?-1:1;
      this.motion({targets:bail,x:bail.x+direction*9,y:-32,angle:direction*100,duration:140,ease:'Sine.easeOut',onComplete:()=>{
        this.motion({targets:bail,x:bail.x+direction*7,y:-1,angle:direction*230,duration:220,ease:'Quad.easeIn'});
      }});
    });
  }
  create() {
    this.pitch=this.add.container(0,0);
    this.outfield=this.add.container(0,0).setVisible(false);
    const g=this.graphics(this.pitch);
    const rect=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,x,y,w,h,c);
    rect(0,0,320,104,0xafd1c8);
    rect(13,14,70,26,0xb69067);rect(9,12,78,4,0x774833);rect(17,9,60,4,0x774833);
    for(let x=19;x<76;x+=12)rect(x,19,7,14,0x384c46);
    rect(234,18,71,22,0xd5c9a0);rect(230,16,78,4,0x66563e);
    for(let x=239;x<303;x+=12)rect(x,23,7,13,0x384c46);
    rect(0,34,320,11,0x36534a);
    rect(0,45,320,59,0x42794e);
    for(let x=0;x<320;x+=40)rect(x,45,20,59,0x4b8b57);
    rect(72,66,184,27,0xb9a478);rect(72,66,184,2,0xd5c293);
    // Popping creases face the middle of the pitch and extend across both running lanes.
    rect(RUN_CREASE.left,66,2,34,0xf5e6b9);rect(RUN_CREASE.right,66,2,34,0xf5e6b9);
    this.pitchCrowd=new SpectatorCrowd(this,this.pitch,'pitch');
    // The umpire and far-side fielders sit behind the bowler and runners.
    this.player(this.pitch,94,57,0x3c3e39);
    const farFields=this.add.container(0,0);this.pitch.add(farFields);
    // Far-side runners pass behind both wickets and the bowler.
    // The near-side running layer is added above all three.
    this.runningBehindBowler=this.graphics(this.pitch).setVisible(false);
    this.bowlingWicket=this.wicket(89);this.stumps=this.wicket(245);
    this.bowler=this.player(this.pitch,74,79,0xe6dab4);
    this.bowlingGraphic=this.graphics(this.bowler.body).setVisible(false);
    const nearFields=this.add.container(0,0);this.pitch.add(nearFields);
    this.createFieldGroups(farFields,nearFields);
    this.keeperGraphic=this.graphics(this.pitch);
    this.drawKeeper(keeperState(5,'medium',0,'defend').p);
    this.nonStriker=this.player(this.pitch,NON_STRIKER_ORIGIN.x,NON_STRIKER_ORIGIN.y,0x283b40,true);
    this.batter=this.player(this.pitch,STRIKER_ORIGIN.x,STRIKER_ORIGIN.y,0x283b40,true);
    const batSprite=this.add.rectangle(0,8,3,19,0xb47742);
    this.bat=this.add.container(6,-7,[batSprite]);this.batter.body.add(this.bat);
    const otherBat=this.add.rectangle(2,2,3,10,0xb47742);this.nonStriker.body.add(otherBat);
    this.battingGraphic=this.graphics(this.batter.body);
    this.runningGraphic=this.graphics(this.pitch).setVisible(false);
    // Created after the bowler so the foreground non-striker occludes him.
    this.drawBatting();
    this.ballShadow=this.add.rectangle(78,87,5,2,0x756b4e).setVisible(false);this.pitch.add(this.ballShadow);
    this.ball=this.add.rectangle(78,68,4,4,0xad3d38).setVisible(false);this.pitch.add(this.ball);

    // The chat bubble sits in the sky, above all pitch actors.
    this.partnerBubble=this.add.container(0,0).setVisible(false);this.pitch.add(this.partnerBubble);
    const bubble=this.graphics(this.partnerBubble);
    this.rect(bubble,111,4,98,31,0x1c392f);
    this.rect(bubble,112,5,96,29,0xf4e8cb);
    bubble.fillStyle(0xf4e8cb).fillPoints([{x:139,y:33},{x:151,y:33},{x:146,y:43}],true);
    this.partnerBubbleTitle=this.add.text(160,13,'',{fontFamily:'monospace',fontSize:'9px',fontStyle:'bold',color:'#233d32'}).setOrigin(.5);
    this.partnerBubbleLetter=this.add.text(160,24,'',{fontFamily:'monospace',fontSize:'14px',fontStyle:'bold',color:'#233d32'}).setOrigin(.5);
    this.partnerBubble.add([this.partnerBubbleTitle,this.partnerBubbleLetter]);

    // Separate outfield camera: the wicket is off to the left, the rope and
    // spectator bank are clearly visible at the right of the cutaway.
    const f=this.graphics(this.outfield);
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(f,x,y,w,h,c);
    r(0,0,320,104,0xafd1c8);
    r(0,30,320,11,0x36594b);r(0,41,320,63,0x42794e);
    for(let x=0;x<320;x+=40)r(x,41,20,63,0x4b8b57);
    r(265,41,55,63,0xa5a076);r(273,37,47,67,0x715b43);
    for(let tier=0;tier<7;tier++){
      const y=38+tier*9;r(275,y+7,45,2,0x4f4938);
    }
    r(260,41,3,63,0x665e45);r(258,41,3,63,0xece2bd);
    for(let y=42;y<104;y+=9)r(259,y,2,5,0xf8edd1);
    this.outfieldCrowd=new SpectatorCrowd(this,this.outfield,'outfield');
    this.fieldBallShadow=this.add.rectangle(-8,86,5,2,0x376746).setVisible(false);this.outfield.add(this.fieldBallShadow);
    this.fielder=this.player(this.outfield,183,66,0x6c5037);
    this.fieldingGraphic=this.graphics(this.fielder.body).setVisible(false);
    this.fieldBall=this.add.rectangle(-8,83,4,4,0xad3d38).setVisible(false);
    this.outfield.add(this.fieldBall);
    this.carPark=new CarParkCutaway(this);
    this.umpire=new UmpireInset(this);
    this.ready=true;
    this.onReady?.();
  }

  private reset(field:FieldSetting,style:BowlingStyle){
    this.stopAnimation();
    this.pendingBoundaryCaption=undefined;
    this.crowdReacted=false;this.verdictGiven=false;
    this.pitchCrowd.draw();this.outfieldCrowd.draw();
    this.umpire.hide();this.umpire.setSide(false);
    this.outfield.setPosition(0,0).setScale(1,1);this.outfieldMirrored=false;this.outfieldLane=0;
    this.stroke=undefined;
    this.carPark.reset();
    this.pitch.setVisible(true);this.outfield.setVisible(false);this.setField(field);
    this.resetBowlerGraphic();
    this.runningGraphic.clear().setVisible(false);
    this.runningBehindBowler.clear().setVisible(false);
    this.partnerBubble.setVisible(false);
    this.batter.body.setVisible(true);this.nonStriker.body.setVisible(true);
    this.fieldingGraphic.clear().setVisible(false);
    this.fielder.core.setVisible(true);this.fielder.legs.setVisible(true);this.fielder.arms.setVisible(true);
    this.fieldBallShadow.setVisible(false);
    this.bowler.body.setPosition(68,79);this.batter.body.setPosition(STRIKER_ORIGIN.x,STRIKER_ORIGIN.y);
    this.nonStriker.body.setPosition(NON_STRIKER_ORIGIN.x,NON_STRIKER_ORIGIN.y);this.fielder.body.setPosition(183,66);
    this.drawKeeper(keeperState(this.activeLength,style,0,'defend').p);
    for(const player of [this.bowler,this.batter,this.nonStriker,this.fielder]){player.body.setAngle(0);this.drawLegs(player);this.drawArms(player);}
    this.battingAction='strike';this.drawBatting();this.resetWicket();
    this.ball.setVisible(false).setPosition(78,68);
    this.ballShadow.setVisible(false);
    this.fieldBall.setVisible(false).setPosition(-8,83);
  }
  private motion(config:Motion){
    const id=this.shotId,done=config.onComplete;
    this.active.push(this.tweens.add({...config,duration:config.duration*SHOT_MOTION_SCALE*this.motionMultiplier,
      ...(typeof config.delay==='number'?{delay:config.delay*this.motionMultiplier}:{}),
      onComplete:(...args)=>{if(id===this.shotId&&done)done(...args);},
    }));
  }
  private reactCrowd(visual:ShotVisual,event:CrowdCue){
    if(this.crowdReacted||crowdCue(visual)!==event)return;
    this.crowdReacted=true;
    // Wickets are heard with the umpire's verdict instead.
    if(event==='boundary')this.onSound?.('cheer');
    const crowd=this.outfield.visible?this.outfieldCrowd:this.pitchCrowd;
    const placard=crowdPlacard(visual);
    const pose={progress:0};
    this.motion({targets:pose,progress:1,duration:CROWD_REACTION_MS,ease:'Linear',
      onUpdate:()=>crowd.draw(pose.progress,placard==='OUT'&&!this.verdictGiven?undefined:placard,this.outfield.visible&&this.outfieldMirrored),
      onComplete:()=>crowd.draw(),
    });
  }
  private checkBoundaryCrowd(visual:ShotVisual){
    if(this.fieldBall.x>=OUT_FIELD_ROPE_EDGE)this.reactCrowd(visual,'boundary');
  }
  private showUmpire(visual:ShotVisual){
    const signal=umpireSignalForVisual(visual);
    if(!signal)return;
    this.umpire.show(signal);
    const finish=()=>{
      this.umpire.draw(signal,1);
      this.umpire.complete(signal);
      if(signal==='out'&&isDismissalVisual(visual)){
        this.verdictGiven=true;
        this.reactCrowd(visual,'verdict');
        this.onSound?.('out');
        this.onDecision?.(dismissalCaption(visual),true);
      }else if(signal==='not-out'){
        this.onSound?.('sigh');
        this.onDecision?.('NOT OUT',true);
      }else if(this.pendingBoundaryCaption){
        // There is no stand to cheer until the car park shot is over.
        if(!this.crowdReacted)this.onSound?.('cheer');
        this.onDecision?.(this.pendingBoundaryCaption,true);
        this.pendingBoundaryCaption=undefined;
      }
    };
    const pose={progress:0};
    this.motion({targets:pose,progress:1,duration:signal==='four'?FOUR_SIGNAL_MS:350,ease:'Linear',
      onUpdate:()=>this.umpire.draw(signal,pose.progress),
      onComplete:finish,
    });
  }
  private drawRunner(p:RunnerPose,helmet:number,g:Phaser.GameObjects.Graphics){
    const {hip,shoulder:s,head:h,frontKnee:fk,rearKnee:rk,frontFoot:ff,rearFoot:rf,nearElbow:ne,grip,farElbow:fe,farHand:fh}=p;
    const d=p.face;
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,Math.round(x),Math.round(y),w,h,c);
    const line=(a:Position,b:Position,c:number,w:number)=>g.lineStyle(w,c).lineBetween(Math.round(a.x),Math.round(a.y),Math.round(b.x),Math.round(b.y));
    r((ff.x+rf.x)/2-8,p.floor,16,2,p.floor>93?0x366746:0xaa9569);
    const leg=(origin:Position,knee:Position,foot:Position,far:boolean)=>{
      line(origin,knee,far?0xd5d7c8:0xf0e7ce,3);line(knee,foot,far?0xd9d9ce:0xf4f0e3,4);
      line({x:knee.x+d,y:knee.y},{x:foot.x+d,y:foot.y-1},0xb7bcb1,1);
      r(foot.x-2-(d<0?2:0),foot.y-1,6,2,0x35403a);
    };
    leg({x:hip.x-d,y:hip.y},rk,rf,true);
    line(s,fe,0xe3ddc9,3);line(fe,fh,0xd8a47b,2);r(fh.x-1,fh.y-1,3,3,0xf5f0dc);
    leg({x:hip.x+d,y:hip.y},fk,ff,false);
    line(hip,s,0xf0e7ce,7);r(s.x-3,s.y,7,3,0xfaf4dd);
    r(h.x-3,h.y-2,6,6,0xd8a47b);r(h.x-5,h.y-5,9,4,helmet);r(h.x-5+(d>0?2:-1),h.y-2,10,2,helmet);
    r(h.x+d*2,h.y+1,1,1,0x353b33);
    line({x:h.x+d*4,y:h.y},{x:h.x+d*4,y:h.y+4},0x8e9d9a,1);line({x:h.x+d*4,y:h.y+4},{x:h.x,y:h.y+4},0x8e9d9a,1);
    line(s,ne,0xfaf4dd,3);line(ne,grip,0xd8a47b,2);
    const tip=runningBatTip(p),blade={x:grip.x+(tip.x-grip.x)*.27,y:grip.y+(tip.y-grip.y)*.27};
    line(grip,blade,0x5b4836,2);line(blade,tip,0xb47742,4);
    line({x:blade.x-1,y:blade.y},{x:tip.x-1,y:tip.y},0xd1a36c,1);
    r(grip.x-2,grip.y-1,4,3,0xf6f1e2);
  }
  private drawRunningWickets(g:Phaser.GameObjects.Graphics){
    // Paint the intact wickets in the far runner's own graphics buffer,
    // AFTER his body and bat. This makes the wicket occlusion independent
    // of nested container rendering. The near runner is on the front layer.
    for(const wicket of [this.bowlingWicket,this.stumps]){
      const {x,y}=wicket.body;
      for(let i=0;i<3;i++)this.rect(g,x+i*3-1,y-17,2,17,0xf0dfb3);
      for(const offset of [1.5,4.5])this.rect(g,x+offset-2,y-19,4,2,0xf4e8cb);
    }
  }
  private runBetweenWickets(runs:RunCount){
    // Both players and their bats are driven by one clock. Their original
    // sprites stay hidden until the next shot resets the pitch.
    this.batter.body.setVisible(false);this.nonStriker.body.setVisible(false);
    // Do not show both the standing wicket sprites and their running pass.
    this.bowlingWicket.body.setVisible(false);this.stumps.body.setVisible(false);
    this.runningGraphic.setVisible(true);this.runningBehindBowler.setVisible(true);
    const time={progress:0},end=RUN_TIMELINE[runs];
    const update=()=>{
      this.runningGraphic.clear();this.runningBehindBowler.clear();
      // Layer by lane, never by travel direction. Each batsman stays on
      // the same side of the bowler even when turning for a second run.
      const far=runnerPose(1,time.progress*end,runs),near=runnerPose(0,time.progress*end,runs);
      this.drawRunner(far,0x283b40,this.runningBehindBowler);
      this.drawRunningWickets(this.runningBehindBowler);
      this.drawRunner(near,0x304b4c,this.runningGraphic);
    };
    update();
    this.motion({targets:time,progress:1,duration:end*RUNNING_TIME_SCALE,ease:'Linear',
      onUpdate:update,onComplete:()=>{time.progress=1;update();this.onSound?.('clap');this.onDecision?.(runs===1?'1 RUN':'2 RUNS',true);}});
  }
  /** Purely visual: the hint has already been paid for by the game engine. */
  playPartnerHint(hint:PartnerHint,style:BowlingStyle,field:FieldSetting,length:WordLength,onReveal:()=>void,speed:AnimationSpeed='normal'):boolean{
    if(!this.ready||!animationsAllowed(speed))return false;
    this.motionMultiplier=animationMultiplier(speed);
    this.activeLength=length;this.reset(field,style);
    this.batter.body.setVisible(false);this.nonStriker.body.setVisible(false);
    this.bowlingWicket.body.setVisible(false);this.stumps.body.setVisible(false);
    this.runningGraphic.setVisible(true);this.runningBehindBowler.setVisible(true);
    const clock={progress:0};let chatting=false,revealed=false;
    const update=()=>{
      const t=clock.progress*PARTNER_TIMELINE_MS;
      this.runningGraphic.clear();this.runningBehindBowler.clear();
      this.drawRunner(partnerPose(1,t),0x283b40,this.runningBehindBowler);
      this.drawRunningWickets(this.runningBehindBowler);
      this.drawRunner(partnerPose(0,t),0x304b4c,this.runningGraphic);
      if(t>=PARTNER_MEET_MS&&!chatting){
        chatting=true;this.onDecision?.('');
        this.partnerBubbleTitle.setText('Got a clue?');this.partnerBubbleLetter.setText('…');
      }
      if(t>=PARTNER_REVEAL_MS&&!revealed){
        revealed=true;
        this.partnerBubbleTitle.setText(`POSITION ${hint.position+1}`);this.partnerBubbleLetter.setText(hint.letter);
        onReveal();
      }
      this.partnerBubble.setVisible(t>=PARTNER_MEET_MS&&t<PARTNER_RETURN_MS);
    };
    update();
    this.motion({targets:clock,progress:1,duration:PARTNER_TIMELINE_MS/SHOT_MOTION_SCALE,ease:'Linear',
      onUpdate:update,onComplete:()=>{
        clock.progress=1;update();
        this.runningGraphic.clear().setVisible(false);this.runningBehindBowler.clear().setVisible(false);
        this.partnerBubble.setVisible(false);this.resetWicket();
        this.batter.body.setVisible(true);this.nonStriker.body.setVisible(true);
      }});
    return true;
  }
  private appealToUmpire(visual:DismissalVisual|'appeal'){
    this.onSound?.('appeal');
    this.onDecision?.('HOWZAT?');
    const pause={progress:0};
    this.motion({targets:pause,progress:1,duration:300,onComplete:()=>this.showUmpire(visual)});
  }
  private decideOut(visual:DismissalVisual){
    // A completed catch may prompt celebration, but the dismissal caption
    // and verdict crowd cue wait until the umpire has made the signal.
    this.reactCrowd(visual,'catch');
    this.appealToUmpire(visual);
  }
  private hitTowardsField(visual:ShotVisual,onComplete:()=>void){
    const stroke=this.stroke??'straight-drive',ball=this.ball;
    const contact={x:ball.x,y:ball.y},flight={progress:0};
    const update=()=>{
      const pose=strokeFlight(stroke,visual,contact,flight.progress);
      ball.setPosition(Math.round(pose.x),Math.round(pose.y));
      this.ballShadow.setPosition(Math.round(pose.x),Math.round(pose.shadowY))
        .setVisible(flight.progress<1&&pose.shadowY>=45&&pose.shadowY<104&&pose.x>=0&&pose.x<320);
    };
    this.motion({targets:flight,progress:1,duration:visual==='caught-field'?CAUGHT_EXIT_MS:SHOT_EXIT_MS,
      ease:'Linear',onUpdate:update,onComplete:()=>{flight.progress=1;update();ball.setVisible(false);onComplete();}});
  }
  private openOutfield(){
    const view=outfieldView(this.stroke);
    this.outfieldMirrored=view.mirror;this.outfieldLane=view.lane;
    // The fielding camera is side-on as well: flipping its container changes
    // the arrival and return direction together, while the crowd model
    // counter-mirrors sign lettering and the inset moves away from the rope.
    this.outfield.setPosition(view.mirror?320:0,0).setScale(view.mirror?-1:1,1);
    this.umpire.setSide(view.mirror);
    this.pitch.setVisible(false);this.outfield.setVisible(true);
  }
  private dismiss(visual:DismissalVisual,style:BowlingStyle='medium'){
    const ball=this.ball;
    if(isBowledVisual(visual)){
      this.motion({targets:ball,x:248,y:78,duration:100,onComplete:()=>{
        this.onSound?.('stumps');
        this.breakWicket(visual==='wicket-uprooted');
        this.reactCrowd(visual,'stumps');
        this.motion({targets:ball,x:264,y:89,duration:230,ease:'Quad.easeOut'});
        this.decideOut(visual);
      }});
      return;
    }
    if(visual==='lbw'){
      this.motion({targets:ball,x:202,y:89,duration:200,ease:'Quad.easeOut',onComplete:()=>this.decideOut(visual)});
      this.motion({targets:this.batter.body,angle:5,duration:85,yoyo:true});
      return;
    }
    if(visual==='caught-slip'){
      const slip=this.fieldGroups.get(this.activeField)?.slip;
      // Eligibility is checked before choosing the visual; never create
      // an invisible catcher in a defensive field.
      if(!slip){this.dismiss('caught-field',style);return;}
      this.finishStroke(90);
      this.motion({targets:ball,x:255,y:56,duration:120,ease:'Linear',onComplete:()=>{
        this.drawCloseFielder(slip,'catch');
        this.motion({targets:ball,x:slip.position.x-10,y:slip.position.y-10,duration:210,ease:'Sine.easeOut',onComplete:()=>{
          ball.setVisible(false);
          this.drawCloseFielder(slip,'cheer');
          this.decideOut(visual);
        }});
      }});
      return;
    }
    if(visual==='caught-behind'){
      // The keeper reacts to the edge and secures it before the verdict.
      this.finishStroke(90);
      this.animateKeeper('edge',style,true);
      return;
    }
    this.finishStroke(120);
    if(visual==='caught-bowled'){
      this.motion({targets:ball,x:145,y:52,duration:240,onComplete:()=>{
        this.resetBowlerGraphic();
        this.drawLegs(this.bowler);this.drawArms(this.bowler,'forward');
        this.motion({targets:this.bowler.body,x:92,duration:180});
        this.motion({targets:ball,x:103,y:67,duration:220,onComplete:()=>this.decideOut(visual)});
      }});
      return;
    }
    // Send a mistimed stroke into the correct outfield sector.
    this.hitTowardsField(visual,()=>{
      this.openOutfield();
      this.animateFielding('catch');
    });
  }

  private drawKeeper(p:KeeperPose){
    const g=this.keeperGraphic;g.clear();
    const {hip,sh,head,fk,bk,front,back,ne,nh,fe,fh}=p;
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,Math.round(x),Math.round(y),w,h,c);
    const line=(a:Position,b:Position,c:number,w:number)=>g.lineStyle(w,c).lineBetween(Math.round(a.x),Math.round(a.y),Math.round(b.x),Math.round(b.y));
    const leg=(h:Position,k:Position,f:Position,far:boolean)=>{
      line(h,k,far?0xd8d9ca:0xf2edda,4);line(k,f,far?0xdedfce:0xf1eee0,4);
      line({x:k.x-1,y:k.y},{x:f.x-1,y:f.y-1},0xb7bcb1,1);r(f.x-3,f.y-1,6,2,0x35403a);
    };
    leg({x:hip.x+2,y:hip.y},bk,back,true);
    line({x:sh.x+3,y:sh.y+1},fe,0xe1ddc9,3);line(fe,fh,0xd8a47b,2);
    r(fh.x-2,fh.y-2,5,4,0xb7c4bd);
    leg({x:hip.x-2,y:hip.y},fk,front,false);
    line(hip,sh,0xf0e7ce,7);r(sh.x-3,sh.y,7,3,0xfaf4dd);
    r(head.x-3,head.y-2,6,6,0xd8a47b);r(head.x-5,head.y-5,9,4,0x283b40);r(head.x-6,head.y-2,10,2,0x283b40);
    r(head.x-3,head.y+1,1,1,0x35403a);
    line({x:head.x-5,y:head.y},{x:head.x-5,y:head.y+4},0x8e9d9a,1);
    line({x:head.x-5,y:head.y+4},{x:head.x,y:head.y+4},0x8e9d9a,1);
    line(sh,ne,0xfaf4dd,3);line(ne,nh,0xd8a47b,2);
    r(nh.x-2,nh.y-2,5,5,0xdce5dc);r(nh.x-2,nh.y-1,1,3,0x9daea6);r(nh.x+2,nh.y-1,2,3,0xaebeb7);
  }

  private animateKeeper(kind:KeeperAction,style:BowlingStyle,moveBall:boolean){
    const length=this.activeLength,profile=DELIVERY_PROFILES[style],contact=profile.approachMs+profile.flightMs;
    const timeline={progress:0},end=KEEPER_POST_MS[kind];let caught=false,gathered=false;
    const update=()=>{
      const post=timeline.progress*end;
      const state=keeperState(length,style,contact+post,kind);
      this.drawKeeper(state.p);
      if(moveBall){
        const pos=keeperBall(length,style,kind,post,state);
        this.ball.setPosition(Math.round(pos.x),Math.round(pos.y)).setVisible(true);
        this.ballShadow.setPosition(Math.round(pos.x),kind==='defend'?87:84).setVisible(!state.held&&timeline.progress<1);
      }
      if(moveBall&&kind!=='defend'&&state.held&&!gathered){gathered=true;this.onSound?.('glove');}
      // Only an actual edge is a dismissal. Ordinary leaves and blocks
      // are dot balls even when the keeper takes possession.
      if(kind==='edge'&&state.held&&!caught){caught=true;this.decideOut('caught-behind');}
    };
    update();
    this.motion({targets:timeline,progress:1,duration:end*KEEPER_TIME_SCALE,ease:'Linear',
      onUpdate:update,onComplete:()=>{timeline.progress=1;update();if(moveBall&&kind!=='edge')this.onDecision?.('DOT BALL',true);}});
  }

  private drawFielding(state:FieldingState,kind:FieldingKind){
    const {p,ball,held,visible}=state;
    const g=this.fieldingGraphic,player=this.fielder;
    player.body.setVisible(true).setPosition(0,0).setAngle(0);
    player.core.setVisible(false);player.legs.setVisible(false);player.arms.setVisible(false);
    g.clear().setVisible(true);
    const r=(x:number,y:number,w:number,h:number,c:number)=>this.rect(g,Math.round(x),Math.round(y),w,h,c);
    const line=(a:Position,b:Position,c:number,w:number)=>g.lineStyle(w,c).lineBetween(Math.round(a.x),Math.round(a.y),Math.round(b.x),Math.round(b.y));
    const limb=(a:Position,b:Position,c:Position,colour:number,w=3)=>{line(a,b,colour,w);line(b,c,colour,w);};
    const {hip,shoulder:s,head:h,frontKnee:fk,rearKnee:rk,frontFoot:ff,rearFoot:rf,nearElbow:ne,nearHand:nh,farElbow:fe,farHand:fh}=p;
    r((ff.x+rf.x)/2-8,Math.max(ff.y,rf.y),16,2,0x366746);
    limb({x:hip.x+2,y:hip.y},rk,rf,0xd5d7c8);r(rf.x-3,rf.y-1,5,2,0x35403a);
    line({x:s.x+2,y:s.y+1},fe,0xe3ddc9,3);line(fe,fh,0xc78f67,2);r(fh.x-1,fh.y-1,3,3,0xc78f67);
    limb({x:hip.x-2,y:hip.y},fk,ff,0xf8f2db);r(ff.x-3,ff.y-1,6,2,0x35403a);
    line(hip,s,0xf0e7ce,7);r(s.x-3,s.y-1,7,3,0xfaf4dd);
    r(h.x-3,h.y-3,6,6,0xd8a47b);r(h.x-4,h.y-5,8,3,0x6c5037);r(h.x-6,h.y-3,5,1,0x6c5037);r(h.x-2,h.y,1,1,0x4c4137);
    line(s,ne,0xfaf4dd,3);line(ne,nh,0xd8a47b,2);r(nh.x-1,nh.y-1,3,3,0xd8a47b);
    this.fieldBall.setPosition(Math.round(ball.x),Math.round(ball.y)).setVisible(visible);
    this.fieldBallShadow.setPosition(Math.round(ball.x),(kind==='ground'?86:85)+this.outfieldLane).setVisible(visible&&!held);
  }

  private animateFielding(kind:FieldingKind){
    const timeline={progress:0},end=FIELDING_TIMELINE[kind];
    let caught=false;
    const update=()=>{
      const state=fieldingState(kind,timeline.progress*end,this.outfieldLane);
      this.drawFielding(state,kind);
      // The ball is already rendered in the hands before the crowd reacts.
      // A ground pickup must never trigger an out decision or celebration.
      if(kind==='catch'&&state.held&&!caught){caught=true;this.decideOut('caught-field');}
    };
    update();
    this.motion({targets:timeline,progress:1,duration:end*FIELDING_TIME_SCALE,ease:'Linear',
      onUpdate:update,onComplete:()=>{timeline.progress=1;update();if(kind==='ground'){this.onSound?.('clap');this.onDecision?.('3 RUNS',true);}}});
  }
  private carParkSix(){
    this.carPark.show();
    const {ball,impactX,impactY}=this.carPark;
    this.motion({targets:ball,x:impactX,y:impactY,duration:500,ease:'Quad.easeIn',onComplete:()=>{
      this.carPark.impact();
      this.onSound?.('glass');
      const shatter={progress:0};
      this.motion({targets:shatter,progress:1,duration:300,
        onUpdate:()=>this.carPark.drawFragments(shatter.progress),
        onComplete:()=>this.carPark.drawFragments(1),
      });
      this.motion({targets:ball,x:impactX+7,y:impactY-7,duration:100,onComplete:()=>{
        this.motion({targets:ball,x:impactX+22,y:106,duration:240,ease:'Quad.easeIn',onComplete:()=>ball.setVisible(false)});
      }});
      // A short double-take before the foreground spectator faces us.
      const turn={progress:0};
      this.motion({targets:turn,progress:1,delay:230,duration:350,ease:'Linear',
        onUpdate:()=>this.carPark.drawSpectator(turn.progress),
        onComplete:()=>{this.carPark.drawSpectator(1);this.showUmpire('car-park-six');},
      });
    }});
  }
  private cutaway(visual:ShotVisual){
    this.pitch.setVisible(false);
    if(visual==='car-park-six'){this.carParkSix();return;}
    this.openOutfield();
    const ball=this.fieldBall;
    if(visual==='fielded'){
      this.animateFielding('ground');
    }else if(visual==='ground-four'){
      this.fielder.body.setVisible(false);
      ball.setPosition(-8,83+this.outfieldLane).setVisible(true);
      this.motion({targets:ball,x:269,duration:780,ease:'Sine.easeOut',onUpdate:()=>this.checkBoundaryCrowd(visual),onComplete:()=>{this.checkBoundaryCrowd(visual);this.showUmpire(visual);}});
    }else if(visual==='aerial-six'){
      this.fielder.body.setVisible(false);
      ball.setPosition(-8,58+this.outfieldLane).setVisible(true);
      this.motion({targets:ball,x:155,y:Math.max(3,10+this.outfieldLane),duration:340,ease:'Sine.easeOut',onComplete:()=>{
        this.motion({targets:ball,x:294,y:48+this.outfieldLane,duration:390,ease:'Sine.easeIn',onUpdate:()=>this.checkBoundaryCrowd(visual),onComplete:()=>{this.checkBoundaryCrowd(visual);this.showUmpire(visual);}});
      }});
    }
  }

  playShot(delivery:Pick<Delivery,'runs'|'outcome'>, out:boolean, random:()=>number=Math.random, style:BowlingStyle='medium',field:FieldSetting='balanced',length:WordLength=5,preferredStroke?:Stroke,speed:AnimationSpeed='normal'):ShotVisual|false {
    if(!this.ready||!animationsAllowed(speed))return false;
    this.motionMultiplier=animationMultiplier(speed);
    this.activeLength=length;
    this.reset(field,style);
    const visual=shotVisual(delivery,out,random,field);
    this.stroke=chooseStroke(visual,length,random,preferredStroke);
    this.pendingBoundaryCaption=boundarySignalCaption(delivery,visual);
    const isSix=visual==='aerial-six'||visual==='car-park-six';
    const dot=dotBallAction(visual,this.dotsPlayed);
    if(dot)this.dotsPlayed++;
    this.battingAction=dot==='leave'?'leave':dot==='defensive-shot'?'defend':visual==='lbw'?'pad':
      isBowledVisual(visual)||visual==='appeal'?'miss':visual==='caught-behind'||visual==='caught-slip'?'edge':isSix?'power':'strike';
    const ball=this.ball;
    const profile=DELIVERY_PROFILES[style];
    const approach={progress:0};
    const keeperAction:KeeperAction=visual==='caught-behind'?'edge':dot==='leave'?'leave':'defend';
    const setApproach=()=>{
      const time=approach.progress*profile.approachMs;
      this.drawBowling(style,time);
      this.drawKeeper(keeperState(length,style,time,keeperAction).p);
    };
    setApproach();
    this.motion({targets:approach,progress:1,duration:profile.approachMs,ease:'Linear',onUpdate:setApproach,onComplete:()=>{
      approach.progress=1;setApproach();
      ball.setVisible(true).setPosition(RELEASE.x,RELEASE.y);
      this.ballShadow.setVisible(true).setPosition(RELEASE.x,87);
      // The bowler steps forwards independently of the ball's flight speed.
      // Even a fast ball can reach the batter before the follow-through ends.
      const follow={progress:0},duration=followThroughMs(style);
      const setFollow=()=>this.drawBowling(style,profile.approachMs+follow.progress*duration);
      this.motion({targets:follow,progress:1,duration,ease:'Linear',onUpdate:setFollow,onComplete:()=>{follow.progress=1;setFollow();}});
      const target=deliveryTarget(length,visual==='lbw');
      const flight={progress:0};
      const updateFlight=()=>{
        const pose=deliveryFlight(style,flight.progress,target,length);
        ball.setPosition(Math.round(pose.x),Math.round(pose.y));
        this.ballShadow.setPosition(Math.round(pose.x),Math.round(pose.shadowY));
        // Bat preparation remains tied to the ball, not the run-up.
        this.drawBatting(flight.progress);
        this.drawKeeper(keeperState(length,style,profile.approachMs+flight.progress*profile.flightMs,keeperAction).p);
      };
      this.motion({targets:flight,progress:1,duration:profile.flightMs,ease:'Linear',onUpdate:updateFlight,onComplete:()=>{
        flight.progress=1;updateFlight();this.ballShadow.setVisible(false);
        const contact=CONTACT_SOUND[this.battingAction];
        if(contact)this.onSound?.(contact);
        if(dot==='leave'){
          this.animateKeeper('leave',style,true);
          return;
        }
        // Every other shot gets a keeper response, but the ball belongs
        // to the existing wicket/fielding/boundary animation.
        if(visual!=='caught-behind'&&dot!=='defensive-shot')this.animateKeeper('defend',style,false);
        if(isDismissalVisual(visual)){this.dismiss(visual,style);return;}
        if(visual==='appeal'){
          this.motion({targets:ball,x:248,y:Math.max(65,target.y-4),duration:100,onComplete:()=>{
            ball.setVisible(false);this.onSound?.('glove');this.appealToUmpire(visual);
          }});
          return;
        }
        if(dot==='defensive-shot'){
          this.animateKeeper('defend',style,true);
          const recovery={progress:0};
          this.motion({targets:recovery,progress:1,duration:220,onUpdate:()=>this.drawBatting(1,0,recovery.progress),onComplete:()=>this.drawBatting()});
          return;
        }
        this.finishStroke(150);
        const cut=visual==='fielded'||visual==='ground-four'||isSix;
        this.hitTowardsField(visual,()=>{
          if(visual==='single'||visual==='double')this.runBetweenWickets(visual==='single'?1:2);
          else if(cut)this.cutaway(visual);
        });
      }});
    }});
    return visual;
  }
}
