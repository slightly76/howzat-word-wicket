import {describe,it,expect} from 'vitest';
import { BOWLING_STYLES } from '../src/game/bowling';
import { deliveryFlight, deliveryPreviewStyle, DELIVERY_PROFILES, RELEASE, deliveryDurationDelta, bounceProgress, deliveryTarget, DELIVERY_LENGTHS, NON_STRIKER_ORIGIN } from '../src/ui/deliveryMotion';
import { shotPresentation, SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { bowlingPose } from '../src/ui/bowlingPose';
import { WORD_LENGTHS } from '../src/game/words';
import { SHOT_LINGER_MS } from '../src/ui/shotVisual';

describe('style-specific bowling motion',()=>{
  const target={x:224,y:73};
  it('allows a longer natural action while keeping fast flight quickest and spin flight slowest',()=>{
    expect(deliveryDurationDelta('medium')).toBe(DELIVERY_PROFILES.medium.approachMs-270);
    expect(DELIVERY_PROFILES.fast.flightMs).toBeLessThan(DELIVERY_PROFILES.medium.flightMs);
    expect(DELIVERY_PROFILES.swing.flightMs).toBeGreaterThan(DELIVERY_PROFILES.medium.flightMs);
    expect(DELIVERY_PROFILES.spin.flightMs).toBeGreaterThan(DELIVERY_PROFILES.swing.flightMs);
    expect(DELIVERY_PROFILES.fast.startX).toBeLessThan(DELIVERY_PROFILES.medium.startX);
    expect(DELIVERY_PROFILES.spin.startX).toBeGreaterThan(DELIVERY_PROFILES.medium.startX);
    for(const style of BOWLING_STYLES){
      expect(bowlingPose(style,0).hip.x).toBeLessThan(NON_STRIKER_ORIGIN.x);
      expect(bowlingPose(style,DELIVERY_PROFILES[style].approachMs).hip.x).toBeGreaterThan(NON_STRIKER_ORIGIN.x);
      expect(bowlingPose(style,DELIVERY_PROFILES[style].approachMs).hip.y).toBeLessThan(NON_STRIKER_ORIGIN.y);
    }
  });
  it.each(BOWLING_STYLES)('%s reaches the same release point and target, without reversal or discontinuities',style=>{
    expect(bowlingPose(style,0)).toMatchObject({hip:{x:DELIVERY_PROFILES[style].startX},phase:'rest'});
    const release=bowlingPose(style,DELIVERY_PROFILES[style].approachMs);
    expect(release.phase).toBe('release');
    expect(release.near[1].x).toBeCloseTo(RELEASE.x);
    expect(release.near[1].y).toBeCloseTo(RELEASE.y);
    for(const end of [target,{x:220,y:82},{x:228,y:78},{x:224,y:67}]){
      let prev=deliveryFlight(style,0,end);
      expect(prev).toMatchObject({...RELEASE,bounced:false});
      for(let i=1;i<=1000;i++){
        const pose=deliveryFlight(style,i/1000,end);
        expect(pose.x).toBeGreaterThan(prev.x);
        expect(Math.abs(pose.y-prev.y)).toBeLessThan(1);
        expect(Math.abs(pose.shadowY-prev.shadowY)).toBeLessThan(1);
        expect(pose.y).toBeGreaterThan(0);
        expect(pose.y).toBeLessThan(104);
        prev=pose;
      }
      expect(prev.x).toBeCloseTo(end.x);
      expect(prev.y).toBeCloseTo(end.y);
      expect(prev.bounced).toBe(true);
    }
  });
  it('shows swing before the bounce, but spin turns only after the bounce and has a high loop',()=>{
    const swing=bounceProgress(5,target),spin=swing;
    expect(deliveryFlight('swing',swing/2,target).shadowY).toBeLessThan(87);
    expect(deliveryFlight('swing',swing,target).shadowY).toBeCloseTo(87);
    expect(deliveryFlight('spin',spin/2,target).shadowY).toBe(87);
    expect(deliveryFlight('spin',spin/2,target).y).toBeLessThan(35);
    expect(deliveryFlight('spin',(1+spin)/2,target).shadowY).toBeGreaterThan(87);
  });
  it.each(BOWLING_STYLES)('preserves the existing post-delivery cutaway time for %s',style=>{
    const shot=shotPresentation({outcome:'four',runs:4},false,'ground-four',style);
    expect(shot.duration).toBe(SHOT_LINGER_MS['ground-four']+Math.round(deliveryDurationDelta(style)*SHOT_MOTION_SCALE));
    expect(shot.caption).toBe('');
    expect(deliveryPreviewStyle('delivery-'+style)).toBe(style);
  });
  it('ignores unknown preview styles',()=>{
    expect(deliveryPreviewStyle('delivery-unknown')).toBeUndefined();
    expect(deliveryPreviewStyle('four')).toBeUndefined();
  });
});


describe('word-length deliveries',()=>{
  it.each(BOWLING_STYLES)('%s uses the approved three pitch points and contact heights',style=>{
    for(const length of WORD_LENGTHS){
      for(const lbw of [false,true]){
        const target=deliveryTarget(length,lbw),bounce=bounceProgress(length,target);
        expect(bounce).toBeGreaterThan(0);
        expect(bounce).toBeLessThan(1);
        expect(deliveryFlight(style,bounce,target,length)).toMatchObject({bounced:true});
        expect(deliveryFlight(style,bounce,target,length).x).toBeCloseTo(DELIVERY_LENGTHS[length].bounceX);
        expect(deliveryFlight(style,bounce,target,length).y).toBeCloseTo(85);
        expect(deliveryFlight(style,1,target,length)).toMatchObject({...target,bounced:true});
        let previous=deliveryFlight(style,0,target,length);
        for(let i=1;i<=1000;i++){
          const pose=deliveryFlight(style,i/1000,target,length);
          expect(pose.x).toBeGreaterThan(previous.x);
          expect(Math.abs(pose.y-previous.y)).toBeLessThan(1);
          expect(Math.abs(pose.shadowY-previous.shadowY)).toBeLessThan(1);
          expect(pose.y).toBeGreaterThan(0);
          expect(pose.y).toBeLessThan(90);
          previous=pose;
        }
      }
    }
  });
  it('pitches progressively closer to the striker and stays progressively lower',()=>{
    expect(WORD_LENGTHS.map(l=>DELIVERY_LENGTHS[l].bounceX)).toEqual([146,177,214]);
    expect(WORD_LENGTHS.map(l=>deliveryTarget(l).y)).toEqual([70,79,84]);
  });
});
