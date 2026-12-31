import type { Delivery } from '../game/over';
import { hasSlip,type FieldSetting } from './fieldSettings';

export type DismissalVisual = 'wicket' | 'wicket-uprooted' | 'caught-field' | 'caught-behind' | 'caught-slip' | 'caught-bowled' | 'lbw';
export type ShotVisual = DismissalVisual | 'appeal' | 'defend' | 'single' | 'double' | 'fielded' | 'ground-four' | 'aerial-six' | 'car-park-six';

// Presentation-only variety; an uprooted stump is the rarest dismissal.
export const DISMISSAL_VARIANTS = [
  {visual:'wicket-uprooted',preview:'bowled-rare',weight:4},
  {visual:'caught-field',preview:'caught-field',weight:18},
  {visual:'caught-behind',preview:'caught-behind',weight:10},
  {visual:'caught-slip',preview:'caught-slip',weight:12},
  {visual:'caught-bowled',preview:'caught-bowled',weight:10},
  {visual:'lbw',preview:'lbw',weight:20},
  {visual:'wicket',preview:'bowled',weight:26},
] as const satisfies readonly {visual:DismissalVisual;preview:string;weight:number}[];

export function dismissalVisual(roll:number,field:FieldSetting='balanced'):DismissalVisual {
  let boundary=0;
  for(const entry of DISMISSAL_VARIANTS){
    boundary+=entry.weight/100;
    if(roll<boundary)return entry.visual==='caught-slip'&&!hasSlip(field)?'caught-field':entry.visual;
  }
  return 'wicket';
}
export function dismissalPreviewRoll(preview:string|null):number|undefined {
  let boundary=0;
  for(const entry of DISMISSAL_VARIANTS){
    if(entry.preview===preview)return boundary+entry.weight/200;
    boundary+=entry.weight/100;
  }
  return undefined;
}
export function isDismissalVisual(visual:ShotVisual):visual is DismissalVisual {
  return DISMISSAL_VARIANTS.some(entry=>entry.visual===visual);
}
export function isBowledVisual(visual:ShotVisual):visual is 'wicket'|'wicket-uprooted'{
  return visual==='wicket'||visual==='wicket-uprooted';
}
export function dismissalCaption(visual:DismissalVisual):string {
  switch(visual){
    case 'wicket':case 'wicket-uprooted':return 'BOWLED!';
    case 'caught-field':return 'CAUGHT!';
    case 'caught-behind':return 'CAUGHT BEHIND!';
    case 'caught-slip':return 'CAUGHT AT SLIP!';
    case 'caught-bowled':return 'CAUGHT & BOWLED!';
    case 'lbw':return 'LBW!';
  }
}
export const CAR_PARK_SIX_CHANCE = 1/30;

/** Runs decide the visual event; the scoring outcome still decides the rules
 * and whether the scorecard uses a boundary plate. */
export function shotVisual(delivery: Pick<Delivery,'outcome'|'runs'>, out: boolean, random:()=>number=()=>1,field:FieldSetting='balanced'): ShotVisual {
  if(out)return dismissalVisual(random(),field);
  if(delivery.outcome==='appeal')return 'appeal';
  switch(delivery.runs){
    case 1:return 'single';
    case 2:return 'double';
    case 3:return 'fielded';
    case 4:return 'ground-four';
    case 6:return random()<CAR_PARK_SIX_CHANCE?'car-park-six':'aerial-six';
    default:return 'defend';
  }
}

export type DotBallAction = 'defensive-shot' | 'leave';

/** Alternate visual-only dot ball actions. Appeals and wickets never use them. */
export function dotBallAction(visual:ShotVisual, dotsPlayed:number):DotBallAction|undefined {
  if(visual!=='defend')return undefined;
  return dotsPlayed%2===0?'defensive-shot':'leave';
}

export type UmpireSignal = 'not-out' | 'out' | 'four' | 'six';

export function umpireSignalForVisual(visual:ShotVisual):UmpireSignal|undefined {
  switch(visual){
    case 'appeal':return 'not-out';
    case 'wicket':case 'wicket-uprooted':case 'caught-field':case 'caught-behind':case 'caught-slip':case 'caught-bowled':case 'lbw':return 'out';
    case 'ground-four':return 'four';
    case 'aerial-six':
    case 'car-park-six':return 'six';
    default:return undefined;
  }
}

/** The main animation caption is revealed at the same point as the
 * umpire's boundary signal, not when the ball is first delivered. */
export function boundarySignalCaption(delivery:Pick<Delivery,'outcome'|'runs'>,visual:ShotVisual):string|undefined {
  const signal=umpireSignalForVisual(visual);
  if(signal==='six')return 'SIX!';
  if(signal==='four')return delivery.outcome==='four'?'FOUR!':'4 RUNS';
  return undefined;
}

export const SHOT_LINGER_MS: Record<ShotVisual,number> = {
  appeal:2600, wicket:3100, 'wicket-uprooted':3500, 'caught-field':4300,
  'caught-behind':3500, 'caught-slip':3500, 'caught-bowled':3800, lbw:3500, defend:2000, single:2400, double:3000,
  fielded:3400, 'ground-four':3600, 'aerial-six':3600, 'car-park-six':4600,
};
