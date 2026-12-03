import {tacticalTelegraph,oracleMark,basicStrikesToDefeat} from '../../packages/presentation/tactical-feedback.ts';
import {cachedPreview as preview} from '../../packages/presentation/preview-cache.ts';
import {encounterVisual} from '../../packages/presentation/encounter-visuals.ts';
import {gateDescription,routeOffer} from '../../packages/engine/campaign.ts';
import React,{useEffect,useRef,useMemo} from 'react';
import {cardArtPath,useAssetImage} from '../../packages/presentation/assets.ts';
import {label,creatureStats,legal,rewardAvailability,potionFor,type State,type Card} from '../../packages/engine/index.ts';
import {enemyDefense,nextEnemyIntent,intentText,isNeutral,phaseShielded} from '../../packages/engine/encounters.ts';
import {items} from '../../packages/content/index.ts';
import {breed,rangedDistance} from '../../packages/engine/dungeon-design.ts';
import {artifactDetails} from './EquippedArtifact.tsx';
import {Glyph,EffectGlyphs,RelicStats} from './VisualGlyph.tsx';
import {StatBadge,StatIcon} from './StatIcon.tsx';
export function EncounterInspect({state,card,onClose,minimal=false}:{minimal?:boolean;state:State;card:Card;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const image=useAssetImage(card.obscured?undefined:cardArtPath(card,state.rules));
 useEffect(()=>{const d=dialog.current;d?.showModal();return()=>d?.close()},[]);
 const enemy=!card.obscured&&card.kind==='enemy'&&!isNeutral(state,card)?creatureStats(state,card):undefined;
 const special=state.rules>=19?encounterVisual(card):undefined;
 const cue=tacticalTelegraph(state,card),mark=oracleMark(state,card);
 const intent=enemy?nextEnemyIntent(state,card,state.turn+1):undefined;
 const item=!card.obscured&&card.kind==='gear'&&!card.options?items.find(i=>i.id===card.ref):undefined;
 const actions=useMemo(()=>legal(state).filter(c=>c.id===card.id&&!card.obscured).map(c=>({c,p:preview(state,c)})),[state,card.id,card.obscured]);
 const reward=!card.obscured&&card.kind==='gear'?rewardAvailability(state,card):undefined;
 const effects=item?artifactDetails(item,state):undefined;
 const basicStrikes=basicStrikesToDefeat(state,card);
 return <dialog ref={dialog} className={"inspect-scene"+(state.rules>=20?" cinematic-inspection":"")+(minimal?" visual-first-inspection":"")} aria-labelledby="inspect-name" onCancel={e=>{e.preventDefault();onClose()}}>
 <button className="scene-close" aria-label="Close card inspection" onClick={onClose}>×</button>
 <div className="inspect-art"><div className="inspect-portrait">{image?<img src={image.src} alt=""/>:<span>?</span>}</div>
 {special&&<span className="inspect-special-mark" style={{color:special.tone,borderColor:special.tone}} aria-hidden="true">{special.mark}</span>}
 {enemy&&<><div className="inspect-health"><div style={{width:Math.min(100,(card.hp??0)/Math.max(1,enemy.hp)*100)+'%'}}/><b>{card.hp} / {enemy.hp}</b></div><div className="inspect-corner"><StatBadge kind="attack" value={enemy.attack}/><StatBadge kind="armor" value={enemyDefense(state,card)}/><StatBadge kind="speed" value={enemy.speed}/>{card.poison?<StatBadge kind="poison" value={card.poison}/>:null}</div></>}
 </div>
 <div className="inspect-info"><h2 id="inspect-name">{card.obscured?'Veiled encounter':label(card)}</h2>
 {!card.obscured&&<>{mark&&<p className="inspect-intent" style={{color:'#efb4ff'}}>Oracle marked this position · {mark} turns. Move away before the strike.</p>}{special&&<p className="inspect-intent">{special.caption}</p>}{card.kind==='exit'&&state.campaign&&<p>{routeOffer(state,card.ref)?routeOffer(state,card.ref)!.threat+" · "+routeOffer(state,card.ref)!.reward:gateDescription(card.ref,state.rules>=17)}</p>}{cue?<p className="inspect-intent" style={{color:cue.tone}}><span aria-hidden="true">{cue.mark} </span>{cue.title} <small>{cue.detail!==cue.title?' · '+cue.detail:''}</small></p>:intent&&<p className="inspect-intent">{intentText(intent)}</p>}{enemy&&<div className="inspect-traits">{basicStrikes!==undefined&&<p className="basic-strikes" data-basic-strikes={basicStrikes}><StatIcon kind="attack"/> <b>{basicStrikes} basic {basicStrikes===1?"hit":"hits"}</b> · at current defense, before criticals and effects.</p>}{state.rules>=20&&card.breed==='phaser'&&!card.elite&&<p><b>{phaseShielded(state,card)?'Phase shield active':'Vulnerable now'}</b> · melee damage only on every third turn; poison, soul damage and explosions bypass the shield. Freeze suppresses it.</p>}{state.rules>=20&&['vessel','furnace','hive'].includes(card.breed??'')&&<p>Stationary death effect — does not chase or self-detonate.</p>}{state.rules>=22&&['archer','sniper'].includes(card.breed??'')&&!card.elite&&<p><b>Range {card.breed==='sniper'?2:1}</b> · {rangedDistance(state,card)===0?'No ranged shot when adjacent.':rangedDistance(state,card)>(card.breed==='sniper'?2:1)?'Out of range.':'Fires after actions while in range.'}</p>}{state.rules>=22&&['bead','colossal','spore'].includes(card.breed??'')&&<p><b>{card.countdown===undefined?'Pursues and arms when adjacent':card.countdown+' turns until detonation'}</b> · Move away or use the blast against other creatures.</p>}{enemy.blast>0&&<p><StatBadge kind="blast" value={enemy.blast}/> · affects adjacent targets.</p>}{breed(card)?.poisonBurst&&<p><b>Poison burst {breed(card)!.poisonBurst}</b> · on defeat.</p>}{enemy.poison>0&&<p>Poison {enemy.poison} on hit.</p>}{(enemy.thorns??0)>0&&<p>Thorns {enemy.thorns}.</p>}{(enemy.piercing??0)>0&&<p><StatBadge kind="piercing" value={enemy.piercing??0}/></p>}</div>}
 {reward&&<p><StatIcon kind="souls"/> {reward.opening||'Free'} {reward.reason??''}</p>}
 {card.kind==='heal'&&<p><StatBadge kind="health" value={'+'+potionFor(state,card)}/></p>}
 {effects&&item&&<>{minimal?<><RelicStats item={item} state={state}/><EffectGlyphs item={item} state={state}/></>:<div className="inspect-item-stats">{effects.values.map(v=><span key={v.label}>{v.label} <b>{v.value}</b></span>)}</div>}{effects.effects.map(e=><p key={e}>{e}</p>)}</>}</>}
 <div className="inspect-predictions">{state.rules>=20&&!card.obscured&&<h3>Action forecast</h3>}{card.obscured?<p>Hidden characteristics.</p>:actions.length?actions.map(({c,p},i)=>state.rules>=20?<div key={i} className="forecast-card"><div className="forecast-heading"><b>{c.action==='reward-open'?'Open reward':c.action}</b>{p.lethalRisk===true&&<span className="loss">Lethal risk</span>}</div><div className="forecast-emblems">{p.outgoing&&<StatBadge kind="attack" value={p.outgoing.min===p.outgoing.max?p.outgoing.min:p.outgoing.min+'–'+p.outgoing.max}/>}{p.incoming&&p.incoming.max>0&&<span className="incoming-damage"><StatIcon kind="health"/> −{p.incoming.min===p.incoming.max?p.incoming.max:p.incoming.min+'–'+p.incoming.max}</span>}{p.projectedHp&&<StatBadge kind="health" value={p.projectedHp.min===p.projectedHp.max?p.projectedHp.min:p.projectedHp.min+'–'+p.projectedHp.max}/>}{p.chances?.stealth!==undefined&&<StatBadge kind="stealth" value={p.chances.stealth+'%'}/>}{p.chances?.parry!==undefined&&<StatBadge kind="parry" value={p.chances.parry+'%'}/>}{minimal&&p.outgoing&&p.outgoing.criticalChance>0&&<Glyph kind="crit" value={p.outgoing.criticalChance+'%'}/>}{minimal&&p.chances?.dodge!==undefined&&<Glyph kind="dodge" value={p.chances.dodge+'%'}/>}{minimal&&p.chances?.curseResist!==undefined&&<Glyph kind="curse" value={p.chances.curseResist+'%'}/>}{minimal&&p.poisonTick>0&&<Glyph kind="poison" value={'−'+p.poisonTick}/>}</div>{minimal&&c.action==='attack'&&p.outgoing&&enemy?<><span className="forecast-order">{p.summary.includes('Enemy strikes first')?'Enemy first':p.summary.includes('You strike first')?'You first':''}</span><details className="forecast-explanation"><summary>Details</summary><small>{p.summary}</small></details></>:<small>{p.summary}</small>}</div>:<p key={i}><b>{c.action==='reward-open'?'Open reward':c.action}</b> · {p.summary}</p>):<p>Move closer to interact.</p>}</div>
 </div></dialog>
}
