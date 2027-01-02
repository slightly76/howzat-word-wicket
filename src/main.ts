/// <reference types="vite/client" />
import { PLAYS, PLAY_KINDS } from './pitch/plays';
import { BOWLER_SIZE, COMMENTATOR_SIZE, mountBowler } from './pitch/portraits';
import { mountTitle } from './pitch/title';
import { offerHomeScreen, saveForOffline } from './offline/install';
import { UmpireView } from './pitch/UmpireView';
import { bowl, nextOver, nextWord, currentWordDeliveries, startMatch, nextBowler, HOWZAT, recoveryForBall, buyPartnerHint, partnerHintUnavailable, PARTNER_HINT_COST, type Delivery, type Innings, type Over } from './game/over';
import { BALLS_PER_OVER, bowlingLengthLabel, pickBowlingLength, pickAnswer, letterMarks, type Mark } from './game/words';
import { setPlateValue, setAppealPlates, isDismissalWarning, popBall, flyRuns, clearRunFlight, setScoreboardAnimationSpeed } from './ui/scoreboard';
import { ballScorecard, overRuns } from './ui/ballScorecard';
import { guessHistoryRows } from './ui/guessHistory';
import { fieldForOver, fieldPreview, FIELD_HELP } from './ui/fieldSettings';
import { createShotOverlay, shotEmphasis } from './ui/shotOverlay';
import { BOWLER_RULES, BOWLING_STYLES, type BowlingStyle } from './game/bowling';
import { bowlerIcon, BOWLER_INTRO_MS } from './ui/bowlerPresentation';
import { MATCH_FORMATS, OPEN_FORMATS, type MatchMode } from './game/match';
import { currentStreak, dailyBall, dailyDate, dailyNumber, dailyPlan, loadDaily, loadDailyLog, recordDaily, saveDaily, saveDailyLog, shareText, startDaily, type DailyGame, type DailyResult } from './game/daily';
import { inningsSummary, strikeRate, oversFaced, updatePersonalBest, type InningsSummary, loadRecords, saveRecords, recordStorageKey, RECORDS_KEY, type RecordBook } from './game/statistics';
import { saveInnings, loadInnings } from './game/savedInnings';
import { Commentator, typeLine } from './ui/commentator';
import { createLinePicker, deliveryReport, overReport, partnerReport, rejectedReport, waitingReport, welcomeReport, type Commentary, type Report } from './ui/commentary';
import { logoMarkup } from './ui/logo';
import { instructionsMarkup, skipInstructions, saveSkipInstructions } from './ui/instructions';
import { loadSettings, saveSettings, matchRules, enabledBowlers, rulesKey, rulesLabel, allMatchRules, animationMultiplier, animationsAllowed, CLASSIC_RULES, FULL_RULES, ANIMATION_SPEEDS, WORD_LAYOUTS, wordLayout, type WordLayout, type GameSettings, type AnimationSpeed, type MatchRules } from './game/settings';
import { Sounds, resultCue } from './ui/sound';
import './style.css';
import './pitch/layout.css';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
<h1 class="visually-hidden">Howzat! Word Wicket</h1>
<div class="scorehead"><div class="word-heading-group"><button id="bowler-badge" type="button" aria-expanded="false" aria-controls="bowler-help"></button><span id="bowler-name"></span><h2 id="word-over-heading">WORD OVER</h2></div><div id="guesses"><span id="word-number"></span><span id="match-status" hidden role="status"></span><span id="recovery-count"></span><span id="next-bowler"></span></div></div>
<div id="stage">
  <canvas id="pitch" aria-hidden="true"></canvas>
  <section class="ground-board" aria-label="Cricket scoreboard">
    <div class="board-runs"><span>Runs</span><strong id="score">000</strong></div>
    <div class="board-overs"><span>Overs<span id="overs-limit"></span></span><strong id="over-number">0.0</strong></div>
    <div class="board-over"><span>This over</span><strong id="over-runs">0</strong></div>
    <div class="appeal" id="appeal" aria-label="HOWZAT: no letters revealed"></div>
  </section>
  <canvas id="field-map" width="60" height="54" aria-hidden="true"></canvas>
  <canvas id="air" aria-hidden="true"></canvas>
  <div id="shot-caption" aria-hidden="true"></div>
  <div id="partner-bubble" aria-hidden="true" hidden></div>
  <button id="bowler-intro" class="bowler-intro" type="button" hidden aria-label="Skip bowler introduction"></button>
</div>
<section id="words" aria-label="Current over">
  <div id="resumed-row" hidden><button id="prior-toggle" type="button" aria-controls="prior-panel" aria-expanded="false">Earlier guesses</button></div>
  <div id="deliveries" role="list" aria-label="Over guess history"></div>
  <section id="prior-panel" role="region" aria-label="Earlier guesses for this word" hidden>
    <div class="prior-head"><strong>Earlier guesses · same word</strong><button id="prior-close" type="button" aria-label="Close earlier guesses">Close</button></div>
    <div id="prior-list" tabindex="0"></div>
  </section>
  <div id="bowler-help" role="region" aria-label="Bowling and fielding information" hidden><strong id="bowling-help-title"></strong><p id="bowling-help-rule"></p><strong id="field-help-title"></strong><p id="field-help-rule"></p><small>Your first guess at each new word never adds HOWZAT letters. Field settings change the animation, not the scoring rules.</small></div>
</section>
<div class="commentary"><canvas id="commentator-portrait" width="${COMMENTATOR_SIZE.width}" height="${COMMENTATOR_SIZE.height}" aria-hidden="true"></canvas><div class="commentary-copy"><div role="status" aria-live="polite" aria-atomic="true"><p id="message"></p><p id="commentary-spoken" class="visually-hidden"></p></div><p id="commentary-line" aria-hidden="true"></p></div></div>
<div id="control-dock"><div id="controls-area">
<div id="keyboard" aria-label="On-screen keyboard"></div>
<button id="continue" type="button" hidden></button>
</div>
<div id="utility">
<button id="instructions-button" type="button" aria-haspopup="dialog">How to play</button>
<button id="mode-button" type="button" aria-haspopup="dialog">Match format</button>
<button id="records-button" type="button" aria-haspopup="dialog">Records</button>
<button id="settings-button" type="button" aria-haspopup="dialog">Settings</button>
</div></div>
${instructionsMarkup("Each over is short (4 letters), good length (5 letters), or full (6 letters). Every over lasts six balls unless dismissed: one valid guess per ball. Solve early and a new word of the same length appears immediately; the ball count, score and HOWZAT letters carry over. Previous guesses remain on the scorecard until the next over; active letter clues reset for each new word. Discover a new letter to avoid an appeal; a new correct position scores one run, up to four. Solve a word in 1\u20133 valid guesses for six runs or 4\u20135 guesses for four. Four-letter words allow one more: 1\u20134 for six and 5\u20136 for four. These guesses count across overs. After that, solving scores only newly correct positions (up to four), with no appeal. HOWZAT recovery is separate: solving on actual over balls 1\u20136 removes up to 6, 4, 3, 2, 1 or 0 letters respectively. On the sixth ball the over ends. An unsolved word and all its clues return in later overs bowled at the same length; use Earlier guesses to revisit its prior guesses. Previously scored positions cannot earn runs again. An incorrect valid guess with no new discoveries adds one HOWZAT letter, except your first guess at each new word, which is always safe. Complete HOWZAT and you're out. The ball-by-ball scorecard shows runs, \u2022 for a dot ball, ! for an appeal, !! for two letters added and W for dismissal. Invalid words do not count. After three valid guesses at the same word, Ask Partner reveals one unknown position for one HOWZAT letter. Once per word, including resumed words; it uses no ball and scores no runs, and cannot dismiss you. Today's Match is two overs with the same words for everyone, once a day. Or choose 10 Overs, Twenty20 or Test Match. Limited matches finish after 10 or 20 completed overs if you are not dismissed first; Test Match continues until you are out. Bowlers alternate in pairs, with each bowling 2\u20133 overs in 10 Overs, 3\u20134 in Twenty20, or 5\u20136 in Test Match before a change of attack. Their styles are independent of word length. Fast doubles position runs (max four) and missed discoveries cost two HOWZAT letters. Swing doubles runs for previously misplaced occurrences moved into a new right spot (max four). Spin adds an appeal on every second consecutive safe dot ball. A score, appeal or solve resets spin pressure. Bowler rules last the whole over, even when a word changes, and never change quick-solve boundaries or recovery. Tap the bowler icon for details of both the bowling style and field setting. Open Settings to choose Classic or customise bowling styles, field changes and animation speed. Rule changes apply to your next innings.")}
<dialog class="game-dialog" id="partner-picker" aria-labelledby="partner-title">
  <h2 id="partner-title">ASK PARTNER</h2>
  <p>Meet your batting partner halfway for a clue. Reveal one letter in its correct position for one HOWZAT letter. No ball, no runs.</p>
  <p id="partner-note" role="status" class="summary-note"></p>
  <div class="summary-actions"><button type="button" id="partner-cancel">Cancel</button><button type="button" id="partner-confirm">Take clue (+${PARTNER_HINT_COST})</button></div>
</dialog>
<dialog id="format-picker" aria-labelledby="format-title">
  <div class="match-hero"><canvas id="title-art" aria-hidden="true"></canvas>${logoMarkup()}</div>
  <div class="match-menu">
  <h2 id="format-title" class="visually-hidden">Choose your match</h2>
  <button id="format-resume" type="button" hidden><strong>RESUME INNINGS</strong><span id="format-resume-detail"></span></button>
  <button id="format-daily" type="button"><strong>TODAY'S MATCH</strong><span id="format-daily-detail"></span></button>
  <p id="format-note"></p>
  <div class="format-options">
    <button data-mode="ten" type="button"><strong>10 OVERS</strong><span>60 balls · Quick innings</span></button>
    <button data-mode="twenty" type="button"><strong>TWENTY20</strong><span>120 balls · Longer innings</span></button>
    <button data-mode="test" type="button"><strong>TEST MATCH</strong><span>Bat until you're out</span></button>
  </div>
  <div class="match-install"><button id="install-button" type="button" aria-expanded="false" aria-controls="install-hint" hidden>＋ Add to home screen</button>
  <p id="install-hint" role="status" hidden>In Safari, tap the Share button, then <strong>Add to Home Screen</strong>. The home-screen game keeps its own records and saved innings, separate from the ones here.</p></div>
  <div class="match-links"><button id="format-instructions" type="button">How to play</button><button id="format-records" type="button">Records</button><button id="format-settings" type="button">Settings</button><button id="format-cancel" type="button">Back</button></div>
  </div>
</dialog>
<dialog class="game-dialog" id="summary-picker" aria-labelledby="summary-title">
  <h2 id="summary-title"></h2>
  <div id="summary-mode" class="summary-mode"></div>
  <div class="summary-score"><span>RUNS</span><strong id="summary-runs">0</strong><span id="summary-result"></span></div>
  <p id="summary-best" class="summary-best"></p>
  <dl class="summary-stats">
    <div><dt>Overs</dt><dd id="summary-overs"></dd></div>
    <div><dt>Balls faced</dt><dd id="summary-balls"></dd></div>
    <div><dt>Strike rate</dt><dd id="summary-rate"></dd></div>
    <div><dt>Fours</dt><dd id="summary-fours"></dd></div>
    <div><dt>Sixes</dt><dd id="summary-sixes"></dd></div>
    <div><dt>Words solved</dt><dd id="summary-words"></dd></div>
  </dl>
  <p class="summary-note" id="summary-note" role="status"></p>
  <div class="summary-actions"><button id="summary-share" type="button">Share result</button><button id="summary-replay" type="button">Play again</button><button id="summary-format" type="button">Change format</button></div>
  <div class="dialog-links"><button id="summary-records" type="button">Personal bests</button><button id="summary-close" type="button">View scorecard</button></div>
</dialog>
<dialog class="game-dialog" id="records-picker" aria-labelledby="records-title">
  <h2 id="records-title">PERSONAL BESTS</h2>
  <p id="records-note" class="summary-note"></p>
  <label class="record-select-label" for="records-rules">Ruleset</label><select id="records-rules"></select>
  <div id="records-list"></div>
  <div class="dialog-links"><button id="records-close" type="button">Close</button></div>
</dialog>
<dialog class="game-dialog" id="settings-picker" aria-labelledby="settings-title">
  <h2 id="settings-title">GAME SETTINGS</h2>
  <div class="settings-presets">
    <button type="button" id="settings-classic">Classic</button>
    <button type="button" id="settings-full">Full cricket</button>
  </div>
  <fieldset class="settings-section"><legend>BOWLING ATTACK</legend>
    <div class="settings-row"><span class="settings-icon">${bowlerIcon('medium')}</span><span class="settings-copy"><strong>Medium</strong><small>Standard scoring rules</small></span><span class="settings-always">Always on</span></div>
    ${(['fast','swing','spin'] as const).map(style=>`<label class="settings-row"><span class="settings-icon">${bowlerIcon(style)}</span><span class="settings-copy"><strong style="color:${BOWLER_RULES[style].colour}">${BOWLER_RULES[style].name}</strong><small>${({fast:'Double runs and greater risk',swing:'Bonus for repositioned letters',spin:'Pressure from consecutive dot balls'})[style]}</small></span><input type="checkbox" role="switch" id="settings-${style}" class="settings-switch" /></label>`).join('')}
  </fieldset>
  <fieldset class="settings-section"><legend>FIELDING</legend>
    <label class="settings-row"><span class="settings-copy"><strong>Changing field settings</strong><small id="settings-field-detail"></small></span><input type="checkbox" role="switch" id="settings-fields" class="settings-switch" /></label>
  </fieldset>
  <fieldset class="settings-section"><legend>ANIMATION SPEED</legend>
    <div class="settings-speed">${ANIMATION_SPEEDS.map(speed=>`<label><input type="radio" name="animation-speed" value="${speed}"><span>${speed[0].toUpperCase()+speed.slice(1)}</span></label>`).join('')}</div>
  </fieldset>
  <fieldset class="settings-section"><legend>WORDS DURING A SHOT</legend>
    <div class="settings-speed settings-words">${WORD_LAYOUTS.filter(layout=>layout!=='auto').map(layout=>`<label data-layout="${layout}"><input type="radio" name="word-layout" value="${layout}"><span>${({beside:'Beside',dim:'Dim',hide:'Hide',stay:'Stay'})[layout]}</span></label>`).join('')}</div>
  </fieldset>
  <fieldset class="settings-section"><legend>SOUND</legend>
    <label class="settings-row"><span class="settings-copy"><strong>Bat and crowd sounds</strong><small>Plays a sample when switched on</small></span><input type="checkbox" role="switch" id="settings-sound" class="settings-switch" /></label>
  </fieldset>
  <p class="summary-note" id="settings-note" role="status">Gameplay changes take effect next innings. Other changes apply when saved.</p>
  <div class="summary-actions"><button id="settings-save" type="button">Save &amp; close</button><button id="settings-cancel" type="button">Cancel</button></div>
  <div class="dialog-links"><a href="./dictionary-notices.txt" target="_blank" rel="noopener">Dictionary credits</a></div>
</dialog>`;

const canvas=(id:string)=>document.getElementById(id) as HTMLCanvasElement;
const stadium=new UmpireView(canvas('pitch'),canvas('air'),canvas('field-map'),(caption,final)=>{
  // The decision belongs to the current visual, not the innings state.
  if(app.dataset.shot===undefined)return;
  el('shot-caption').textContent=caption;
  if(final){releaseBoard();shotOverlay.result();}
},cue=>sounds.play(cue),()=>{
  // A ramped six clatters into the scoreboard.
  document.querySelector('.ground-board')?.animate?.([0,-5,4,-3,2,0].map(x=>({transform:`translateX(${x}px) rotate(${x*.12}deg)`})),{duration:380});
});
mountTitle(canvas('title-art'));
const sounds=new Sounds();
const recordStorage=(()=>{try{return window.localStorage;}catch{return undefined;}})();
let settings=loadSettings(recordStorage);
let activeRules=matchRules(settings);
let draftSettings={...settings};
sounds.enabled=settings.sound;
let settingsPersisted=true;
const played = new Set<string>();
/** Set while today's match is on the board. */
let daily:Omit<DailyGame,'innings'>|undefined;
let dailyLog=loadDailyLog(recordStorage);
let innings = startMatch(pickAnswer(pickBowlingLength(),played),'test',Math.random,'medium',enabledBowlers(activeRules));
let fieldSetting=fieldForOver(0,activeRules.changingFields);
function applyAnimationSettings(){
  document.documentElement.dataset.animation=animationsAllowed(settings.animation)?settings.animation:'off';
  setScoreboardAnimationSpeed(settings.animation);
}
applyAnimationSettings();
/** The four choices only differ on a wide screen, where there is room beside. */
// Side by side only suits a window clearly wider than it is tall: any squarer
// and the players at the edges of the pitch are cut off.
const wideScreen=window.matchMedia?.('(min-aspect-ratio:13/10) and (min-width:560px)');
function applyWordLayout(){
  app.dataset.words=wordLayout(settings.words,!!wideScreen?.matches);
  app.dataset.wide=String(!!wideScreen?.matches);
}
applyWordLayout();
wideScreen?.addEventListener?.('change',()=>{applyWordLayout();renderSettings();});
let input = '';
let last: Delivery | undefined;
const pickLine=createLinePicker();
/** Add the commentator's spoken line to a factual report. */
function announce({situation,...report}:Report):Commentary{
  return {line:pickLine(situation),...report};
}
let feedback = announce(overReport(innings.over.bowlingStyle,fieldSetting,innings.over.wordLength,false,true));
const commentator=new Commentator(document.querySelector<HTMLCanvasElement>('#commentator-portrait')!);
let renderedOver: Over | undefined;
const recordBooks=new Map<string,RecordBook>();
function recordsFor(rules:MatchRules):RecordBook{
  const key=recordStorageKey(rules);
  if(!recordBooks.has(key))recordBooks.set(key,loadRecords(recordStorage,key));
  return recordBooks.get(key)!;
}
let personalBests=recordsFor(activeRules);
let recordsSaved=(()=>{try{if(!recordStorage)return false;recordStorage.getItem(RECORDS_KEY);return true;}catch{return false;}})();
let newPersonalBest=false;
let recordEligible=!import.meta.env.DEV||!new URLSearchParams(location.search).has('preview');
const el = (id:string) => document.getElementById(id)!;
saveForOffline();
offerHomeScreen({button:el('install-button') as HTMLButtonElement,hint:el('install-hint')});
const shotOverlay = createShotOverlay(shot=>{
  app.dataset.shot=shot.emphasis;
  el('shot-caption').textContent=shot.caption;
},()=>{
  delete app.dataset.shot;
  el('shot-caption').textContent='';
  el('partner-bubble').hidden=true;
  releaseBoard();
  revealClues();
  restStadium();
});
/** Between balls the players wait on the pitch, in the current field. */
function restStadium(){
  stadium.rest(fieldSetting,innings.over.bowlingStyle,settings.animation);
}
function togglePriorPanel(open:boolean,restoreFocus=false){
  const panel=el('prior-panel');
  const toggle=el('prior-toggle');
  panel.hidden=!open;
  el('deliveries').inert=open;
  toggle.setAttribute('aria-expanded',String(open));
  if(open)el('prior-close').focus();
  else if(restoreFocus&&!el('resumed-row').hidden)toggle.focus();
}
let introTimer:ReturnType<typeof setTimeout>|undefined;
function hideBowlerIntro(){
  if(introTimer!==undefined)clearTimeout(introTimer);
  introTimer=undefined;el('bowler-intro').hidden=true;
}
function announceBowler(style:BowlingStyle, heading='NOW BOWLING'){
  hideBowlerIntro();
  if(!animationsAllowed(settings.animation))return;
  const intro=el('bowler-intro'), data=BOWLER_RULES[style];
  const duration=Math.round(BOWLER_INTRO_MS*animationMultiplier(settings.animation));
  intro.dataset.style=style;
  intro.style.setProperty('--bowler-intro-duration',`${duration}ms`);
  intro.style.setProperty('--bowler-colour',data.colour);
  intro.innerHTML=`<canvas class="bowler-portrait" width="${BOWLER_SIZE.width}" height="${BOWLER_SIZE.height}" aria-hidden="true"></canvas><span class="bowler-intro-copy"><small>${heading}</small><strong>${data.name.toUpperCase()} BOWLER</strong><span>${data.shortRule}</span><span class="bowler-intro-symbol">${bowlerIcon(style)}</span></span>`;
  intro.hidden=false;
  mountBowler(intro.querySelector('canvas')!,style);
  introTimer=setTimeout(hideBowlerIntro,duration);
}
function toggleBowlerHelp(open:boolean){
  el('bowler-help').hidden=!open;
  el('bowler-badge').setAttribute('aria-expanded',String(open));
}
function renderBowler(){
  const style=innings.over.bowlingStyle, data=BOWLER_RULES[style], badge=el('bowler-badge');
  const pressure=style==='spin'&&innings.over.spinDotStreak===1;
  if(badge.dataset.style!==style||badge.dataset.pressure!==String(pressure)){
    badge.dataset.style=style;badge.dataset.pressure=String(pressure);
    badge.style.setProperty('--bowler-colour',data.colour);
    badge.innerHTML=bowlerIcon(style);
    el('bowler-name').textContent=data.name.toUpperCase()+(pressure?' · 1/2':'');
    el('bowler-name').style.color=data.colour;
  }
  // The field can change even when the same bowling style returns, so keep
  // the help content independent of the cached badge artwork.
  const field=FIELD_HELP[fieldSetting];
  badge.setAttribute('aria-label',`${data.name} bowler${pressure?', one safe dot — next safe dot adds an appeal':''}, ${field.name.toLowerCase()} field. Show bowling and fielding information`);
  el('bowling-help-title').textContent=`${data.name} bowling`;
  el('bowling-help-rule').textContent=data.rule+(pressure?' One safe dot already bowled — next safe dot adds an appeal.':'');
  el('field-help-title').textContent=`${field.name} field`;
  el('field-help-rule').textContent=field.description;
}
const keyDescriptions: Record<Mark,string> = {exact:'correct position found',present:'in word, position not found',absent:'not in word'};
/** While a shot plays, its clues stay face down: a green row would give the
 * result away. They light up, letter by letter, once the players are done. */
let cluesHeld=false;
function revealClues(){
  if(!cluesHeld)return;
  cluesHeld=false;
  const row=el('deliveries').children[innings.over.deliveries.length-1];
  row?.classList.remove('delivery-held');
  row?.classList.add('delivery-revealed');
  renderKeyClues();
  renderHeading();
  renderInput();
  renderControls();
}
function renderKeyClues(){
  if(cluesHeld)return;
  const {over}=innings;
  const marks=new Map(letterMarks(currentWordDeliveries(over)));
  if(over.partnerHint)marks.set(over.partnerHint.letter,'exact');
  for(const button of el('keyboard').querySelectorAll<HTMLButtonElement>('button[data-letter]')){
    const letter=button.dataset.letter!;
    const mark=marks.get(letter);
    button.classList.toggle('key-ruled-out',mark==='absent');
    button.classList.toggle('key-exact',mark==='exact');
    button.classList.toggle('key-present',mark==='present');
    button.setAttribute('aria-label',mark?`${letter}, ${keyDescriptions[mark]}`:letter);
  }
}
const symbols: Record<Mark,string> = {exact:'✓',present:'↔',absent:'•'};
/** The row for the next ball is where the guess is typed. There is none
 * between overs or once the innings has finished. */
function activeRow():HTMLElement|null{
  return el('deliveries').querySelector<HTMLElement>('.delivery-empty');
}
/** Only needed if the viewport is too short to show all six reserved rows. */
function keepRowInView(index:number){
  const history=el('deliveries');
  const row=history.children[Math.max(0,index)] as HTMLElement|undefined;
  if(!row)return;
  if(row.offsetTop+row.offsetHeight>history.scrollTop+history.clientHeight){
    history.scrollTop=row.offsetTop+row.offsetHeight-history.clientHeight;
  }else if(row.offsetTop<history.scrollTop)history.scrollTop=row.offsetTop;
}
function renderInput(){
  const row=activeRow();
  if(!row)return;
  const {over}=innings;
  row.querySelectorAll<HTMLElement>('.letter').forEach((cell,i)=>{
    const letter=input[i],known=!letter&&!cluesHeld&&over.exactPositions[i];
    cell.textContent=letter??(known?over.answer[i]:'');
    cell.classList.toggle('empty',!letter);
    cell.classList.toggle('known',known);
    cell.classList.toggle('partner-known',known&&over.partnerHint?.position===i);
    cell.classList.toggle('typed',!!letter);
    cell.classList.toggle('next-letter',i===input.length);
  });
  row.setAttribute('aria-label',`Ball ${over.deliveries.length+1}, word ${over.wordNumber}, current guess: ${input||'empty'}`);
  // The player may have scrolled back to earlier balls before typing.
  if(input)keepRowInView(over.deliveries.length);
}
/** The scoreboard, the balls and the commentator wait for the umpire: they must
 * not give away a result that the shot animation has yet to show. */
let boardHeld=false;
function releaseBoard(){
  if(!boardHeld)return;
  boardHeld=false;
  renderBoard();
  renderResults();
  speak(feedback,true);
}
/** The ball beside each guess: what it was worth, or still to come. */
function renderResults(){
  const {deliveries}=innings.over, balls=ballScorecard(deliveries,innings.status);
  el('deliveries').querySelectorAll<HTMLElement>('.row-result').forEach((cell,i)=>{
    const waiting=boardHeld&&i===deliveries.length-1;
    const ball=waiting?{kind:'next',symbol:'',description:'Waiting for the umpire'} as const
      :boardHeld&&balls[i].kind==='next'?{...balls[i],kind:'pending'} as const:balls[i];
    cell.className=`row-result ball ball-${ball.kind}`;
    cell.textContent=['next','pending','unbowled','dot'].includes(ball.kind)?'':ball.symbol;
    cell.setAttribute('aria-label',ball.description);
  });
}
function renderBoard(){
  if(boardHeld)return;
  const {over}=innings;
  const penalty=over.bowlingStyle==='fast'?2:1;
  setPlateValue(el('score'),String(innings.score).padStart(3,'0'),String(innings.score));
  setPlateValue(el('over-number'),oversFaced(innings.stats.balls));
  setPlateValue(el('over-runs'),String(overRuns(over.deliveries)));
  setAppealPlates(el('appeal'),HOWZAT,innings.appeals,penalty);
  const matchStatus=innings.status==='out'?'All out':innings.status==='complete'?'Innings complete':innings.status==='between-overs'?'Over complete':isDismissalWarning(innings.appeals,HOWZAT.length,penalty)?'One appeal left':'';
  el('match-status').textContent=matchStatus;
  el('match-status').hidden=!matchStatus;
  el('word-number').hidden=!!matchStatus;
}
/** Show a comment, typing out its spoken line whenever that is new. */
function speak(commentary:Commentary,replay=false){
  el('message').textContent=commentary.facts;
  // Screen readers get the whole line at once, not letter by letter.
  if(replay||el('commentary-spoken').textContent!==commentary.line){
    el('commentary-spoken').textContent=commentary.line;
    typeLine(el('commentary-line'),commentary.line,settings.animation);
  }
  app.querySelector<HTMLElement>('.commentary')!.dataset.tone=commentary.tone;
  commentator.show(commentary.line,commentary.mood,replay,settings.animation);
}
function renderHeading(){
  // A new word in the heading would show that the last guess solved it.
  if(cluesHeld)return;
  const {over}=innings,recovery=recoveryForBall(over.deliveries.length+1);
  el('recovery-count').textContent=innings.status==='playing'?(recovery>0?'Recover up to '+recovery:'No recovery'):'';
  const attempts=currentWordDeliveries(over).length;
  el('word-number').textContent=innings.status==='playing'
    ?`Word ${over.wordNumber} · Guess ${attempts+1}`
    :`Word ${over.wordNumber} · ${attempts} guess${attempts===1?'':'es'}`;
}
function render(commentary = feedback, replay=false) {
  renderBoard();
  const {over}=innings;
  renderBowler();
  app.style.setProperty('--word-length', String(over.wordLength));
  el('word-over-heading').textContent=`${bowlingLengthLabel(over.wordLength).toUpperCase()} · ${over.wordLength} LETTERS`;
  const format=MATCH_FORMATS[innings.mode];
  el('overs-limit').textContent=format.maxOvers===null?'':` / ${format.maxOvers}`;
  el('mode-button').textContent=format.name;
  const upcoming=nextBowler(innings), upcomingLabel=el('next-bowler');
  upcomingLabel.textContent=upcoming?`Next: ${BOWLER_RULES[upcoming.style].name}${upcoming.change?' ↻':''}`:'';
  upcomingLabel.style.color=upcoming?BOWLER_RULES[upcoming.style].colour:'';
  upcomingLabel.title=upcoming?.change?'Change of attack next over':'Next bowler';
  renderHeading();
  if(renderedOver!==over){
    renderedOver=over;
    const earlier=over.priorDeliveries;
    const resumed=earlier.length>0;
    el('resumed-row').hidden=!resumed;
    el('prior-toggle').textContent=`Earlier (${earlier.length}) ›`;
    el('prior-toggle').setAttribute('aria-label',`Earlier guesses at this word: ${earlier.length}`);
    if(!resumed)togglePriorPanel(false);
    const panel=el('prior-list');
    panel.replaceChildren();
    earlier.forEach((d,i)=>{
      const row=document.createElement('div');row.className='prior-row';
      const number=document.createElement('span');number.textContent=String(i+1);row.append(number);
      d.marks.forEach((mark,j)=>{
        const cell=document.createElement('span');cell.className='letter '+mark;
        cell.textContent=d.word[j];cell.setAttribute('aria-label',d.word[j]+': '+mark);row.append(cell);
      });
      panel.append(row);
    });
    const historyRows=guessHistoryRows(over,innings.status);
    renderKeyClues();
    el('deliveries').replaceChildren();
    historyRows.forEach(({delivery:d,ball,kind,startsWord,wordNumber})=>{
      const row=document.createElement('div');
      row.className='delivery delivery-'+kind+(startsWord?' delivery-word-start':'')+(cluesHeld&&ball===over.deliveries.length?' delivery-held':'');
      row.setAttribute('role','listitem');
      row.setAttribute('aria-label',wordNumber===undefined?`Ball ${ball}, ${kind==='pending'?'yet to be bowled':'not bowled'}`:`Ball ${ball}, word ${wordNumber}${kind==='solved'?', solved':kind==='completed'?', completed word':kind==='empty'?', next guess':''}`);
      const label=document.createElement('span');label.className='ballnum';label.textContent=String(ball);row.append(label);
      for(let j=0;j<over.wordLength;j++){
        const cell=document.createElement('span');cell.className='letter'+(d?' '+d.marks[j]:' empty');
        cell.textContent=d?d.word[j]:'';
        if(d){
          const fresh=d.newExactPositions[j];
          const freshPresent=d.newPresentPositions[j];
          cell.style.setProperty('--letter',String(j));
          if(fresh)cell.classList.add('new-exact');
          if(freshPresent)cell.classList.add('new-present');
          cell.setAttribute('aria-label',d.word[j]+': '+(fresh?'new correct position':freshPresent?'new misplaced letter':d.marks[j]==='exact'?'previously correct position':d.marks[j]==='present'?'known misplaced letter':'not present'));
          const mark=document.createElement('small');mark.textContent=symbols[d.marks[j]];mark.setAttribute('aria-hidden','true');cell.append(mark);
        }
        row.append(cell);
      }
      const result=document.createElement('span');result.className='row-result';result.setAttribute('role','img');row.append(result);
      el('deliveries').append(row);
    });
    renderResults();
    keepRowInView(innings.status==='playing'?over.deliveries.length:over.deliveries.length-1);
  }
  renderInput();
  speak(commentary,replay);
  const hintReason=partnerHintUnavailable(innings);
  const hintButton=el('partner-button') as HTMLButtonElement;
  hintButton.classList.toggle('partner-unavailable',Boolean(hintReason));
  hintButton.setAttribute('aria-label',hintReason?`Ask Partner. ${hintReason}`:'Ask Partner. Reveal a letter for one HOWZAT letter.');
  renderControls();
}
/** Offering the result while the ball is in the air would say who won it. */
function renderControls(){
  const playing=innings.status==='playing';
  el('controls-area').dataset.playing=String(playing||cluesHeld);
  el('keyboard').inert=!playing;
  const button=el('continue') as HTMLButtonElement;
  button.hidden=playing||cluesHeld;
  button.textContent=innings.status==='out'||innings.status==='complete'?'View result': 'Next over';
}
function clearGuessError(){
  const row=activeRow();
  row?.classList.remove('entry-rejected');
  row?.removeAttribute('aria-invalid');
}
function rejectGuess(error:string){
  render(announce(rejectedReport(error,input.length<innings.over.wordLength)),true);
  const row=activeRow();
  if(!row)return;
  // Restart the animation even if the same invalid word is submitted again.
  row.classList.remove('entry-rejected');
  void row.offsetWidth;
  row.classList.add('entry-rejected');
  row.setAttribute('aria-invalid','true');
}
/** A tap on the pitch, or any key after the last ball, ends the shot early. */
function skipShot(){
  if(app.dataset.shot===undefined||anyDialogOpen())return;
  sounds.hush();shotOverlay.finish();
}
function key(value:string){
  if(innings.status!=='playing')skipShot();
  if(innings.status!=='playing'||anyDialogOpen())return;
  togglePriorPanel(false);hideBowlerIntro();toggleBowlerHelp(false);
  if(value==='Enter'){
    const result=bowl(innings,input);
    if(result.error){shotOverlay.cancel();rejectGuess(result.error);return;}
    shotOverlay.cancel();clearGuessError();
    innings=result.innings;last=result.delivery;input='';
    if(last)feedback=announce(deliveryReport(innings,last));
    const summary=inningsSummary(innings);
    if(daily&&last)daily={...daily,balls:[...daily.balls,dailyBall(last,innings.status==='out')]};
    if(summary&&daily){
      const recorded=recordDaily(dailyLog,{...daily,summary});
      dailyLog=recorded.log;newPersonalBest=recorded.newBest;
      saveDailyLog(dailyLog,recordStorage);
    }else if(summary&&recordEligible){
      const result=updatePersonalBest(personalBests,summary);
      personalBests=result.book;newPersonalBest=result.newBest;
      if(newPersonalBest){
        const key=recordStorageKey(activeRules);
        recordBooks.set(key,personalBests);
        recordsSaved=saveRecords(personalBests,recordStorage,key);
      }
    }
    const replacement=innings.status==='between-words';
    if(replacement){
      const {wordLength,answer}=innings.over;
      innings=nextWord(innings,daily
        ?dailyPlan(daily.date).overs[innings.completedOvers].words[innings.over.wordNumber]
        :pickAnswer(wordLength,played,Math.random,answer));
    }
    storeInnings();
    sounds.hush();
    boardHeld=cluesHeld=stadium.canPlay(settings.animation);
    render(boardHeld&&last?announce(waitingReport(last.word,innings.over.bowlingStyle)):feedback,true);
    // The most recent submitted ball stays in the history even after a solve.
    const resultCell=el('deliveries').querySelector<HTMLElement>(`.delivery:nth-child(${innings.over.deliveries.length}) .row-result`);
    if(last){
      const delivery=last;
      const finishedInnings=innings;
      const animateRuns=()=>{
        if(innings!==finishedInnings)return;
        if(summary){if(!anyDialogOpen())showSummary();return;}
        popBall(resultCell);
        if(resultCell)flyRuns(resultCell,el('score'),delivery.runs,delivery.outcome==='four'||delivery.outcome==='six');
      };
      const style=innings.over.bowlingStyle;
      const out=innings.status==='out';
      const duration=stadium.playShot(delivery,out,style,fieldSetting,settings.animation);
      if(duration){
        clearRunFlight();
        shotOverlay.show({caption:'',duration,hold:150,emphasis:shotEmphasis(delivery,out)},animateRuns,true);
      }else{
        const cue=resultCue(delivery,innings.status==='out');
        if(cue)sounds.play(cue);
        releaseBoard();revealClues();animateRuns();
      }
    }
    return;
  }else if(value==='Backspace'){
    if(!input.length)return;
    input=input.slice(0,-1);
  }else if(/^[A-Z]$/.test(value)&&input.length<innings.over.wordLength)input+=value;
  else return;
  shotOverlay.cancel();clearGuessError();
  render();
}
for(const letters of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']){
  const row=document.createElement('div');row.className='keyrow';
  for(const value of [...letters]){
    const b=document.createElement('button');b.type='button';b.textContent=value;b.dataset.letter=value;b.onclick=e=>{key(value);if(e.detail>0)b.blur();};row.append(b);
  }
  el('keyboard').append(row);
}
const actions=document.createElement('div');actions.className='keyrow actions';
for(const [label,value] of [['Delete','Backspace'],['Ask Partner','Partner'],['Play shot','Enter']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  if(value==='Partner'){
    b.id='partner-button';b.setAttribute('aria-haspopup','dialog');b.onclick=()=>openPartnerPicker();
  }else b.onclick=e=>{key(value);if(e.detail>0)b.blur();};
  actions.append(b);
}
el('keyboard').append(actions);
const instructionsPicker=()=>el('instructions-dialog') as HTMLDialogElement;
const formatPicker=()=>el('format-picker') as HTMLDialogElement;
const summaryPicker=()=>el('summary-picker') as HTMLDialogElement;
const recordsPicker=()=>el('records-picker') as HTMLDialogElement;
const partnerPicker=()=>el('partner-picker') as HTMLDialogElement;
const settingsPicker=()=>el('settings-picker') as HTMLDialogElement;
function anyDialogOpen(){return instructionsPicker().open||formatPicker().open||summaryPicker().open||recordsPicker().open||partnerPicker().open||settingsPicker().open;}
function openPartnerPicker(){
  if(anyDialogOpen()||innings.status!=='playing')return;
  togglePriorPanel(false);toggleBowlerHelp(false);hideBowlerIntro();
  const reason=partnerHintUnavailable(innings);
  const before=HOWZAT.slice(0,innings.appeals)||'No appeal letters';
  const after=HOWZAT.slice(0,innings.appeals+PARTNER_HINT_COST);
  el('partner-note').textContent=reason??`${before} → ${after}. You can only do this once for this word.`;
  (el('partner-confirm') as HTMLButtonElement).disabled=Boolean(reason);
  partnerPicker().showModal();
}
function takePartnerHint(){
  // Everyone who asks at the same point in the daily match gets the same clue.
  const result=buyPartnerHint(innings,daily?()=>0:Math.random);
  if(!result.hint){
    el('partner-note').textContent=result.error??'No clue available.';
    (el('partner-confirm') as HTMLButtonElement).disabled=true;
    return;
  }
  partnerPicker().close();shotOverlay.cancel();clearRunFlight();clearGuessError();
  innings=result.innings;
  storeInnings();
  feedback=announce(partnerReport(result.hint,PARTNER_HINT_COST));
  const hintedInnings=innings;
  let revealed=false;
  const reveal=()=>{
    if(innings===hintedInnings&&!revealed){
      revealed=true;render(feedback,true);
    }
  };
  // The engine applies the purchase immediately; the visible clue is
  // revealed during the cutaway (or instantly if motion is disabled).
  const bubble=el('partner-bubble');
  bubble.textContent=`${result.hint.letter} in position ${result.hint.position+1}`;
  const duration=stadium.playPartnerHint(innings.over.bowlingStyle,fieldSetting,()=>{
    if(app.dataset.shot!==undefined){bubble.hidden=false;reveal();}
  },settings.animation);
  if(duration)shotOverlay.show({caption:'',duration,emphasis:'ordinary'},reveal);
  else reveal();
}
function showSummary(){
  const summary=inningsSummary(innings);
  if(!summary||anyDialogOpen())return;
  shotOverlay.cancel();clearRunFlight();
  if(daily&&dailyLog.last){showDailyResult(dailyLog.last);return;}
  const best=personalBests[summary.mode];
  renderSummary(summary,MATCH_FORMATS[summary.mode].name+' · '+rulesLabel(activeRules),
    !recordEligible?'Preview innings — not recorded':newPersonalBest?'NEW PERSONAL BEST!':best?`Personal best: ${best.runs} runs`:'');
}
/** Also opened from the match picker once today's match has been played. */
function showDailyResult(result:DailyResult){
  const streak=currentStreak(dailyLog,dailyDate());
  renderSummary(result.summary,`Daily match ${dailyNumber(result.date)}`,
    [newPersonalBest&&daily?'YOUR BEST DAILY YET!':`Best daily: ${dailyLog.best}`,streak>1?`${streak} days in a row`:''].filter(Boolean).join(' · '),result);
}
let sharedResult:DailyResult|undefined;
async function shareResult(){
  if(!sharedResult)return;
  const text=shareText(sharedResult);
  const copied=async()=>{await navigator.clipboard.writeText(text);el('summary-note').textContent='Copied. Paste it anywhere.';};
  try{
    if(typeof navigator.share!=='function'){await copied();return;}
    try{await navigator.share({text});}
    catch(error){
      // Closing the share sheet is not a failure.
      if(!(error instanceof DOMException&&error.name==='AbortError'))await copied();
    }
  }catch{el('summary-note').textContent='Sharing is not available in this browser.';}
}
function renderSummary(summary:InningsSummary,heading:string,best:string,result?:DailyResult){
  sharedResult=result;
  el('summary-title').textContent=result?"TODAY'S MATCH":'INNINGS COMPLETE';
  el('summary-mode').textContent=heading;
  el('summary-runs').textContent=String(summary.runs);
  el('summary-result').textContent=summary.result==='not-out'?'NOT OUT':'ALL OUT';
  el('summary-overs').textContent=oversFaced(summary.balls);
  el('summary-balls').textContent=String(summary.balls);
  el('summary-rate').textContent=strikeRate(summary.runs,summary.balls).toFixed(1);
  el('summary-fours').textContent=String(summary.fours);
  el('summary-sixes').textContent=String(summary.sixes);
  el('summary-words').textContent=String(summary.wordsSolved);
  el('summary-best').textContent=best;
  el('summary-note').textContent=result?'A new match arrives at midnight.':'Fours and sixes count solved-word boundaries.';
  el('summary-share').hidden=!result;
  el('summary-replay').hidden=!!result;
  el('summary-format').textContent=result?'Play a longer match':'Change format';
  el('summary-close').textContent=formatPicker().open?'Close':'View scorecard';
  summaryPicker().showModal();
}
function showRecords(){
  if(recordsPicker().open)return;
  el('records-note').textContent=recordsSaved?'Best completed innings saved in this browser.':'Best completed innings in this session; local storage may be unavailable.';
  const select=el('records-rules') as HTMLSelectElement;
  select.replaceChildren();
  const all=allMatchRules();
  for(const rules of [all[15],all[0],...all.slice(1,15)]){
    const option=document.createElement('option');option.value=rulesKey(rules);option.textContent=rulesLabel(rules);select.append(option);
  }
  select.value=rulesKey(activeRules);
  select.onchange=renderRecords;
  renderRecords();
  recordsPicker().showModal();
}
function renderRecords(){
  const selected=(el('records-rules') as HTMLSelectElement).value;
  const rules=allMatchRules().find(r=>rulesKey(r)===selected)??activeRules;
  const book=recordsFor(rules);
  const list=el('records-list');list.replaceChildren();
  const streak=currentStreak(dailyLog,dailyDate());
  list.append(recordRow(MATCH_FORMATS.daily.name,dailyLog.played?dailyLog.best:undefined,
    dailyLog.played?`${dailyLog.played} played · ${streak} day${streak===1?'':'s'} in a row`:'Same words for everyone, every day'));
  for(const mode of OPEN_FORMATS){
    const record=book[mode];
    list.append(recordRow(MATCH_FORMATS[mode].name,record?.runs,record
      ?`${record.balls} balls · ${record.wordsSolved} words · ${record.result==='not-out'?'Not out':'Out'}`:'No completed innings yet'));
  }
}
function recordRow(title:string,runs:number|undefined,note:string):HTMLElement{
  const row=document.createElement('div');row.className='record-row';
  const name=document.createElement('strong');name.textContent=title;
  const score=document.createElement('strong');score.className='record-score';score.textContent=runs===undefined?'—':String(runs);
  const detail=document.createElement('span');detail.className='record-detail';detail.textContent=note;
  row.append(name,score,detail);
  return row;
}
let startupInstructions=false;
function openInstructions(initial=false){
  startupInstructions=initial;
  const dialog=instructionsPicker();
  (el('instructions-skip') as HTMLInputElement).checked=skipInstructions(recordStorage);
  el('instructions-continue').textContent=initial?"LET'S BAT!":formatPicker().open?'CLOSE':'BACK TO THE MATCH';
  dialog.querySelector('details')!.open=false;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.instructions-body')!.scrollTop=0;
}
function closeInstructions(){
  const skip=(el('instructions-skip') as HTMLInputElement).checked;
  saveSkipInstructions(skip,recordStorage);
  instructionsPicker().close();
  if(startupInstructions){
    startupInstructions=false;
  }
}
/** Save after every change, so a refresh or closed tab never loses a match.
 * Development previews must not replace a real innings. */
function storeInnings(){
  if(daily)saveDaily({...daily,innings},recordStorage);
  else if(recordEligible)saveInnings({innings,rules:activeRules,played:[...played]},recordStorage);
}
/** Put a saved innings back on the board. */
function restoreInnings(saved:Innings,rules:MatchRules){
  formatPicker().close();
  mustChooseFormat=false;newPersonalBest=false;recordEligible=true;
  innings=saved;
  activeRules=rules;
  personalBests=recordsFor(activeRules);
  // Between overs, the field on show still belongs to the over just bowled.
  const overIndex=innings.completedOvers-(innings.status==='between-overs'?1:0);
  fieldSetting=fieldForOver(overIndex,activeRules.changingFields);
  last=innings.over.deliveries.at(-1);input='';
  feedback=announce(welcomeReport(innings));
  togglePriorPanel(false);shotOverlay.cancel();clearRunFlight();clearGuessError();hideBowlerIntro();toggleBowlerHelp(false);restStadium();render(feedback,true);
}
function resumeInnings(){
  const saved=loadInnings(recordStorage);
  if(!saved)return;
  daily=undefined;
  played.clear();
  for(const word of saved.played)played.add(word);
  restoreInnings(saved.innings,saved.rules);
}
/** Start or resume today's match, or show its result once played. */
function playDaily(){
  const date=dailyDate();
  if(dailyLog.last?.date===date){showDailyResult(dailyLog.last);return;}
  // Without storage, today's match may only exist on the board.
  if(daily?.date===date&&inProgress()){formatPicker().close();return;}
  const saved=loadDaily(date,recordStorage);
  if(saved){
    daily={date,balls:saved.balls};
    restoreInnings(saved.innings,matchRules(FULL_RULES));
    return;
  }
  const game=startDaily(date);
  daily={date,balls:game.balls};
  recordEligible=true;
  enterInnings(game.innings,matchRules(FULL_RULES));
}
const inProgress=()=>!mustChooseFormat&&innings.status!=='out'&&innings.status!=='complete';
let mustChooseFormat=true;
function openFormatPicker(initial=false){
  mustChooseFormat=initial;
  // The innings on the board needs no resuming; any other is in storage.
  const replacing=inProgress()&&!daily;
  const resume=replacing?undefined:loadInnings(recordStorage);
  el('format-resume').hidden=!resume;
  if(resume){
    const {mode,score,stats}=resume.innings;
    el('format-resume-detail').textContent=`${MATCH_FORMATS[mode].name} · ${score} run${score===1?'':'s'} · ${oversFaced(stats.balls)} overs · ${rulesLabel(resume.rules)}`;
  }
  el('format-note').textContent=`Longer matches · ${rulesLabel(settings)} rules`
    +(replacing?". A new one replaces your current innings; today's match doesn't.":resume?'. A new one replaces your saved innings.':'');
  const date=dailyDate(),done=dailyLog.last?.date===date?dailyLog.last:undefined;
  const game=daily?.date===date&&inProgress()?innings:loadDaily(date,recordStorage)?.innings;
  el('format-daily-detail').textContent=done?`Played · ${done.summary.runs} run${done.summary.runs===1?'':'s'} · See your result`
    :game?`Carry on · ${game.score} run${game.score===1?'':'s'} · ${oversFaced(game.stats.balls)} overs`
    :'2 overs · Same words for everyone';
  el('format-cancel').hidden=initial;
  if(!formatPicker().open)formatPicker().showModal();
}
function beginMatch(mode:MatchMode,opening?:BowlingStyle){
  daily=undefined;
  recordEligible=opening===undefined;
  played.clear();
  const rules=matchRules(opening?FULL_RULES:settings);
  enterInnings(startMatch(pickAnswer(pickBowlingLength(),played),mode,Math.random,opening,enabledBowlers(rules)),rules);
}
function enterInnings(fresh:Innings,rules:MatchRules){
  if(formatPicker().open)formatPicker().close();
  if(summaryPicker().open)summaryPicker().close();
  if(recordsPicker().open)recordsPicker().close();
  newPersonalBest=false;
  mustChooseFormat=false;
  activeRules=rules;
  personalBests=recordsFor(activeRules);
  innings=fresh;
  fieldSetting=fieldForOver(0,activeRules.changingFields);
  storeInnings();
  last=undefined;input='';
  feedback=announce(overReport(innings.over.bowlingStyle,fieldSetting,innings.over.wordLength,false,true));
  togglePriorPanel(false);shotOverlay.cancel();clearRunFlight();clearGuessError();hideBowlerIntro();toggleBowlerHelp(false);restStadium();render(feedback,true);
  announceBowler(innings.over.bowlingStyle,'OPENING BOWLER');
}
function proceed(){
  if(innings.status==='out'||innings.status==='complete'){showSummary();return;}
  if(innings.status!=='between-overs')return;
  const upcoming=nextBowler(innings);
  const previous=innings.over.answer;
  const planned=daily&&dailyPlan(daily.date).overs[innings.completedOvers];
  innings=nextOver(innings,planned?.length??pickBowlingLength(),l=>planned?.words[0]??pickAnswer(l,played,Math.random,previous));
  fieldSetting=fieldForOver(innings.completedOvers,activeRules.changingFields);
  storeInnings();
  feedback=announce(overReport(innings.over.bowlingStyle,fieldSetting,innings.over.wordLength,innings.over.priorDeliveries.length>0));
  togglePriorPanel(false);shotOverlay.cancel();clearRunFlight();clearGuessError();input='';hideBowlerIntro();toggleBowlerHelp(false);restStadium();render(feedback,true);
  announceBowler(innings.over.bowlingStyle,upcoming?.change?'CHANGE OF ATTACK':'NOW BOWLING');
}
function renderSettings(){
  for(const style of ['fast','swing','spin'] as const)(el('settings-'+style) as HTMLInputElement).checked=draftSettings[style];
  (el('settings-fields') as HTMLInputElement).checked=draftSettings.changingFields;
  el('settings-field-detail').textContent=draftSettings.changingFields?'Balanced, attacking and defensive':'Balanced field only';
  for(const radio of settingsPicker().querySelectorAll<HTMLInputElement>('input[name="animation-speed"]'))radio.checked=radio.value===draftSettings.animation;
  for(const radio of settingsPicker().querySelectorAll<HTMLInputElement>('input[name="word-layout"]'))radio.checked=radio.value===wordLayout(draftSettings.words,!!wideScreen?.matches);
  (el('settings-sound') as HTMLInputElement).checked=draftSettings.sound;
  el('settings-classic').setAttribute('aria-pressed',String(rulesKey(draftSettings)==='0000'));
  el('settings-full').setAttribute('aria-pressed',String(rulesKey(draftSettings)==='1111'));
}
function openSettings(){
  if(settingsPicker().open)return;
  draftSettings={...settings};renderSettings();
  el('settings-note').textContent=settingsPersisted?'Gameplay changes take effect next innings. Other changes apply when saved.':'Settings are only saved for this session (browser storage unavailable). Gameplay changes apply next innings.';
  settingsPicker().showModal();
}
for(const style of ['fast','swing','spin'] as const)(el('settings-'+style) as HTMLInputElement).onchange=e=>{
  draftSettings[style]=(e.target as HTMLInputElement).checked;renderSettings();
};
(el('settings-fields') as HTMLInputElement).onchange=e=>{
  draftSettings.changingFields=(e.target as HTMLInputElement).checked;renderSettings();
};
for(const radio of settingsPicker().querySelectorAll<HTMLInputElement>('input[name="animation-speed"]'))radio.onchange=()=>{
  if(radio.checked)draftSettings.animation=radio.value as AnimationSpeed;
};
for(const radio of settingsPicker().querySelectorAll<HTMLInputElement>('input[name="word-layout"]'))radio.onchange=()=>{
  if(radio.checked)draftSettings.words=radio.value as WordLayout;
};
(el('settings-sound') as HTMLInputElement).onchange=e=>{
  draftSettings.sound=(e.target as HTMLInputElement).checked;
  if(draftSettings.sound)sounds.sample('power');
  else sounds.hush();
};
el('settings-classic').onclick=()=>{draftSettings={...draftSettings,...CLASSIC_RULES};renderSettings();};
el('settings-full').onclick=()=>{draftSettings={...draftSettings,...FULL_RULES,animation:'normal'};renderSettings();};
el('settings-save').onclick=()=>{
  const speedChanged=settings.animation!==draftSettings.animation;
  settings={...draftSettings};settingsPersisted=saveSettings(settings,recordStorage);
  applyAnimationSettings();applyWordLayout();
  sounds.enabled=settings.sound;
  if(!sounds.enabled)sounds.hush();
  settingsPicker().close();
  if(speedChanged){
    stadium.stopAnimation();hideBowlerIntro();clearRunFlight();shotOverlay.finish();
    speak(feedback,true);
    if(settings.animation==='off'){
      document.querySelectorAll('.score-digit,.appeal>span').forEach(node=>node.getAnimations({subtree:true}).forEach(animation=>animation.cancel()));
      document.querySelectorAll('.plate-previous').forEach(node=>node.remove());
    }
  }
  if(formatPicker().open)openFormatPicker(mustChooseFormat);
};
el('settings-button').onclick=openSettings;
el('format-settings').onclick=openSettings;
el('settings-cancel').onclick=()=>settingsPicker().close();
el('partner-confirm').onclick=takePartnerHint;
el('partner-cancel').onclick=()=>partnerPicker().close();
el('instructions-button').onclick=()=>openInstructions();
el('format-instructions').onclick=()=>openInstructions();
el('instructions-continue').onclick=closeInstructions;
instructionsPicker().addEventListener('cancel',e=>{
  if(startupInstructions)e.preventDefault();
});
el('mode-button').onclick=()=>openFormatPicker();
el('records-button').onclick=showRecords;
el('format-records').onclick=showRecords;
el('summary-records').onclick=showRecords;
el('records-close').onclick=()=>recordsPicker().close();
el('summary-close').onclick=()=>summaryPicker().close();
el('summary-share').onclick=()=>void shareResult();
el('summary-replay').onclick=()=>beginMatch(innings.mode);
el('summary-format').onclick=()=>{summaryPicker().close();openFormatPicker(mustChooseFormat);};
el('format-resume').onclick=resumeInnings;
el('format-daily').onclick=playDaily;
el('format-cancel').onclick=()=>formatPicker().close();
formatPicker().addEventListener('cancel',e=>{if(mustChooseFormat)e.preventDefault();});
for(const button of formatPicker().querySelectorAll<HTMLButtonElement>('button[data-mode]')){
  button.onclick=()=>beginMatch(button.dataset.mode as MatchMode);
}
el('bowler-intro').onclick=e=>{e.stopPropagation();hideBowlerIntro();};
el('stage').addEventListener('click',skipShot);
el('bowler-badge').onclick=()=>{hideBowlerIntro();toggleBowlerHelp(el('bowler-help').hidden);};
el('prior-toggle').onclick=()=>{toggleBowlerHelp(false);togglePriorPanel(el('prior-panel').hidden,true);};
el('prior-close').onclick=()=>togglePriorPanel(false,true);
// Phones only allow sound after a tap, and take it away again in the background.
for(const type of ['pointerup','click','keydown'] as const)window.addEventListener(type,()=>sounds.unlock(),true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)sounds.suspend();});
window.addEventListener('keydown', e=>{
  if(anyDialogOpen())return;
  if(e.key==='Escape'&&!el('bowler-help').hidden){e.preventDefault();toggleBowlerHelp(false);return;}
  if(e.key==='Escape'&&!el('bowler-intro').hidden){e.preventDefault();hideBowlerIntro();return;}
  if(e.key==='Escape'&&!el('prior-panel').hidden){e.preventDefault();togglePriorPanel(false,true);return;}
  if(e.target instanceof HTMLElement && e.target.closest('#prior-panel'))return;
  if(e.target instanceof HTMLElement && e.target.closest('#prior-toggle,#bowler-badge,#bowler-intro,#mode-button,#records-button,#instructions-button,#partner-button,#settings-button') && (e.key==='Enter'||e.key===' '))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target instanceof HTMLElement && (e.target.closest('details')||e.target.closest('a')))return;
  if(e.key==='Enter' && innings.status!=='playing'){e.preventDefault();proceed();return;}
  if(e.key==='Enter' && document.activeElement instanceof HTMLButtonElement && !input.length)return;
  if(e.key==='Backspace'||e.key==='Enter'||/^[a-z]$/i.test(e.key)){
    // Closing a dialog returns focus to the button that opened it. Typing moves
    // on to the guess, so the next Enter plays the shot, not that button.
    if(e.key!=='Enter'&&document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
    e.preventDefault();key(e.key.length===1?e.key.toUpperCase():e.key);
  }
});
el('continue').onclick=proceed;
render();
const preview=import.meta.env.DEV?new URLSearchParams(location.search).get('preview'):null;
if(preview==='fast'||preview==='swing'||preview==='spin'||preview==='medium'){
  beginMatch('test',preview);
}else if(!preview){
  openFormatPicker(true);
  if(!skipInstructions(recordStorage))openInstructions(true);
}else{
  // Existing development-only shot previews must remain unobstructed.
  mustChooseFormat=false;
}
// Development-only animation previews: never bowl a ball or change the score.
if(preview&&!BOWLING_STYLES.some(style=>style===preview)){
  const params=new URLSearchParams(location.search);
  const style=BOWLING_STYLES.find(name=>name===params.get('bowler')||preview===`delivery-${name}`)??'medium';
  const field=fieldPreview(preview)??fieldPreview(`field-${params.get('field')}`)??'balanced';
  const delivery=({six:{outcome:'six',runs:6},four:{outcome:'four',runs:4},fielded:{outcome:'runs',runs:3},double:{outcome:'runs',runs:2},
    dot:{outcome:'dot',runs:0},appeal:{outcome:'appeal',runs:0},bowled:{outcome:'appeal',runs:0}} as const)[preview as 'six']??{outcome:'runs',runs:1} as const;
  // Any play by name, such as ?preview=caught-slip or ?preview=six-car.
  const kind=PLAY_KINDS.find(name=>name===preview),sign=kind&&PLAYS[kind].sign,out=sign==='out'||preview==='bowled';
  const duration=stadium.playShot(delivery,out,style,field,'normal',Math.random,kind);
  if(duration)shotOverlay.show({caption:'',duration,hold:150,emphasis:shotEmphasis(delivery,out)},undefined,true);
}
