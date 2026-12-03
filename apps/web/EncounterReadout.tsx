import {routeOffer} from '../../packages/engine/campaign.ts';
import {cachedPreview as preview} from '../../packages/presentation/preview-cache.ts';
import {tacticalTelegraph,oracleMark,blastFootprint} from '../../packages/presentation/tactical-feedback.ts';
import React,{useMemo} from 'react';
import {label,rewardAvailability,neighbors,type State,type Card,type Command} from '../../packages/engine/index.ts';
import {Glyph} from './VisualGlyph.tsx';
import {StatBadge,StatIcon} from './StatIcon.tsx';
export function EncounterReadout({state,card,command,verb,onInspect,minimal=false}:{minimal?:boolean;state:State;card:Card;command?:Command;verb:string;onInspect:()=>void}){
 const p=useMemo(()=>command&&!card.obscured?preview(state,command):undefined,[state,command,card.obscured]);
 const range=(v:{min:number;max:number})=>v.min===v.max?String(v.min):v.min+'–'+v.max;
 const cue=tacticalTelegraph(state,card),mark=oracleMark(state,card),footprint=blastFootprint(state,card);
 const route=!card.obscured&&card.kind==="exit"?routeOffer(state,card.ref):undefined;
 const adjacent=neighbors(state).some(c=>c.id===card.id);
 const blockedGate=card.kind==='exit'&&adjacent&&!command;
 const gateReason=card.ref==='dusk'&&state.ring.some(c=>c.ref==='pillar'&&!c.obscured)?'Gate locked — activate the pillar':'Gate locked — defeat the required creatures';
 const unavailable=blockedGate?gateReason:!adjacent?'Move closer to interact':'Interaction unavailable';
 const reward=!card.obscured&&card.kind==='gear'?rewardAvailability(state,card):undefined;
 return <><b>{card.obscured?'Veiled encounter':label(card)} · {card.obscured?'Inspect':verb}</b><button className="inspect-card-button" aria-label="Inspect selected card" onClick={onInspect}>⌕</button><div className="compact-outcomes">{route&&<span className={"route-offer "+route.kind} data-route-kind={route.kind} title={route.threat+" · "+route.reward}><Glyph kind={route.kind==="combat"?"attack":route.kind==="trade"?"relic":"check"} label={route.threat}/>{route.free>0&&<Glyph kind="relic" value={route.free} label={route.free+" free caches"}/ >}{route.locked&&<Glyph kind="lock" label="Must defeat all enemies before leaving"/>}</span>}
 {mark&&<span className="tactical-intent urgent" style={{color:'#efb4ff'}}>{minimal?<Glyph kind="target" value={mark} label={"Oracle marked: "+mark+" turns"}/>:<>◎ Marked · {mark}</>}</span>}{cue&&<span className={'tactical-intent'+(cue.urgent?' urgent':'')} title={cue.title+" · "+cue.detail} aria-label={cue.title+" · "+cue.detail} style={{color:cue.tone}}><span aria-hidden="true">{cue.mark} </span>{minimal?(/\d+/.test(cue.title)?cue.title.match(/\d+/)?.[0]:cue.urgent?cue.title.replace(" next",""):""):cue.title}</span>}{footprint&&(footprint.targets.length>0||footprint.player)&&<span className="blast-footprint" title="Current positions if this creature explodes; may change before detonation" data-blast-targets={footprint.targets.length}><Glyph kind={footprint.blast?"blast":"poison"} value={footprint.targets.length||undefined} label={footprint.targets.length+" visible creatures in current blast footprint"}/>{footprint.player&&<Glyph kind="health" label="Player in current blast footprint"/>}</span>}{card.obscured?<span title="Hidden characteristics" aria-label="Hidden characteristics">{minimal?"?":"Hidden characteristics"}</span>:reward?.reason?<span title={reward.reason} aria-label={reward.reason}>{minimal?<Glyph kind="lock"/>:reward.reason}</span>:!command?<span className="encounter-unavailable" title={unavailable}>{minimal?<Glyph kind={blockedGate||adjacent?"lock":"adjacent"} label={unavailable}/>:unavailable}</span>:<>
 {p?.outgoing&&<StatBadge kind="attack" value={range(p.outgoing)}/>}
 {p?.incoming&&p.incoming.max>0&&<span className="incoming-damage" title="Damage received"><StatIcon kind="health"/>−{range(p.incoming)}</span>}
 {p?.projectedHp&&(p.projectedHp.min!==state.hp||p.projectedHp.max!==state.hp)&&<span className="projected-health"><StatIcon kind="health"/>{range(p.projectedHp)}{minimal?"":" HP"}</span>}
 {reward&&<StatBadge kind="souls" value={reward.opening}/>}
 {p?.chances?.stealth!==undefined&&<StatBadge kind="stealth" value={p.chances.stealth+'%'}/>}
 {p?.chances?.curseResist!==undefined&&<StatBadge kind="curse" value={p.chances.curseResist+'%'}/>}
 {p?.lethalRisk===true&&<strong className="loss">Lethal risk</strong>}
 {p?.lethalRisk===null&&command.action!=='reward-open'&&<span title="Risk uncertain" aria-label="Risk uncertain">{minimal?"?":"Risk uncertain"}</span>}
 {!p?.outgoing&&!p?.incoming&&!reward&&!p?.projectedHp&&p?.lethalRisk!==null&&<span>{minimal?"":verb}</span>}
 </>}
 </div></>
}
