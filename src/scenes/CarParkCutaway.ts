import Phaser from 'phaser';

type Point = readonly [number, number];
const IMPACT:Point=[181,59];

/** The approved car-park storyboard, drawn at the same native resolution as
 * the pitch. The spectator, glass and ball are separate animated layers. */
export class CarParkCutaway {
  readonly container:Phaser.GameObjects.Container;
  readonly ball:Phaser.GameObjects.Container;
  private readonly glass:Phaser.GameObjects.Graphics;
  private readonly fragments:Phaser.GameObjects.Graphics;
  private readonly spectator:Phaser.GameObjects.Graphics;

  constructor(scene:Phaser.Scene){
    this.container=scene.add.container(0,0).setVisible(false);
    const bg=scene.add.graphics();
    this.container.add(bg);
    const r=(x:number,y:number,w:number,h:number,c:number)=>bg.fillStyle(c).fillRect(x,y,w,h);
    const poly=(points:Point[],colour:number)=>bg.fillStyle(colour).fillPoints(points.map(([x,y])=>({x,y})),true);

    // Mint sky, distant trees, brick pavilion and cricket-ground wall.
    r(0,0,320,104,0xafd1c8);
    for(let x=0;x<320;x+=15){
      const y=19+(x*7%13);
      r(x,y,19,25,0x415d42);r(x+3,y-4,11,9,0x536d47);
      r(x+7,y+4,9,8,0x668052);
    }
    r(6,24,81,36,0xa17452);r(4,22,85,4,0x634c42);
    poly([[0,22],[13,12],[80,12],[93,24]],0x534b43);
    r(13,14,67,3,0x81705e);r(8,20,77,2,0xeee0bd);r(78,24,2,34,0xe3d5b1);
    for(let x=10;x<73;x+=16){r(x,29,13,15,0x344740);r(x,30,2,14,0xe8dbb8);r(x,43,13,2,0xb5a58a);}
    r(9,47,69,2,0xe8dcb9);
    for(let x=10;x<78;x+=5)r(x,49,2,9,0xe4d8b2);
    r(10,58,72,2,0xe5d5b0);
    r(89,39,231,21,0x9b644d);r(89,38,231,3,0xc99470);
    for(let y=42;y<60;y+=5)for(let x=90+(y%2)*6;x<319;x+=12){
      r(x,y,10,1,0xbc8464);r(x,y,1,4,0x805840);
    }
    for(let x=94;x<320;x+=25){r(x,34,5,26,0xb77e5c);r(x-1,32,7,3,0xd4a47b);}
    // Parked cars, tarmac and a grass verge, leaving the bottom-left open.
    r(0,60,320,44,0x777573);r(0,60,320,2,0x96918a);
    poly([[0,60],[84,60],[118,104],[0,104]],0x829854);
    poly([[0,79],[95,79],[99,82],[0,82]],0x9ca665);
    for(let x=8;x<94;x+=15)r(x,90+(x%7),5,2,0x6c844a);
    for(let x=115;x<320;x+=45)poly([[x,66],[x+3,66],[x+16,101],[x+12,101]],0xe5dcc5);
    const parked=(x:number,y:number,c:number,highlight:number)=>{
      r(x-2,y+12,34,3,0x514e49);r(x+1,y+7,5,10,0x303334);r(x+24,y+7,5,10,0x303334);
      poly([[x,y+4],[x+6,y-5],[x+22,y-5],[x+28,y+4],[x+31,y+7],[x+31,y+13],[x,y+13]],c);
      poly([[x+8,y-3],[x+20,y-3],[x+24,y+3],[x+5,y+3]],0x526a70);
      r(x+2,y+6,27,2,highlight);r(x+2,y+8,5,3,0xf2e3b6);r(x+24,y+8,5,3,0xf2e3b6);
      r(x+11,y+10,10,2,0xddd3b5);
    };
    parked(101,53,0xa99a78,0xd3c6a2);parked(131,51,0x426a85,0x6e91aa);

    // Foreground teal hatchback: a prominent windscreen angled towards us.
    r(151,94,89,5,0x4e4e49);r(154,78,13,22,0x252b2d);r(219,71,13,26,0x252b2d);
    r(158,84,6,11,0x8e8c81);r(222,78,6,14,0x8e8c81);
    poly([[149,70],[155,61],[166,41],[199,41],[212,45],[223,62],[237,67],[237,87],[225,95],[153,95],[145,88],[145,76]],0x203c40);
    poly([[166,44],[199,44],[210,49],[218,63],[156,63]],0x365b62);
    poly([[169,46],[197,46],[205,49],[207,64],[158,64]],0x79a8aa);
    poly([[171,48],[181,48],[170,62],[161,62]],0xb7d1c8);
    poly([[187,48],[192,48],[183,62],[178,62]],0x93bab8);
    poly([[211,49],[218,53],[225,64],[214,64]],0x52797c);
    poly([[149,73],[157,65],[207,65],[216,73]],0x41777a);
    poly([[218,74],[236,68],[236,87],[219,94]],0x31575c);
    r(147,76,70,15,0x386a6c);r(151,81,62,5,0x224247);
    r(149,75,15,6,0xefe8c9);r(201,75,14,6,0xefe8c9);
    r(151,76,12,2,0xb7d1cb);r(203,76,10,2,0xb7d1cb);
    r(170,77,24,3,0x293b3b);r(173,78,18,1,0x84938b);
    r(171,86,24,5,0xded6bd);r(149,91,68,3,0x252e30);
    r(221,72,3,2,0xb0bab0);r(230,68,5,3,0x233b3e);
    this.glass=scene.add.graphics();
    this.fragments=scene.add.graphics();
    this.spectator=scene.add.graphics();
    this.ball=scene.add.container(92,-6);
    const ballArt=scene.add.graphics();
    ballArt.fillStyle(0x6a302c).fillRect(-2,-3,5,6);
    ballArt.fillStyle(0xb64c43).fillRect(-3,-2,5,4);
    ballArt.fillStyle(0xf0ccab).fillRect(-1,-2,1,2).fillRect(0,0,1,2);
    this.ball.add(ballArt);
    this.container.add([this.glass,this.fragments,this.spectator,this.ball]);
    this.reset();
  }

  reset(){
    this.container.setVisible(false);
    this.ball.setPosition(92,-6).setVisible(false);
    this.glass.clear();this.fragments.clear();
    this.drawSpectator(0);
  }

  show(){
    this.reset();
    this.container.setVisible(true);
    this.ball.setVisible(true);
  }

  impact(){
    const g=this.glass;
    g.clear();
    // Spiderweb stays strictly within the windscreen.
    const lines:Point[][]=[
      [IMPACT,[172,55],[167,56],[162,63]], [IMPACT,[176,51],[170,48]],
      [IMPACT,[185,52],[188,46]], [IMPACT,[190,55],[198,51],[201,51]],
      [IMPACT,[190,60],[196,62],[205,63]], [IMPACT,[184,62],[184,64]],
      [IMPACT,[174,61],[168,64]], [[176,51],[185,52],[190,55],[190,60],[184,62],[174,61],[172,55],[176,51]],
    ];
    g.lineStyle(1,0xe6f2e7);
    for(const line of lines){g.beginPath().moveTo(...line[0]);for(const p of line.slice(1))g.lineTo(...p);g.strokePath();}
    g.fillStyle(0xf6f5e5).fillRect(IMPACT[0]-2,IMPACT[1]-2,4,4);
  }

  drawFragments(progress:number){
    const g=this.fragments;g.clear();
    if(progress>=1)return;
    for(let i=0;i<8;i++){
      const angle=(i*2.4)+0.4;
      const x=Math.round(IMPACT[0]+Math.cos(angle)*(6+15*progress));
      const y=Math.round(IMPACT[1]+Math.sin(angle)*(4+12*progress)+8*progress*progress);
      g.fillStyle(i%2?0xf3f6e9:0xaac7c5,1-progress).fillRect(x,y,2,2);
    }
  }

  drawSpectator(progress:number){
    const g=this.spectator;g.clear();
    const r=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
    const poly=(points:Point[],colour:number)=>g.fillStyle(colour).fillPoints(points.map(([x,y])=>({x,y})),true);
    const maroon=0x863f50, dark=0x572d3a, skin=0xe7aa77, shade=0xb97b57, hair=0x4b3a32, ink=0x322b29;
    // Big foreground silhouette, collar and jumper, as in the storyboard.
    poly([[244,104],[248,83],[255,74],[267,69],[288,69],[300,76],[310,88],[314,104]],dark);
    poly([[249,104],[252,85],[262,77],[272,73],[287,73],[298,79],[306,89],[310,104]],maroon);
    r(256,88,2,16,0x733343);r(301,90,2,14,0x733343);
    r(269,64,16,14,shade);r(272,65,10,12,skin);
    poly([[265,70],[275,77],[277,84],[265,79]],0xf0e0be);
    poly([[289,70],[279,77],[277,84],[290,79]],0xf0e0be);
    if(progress<0.33){
      // Left-facing profile: eyes are on the windscreen, not the player.
      poly([[260,32],[269,24],[286,24],[295,34],[295,54],[289,66],[279,71],[267,65],[263,56],[257,54],[257,49],[261,45]],shade);
      poly([[264,32],[271,27],[284,27],[290,35],[290,55],[283,67],[273,66],[266,61],[266,53],[259,51],[264,47]],skin);
      r(263,34,17,6,skin);r(262,40,10,2,hair);
      r(263,43,6,5,0xfff0d8);r(263,44,2,4,ink);
      r(259,53,10,3,hair);r(262,56,8,2,ink);
      r(280,48,6,9,shade);r(281,49,3,6,skin);
      poly([[262,32],[267,24],[276,21],[288,24],[296,33],[296,51],[290,63],[287,49],[280,43],[280,32],[271,34],[265,37]],hair);
      r(274,25,13,3,0x735b47);
    }else if(progress<0.68){
      // Three-quarter intermediate pose makes the turn read as motion.
      poly([[260,33],[268,24],[289,25],[297,38],[295,59],[287,68],[272,69],[262,59],[258,47]],shade);
      poly([[263,33],[271,27],[286,28],[293,37],[292,57],[284,66],[272,66],[265,57]],skin);
      r(264,40,8,2,hair);r(278,40,9,2,hair);
      r(264,44,6,7,0xfff0d8);r(278,44,7,7,0xfff0d8);r(266,46,2,3,ink);r(281,46,2,3,ink);
      r(269,54,5,3,shade);r(270,59,7,6,ink);
      poly([[260,34],[266,24],[276,21],[290,25],[298,37],[295,54],[291,38],[285,30],[272,28],[263,40]],hair);
    }else{
      // Held punchline: the spectator looks straight through the camera.
      poly([[259,34],[267,24],[288,24],[296,34],[297,51],[291,64],[283,71],[272,71],[263,64],[258,51]],shade);
      r(254,45,6,11,shade);r(295,45,6,11,shade);
      poly([[262,34],[270,27],[285,27],[293,36],[293,54],[287,65],[280,68],[272,68],[265,61],[262,54]],skin);
      poly([[258,36],[262,27],[270,22],[285,22],[293,27],[297,36],[296,48],[291,38],[288,31],[269,29],[264,38],[259,48]],hair);
      r(271,25,13,2,0x735b47);r(263,37,9,3,hair);r(283,37,9,3,hair);
      r(263,43,10,9,0xfff2df);r(282,43,10,9,0xfff2df);
      r(267,46,3,4,ink);r(285,46,3,4,ink);
      r(275,48,3,6,shade);r(274,54,6,2,shade);
      r(272,57,12,3,hair);r(273,60,10,7,ink);r(275,59,6,9,ink);
      r(276,65,4,1,0xd47a70);
    }
  }

  get impactX(){return IMPACT[0];}
  get impactY(){return IMPACT[1];}
}
