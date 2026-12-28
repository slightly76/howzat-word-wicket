import Phaser from 'phaser';
import { StadiumScene } from './scenes/StadiumScene';
import { bowl, startOver } from './game/over';
import { BALLS_PER_OVER, solutions, type Mark } from './game/words';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
<header><div class="brand">HOWZAT<span>!</span></div><div class="subtitle">WORD WICKET</div></header>
<div id="stadium" aria-hidden="true"></div>
<section class="scoreboard" aria-label="Over scorecard">
<div class="scorehead"><h1>Practice over</h1><span id="balls"></span></div>
<div id="deliveries" role="list" aria-label="Delivery history"></div>
<div class="legend"><span><b class="exact">✓</b> Right spot</span><span><b class="present">↔</b> Wrong spot</span><span><b class="absent">–</b> Not in word</span></div>
<p id="message" role="status" aria-live="polite"></p>
</section>
<div id="entry" aria-label="Current guess"></div>
<div id="keyboard" aria-label="On-screen keyboard"></div>
<button id="new-over" type="button" hidden>Play another over</button>
<footer>Development build · <a href="./dictionary-notices.txt" target="_blank" rel="noopener">Dictionary credits</a></footer>`;
new Phaser.Game({ type:Phaser.AUTO, parent:'stadium', width:320, height:104, pixelArt:true,
  scale:{ mode:Phaser.Scale.FIT, autoCenter:Phaser.Scale.CENTER_BOTH }, scene:StadiumScene,
  banner:false, audio:{noAudio:true} });

let over = startOver(solutions[Math.floor(Math.random()*solutions.length)]);
let input = '';
const el = (id:string) => document.getElementById(id)!;
const symbols: Record<Mark,string> = {exact:'✓',present:'↔',absent:'–'};
function render(message = '') {
  el('balls').textContent = `${over.deliveries.length} / ${BALLS_PER_OVER} balls`;
  el('deliveries').replaceChildren();
  for(let i=0;i<BALLS_PER_OVER;i++){
    const d = over.deliveries[i], row=document.createElement('div');
    row.className='delivery'; row.setAttribute('role','listitem');
    const label=document.createElement('span');label.className='ballnum';label.textContent=String(i+1);row.append(label);
    for(let j=0;j<6;j++){
      const cell=document.createElement('span');cell.className='letter'+(d?' '+d.marks[j]:' empty');
      cell.textContent=d?d.word[j]:'·';
      if(d){
        cell.setAttribute('aria-label',d.word[j]+': '+d.marks[j]);
        const mark=document.createElement('small');mark.textContent=symbols[d.marks[j]];mark.setAttribute('aria-hidden','true');cell.append(mark);
      }
      row.append(cell);
    }
    el('deliveries').append(row);
  }
  el('entry').textContent = input.padEnd(6,'_').split('').join(' ');
  el('message').textContent = message || (over.status==='won'?'HOWZAT! Word found.':over.status==='lost'?`Over complete. The word was ${over.answer}.`:'Find the six-letter word.');
  el('new-over').hidden=over.status==='playing';
  for(const button of el('keyboard').querySelectorAll('button')) button.disabled=over.status!=='playing';
}
function key(value:string){
  if(over.status!=='playing')return;
  if(value==='Enter'){
    const result=bowl(over,input);
    if(result.error){render(result.error);return;}
    over=result.over;input='';
  }else if(value==='Backspace')input=input.slice(0,-1);
  else if(/^[A-Z]$/.test(value)&&input.length<6)input+=value;
  render();
}
for(const letters of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']){
  const row=document.createElement('div');row.className='keyrow';
  for(const value of [...letters]){
    const b=document.createElement('button');b.type='button';b.textContent=value;b.onclick=()=>key(value);row.append(b);
  }
  el('keyboard').append(row);
}
const actions=document.createElement('div');actions.className='keyrow actions';
for(const [label,value] of [['Delete','Backspace'],['Play ball','Enter']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>key(value);actions.append(b);
}
el('keyboard').append(actions);
window.addEventListener('keydown', e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Enter' && document.activeElement instanceof HTMLButtonElement)return;
  if(e.key==='Backspace'||e.key==='Enter'||/^[a-z]$/i.test(e.key)){
    e.preventDefault();key(e.key.length===1?e.key.toUpperCase():e.key);
  }
});
el('new-over').onclick=()=>{
  const possibilities=solutions.filter(word=>word!==over.answer);
  over=startOver(possibilities[Math.floor(Math.random()*possibilities.length)]);input='';render();
};
render();
