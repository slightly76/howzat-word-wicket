import type Phaser from 'phaser';
import { crowdJumpOffset, placardHolder, placardRaised, PLACARD_GLYPHS, type CrowdPlacard } from '../ui/crowdReaction';

type Spectator={x:number;y:number;colour:number;holdsPlacard:boolean};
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
        this.spectators.push({x,y,colour:colours[(x*3+y)%4],holdsPlacard:placardHolder(view,(y-35)/4,(x-2)/5)});
      }
    }else{
      const colours=[0xe6d9ac,0xc78053,0x769b8c,0x253b38,0xd1a15d];
      for(let tier=0;tier<7;tier++){
        const y=38+tier*9;
        for(let x=278+(tier%2)*4;x<318;x+=8){
          this.spectators.push({x,y,colour:colours[(x+tier)%colours.length],holdsPlacard:placardHolder(view,tier,(x-278-(tier%2)*4)/8)});
        }
      }
    }
    this.draw();
  }
  draw(progress=0,placard?:CrowdPlacard,mirrored=false){
    const g=this.art;
    g.clear();
    const close=this.view==='outfield';
    const rect=(x:number,y:number,w:number,h:number,colour:number)=>g.fillStyle(colour).fillRect(x,y,w,h);
    const signs:{x:number;y:number}[]=[];
    this.spectators.forEach(({x,y,colour,holdsPlacard},i)=>{
      const jump=crowdJumpOffset(progress,i,close?3+i%2:2+i%2);
      const top=y-jump;
      if(placard&&holdsPlacard&&placardRaised(progress,i))signs.push({x:x+(close?2:1),y:top});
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
    // Render signs last so the lettering remains visible above terraces and
    // neighbouring spectators. They move up and down with their holder.
    if(placard)for(const {x,y} of signs){
      const isOut=placard==='OUT';
      const width=isOut?15:9;
      const height=9;
      const left=Math.round(x-width/2);
      const top=y-height-2;
      rect(x-2,y-3,1,4,0xd8a47b);rect(x+2,y-3,1,4,0xd8a47b);
      rect(left,top,width,height,0xfffdf1);
      const inkX=left+2;
      const inkY=top+(isOut?2:1);
      [...placard].forEach((char,letter)=>{
        PLACARD_GLYPHS[char].forEach((row,dy)=>{
          [...row].forEach((pixel,dx)=>{
            if(pixel==='1'){
              // Counter-mirror only the sign lettering; the stand and
              // spectators face the direction of the mirrored camera.
              const px=inkX+letter*4+dx;
              rect(mirrored?left+width-1-(px-left):px,inkY+dy,1,1,0x202721);
            }
          });
        });
      });
    }
  }
}
