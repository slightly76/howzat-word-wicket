import { BROWN, CAP, cheer, fielder, paintStand, PINK, RED, Screen, VIEW_HEIGHT } from './painter';
import { hex, pal } from './palette';
import type { PlayKind } from './plays';

/** How the far end of a shot is shown: in a small picture over the match, or
 * by cutting to it. */
export type OutfieldView='inset'|'cutaway';
/** When the ball is out of the main picture, in seconds after it is hit. */
export const OUTFIELD:Partial<Record<PlayKind,readonly [from:number,to:number]>>={
  runs2:[.5,1.75],runs3:[.5,2.4],four:[.8,2],'four-cut':[.55,2],'four-pull':[.55,2],six:[.95,2.2],'six-pull':[.55,1.9],'six-ramp':[.6,1.9],
};
/** Which side of the picture the ball leaves by. */
export const exitSide=(kind:PlayKind,side:1|-1):1|-1=>kind==='four'?(side===1?-1:1):kind==='four-cut'||kind==='six-ramp'?-1:kind==='runs2'||kind==='runs3'?side:1;

const GRASS=pal('#1d5a1b','#276d20','#327f27','#419330'),clamp=(v:number)=>Math.max(0,Math.min(1,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*clamp(t);
let camera:{screen:Screen;rows:number}|undefined;
/** For a six the camera looks up, so that most of the picture is crowd. */
function cameraFor(W:number,H:number,six:boolean){
  const rows=Math.max(3,Math.round(H*(six?.095:.05)));
  if(camera&&camera.screen.W===W&&camera.screen.H===H&&camera.rows===rows)return camera;
  const canvas=document.createElement('canvas');canvas.width=W;
  const screen=new Screen(canvas,H);screen.resize(W);
  const {ox,back}=screen;
  let seed=71;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const rope=rows*6+8;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const far=(y-rope+14)/14,tone=(Math.floor((x-ox)/(far*13)+40.5)&1)^(Math.floor(Math.log(Math.max(1,far))*3.4)&1)?2:1,fleck=rnd();
    back[y*W+x]=GRASS[tone+(fleck<.06?1:0)-(fleck>.96?1:0)];
  }
  screen.crowd=paintStand(back,W,ox,0,rnd,rows);
  return camera={screen,rows};
}
/** The chase, the boundary or the catch in the crowd. u runs from 0 to 1. */
export function drawOutfield(main:Screen,kind:PlayKind,u:number,clock:number,side:1|-1,view:OutfieldView){
  const inset=view==='inset',W=inset?Math.round(Math.max(104,Math.min(176,main.W*.4))):main.W,H=inset?Math.round(W*.74):VIEW_HEIGHT;
  const six=kind.startsWith('six'),{screen:s,rows}=cameraFor(W,H,six),rope=rows*6+8,ground=H-rope,f=inset?H/78:2.5;
  /** d: 0 at the rope, 1 at the front of the picture. */
  const at=(d:number)=>rope+d*ground,size=(d:number)=>f*(.34+d*.5),hit=(d:number)=>size(d)*3.1;
  const way=exitSide(kind,side),ball=(x:number,d:number,height:number,r=hit(d))=>{
    const y=at(d);if(y<H+20)s.shadow(x+1,y,r*1.1,r*.45);s.outlined(()=>s.oval(x,y-height*size(d)-r*.6,r,r,RED));};
  s.begin();
  const boards=rows*6-1,four=kind.startsWith('four');
  cheer(s,six?clamp((u-.5)*5):four?clamp((u-.55)*4):0,clock,boards);
  const chaser={cap:CAP,skin:way>0?BROWN:PINK,jumper:way<0?'sleeveless' as const:undefined};
  if(six){
    // Everyone looks up; somebody takes a good one.
    const row=Math.round(rows*.5),big=Math.sqrt(f),fan=s.crowd.filter(p=>p.y===4+row*6).sort((a,b)=>Math.abs(a.x-way*W*.12)-Math.abs(b.x-way*W*.12))[0],land=.55;
    const x=fan?.x??0,y=fan?.y??14;
    fielder(s,-way*W*.2,at(.5),{...chaser,back:true,k:f*.62});
    if(u<land){const v=u/land;s.outlined(()=>s.oval(mix(way*W*.42,x,v),mix(-8,y-6,v*v),mix(6,3.2,v)*big,mix(6,3.2,v)*big,RED));}
    else{const lift=y-8-Math.abs(Math.sin(clock*9))*2;s.px(x-2,lift+2,hex('#f2bf90')>>>0);s.px(x+2,lift+2,hex('#f2bf90')>>>0);s.outlined(()=>s.oval(x,lift-1,3.2*big,3.2*big,RED));}
  }else if(four){
    // The chase is hopeless: over the rope, into the boards.
    const reach=.58,x0=-way*W*.1,x1=way*W*.2;
    fielder(s,mix(-way*W*.34,way*W*.06,u/.85),at(mix(.78,.2,u/.85)),{...chaser,back:true,run:u<.85?clock*17:0,k:size(mix(.78,.2,u/.85))});
    if(u<reach){const v=u/reach;ball(mix(x0,x1,v),mix(1.1,-.02,v**.8),Math.abs(Math.sin(v*9))*4*(1-v));}
    else{const v=clamp((u-reach)/.3);ball(x1+way*v*W*.05,mix(-.04,.07,v),Math.sin(v*Math.PI)*5,hit(0));}
  }else{
    // Two: a clean pick-up in the deep. Three: run down just inside the rope.
    const far=kind==='runs3',stop=far?.56:.44,x=way*W*(far?.14:.06),d=far?.1:.32,start=far?.86:.06,v=clamp(u/stop);
    const fx=mix(far?-way*W*.3:way*W*.3,x-way*4*f,v),fd=mix(start,d,v),turning=u>stop+.14,throwing=u>stop+.2;
    const swing=(u-stop-.2)*16;
    const man=()=>fielder(s,fx,at(fd),{...chaser,back:far&&!turning,run:v<1?clock*17:0,crouch:v>=1&&!turning?.9:0,
      armR:throwing&&swing<3?[9+Math.sin(swing)*9,42+Math.cos(swing)*24]:undefined,k:size(fd)});
    if(u<stop+.06){const w=clamp(u/stop)**.75,bd=mix(1.1,d-.01,w);if(bd<fd){ball(mix(-way*W*.06,x,w),bd,Math.abs(Math.sin(w*9))*4*(1-w));man();}else{man();ball(mix(-way*W*.06,x,w),bd,Math.abs(Math.sin(w*9))*4*(1-w));}}
    else{man();if(swing>1.4){const w=clamp((swing-1.4)/3.4);if(w<1)ball(mix(fx+6*f,-way*W*.1,w),mix(fd,1.25,w),mix(46,40,w)+Math.sin(w*Math.PI)*26,mix(hit(fd),5*f,w));}}
  }
  // Put it in the main picture, framed like a television inset.
  if(!inset){main.buf.set(s.buf);return;}
  const x0=way<0?4:main.W-W-4,y0=51,edge=hex('#f6f2df')>>>0,dark=hex('#0b1a0a')>>>0;
  for(let y=-3;y<H+3;y++)for(let x=-3;x<W+3;x++){
    const rim=Math.max(-x,x-W+1,-y,y-H+1);
    main.buf[(y+y0)*main.W+x+x0]=rim<=0?s.buf[y*W+x]:rim===3?dark:edge;
  }
}
