import Phaser from 'phaser';
import type { UmpireSignal } from '../ui/shotVisual';
import { fourSignalPose, fourSleeveRuns } from '../ui/umpirePose';

type Point = readonly [number, number];
const downLeft:Point=[22,39], downRight:Point=[42,39];

/** A small, independent broadcast-style view, kept off the ball's path. */
export class UmpireInset {
  private readonly panel:Phaser.GameObjects.Container;
  private readonly figure:Phaser.GameObjects.Graphics;
  private readonly caption:Phaser.GameObjects.Text;

  constructor(scene:Phaser.Scene) {
    this.panel=scene.add.container(4,48).setDepth(10).setVisible(false);
    const background=scene.add.graphics();
    background.fillStyle(0x263b32).fillRect(0,0,64,52);
    background.fillStyle(0xe9e0bc).fillRect(1,1,62,50);
    background.fillStyle(0xafd1c8).fillRect(2,2,60,15);
    background.fillStyle(0x42794e).fillRect(2,17,60,25);
    for(let x=3;x<61;x+=16)background.fillStyle(0x4b8b57).fillRect(x,17,8,25);
    background.fillStyle(0x263b32).fillRect(2,42,60,8);
    this.figure=scene.add.graphics();
    this.caption=scene.add.text(32,46,'',{fontFamily:'monospace',fontSize:'8px',fontStyle:'bold',color:'#fff3cb'}).setOrigin(0.5);
    this.panel.add([background,this.figure,this.caption]);
  }

  hide(){this.panel.setVisible(false);}
  setSide(right:boolean){this.panel.setPosition(right?252:4,48);}

  show(signal:UmpireSignal){
    this.caption.setText('');
    this.panel.setVisible(true);
    this.draw(signal,0);
  }

  complete(signal:UmpireSignal){
    this.caption.setText(signal==='not-out'?'NOT OUT':signal==='out'?'OUT':signal==='four'?'FOUR':'SIX');
  }

  draw(signal:UmpireSignal,progress:number){
    const g=this.figure;g.clear();
    const r=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
    const mix=(a:Point,b:Point,t:number):Point=>[Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t)];
    const white=0xf5eed6, shade=0xd2cbbb, skin=0xc99871;
    const arm=(shoulder:Point,elbow:Point,hand:Point)=>{
      g.lineStyle(6,shade).beginPath().moveTo(...shoulder).lineTo(...elbow).lineTo(...hand).strokePath();
      g.lineStyle(4,white).beginPath().moveTo(...shoulder).lineTo(...elbow).lineTo(...hand).strokePath();
      r(hand[0]-2,hand[1]-2,4,4,skin);
    };
    let leftElbow:Point=[22,32],leftHand=downLeft;
    let rightElbow:Point=[42,32],rightHand=downRight;
    if(signal==='six'){
      const t=Math.min(1,progress*1.7);
      leftElbow=mix(leftElbow,[20,15],t);leftHand=mix(leftHand,[20,5],t);
      rightElbow=mix(rightElbow,[44,15],t);rightHand=mix(rightHand,[44,5],t);
    }else if(signal==='out'){
      const t=Math.min(1,progress*1.8);
      leftElbow=mix(leftElbow,[20,16],t);leftHand=mix(leftHand,[20,7],t);
    }else if(signal==='four'){
      // Screen-space arm pose avoids collapsing projected joints.
      const pose=fourSignalPose(progress);
      leftElbow=pose.elbow;leftHand=pose.hand;
    }
    r(25,35,14,7,0x303c3a);
    r(24,23,16,14,shade);r(26,23,12,13,white);r(31,24,2,12,0xb7b5a6);
    r(28,21,8,3,skin);
    r(27,13,10,9,skin);r(29,17,2,1,0x3c3730);r(34,17,2,1,0x3c3730);
    r(26,10,12,5,white);r(22,14,20,2,0xaaa997);r(24,13,16,1,white);
    if(signal==='four'){
      // Keep the still arm behind the moving one when it crosses the chest.
      arm([39,26],rightElbow,rightHand);
      // Draw a pixel sleeve, not a thick joined path that can fold over
      // itself when the elbow turns. Keep the hand on top throughout.
      const pose={elbow:leftElbow,hand:leftHand};
      for(const [x,y,w] of fourSleeveRuns(pose,3))r(x,y,w,1,shade);
      for(const [x,y,w] of fourSleeveRuns(pose,2))r(x,y,w,1,white);
      r(leftHand[0]-2,leftHand[1]-2,4,4,skin);
    }else{
      arm([25,26],leftElbow,leftHand);arm([39,26],rightElbow,rightHand);
    }
    if(signal==='out'&&progress>=0.55)r(leftHand[0]-1,leftHand[1]-6,2,5,skin);
  }
}
