import type { ShotVisual } from './shotVisual';

export type CrowdCue = 'boundary' | 'catch' | 'stumps' | 'verdict';

/** Match the crowd's reaction to the meaningful visual event, not the start
 * of the delivery. Ordinary catches on a leave or fielding are not wickets. */
export function crowdCue(visual:ShotVisual):CrowdCue|undefined {
  switch(visual){
    case 'ground-four':case 'aerial-six':return 'boundary';
    case 'caught-field':case 'caught-behind':case 'caught-slip':case 'caught-bowled':return 'catch';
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

export type CrowdPlacard = '4' | '6' | 'OUT';

export function crowdPlacard(visual:ShotVisual):CrowdPlacard|undefined {
  if(visual==='ground-four')return '4';
  if(visual==='aerial-six')return '6';
  return crowdCue(visual)?'OUT':undefined;
}

/** Just two raised signs in the wide pitch view and one in the nearer
 * outfield stand. The rest of the crowd cheers without a sign. */
export function placardHolder(view:'pitch'|'outfield',row:number,column:number):boolean {
  return view==='pitch'
    ?row===0&&(column===21||column===41)
    :row===2&&column===2;
}

/** Hold signs throughout the burst, with a staggered raise and lower. */
export function placardRaised(progress:number,index:number):boolean {
  const delay=(index%4)*.025;
  return progress>.045+delay&&progress<.94-delay;
}

/** Native-pixel lettering avoids tiny blurred browser fonts inside the game. */
export const PLACARD_GLYPHS:Record<string,readonly string[]> = {
  '4':['10010','10010','10010','11111','00010','00010','00010'],
  '6':['01110','10000','10000','11110','10001','10001','01110'],
  O:['111','101','101','101','111'],
  U:['101','101','101','101','111'],
  T:['111','010','010','010','010'],
};
