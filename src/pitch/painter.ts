import type { BowlingStyle } from '../game/bowling';
import type { FieldSetting } from '../ui/fieldSettings';

/** A tiny software renderer: everything is drawn pixel by pixel at low
 * resolution, with four-tone shading, in the spirit of 16-bit sports games. */
/** The view is always this many pixels tall; its width follows the screen. */
export const VIEW_HEIGHT=270;
const H=VIEW_HEIGHT;
type Tones=readonly number[];
type Point=readonly [number,number];
const hex=(h:string)=>{const n=parseInt(h.slice(1),16);return 0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16);};
const pal=(...c:string[]):Tones=>c.map(h=>hex(h)>>>0);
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
  shadow(cx:number,cy:number,rx:number,ry:number){
    cx+=this.ox;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(H-1,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(this.W-1,cx+rx);x++)
      if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1&&(x+y)&1)this.buf[y*this.W+x]=0xff0c2a10;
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
const POSE:Record<'stance'|'lift'|'drive'|'follow'|'loft'|'block',Pose>={
  stance:{head:[-3,53],neck:[0,45],hip:[3,27],kl:[-5,15],fl:[-6,0],kr:[8,15],fr:[9,0],h:[-7,28],bat:[-10,5]},
  lift:{head:[-4,52],neck:[0,44],hip:[4,27],kl:[-6,15],fl:[-8,0],kr:[9,15],fr:[10,0],h:[6,36],bat:[17,54]},
  drive:{head:[-8,49],neck:[-4,42],hip:[2,25],kl:[-11,15],fl:[-13,-2],kr:[9,13],fr:[13,1],h:[-11,27],bat:[-15,4]},
  follow:{head:[-7,50],neck:[-3,43],hip:[1,26],kl:[-11,15],fl:[-13,-2],kr:[9,13],fr:[13,1],h:[4,50],bat:[20,62]},
  loft:{head:[-4,53],neck:[-1,45],hip:[1,27],kl:[-9,15],fl:[-12,-1],kr:[8,14],fr:[11,1],h:[8,56],bat:[27,46]},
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
type Man={run?:number;up?:number;armR?:Point;crouch?:number;back?:boolean;cap?:Tones;skin?:Tones;gloves?:boolean;bat?:boolean;k?:number};
function fielder(s:Screen,x:number,y:number,{run=0,up=0,armR,crouch=0,back=false,cap=HELM,skin=PINK,gloves=false,bat=false,k=depth(y)}:Man={}){
  const lean=0,q=(a:number,b:number):[number,number]=>[x+a*k,y-b*k],L=(a:number,b:number,ra:number,c:number,d:number,rb:number,p:Tones)=>s.limb(...q(a,b),ra*k,...q(c,d),rb*k,p);
  const sw=Math.sin(run),hy=27-crouch*9,ny=45-crouch*15;
  s.shadow(x+3*k,y+1,15*k,3.6*k);
  const leg=(side:number,sg:number)=>{const lift=run?Math.max(0,sw*sg)*9:0;const kx=side*(5+crouch*4);L(side*4,hy,5,kx,15-crouch*3+lift*.6,4.1,WHITE);L(kx,15-crouch*3+lift*.6,4,side*5.5,1+lift,3,WHITE);L(side*5.5,1+lift,2.3,side*6.5,.6+lift,2.3,WHITE);};
  leg(-1,1);leg(1,-1);
  const hand=(side:number):Point=>(side>0&&armR)||(up?[side*lerp(12,13,up),lerp(24,72,up)]:crouch?[side*5,18]:[side*(12),25+(run?side*sw*8:0)]);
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
type Signal='six'|'four'|'out'|'no'|null;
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
function wicket(s:Screen,x:number,y:number,k:number,broken=0){
  for(let i=-1;i<2;i++){const f=broken?Math.min(1,broken*2.6):0,d=i*5*f+(i||.6)*6*f;
    s.limb(x+i*4*k+d*.2,y,1.25*k,x+i*4*k+d,y-23*k*(1-f*.35)-(i===0?f*9:0),1.25*k,RED);}
  const f=broken;s.limb(x-4.5*k-f*20,y-24*k-Math.sin(Math.min(1,f)*3.1)*26,.9*k,x-.5*k-f*14,y-24.4*k-Math.sin(Math.min(1,f)*3.1)*32,.9*k,STRAW);
  s.limb(x+.5*k+f*16,y-24*k-Math.sin(Math.min(1,f)*3.1)*30,.9*k,x+4.5*k+f*22,y-24.4*k-Math.sin(Math.min(1,f)*3.1)*24,.9*k,STRAW);
}
type Ball=readonly [x:number,y:number,height:number,radius:number];
function ball(s:Screen,[x,y,h,r]:Ball){const k=depth(y);if(y<H+20&&h>.5)s.shadow(x+h*.12,y,Math.max(1.4,r*.9),Math.max(.9,r*.4));const by=y-h*k;s.near={x:x+s.ox,y:by,r};
  s.oval(x,by,r,r,RED);if(r>4)s.limb(x-r*.25,by-r*.9,r*.07+.4,x+r*.2,by+r*.9,r*.07+.4,WHITE);}

export type PlayKind='six'|'four'|'runs1'|'runs2'|'runs3'|'block'|'miss'|'bowled';
/** How each bowler looks: seconds of run-up and flight, where the run starts,
 * and how far the ball moves sideways in the air and off the pitch. */
const BOWLING:Record<BowlingStyle,{runUp:number;flight:number;from:number;stride:number;swerve:number;turn:number;loop:number;skin:Tones;hair:Tones}>={
  medium:{runUp:.95,flight:.5,from:282,stride:19,swerve:0,turn:0,loop:0,skin:BROWN,hair:HAIR},
  fast:{runUp:.85,flight:.36,from:330,stride:25,swerve:0,turn:0,loop:0,skin:PINK,hair:STRAW},
  swing:{runUp:.95,flight:.54,from:290,stride:19,swerve:17,turn:0,loop:0,skin:PINK,hair:HAIR},
  spin:{runUp:.9,flight:.8,from:248,stride:10,swerve:-5,turn:13,loop:22,skin:BROWN,hair:HAIR},
};
/** Seconds after bat meets ball until the umpire signals, then until rest. */
const AFTER:Record<PlayKind,{signal:number;end:number}>={
  six:{signal:1.3,end:2.3},four:{signal:1.2,end:2.2},runs1:{signal:.9,end:1.15},runs2:{signal:1.5,end:1.75},runs3:{signal:2,end:2.25},
  block:{signal:.7,end:.85},miss:{signal:1.5,end:2.25},bowled:{signal:1.15,end:2.25},
};
export type PlayTiming={release:number;contact:number;signal:number;end:number};
export function playTiming(kind:PlayKind,style:BowlingStyle):PlayTiming{
  const {runUp,flight}=BOWLING[style],contact=runUp+flight;
  return {release:runUp,contact,signal:contact+AFTER[kind].signal,end:contact+AFTER[kind].end};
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
  const beaten=kind==='miss'||kind==='bowled';
  const appeal=beaten&&hit>.12?ease((hit-.12)/.2)*(kind==='miss'&&sig>.15?1-ease((sig-.15)/.3):1):0;
  const runs=kind==='runs1'?1:kind==='runs2'?2:kind==='runs3'?3:0;
  const ran=runs?clamp((hit-.15)/(AFTER[kind!].signal-.15))*runs:0;
  const crossed=ran<=0?0:ease(ran<=1?ran:ran<=2?2-ran:ran-2);
  const stride=ran>0&&ran<runs?clock*17:0,returning=ran>1&&ran<2;
  const ready=play&&hit<0?.55:.35,chase=runs?clamp(hit/.7):0;
  const {ring,slips}=FIELDS[field];
  for(const p of slips)fielder(s,p.x,p.y,{crouch:play?.9:.55,cap:CAP,skin:p.skin,k:p.k});
  ring.forEach((p,i)=>{
    const chasing=chase>0&&(side<0)===(i===0);
    fielder(s,p.x+(chasing?side*chase*20:0),p.y,{crouch:chasing?0:ready,run:chasing&&chase<1?clock*17:0,cap:CAP,skin:p.skin,k:p.k});
  });
  fielder(s,-15+(kind==='miss'?ease(hit*4+1)*5:0),84,{crouch:appeal?0:.85,up:appeal*.8,gloves:true,cap:CAP,k:.62});
  const order:[number,()=>void][]=[[91,()=>wicket(s,-7,91,.74,kind==='bowled'&&hit>.04?hit-.04:0)]];
  const idle=Math.sin(clock*2.1)*.25;
  let p=POSE.stance;
  if(play){
    p=mixPose(POSE.stance,POSE.lift,ease((t-release+.15)/.3));
    const into=(seconds:number,early:number)=>ease((hit+early)/seconds);
    if(kind==='block')p=mixPose(p,POSE.block,into(.2,.2));
    else if(beaten)p=mixPose(p,POSE.drive,into(.2,.06));
    else{p=mixPose(p,POSE.drive,into(.13,.13));p=mixPose(p,kind==='six'?POSE.loft:POSE.follow,ease(hit/.2));}
    if(kind==='bowled'&&sig>.2)p={...p,head:[p.head[0]-1,p.head[1]-3*ease((sig-.2)/.4)]};
  }else p={...p,bat:[p.bat[0],p.bat[1]+Math.max(0,Math.sin(clock*2.6))*3],head:[p.head[0],p.head[1]+idle]};
  // A word in the middle: both batters walk in, talk, and walk back.
  const P=PARTNER_TIMING,chat=partner===undefined?0:partner<P.leave?ease(partner/P.meet):1-ease((partner-P.leave)/(P.end-P.leave));
  const walking=partner!==undefined&&chat>0&&chat<1?clock*11:0;
  if(ran>0||chat>0){
    const y=ran>0?lerp(98,216,crossed):lerp(98,136,chat),x=ran>0?lerp(6,-40,crossed):lerp(9,-9,chat);
    order.push([y,()=>fielder(s,x,y,{run:stride||walking,bat:true,back:returning||(walking>0&&partner!>P.leave),k:depth(y)*1.05})]);
    const y2=ran>0?lerp(216,98,crossed):lerp(217,150,chat),x2=ran>0?lerp(79,34,crossed):lerp(79,18,chat);
    order.push([y2,()=>fielder(s,x2,y2,{run:stride||walking,bat:true,back:!returning&&!(walking>0&&partner!>P.leave),k:depth(y2)*1.05})]);
  }else{
    order.push([97,()=>batter(s,9,97,p)],[217,()=>fielder(s,79,217,{back:true,bat:true,k:depth(217)*1.05})]);
  }
  // Bowler: in from the left of the umpire, then away to the off side.
  if(play){
    const run=clamp(t/release),after=t-release;
    const y=after<0?lerp(how.from,206,run):206-ease(after/.7)*26,x=after<0?lerp(-72,-22,run):-22-ease(after/.8)*16;
    const swing=after>-.22&&after<.2?after/.2*1.9:null;
    order.push([Math.min(y,390),()=>fielder(s,x,y,{back:true,run:after<.5?t*how.stride:0,up:appeal,armR:swing===null?undefined:[9+Math.sin(swing)*12,42+Math.cos(swing)*27],cap:how.hair,skin:how.skin,k:depth(y)*1.04})]);
  }else order.push([236,()=>fielder(s,-72,236,{back:true,cap:how.hair,skin:how.skin,k:depth(236)})]);
  order.push([222,()=>wicket(s,0,222,depth(222))]);
  let over:Ball|null=null;
  if(play&&t>=release){
    let b:Ball|null=null;
    if(hit<0){
      const u=(t-release)/(contact-release),v=1-(1-u)**1.5,air=clamp(u/.62);
      // Swing bends in the air; spin loops, then turns off the pitch.
      const bend=Math.sin(u*Math.PI)*how.swerve-how.turn*(u<.62?air:1-(u-.62)/.38);
      b=[lerp(-12,-7,u)+bend,lerp(200,98,v),u<.62?lerp(56,0,air**1.7)+Math.sin(air*Math.PI)*how.loop:Math.sin((u-.62)/.38*1.57)*(kind==='bowled'?12:17),lerp(2.7,1.9,v)];
    }else if(kind==='six'){
      const u=hit/1.2,y=98+u**2*150;
      if(u<=1.25)b=[lerp(-8,26,u**1.6),y,(y-(82-u*48-u**4*90))/depth(y),1.9+u**3*30];
      if(b&&hit>.6){over=b;b=null;}
    }else if(kind==='four'){
      const u=hit/.95;if(u<=1.1)b=[-8-side*u*30-side*u*u*60,98+u**1.35*190,Math.abs(Math.sin(u*9))*5*(1-u*.6),1.9+u*3];
    }else if(runs){
      const u=clamp(hit/.75),to=ring[side<0?0:1];b=[lerp(-8,to.x+side*14,u),lerp(98,to.y,u),Math.abs(Math.sin(u*7))*6*(1-u),2.1];
    }else if(kind==='block'){const u=ease(hit/.6);b=[-9-u*9,100+u*20,0,2.1];}
    else if(kind==='bowled')b=hit<.08?[-7,94,10,1.9]:[-7-Math.min(18,hit*34),88-Math.min(12,hit*20),Math.max(0,8-hit*20),1.8];
    else if(hit<.1)b=[lerp(-7,-11,hit/.1),lerp(98,86,hit/.1),17,1.8];
    if(b){const at=b;order.push([at[1],()=>ball(s,at)]);}
  }
  for(const [,draw] of order.sort((a,b)=>a[0]-b[0]))draw();
  s.near=null;
  const signal:Signal=sig<0?null:kind==='six'?'six':kind==='four'?'four':kind==='bowled'?'out':kind==='miss'?'no':null;
  umpire(s,0,304,1.36,signal,Math.max(0,sig));
  if(over)ball(s,over);
  s.end();
}
