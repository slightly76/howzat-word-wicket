import type { BowlingStyle } from '../game/bowling';
import type { FieldSetting } from '../ui/fieldSettings';
import { hex, pal, type Tones } from './palette';
import { drawCarPark } from './carPark';
import { drawOutfield, OUTFIELD } from './outfield';
import { CAR_PARK, PLAYS, type PlayKind, type PlayTiming, type Signal } from './plays';

/** One spectator: where they sit, and when they jump. */
export type Fan={x:number;y:number;shirt:number;dark:number;skin:number;hat:number;phase:number};
/** A tiny software renderer: everything is drawn pixel by pixel at low
 * resolution, with four-tone shading, in the spirit of 16-bit sports games. */
/** The view is always this many pixels tall; its width follows the screen. */
export const VIEW_HEIGHT=270;
/** The stand is deep enough for the scoreboard to sit in it, clear of the grass. */
const STAND_ROWS=8;
const H=VIEW_HEIGHT;
type Point=readonly [number,number];
export const WHITE=pal('#4d5b70','#8f9cae','#ccd3da','#f6f7f5'),COAT=pal('#59636c','#a3a9ab','#dcdcd6','#fbf9f0'),
  NAVY=pal('#0a0f22','#16224a','#253c78','#3d5c9c'),HELM=pal('#0a2a52','#124c86','#2b80bf','#8ccdf0'),
  BAT=pal('#62390f','#a06824','#d49c44','#f4d285'),RED=pal('#570a0e','#9c1419','#d62c2a','#ff8c72'),
  PINK=pal('#6a3420','#aa6540','#d8955f','#f2bf90'),BROWN=pal('#2e170d','#5a301b','#86502f','#ad7448'),
  STRAW=pal('#6c5a3a','#b09a68','#ded0a0','#f7efcf'),GLOVE=pal('#1d3a2c','#2f6a4c','#4c9a70','#9ad0ae'),
  CAP=pal('#06261a','#0d4230','#176349','#3f9a75'),CREAM=pal('#6a6350','#a89f84','#d9d1b8','#f5f0de'),WOOD=pal('#7a5526','#b98a48','#e3bf7c','#f8e6b6'),TRIM=pal('#15304f','#1f4f86','#2f74b8','#6aa9dd'),WOOL=pal('#8b8163','#c8bd99','#ebe1c3','#fdf8e7'),GOLD=pal('#8a6414','#c9951f','#f2c230','#ffe27a'),HAIR=pal('#1a100a','#2c1c12','#42301f','#5c452e'),BLACK=pal('#050505','#161616','#2a2a2a','#444444');
export const INK=hex('#132016')>>>0;
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16);
export class Screen{
  W=0;
  /** Middle of the picture: everything on the ground is placed from here. */
  ox=0;
  private ctx:CanvasRenderingContext2D|null;
  private img!:ImageData;
  buf!:Uint32Array;
  back!:Uint32Array;
  /** Where a ball was last drawn, so that a six can pass over the scoreboard. */
  near:{x:number;y:number;r:number}|null=null;
  /** While a figure is drawn, which pixels belong to it. */
  private mask!:Uint8Array;
  private tracing=false;
  private box=[0,0,0,0];
  crowd:readonly Fan[]=[];
  /** Portraits are smaller, and paint their own background into `back`. */
  constructor(private readonly canvas:HTMLCanvasElement,readonly H=VIEW_HEIGHT){this.ctx=canvas.getContext('2d');this.resize(H===VIEW_HEIGHT?172:canvas.width);}
  resize(w:number){
    if(!this.ctx||w===this.W)return;
    this.W=w;this.canvas.width=w;this.canvas.height=this.H;this.img=this.ctx.createImageData(w,this.H);
    this.buf=new Uint32Array(this.img.data.buffer);this.ox=Math.round(w/2);this.back=new Uint32Array(w*this.H);this.mask=new Uint8Array(w*this.H);if(this.H===VIEW_HEIGHT)this.paintGround();
  }
  private set(x:number,y:number,c:number){
    const i=y*this.W+x;this.buf[i]=c;
    if(!this.tracing)return;
    this.mask[i]=1;const b=this.box;
    if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
  }
  px(x:number,y:number,c:number){x=Math.round(x+this.ox);y=Math.round(y);if(x>=0&&x<this.W&&y>=0&&y<this.H)this.set(x,y,c);}
  /** Draw something, then put a dark line around all of it. */
  outlined(draw:()=>void,ink=INK){
    const {W,H,mask}=this,b=this.box=[W,this.H,-1,-1];
    this.tracing=true;draw();this.tracing=false;
    if(b[2]<0)return;
    const at=(x:number,y:number)=>x>=0&&x<W&&y>=0&&y<this.H&&mask[y*W+x];
    for(let y=Math.max(0,b[1]-1);y<=Math.min(this.H-1,b[3]+1);y++)for(let x=Math.max(0,b[0]-1);x<=Math.min(W-1,b[2]+1);x++)
      if(!mask[y*W+x]&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))this.buf[y*W+x]=ink;
    for(let y=b[1];y<=b[3];y++)mask.fill(0,y*W+b[0],y*W+b[2]+1);
  }
  /** A rounded limb from a to b, lit from the upper left. */
  limb(x0:number,y0:number,r0:number,x1:number,y1:number,r1:number,p:Tones){
    x0+=this.ox;x1+=this.ox;
    const R=Math.max(r0,r1)+1,a=Math.max(0,Math.floor(Math.min(x0,x1)-R)),b=Math.min(this.W-1,Math.ceil(Math.max(x0,x1)+R)),
      c=Math.max(0,Math.floor(Math.min(y0,y1)-R)),d=Math.min(this.H-1,Math.ceil(Math.max(y0,y1)+R)),dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){
      const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l)),r=r0+(r1-r0)*t,ex=x-(x0+dx*t),ey=y-(y0+dy*t),e=Math.hypot(ex,ey);
      if(e>r)continue;
      let tone=Math.floor(((-ex*.75-ey*.65)/r*.5+.5)*3.6+.45+(BAYER[(y&3)*4+(x&3)]-.5)*.5);
      if(r>2.6&&e>r-.9&&ex+ey>r*.2)tone--;
      this.set(x,y,p[Math.max(0,Math.min(3,tone))]);
    }
  }
  oval(cx:number,cy:number,rx:number,ry:number,p:Tones){
    cx+=this.ox;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(this.H-1,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(this.W-1,cx+rx);x++){
      const u=(x-cx)/rx,v=(y-cy)/ry;if(u*u+v*v>1)continue;
      const tone=Math.floor(((-u*.7-v*.7)*.5+.5)*3.6+.4+(BAYER[(y&3)*4+(x&3)]-.5)*.6);
      this.set(x,y,p[Math.max(0,Math.min(3,tone))]);
    }
  }
  /** Darkens whatever is already there. */
  shadow(cx:number,cy:number,rx:number,ry:number){
    cx+=this.ox;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(this.H-1,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(this.W-1,cx+rx);x++){
      if(((x-cx)/rx)**2+((y-cy)/ry)**2>1)continue;
      const i=y*this.W+x,v=this.buf[i];
      this.buf[i]=(0xff000000|((v>>>16&255)*.58)<<16|((v>>>8&255)*.58)<<8|(v&255)*.55)>>>0;
    }
  }
  private paintGround(){
    const {W,back:b,ox}=this;let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    const G=pal('#1d5a1b','#276d20','#327f27','#419330'),P=pal('#8f7a3c','#a8924c','#bda75d','#cfbb73'),DIRT=pal('#7c6230','#937540'),CHALK=hex('#f6f3e2')>>>0;
    /* To scale: stumps at 90 and 226, twenty-two yards apart, with each popping
     * crease, and the end of the pitch, four feet either side of them. */
    /** Half the width of the pitch at each height: everything recedes with it. */
    const half=(y:number)=>33+(y-72)*.185;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      // Mown in squares, along the pitch and across it.
      const w=half(y),along=Math.floor((x-ox)/w*.72+60.5)&1,across=Math.floor(Math.log((y+106)/106)*13)&1;
      const fleck=rnd();
      b[y*W+x]=G[Math.max(0,Math.min(3,(along^across?2:1)+(fleck<.06?1:0)-(fleck>.95?1:0)))];
      const inside=(w-Math.abs(x-ox))/w;
      if(y<81||y>246||inside<(rnd()-.55)*.07)continue;
      // Rolled, a little striped by the mower, worn where bowlers and batters stand.
      const strip=Math.floor((x-ox)/w*4+20)&1,grain=rnd(),worn=(centre:number,off:number,rx:number,ry:number)=>((x-ox-off)/rx)**2+((y-centre)/ry)**2;
      let tone=2+(strip?0:-.35)+(grain<.1?-1:grain>.93?1:0)-(inside<.07?.9:0);
      const scuff=Math.min(worn(101,11,17,4),worn(207,-22,15,7),worn(207,27,12,5),worn(231,-20,16,7)),length=worn(124,-6,15,10);
      if(scuff<1&&rnd()>scuff*.8){b[y*W+x]=DIRT[rnd()<.5?0:1];continue;}
      if(length<1&&rnd()>length+.25)tone-=.9;
      b[y*W+x]=P[Math.max(0,Math.min(3,Math.round(tone)))];
    }
    const line=(x0:number,y0:number,x1:number,y1:number,w=1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let i=0;i<=n;i++)for(let k=0;k<w;k++){const x=Math.round(ox+x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n)+k;if(x>=0&&x<W&&y<H&&rnd()<.96)b[y*W+x]=CHALK;}};
line(-46,99,46,99);line(-32,90,32,90);line(-29,81,-33,99);line(29,81,33,99);
    line(-74,212,74,212,2);line(-54,226,54,226,2);line(-51,212,-58,246,2);line(51,212,58,246,2);
    this.crowd=paintStand(b,W,ox,0,rnd,STAND_ROWS);
  }
  begin(){this.near=null;this.buf.set(this.back);}
  end(){this.ctx?.putImageData(this.img,0,0);}
  get ready(){return this.ctx!==null;}
}
const SHIRTS=['#d8473a','#f2efe0','#3f6fb0','#e9c04a','#f2efe0','#4a8f5a','#8d5a9c','#e58a4a','#2e3d57','#b9d3e0'].map(c=>pal(c)[0]),
  SHADE=['#9c2e28','#b9b5a2','#2a4c80','#b08a2a','#b9b5a2','#2f6340','#5f3a6c','#a95d2c','#1b2638','#8097a6'].map(c=>pal(c)[0]),
  FACES=pal('#f2bf90','#d8955f','#86502f','#e9ad7c','#5a301b'),HATS=pal('#efe3b8','#42301f','#f6f5ea','#1a100a','#b8442f','#5c452e','#2c1c12');
function paintFan(put:(x:number,y:number,c:number)=>void,{x,y,shirt,dark,skin,hat}:Fan,up:boolean){
  for(let i=-1;i<2;i++)put(x+i,y-4,hat);
  put(x-1,y-3,skin);put(x,y-3,skin);put(x+1,y-3,skin);
  for(let i=-1;i<2;i++){put(x+i,y-2,shirt);put(x+i,y-1,i===1?dark:shirt);put(x+i,y,dark);}
  if(up){put(x-2,y-3,shirt);put(x+2,y-3,shirt);put(x-2,y-4,skin);put(x+2,y-4,skin);}else{put(x-2,y-1,shirt);put(x+2,y-1,dark);}
}
/** Rows of people, then the boundary boards and the rope. Returns the people;
 * the boards start six pixels below the last row's feet. */
export function paintStand(b:Uint32Array,W:number,ox:number,top:number,rnd:()=>number,rows=3):Fan[]{
  const H=b.length/W,deep=rows*6;
  const put=(x:number,y:number,c:number)=>{x=Math.round(x+ox);if(x>=0&&x<W&&y>=0&&y<H)b[y*W+x]=c;};
  const SEAT=pal('#1c2733','#2b3a49'),BOARDS=pal('#f4f1e4','#1f4f86','#f2c230','#a5382c','#17553c'),WORDS=pal('#17553c','#f4f1e4','#7a2a1c','#f6e7bd','#f2c230');
  const fans:Fan[]=[];
  for(let y=0;y<deep;y++)for(let x=-ox;x<W-ox;x++)put(x,top+y,SEAT[y%6===5?1:0]);
  for(let row=0;row<rows;row++)for(let x=-ox-3+row*3%5;x<W-ox+3;x+=6){
    if(rnd()<.1)continue;
    const n=Math.floor(rnd()*SHIRTS.length),fan={x:Math.round(x+rnd()),y:top+4+row*6,shirt:SHIRTS[n],dark:SHADE[n],skin:FACES[Math.floor(rnd()*5)],hat:HATS[Math.floor(rnd()*7)],phase:rnd()};
    fans.push(fan);paintFan(put,fan,false);
  }
  // Painted boards, each with something like a name on it.
  for(let i=-Math.ceil(ox/38)-1;i*38<W-ox;i++){
    const n=((i%5)+5)%5;
    for(let x=0;x<38;x++)for(let y=0;y<6;y++)put(i*38+x,top+deep-1+y,x===37?SEAT[0]:y===5?HATS[6]:BOARDS[n]);
    for(let x=5,k=0;x<32;k++){const w=1+((i*i+k*3)%3);if(k%5!==4)for(let j=0;j<w+1&&x+j<33;j++)for(let y=1;y<4;y++)if(y!==2||j===0||(k+i)%2)put(i*38+x+j,top+deep-1+y,WORDS[n]);x+=w+2;}
  }
  for(let x=-ox;x<W-ox;x++){put(x,top+deep+7,CREAM[3]);put(x,top+deep+8,(x&3)===0?CREAM[1]:CREAM[2]);put(x,top+deep+9,hex('#174a17')>>>0);}
  return fans;
}
/** Up on their feet: everyone jumps in their own time. */
export function cheer(s:Screen,strength:number,clock:number,boards=STAND_ROWS*6-1){
  if(strength<=0)return;
  for(const fan of s.crowd){
    if(fan.phase>strength)continue;
    const jump=Math.round(Math.max(0,Math.sin(clock*9+fan.phase*19))*2);
    paintFan((x,y,c)=>{if(y<boards)s.px(x,y,c);},{...fan,y:fan.y-jump},true);
  }
}
/** Size of things standing at ground line y. */
const depth=(y:number)=>.64+(y-96)/(222-96)*.44;

const clamp=(v:number)=>Math.max(0,Math.min(1,v)),ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Joints in units where a man stands about 60 tall, feet at 0,0. */
export type Pose=Record<'head'|'neck'|'hip'|'kl'|'fl'|'kr'|'fr'|'h'|'bat',Point>;
export const POSE:Record<'stance'|'lift'|'drive'|'follow'|'loft'|'block'|'cut'|'pull'|'ramp'|'leave'|'pad',Pose>={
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
export function batter(s:Screen,x:number,y:number,p:Pose,k=depth(y)*1.12){
  const q=([a,b]:Point):[number,number]=>[x+a*k,y-b*k],L=(a:Point,ra:number,b:Point,rb:number,pl:Tones)=>s.limb(...q(a),ra*k,...q(b),rb*k,pl);
  s.shadow(x+5*k,y+1,19*k,4*k);
  s.outlined(()=>{
    const behind=p.bat[1]>40;
    const bat=()=>{const mid=(t:number):Point=>[lerp(p.h[0],p.bat[0],t),lerp(p.h[1],p.bat[1],t)];L(p.h,1.2,mid(.3),1.2,BLACK);L(mid(.34),2.2,p.bat,3,BAT);L(mid(.5),.5,mid(.95),.5,WOOD);};
    for(const [kn,f,dx] of [[p.kr,p.fr,3],[p.kl,p.fl,-2]] as [Point,Point,number][]){
      L([p.hip[0]+dx,p.hip[1]],4.4,kn,3.8,CREAM);
      // Pads: a wide face with canes, a knee roll and a boot beneath.
      L([f[0]-2.5,f[1]+.8],2,[f[0]+1.5,f[1]+1],2.2,WHITE);L([kn[0]-.4,kn[1]+5],4,[f[0],f[1]+4],3.3,WHITE);
      if(k>.6)for(const e of [-1.5,1.2])L([kn[0]+e,kn[1]+2],.35,[f[0]+e,f[1]+4],.35,[WHITE[1],WHITE[1],WHITE[1],WHITE[1]]);
      L([kn[0]-3.4,kn[1]+1.5],.7,[kn[0]+3,kn[1]+1.5],.7,[WHITE[1],WHITE[1],WHITE[2],WHITE[2]]);
    }
    if(behind)bat();
    const chest:Point=[p.neck[0]+.5,p.neck[1]-4],waist:Point=[p.hip[0],p.hip[1]+3];
    const e1:Point=[lerp(p.neck[0],p.h[0],.5)-3,lerp(p.neck[1]-3,p.h[1],.5)-2];
    L([p.neck[0]+5,p.neck[1]-3],3.1,[e1[0]+6,e1[1]],2.7,WHITE);L([e1[0]+6,e1[1]],2.3,p.h,1.9,PINK);
    L([chest[0]-2,chest[1]],6,waist,4.8,WHITE);L([chest[0]+2.5,chest[1]],6,[waist[0]+1,waist[1]],4.6,WHITE);
    L([waist[0]-4.4,waist[1]-3],.7,[waist[0]+4.8,waist[1]-3],.7,[CREAM[0],CREAM[1],CREAM[1],CREAM[1]]);
    if(!behind)bat();
    L([p.neck[0]-4,p.neck[1]-3],3.3,e1,2.8,WHITE);L(e1,2.4,p.h,2,PINK);
    L(p.h,2.9,[p.h[0]+.8,p.h[1]-2.4],2.7,WHITE);L([p.h[0]-2,p.h[1]],.6,[p.h[0]+2,p.h[1]-.5],.6,TRIM);
    L([p.neck[0]-1,p.neck[1]+1],2.4,p.head,2.4,PINK);
    const [hx,hy]=q(p.head);
    s.oval(hx-.5*k,hy+.4*k,4*k,4.8*k,PINK);s.oval(hx+.3*k,hy-2.2*k,5.4*k,4.3*k,HELM);s.limb(hx+3.6*k,hy-.5*k,1.5*k,hx+3*k,hy+2*k,1.2*k,HELM);
    s.limb(hx-6.4*k,hy-.9*k,.8*k,hx+1*k,hy-1.1*k,.8*k,HELM);
    for(let i=0;i<3;i++)s.limb(hx-5*k,hy+(1+i*1.6)*k,.3,hx+1*k,hy+(1.3+i*1.6)*k,.3,[WHITE[1],WHITE[1],WHITE[2],WHITE[3]]);
  });
}
/** Anyone in whites. back: seen from behind. up: 0 arms down to 1 both arms up. */
type Man={run?:number;up?:number;armR?:Point;/** Both hands together, as for a catch. */hands?:Point;crouch?:number;back?:boolean;cap?:Tones;skin?:Tones;gloves?:boolean;bat?:boolean;/** A cable-knit cricket jumper, with or without sleeves. */jumper?:'long'|'sleeveless';k?:number};
export function fielder(s:Screen,x:number,y:number,{run=0,up=0,armR,hands,crouch=0,back=false,cap=HELM,skin=PINK,gloves=false,bat=false,jumper,k=depth(y)}:Man={}){
  const q=(a:number,b:number):[number,number]=>[x+a*k,y-b*k],L=(a:number,b:number,ra:number,c:number,d:number,rb:number,p:Tones)=>s.limb(...q(a,b),ra*k,...q(c,d),rb*k,p);
  const sw=Math.sin(run),hy=27-crouch*9,ny=46-crouch*15,padded=bat||gloves,trim=bat?TRIM:CAP,second=bat?GOLD:RED,body=jumper?WOOL:WHITE,sleeve=jumper==='long'?WOOL:WHITE;
  const stripe=(t:Tones):Tones=>[t[1],t[1],t[2],t[2]];
  s.shadow(x+4*k,y+1,15*k,3.4*k);
  s.outlined(()=>{
    const leg=(side:number,sg:number)=>{
      const lift=run?Math.max(0,sw*sg)*9:0,kx=side*(4.4+crouch*4.5),ky=14.5-crouch*3+lift*.6,fx=side*(5+crouch*1.5);
      L(side*3,hy,4.5,kx,ky,3.6,CREAM);L(kx,ky,3.5,fx,3+lift,2.5,CREAM);
      if(padded){
        L(kx,ky+3,4,fx,4+lift,3.2,WHITE);
        if(back)for(const h of [.15,.5,.85])L(lerp(kx,fx,h)-2.6,lerp(ky+2,4+lift,h),.5,lerp(kx,fx,h)+2.6,lerp(ky+2,4+lift,h),.5,[CREAM[0],CREAM[0],CREAM[1],CREAM[1]]);
      }
      L(fx,1.6+lift,2,fx+side*1.6,1+lift,1.9,WHITE);
      if(back)s.px(...q(fx,0+lift),BLACK[2]);
    };
    leg(-1,1);leg(1,-1);
    const hand=(side:number):Point=>hands?[hands[0]+side*2.6,hands[1]]:(side>0&&armR)||(up?[side*lerp(12,13,up),lerp(24,72,up)]:crouch?[side*5,18]:[side*(10.5),25+(run?side*sw*8:0)]);
    const arm=(side:number)=>{
      const [ax,ay]=hand(side),sx=side*7.4,ex=lerp(sx,ax,.5)+side*2.2,ey=lerp(ny-4,ay,.5)-(ay>ny?0:1);
      L(sx,ny-4,3.4,ex,ey,2.7,sleeve);
      if(jumper==='long'){const wx=lerp(ex,ax,.78),wy=lerp(ey,ay,.78);L(ex,ey,2.6,wx,wy,2.2,WOOL);L(wx,wy,1.9,ax,ay,1.7,skin);L(wx-1.5,wy,.5,wx+1.5,wy,.5,stripe(trim));}
      else L(ex,ey,2.2,ax,ay,1.7,skin);
      s.oval(...q(ax,ay),(gloves?3.8:bat?2.7:2.1)*k,(gloves?4.2:bat?2.9:2.3)*k,gloves?GLOVE:bat?WHITE:skin);
      if(bat&&side<0){L(ax,ay,1.1,ax-.5,ay-7,1.1,BLACK);L(ax-.5,ay-8,2.2,ax-1.5,1.5,2.9,BAT);L(ax-.6,ay-10,.5,ax-1.4,3,.5,WOOD);}
    };
    if(!back&&!crouch){arm(-1);arm(1);}
    // Broad shoulders down to a narrow waist, then a belt.
    L(-4.6,ny-4,5,-1.6,hy+5,4.3,body);L(4.6,ny-4,5,1.6,hy+5,4.3,body);L(0,ny-4,5.4,0,hy+5,4.6,body);
    if(jumper){
      // Cables run down it, and the club colours go round the waist.
      for(const cx of k>.85?[-4.2,0,4.2]:[-3,3])for(let h=hy+6,n=0;h<ny-3;h+=1/k,n++)s.px(...q(cx+[-.9,0,.9,0][n&3]/k*.9,h),WOOL[n&1?1:0]);
      L(-4.8,hy+3.6,.6,4.8,hy+3.6,.6,stripe(trim));L(-4.6,hy+2.2,.6,4.6,hy+2.2,.6,stripe(second));
    }
    L(-5,hy+.6,.8,5,hy+.6,.8,[CREAM[0],CREAM[1],CREAM[1],CREAM[1]]);
    if(back){
      L(-4,ny-1,.6,4,ny-1,.6,[WHITE[1],WHITE[1],WHITE[2],WHITE[2]]);
      if(jumper){L(-3.6,ny-.4,.6,3.6,ny-.4,.6,stripe(trim));L(-3.2,ny-1.8,.5,3.2,ny-1.8,.5,stripe(second));}
    }else if(jumper){
      // The V-neck, with the shirt showing inside it.
      L(0,ny-.5,2.6,0,ny-3,1.2,WHITE);
      for(const side of [-1,1]){L(side*3.9,ny+.4,.6,0,ny-7.4,.6,stripe(trim));L(side*4.9,ny-1,.5,0,ny-9.2,.5,stripe(second));}
    }else{
      // An open collar, a placket and the club badge.
      for(let i=0;i<3;i++){s.px(...q(-2.4+i*.9,ny+.4-i*2),trim[1]);s.px(...q(2.4-i*.9,ny+.4-i*2),trim[1]);}
      for(let i=0;i<3;i++)s.px(...q(0,ny-8-i*3.5),WHITE[1]);
      s.px(...q(4.6,ny-6),trim[2]);
    }
    if(back||crouch){arm(-1);arm(1);}
    L(0,ny,2.4,0,ny+4,2.4,skin);
    const [hx,hh]=q(0,ny+8);
    if(back){
      s.oval(hx,hh+.6*k,3.9*k,4.4*k,skin);s.oval(hx,hh-.8*k,4.4*k,4.4*k,HAIR);
      for(const side of [-1,1])s.oval(hx+side*4.3*k,hh+.6*k,.9*k,1.5*k,skin);
      s.oval(hx,hh-2.2*k,4.8*k,3.9*k,cap);
      if(cap===HELM)s.limb(hx-3.6*k,hh+1.4*k,1*k,hx+3.6*k,hh+1.4*k,1*k,HELM);
      else if(cap!==HAIR&&cap!==STRAW)s.limb(hx-4*k,hh+.5*k,.5*k,hx+4*k,hh+.5*k,.5*k,[cap[0],cap[0],cap[1],cap[1]]);
    }else{
      s.oval(hx,hh,4.5*k,4*k,HAIR);s.oval(hx,hh+.4*k,4*k,4.9*k,skin);
      s.px(hx-1.7*k,hh+.7*k,BLACK[0]);s.px(hx+1.7*k,hh+.7*k,BLACK[0]);s.px(hx+.2,hh+2.2*k,skin[1]);
      s.limb(hx-1.2*k,hh+3.3*k,.35,hx+1.2*k,hh+3.3*k,.35,[skin[0],skin[0],skin[1],skin[1]]);
      s.oval(hx,hh-2.6*k,4.7*k,3.3*k,cap);s.limb(hx-4.2*k,hh-.9*k,.8*k,hx+4.2*k,hh-.9*k,.8*k,[cap[0],cap[1],cap[1],cap[2]]);
    }
  });
}
/** A fielder side-on, at full stretch. way: 1 to the right. dive: 0 running to
 * 1 flat out, with both hands reaching. */
export function sprinter(s:Screen,x:number,y:number,way:1|-1,k:number,{run=0,dive=0,skin=PINK,jumper=false}:{run?:number;dive?:number;skin?:Tones;jumper?:boolean}={}){
  const tilt=dive*1.3,cos=Math.cos(tilt),sin=Math.sin(tilt),drop=dive*15;
  const q=([a,b]:Point):[number,number]=>{const dy=b-24;return [x+way*(a*cos+dy*sin+dive*6)*k,y-(24-drop+dy*cos-a*sin)*k];};
  const L=(a:Point,ra:number,b:Point,rb:number,p:Tones)=>s.limb(...q(a),ra*k,...q(b),rb*k,p),calm=1-dive,body=jumper?WOOL:WHITE;
  s.shadow(x+way*dive*9*k,y+1,(13+dive*13)*k,3.2*k);
  s.outlined(()=>{
    // With no run he stands still, feet a little apart.
    const still=run===0,leg=(phase:number)=>{
      const a=still?(phase?-.16:.16)*calm-dive*.12:Math.sin(phase)*.85*calm-dive*.12,bend=still?.05:Math.max(0,Math.cos(phase))*1.35*calm+.15,knee:Point=[Math.sin(a)*12.5,27-Math.cos(a)*12.5],foot:Point=[knee[0]+Math.sin(a-bend)*12.5,knee[1]-Math.cos(a-bend)*12.5];
      L([0,27],4.6,knee,3.6,CREAM);L(knee,3.5,foot,2.3,CREAM);L(foot,1.9,[foot[0]+3.4,foot[1]+.4],1.6,WHITE);
    };
    const arm=(phase:number)=>{
      const a=(still?.15:Math.sin(phase)*1.05)*calm,sh:Point=[6,43],elbow:Point=dive?[lerp(6+Math.sin(a)*9,12,dive),lerp(43-Math.cos(a)*9,53,dive)]:[6+Math.sin(a)*9,43-Math.cos(a)*9],
        hand:Point=[lerp(elbow[0]+7.5,16,dive),lerp(elbow[1]+4,66,dive)];
      L(sh,3.2,elbow,2.5,WHITE);L(elbow,2.1,hand,1.7,skin);s.oval(...q(hand),2.2*k,2.2*k,skin);
    };
    leg(run+Math.PI);arm(run);
    L([0,28],5.2,[6,42],6,body);L([0,27.5],.7,[3,28.5],.7,[CREAM[0],CREAM[1],CREAM[1],CREAM[1]]);
    if(jumper)L([-4,31],.7,[6,30],.7,[RED[1],RED[1],RED[2],RED[2]]);
    leg(run);arm(run+Math.PI);
    L([7,46],2.4,[9,50],2.4,skin);
    const [hx,hy]=q([11,54]);
    s.oval(hx-way*.8*k,hy-.4*k,4.5*k,4.6*k,HAIR);s.oval(hx+way*.9*k,hy+.6*k,3.9*k,4.5*k,skin);
    s.oval(hx-way*.4*k,hy-2.6*k,4.8*k,3.2*k,CAP);s.limb(hx+way*2*k,hy-1.8*k,.8*k,hx+way*7*k,hy-1.4*k,.7*k,CAP);
    s.px(hx+way*3*k,hy+.6*k,BLACK[0]);
  });
}
function umpire(s:Screen,x:number,y:number,k:number,sig:Signal,t:number){
  const q=(a:number,b:number):[number,number]=>[x+a*k,y-b*k],L=(a:number,b:number,ra:number,c:number,d:number,rb:number,p:Tones)=>s.limb(...q(a,b),ra*k,...q(c,d),rb*k,p);
  s.outlined(()=>{
  L(-5,26,5.5,-5,0,4,NAVY);L(5,26,5.5,5,0,4,NAVY);
  const r=ease(t/.28);
  let a:Point=[-12,26],b:Point=[12,26];
  if(sig==='six'){a=[lerp(-12,-12,r),lerp(26,72,r)];b=[lerp(12,12,r),lerp(26,72,r)];}
  if(sig==='four'){const w=Math.sin(t*9)*r;b=[lerp(12,14-12*Math.abs(w)*.4+w*13,r),lerp(26,45,r)];}
  if(sig==='out')b=[lerp(12,9,r),lerp(26,71,r)];
  const arm=(sd:number,h:Point)=>{const ex=lerp(sd*10,h[0],.5)+sd*(sig&&h[1]>40?2:4),ey=lerp(41,h[1],.5);L(sd*10,41,4.6,ex,ey,3.9,COAT);L(ex,ey,3.7,h[0],h[1],3,COAT);s.oval(...q(h[0],h[1]+2),2.8*k,3*k,PINK);};
  const up=sig==='six'||sig==='out'||sig==='four';
  L(-6,38,7.6,-4.6,20,7.4,COAT);L(6,38,7.6,4.6,20,7.4,COAT);L(0,38,8,0,20,8,COAT);L(-8.6,41.5,4.4,8.6,41.5,4.4,COAT);
  const fold=[COAT[1],COAT[1],COAT[1],COAT[1]];
  L(0,36,.35,0,14,.35,fold);L(-8,36,.35,-6.5,26,.35,fold);L(8,36,.35,6.5,26,.35,fold);L(-5,46,1.3,5,46,1.3,COAT);L(-5,44.6,.4,5,44.6,.4,fold);
  // Waiting, hands clasped behind the back.
  if(!up){for(const sd of [-1,1]){L(sd*10.5,41,4.4,sd*13,29,3.8,COAT);L(sd*13,29,3.6,sd*3.5,23,2.8,COAT);}s.oval(...q(-1.4,22.6),2.8*k,2.5*k,PINK);s.oval(...q(1.6,22),2.6*k,2.3*k,PINK);}
  if(up){arm(-1,a);arm(1,b);if(sig==='out')L(b[0],b[1]+3,1.2,b[0]+.5,b[1]+10,1,PINK);}
  const no=sig==='no'?Math.sin(t*13)*1.6*Math.max(0,1-t/.8):0;
  L(0,46,2.9,no*.4,49,2.9,PINK);const [hx,hy]=q(no,54);
  s.oval(hx,hy,5.2*k,5.6*k,HAIR);for(const sd of [-1,1])s.oval(hx+sd*5*k,hy+1*k,1*k,1.7*k,PINK);s.oval(hx,hy-3.4*k,6*k,5*k,STRAW);s.limb(hx-5.4*k,hy-1.9*k,1*k,hx+5.4*k,hy-1.9*k,1*k,NAVY);s.oval(hx,hy-.4*k,9.6*k,2.2*k,STRAW);
  });
}
/** Three turned stumps and two bails, drawn pixel by pixel: as far apart and as
 * tall as real ones, with the ground showing between them. uproot: the middle
 * stump goes cartwheeling instead of leaning back. */
export function wicket(s:Screen,x:number,y:number,k:number,broken=0,uproot=false){
  const near=k>=.8,wide=near?Math.round(2.75*k):2,step=wide+(near?2:1),tall=Math.round(25*k),left=Math.round(x-step-wide/2+.5),foot=Math.round(y),bark=hex('#3b2812')>>>0;
  // Lit from the left: a pale edge, the wood, then a dark side.
  const grain=near?[WOOD[3],...Array.from({length:wide-2},(_,i)=>i===0?WOOD[2]:WOOD[1]),WOOD[0]]:[WOOD[3],WOOD[1]];
  const fall=broken?Math.min(1,broken*2.6):0;
  s.shadow(x+tall*.24,y+.5,tall*.42,near?2:1);
  for(let i=0;i<3;i++){
    const x0=left+i*step,lean=broken?(i-1)*5*fall+((i-1)||.6)*6*fall:0;
    // Soil turned up around the foot.
    for(let j=0;j<wide;j++)s.px(x0+j,foot+1,bark);
    if(uproot&&broken&&i===1){
      const u=Math.min(1,broken/.75),turn=u*7.6,cx=x+u*26*k,cy=y-11*k-Math.sin(u*Math.PI)*34*k+u*9*k,dx=Math.sin(turn)*11*k,dy=Math.cos(turn)*11*k;
      s.outlined(()=>s.limb(cx-dx,cy+dy,wide*.42,cx+dx,cy-dy,wide*.42,WOOD),bark);continue;
    }
    const height=Math.round(tall*(1-fall*.3)),stump=()=>{
      for(let h=0;h<=height;h++){
        const at=x0+Math.round(lean*h/height),top=h===height,ring=near&&(h===height-3||h===height-5);
        for(let j=0;j<wide;j++)if(!top||wide<3||(j>0&&j<wide-1))s.px(at+j,foot-h,ring?WOOD[Math.max(0,1-(j===wide-1?1:0))]:h<2?WOOD[j?0:1]:grain[j]);
      }
    };
    if(broken)s.outlined(stump,bark);
    else{
      stump();
      // A dark line only round the outside, so the gaps stay open.
      for(let h=0;h<=tall;h++){if(i===0)s.px(x0-1,foot-h,bark);if(i===2)s.px(x0+wide,foot-h,bark);}
    }
  }
  const top=foot-tall-1,from=left+Math.floor(wide/2),middle=from+step,to=middle+step;
  if(!broken){
    const bail=(a:number,b:number)=>{for(let q=a;q<=b;q++){s.px(q,top,near?WOOD[1]:WOOD[3]);if(near)s.px(q,top-1,q===a||q===b?bark:WOOD[3]);s.px(q,top-(near?2:1),bark);}};
    bail(from-(near?1:0),middle-(near?1:1));bail(middle+1,to+(near?1:0));
    s.px(middle,top,bark);
    return;
  }
  // The bails spin up, then drop to the ground either side and lie there.
  const f=Math.min(1,broken/.8),arc=(rise:number)=>top-Math.sin(f*Math.PI)*rise+f*f*(tall+2),tip=Math.sin(f*Math.PI)*3*k,bail=(a:number,ya:number,b:number,yb:number)=>s.outlined(()=>s.limb(a,ya,near?1.1:.7,b,yb,near?1.1:.7,[WOOD[1],WOOD[2],WOOD[3],WOOD[3]]),bark);
  bail(x-4.5*k-f*20,arc(28)+tip,x-.5*k-f*19,arc(32)-tip);bail(x+.5*k+f*18,arc(31)-tip,x+4.5*k+f*19,arc(26)+tip);
}
type Ball=readonly [x:number,y:number,height:number,radius:number];
function ball(s:Screen,[x,y,h,r]:Ball){const k=depth(y);if(y<H+20&&h>.5)s.shadow(x+h*.12,y,Math.max(1.4,r*.9),Math.max(.9,r*.4));const by=y-h*k;s.near={x:x+s.ox,y:by,r};
  s.outlined(()=>s.oval(x,by,r,r,RED));if(r>4)s.limb(x-r*.25,by-r*.9,r*.07+.4,x+r*.2,by+r*.9,r*.07+.4,WHITE);}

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
export type Play={kind:PlayKind;t:number;side:1|-1;/** Follow the ball across the outfield, not out to the rope. */across?:boolean;timing:PlayTiming};
/** Seconds: the batters meet, the clue is given, and both walk back. */
export const PARTNER_TIMING={meet:.9,reveal:1.25,leave:2.2,end:3.1} as const;

type Place={x:number;y:number;skin?:Tones};
/** Who stands where, off side to the left for a right-hander. Slips stand
 * beside the keeper. The ring is as wide as the picture allows, clear of the
 * pitch: the first saves runs on the off side and the second on the leg side.
 * `extra` only shows on a screen wide enough to reach that far. */
const FIELDS:Record<FieldSetting,{ring:readonly [Place,Place];slips:readonly Place[];close:readonly Place[];extra:readonly Place[]}>={
  balanced:{ring:[{x:-165,y:112},{x:160,y:118,skin:BROWN}],slips:[{x:-36,y:77,skin:BROWN}],close:[],extra:[{x:-185,y:188,skin:BROWN},{x:190,y:182}]},
  attacking:{ring:[{x:-150,y:118},{x:150,y:114,skin:BROWN}],slips:[{x:-34,y:77,skin:BROWN},{x:-57,y:78},{x:-80,y:80,skin:BROWN}],close:[{x:-60,y:107},{x:60,y:103,skin:BROWN}],extra:[{x:-175,y:196},{x:180,y:190}]},
  defensive:{ring:[{x:-190,y:84},{x:72,y:72,skin:BROWN}],slips:[],close:[],extra:[{x:225,y:96},{x:-215,y:150,skin:BROWN},{x:205,y:160}]},
};
/** Standing size on the ground, a touch smaller than the batters' pads and bats allow. */
const standing=(y:number)=>depth(y)*.98;

/** Where the striker stands: his bat in line with middle, his feet outside leg. */
const GUARD=16;
const pitchEdge=(y:number)=>33+(y-72)*.185;

/** Draw one moment. With no play, everyone waits for the next ball. */
export function drawScene(s:Screen,{play,partner,clock,field,style}:{play?:Play;partner?:number;clock:number;field:FieldSetting;style:BowlingStyle}){
  s.begin();
  const how=BOWLING[style],kind=play?.kind,t=play?.t??0,side=play?.side??1;
  const release=play?.timing.release??0,contact=play?.timing.contact??0;
  const hit=play?t-contact:-9,sig=play&&t>play.timing.signal?t-play.timing.signal:-1;
  if(kind==='six-car'&&hit>CAR_PARK.from&&hit<CAR_PARK.to){drawCarPark(s,hit);s.end();return;}
  const shown=kind&&OUTFIELD[kind],away=shown&&hit>shown[0]&&hit<shown[1]?(hit-shown[0])/(shown[1]-shown[0]):undefined;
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
  const edge=s.ox-17,placed=(q:Place)=>({...q,x:Math.sign(q.x)*Math.min(Math.abs(q.x),edge),k:standing(q.y)});
  const {slips:cordon,close,extra}=FIELDS[field],ring=FIELDS[field].ring.map(placed),slips=cordon.map(placed);
  // The crowd is up for a boundary or a wicket, once it is certain.
  const roar=spec?.sign==='six'||spec?.sign==='four'?ease((hit-spec!.signal+.5)/.5):out?ease((spec!.asks?sig:hit-moment)/.4)*.55:0;
  cheer(s,roar,clock);
  const reach=(u:number,to:Point):Point=>[to[0]*u,lerp(24,to[1],u)];
  slips.forEach((p,i)=>{
    const taking=kind==='caught-slip'&&i===0&&hit>.05,held=taking&&hit>moment;
    fielder(s,p.x,p.y,{crouch:held?0:play?.9*(1-appeal):.55,up:held?0:appeal*.8,hands:taking?held?[2,lerp(20,66,appeal)]:reach(ease(hit/.2),[3,20]):undefined,cap:CAP,skin:p.skin,k:p.k});
    if(held)s.oval(p.x+2*p.k,p.y-(lerp(20,66,appeal)+3)*p.k,1.8,1.8,RED);
  });
  ring.forEach((p,i)=>{
    const jumper=i===0?'sleeveless' as const:undefined; // somebody always feels the cold
    const mine=(side<0)===(i===0),chasing=chase>0&&mine,x=p.x+(chasing?-side*chase*(kind==='run-out'?6:12):0);
    if(kind==='caught'&&mine&&hit>0){
      const held=hit>moment,at:Point=held?[0,lerp(61,72,appeal)]:reach(ease((hit-.5)/.4),[0,61]);
      fielder(s,x,p.y,{hands:hit>.5?at:undefined,jumper,cap:CAP,skin:p.skin,k:p.k});
      if(held)s.oval(x,p.y-(at[1]+3)*p.k,2,2,RED);
      return;
    }
    // A run-out: pick up on the move and throw.
    const throwing=kind==='run-out'&&mine&&hit>.68&&hit<1;
    fielder(s,x,p.y,{crouch:chasing||joy?0:ready,run:chasing&&chase<1?clock*17:0,up:joy*.9,armR:throwing?[9+Math.sin((hit-.68)*12)*8,40+Math.cos((hit-.68)*12)*22]:undefined,jumper,cap:CAP,skin:p.skin,k:p.k});
  });
  for(const q of close.map(placed))fielder(s,q.x,q.y,{crouch:play?.95*(1-appeal):.6,up:appeal*.8,cap:CAP,skin:q.skin,k:q.k});
  for(const q of extra)if(Math.abs(q.x)<edge)fielder(s,q.x,q.y,{crouch:joy?0:ready,up:joy*.9,cap:CAP,skin:q.skin,k:standing(q.y)});
  // Up to the stumps for the slower bowlers, and a few paces back for pace.
  const back=style==='fast'||style==='swing',ky=back?75:83,kk=standing(ky);
  const collects=kind==='miss'||kind==='leave'||kind==='caught-behind',kx=collects&&hit>-.2?-8:-5,holds=(kind==='miss'||kind==='caught-behind')&&hit>.18;
  fielder(s,kx,ky,{crouch:appeal?0:back?.7:.95,up:holds?0:appeal*.8,hands:holds?[0,lerp(20,68,appeal)]:undefined,gloves:true,cap:CAP,k:kk});
  if(holds)s.oval(kx,ky-(lerp(20,68,appeal)+4)*kk,1.8,1.8,RED);
  const order:[number,()=>void][]=[[90,()=>wicket(s,0,90,.74,bowled&&hit>.04?hit-.04:0,kind==='bowled-rare')]];
  const idle=Math.sin(clock*2.1)*.25;
  let p=POSE.stance;
  if(play){
    p=mixPose(POSE.stance,POSE.lift,ease((t-release+.15)/.3));
    const into=(seconds:number,early:number)=>ease((hit+early)/seconds);
    if(kind==='block')p=mixPose(p,POSE.block,into(.2,.2));
    else if(kind==='leave')p=mixPose(p,POSE.leave,into(.25,.3));
    else if(padded)p=mixPose(p,POSE.pad,into(.2,.12));
    else if(beaten)p=mixPose(p,POSE.drive,into(.2,.06));
    else if(kind==='six-ramp')p=mixPose(p,POSE.ramp,into(.2,.16));
    else{p=mixPose(p,POSE.drive,into(.13,.13));p=mixPose(p,kind==='four-cut'?POSE.cut:kind==='four-pull'||kind==='six-pull'?POSE.pull:spec!.sign==='six'||kind==='caught'?POSE.loft:POSE.follow,ease(hit/.2));}
    if(out&&sig>.2)p={...p,head:[p.head[0]-1,p.head[1]-3*ease((sig-.2)/.4)]};
  }else p={...p,bat:[p.bat[0],p.bat[1]+Math.max(0,Math.sin(clock*2.6))*3],head:[p.head[0],p.head[1]+idle]};
  // A word in the middle: both batters walk in, talk, and walk back.
  const P=PARTNER_TIMING,chat=partner===undefined?0:partner<P.leave?ease(partner/P.meet):1-ease((partner-P.leave)/(P.end-P.leave));
  const walking=partner!==undefined&&chat>0&&chat<1?clock*11:0;
  if(ran>0||chat>0){
    // The striker runs down the off side and his partner the leg side, off the pitch.
    const y=ran>0?lerp(98,214,crossed):lerp(98,136,chat),x=ran>0?lerp(GUARD,-pitchEdge(y)-6,ease(crossed/.3)):lerp(GUARD,-9,chat);
    order.push([y,()=>fielder(s,x,y,{run:stride||walking,bat:true,back:returning||(walking>0&&partner!>P.leave),k:depth(y)*1.05})]);
    const y2=ran>0?lerp(214,98,crossed):lerp(214,150,chat),x2=ran>0?pitchEdge(y2)+lerp(20,7,crossed):lerp(79,18,chat);
    order.push([y2,()=>fielder(s,x2,y2,{run:stride||walking,bat:true,jumper:'long',back:!returning&&!(walking>0&&partner!>P.leave),k:depth(y2)*1.05})]);
  }else{
    order.push([97,()=>batter(s,GUARD,97,p)],[214,()=>fielder(s,79,214,{back:true,bat:true,jumper:'long',k:depth(214)*1.05})]);
  }
  // Bowler: in from the left of the umpire, then away to the off side.
  if(play){
    const run=clamp(t/release),after=t-release;
    const home=runs?ease(hit/.6):0; // back to the stumps for the throw
    const y=after<0?lerp(how.from,209,run):lerp(209-ease(after/.7)*(kind==='caught-bowled'?25:27),219,home),x=after<0?lerp(-72,-22,run):lerp(-22-ease(after/.8)*(kind==='caught-bowled'?16:40),-24,home);
    const swing=after>-.22&&after<.2?after/.2*1.9:null;
    order.push([Math.min(y,390),()=>fielder(s,x,y,{back:true,jumper:style==='spin'?'sleeveless':undefined,run:after<.5?t*how.stride:0,up:appeal,armR:swing===null?undefined:[9+Math.sin(swing)*12,42+Math.cos(swing)*27],hands:kind==='caught-bowled'&&hit>.2?[9,lerp(lerp(24,56,ease((hit-.2)/.25)),74,appeal)]:undefined,cap:how.hair,skin:how.skin,k:depth(y)*1.04})]);
  }else order.push([236,()=>fielder(s,-72,236,{back:true,jumper:style==='spin'?'sleeveless':undefined,cap:how.hair,skin:how.skin,k:depth(236)})]);
  order.push([226,()=>wicket(s,0,226,depth(226),kind==='run-out'&&hit>moment?hit-moment:0)]);
  let over:Ball|null=null;
  if(play&&t>=release){
    let b:Ball|null=null;
    if(hit<0){
      const u=(t-release)/(contact-release),v=1-(1-u)**1.5,air=clamp(u/.62);
      // Swing bends in the air; spin loops, then turns off the pitch.
      const bend=Math.sin(u*Math.PI)*how.swerve-how.turn*(u<.62?air:1-(u-.62)/.38);
      const to=padded?5:kind==='leave'?-9:0;
      b=[lerp(-12,to,u)+bend,lerp(200,98,v),u<.62?lerp(56,0,air**1.7)+Math.sin(air*Math.PI)*how.loop:Math.sin((u-.62)/.38*1.57)*(bowled?12:padded?9:17),lerp(2.7,1.9,v)];
    }else if(kind==='six'||kind==='six-car'){
      const u=hit/1.2,y=98+u**2*150;
      if(u<=1.25)b=[lerp(0,30,u**1.6),y,(y-(82-u*48-u**4*90))/depth(y),1.9+u**3*30];
      if(b&&hit>.6){over=b;b=null;}
    }else if(kind==='six-pull'){
      const u=hit/1.1;if(u<=1.2)over=[u*175,98+u*44,14+Math.sin(Math.min(1,u*.72)*Math.PI)*165,1.9+u*2.6];
    }else if(kind==='six-ramp'){
      // Scooped over the keeper and into the people behind.
      const u=hit/.75;if(u<1)b=[u*16,401,(401-(lerp(86,14,u)-Math.sin(u*Math.PI)*16))/depth(401),2.6-u*.9];
    }else if(kind==='four-cut'){
      const u=hit/1;if(u<=1)b=[-u*(s.ox+10)*1.4,98-u*36,Math.abs(Math.sin(u*9))*3*(1-u*.6),2-u*.4];
    }else if(kind==='four-pull'){
      const u=hit/.85;if(u<=1)b=[u*(s.ox+10)*1.3,98+u*62,Math.abs(Math.sin(u*9))*4*(1-u*.5),1.9+u*.8];
    }else if(kind==='four'){
      const u=hit/.95;if(u<=1.1)b=[-side*u*34-side*u*u*60,98+u**1.35*190,Math.abs(Math.sin(u*9))*5*(1-u*.6),1.9+u*3];
    }else if(kind==='caught'){
      const to=ring[side<0?0:1],u=hit/moment;if(u<1)b=[lerp(0,to.x,u),lerp(98,to.y,u),lerp(14,63,u)+Math.sin(u*Math.PI)*62,2.1];
    }else if(kind==='caught-slip'){
      const to=slips[0]??ring[0],u=hit/moment;if(u<1)b=[lerp(0,to.x+2,u),lerp(98,to.y+1,u),lerp(15,22,u),1.8];
    }else if(kind==='caught-bowled'){
      const u=hit/moment,x=-38+9*depth(184);b=u<1?[lerp(0,x,u),lerp(98,185,u),lerp(8,58,u)+Math.sin(u*Math.PI)*12,lerp(1.9,2.8,u)]:[x,185,lerp(60,79,appeal),2.8];
    }else if(kind==='run-out'){
      const from=ring[side<0?0:1],fx=from.x-side*9;
      if(hit<.55){const u=hit/.55;b=[lerp(0,fx,u),lerp(98,from.y,u),Math.abs(Math.sin(u*7))*5*(1-u),2.1];}
      else if(hit>.8&&hit<moment){const u=(hit-.8)/(moment-.8);b=[lerp(fx,side*2,u),lerp(from.y,225,u),lerp(44,16,u)+Math.sin(u*Math.PI)*16,lerp(2,2.9,u)];}
      else if(hit>=moment){const u=ease((hit-moment)/.5);b=[-side*u*26,225+u*5,(1-u)*12,2.9];}
    }else if(runs>1){
      // Past the man in the ring and away: the chase is shown from the outfield.
      const u=hit/.7;if(u<1)b=[side*u*(s.ox+12),98+u*(side<0?34:44),Math.abs(Math.sin(u*8))*5*(1-u*.5),2.1];
    }else if(runs){
      const u=clamp(hit/.75),to=ring[side<0?0:1];b=[lerp(0,to.x-side*9,u),lerp(98,to.y,u),Math.abs(Math.sin(u*7))*6*(1-u),2.1];
    }else if(kind==='block'){const u=ease(hit/.6);b=[-2-u*9,100+u*20,0,2.1];}
    else if(padded){const u=clamp(hit/.45);b=[5-u*9,99+u*12,9*(1-u*u),2];}
    else if(bowled)b=hit<.08?[0,94,10,1.9]:[-Math.min(18,hit*34),88-Math.min(12,hit*20),Math.max(0,8-hit*20),1.8];
    else if(hit<.17)b=[lerp(kind==='leave'?-9:0,kx,hit/.17),lerp(98,ky+2,hit/.17),17,1.8];
    if(b){const at=b;order.push([kind==='caught-bowled'&&hit>moment?188:at[1],()=>ball(s,at)]);}
  }
  for(const [,draw] of order.sort((a,b)=>a[0]-b[0]))draw();
  s.near=null;
  umpire(s,0,315,1.36,sig<0?null:spec!.sign,Math.max(0,sig));
  if(over)ball(s,over);
  if(away!==undefined){const near=s.near;drawOutfield(s,kind!,away,clock,side,play!.across);s.near=near;}
  s.end();
}
