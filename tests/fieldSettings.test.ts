import {describe,it,expect} from 'vitest';
import { FIELD_SETTINGS,FIELD_FORMATIONS,FIELD_HELP,fieldForOver,hasSlip,fieldPreview } from '../src/ui/fieldSettings';
import { dismissalVisual,dismissalPreviewRoll,shotVisual,SHOT_LINGER_MS } from '../src/ui/shotVisual';
import { shotPresentation, SHOT_MOTION_SCALE } from '../src/ui/shotOverlay';
import { DELIVERY_PROFILES } from '../src/ui/deliveryMotion';
import { crowdCue,crowdPlacard } from '../src/ui/crowdReaction';

describe('visual field settings',()=>{
  it('starts balanced, rotates between overs and can independently be pinned to balanced',()=>{
    expect(Array.from({length:7},(_,over)=>fieldForOver(over))).toEqual([
      'balanced','attacking','defensive','balanced','attacking','defensive','balanced',
    ]);
    expect(Array.from({length:20},(_,over)=>fieldForOver(over,false)).every(s=>s==='balanced')).toBe(true);
  });
  it('matches the approved slip formations and never introduces a slip in the defensive field',()=>{
    expect(FIELD_FORMATIONS.attacking.filter(p=>p.role==='slip')).toHaveLength(3);
    expect(FIELD_FORMATIONS.balanced.filter(p=>p.role==='slip')).toHaveLength(1);
    expect(FIELD_FORMATIONS.defensive.filter(p=>p.role==='slip')).toHaveLength(0);
    for(const setting of FIELD_SETTINGS){
      expect(hasSlip(setting)).toBe(setting!=='defensive');
      expect(FIELD_FORMATIONS[setting].filter(p=>p.primary)).toHaveLength(setting==='defensive'?0:1);
      for(const p of FIELD_FORMATIONS[setting]){
        expect(p.x-10*p.scale).toBeGreaterThanOrEqual(0);
        expect(p.x+10*p.scale).toBeLessThanOrEqual(320);
        expect(p.y-21*p.scale).toBeGreaterThanOrEqual(0);
        expect(p.y+8*p.scale).toBeLessThanOrEqual(104);
      }
      expect(fieldPreview('field-'+setting)).toBe(setting);
    }
    expect(fieldPreview('field-unknown')).toBeUndefined();
  });
  it('selects a caught-at-slip only after a confirmed dismissal with a visible slip',()=>{
    const roll=dismissalPreviewRoll('caught-slip')!;
    const delivery={outcome:'appeal',runs:0} as const;
    for(const field of ['balanced','attacking'] as const){
      expect(shotVisual(delivery,true,()=>roll,field)).toBe('caught-slip');
      expect(shotVisual(delivery,false,()=>roll,field)).toBe('appeal');
    }
    expect(dismissalVisual(roll,'defensive')).toBe('caught-field');
    for(let i=0;i<1000;i++)expect(dismissalVisual(i/1000,'defensive')).not.toBe('caught-slip');
    expect(shotPresentation(delivery,true,'caught-slip')).toEqual({
      caption:'HOWZAT?',duration:SHOT_LINGER_MS['caught-slip']+Math.round((DELIVERY_PROFILES.medium.approachMs-270)*SHOT_MOTION_SCALE),emphasis:'wicket',
    });
    expect(crowdCue('caught-slip')).toBe('catch');
    expect(crowdPlacard('caught-slip')).toBe('OUT');
  });
  it('does not affect any non-dismissal shot outcome',()=>{
    const outcomes=[{outcome:'dot',runs:0},{outcome:'appeal',runs:0},{outcome:'runs',runs:1},{outcome:'runs',runs:2},{outcome:'runs',runs:3},{outcome:'four',runs:4},{outcome:'six',runs:6}] as const;
    for(const delivery of outcomes)for(const field of FIELD_SETTINGS){
      expect(shotVisual(delivery,false,()=>.5,field)).toBe(shotVisual(delivery,false,()=>.5,'balanced'));
    }
  });
});

describe('field setting help',()=>{
  it('describes all formations and their actual visual rules',()=>{
    expect(Object.keys(FIELD_HELP).sort()).toEqual([...FIELD_SETTINGS].sort());
    for(const field of FIELD_SETTINGS){
      expect(FIELD_HELP[field].name.toLowerCase()).toBe(field);
      expect(FIELD_HELP[field].description.length).toBeGreaterThan(0);
    }
    expect(FIELD_HELP.attacking.description).toContain('close');
    expect(FIELD_HELP.balanced.description).toContain('slip');
    expect(FIELD_HELP.defensive.description).toContain('No slips');
    expect(hasSlip('defensive')).toBe(false);
  });
});
