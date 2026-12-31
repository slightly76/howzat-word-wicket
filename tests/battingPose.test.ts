import { describe,it,expect } from 'vitest';
import { WORD_LENGTHS } from '../src/game/words';
import { battingPose,batPoint, type BattingAction } from '../src/ui/battingPose';
import { deliveryTarget, STRIKER_ORIGIN } from '../src/ui/deliveryMotion';

describe('side-on batting poses',()=>{
  it.each(WORD_LENGTHS)('keeps both hands in front of the torso for a %i-letter word',length=>{
    const actions:BattingAction[]=['strike','power','defend','edge','leave','miss','pad'];
    for(const action of actions){
      for(let i=0;i<=100;i++){
        const p=battingPose(length,i/100,0,action);
        expect(p.grip.x).toBeLessThan(p.shoulders.x);
        expect(p.grip.x).toBeLessThan(p.hips.x);
        expect(p.front.y).toBe(7);
        expect(p.back.y).toBe(7);
      }
    }
  });
  it.each(WORD_LENGTHS)('meets the ball with the blade at contact (%i letters)',length=>{
    for(const action of ['strike','power','defend','edge'] as const){
      const p=battingPose(length,1,0,action);
      const target=deliveryTarget(length);
      const x=target.x-STRIKER_ORIGIN.x,y=target.y-STRIKER_ORIGIN.y;
      const distance=Math.hypot(x-p.grip.x,y-p.grip.y);
      expect(distance).toBeGreaterThanOrEqual(4);
      expect(distance).toBeLessThanOrEqual(17);
      const blade=batPoint(p.grip,p.angle,distance);
      expect(blade.x).toBeCloseTo(x);
      expect(blade.y).toBeCloseTo(y);
    }
  });
  it('lifts the bat before impact and moves the front foot further for full deliveries',()=>{
    expect(battingPose(5,.58).angle).toBeLessThan(battingPose(5,0).angle);
    expect(battingPose(6,1).front.x).toBeLessThan(battingPose(5,1).front.x);
    expect(battingPose(5,1).front.x).toBeLessThan(battingPose(4,1).front.x);
    expect(battingPose(5,1,1).angle).toBeGreaterThan(battingPose(5,1).angle);
    expect(battingPose(5,1,1,'power').angle).toBeGreaterThan(battingPose(5,1,1,'strike').angle);
  });
  it('leaves the ball alone and restores the default pose after recovery',()=>{
    expect(battingPose(5,1,0,'leave').angle).toBeLessThan(-90);
    expect(battingPose(5,1,0,'pad').angle).toBeLessThan(-90);
    expect(battingPose(5,1,1,'strike',1)).toEqual(battingPose(5,0));
  });
});
