import { batter, CAP, BROWN, fielder, paintStand, POSE, RED, Screen, VIEW_HEIGHT, wicket, WHITE, WOOD } from './painter';
import { hex, pal } from './palette';

/** The picture behind the logo: a six, seen from just behind the bowler. The
 * top half stays calm because the wordmark sits there. */
export function drawTitle(s:Screen){
  const H=VIEW_HEIGHT,{W,ox,buf}=s;let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const SKY=pal('#8fc3dc','#a3cfe2','#b9dbe6','#d3e8e8'),LEAF=pal('#1f4a24','#2e6330','#447d3c','#669a4c'),G=pal('#1d5a1b','#276d20','#327f27','#419330'),P=pal('#a8924c','#bda75d','#cfbb73'),
    BRICK=pal('#7a3b2a','#98523a','#b06a4a','#c98a64'),ROOF=pal('#33403f','#465553','#5d6e6a','#7c8d87'),CREAM=pal('#a89f84','#d9d1b8','#f5f0de'),GLASS=pal('#2b4650','#3b6472');
  s.begin();
  const put=(x:number,y:number,c:number)=>{x=Math.round(x+ox);if(x>=0&&x<W&&y>=0&&y<H)buf[y*W+x]=c;};
  const box=(x:number,y:number,w:number,h:number,c:number)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c);};
  for(let y=0;y<150;y++)for(let x=-ox;x<W-ox;x++)put(x,y,SKY[Math.min(3,Math.floor(y/42+((x+y)&1)*.45))]);
  for(const [x,y,w] of [[-150,22,26],[40,14,20],[170,40,30],[-60,96,24],[120,104,22]])for(let i=-2;i<3;i++)s.oval(x+i*w*.38,y-(2-Math.abs(i))*2.2,w*.32,5.5-Math.abs(i),[SKY[3],0xfff6f6f2,0xfffbfbf8,0xffffffff]);
  for(let x=-Math.ceil(ox/17)*17-8;x<W-ox+17;x+=17)s.oval(x,128-Math.abs(x*7%9),14,15,LEAF);
  const pavilion=(x:number,w:number)=>{
    box(x,106,w,30,BRICK[2]);for(let y=109;y<136;y+=4)box(x,y,w,1,BRICK[1]);
    for(let i=0;i<10;i++)box(x-5+i*1.4,106-i,w+10-Math.round(i*2.8),1,ROOF[i%3===2?2:1]);
    box(x-5,106,w+10,2,CREAM[2]);
    for(let i=6;i<w-8;i+=14){box(x+i,112,9,11,CREAM[2]);box(x+i+1,113,7,9,GLASS[0]);box(x+i+1,113,3,4,GLASS[1]);}
    box(x+w/2-9,88,18,18,CREAM[1]);for(let i=0;i<8;i++)box(x+w/2-10+i,88-i,20-i*2,1,ROOF[1]);
    s.oval(x+w/2,96,6,6,[CREAM[2],CREAM[2],0xffffffff,0xffffffff]);box(x+w/2,92,1,5,ROOF[0]);box(x+w/2,96,4,1,ROOF[0]);
  };
  pavilion(-178,82);
  paintStand(buf,W,ox,126,rnd);
  // Seen from the bowler's end, to scale: the pitch runs towards us and ends
  // four feet behind the stumps, with the keeper standing up behind them.
  const half=(y:number)=>(y-140)*.78,size=(y:number)=>(y-140)*.0151;
  for(let y=154;y<H;y++)for(let x=-ox;x<W-ox;x++){
    const w=12+(y-150)*1.02,along=Math.floor(x/w*.8+60.5)&1,across=Math.floor(Math.log((y-136)/18)*3.1)&1,fleck=rnd();
    const strip=y>=209&&Math.abs(x)<half(y)+(rnd()-.5)*2,worn=((x-26)/46)**2+((y-243)/5)**2<rnd();
    put(x,y,strip?worn?P[0]:P[fleck<.1?0:fleck>.88?2:1]:G[(along^across?2:1)+(fleck<.05?1:0)-(fleck>.96?1:0)]);
  }
  const CHALK=hex('#f6f3e2')>>>0,crease=(y:number,reach:number,thick:number)=>{for(let j=0;j<thick;j++)for(let x=-reach;x<=reach;x++)put(x,y+j,CHALK);};
  crease(222,Math.round(half(222)*.87),1);crease(239,Math.round(half(239)*1.2),2);
  for(let y=209;y<241;y++)for(const side of [-1,1])put(side*half(y)*.87,y,CHALK);
  const man=(x:number,y:number,how:Parameters<typeof fielder>[3])=>fielder(s,x,y,{cap:CAP,k:size(y),...how});
  man(-112,201,{crouch:.75,jumper:'sleeveless',skin:BROWN});man(-62,200,{crouch:.75});
  man(138,212,{crouch:.5,skin:BROWN});
  man(-7,207,{crouch:.9,gloves:true});
  wicket(s,0,222,1.24);
  batter(s,31,240,POSE.loft,1.5);
  // The ball is on its way over midwicket.
  for(let i=2;i<9;i++)for(let j=0;j<Math.max(1,4-i/2.4);j++)if((i+j)%2)put(104-i*4,166+i*3+j,0xffffffff);
  s.outlined(()=>s.oval(106,164,6.6,6.6,RED));s.limb(104,159,.5,108,169,.5,WHITE);
  s.end();
}
export const LOGO_WICKET={width:32,height:58} as const;
/** The exclamation mark: the ball hits the foot of the stumps, which fan out. */
function drawLogoWicket(s:Screen){
  s.begin();
  const ink=hex('#10180c')>>>0,piece=(draw:()=>void)=>s.outlined(draw,ink);
  piece(()=>s.limb(-4,43,2.1,-9,18,2.3,WOOD));piece(()=>s.limb(4,43,2.1,9,18,2.3,WOOD));piece(()=>s.limb(0,43,2.1,0,16,2.3,WOOD));
  piece(()=>s.limb(-12,9,1.6,-4,5,1.6,WOOD));piece(()=>s.limb(3,3,1.6,11,8,1.6,WOOD));
  piece(()=>s.oval(0,48,7.6,7.6,RED));
  for(let i=-6;i<=6;i++)if(i&1)for(const d of [-1,1])s.px(i*.4+d+(1-(i/7)**2)*1.6,48+i,WHITE[3]);
  s.end();
}
export function mountTitle(canvas:HTMLCanvasElement,mark:HTMLCanvasElement){
  const wicketMark=new Screen(mark,LOGO_WICKET.height);
  if(wicketMark.ready)drawLogoWicket(wicketMark);
  const s=new Screen(canvas);
  if(!s.ready)return;
  const fit=()=>{
    const {width,height}=canvas.getBoundingClientRect();
    if(height<20)return;
    s.resize(Math.max(200,Math.min(900,Math.round(width/height*VIEW_HEIGHT))));drawTitle(s);
  };
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(fit).observe(canvas);
  fit();
}
