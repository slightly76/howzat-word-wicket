import type { ShotVisual } from './shotVisual';

export type CrowdCue = 'boundary' | 'catch' | 'stumps' | 'verdict';

/** Match the crowd's reaction to the meaningful visual event, not the start
 * of the delivery. Ordinary catches on a leave or fielding are not wickets. */
export function crowdCue(visual:ShotVisual):CrowdCue|undefined {
  switch(visual){
    case 'ground-four':case 'aerial-six':return 'boundary';
    case 'caught-field':case 'caught-behind':case 'caught-bowled':return 'catch';
    case 'wicket':case 'wicket-uprooted':return 'stumps';
    case 'lbw':return 'verdict';
    default:return undefined;
  }
}

/** Right edge of the boundary rope in the outfield camera. */
export const OUT_FIELD_ROPE_EDGE=261;
export const CROWD_REACTION_MS=940;

/** A brief staggered burst of jumps. Quantise the height to native pixels,
 * with the same resting pose before and after every reaction. */
export function crowdJumpOffset(progress:number,index:number,height:number):number {
  if(progress<=0||progress>=1)return 0;
  const delay=(index%5)*.035;
  if(progress<=delay)return 0;
  const t=(progress-delay)/(1-delay);
  const jumps=index%3===0?2:3;
  return Math.round(height*Math.abs(Math.sin(t*Math.PI*jumps))*(1-.2*t));
}
