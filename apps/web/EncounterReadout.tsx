import React,{useMemo} from 'react';
import {label,preview,rewardAvailability,type State,type Card,type Command} from '../../packages/engine/index.ts';
import {StatBadge,StatIcon} from './StatIcon.tsx';
export function EncounterReadout({state,card,command,verb}:{state:State;card:Card;command?:Command;verb:string}){
 const p=useMemo(()=>command?preview(state,command):undefined,[state,command]);
 const range=(v:{min:number;max:number})=>v.min===v.max?String(v.min):v.min+'–'+v.max;
 const reward=card.kind==='gear'?rewardAvailability(state,card):undefined;
 return <><b>{label(card)} · {verb}</b><div className="compact-outcomes">
 {reward?.reason?<span>{reward.reason}</span>:!command?<span>{card.kind==='exit'?'Move closer or unlock gate':'Move closer'}</span>:<>
 {p?.outgoing&&<StatBadge kind="attack" value={range(p.outgoing)}/>}
 {p?.incoming&&<StatBadge kind="armor" value={range(p.incoming)}/>}
 {p?.projectedHp&&(p.projectedHp.min!==state.hp||p.projectedHp.max!==state.hp)&&<span className="projected-health"><StatIcon kind="health"/>{range(p.projectedHp)} HP</span>}
 {reward&&<StatBadge kind="souls" value={reward.opening}/>}
 {p?.lethalRisk===true&&<strong className="loss">Lethal risk</strong>}
 {p?.lethalRisk===null&&command.action!=='reward-open'&&<span>Risk uncertain</span>}
 {!p?.outgoing&&!p?.incoming&&!reward&&!p?.projectedHp&&p?.lethalRisk!==null&&<span>{verb}</span>}
 </>}
 </div></>
}
