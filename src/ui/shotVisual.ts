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

export const SHOT_LINGER_MS: Record<ShotVisual,number> = {
  appeal:2200, wicket:3100, defend:1800, single:2400, double:3000,
  fielded:3400, 'ground-four':3000, 'aerial-six':3200,
};
