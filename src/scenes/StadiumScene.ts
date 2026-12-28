import Phaser from 'phaser';
export class StadiumScene extends Phaser.Scene {
  constructor() { super('stadium'); }
  create() {
    const g = this.add.graphics();
    const rect = (x: number, y: number, w: number, h: number, colour: number) => g.fillStyle(colour).fillRect(x, y, w, h);
    rect(0,0,320,104,0x99bfb7);
    rect(0,25,320,28,0x36534a);
    for(let y=28;y<51;y+=5) for(let x=2;x<320;x+=5) rect(x,y,3,3,[0xe6d9ac,0xc78053,0x769b8c,0x253b38][(x*3+y)%4]);
    rect(0,53,320,51,0x42794e);
    for(let x=0;x<320;x+=40) rect(x,53,20,51,0x4b8b57);
    rect(132,55,56,49,0xb9a478);
    rect(136,57,48,2,0xf5e6b9); rect(136,92,48,2,0xf5e6b9);
    for(let x=156;x<=164;x+=4) rect(x,58,2,12,0xedddae);
    rect(155,57,12,2,0xf4e8cb);
    // Small original pixel batter, pads and bat.
    rect(145,74,6,6,0xd8a47b); rect(143,72,9,3,0x283b40);
    rect(143,80,9,10,0xf0e7ce); rect(143,90,3,8,0xfaf4dd); rect(149,90,3,8,0xfaf4dd);
    rect(155,84,3,15,0xb47742); rect(150,81,7,3,0xd8a47b);
    const ball = this.add.rectangle(164,80,4,4,0xad3d38);
    this.tweens.add({targets:ball,y:92,duration:900,yoyo:true,repeat:-1,hold:350});
  }
}
