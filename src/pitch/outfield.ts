import { BROWN, CAP, cheer, fielder, paintStand, PINK, RED, Screen, sprinter } from './painter';
import { hex, pal } from './palette';
import type { PlayKind } from './plays';

/** When the ball is out of the main picture, in seconds after it is hit. */
export const OUTFIELD:Partial<Record<PlayKind,readonly [from:number,to:number]>>={
  runs2:[.5,1.75],runs3:[.5,2.4],four:[.8,2],'four-cut':[.55,2],'four-pull':[.55,2],six:[.95,2.2],'six-pull':[.55,1.9],'six-ramp':[.6,1.9],
};
/** Which side of the picture the ball leaves by. */
export const exitSide=(kind:PlayKind,side:1|-1):1|-1=>kind==='four'?(side===1?-1:1):kind==='four-cut'||kind==='six-ramp'?-1:kind==='runs2'||kind==='runs3'?side:1;

const GRASS=pal('#1d5a1b','#276d20','#327f27','#419330'),clamp=(v:number)=>Math.max(0,Math.min(1,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*clamp(t);
let camera:{screen:Screen;rows:number}|undefined;
type Camera={screen:Screen;rows:number};
const cameras=new Map<string,Camera>();
/** For a six the camera looks up, so that most of the picture is crowd. */
function cameraFor(W:number,H:number,six:boolean):Camera{
  const key=`${W} ${six}`,ready=cameras.get(key);
  if(ready)return ready;
  const rows=Math.max(3,Math.round(H*(six?.095:.05))),canvas=document.createElement('canvas');canvas.width=W;
  const screen=new Screen(canvas,H),{ox,back}=screen;
  let seed=71;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const rope=rows*6+8;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const far=(y-rope+14)/14,tone=(Math.floor((x-ox)/(far*13)+40.5)&1)^(Math.floor(Math.log(Math.max(1,far))*3.4)&1)?2:1,fleck=rnd();
    back[y*W+x]=GRASS[tone+(fleck<.06?1:0)-(fleck>.96?1:0)];
  }
  screen.crowd=paintStand(back,W,ox,0,rnd,rows);
  // A resized window asks for new sizes: do not keep them all.
  if(cameras.size>7)cameras.clear();
  const made={screen,rows};cameras.set(key,made);
  return made;
}
/** The pick-up, the chase, the boundary or the catch in the crowd, in a small
 * picture over the match. u runs from 0 to 1. There are two cameras: one looks
 * out to the rope, and one pans across with the ball. */
export function drawOutfield(main:Screen,kind:PlayKind,u:number,clock:number,side:1|-1,across=false){
  const w=Math.round(Math.max(104,Math.min(176,main.W*.4))),H=Math.round(w*.74),W=across?w*2:w;
  const six=kind.startsWith('six'),four=kind.startsWith('four'),{screen:s,rows}=cameraFor(W,H,six),rope=rows*6+8,ground=H-rope,f=H/78;
  /** d: 0 at the rope, 1 at the front of the picture. */
  const at=(d:number)=>rope+d*ground,size=(d:number)=>f*(.34+d*.5),hit=(d:number)=>size(d)*3.1;
  const way=exitSide(kind,side),ball=(x:number,d:number,height:number,r=hit(d))=>{
    const y=at(d);if(y<H+20)s.shadow(x+1,y,r*1.1,r*.45);s.outlined(()=>s.oval(x,y-height*size(d)-r*.6,r,r,RED));};
  const skin=way>0?BROWN:PINK,jumper=way<0,chaser={cap:CAP,skin,jumper:jumper?'sleeveless' as const:undefined};
  const throwIn=(from:number,x:number,d:number,to:number)=>{
    const swing=(u-from)*16;
    fielder(s,x,at(d),{...chaser,armR:swing>0&&swing<3?[9+Math.sin(swing)*9,42+Math.cos(swing)*24]:undefined,k:size(d)});
    const t=clamp((swing-1.4)/3.4);
    if(swing>1.4&&t<1)ball(mix(x+6*f,to,t),mix(d,1.25,t),mix(46,40,t)+Math.sin(t*Math.PI)*26,mix(hit(d),5*f,t));
  };
  /** Lands among the crowd, and whoever gets it holds it up. */
  const inTheCrowd=(target:number,from:number,top:number,land:number)=>{
    const row=Math.round(rows*.5),fan=s.crowd.filter(p=>p.y===4+row*6).sort((a,b)=>Math.abs(a.x-target)-Math.abs(b.x-target))[0],x=fan?.x??0,y=fan?.y??14,big=Math.sqrt(f);
    if(u<land){const v=u/land,r=mix(6,3.2,v)*big;s.outlined(()=>s.oval(mix(from,x,v),across?mix(top,y-6,v)-Math.sin(v*Math.PI)*H*.16:mix(top,y-6,v*v),r,r,RED));return mix(from,x,v);}
    const lift=y-8-Math.abs(Math.sin(clock*9))*2;s.px(x-2,lift+2,hex('#f2bf90')>>>0);s.px(x+2,lift+2,hex('#f2bf90')>>>0);s.outlined(()=>s.oval(x,lift-1,3.2*big,3.2*big,RED));
    return x;
  };
  let pan=0;
  s.begin();
  cheer(s,six?clamp((u-.5)*5):four?clamp((u-.55)*4):0,clock,rows*6-1);
  if(across){
    // Everything moves one way, and the camera keeps up with the ball.
    const start=-way*w*.62,end=way*w*.5;
    if(six){
      const v=clamp(u/.6),x=mix(start*.9,end*.5,v);
      sprinter(s,x,at(.5),way,f*.62,{run:v<1?clock*17+.1:0,skin,jumper});
      pan=inTheCrowd(end,start,H*.34,.6);
    }else if(four){
      // Full stretch, and it still beats him.
      const reach=.56,v=u/reach,bd=u<reach?mix(.72,-.02,v):mix(-.04,.05,(u-reach)/.3),bx=u<reach?mix(start,end,v):end-way*clamp((u-reach)/.3)*w*.07;
      const leap=.47,dive=clamp((u-leap)/.07),rx=mix(start-way*w*.16,end-way*w*.27,Math.min(1,u/.6)**.9),rd=mix(.8,.16,u/.56);
      const runner=()=>sprinter(s,rx,at(rd)-Math.sin(dive*Math.PI)*5*f,way,size(rd)*1.05,{run:clock*18,dive,skin,jumper});
      if(bd<rd){ball(bx,bd,u<reach?Math.abs(Math.sin(v*8))*3*(1-v):0);runner();}else{runner();ball(bx,bd,0);}
      pan=bx;
    }else{
      // Two: cut off on the run. Three: hauled back by the rope with a dive.
      const far=kind==='runs3',stop=far?.55:.44,d=far?.1:.34,x=far?end:end*.55,v=clamp(u/stop),bd=mix(.8,d,v),bx=mix(start,x,v**.85);
      const dive=far?clamp((u-stop+.06)/.07)*(1-clamp((u-stop-.13)/.07)):0,rx=mix(start-way*w*(far?.18:.3),x-way*w*(far?.13:.05),v),rd=mix(far?.86:.5,d+.03,v),up=u>stop+(far?.2:.1);
      if(up){if(u>stop+(far?.24:.16))throwIn(stop+(far?.24:.16),rx,rd,-way*w*.3+x);else fielder(s,rx,at(rd),{...chaser,crouch:.9,k:size(rd)});}
      else{
        const runner=()=>sprinter(s,rx,at(rd)-Math.sin(dive*Math.PI)*4*f*(u<stop+.05?1:0),way,size(rd)*1.05,{run:v<1?clock*18+.1:0,dive,skin,jumper});
        if(bd<rd){ball(bx,bd,Math.abs(Math.sin(v*8))*3*(1-v));runner();}else{runner();ball(bx,bd,Math.abs(Math.sin(v*8))*3*(1-v));}
      }
      pan=bx;
    }
  }else if(six){
    fielder(s,-way*w*.2,at(.5),{...chaser,back:true,k:f*.62});
    inTheCrowd(way*w*.12,way*w*.42,-8,.55);
  }else if(four){
    // The chase is hopeless: over the rope, into the boards.
    const reach=.58,x0=-way*w*.1,x1=way*w*.2,d=mix(.78,.2,u/.85);
    fielder(s,mix(-way*w*.34,way*w*.06,u/.85),at(d),{...chaser,back:true,run:u<.85?clock*17:0,k:size(d)});
    if(u<reach){const v=u/reach;ball(mix(x0,x1,v),mix(1.1,-.02,v**.8),Math.abs(Math.sin(v*9))*4*(1-v));}
    else{const v=clamp((u-reach)/.3);ball(x1+way*v*w*.05,mix(-.04,.07,v),Math.sin(v*Math.PI)*5,hit(0));}
  }else{
    // Two: a clean pick-up in the deep. Three: run down just inside the rope.
    const far=kind==='runs3',stop=far?.56:.44,x=way*w*(far?.14:.06),d=far?.1:.32,start=far?.86:.06,v=clamp(u/stop);
    const fx=mix(far?-way*w*.3:way*w*.3,x-way*4*f,v),fd=mix(start,d,v),turning=u>stop+.14;
    const man=()=>fielder(s,fx,at(fd),{...chaser,back:far&&!turning,run:v<1?clock*17:0,crouch:v>=1&&!turning?.9:0,k:size(fd)});
    if(u<stop+.06){const t=clamp(u/stop)**.75,bd=mix(1.1,d-.01,t),roll=()=>ball(mix(-way*w*.06,x,t),bd,Math.abs(Math.sin(t*9))*4*(1-t));if(bd<fd){roll();man();}else{man();roll();}}
    else if(u>stop+.2)throwIn(stop+.2,fx,fd,-way*w*.1);
    else man();
  }
  // Put it in the main picture, framed like a television inset.
  const shift=Math.round(s.ox-w/2+(across?Math.max(-w/2,Math.min(w/2,pan)):0));
  const x0=way<0?4:main.W-w-4,y0=51,edge=hex('#f6f2df')>>>0,dark=hex('#0b1a0a')>>>0;
  for(let y=-3;y<H+3;y++)for(let x=-3;x<w+3;x++){
    const rim=Math.max(-x,x-w+1,-y,y-H+1);
    main.buf[(y+y0)*main.W+x+x0]=rim<=0?s.buf[y*W+x+shift]:rim===3?dark:edge;
  }
}
