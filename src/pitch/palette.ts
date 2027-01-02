/** Four shades of one material, darkest first, packed as a canvas stores them. */
export type Tones=readonly number[];
export const hex=(h:string)=>{const n=parseInt(h.slice(1),16);return 0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16);};
export const pal=(...c:string[]):Tones=>c.map(h=>hex(h)>>>0);
