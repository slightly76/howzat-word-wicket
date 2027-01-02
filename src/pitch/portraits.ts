import type { BowlingStyle } from '../game/bowling';
import type { CommentaryMood } from '../ui/commentator';
import { BLACK, BROWN, CAP, CREAM, GOLD, HAIR, paintStand, PINK, RED, Screen, STRAW, WHITE, WOOL } from './painter';
import { hex, pal, type Tones } from './palette';

const SKY=pal('#8fc3dc','#a3cfe2','#b9dbe6'),LEAF=pal('#1f4a24','#2e6330','#447d3c','#669a4c'),G=pal('#1d5a1b','#276d20','#327f27','#419330'),
  TWEED=pal('#3a2f22','#5a4934','#786349','#957d5e'),GREY=pal('#5c6063','#85898a','#aeb1ae','#d3d4cd'),DESK=pal('#3c2716','#5f3f24','#835a34','#a87a4a');
const flat=(t:Tones,n:number):Tones=>[t[n],t[n],t[n],t[n]];
/** The ground, out of focus behind whoever is being introduced. */
function backdrop(s:Screen,stand:number){
  let seed=23;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,{W,H,ox,back}=s;
  s.buf.fill(0);
  for(let y=0;y<H;y++)for(let x=-ox;x<W-ox;x++)s.px(x,y,y<stand+20?SKY[Math.min(2,Math.floor(y/stand*2.4+((x+y)&1)*.4))]:G[1+((Math.floor((x+200)/(9+(y-stand)*.2))+Math.floor((y-stand)/9))&1)]);
  for(let x=-ox-4;x<W-ox+12;x+=13)s.oval(x,stand,11,10+Math.abs(x*7%5),LEAF);
  paintStand(s.buf,W,ox,stand,rnd);
  back.set(s.buf);
}
type Look={skin:Tones;hair:Tones;style:'crop'|'tousled'|'neat'|'curly';beard?:boolean;moustache?:boolean;jumper?:boolean};
/** The same four people who run in during a match. */
const LOOKS:Record<BowlingStyle,Look>={
  medium:{skin:BROWN,hair:HAIR,style:'crop'},
  fast:{skin:PINK,hair:STRAW,style:'tousled'},
  swing:{skin:PINK,hair:HAIR,style:'neat',moustache:true},
  spin:{skin:BROWN,hair:HAIR,style:'curly',beard:true,jumper:true},
};
function face(s:Screen,x:number,y:number,skin:Tones,hair:Tones){
  for(const side of [-1,1]){
    s.oval(x+side*5,y-.5,2.8,2,flat(WHITE,3));s.limb(x+side*5-.5,y-.5,.8,x+side*5+.5,y+.5,.8,BLACK);s.limb(x+side*5-2.6,y-2.2,.5,x+side*5+2.6,y-2.2,.5,flat(skin,0));
    s.limb(x+side*2.6,y-4.2,.8,x+side*7.4,y-4.4,.8,flat(hair,1));
  }
  s.limb(x+.4,y+1,1.3,x+.8,y+4.5,1.9,skin);s.limb(x-.8,y+5.8,.5,x+1.8,y+5.8,.5,flat(skin,1));s.limb(x-3,y+9,.6,x+3.4,y+9,.6,flat(skin,0));s.limb(x-1.4,y+10.4,.5,x+1.8,y+10.4,.5,flat(skin,3));
}
export const BOWLER_SIZE={width:104,height:96} as const;
function drawBowler(s:Screen,style:BowlingStyle,t:number){
  const {skin,hair,style:cut,beard,moustache,jumper}=LOOKS[style],top=jumper?WOOL:WHITE;
  s.begin();
  const breath=Math.sin(t*2.4)*.5,y=36+breath;
  s.outlined(()=>{
    s.limb(-20,70,11,-24,100,11,WHITE);s.limb(20,70,11,24,100,11,WHITE);
    s.limb(-9,70,14,-9,104,15,top);s.limb(9,70,14,9,104,15,top);s.limb(0,68,11,0,104,16,top);
    if(jumper){
      for(const cx of [-14,-8,8,14])for(let h=66,n=0;h<96;h++,n++)s.px(cx+[-1,0,1,0][n&3],h,WOOL[1]);
      s.limb(0,58,8,0,66,3,WHITE);
      for(const side of [-1,1]){s.limb(side*10,56,1.3,0,75,1.3,flat(CAP,2));s.limb(side*12.6,57,1,0,79,1,flat(RED,2));}
    }else{
      for(let h=68;h<96;h++)s.px(0,h,WHITE[1]);for(const h of [72,82,92])s.oval(1,h,1,1,flat(WHITE,0));
      s.oval(13,72,3.4,4,CAP);s.limb(13,70,.5,13,74,.5,flat(GOLD,2));
    }
    s.limb(0,50,7,0,58,7.5,skin);s.limb(0,59,5,0,63,2,skin);
    for(const side of [-1,1])s.limb(side*9,56,2.6,side*3,64,1.7,WHITE);
    for(const side of [-1,1])s.oval(side*12.6,y+3,2.6,4,skin);
    s.oval(0,y-3,12.6,13.6,hair);s.oval(0,y+2,11.6,14.6,skin);
    if(beard){s.limb(-8.6,y+8,3,0,y+13.6,4,hair);s.limb(8.6,y+8,3,0,y+13.6,4,hair);}
    face(s,0,y+2,skin,hair);
    if(moustache)for(const side of [-1,1])s.limb(.6,y+8.2,1.3,side*5+.6,y+9.4,1,hair);
    if(beard)s.limb(-1.6,y+9.4,.8,2.6,y+9.4,.8,flat(PINK,1));
    // Hair last, so that it sits on the forehead.
    if(cut==='crop'){s.oval(0,y-9,11.4,6,hair);}
    if(cut==='neat'){s.limb(-9,y-7,4,7,y-11,4.6,hair);s.limb(7,y-11,4,10.6,y-4,2.4,hair);s.limb(-11,y-6,2,-11,y+2,1.6,hair);}
    if(cut==='curly')for(let i=0;i<9;i++){const a=Math.PI*(1+i/8);s.oval(Math.cos(a)*11.4,y-4+Math.sin(a)*9.6,4.6,4.6,hair);}
    if(cut==='tousled'){for(const [hx,hy,r] of [[-9,-8,4],[-4,-12,4.6],[2,-13,4.8],[8,-10,4.4],[11,-5,2.6],[-11.4,-3,2.4]])s.oval(hx,y+hy,r,r*.95,hair);s.limb(-6,y-9,2.4,-1,y-6.4,1,hair);s.limb(1,y-9,2.4,5,y-6.8,1,hair);}
  });
  // Each has a habit: polish it, study the seam, or toss it up.
  const rub=Math.sin(t*9),toss=style==='spin'?Math.abs(Math.sin(t*3.2)):0,turn=style==='swing'?Math.sin(t*2.2)*.9:style==='spin'?t*7:style==='fast'?t*3:.5;
  const bx=style==='fast'?12+rub*3:style==='spin'?19:2,by=style==='fast'?84+rub*2.4:style==='spin'?80-toss*30:78;
  const ball=()=>s.outlined(()=>{
    s.oval(bx,by,7.6,7.6,RED);
    for(let i=-6;i<=6;i++){const u=i/7,bend=(1-u*u)*2.4,px=Math.cos(turn),py=Math.sin(turn);for(const d of [-1,1]){const a=i,b=d*1.1+bend;if(i&1)s.px(bx+a*px-b*py,by+a*py+b*px,flat(WHITE,2)[0]);}}
  });
  const sleeve=jumper?WHITE:WHITE;
  const arm=(side:number,hx:number,hy:number)=>s.outlined(()=>{
    s.limb(side*27,86,8,side*25,97,8,sleeve);s.limb(side*24,93,5,hx+side*6,hy+5,4.2,skin);s.oval(hx+side*3.4,hy+3.6,5,4.4,skin);
    for(let i=0;i<3;i++)s.limb(hx+side*2,hy+1.4+i*2.7,1.5,hx-side*3.4,hy+1+i*2.7,1.3,skin);
  });
  if(style==='fast'){arm(-1,-15,86);ball();arm(1,bx+4,by+1);}
  else if(style==='spin'){arm(-1,-15,87);arm(1,19,86);ball();}
  else{arm(-1,bx-7,by+3);ball();arm(1,bx+7,by+3);}
  s.end();
}
/** Runs until the picture is taken away. Still when animations are off. */
export function mountBowler(canvas:HTMLCanvasElement,style:BowlingStyle,moving=true){
  const s=new Screen(canvas,BOWLER_SIZE.height);
  if(!s.ready)return;
  backdrop(s,8);
  const start=performance.now();let drawn=-1e9;
  const tick=(now:number)=>{
    if(!canvas.isConnected||canvas.offsetParent===null)return;
    if(now-drawn>45){drawn=now;drawBowler(s,style,(now-start)/1000);}
    requestAnimationFrame(tick);
  };
  drawBowler(s,style,0);
  if(moving)requestAnimationFrame(tick);
}

export const COMMENTATOR_SIZE={width:76,height:56} as const;
/** In the box above the pavilion, with his headset and a mug of tea. */
export class CommentatorPicture{
  private readonly s:Screen;
  constructor(canvas:HTMLCanvasElement){this.s=new Screen(canvas,COMMENTATOR_SIZE.height);if(this.s.ready)backdrop(this.s,4);}
  get ready(){return this.s.ready;}
  draw(mood:CommentaryMood,talking=false){
    const {s}=this,x=-3,y=mood==='out'?24:23;
    const line=(x0:number,y0:number,x1:number,y1:number,c:number)=>s.limb(x0,y0,.5,x1,y1,.5,[c,c,c,c]);
    s.begin();
    s.outlined(()=>{
      s.limb(x-13,49,9,x-15,62,9,TWEED);s.limb(x+13,49,9,x+15,62,9,TWEED);s.limb(x,46,10,x,62,14,TWEED);
      s.limb(x,42,5,x,52,2,WHITE);s.limb(x,45,1.6,x,54,2.2,RED);
      for(const side of [-1,1]){s.limb(x+side*8,42,2.6,x+side*2.4,54,2,TWEED);s.limb(x+side*4.6,39,1.5,x+side*1.6,43.5,1.2,WHITE);}
      s.limb(x,34,4.6,x,40,4.6,PINK);
      for(const side of [-1,1])s.oval(x+side*9.4,y+1.5,2,3,PINK);
      s.oval(x,y-2,10.2,10.6,GREY);s.oval(x,y+1.6,9,11,PINK);
      s.limb(x-8,y-6,2.8,x+2,y-9.4,3,GREY);s.limb(x+2,y-9.4,3,x+8.4,y-5,2.4,GREY);
    });
    for(const side of [-1,1]){
      const e=x+side*4;
      // Spectacles, with his eyes half closed when it all goes wrong.
      if(mood==='out')line(e-1,y+1,e+1,y+1,BLACK[0]);
      else{s.px(e-1,y,WHITE[3]);s.px(e+1,y,WHITE[3]);s.px(e,y,BLACK[0]);s.px(e,y+1,BLACK[0]);s.px(e-1,y+1,WHITE[2]);s.px(e+1,y+1,WHITE[2]);}
      for(let i=-2;i<=2;i++){s.px(e+i,y-2,BLACK[2]);s.px(e+i,y+3,BLACK[2]);}for(let i=-1;i<=2;i++){s.px(e-3,y+i,BLACK[2]);s.px(e+3,y+i,BLACK[2]);}
      const lift=mood==='pleased'?-1:0,slope=mood==='concerned'||mood==='out'?1.2:0;
      line(e-side*2,y-4+lift-slope,e+side*2.4,y-4+lift+slope,GREY[0]);
    }
    s.px(x,y-1,BLACK[2]);s.limb(x,y+2.4,.8,x+.3,y+4.6,1.2,PINK);
    const my=y+7,lip=hex('#5a2018')>>>0;
    if(talking){s.oval(x+.3,my,2.7,1.9,BLACK);line(x-1.4,my-1.2,x+2,my-1.2,WHITE[3]);}
    else if(mood==='pleased'){line(x-2.6,my-.8,x-1,my+.4,lip);line(x-1,my+.4,x+1.8,my+.4,lip);line(x+1.8,my+.4,x+3.2,my-.8,lip);}
    else if(mood==='neutral')line(x-2,my,x+2.4,my,lip);
    else{line(x-2.4,my+1,x-.8,my,lip);line(x-.8,my,x+1.6,my,lip);line(x+1.6,my,x+3,my+1,lip);}
    // A headset: band, cups and a microphone at the corner of his mouth.
    for(let a=0;a<12;a++){const at=(n:number)=>{const u=Math.PI*(1+n/12);return [x+Math.cos(u)*11,y-1+Math.sin(u)*12] as const;},[x0,y0]=at(a),[x1,y1]=at(a+1);s.limb(x0,y0,1,x1,y1,1,[BLACK[0],BLACK[1],BLACK[3],BLACK[3]]);}
    for(const side of [-1,1])s.oval(x+side*11,y+2,2.8,4.2,[BLACK[0],BLACK[1],BLACK[3],GREY[1]]);
    s.limb(x+11,y+5,.6,x+8,y+10,.6,BLACK);s.limb(x+8,y+10,.6,x+5.5,y+10.4,1.1,BLACK);
    s.outlined(()=>{s.limb(-44,55,3,44,55,3,DESK);});
    s.outlined(()=>{
      for(let h=44;h<53;h++)for(let i=-4;i<4;i++)s.px(25+i,h,h===48||h===49?RED[i>1?1:2]:CREAM[i>1?1:i<-2?2:3]);
      for(let h=46;h<51;h++)s.px(30,h,CREAM[1]);s.px(29,46,CREAM[1]);s.px(29,50,CREAM[1]);
    });
    s.end();
  }
}
