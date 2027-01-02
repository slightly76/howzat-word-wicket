import {describe,it,expect} from 'vitest';
import { FIELD_SETTINGS,FIELD_HELP,fieldForOver,fieldPreview } from '../src/ui/fieldSettings';

describe('visual field settings',()=>{
  it('starts balanced, rotates between overs and can independently be pinned to balanced',()=>{
    expect(Array.from({length:7},(_,over)=>fieldForOver(over))).toEqual([
      'balanced','attacking','defensive','balanced','attacking','defensive','balanced',
    ]);
    expect(Array.from({length:20},(_,over)=>fieldForOver(over,false)).every(s=>s==='balanced')).toBe(true);
  });
  it('previews each field by name and nothing else',()=>{
    for(const setting of FIELD_SETTINGS)expect(fieldPreview('field-'+setting)).toBe(setting);
    expect(fieldPreview('field-unknown')).toBeUndefined();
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
  });
});
