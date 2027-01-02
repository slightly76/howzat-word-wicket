import type { BowlingStyle } from '../game/bowling';
import type { FieldSetting } from '../ui/fieldSettings';
import { hex, pal, type Tones } from './palette';
import { drawCarPark } from './carPark';
import { BOARD_HIT, CAR_PARK, PLAYS, type PlayKind, type PlayTiming, type Signal } from './plays';

/** A tiny software renderer: everything is drawn pixel by pixel at low
 * resolution, with four-tone shading, in the spirit of 16-bit sports games. */
/** The view is always this many pixels tall; its width follows the screen. */
export const VIEW_HEIGHT=270;
const H=VIEW_HEIGHT;
type Point=readonly [number,number];
const WHITE=pal('#4d5b70','#8f9cae','#ccd3da','#f6f7f5'),COAT=pal('#59636c','#a3a9ab','#dcdcd6','#fbf9f0'),
  NAVY=pal('#0a0f22','#16224a','#253c78','#3d5c9c'),HELM=pal('#0a2a52','#124c86','#2b80bf','#8ccdf0'),
  BAT=pal('#62390f','#a06824','#d49c44','#f4d285'),RED=pal('#570a0e','#9c1419','#d62c2a','#ff8c72'),
  PINK=pal('#6a3420','#aa6540','#d8955f','#f2bf90'),BROWN=pal('#2e170d','#5a301b','#86502f','#ad7448'),
  STRAW=pal('#6c5a3a','#b09a68','#ded0a0','#f7efcf'),GLOVE=pal('#1d3a2c','#2f6a4c','#4c9a70','#9ad0ae'),
  CAP=pal('#06261a','#0d4230','#176349','#3f9a75'),HAIR=pal('#1a100a','#2c1c12','#42301f','#5c452e'),BLACK=pal('#050505','#161616','#2a2a2a','#444444');
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16);
export class Screen{
  W=0;
  /** Middle of the picture: everything on the ground is placed from here. */
  ox=0;
  private ctx:CanvasRenderingContext2D|null;
  private img!:ImageData;
  buf!:Uint32Array;
  private back!:Uint32Array;
  /** Where a ball was last drawn, so that a six can pass over the scoreboard. */
  near:{x:number;y:number;r:number}|null=null;
  constructor(private readonly canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d');this.resize(172);}
  resize(w:number){
    if(!this.ctx||w===this.W)return;
    this.W=w;this.canvas.width=w;this.canvas.height=H;this.img=this.ctx.createImageData(w,H);
    this.buf=new Uint32Array(this.img.data.buffer);this.ox=Math.round(w/2);this.back=new Uint32Array(w*H);this.paintGround();
  }
  px(x:number,y:number,c:number){x=Math.round(x+this.ox);y=Math.round(y);if(x>=0&&x<this.W&&y>=0&&y<H)this.buf[y*this.W+x]=c;}
  /** A rounded limb from a to b, lit from the upper left. */
  limb(x0:number,y0:number,r0:number,x1:number,y1:number,r1:number,p:Tones){
    x0+=this.ox;x1+=this.ox;
    const R=Math.max(r0,r1)+1,a=Math.max(0,Math.floor(Math.min(x0,x1)-R)),b=Math.min(this.W-1,Math.ceil(Math.max(x0,x1)+R)),
      c=Math.max(0,Math.floor(Math.min(y0,y1)-R)),d=Math.min(H-1,Math.ceil(Math.max(y0,y1)+R)),dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){
      const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l)),r=r0+(r1-r0)*t,ex=x-(x0+dx*t),ey=y-(y0+dy*t),e=Math.hypot(ex,ey);
      if(e>r)continue;
      let tone=Math.floor(((-ex*.75-ey*.65)/r*.5+.5)*3.6+.45+(BAYER[(y&3)*4+(x&3)]-.5)*.7);
      if(r>2.2&&e>r-.8&&ex+ey>-r*.5)tone=0;
      this.buf[y*this.W+x]=p[Math.max(0,Math.min(3,tone))];
    }
  }
  oval(cx:number,cy:number,rx:number,ry:number,p:Tones){
    cx+=this.ox;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(H-1,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(this.W-1,cx+rx);x++){
      const u=(x-cx)/rx,v=(y-cy)/ry;if(u*u+v*v>1)continue;
      const tone=Math.floor(((-u*.7-v*.7)*.5+.5)*3.6+.4+(BAYER[(y&3)*4+(x&3)]-.5)*.6);
      this.buf[y*this.W+x]=p[Math.max(0,Math.min(3,tone))];
    }
  }
  shadow(cx:number,cy:number,rx:number,ry:number,colour=0xff0c2a10){
    cx+=this.ox;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(H-1,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(this.W-1,cx+rx);x++)
      if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1&&(x+y)&1)this.buf[y*this.W+x]=colour;
  }
  private paintGround(){
    const {W,back:b,ox}=this;let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    const G=pal('#1c5416','#236219','#2b701e','#347e26'),P=pal('#7a6a28','#8f7d33','#a08d40','#b29f52'),C=pal('#c8452f','#e8d9a8','#3c5f9c','#26364d','#8d6a4a','#d9dde0','#5b2f3a');
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const g=1+(Math.floor((x-ox+900)/(18+y*.16))&1)+(rnd()<.16?1:0)-(rnd()<.14?1:0);
      b[y*W+x]=G[Math.max(0,Math.min(3,g))];
      const half=33+(y-72)*.185;
      if(y>=70&&Math.abs(x-ox)<half+ (rnd()-.5)*5){
        const edge=(half-Math.abs(x-ox))/half;let t=1.6+(rnd()-.5)*1.7+(edge<.16?-.8:0);
        if(edge>.1||rnd()<.6)b[y*W+x]=P[Math.max(0,Math.min(3,Math.round(t)))];
      }
      if(y<15){const seat=rnd();b[y*W+x]=(y%5===4)?hex('#1a2230')>>>0:seat<.72?C[Math.floor(rnd()*7)]:hex('#2a3446')>>>0;}
      else if(y<20)b[y*W+x]=hex(y===15?'#f4f1e4':'#e9e4cf')>>>0;
      else if(y===20)b[y*W+x]=hex('#123a10')>>>0;
    }
    const line=(x0:number,y0:number,x1:number,y1:number,w=1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let i=0;i<=n;i++)for(let k=0;k<w;k++){const x=Math.round(ox+x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n)+k;if(x>=0&&x<W&&y<H&&rnd()<.93)b[y*W+x]=hex('#f3f1e0')>>>0;}};
    line(-46,99,46,99);line(-40,90,40,90);line(-34,80,-39,99);line(34,80,39,99);
    line(-70,212,70,212,2);line(-60,226,60,226,2);line(-54,212,-60,244,2);line(54,212,60,244,2);
  }
  begin(){this.near=null;this.buf.set(this.back);}
  end(){this.ctx?.putImageData(this.img,0,0);}
  get ready(){return this.ctx!==null;}
}
/** Size of things standing at ground line y. */
const depth=(y:number)=>.64+(y-96)/(222-96)*.44;

const clamp=(v:number)=>Math.max(0,Math.min(1,v)),ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Joints in units where a man stands about 60 tall, feet at 0,0. */
type Pose=Record<'head'|'neck'|'hip'|'kl'|'fl'|'kr'|'fr'|'h'|'bat',Point>;
const POSE:Record<'stance'|'lift'|'drive'|'follow'|'loft'|'block'|'cut'|'pull'|'ramp'|'leave'|'pad',Pose>={
  stance:{head:[-3,53],neck:[0,45],hip:[3,27],kl:[-5,15],fl:[-6,0],kr:[8,15],fr:[9,0],h:[-7,28],bat:[-10,5]},
  lift:{head:[-4,52],neck:[0,44],hip:[4,27],kl:[-6,15],fl:[-8,0],kr:[9,15],fr:[10,0],h:[6,36],bat:[17,54]},
  drive:{head:[-8,49],neck:[-4,42],hip:[2,25],kl:[-11,15],fl:[-13,-2],kr:[9,13],fr:[13,1],h:[-11,27],bat:[-15,4]},
  follow:{head:[-7,50],neck:[-3,43],hip:[1,26],kl:[-11,15],fl:[-13,-2],kr:[9,13],fr:[13,1],h:[4,50],bat:[20,62]},
  loft:{head:[-4,53],neck:[-1,45],hip:[1,27],kl:[-9,15],fl:[-12,-1],kr:[8,14],fr:[11,1],h:[8,56],bat:[27,46]},
  cut:{head:[-4,50],neck:[-1,43],hip:[3,26],kl:[-6,14],fl:[-8,0],kr:[9,14],fr:[12,0],h:[-14,37],bat:[-34,39]},
  pull:{head:[-3,51],neck:[0,43],hip:[3,26],kl:[-9,15],fl:[-12,-1],kr:[9,15],fr:[12,0],h:[11,39],bat:[32,45]},
  ramp:{head:[-9,40],neck:[-4,34],hip:[4,19],kl:[-11,13],fl:[-13,-2],kr:[11,7],fr:[15,1],h:[-13,33],bat:[-20,52]},
  leave:{head:[-7,50],neck:[-3,43],hip:[2,26],kl:[-9,15],fl:[-11,-1],kr:[8,14],fr:[11,0],h:[3,47],bat:[12,69]},
  pad:{head:[-8,48],neck:[-4,41],hip:[1,25],kl:[-11,14],fl:[-13,-2],kr:[8,13],fr:[12,1],h:[3,27],bat:[17,10]},
  block:{head:[-9,47],neck:[-5,41],hip:[1,25],kl:[-11,14],fl:[-12,-2],kr:[8,13],fr:[12,1],h:[-12,25],bat:[-12,3]},
};
function mixPose(a:Pose,b:Pose,t:number):Pose{
  const mixed={...a};
  for(const k of Object.keys(a) as (keyof Pose)[])mixed[k]=[lerp(a[k][0],b[k][0],t),lerp(a[k][1],b[k][1],t)];
  return mixed;
}
function batter(s:Screen,x:number,y:number,p:Pose){
  const k=depth(y)*1.12,q=([a,b]:Point):[number,number]=>[x+a*k,y-b*k],L=(a:Point,ra:number,b:Point,rb:number,pl:Tones)=>s.limb(...q(a),ra*k,...q(b),rb*k,pl);
  s.shadow(x+4*k,y+1,17*k,4*k);
  for(const [kn,f,dx] of [[p.kr,p.fr,3],[p.kl,p.fl,-2]] as [Point,Point,number][]){
    L([p.hip[0]+dx,p.hip[1]],5,kn,4.4,WHITE);L([kn[0],kn[1]+3],5,[f[0],f[1]+2],4,WHITE);L([f[0]-3,f[1]+.5],2.1,[f[0]+1,f[1]+1],2.4,WHITE);
  }
  const behind=p.bat[1]>40;
  const bat=()=>{L(p.h,1.3,[lerp(p.h[0],p.bat[0],.28),lerp(p.h[1],p.bat[1],.28)],1.3,BLACK);L([lerp(p.h[0],p.bat[0],.3),lerp(p.h[1],p.bat[1],.3)],2.6,p.bat,3.2,BAT);};
  if(behind)bat();
  L([p.neck[0],p.neck[1]-3],8,p.hip,6.6,WHITE);
  const e1:Point=[lerp(p.neck[0],p.h[0],.5)-3,lerp(p.neck[1]-3,p.h[1],.5)-2];
  L([p.neck[0]+4,p.neck[1]-3],3.4,[e1[0]+5,e1[1]],3,WHITE);L([e1[0]+5,e1[1]],2.8,p.h,2.2,PINK);
  if(!behind)bat();
  L([p.neck[0]-3,p.neck[1]-3],3.6,e1,3,WHITE);L(e1,2.8,p.h,2.3,PINK);L(p.h,2.9,[p.h[0]+.6,p.h[1]-2],2.9,WHITE);
  L([p.neck[0]-1,p.neck[1]+2],2.6,p.head,2.6,PINK);
  const [hx,hy]=q(p.head);s.oval(hx-.6*k,hy,4.6*k,5.2*k,PINK);s.oval(hx,hy-2.6*k,5.8*k,4.4*k,HELM);s.limb(hx-6.6*k,hy-.8*k,.9*k,hx+1*k,hy-1*k,.9*k,HELM);
  for(let i=0;i<3;i++)s.limb(hx-5.6*k,hy+(1+i*1.7)*k,.35,hx-1*k,hy+(1.4+i*1.7)*k,.35,WHITE);
}
/** Anyone in whites. back: seen from behind. up: 0 arms down to 1 both arms up. */
type Man={run?:number;up?:number;armR?:Point;/** Both hands together, as for a catch. */hands?:Point;crouch?:number;back?:boolean;cap?:Tones;skin?:Tones;gloves?:boolean;bat?:boolean;k?:number};
function fielder(s:Screen,x:number,y:number,{run=0,up=0,armR,hands,crouch=0,back=false,cap=HELM,skin=PINK,gloves=false,bat=false,k=depth(y)}:Man={}){
  const lean=0,q=(a:number,b:number):[number,number]=>[x+a*k,y-b*k],L=(a:number,b:number,ra:number,c:number,d:number,rb:number,p:Tones)=>s.limb(...q(a,b),ra*k,...q(c,d),rb*k,p);
  const sw=Math.sin(run),hy=27-crouch*9,ny=45-crouch*15;
  s.shadow(x+3*k,y+1,15*k,3.6*k);
  const leg=(side:number,sg:number)=>{const lift=run?Math.max(0,sw*sg)*9:0;const kx=side*(5+crouch*4);L(side*4,hy,5,kx,15-crouch*3+lift*.6,4.1,WHITE);L(kx,15-crouch*3+lift*.6,4,side*5.5,1+lift,3,WHITE);L(side*5.5,1+lift,2.3,side*6.5,.6+lift,2.3,WHITE);};
  leg(-1,1);leg(1,-1);
  const hand=(side:number):Point=>hands?[hands[0]+side*2.6,hands[1]]:(side>0&&armR)||(up?[side*lerp(12,13,up),lerp(24,72,up)]:crouch?[side*5,18]:[side*(12),25+(run?side*sw*8:0)]);
  const arm=(side:number)=>{const [ax,ay]=hand(side),sx=side*7.5+lean,ex=lerp(sx,ax,.5)+side*2.5,ey=lerp(ny-3,ay,.5)-(ay>ny?0:1);
    L(sx,ny-3,3.6,ex,ey,3,WHITE);L(ex,ey,2.7,ax,ay,2.1,skin);s.oval(...q(ax,ay),(gloves?4:2.5)*k,(gloves?4.2:2.5)*k,gloves?GLOVE:skin);
    if(bat&&side<0){L(ax,ay,1.2,ax-.5,ay-7,1.2,BLACK);L(ax-.5,ay-8,2.5,ax-1.5,1,3.1,BAT);}};
  if(back===false&&!crouch){arm(-1);arm(1);}
  L(lean-4,ny-3,6.4,-3,hy,5.8,WHITE);L(lean+4,ny-3,6.4,3,hy,5.8,WHITE);
  if(!back)for(let i=0;i<4;i++){s.px(...q(lean-3+i*.9,ny+1-i*2),GLOVE[1]);s.px(...q(lean+3-i*.9,ny+1-i*2),GLOVE[1]);}
  if(back||crouch){arm(-1);arm(1);}
  L(lean,ny,2.7,lean,ny+4,2.7,skin);
  const [hx,hh]=q(lean,ny+8);
  s.oval(hx,hh,4.7*k,5.3*k,back?HAIR:skin);s.oval(hx,hh-2.6*k,5.3*k,3.7*k,cap);
  if(!back){s.limb(hx-4.6*k,hh-.6*k,.8*k,hx+4.6*k,hh-.6*k,.8*k,cap);s.px(hx-1.6*k,hh+1*k,BLACK[0]);s.px(hx+1.6*k,hh+1*k,BLACK[0]);}
}
function umpire(s:Screen,x:number,y:number,k:number,sig:Signal,t:number){
  const q=(a:number,b:number):[number,number]=>[x+a*k,y-b*k],L=(a:number,b:number,ra:number,c:number,d:number,rb:number,p:Tones)=>s.limb(...q(a,b),ra*k,...q(c,d),rb*k,p);
  L(-5,26,5.5,-5,0,4,NAVY);L(5,26,5.5,5,0,4,NAVY);
  const r=ease(t/.28);
  let a:Point=[-12,26],b:Point=[12,26];
  if(sig==='six'){a=[lerp(-12,-12,r),lerp(26,72,r)];b=[lerp(12,12,r),lerp(26,72,r)];}
  if(sig==='four'){const w=Math.sin(t*9)*r;b=[lerp(12,14-12*Math.abs(w)*.4+w*13,r),lerp(26,45,r)];}
  if(sig==='out')b=[lerp(12,9,r),lerp(26,71,r)];
  const arm=(sd:number,h:Point)=>{const ex=lerp(sd*10,h[0],.5)+sd*(sig&&h[1]>40?2:4),ey=lerp(41,h[1],.5);L(sd*10,41,4.6,ex,ey,3.9,COAT);L(ex,ey,3.7,h[0],h[1],3,COAT);s.oval(...q(h[0],h[1]+2),2.8*k,3*k,PINK);};
  const up=sig==='six'||sig==='out'||sig==='four';
  if(!up){arm(-1,a);arm(1,b);}
  L(-6,39,8,-5,22,8,COAT);L(6,39,8,5,22,8,COAT);L(-9,42,5,9,42,5,COAT);
  s.limb(...q(0,38),.4,...q(0,16),.4,COAT.map(()=>COAT[1]));
  if(up){arm(-1,a);arm(1,b);if(sig==='out')L(b[0],b[1]+3,1.2,b[0]+.5,b[1]+10,1,PINK);}
  const no=sig==='no'?Math.sin(t*13)*1.6*Math.max(0,1-t/.8):0;
  L(0,46,3.2,no*.4,51,3.2,PINK);const [hx,hy]=q(no,54);
  s.oval(hx,hy,5.2*k,5.6*k,HAIR);s.oval(hx,hy-3.4*k,6*k,5*k,STRAW);s.limb(hx-5.4*k,hy-1.9*k,1*k,hx+5.4*k,hy-1.9*k,1*k,NAVY);s.oval(hx,hy-.4*k,9.6*k,2.2*k,STRAW);
}
/** uproot: the middle stump goes cartwheeling instead of leaning back. */
function wicket(s:Screen,x:number,y:number,k:number,broken=0,uproot=false){
  for(let i=-1;i<2;i++){
    if(uproot&&broken&&i===0){
      const u=Math.min(1,broken/.75),turn=u*7.6,cx=x+u*26*k,cy=y-11*k-Math.sin(u*Math.PI)*34*k+u*9*k,dx=Math.sin(turn)*11*k,dy=Math.cos(turn)*11*k;
      s.limb(cx-dx,cy+dy,1.25*k,cx+dx,cy-dy,1.25*k,RED);continue;
    }
    const f=broken?Math.min(1,broken*2.6):0,d=i*5*f+(i||.6)*6*f;
    s.limb(x+i*4*k+d*.2,y,1.25*k,x+i*4*k+d,y-23*k*(1-f*.35)-(i===0?f*9:0),1.25*k,RED);}
  const f=broken;s.limb(x-4.5*k-f*20,y-24*k-Math.sin(Math.min(1,f)*3.1)*26,.9*k,x-.5*k-f*14,y-24.4*k-Math.sin(Math.min(1,f)*3.1)*32,.9*k,STRAW);
  s.limb(x+.5*k+f*16,y-24*k-Math.sin(Math.min(1,f)*3.1)*30,.9*k,x+4.5*k+f*22,y-24.4*k-Math.sin(Math.min(1,f)*3.1)*24,.9*k,STRAW);
}
type Ball=readonly [x:number,y:number,height:number,radius:number];
function ball(s:Screen,[x,y,h,r]:Ball){const k=depth(y);if(y<H+20&&h>.5)s.shadow(x+h*.12,y,Math.max(1.4,r*.9),Math.max(.9,r*.4));const by=y-h*k;s.near={x:x+s.ox,y:by,r};
  s.oval(x,by,r,r,RED);if(r>4)s.limb(x-r*.25,by-r*.9,r*.07+.4,x+r*.2,by+r*.9,r*.07+.4,WHITE);}

/** How each bowler looks: seconds of run-up and flight, where the run starts,
 * and how far the ball moves sideways in the air and off the pitch. */
const BOWLING:Record<BowlingStyle,{runUp:number;flight:number;from:number;stride:number;swerve:number;turn:number;loop:number;skin:Tones;hair:Tones}>={
  medium:{runUp:.95,flight:.5,from:282,stride:19,swerve:0,turn:0,loop:0,skin:BROWN,hair:HAIR},
  fast:{runUp:.85,flight:.36,from:330,stride:25,swerve:0,turn:0,loop:0,skin:PINK,hair:STRAW},
  swing:{runUp:.95,flight:.54,from:290,stride:19,swerve:17,turn:0,loop:0,skin:PINK,hair:HAIR},
  spin:{runUp:.9,flight:.8,from:248,stride:10,swerve:-5,turn:13,loop:22,skin:BROWN,hair:HAIR},
};
export function playTiming(kind:PlayKind,style:BowlingStyle):PlayTiming{
  const {runUp,flight}=BOWLING[style],contact=runUp+flight;
  return {release:runUp,contact,signal:contact+PLAYS[kind].signal,end:contact+PLAYS[kind].end};
}
export type Play={kind:PlayKind;t:number;side:1|-1;timing:PlayTiming};
/** Seconds: the batters meet, the clue is given, and both walk back. */
export const PARTNER_TIMING={meet:.9,reveal:1.25,leave:2.2,end:3.1} as const;

type Place={x:number;y:number;k:number;skin?:Tones};
/** Who stands where. The first two in the ring may chase; slips never do. */
const FIELDS:Record<FieldSetting,{ring:readonly [Place,Place];slips:readonly Place[]}>={
  balanced:{ring:[{x:-70,y:112,k:.72},{x:78,y:134,k:.76,skin:BROWN}],slips:[{x:-42,y:86,k:.6,skin:BROWN}]},
  attacking:{ring:[{x:-62,y:124,k:.77},{x:66,y:100,k:.68,skin:BROWN}],slips:[{x:-38,y:85,k:.6,skin:BROWN},{x:-56,y:88,k:.61}]},
  defensive:{ring:[{x:-80,y:84,k:.56},{x:78,y:80,k:.55,skin:BROWN}],slips:[]},
};

/** Draw one moment. With no play, everyone waits for the next ball. */
export function drawScene(s:Screen,{play,partner,clock,field,style}:{play?:Play;partner?:number;clock:number;field:FieldSetting;style:BowlingStyle}){
  s.begin();
  const how=BOWLING[style],kind=play?.kind,t=play?.t??0,side=play?.side??1;
  const release=play?.timing.release??0,contact=play?.timing.contact??0;
  const hit=play?t-contact:-9,sig=play&&t>play.timing.signal?t-play.timing.signal:-1;
  if(kind==='six-car'&&hit>CAR_PARK.from&&hit<CAR_PARK.to){drawCarPark(s,hit);s.end();return;}
  const spec=kind&&PLAYS[kind],moment=spec?.moment??9,out=spec?.sign==='out';
  // Past the bat or off its edge: nobody knows the answer until the umpire gives it.
  const bowled=kind==='bowled'||kind==='bowled-rare',padded=kind==='pad'||kind==='lbw',edged=kind==='caught-behind'||kind==='caught-slip';
  const beaten=kind==='miss'||bowled||edged;
  const appeal=hit>moment?ease((hit-moment)/.2)*(!out&&sig>.15?1-ease((sig-.15)/.3):1):0;
  // Those further out only celebrate once it is certain, so a shout for a
  // wicket looks the same whether or not the finger goes up.
  const joy=out?spec!.asks?ease((sig-.1)/.25):appeal:0;
  const runs=kind==='runs1'||kind==='run-out'?1:kind==='runs2'?2:kind==='runs3'?3:0;
  const ran=runs?clamp((hit-.15)/((kind==='run-out'?1.45:spec!.signal)-.15))*runs:0;
  const crossed=ran<=0?0:ease(ran<=1?ran:ran<=2?2-ran:ran-2);
  const stride=ran>0&&ran<runs?clock*17:0,returning=ran>1&&ran<2;
  const ready=play&&hit<0?.55:.35,chase=runs?clamp(hit/.7):0;
  const {ring,slips}=FIELDS[field];
  const reach=(u:number,to:Point):Point=>[to[0]*u,lerp(24,to[1],u)];
  slips.forEach((p,i)=>{
    const taking=kind==='caught-slip'&&i===0&&hit>.05,held=taking&&hit>moment;
    fielder(s,p.x,p.y,{crouch:held?0:play?.9*(1-appeal):.55,up:held?0:appeal*.8,hands:taking?held?[2,lerp(20,66,appeal)]:reach(ease(hit/.2),[3,20]):undefined,cap:CAP,skin:p.skin,k:p.k});
    if(held)s.oval(p.x+2*p.k,p.y-(lerp(20,66,appeal)+3)*p.k,1.8,1.8,RED);
  });
  ring.forEach((p,i)=>{
    const mine=(side<0)===(i===0),chasing=chase>0&&mine,x=p.x+(chasing?side*chase*(kind==='run-out'?9:20):0);
    if(kind==='caught'&&mine&&hit>0){
      const held=hit>moment,at:Point=held?[0,lerp(61,72,appeal)]:reach(ease((hit-.5)/.4),[0,61]);
      fielder(s,x,p.y,{hands:hit>.5?at:undefined,cap:CAP,skin:p.skin,k:p.k});
      if(held)s.oval(x,p.y-(at[1]+3)*p.k,2,2,RED);
      return;
    }
    // A run-out: pick up on the move and throw.
    const throwing=kind==='run-out'&&mine&&hit>.68&&hit<1;
    fielder(s,x,p.y,{crouch:chasing||joy?0:ready,run:chasing&&chase<1?clock*17:0,up:joy*.9,armR:throwing?[9+Math.sin((hit-.68)*12)*8,40+Math.cos((hit-.68)*12)*22]:undefined,cap:CAP,skin:p.skin,k:p.k});
  });
  const collects=kind==='miss'||kind==='leave'||kind==='caught-behind',kx=collects&&hit>-.2?-17:-15,holds=(kind==='miss'||kind==='caught-behind')&&hit>.18;
  fielder(s,kx,84,{crouch:appeal?0:.85,up:holds?0:appeal*.8,hands:holds?[0,lerp(20,68,appeal)]:undefined,gloves:true,cap:CAP,k:.62});
  if(holds)s.oval(kx,84-(lerp(20,68,appeal)+4)*.62,1.8,1.8,RED);
  const order:[number,()=>void][]=[[91,()=>wicket(s,-7,91,.74,bowled&&hit>.04?hit-.04:0,kind==='bowled-rare')]];
  const idle=Math.sin(clock*2.1)*.25;
  let p=POSE.stance;
  if(play){
    p=mixPose(POSE.stance,POSE.lift,ease((t-release+.15)/.3));
    const into=(seconds:number,early:number)=>ease((hit+early)/seconds);
    if(kind==='block')p=mixPose(p,POSE.block,into(.2,.2));
    else if(kind==='leave')p=mixPose(p,POSE.leave,into(.25,.3));
    else if(padded)p=mixPose(p,POSE.pad,into(.2,.12));
    else if(beaten)p=mixPose(p,POSE.drive,into(.2,.06));
    else if(kind==='six-board')p=mixPose(p,POSE.ramp,into(.2,.16));
    else{p=mixPose(p,POSE.drive,into(.13,.13));p=mixPose(p,kind==='four-cut'?POSE.cut:kind==='four-pull'||kind==='six-pull'?POSE.pull:spec!.sign==='six'||kind==='caught'?POSE.loft:POSE.follow,ease(hit/.2));}
    if(out&&sig>.2)p={...p,head:[p.head[0]-1,p.head[1]-3*ease((sig-.2)/.4)]};
  }else p={...p,bat:[p.bat[0],p.bat[1]+Math.max(0,Math.sin(clock*2.6))*3],head:[p.head[0],p.head[1]+idle]};
  // A word in the middle: both batters walk in, talk, and walk back.
  const P=PARTNER_TIMING,chat=partner===undefined?0:partner<P.leave?ease(partner/P.meet):1-ease((partner-P.leave)/(P.end-P.leave));
  const walking=partner!==undefined&&chat>0&&chat<1?clock*11:0;
  if(ran>0||chat>0){
    const y=ran>0?lerp(98,216,crossed):lerp(98,136,chat),x=ran>0?lerp(6,-52,crossed):lerp(9,-9,chat);
    order.push([y,()=>fielder(s,x,y,{run:stride||walking,bat:true,back:returning||(walking>0&&partner!>P.leave),k:depth(y)*1.05})]);
    const y2=ran>0?lerp(216,98,crossed):lerp(217,150,chat),x2=ran>0?lerp(79,34,crossed):lerp(79,18,chat);
    order.push([y2,()=>fielder(s,x2,y2,{run:stride||walking,bat:true,back:!returning&&!(walking>0&&partner!>P.leave),k:depth(y2)*1.05})]);
  }else{
    order.push([97,()=>batter(s,9,97,p)],[217,()=>fielder(s,79,217,{back:true,bat:true,k:depth(217)*1.05})]);
  }
  // Bowler: in from the left of the umpire, then away to the off side.
  if(play){
    const run=clamp(t/release),after=t-release;
    const y=after<0?lerp(how.from,206,run):206-ease(after/.7)*26,x=after<0?lerp(-72,-22,run):-22-ease(after/.8)*16+(runs?ease(hit/.6)*38:0); // behind the stumps for the throw
    const swing=after>-.22&&after<.2?after/.2*1.9:null;
    order.push([Math.min(y,390),()=>fielder(s,x,y,{back:true,run:after<.5?t*how.stride:0,up:appeal,armR:swing===null?undefined:[9+Math.sin(swing)*12,42+Math.cos(swing)*27],hands:kind==='caught-bowled'&&hit>.2?[9,lerp(lerp(24,56,ease((hit-.2)/.25)),74,appeal)]:undefined,cap:how.hair,skin:how.skin,k:depth(y)*1.04})]);
  }else order.push([236,()=>fielder(s,-72,236,{back:true,cap:how.hair,skin:how.skin,k:depth(236)})]);
  order.push([222,()=>wicket(s,0,222,depth(222),kind==='run-out'&&hit>moment?hit-moment:0)]);
  let over:Ball|null=null;
  if(play&&t>=release){
    let b:Ball|null=null;
    if(hit<0){
      const u=(t-release)/(contact-release),v=1-(1-u)**1.5,air=clamp(u/.62);
      // Swing bends in the air; spin loops, then turns off the pitch.
      const bend=Math.sin(u*Math.PI)*how.swerve-how.turn*(u<.62?air:1-(u-.62)/.38);
      const to=padded?-1:kind==='leave'?-15:-7;
      b=[lerp(-12,to,u)+bend,lerp(200,98,v),u<.62?lerp(56,0,air**1.7)+Math.sin(air*Math.PI)*how.loop:Math.sin((u-.62)/.38*1.57)*(bowled?12:padded?9:17),lerp(2.7,1.9,v)];
    }else if(kind==='six'||kind==='six-car'){
      const u=hit/1.2,y=98+u**2*150;
      if(u<=1.25)b=[lerp(-8,26,u**1.6),y,(y-(82-u*48-u**4*90))/depth(y),1.9+u**3*30];
      if(b&&hit>.6){over=b;b=null;}
    }else if(kind==='six-pull'){
      const u=hit/1.1;if(u<=1.2)over=[-8+u*175,98+u*44,14+Math.sin(Math.min(1,u*.72)*Math.PI)*165,1.9+u*2.6];
    }else if(kind==='six-board'){
      // Over the keeper, off the scoreboard and down on to the grass.
      const u=hit/BOARD_HIT,v=clamp((hit-BOARD_HIT)/.45),y=u<1?lerp(89,27,u)-Math.sin(u*Math.PI)*9:27+v*v*30;
      over=[-8+Math.min(1,u)*20+v*8,y,0,u<1?2.5:2.1];
    }else if(kind==='four-cut'){
      const u=hit/1;if(u<=1.1)b=[-8-u*105,98-u*72,Math.abs(Math.sin(u*9))*3*(1-u*.6),2-u*.6];
    }else if(kind==='four-pull'){
      const u=hit/.85;if(u<=1.4)b=[-8+u*118,98+u*65,Math.abs(Math.sin(u*9))*4*(1-u*.5),1.9+u*.8];
    }else if(kind==='four'){
      const u=hit/.95;if(u<=1.1)b=[-8-side*u*30-side*u*u*60,98+u**1.35*190,Math.abs(Math.sin(u*9))*5*(1-u*.6),1.9+u*3];
    }else if(kind==='caught'){
      const to=ring[side<0?0:1],u=hit/moment;if(u<1)b=[lerp(-8,to.x,u),lerp(98,to.y,u),lerp(14,63,u)+Math.sin(u*Math.PI)*62,2.1];
    }else if(kind==='caught-slip'){
      const to=slips[0]??ring[0],u=hit/moment;if(u<1)b=[lerp(-8,to.x+2,u),lerp(98,to.y+1,u),lerp(15,22,u),1.8];
    }else if(kind==='caught-bowled'){
      const u=hit/moment,x=-38+9*depth(180);b=u<1?[lerp(-8,x,u),lerp(98,181,u),lerp(8,58,u)+Math.sin(u*Math.PI)*12,lerp(1.9,2.8,u)]:[x,181,lerp(60,79,appeal),2.8];
    }else if(kind==='run-out'){
      const from=ring[side<0?0:1],fx=from.x+side*9;
      if(hit<.55){const u=hit/.55;b=[lerp(-8,fx,u),lerp(98,from.y,u),Math.abs(Math.sin(u*7))*5*(1-u),2.1];}
      else if(hit>.8&&hit<moment){const u=(hit-.8)/(moment-.8);b=[lerp(fx,side*2,u),lerp(from.y,221,u),lerp(44,16,u)+Math.sin(u*Math.PI)*16,lerp(2,2.9,u)];}
      else if(hit>=moment){const u=ease((hit-moment)/.5);b=[-side*u*26,221+u*6,(1-u)*12,2.9];}
    }else if(runs){
      const u=clamp(hit/.75),to=ring[side<0?0:1];b=[lerp(-8,to.x+side*14,u),lerp(98,to.y,u),Math.abs(Math.sin(u*7))*6*(1-u),2.1];
    }else if(kind==='block'){const u=ease(hit/.6);b=[-9-u*9,100+u*20,0,2.1];}
    else if(padded){const u=clamp(hit/.45);b=[-1-u*9,99+u*12,9*(1-u*u),2];}
    else if(bowled)b=hit<.08?[-7,94,10,1.9]:[-7-Math.min(18,hit*34),88-Math.min(12,hit*20),Math.max(0,8-hit*20),1.8];
    else if(hit<.1)b=[lerp(-7,-11,hit/.1),lerp(98,86,hit/.1),17,1.8];
    if(b){const at=b;order.push([kind==='caught-bowled'&&hit>moment?184:at[1],()=>ball(s,at)]);}
  }
  for(const [,draw] of order.sort((a,b)=>a[0]-b[0]))draw();
  s.near=null;
  umpire(s,0,304,1.36,sig<0?null:spec!.sign,Math.max(0,sig));
  if(over)ball(s,over);
  s.end();
}
