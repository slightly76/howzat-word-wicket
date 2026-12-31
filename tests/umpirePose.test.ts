import { describe,it,expect } from 'vitest';
import { fourSignalPose, fourSleeveRuns, FOUR_SHOULDER, FOUR_SIGNAL_MS, type Point } from '../src/ui/umpirePose';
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
  it('holds the hand at exactly chest height throughout the horizontal swipes',()=>{
    for(let i=160;i<=820;i++){
      const pose=fourSignalPose(i/1000);
      expect(pose.hand[1]).toBe(29);
      expect(pose.elbow[1]).toBeGreaterThanOrEqual(30);
      expect(pose.elbow[1]).toBeLessThanOrEqual(32);
    }
  });
  it('keeps projected arm segments within their natural reach and avoids pixel jumps',()=>{
    let prev=fourSignalPose(0);
    for(let i=1;i<=1000;i++){
      const pose=fourSignalPose(i/1000);
      // Pixel rounding contributes at most about one pixel of variation.
      expect(distance(FOUR_SHOULDER,pose.elbow)).toBeLessThan(8);
      expect(distance(FOUR_SHOULDER,pose.elbow)).toBeGreaterThanOrEqual(3);
      expect(distance(pose.elbow,pose.hand)).toBeGreaterThanOrEqual(2);
      expect(distance(pose.elbow,pose.hand)).toBeLessThan(8.8);
      expect(distance(prev.elbow,pose.elbow)).toBeLessThanOrEqual(Math.SQRT2);
      expect(distance(prev.hand,pose.hand)).toBeLessThanOrEqual(Math.SQRT2);
      expect(pose.hand[1]).toBeLessThanOrEqual(40);
      prev=pose;
    }
    expect(FOUR_SIGNAL_MS).toBe(950);
  });
});

describe('pixel sleeve rendering',()=>{
  const pixels=(runs:ReturnType<typeof fourSleeveRuns>)=>new Set(runs.flatMap(([x,y,w])=>Array.from({length:w},(_,i)=>`${x+i},${y}`)));
  it('keeps the sleeve connected and the inner fill contained at every sampled pose',()=>{
    // Rounded poses repeat across adjacent samples. Check each distinct
    // raster once without weakening the sampled coverage.
    const checked=new Set<string>();
    for(let i=0;i<=1000;i++){
      const pose=fourSignalPose(i/1000);
      const key=JSON.stringify(pose);
      if(checked.has(key))continue;
      checked.add(key);
      const outer=pixels(fourSleeveRuns(pose,3));
      const inner=pixels(fourSleeveRuns(pose,2));
      for(const point of [FOUR_SHOULDER,pose.elbow,pose.hand]){
        expect(inner.has(point.join(','))).toBe(true);
      }
      for(const point of inner)expect(outer.has(point)).toBe(true);
      const todo=[FOUR_SHOULDER.join(',')],visited=new Set<string>();
      while(todo.length){
        const point=todo.pop()!;
        if(visited.has(point)||!outer.has(point))continue;
        visited.add(point);
        const [x,y]=point.split(',').map(Number);
        todo.push(`${x+1},${y}`,`${x-1},${y}`,`${x},${y+1}`,`${x},${y-1}`);
      }
      expect(visited.size).toBe(outer.size);
      for(const point of outer){
        const [x,y]=point.split(',').map(Number);
        expect(x).toBeGreaterThanOrEqual(10);
        expect(x).toBeLessThan(40);
        expect(y).toBeGreaterThanOrEqual(23);
        expect(y).toBeLessThan(42);
      }
    }
  });
});
