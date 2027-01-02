import { BALLS_PER_OVER, bowlingLengthLabel } from '../game/words';
import { HOWZAT } from '../game/over';

export const SKIP_INSTRUCTIONS_KEY='howzat:skip-instructions:v1';
type InstructionsStorage=Pick<Storage,'getItem'|'setItem'>;

export function skipInstructions(storage?:InstructionsStorage):boolean{
  try{return storage?.getItem(SKIP_INSTRUCTIONS_KEY)==='true';}
  catch{return false;}
}

export function saveSkipInstructions(skip:boolean,storage?:InstructionsStorage):boolean{
  try{
    if(!storage)return false;
    storage.setItem(SKIP_INSTRUCTIONS_KEY,String(skip));
    return true;
  }catch{return false;}
}

/** Keep the quick-start instructions separate from the full game rules. */
export function instructionsMarkup(fullRules:string):string{
  return `<dialog class="game-dialog" id="instructions-dialog" aria-labelledby="instructions-title">
    <header class="instructions-header">
      <h2 id="instructions-title">HOW TO PLAY</h2>
      <p>Guess words, score runs and stay at the crease!</p>
    </header>
    <div class="instructions-body" tabindex="0" role="region" aria-label="How to play instructions">
      <section class="instructions-section">
        <h3>BOWLING LENGTH</h3>
        <div class="instructions-lengths">
          ${[4,5,6].map(n=>`<div><strong>${n}</strong><span>${bowlingLengthLabel(n as 4|5|6).toUpperCase()}</span></div>`).join('')}
        </div>
        <p>Each new over can have a four, five or six-letter word.</p>
      </section>
      <section class="instructions-section">
        <h3>SIX BALLS PER OVER</h3>
        <div class="instructions-balls" role="img" aria-label="Example: two dot balls, word solved on ball three, three balls remaining.">
          ${Array.from({length:BALLS_PER_OVER},(_,i)=>`<div class="ball-slot${i===3?' ball-word-start':''}"><strong class="ball ball-${i<2?'dot':i===2?'boundary':i===3?'next':'pending'}">${i===2?'6':''}</strong></div>`).join('')}
        </div>
        <div class="instructions-example"><span>WORD SOLVED</span><span aria-hidden="true">→</span><span>NEW WORD · 3 BALLS LEFT</span></div>
        <p>Each valid guess uses one ball. Solve a word early and another begins immediately. Unfinished words return in later overs bowled at the same length.</p>
      </section>
      <section class="instructions-section">
        <h3>SCORING RUNS</h3>
        <ul class="instructions-legend">
          <li><span class="exact" aria-hidden="true">A<small>✓</small></span>Right letter, right place</li>
          <li><span class="present" aria-hidden="true">B<small>↔</small></span>Right letter, wrong place</li>
          <li><span class="absent" aria-hidden="true">C<small>•</small></span>Letter not in the word</li>
          <li><span class="exact new-exact" aria-hidden="true">D<small>✓</small></span>Gold outline: new with this guess</li>
        </ul>
        <p>New correct positions earn runs. Quick solves can score fours and sixes.</p>
      </section>
      <section class="instructions-section">
        <h3>DON'T LOSE YOUR WICKET!</h3>
        <div class="instructions-appeal" role="img" aria-label="Example: three of six HOWZAT letters revealed">
          ${[...HOWZAT].map((letter,i)=>`<span class="${i<3?'example-appeal':''}">${letter}</span>`).join('')}
        </div>
        <p>Guesses with no new discoveries add HOWZAT letters, but your first at each new word is free. Solving words early can remove them. Spell HOWZAT and you're out!</p>
      </section>
      <details class="instructions-details"><summary>Full rules &amp; bowler effects</summary><p>${fullRules}</p></details>
    </div>
    <footer class="instructions-footer">
      <button id="instructions-continue" type="button">LET'S BAT!</button>
      <label><input id="instructions-skip" type="checkbox"> Don't show this again</label>
    </footer>
  </dialog>`;
}
