export const FIELD_SETTINGS=['balanced','attacking','defensive'] as const;
export type FieldSetting=typeof FIELD_SETTINGS[number];
/** Field settings currently affect presentation only, not the word rules. */
export const FIELD_HELP:Record<FieldSetting,{name:string;description:string}>={
  balanced:{name:'Balanced',description:'A mix of close and deeper fielders, including one slip. A slip catch is possible on dismissal.'},
  attacking:{name:'Attacking',description:'Extra close fielders and slips around the bat, looking for catches.'},
  defensive:{name:'Defensive',description:'Fielders spread deeper to protect the boundary. No slips, so a slip catch cannot occur.'},
};
export type FieldPosition={
  x:number;y:number;scale:number;role:'slip'|'close'|'ring'|'deep';
  /** Near-side slip has a clear, consistent catch point in the wicket camera. */
  primary?:true;
};

/** Only the fielders in the side-on camera's view are represented here;
 * the rest of the eleven are beyond the visible crop. */
export const FIELD_FORMATIONS:Record<FieldSetting,readonly FieldPosition[]>={
  balanced:[
    {x:163,y:55,scale:.78,role:'ring'},
    {x:299,y:64,scale:1,role:'slip',primary:true},
    {x:193,y:94,scale:.92,role:'ring'},
  ],
  attacking:[
    {x:282,y:55,scale:.78,role:'slip'},
    {x:261,y:56,scale:.72,role:'slip'},
    {x:202,y:61,scale:.8,role:'close'},
    {x:299,y:64,scale:1,role:'slip',primary:true},
  ],
  defensive:[
    {x:171,y:49,scale:.66,role:'deep'},
    {x:20,y:76,scale:.9,role:'deep'},
    {x:309,y:91,scale:.9,role:'deep'},
  ],
};

/** Stable for an entire over. Start balanced and cycle through the new
 * looks for playtesting; never consume the word/attack RNG. The independent
 * switch provides a classic-game baseline for later settings. */
export function fieldForOver(overIndex:number,enabled=true):FieldSetting{
  return enabled?FIELD_SETTINGS[Math.max(0,Math.floor(overIndex))%FIELD_SETTINGS.length]:'balanced';
}
export function hasSlip(setting:FieldSetting):boolean{
  return FIELD_FORMATIONS[setting].some(p=>p.primary===true&&p.role==='slip');
}
export function fieldPreview(value:string|null):FieldSetting|undefined{
  return FIELD_SETTINGS.find(setting=>value===`field-${setting}`);
}
