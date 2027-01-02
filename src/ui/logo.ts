/** The wordmark: the exclamation mark is a stump losing its bail, with a
 * cricket ball for the dot, and the second line is set in guess tiles. */
export function logoMarkup():string{
  const tiles=(word:string,mark:string)=>`<span class="logo-tiles">${[...word].map(letter=>`<i class="${mark}">${letter}</i>`).join('')}</span>`;
  return `<div class="logo" role="img" aria-label="Howzat! Word Wicket">
    <span class="logo-main" aria-hidden="true">HOWZAT<svg viewBox="0 -14 34 95" shape-rendering="crispEdges">
      <path fill="#16352a" d="M6 9h14v50H6z"/><path fill="#f6e7bd" d="M9 12h8v44H9z"/>
      <g transform="rotate(-24 20 -4)"><path fill="#16352a" d="M13 -9h19v9H13z"/><path fill="#f6e7bd" d="M16 -6h13v3H16z"/></g>
      <path fill="#7c211d" d="M7 64h12v3h3v11h-3v3H7v-3H4V67h3z"/><path fill="#c4402f" d="M8 66h9v2h3v8h-3v2H8v-2H6v-8h2z"/>
      <path fill="#fff3da" d="M12 66h2v3h-2zM12 71h2v3h-2zM12 76h2v2h-2z"/></svg></span>
    <span class="logo-sub" aria-hidden="true">${tiles('WORD','exact')}${tiles('WICKET','present')}</span>
  </div>`;
}
