export const FIELD_SETTINGS=['balanced','attacking','defensive'] as const;
export type FieldSetting=typeof FIELD_SETTINGS[number];
/** Field settings currently affect presentation only, not the word rules. */
export const FIELD_HELP:Record<FieldSetting,{name:string;description:string}>={
  balanced:{name:'Balanced',description:'A mix of close and deeper fielders, including one slip. A slip catch is possible on dismissal.'},
  attacking:{name:'Attacking',description:'Extra close fielders and slips around the bat, looking for catches.'},
  defensive:{name:'Defensive',description:'Fielders spread deeper to protect the boundary. No slips, so a slip catch cannot occur.'},
};
/** Stable for an entire over. Start balanced and cycle through the new
 * looks for playtesting; never consume the word/attack RNG. The independent
 * switch provides a classic-game baseline for later settings. */
export function fieldForOver(overIndex:number,enabled=true):FieldSetting{
  return enabled?FIELD_SETTINGS[Math.max(0,Math.floor(overIndex))%FIELD_SETTINGS.length]:'balanced';
}
export function fieldPreview(value:string|null):FieldSetting|undefined{
  return FIELD_SETTINGS.find(setting=>value===`field-${setting}`);
}
