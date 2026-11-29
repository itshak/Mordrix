import type {Item,Slot} from '../../packages/content/index.ts';
const p=(d:string,f='url(#metal)',s='#d5ba91',w=4)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const l=(d:string,c='#e0c7a2',w=3)=>p(d,'none',c,w);
const gem=(x:number,y:number,r:number)=>p(`M${x} ${y-r} L${x+r*.7} ${y} ${x} ${y+r} ${x-r*.7} ${y}Z`,'url(#ember)');
const circle=(x:number,y:number,r:number,f='url(#metal)')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#c9ad85" stroke-width="4"/>`;
const slots:Record<Slot,string>={
 light:p('M142 77 H242 L253 108 276 133 268 303 244 332 H140 L116 303 108 133 131 108Z')+p('M141 148 H243 L236 280 H148Z','url(#glass)')+p('M192 263 Q143 228 173 193 Q184 216 192 163 Q219 202 213 218 Q238 206 226 242Z','url(#ember)')+l('M142 77 Q136 22 192 22 Q248 22 242 77 M141 148 L148 280 M243 148 L236 280 M192 133 V300'),
 head:p('M76 210 Q58 89 128 56 Q192 25 256 56 Q326 89 308 210 L271 271 243 251 236 188 H148 L141 251 113 271Z')+p('M105 143 L151 160 H233 L279 143 269 186 226 208 H158 L115 186Z','#17141e')+l('M192 44 V159 M128 74 L151 160 M256 74 L233 160 M113 218 L140 237 M271 218 L244 237')+gem(192,114,20),
 armor:p('M98 49 L144 38 192 83 240 38 286 49 346 112 306 170 269 154 257 330 127 330 115 154 78 170 38 112Z')+p('M115 112 L192 145 269 112 257 207 192 242 127 207Z','url(#body)')+l('M144 38 L160 103 M240 38 L224 103 M127 257 L192 277 257 257 M127 292 L192 309 257 292')+gem(192,181,32),
 hands:p('M119 327 L93 233 61 157 Q58 139 77 128 L92 136 131 192 105 82 Q105 62 126 60 L141 70 166 162 164 52 Q171 32 190 44 L207 153 224 64 Q239 49 252 65 L248 169 274 106 Q295 91 305 109 L290 217 263 327Z')+p('M131 206 L192 188 265 206 252 277 143 277Z','url(#body)')+l('M166 162 L183 188 M207 153 L217 195 M143 292 H252')+gem(192,232,21),
 legs:p('M95 61 H289 L310 316 222 327 192 177 162 327 74 316Z')+p('M95 61 L192 102 289 61 279 135 192 160 105 135Z','url(#body)')+l('M111 162 L97 277 M273 162 L287 277 M142 159 L128 303 M242 159 L256 303')+gem(192,111,20),
 boots:p('M50 65 H145 L146 214 180 252 180 309 33 309 33 256 50 224Z M239 65 H334 V224 L351 256 V309 H204 V252 L239 214Z')+p('M47 133 H147 V179 H47Z M237 133 H337 V179 H237Z','url(#body)')+l('M33 278 H180 M204 278 H351 M75 82 V218 M309 82 V218')+gem(97,156,18)+gem(287,156,18),
 offhand:p('M192 27 L324 78 308 219 Q291 297 192 353 Q93 297 76 219 L60 78Z')+p('M192 55 L291 94 278 211 Q263 271 192 318 Q121 271 106 211 L93 94Z','url(#body)')+p('M192 74 L220 163 275 184 220 207 192 300 164 207 109 184 164 163Z','url(#metal)')+gem(192,185,34),
 weapon:p('M192 18 L221 96 214 226 170 226 163 96Z','url(#bone)')+p('M104 222 H280 L266 248 H213 V335 L192 355 171 335 V248 H118Z')+l('M192 56 V217 M176 268 H208 M176 284 H208 M176 300 H208')+gem(192,237,19),
 mask:p('M66 117 Q192 28 318 117 L302 233 252 304 192 348 132 304 82 233Z','url(#bone)')+p('M95 150 L168 165 141 206 107 195Z M289 150 L216 165 243 206 277 195Z','#17121e')+p('M192 174 L174 229 210 229Z','url(#body)')+l('M192 83 V151 M120 247 L167 278 M264 247 L217 278 M166 303 H218','#624a45',5)+gem(192,110,24),
 necklace:l('M75 43 Q39 174 114 229 Q192 286 270 229 Q345 174 309 43','#d3ad78',13)+p('M192 189 L249 246 233 311 192 354 151 311 135 246Z')+gem(192,274,50)+circle(75,43,15)+circle(309,43,15),
 charm:circle(192,192,118,'url(#body)')+p('M192 40 L225 136 324 140 245 200 274 296 192 241 110 296 139 200 60 140 159 136Z')+gem(192,192,48)+l('M192 54 V118 M80 146 L140 161 M304 146 L244 161'),
 jar:p('M135 39 H249 V81 L281 122 Q332 205 299 288 Q278 340 192 350 Q106 340 85 288 Q52 205 103 122 L135 81Z','url(#glass)')+p('M132 38 H252 V89 H132Z')+p('M91 226 Q192 194 293 226 Q315 303 192 326 Q69 303 91 226Z','url(#ember)')+l('M123 126 Q89 184 111 224 M261 126 Q295 184 273 224 M145 50 H239')+gem(192,178,31),
 gem:p('M192 24 L323 130 273 281 192 354 111 281 61 130Z','url(#glass)')+p('M192 24 L140 130 192 354 244 130Z','url(#ember)')+l('M61 130 H323 M111 281 L140 130 M273 281 L244 130','#e7dfcb',5),
 spellbook:p('M47 75 L164 46 192 72 220 46 337 75 V319 L220 304 192 338 164 304 47 319Z','url(#body)')+p('M66 88 L162 69 192 92 222 69 318 88 V294 L221 279 192 312 163 279 66 294Z','url(#bone)')+l('M192 92 V312 M83 121 L153 107 M231 107 L301 121 M83 258 L153 245 M231 245 L301 258','#6c4b43',4)+gem(192,185,56),
 scroll:p('M81 47 Q46 48 46 84 Q46 116 81 117 H113 V306 Q113 339 151 339 H312 Q279 315 279 282 V84 Q279 47 242 47Z','url(#bone)')+p('M81 47 H242 Q279 47 279 84 L253 105 H81 Q60 104 60 84 Q60 65 81 65Z')+l('M133 143 H251 M133 161 H251 M133 256 H251 M133 274 H251','#795448',4)+gem(193,205,40)
};
const overrides:Record<string,string>={
 axe:p('M173 56 H214 V336 L193 355 173 336Z')+p('M189 63 Q106 27 42 57 L61 157 Q101 198 189 151 L232 151 258 99 232 63Z','url(#bone)')+l('M61 83 Q117 63 176 91 M76 147 Q124 165 176 130')+gem(193,106,18),
 rapier:p('M192 12 L206 106 200 227 H184 L178 106Z','url(#bone)')+p('M108 227 Q192 204 276 227 L264 250 Q240 292 210 288 L208 341 192 357 176 341 V253 L108 250Z')+l('M192 56 V220')+gem(192,240,15),
 'glass-needle':p('M192 12 L225 150 208 235 H176 L159 150Z','url(#glass)')+l('M192 24 V220 M159 150 H225','#e7e5f5',5)+p('M132 220 H252 L232 250 H210 L206 340 192 356 178 340 174 250 H152Z')+gem(192,240,16),
 'last-oath':p('M192 12 L244 81 222 214 253 223 267 250 H215 L208 333 192 355 176 333 169 250 H117 L131 223 162 214 140 81Z','url(#bone)')+l('M192 48 V212 M157 87 L192 120 227 87','#9c5842',5)+gem(192,232,28),
 eye:circle(192,192,120,'url(#body)')+p('M69 192 Q192 74 315 192 Q192 310 69 192Z','url(#bone)')+circle(192,192,53,'url(#glass)')+circle(192,192,25,'#0b0912'),
 fang:p('M94 53 Q236 19 298 108 Q331 203 192 352 Q225 264 183 220 Q124 168 94 53Z','url(#bone)')+l('M114 69 Q203 86 253 140 M151 101 Q216 140 222 188','#92664c',5),
 bone:p('M121 53 Q84 17 54 48 Q20 84 67 121 L256 310 Q294 357 330 322 Q360 292 324 255 L135 67Z','url(#bone)')+p('M263 53 Q300 17 330 48 Q364 84 317 121 L128 310 Q90 357 54 322 Q24 292 60 255 L249 67Z','url(#bone)')+gem(192,192,48),
 'sunken-standard':p('M171 45 H189 V353 H171Z')+p('M186 46 L333 60 291 120 332 175 186 159Z','url(#body)')+gem(254,107,33),
 'oracle-shard':p('M192 25 L298 102 257 250 192 349 127 250 86 102Z','url(#glass)')+p('M192 25 L164 137 192 349 220 137Z','url(#ember)')+l('M86 102 L164 137 220 137 298 102','#e8d1ff',5)
};
const tones:Record<string,string>= {common:'#baab91',rare:'#9ebbd0',epic:'#bd9bce',legendary:'#e4b66c'};
const hash=(s:string)=>[...s].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);
export function relic(item:Item){
 const n=hash(item.id),tone=tones[item.rarity??'common'];
 const body=overrides[item.id]??slots[item.slot];
 const marks=Array.from({length:7},(_,i)=>{const a=(n%43+i*51)*Math.PI/180,x=192+Math.cos(a)*166,y=192+Math.sin(a)*166;return `<path d="M${x.toFixed(1)} ${(y-5).toFixed(1)} l4 5 -4 5 -4 -5Z" fill="${tone}" opacity=".75"/>`}).join('');
 // Individually keyed tint and engraving; common slot anatomy is intentional.
 return {tone,art:`<g transform="rotate(${item.slot==='weapon'?-25:0} 192 192)">${body}</g>${marks}<circle cx="192" cy="192" r="174" fill="none" stroke="${tone}" stroke-width="1.4" stroke-dasharray="${5+n%11} ${13+n%9}" opacity=".65"/>`};
}
export const encounters:Record<string,{tone:string;art:string}>={
 cache:{tone:'#d7ad6a',art:p('M49 167 L88 102 H296 L335 167 V299 H49Z')+p('M49 167 H335 V205 H49Z','url(#body)')+l('M94 105 V298 M290 105 V298')+gem(192,204,43)},
 merchant:{tone:'#d5c78e',art:p('M46 117 H338 L312 174 H72Z','url(#body)')+p('M65 190 H319 V312 H65Z')+circle(111,231,29)+circle(192,231,35,'url(#ember)')+circle(273,231,29)+l('M83 312 V348 M301 312 V348 M72 174 V190 M312 174 V190')},
 heal:{tone:'#8bd3ad',art:p('M145 39 H239 V96 L282 141 302 262 Q275 335 192 348 Q109 335 82 262 L102 141 145 96Z','url(#glass)')+p('M107 220 Q192 190 277 220 L278 270 Q246 313 192 322 Q138 313 106 270Z','url(#ember)')+p('M176 207 H208 V239 H240 V271 H208 V303 H176 V271 H144 V239 H176Z','url(#bone)')},
 curse:{tone:'#ce8cbe',art:p('M60 65 H324 Q314 175 224 200 V285 L282 328 H102 L160 285 V200 Q70 175 60 65Z','url(#metal)')+p('M89 93 H295 Q284 155 192 186 Q100 155 89 93Z','url(#ember)')+gem(192,246,31)},
 shrine:{tone:'#abd1bd',art:p('M59 344 L92 300 H292 L325 344Z')+p('M117 300 L138 108 192 29 246 108 267 300Z','url(#body)')+gem(192,151,66)+l('M153 243 L192 265 231 243 M192 214 V265')},
 hazard:{tone:'#d98d68',art:circle(192,192,115,'url(#body)')+Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45} 192 192)">${p('M168 158 L192 31 216 158Z','url(#bone)')}</g>`).join('')+gem(192,192,45)},
 exit:{tone:'#a9c3d7',art:p('M55 347 V140 Q55 69 192 20 Q329 69 329 140 V347Z')+p('M101 329 V151 Q101 101 192 69 Q283 101 283 151 V329Z','#111824')+p('M113 330 L192 217 271 330Z','url(#glass)')+l('M126 309 H258 M147 280 H237 M168 251 H216','#a9c3d7',4)},
 dawn:{tone:'#f2c979',art:circle(192,192,129,'url(#body)')+circle(192,192,70,'url(#ember)')+Array.from({length:12},(_,i)=>`<g transform="rotate(${i*30} 192 192)">${p('M178 102 L192 34 206 102Z')}</g>`).join('')},
 dusk:{tone:'#c2a5e5',art:circle(192,192,138,'url(#body)')+p('M247 56 Q114 37 77 160 Q48 276 170 321 Q270 351 321 245 Q246 292 178 218 Q114 131 247 56Z','url(#bone)')+gem(251,147,27)}
};
