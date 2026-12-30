export const BOWLING_STYLES = ['ordinary','fast','swing','spin'] as const;
export type BowlingStyle = typeof BOWLING_STYLES[number];

export const BOWLER_RULES: Record<BowlingStyle, {name:string; colour:string; rule:string; shortRule:string}> = {
  ordinary: {name:'Ordinary',colour:'#ddd5b7',rule:'One run per new right spot. No discoveries adds one HOWZAT letter.',shortRule:'Standard scoring rules'},
  fast: {name:'Fast',colour:'#88d7ff',rule:'Two runs per new right spot (max four). No new discoveries adds two HOWZAT letters.',shortRule:'2 runs per new right spot (max 4) · no discoveries = 2 HOWZAT letters'},
  swing: {name:'Swing',colour:'#f5a043',rule:'A known misplaced letter moved into a new right spot earns two runs (max four).',shortRule:'Known yellow → new green = 2 runs (max 4)'},
  spin: {name:'Spin',colour:'#b7a0e8',rule:'Two consecutive safe dot balls add one HOWZAT letter. Runs, an appeal or a solve reset the streak.',shortRule:'2 consecutive safe dots = 1 HOWZAT letter'},
};

/** The first over is always ordinary; later overs select independently of length. */
export function pickBowlingStyle(completedOvers:number, random = Math.random): BowlingStyle {
  return completedOvers === 0 ? 'ordinary' : BOWLING_STYLES[Math.floor(random()*BOWLING_STYLES.length)];
}

/** Known occurrences not yet established in exact positions can earn the swing
 * bonus once each. Count by occurrence, not just by distinct letter. */
export function swingBonus(word:string, newExactPositions:readonly boolean[], previousExact:readonly boolean[], answer:string, knownCounts:Readonly<Record<string,number>>):number {
  const available={...knownCounts};
  previousExact.forEach((exact,i)=>{
    if(exact) available[answer[i]]=Math.max(0,(available[answer[i]]??0)-1);
  });
  let bonus=0;
  newExactPositions.forEach((exact,i)=>{
    const letter=word[i];
    if(exact && (available[letter]??0)>0){
      available[letter]--; bonus++;
    }
  });
  return bonus;
}
