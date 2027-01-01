import {describe,it,expect,vi} from 'vitest';
import { STROKES, STROKE_PROFILES, eligibleStrokes, chooseStroke, strokeFlight, outfieldView, type Stroke } from '../src/ui/shotDirection';
import { deliveryTarget, STRIKER_ORIGIN, type Position } from '../src/ui/deliveryMotion';
import { battingPose, batPoint } from '../src/ui/battingPose';
import { fieldingState, FIELDER_JOINTS, CATCH_AT, THROW_AT } from '../src/ui/fieldingPose';
import type { ShotVisual } from '../src/ui/shotVisual';
import { SpectatorCrowd } from '../src/scenes/SpectatorCrowd';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import { StadiumScene } from '../src/scenes/StadiumScene';

const lengths=[4,5,6] as const;
const scoring=['single','double','fielded','ground-four','aerial-six','car-park-six','caught-field'] as const;
describe('shot direction selection',()=>{
  it('makes all six shots available and leaves wicket-specific reactions alone',()=>{
    const available=new Set(scoring.flatMap(v=>lengths.flatMap(l=>eligibleStrokes(v,l))));
    expect([...available].sort()).toEqual([...STROKES].sort());
    for(const v of ['wicket','wicket-uprooted','lbw','appeal','defend','caught-behind','caught-slip'] as const){
      const random=vi.fn(()=>.5);
      expect(chooseStroke(v,5,random)).toBeUndefined();expect(random).not.toHaveBeenCalled();
    }
    expect(chooseStroke('caught-bowled',5,()=>.9)).toBe('straight-drive');
    expect(eligibleStrokes('single',6)).not.toContain('pull');
    expect(eligibleStrokes('single',4)).not.toContain('straight-drive');
    expect(eligibleStrokes('aerial-six',6)).toContain('lofted-drive');
  });
  it.each(scoring)('%s selects from the eligible styles consistently',visual=>{
    for(const length of lengths){
      const strokes=eligibleStrokes(visual,length);
      expect(strokes.length).toBeGreaterThan(0);
      expect(chooseStroke(visual,length,()=>0)).toBe(strokes[0]);
      expect(chooseStroke(visual,length,()=>.999)).toBe(strokes.at(-1));
      for(const stroke of strokes)expect(chooseStroke(visual,length,()=>0,stroke)).toBe(stroke);
    }
  });
});
describe('directional shot paths',()=>{
  it.each(STROKES)('%s has a continuous path from contact to the appropriate cutaway side',stroke=>{
    for(const length of lengths){
      const contact=deliveryTarget(length);
      for(const visual of ['single','ground-four','aerial-six','caught-field'] as const){
        expect(strokeFlight(stroke,visual,contact,0)).toMatchObject(contact);
        const exit=strokeFlight(stroke,visual,contact,1);
        const camera=outfieldView(stroke);
        expect(camera.mirror?exit.x<0:exit.x>320).toBe(true);
        for(let i=0;i<=100;i++){
          const p=strokeFlight(stroke,visual,contact,i/100);
          expect(p.y).toBeLessThanOrEqual(p.shadowY+1e-6);
          if(i>0){
            const last=strokeFlight(stroke,visual,contact,(i-1)/100);
            expect(Math.hypot(p.x-last.x,p.y-last.y)).toBeLessThan(5);
          }
        }
      }
      const ground=strokeFlight(stroke,'ground-four',contact,.5);
      const loft=strokeFlight(stroke,'aerial-six',contact,.5);
      expect(loft.y).toBeLessThan(ground.y-20);
    }
  });
  it('uses distinct arcs and several different exit lines',()=>{
    expect(new Set(STROKES.map(s=>JSON.stringify(STROKE_PROFILES[s].exit))).size).toBe(6);
    for(const length of lengths){
      const angles=new Set(STROKES.map(s=>battingPose(length,1,1,'strike',0,s).angle));
      expect(angles.size).toBe(6);
      for(const s of STROKES){
        const p=battingPose(length,1,0,'strike',0,s),contact=deliveryTarget(length);
        const x=contact.x-STRIKER_ORIGIN.x,y=contact.y-STRIKER_ORIGIN.y;
        expect(batPoint(p.grip,p.angle,Math.hypot(x-p.grip.x,y-p.grip.y))).toMatchObject({x:expect.closeTo(x),y:expect.closeTo(y)});
      }
    }
  });
  it('moves the fielder and ball together in near and far lanes, preserving hand contact',()=>{
    for(const stroke of STROKES){
      const {lane}=outfieldView(stroke);
      for(const [kind,t] of [['ground',THROW_AT],['catch',CATCH_AT]] as const){
        const a=fieldingState(kind,t),b=fieldingState(kind,t,lane);
        expect(b.ball).toEqual(b.p.nearHand);
        for(const k of FIELDER_JOINTS)expect(b.p[k]).toEqual({x:a.p[k].x,y:a.p[k].y+lane});
      }
    }
  });
});

type Actor={x:number;y:number;setPosition(x:number,y:number):Actor;setVisible(v:boolean):Actor;setScale(x:number,y:number):Actor};
const actor=(x=0,y=0):Actor=>({x,y,setPosition(x,y){this.x=x;this.y=y;return this;},setVisible(){return this;},setScale(){return this;}});
type Harness={stroke:Stroke;ball:Actor;ballShadow:Actor;outfield:Actor;pitch:Actor;umpire:{setSide:(right:boolean)=>void};outfieldLane:number;outfieldMirrored:boolean;motion(config:{targets:{progress:number};duration:number;onUpdate:()=>void;onComplete:()=>void}):void;hitTowardsField(visual:ShotVisual,onComplete:()=>void):void;openOutfield():void};
describe('stadium direction playback',()=>{
  it.each(STROKES)('plays %s through the selected camera',stroke=>{
    const scene=new StadiumScene() as unknown as Harness;
    scene.stroke=stroke;scene.ball=actor(220,79);scene.ballShadow=actor();scene.outfield=actor();scene.pitch=actor();
    scene.outfield.setScale=vi.fn(scene.outfield.setScale);scene.umpire={setSide:vi.fn()};
    scene.motion=c=>{for(const progress of [0,.25,.5,.75,1]){c.targets.progress=progress;c.onUpdate();}c.onComplete();};
    const exit=vi.fn(()=>scene.openOutfield());scene.hitTowardsField('caught-field',exit);
    const mirror=STROKE_PROFILES[stroke].mirror;
    expect(exit).toHaveBeenCalledOnce();expect(scene.ball.x).toBe(STROKE_PROFILES[stroke].exit.x);
    expect(scene.outfield.x).toBe(mirror?320:0);
    expect(scene.outfield.setScale).toHaveBeenCalledWith(mirror?-1:1,1);
    expect(scene.umpire.setSide).toHaveBeenCalledWith(mirror);
    expect(scene.outfieldLane).toBe(STROKE_PROFILES[stroke].lane);
  });
});

describe('mirrored crowd signs',()=>{
  it.each(['4','6','OUT'] as const)('keeps %s readable when the boundary camera is flipped',placard=>{
    let colour=0;
    const pixels:Position[]=[];
    const graphic={clear(){pixels.length=0;return this;},fillStyle(c:number){colour=c;return this;},fillRect(x:number,y:number){if(colour===0x202721)pixels.push({x,y});return this;}};
    const scene={add:{graphics:()=>graphic}},parent={add:()=>{}};
    const crowd=new SpectatorCrowd(scene as never,parent as never,'outfield');
    crowd.draw(.5,placard);const original=pixels.map(p=>({...p}));
    expect(original.length).toBeGreaterThan(0);
    crowd.draw(.5,placard,true);
    const centre=Math.min(...original.map(p=>p.x))+Math.max(...original.map(p=>p.x));
    // All three glyph patterns occupy their full width and are flipped as a
    // single string before the container mirror, preserving reading order.
    expect(pixels).toEqual(original.map(p=>({x:centre-p.x,y:p.y})));
  });
});
