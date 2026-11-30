import {nextEnemyIntent,intentText,phaseShielded} from '../../packages/engine/encounters.ts';
import React,{useMemo} from 'react';
import {label,preview,rewardAvailability,type State,type Card,type Command} from '../../packages/engine/index.ts';
import {StatBadge,StatIcon} from './StatIcon.tsx';
export function EncounterReadout({state,card,command,verb,onInspect}:{state:State;card:Card;command?:Command;verb:string;onInspect:()=>void}){
 const p=useMemo(()=>command&&!card.obscured?preview(state,command):undefined,[state,command,card.obscured]);
 const range=(v:{min:number;max:number})=>v.min===v.max?String(v.min):v.min+'–'+v.max;
 const intent=state.rules>=20&&!card.obscured?nextEnemyIntent(state,card,state.turn+1):undefined;
 const reward=!card.obscured&&card.kind==='gear'?rewardAvailability(state,card):undefined;
 return <><b>{card.obscured?'Veiled encounter':label(card)} · {card.obscured?'Inspect':verb}</b><button className="inspect-card-button" aria-label="Inspect selected card" onClick={onInspect}>⌕</button><div className="compact-outcomes">
 {state.rules>=20&&!card.obscured&&intent&&<span className="tactical-intent">{phaseShielded(state,card)?'Shielded · '+(3-(state.turn+1)%3)+' turns':intentText(intent)}</span>}{card.obscured?<span>Hidden characteristics</span>:reward?.reason?<span>{reward.reason}</span>:!command?<span>{card.kind==='exit'?'Move closer or unlock gate':'Move closer'}</span>:<>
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
