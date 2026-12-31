import { describe,it,expect } from 'vitest';
import { BOWLING_STYLES } from '../src/game/bowling';
import { DELIVERY_PROFILES,RELEASE,type Position } from '../src/ui/deliveryMotion';
import { bowlingPose,followThroughMs } from '../src/ui/bowlingPose';

const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.y-b.y);
const joints=(p:ReturnType<typeof bowlingPose>)=>[p.hip,p.sh,p.head,p.kf,p.kb,p.front,p.back,...p.near,...p.far];
describe('articulated bowling pose',()=>{
  it.each(BOWLING_STYLES)('%s plants the lead foot, straightens the bowling arm and releases from the same point as flight',style=>{
    const {approachMs}=DELIVERY_PROFILES[style];
    const plant=bowlingPose(style,approachMs*.83);
    const p=bowlingPose(style,approachMs);
    expect(p.front.x).toBeCloseTo(plant.front.x);
    expect(p.front.y).toBeCloseTo(86);
    expect(p.near[1].x).toBeCloseTo(RELEASE.x);
    expect(p.near[1].y).toBeCloseTo(RELEASE.y);
    const total=distance(p.sh,p.near[0])+distance(p.near[0],p.near[1]);
    expect(distance(p.sh,p.near[1])).toBeCloseTo(total);
    expect(p.near[1].y).toBeLessThan(p.head.y);
    // Lead arm drives up before release, then tucks against the chest.
    const gather=bowlingPose(style,approachMs*(.66+.34*.47));
    expect(gather.far[1].y).toBeLessThan(p.far[1].y);
  });
  it.each(BOWLING_STYLES)('%s has continuous joints and completes a forward follow-through',style=>{
    const {approachMs}=DELIVERY_PROFILES[style];
    const total=approachMs+followThroughMs(style);
    let prev=bowlingPose(style,0);
    for(let i=1;i<=1500;i++){
      const p=bowlingPose(style,total*i/1500);
      joints(p).forEach((j,n)=>{
        expect(Number.isFinite(j.x)&&Number.isFinite(j.y)).toBe(true);
        expect(distance(j,joints(prev)[n])).toBeLessThan(1);
        expect(j.y).toBeGreaterThan(0);
        expect(j.y).toBeLessThan(104);
      });
      prev=p;
    }
    const release=bowlingPose(style,approachMs);
    expect(prev.hip.x).toBeGreaterThan(release.hip.x);
    expect(prev.back.x).toBeGreaterThan(release.back.x);
    expect(bowlingPose(style,total+1000)).toEqual(prev);
  });
  it('distinguishes fast delivery stride and compact spin action',()=>{
    const end=(style:typeof BOWLING_STYLES[number])=>bowlingPose(style,DELIVERY_PROFILES[style].approachMs);
    expect(end('fast').front.x-end('fast').back.x).toBeGreaterThan(end('medium').front.x-end('medium').back.x);
    expect(end('spin').front.x-end('spin').back.x).toBeLessThan(end('medium').front.x-end('medium').back.x);
  });
});
