import type { Screen } from './painter';
import { pal } from './palette';
import { CAR_PARK } from './plays';

const SKY=pal('#7fb0c9','#96c2d6','#acd0de','#c6e0e6'),LEAF=pal('#1f4a24','#2e6330','#447d3c','#669a4c'),BRICK=pal('#6b3526','#8a4a34','#a45c40','#c07a58'),
  TAR=pal('#4b4e50','#575a5b','#626566','#6e7171'),TEAL=pal('#0d3338','#17545a','#25797d','#4fa7a6'),GLASS=pal('#223c48','#3b6472','#6c9dab','#b6d8dc'),
  CHROME=pal('#4a4d4c','#8c908c','#c9cbc2','#f4f2e6'),DARK=pal('#08090a','#141617','#232627','#373b3b'),CREAM=pal('#8a7d58','#c9bb8c','#ece2bd','#fbf6e2'),
  LAMP=pal('#c98a1c','#f2b630','#ffdd66','#fff6c4'),JUMPER=pal('#3c1420','#64243a','#8b3a52','#b15c70'),SKIN=pal('#7a4226','#b8714a','#dfa171','#f6c79a'),
  HAT=pal('#6c5a3a','#b09a68','#ded0a0','#f7efcf'),RED=pal('#570a0e','#9c1419','#d62c2a','#ff8c72');
type Point=readonly [number,number];
const HIT:Point=[-28,163];

/** The biggest six of all: out of the ground and through a windscreen. */
export function drawCarPark(s:Screen,hit:number){
  const {W,buf,ox}=s,H=270;
  const dither=(x:number,y:number)=>((x*7+y*13+((x*y)&5))%16)/16;
  const fill=(points:readonly Point[],tones:readonly number[],light:(u:number)=>number)=>{
    const ys=points.map(p=>p[1]),top=Math.ceil(Math.min(...ys)),bottom=Math.floor(Math.max(...ys));
    for(let y=Math.max(0,top);y<=Math.min(H-1,bottom);y++){
      const cuts:number[]=[];
      points.forEach(([x0,y0],i)=>{const [x1,y1]=points[(i+1)%points.length];if((y0<=y)!==(y1<=y))cuts.push(x0+(x1-x0)*(y-y0)/(y1-y0));});
      cuts.sort((a,b)=>a-b);
      for(let i=0;i+1<cuts.length;i+=2)for(let x=Math.max(0,Math.round(cuts[i]+ox));x<Math.min(W,Math.round(cuts[i+1]+ox));x++){
        const tone=Math.floor(light((y-top)/(bottom-top||1))+dither(x,y)-.5);
        buf[y*W+x]=tones[Math.max(0,Math.min(3,tone))];
      }
    }
  };
  const box=(x:number,y:number,w:number,h:number,tones:readonly number[],tone=2)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],tones,()=>tone+.5);
  const far=W; // wide enough for any screen
  fill([[-far,-1],[far,-1],[far,100],[-far,100]],SKY,u=>u*4);
  for(let x=-Math.ceil(far/2/19)*19;x<far/2;x+=19){const n=Math.abs(x*7%13);s.oval(x,84+n*.5,15,15-n*.3,LEAF);}
  box(-far,94,2*far,34,BRICK);
  for(let y=96;y<127;y+=5)for(let x=-ox;x<W-ox;x++){s.px(x,y,BRICK[0]);if((x+(y%10<5?0:5)+1000)%11===0)for(let i=1;i<5;i++)s.px(x,y+i,BRICK[0]);}
  box(-far,91,2*far,4,CREAM,2);box(-far,95,2*far,1,BRICK,0);
  fill([[-far,128],[far,128],[far,271],[-far,271]],TAR,u=>1+u*1.6);
  for(const x of [-150,-88,62,128,190])fill([[x,132],[x+3,132],[x+3+x*.5,270],[x-3+x*.5,270]],CREAM,()=>2.2);
  const small=(x:number,tones:readonly number[])=>{
    s.shadow(x,149,27,4);box(x-20,138,7,11,DARK,1);box(x+13,138,7,11,DARK,1);
    fill([[x-16,128],[x-11,115],[x+11,115],[x+16,128]],GLASS,u=>3-u*2);s.limb(x-20,132,6,x+20,132,6,tones);s.limb(x-20,139,4,x+20,139,4,tones);
    s.oval(x-17,133,2.6,2.6,CREAM);s.oval(x+17,133,2.6,2.6,CREAM);
  };
  small(-118,pal('#3c3a14','#6b6524','#98903a','#c6bd66'));small(74,pal('#14264a','#25427a','#3f66a6','#7496c8'));small(138,CREAM);
  // The unlucky car, nose towards us.
  const shake=hit>CAR_PARK.crash&&hit<CAR_PARK.crash+.3?Math.round(Math.sin(hit*70)*1.5):0,c=-14+shake,alarm=hit>CAR_PARK.crash+.3&&Math.floor(hit*6)%2===0;
  s.shadow(c,236,74,9);
  box(c-60,206,20,30,DARK,1);box(c+40,206,20,30,DARK,1);
  fill([[c-46,180],[c-34,140],[c+34,140],[c+46,180]],TEAL,u=>3.2-u*1.5);
  fill([[c-39,179],[c-29,145],[c+29,145],[c+39,179]],GLASS,u=>3.1-u*2);
  fill([[c+4,179],[c+14,145],[c+20,145],[c+12,179]],GLASS,()=>3.2);
  s.limb(c-50,190,11,c+50,190,11,TEAL);s.limb(c-54,206,14,c+54,206,14,TEAL);
  fill([[c-46,184],[c+46,184],[c+52,197],[c-52,197]],TEAL,u=>3.6-u*1.6);
  box(c-26,203,52,11,DARK,1);for(let x=-24;x<26;x+=5)box(c+x,204,1,9,CHROME,1);
  for(const side of [-1,1]){s.oval(c+side*43,207,9.5,9.5,CHROME);s.oval(c+side*43,207,7.5,7.5,alarm?LAMP:CREAM);}
  s.limb(c-62,224,4.5,c+62,224,4.5,CHROME);box(c-17,219,34,9,CREAM,3);box(c-12,222,24,3,DARK,1);
  for(const side of [-1,1])s.limb(c+side*52,172,4,c+side*58,172,4,TEAL);
  const broken=hit-CAR_PARK.crash,[hx,hy]=HIT;
  if(broken>=0){
    for(let i=0;i<9;i++){
      const angle=i*.7+.2,reach=Math.min(1,broken*9)*(13+(i*5%9));
      let x=hx+shake,y=hy;
      for(let n=1;n<=3;n++){const a=angle+(n%2?.22:-.2),to:Point=[x+Math.cos(a)*reach/3,Math.max(147,Math.min(178,y+Math.sin(a)*reach/3))];s.limb(x,y,.5,to[0],to[1],.5,CHROME.map(()=>CHROME[3]));x=to[0];y=to[1];}
    }
    s.oval(hx+shake,hy,4.4,4,DARK);
    if(broken<.7)for(let i=0;i<16;i++){const a=i*2.4,v=20+(i*7%24);s.oval(hx+Math.cos(a)*v*broken*2.4,hy+Math.sin(a)*v*broken*1.6-20*broken+95*broken**2,1.3,1.3,GLASS.map(()=>GLASS[i%2?3:2]));}
  }else{
    const u=Math.max(0,(hit-CAR_PARK.from)/(CAR_PARK.crash-CAR_PARK.from)),v=u*u;
    s.oval(-72+(hx+72)*u,-16+(hy+16)*v,3+u*1.6,3+u*1.6,RED);
  }
  // Somebody was only walking back to the pavilion with a cup of tea.
  const turned=hit>CAR_PARK.turn,x=64,y=turned?196:197,start=broken>0&&broken<.25?-3:0;
  s.outlined(()=>{
    s.limb(x-17,y+44,15,x-20,y+80,17,JUMPER);s.limb(x+17,y+44,15,x+20,y+80,17,JUMPER);s.limb(x,y+46,20,x,y+82,24,JUMPER);
    s.limb(x,y+18,8,x,y+30,9,SKIN);
    s.oval(x,y+start,18,21,turned?SKIN:pal('#1a100a','#2c1c12','#42301f','#5c452e'));
    if(turned){
      for(const side of [-1,1]){s.oval(x+side*18,y+2,3.5,5,SKIN);s.oval(x+side*7,y,4.6,5.2,CREAM.map(()=>CREAM[3]));s.oval(x+side*7,y+.5,1.8,2,DARK);s.limb(x+side*4,y-8,1,x+side*11,y-9,1,HAT.map(()=>DARK[3]));}
      s.limb(x,y+3,1.6,x+.5,y+8,2.2,SKIN);s.oval(x,y+14,4.4,3.6+Math.min(1,(hit-CAR_PARK.turn)*4)*1.6,DARK);
    }
    s.oval(x,y-12+start,18,11,HAT);s.limb(x-17,y-7+start,2,x+17,y-7+start,2,JUMPER);s.oval(x,y-5+start,27,4.4,HAT);
  });
}
