import type { Delivery } from '../game/over';

export type ShotVisual = 'appeal' | 'wicket' | 'defend' | 'single' | 'double' | 'fielded' | 'ground-four' | 'aerial-six';

/** Runs decide the visual event; the scoring outcome still decides the rules
 * and whether the scorecard uses a boundary plate. */
export function shotVisual(delivery: Pick<Delivery,'outcome'|'runs'>, out: boolean): ShotVisual {
  if(out)return 'wicket';
  if(delivery.outcome==='appeal')return 'appeal';
  switch(delivery.runs){
    case 1:return 'single';
    case 2:return 'double';
    case 3:return 'fielded';
    case 4:return 'ground-four';
    case 6:return 'aerial-six';
    default:return 'defend';
  }
}

export type DotBallAction = 'defensive-shot' | 'leave';

/** Alternate visual-only dot ball actions. Appeals and wickets never use them. */
export function dotBallAction(visual:ShotVisual, dotsPlayed:number):DotBallAction|undefined {
  if(visual!=='defend')return undefined;
  return dotsPlayed%2===0?'defensive-shot':'leave';
}

export type UmpireSignal = 'not-out' | 'four' | 'six';

export function umpireSignalForVisual(visual:ShotVisual):UmpireSignal|undefined {
  switch(visual){
    case 'appeal':return 'not-out';
    case 'ground-four':return 'four';
    case 'aerial-six':return 'six';
    default:return undefined;
  }
}

export const SHOT_LINGER_MS: Record<ShotVisual,number> = {
  appeal:2600, wicket:3100, defend:2000, single:2400, double:3000,
  fielded:3400, 'ground-four':3600, 'aerial-six':3600,
};
