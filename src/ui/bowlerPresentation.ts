import { BOWLER_RULES, type BowlingStyle } from '../game/bowling';

export const BOWLER_INTRO_MS = 3600;

/** Smooth, high-contrast interface symbols. The cutaway portraits remain pixel art. */
export function bowlerIcon(style:BowlingStyle):string{
  const colour=BOWLER_RULES[style].colour;
  const trail={
    medium:'',
    fast:'<path d="M10 23H47 M2 40H42 M15 57H47"/>',
    swing:'<path d="M9 28 Q36 1 81 15 L69 3 M81 15 L64 19 M91 52 Q64 79 19 65 L31 77 M19 65 L36 61"/>',
    spin:'<path d="M26 64 A34 34 0 1 1 74 64 M74 49 L74 64 L89 64"/>',
  }[style];
  const x=style==='fast'?68:50;
  return `<svg viewBox="0 0 100 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g stroke="${colour}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">${trail}</g>
    <g transform="translate(${x} 40) rotate(-32)">
      <circle r="21" fill="${colour}"/>
      <g stroke="#203d32" stroke-width="2.8" fill="none" stroke-linecap="round">
        <path d="M-6 -20 Q10 0 -6 20 M0 -21 Q16 0 0 21"/>
        <path d="M-3 -15 L4 -17 M1 -8 L8 -10 M3 0 H10 M1 8 L8 10 M-3 15 L4 17"/>
      </g>
      <path d="M-15 -7 Q-13 -13 -8 -15" stroke="#fff" opacity=".65" stroke-width="3" stroke-linecap="round" fill="none"/>
    </g>
  </svg>`;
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
