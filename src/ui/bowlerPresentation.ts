import { BOWLER_RULES, type BowlingStyle } from '../game/bowling';

export const BOWLER_INTRO_MS = 2400;

/** Small, original pixel-art symbols; all four use the same stitched ball. */
export function bowlerIcon(style:BowlingStyle):string{
  const colour=BOWLER_RULES[style].colour;
  const trail={
    ordinary:'',
    fast:'<path d="M1 7h12v2H1zM0 13h12v2H0zM3 19h10v2H3z"/>',
    swing:'<path d="M2 13h2V9h2V6h4V4h10V2l6 4-6 4V7h-9v2H7v4zM30 15h-2v4h-2v3h-4v2H12v2l-6-4 6-4v3h9v-2h4v-4z"/>',
    spin:'<path d="M5 17H3V9h2V5h4V3h14v2h4v4h2v10h-2v4h-4v2H9v-2H5v-4h2v-3l-5 4 5 3v-4h2v2h14v-2h2v-10h-2V7H9v2H7v8z"/>',
  }[style];
  const x=style==='fast'?12:7;
  return `<svg viewBox="0 0 32 28" aria-hidden="true" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><g fill="${colour}">${trail}<g transform="translate(${x} 5)"><path d="M5 0h8v2h3v3h2v8h-2v3h-3v2H5v-2H2v-3H0V5h2V2h3z"/><path fill="#263b39" d="M5 1h2v3h2v4h2v4H9v4H7v2H5v-3h2v-4h2V9H7V5H5zM10 3h2v2h-2zM12 7h2v2h-2zM12 11h2v2h-2zM10 15h2v2h-2z"/><path fill="#fff5d7" opacity=".65" d="M3 3h2v2H3z"/></g></g></svg>`;
}

/** Original pixel-art portrait, animated with CSS in the scoreboard cutaway.
 * The arm and ball movement is decorative and never changes game state. */
export function bowlerPortrait(style:BowlingStyle):string{
  const skin=style==='fast'?'#b67e56':style==='swing'?'#e0b18a':'#946147';
  const hair=style==='fast'?'#302a24':style==='swing'?'#65432d':'#252d29';
  return `<svg class="bowler-portrait" viewBox="0 0 96 90" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="#9bbdb3" d="M0 0h96v90H0z"/><path fill="#729587" d="M0 25h96v14H0z"/><path fill="#3b624a" d="M0 39h96v51H0z"/>
  <path fill="#b6a37f" d="M0 23h25v13H0zM78 20h18v16H78z"/><path fill="#77583c" d="M0 21h28v3H0zM75 18h21v3H75z"/><path fill="#36554b" d="M4 27h5v9H4zM14 27h5v9h-5zM82 24h5v12h-5z"/>
  <path fill="#254338" d="M0 36h96v5H0z"/><path fill="#d9c99d" d="M3 36h3v3H3zM13 37h3v3h-3zM75 36h3v3h-3zM88 36h3v3h-3z"/>
  <path fill="#c0b69b" d="M20 90V63h6V51h11v-5h23v5h12v12h6v27z"/>
  <path fill="#f2ead8" d="M25 90V60h7V52h12l5 6 6-6h12v9h6v29z"/>
  <path fill="#d6c6a7" d="M44 52l5 6 6-6v4l-6 8-5-8zM50 64h2v12h-2z"/>
  <path fill="${skin}" d="M37 17h25v6h5v17h-5v8H40v-5h-5V25h2zM44 44h13v9H44z"/>
  <path fill="${hair}" d="M35 17h4v-5h24v5h5v13h-5v-7H42v5h-7z"/>
  <path fill="#362d27" d="M42 31h5v2h-5zM56 31h5v2h-5zM49 41h8v2h-8z"/><path fill="#f0c79f" opacity=".6" d="M51 34h3v5h-3z"/>
  <path fill="${BOWLER_RULES[style].colour}" d="M30 16h39v4H30zM37 12h27v4H37z"/>
  <g class="bowler-hand-left"><path fill="#e8dfc8" d="M20 59h13v17H20z"/><path fill="${skin}" d="M22 73h13v8h14v8H27v-5h-5z"/></g>
  <g class="bowler-hand-right"><path fill="#e8dfc8" d="M65 59h13v16H65z"/><path fill="${skin}" d="M66 72h12v12H63v-4H52v-8z"/></g>
  <g class="bowler-intro-ball"><path fill="#943c33" d="M47 67h10v2h3v10h-3v3H47v-3h-3V69h3z"/><path fill="#e5c0a1" d="M49 67h2v5h2v5h-2v5h-2v-5h2v-5h-2z"/><path fill="#bd6150" d="M46 69h3v2h-3z"/></g>
  </svg>`;
}
