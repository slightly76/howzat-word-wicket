import { describe,it,expect } from 'vitest';
import { fourSignalPose, FOUR_SHOULDER, FOUR_SIGNAL_MS, type Point } from '../src/ui/umpirePose';
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

describe('four-run umpire signal',()=>{
  it('starts and ends with the arm at rest, including out-of-range progress',()=>{
    const rest={elbow:[22,32],hand:[22,39]};
    for(const t of [-1,0,1,2])expect(fourSignalPose(t)).toEqual(rest);
  });
  it('sweeps from the outside to across the body twice',()=>{
    for(const t of [.16,.60])expect(fourSignalPose(t).hand[0]).toBeLessThan(14);
    for(const t of [.38,.82])expect(fourSignalPose(t).hand[0]).toBeGreaterThan(36);
  });
  it('keeps both arm segments stable and avoids pixel jumps between samples',()=>{
    let prev=fourSignalPose(0);
    for(let i=1;i<=1000;i++){
      const pose=fourSignalPose(i/1000);
      // Pixel rounding contributes at most about one pixel of variation.
      expect(Math.abs(distance(FOUR_SHOULDER,pose.elbow)-6.7)).toBeLessThan(1);
      expect(Math.abs(distance(pose.elbow,pose.hand)-7.3)).toBeLessThan(1.5);
      expect(distance(prev.elbow,pose.elbow)).toBeLessThanOrEqual(Math.SQRT2);
      expect(distance(prev.hand,pose.hand)).toBeLessThanOrEqual(Math.SQRT2);
      expect(pose.hand[1]).toBeLessThanOrEqual(40);
      prev=pose;
    }
    expect(FOUR_SIGNAL_MS).toBe(950);
  });
});
