import type Phaser from 'phaser';
import { crowdJumpOffset } from '../ui/crowdReaction';

type Spectator={x:number;y:number;colour:number};
type View='pitch'|'outfield';

/** Keep the original crowd palette and silhouettes in a separate layer;
 * only spectators move, never the terraces or boundary rope. */
export class SpectatorCrowd {
  private readonly art:Phaser.GameObjects.Graphics;
  private readonly spectators:Spectator[]=[];
  constructor(scene:Phaser.Scene,parent:Phaser.GameObjects.Container,private readonly view:View){
    this.art=scene.add.graphics();
    parent.add(this.art);
    if(view==='pitch'){
      const colours=[0xe6d9ac,0xc78053,0x769b8c,0x253b38];
      for(let y=35;y<44;y+=4)for(let x=2;x<320;x+=5){
        this.spectators.push({x,y,colour:colours[(x*3+y)%4]});
      }
    }else{
      const colours=[0xe6d9ac,0xc78053,0x769b8c,0x253b38,0xd1a15d];
      for(let tier=0;tier<7;tier++){
        const y=38+tier*9;
        for(let x=278+(tier%2)*4;x<318;x+=8){
          this.spectators.push({x,y,colour:colours[(x+tier)%colours.length]});
        }
      }
    }
    this.draw();
  }
  draw(progress=0){
    const g=this.art;
    g.clear();
    const close=this.view==='outfield';
    const rect=(x:number,y:number,w:number,h:number,colour:number)=>g.fillStyle(colour).fillRect(x,y,w,h);
    this.spectators.forEach(({x,y,colour},i)=>{
      const jump=crowdJumpOffset(progress,i,close?3+i%2:2+i%2);
      const top=y-jump;
      if(close){
        rect(x,top,4,3,0xd8a47b);
        rect(x-1,top+3,6,4,colour);
        if(jump>0){
          // Raised arms at the apex make the reaction readable in the closer view.
          rect(x-2,top+1,1,4,colour);rect(x+5,top+1,1,4,colour);
          rect(x-2,top,1,1,0xd8a47b);rect(x+5,top,1,1,0xd8a47b);
        }
      }else{
        // The last distant row originally ends at the grass edge.
        const size=Math.min(3,45-top);
        rect(x,top,3,size,colour);
      }
    });
  }
}
