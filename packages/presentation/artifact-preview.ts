import {cachedPreview} from './preview-cache.ts';
import type {State,Command} from '../engine/index.ts';
/** Do not derive exact outcomes from an obscured ring. */
export function artifactPreview(s:State,c:Command){
 if(s.rules<29||!['cast','read'].includes(c.action)||s.ring.some(x=>x.obscured))return;
 const p=cachedPreview(s,c);
 if(!p.legal||!p.certainOutcomes)return;
 const e=p.certainOutcomes;
 return {
  damage:e.reduce((n,x)=>n+(x.type==='damage'&&x.target===c.target&&x.target!=='player'?x.hpBefore-x.hpAfter:0),0),
  collateral:e.reduce((n,x)=>n+(x.type==='damage'&&x.target!==c.target&&x.target!=='player'?x.hpBefore-x.hpAfter:0),0),
  harm:e.reduce((n,x)=>n+(x.type==='damage'&&x.target==='player'?x.hpBefore-x.hpAfter:0),0),
  heal:e.reduce((n,x)=>n+(x.type==='heal'&&x.target==='player'?x.amount:0),0),
  cleanse:e.some(x=>x.type==='status'&&x.target==='player'&&x.kind==='poison'&&x.after<x.before),
  kills:e.filter(x=>x.type==='death'&&x.target!=='player').length,
  lethal:p.lethalRisk===true
 };
}
