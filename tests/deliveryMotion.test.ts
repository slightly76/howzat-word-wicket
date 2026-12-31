import {describe,it,expect} from 'vitest';
import { BOWLING_STYLES } from '../src/game/bowling';
import { approachPose, deliveryFlight, deliveryPreviewStyle, DELIVERY_PROFILES, RELEASE, deliveryDurationDelta } from '../src/ui/deliveryMotion';
import { shotPresentation, SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { SHOT_LINGER_MS } from '../src/ui/shotVisual';

describe('style-specific bowling motion',()=>{
  const target={x:224,y:73};
  it('keeps medium delivery timing and makes fast quickest and spin slowest',()=>{
    expect(deliveryDurationDelta('medium')).toBe(0);
    expect(DELIVERY_PROFILES.fast.flightMs).toBeLessThan(DELIVERY_PROFILES.medium.flightMs);
    expect(DELIVERY_PROFILES.swing.flightMs).toBeGreaterThan(DELIVERY_PROFILES.medium.flightMs);
    expect(DELIVERY_PROFILES.spin.flightMs).toBeGreaterThan(DELIVERY_PROFILES.swing.flightMs);
    expect(DELIVERY_PROFILES.fast.startX).toBeLessThan(DELIVERY_PROFILES.medium.startX);
    expect(DELIVERY_PROFILES.spin.startX).toBeGreaterThan(DELIVERY_PROFILES.medium.startX);
  });
  it.each(BOWLING_STYLES)('%s reaches the same release point and target, without reversal or discontinuities',style=>{
    expect(approachPose(style,0)).toMatchObject({x:DELIVERY_PROFILES[style].startX,action:'rest'});
    expect(approachPose(style,1)).toMatchObject({x:96,y:79,action:'release'});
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
    const swing=DELIVERY_PROFILES.swing.bounceT,spin=DELIVERY_PROFILES.spin.bounceT;
    expect(deliveryFlight('swing',swing/2,target).shadowY).toBeLessThan(87);
    expect(deliveryFlight('swing',swing,target).shadowY).toBe(78);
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
