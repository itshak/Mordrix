import {cachedPreview as preview} from '../../packages/presentation/preview-cache.ts';
import {tacticalTelegraph,oracleMark} from '../../packages/presentation/tactical-feedback.ts';
import React,{useMemo} from 'react';
import {label,rewardAvailability,type State,type Card,type Command} from '../../packages/engine/index.ts';
import {StatBadge,StatIcon} from './StatIcon.tsx';
export function EncounterReadout({state,card,command,verb,onInspect}:{state:State;card:Card;command?:Command;verb:string;onInspect:()=>void}){
 const p=useMemo(()=>command&&!card.obscured?preview(state,command):undefined,[state,command,card.obscured]);
 const range=(v:{min:number;max:number})=>v.min===v.max?String(v.min):v.min+'–'+v.max;
 const cue=tacticalTelegraph(state,card),mark=oracleMark(state,card);
 const reward=!card.obscured&&card.kind==='gear'?rewardAvailability(state,card):undefined;
 return <><b>{card.obscured?'Veiled encounter':label(card)} · {card.obscured?'Inspect':verb}</b><button className="inspect-card-button" aria-label="Inspect selected card" onClick={onInspect}>⌕</button><div className="compact-outcomes">
 {mark&&<span className="tactical-intent urgent" style={{color:'#efb4ff'}}>◎ Marked · {mark}</span>}{cue&&<span className={'tactical-intent'+(cue.urgent?' urgent':'')} title={cue.detail} style={{color:cue.tone}}><span aria-hidden="true">{cue.mark} </span>{cue.title}</span>}{card.obscured?<span>Hidden characteristics</span>:reward?.reason?<span>{reward.reason}</span>:!command?<span>{card.kind==='exit'?'Move closer or unlock gate':'Move closer'}</span>:<>
 {p?.outgoing&&<StatBadge kind="attack" value={range(p.outgoing)}/>}
 {p?.incoming&&p.incoming.max>0&&<span className="incoming-damage" title="Damage received"><StatIcon kind="health"/>−{range(p.incoming)}</span>}
 {p?.projectedHp&&(p.projectedHp.min!==state.hp||p.projectedHp.max!==state.hp)&&<span className="projected-health"><StatIcon kind="health"/>{range(p.projectedHp)} HP</span>}
 {reward&&<StatBadge kind="souls" value={reward.opening}/>}
 {p?.chances?.stealth!==undefined&&<StatBadge kind="stealth" value={p.chances.stealth+'%'}/>}
 {p?.chances?.curseResist!==undefined&&<StatBadge kind="curse" value={p.chances.curseResist+'%'}/>}
 {p?.lethalRisk===true&&<strong className="loss">Lethal risk</strong>}
 {p?.lethalRisk===null&&command.action!=='reward-open'&&<span>Risk uncertain</span>}
 {!p?.outgoing&&!p?.incoming&&!reward&&!p?.projectedHp&&p?.lethalRisk!==null&&<span>{verb}</span>}
 </>}
 </div></>
}
