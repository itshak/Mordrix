export const floors=[
 {id:'ashen',stone:'#594339',ink:'#b08a5b',symbol:'M192 72 L234 156 318 192 234 228 192 312 150 228 66 192 150 156Z'},
 {id:'silted',stone:'#304b47',ink:'#88bcaa',symbol:'M192 73 Q302 100 302 192 Q302 284 192 311 Q82 284 82 192 Q82 100 192 73Z M192 108 Q124 192 192 276 Q260 192 192 108Z'},
 {id:'veiled',stone:'#43344f',ink:'#b6a2cc',symbol:'M192 58 L326 269 H58Z M192 326 L58 115 H326Z'},
 {id:'silence',stone:'#333747',ink:'#a4b6d9',symbol:'M243 75 Q91 54 72 192 Q63 320 216 309 Q286 293 318 217 Q224 257 174 190 Q137 123 243 75Z'}
];
export function floorArt(f:typeof floors[number]){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 384 384"><defs><radialGradient id="stone"><stop stop-color="${f.stone}"/><stop offset="1" stop-color="#10111a"/></radialGradient></defs><circle cx="192" cy="192" r="190" fill="url(#stone)"/><g fill="none" stroke="${f.ink}" opacity=".6"><circle cx="192" cy="192" r="181" stroke-width="3"/><circle cx="192" cy="192" r="166" stroke-width="1"/><circle cx="192" cy="192" r="142" stroke-width="2"/><path d="${f.symbol}" stroke-width="5"/>${Array.from({length:24},(_,i)=>`<path transform="rotate(${i*15} 192 192)" d="M192 13 l6 11 -6 7 -6 -7Z" stroke-width="2"/>`).join('')}<circle cx="192" cy="192" r="27" stroke-width="3"/><path d="M192 171 L213 192 192 213 171 192Z" stroke-width="3"/></g></svg>`;
}
