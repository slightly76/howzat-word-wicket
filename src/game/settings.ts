import { BOWLING_STYLES, type BowlingStyle } from './bowling';

export const ANIMATION_SPEEDS=['off','fast','normal','slow'] as const;
export type AnimationSpeed=typeof ANIMATION_SPEEDS[number];
/** Where the words go while a shot plays. 'auto' puts them beside the pitch on
 * a wide screen, and otherwise on the pitch, dimming out of the way. */
export const WORD_LAYOUTS=['auto','beside','dim','hide','stay'] as const;
export type WordLayout=typeof WORD_LAYOUTS[number];
/** Only a wide screen has room beside the pitch. */
export function wordLayout(layout:WordLayout,wide:boolean):Exclude<WordLayout,'auto'>{
  if(wide)return layout==='auto'?'beside':layout;
  return layout==='auto'||layout==='beside'?'dim':layout;
}
export type GameSettings={fast:boolean;swing:boolean;spin:boolean;changingFields:boolean;animation:AnimationSpeed;sound:boolean;words:WordLayout};
export type MatchRules=Pick<GameSettings,'fast'|'swing'|'spin'|'changingFields'>;
export const FULL_RULES:Readonly<MatchRules>={fast:true,swing:true,spin:true,changingFields:true};
export const CLASSIC_RULES:Readonly<MatchRules>={fast:false,swing:false,spin:false,changingFields:false};
export const DEFAULT_SETTINGS:Readonly<GameSettings>={...FULL_RULES,animation:'normal',sound:true,words:'auto'};
export const SETTINGS_KEY='howzat.settings.v1';
type SettingsStorage=Pick<Storage,'getItem'|'setItem'>;

export function matchRules(settings:MatchRules):MatchRules{
  const {fast,swing,spin,changingFields}=settings;
  return {fast,swing,spin,changingFields};
}
export function enabledBowlers(rules:MatchRules):BowlingStyle[]{
  return BOWLING_STYLES.filter(style=>style==='medium'||rules[style]);
}
export function rulesKey(rules:MatchRules):string{
  return [rules.fast,rules.swing,rules.spin,rules.changingFields].map(v=>v?'1':'0').join('');
}
export function rulesLabel(rules:MatchRules):string{
  const key=rulesKey(rules);
  if(key==='1111')return 'Full cricket';
  if(key==='0000')return 'Classic';
  return enabledBowlers(rules).map(style=>style[0].toUpperCase()+style.slice(1)).join(' / ')+(rules.changingFields?' · Changing fields':' · Balanced field');
}
export function allMatchRules():MatchRules[]{
  return Array.from({length:16},(_,i)=>({fast:!!(i&8),swing:!!(i&4),spin:!!(i&2),changingFields:!!(i&1)}));
}
export function animationMultiplier(speed:AnimationSpeed):number{
  return speed==='off'?0:speed==='fast'?.65:speed==='slow'?1.5:1;
}
export function animationsAllowed(speed:AnimationSpeed):boolean{
  return speed!=='off'&&(typeof window==='undefined'||typeof window.matchMedia!=='function'||!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
export function loadSettings(storage?:SettingsStorage):GameSettings{
  try{
    const raw=storage?.getItem(SETTINGS_KEY);
    const value=raw?JSON.parse(raw):null;
    if(!value||typeof value!=='object')return {...DEFAULT_SETTINGS};
    return {
      fast:typeof value.fast==='boolean'?value.fast:DEFAULT_SETTINGS.fast,
      swing:typeof value.swing==='boolean'?value.swing:DEFAULT_SETTINGS.swing,
      spin:typeof value.spin==='boolean'?value.spin:DEFAULT_SETTINGS.spin,
      changingFields:typeof value.changingFields==='boolean'?value.changingFields:DEFAULT_SETTINGS.changingFields,
      animation:ANIMATION_SPEEDS.includes(value.animation)?value.animation:DEFAULT_SETTINGS.animation,
      sound:typeof value.sound==='boolean'?value.sound:DEFAULT_SETTINGS.sound,
      words:WORD_LAYOUTS.includes(value.words)?value.words:DEFAULT_SETTINGS.words,
    };
  }catch{return {...DEFAULT_SETTINGS};}
}
export function saveSettings(settings:GameSettings,storage?:SettingsStorage):boolean{
  try{if(!storage)return false;storage.setItem(SETTINGS_KEY,JSON.stringify(settings));return true;}catch{return false;}
}
