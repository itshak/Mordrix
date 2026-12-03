import {relicSynergies,synergyText} from '../../packages/presentation/relic-synergy.ts';
import {cachedPreview as preview} from '../../packages/presentation/preview-cache.ts';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {items,slots,slotNames,type Item,type Slot,type Stats} from '../../packages/content/index.ts';
import {stats,equipmentHealth,curseChance,type State,type Command} from '../../packages/engine/index.ts';
import {economyForRules,rerollCost} from '../../packages/engine/rewards.ts';
import {referenceItemStats} from '../../packages/engine/reference-effects.ts';
import {ArtifactArt} from './ArtifactArt.tsx';
import {Glyph,EffectGlyphs} from './VisualGlyph.tsx';
import {artifactDetails} from './EquippedArtifact.tsx';
import {StatBadge,StatIcon,statLabels,type StatKey} from './StatIcon.tsx';

const order:StatKey[]=['attack','armor','speed','clarity','health','shield','crit','dodge','stealth'];
function itemValues(item:Item,state:State){
 const v=referenceItemStats(item,state.rules);
 return order.flatMap(k=>{const n=k==='stealth'?(v.stealth??0)+(v.evade??0):v[k as keyof Stats]??0;return n?[{kind:k,value:n}]:[]});
}
function SlotMedallion({slot}:{slot:Slot}){return <span className="slot-medallion" title={slotNames[slot]}><ArtifactArt slot={slot} emphasized/></span>}
function CurrentRelic({item,slot,state}:{item?:Item;slot:Slot;state:State}){
 return <div className={'current-relic '+(item?'rarity-'+(item.rarity??'common'):'empty-relic')} role="group" aria-label={item?'Currently equipped '+item.name:'Empty '+slotNames[slot]+' slot'}>
 <div className="current-caption">Equipped</div><div className="current-relic-face"><ArtifactArt slot={slot} itemId={item?.id}/>{item&&<div className="current-stats">{itemValues(item,state).map(v=><StatBadge key={v.kind} {...v} signed/>)}</div>}</div><strong>{item?.name??'Empty'}</strong>
 </div>
}
type Props={minimal?:boolean;state:State;commands:Command[];onAction:(c:Command)=>void;onClose:()=>void;error?:string};
export function RewardScene({state,commands,onAction,onClose,error,minimal=false}:Props){
 const session=state.reward!,ref=useRef<HTMLDialogElement>(null);
 const [inspected,setInspected]=useState<Item>();
 const [selected,setSelected]=useState<string|undefined>(session.offers[0]?.id);
 useEffect(()=>{const d=ref.current;d?.showModal();return()=>d?.close()},[]);
 useEffect(()=>setSelected(session.offers.find(o=>!session.consumed.includes(o.id))?.id),[session.id,session.revision]);
 const offer=session.offers.find(o=>o.id===selected)??session.offers[0];
 const active=items.find(i=>i.id===offer?.item);
 const current=stats(state),after=active?stats({...state,gear:{...state.gear,[active.slot]:active.id}}):current;
 const health=active?equipmentHealth(state,active):undefined;
 const command=commands.find(c=>c.action==='reward-choose'&&c.offer===offer?.id);
 const projected=useMemo(()=>command?preview(state,command):undefined,[state,command]);
 const reroll=commands.find(c=>c.action==='reward-reroll'),abandon=commands.find(c=>c.action==='reward-abandon');
 const starter=state.ring.find(c=>c.id===session.source)?.starterWeapon;
 const title=starter?'Choose your weapon':session.kind==='shop'?'Wandering Merchant':session.kind==='corpse'?'Free Relic Reward':session.kind==='stray'?'Stray Relic':'Relic Treasure';
 const canReroll=!starter&&session.kind!=='shop'&&session.kind!=='stray'&&!state.config?.modifiers?.some(m=>m==='sealed'||m==='one-choice');
 const differences=order.filter(k=>k!=='health'&&k!=='shield').map(k=>({kind:k,before:current[k as keyof Stats],after:after[k as keyof Stats]}));
 return <dialog ref={ref} className={'reward-scene'+(state.rules>=20?' rarity-discovery discovery-'+session.rarity:'')+(minimal?' visual-first-reward':'')} aria-labelledby="reward-scene-title" onCancel={e=>{e.preventDefault();if(inspected)setInspected(undefined);else onClose()}}>
 <header className="reward-scene-header"><button className="scene-close" aria-label="Return to ring" onClick={onClose}>×</button><div className="scene-souls"><StatIcon kind="souls"/><strong>{state.souls}</strong></div><h2 id="reward-scene-title">{title}</h2><span className={'scene-rarity rarity-'+session.rarity}>{session.rarity}</span>{canReroll&&<button className="scene-reroll" disabled={!reroll} onClick={()=>reroll&&onAction(reroll)}><span aria-hidden="true">↻</span> {minimal?<span className="visual-sr">Reroll</span>:"Reroll"} <StatIcon kind="souls"/>{rerollCost(session,economyForRules(state.rules,state.config?.difficulty,state.config?.mode))}</button>}</header>
 <div className="reward-stage">{state.rules>=20&&<div key={session.id+':'+session.revision} className={"discovery-halo"+(state.rules>=30&&session.rarity==="legendary"?" legendary-reveal":"")} aria-hidden="true"/>}
 {error&&<p className="scene-error" role="alert">{error}</p>}
 <div className={'reward-offers count-'+session.offers.length}>
 {session.offers.map(o=>{const item=items.find(i=>i.id===o.item)!,old=items.find(i=>i.id===state.gear[item.slot]),c=commands.find(c=>c.action==='reward-choose'&&c.offer===o.id),h=equipmentHealth(state,item),sold=session.consumed.includes(o.id),effects=artifactDetails(item,state).effects.filter(e=>!e.startsWith('Charge:')),synergies=relicSynergies(item,state);
 return <div key={o.id} className={'reward-pair '+(selected===o.id?'is-selected':'')} data-selected={selected===o.id} onPointerEnter={()=>setSelected(o.id)}>
 <CurrentRelic item={old} slot={item.slot} state={state}/><span className="replacement-arrow" aria-hidden="true">↶</span>
 <div className={minimal?"offer-shell": "offer-shell legacy-shell"}><button className={'offer-card rarity-'+(item.rarity??'common')} data-offer={o.id} aria-label={(session.kind==='shop'?'Buy ':'Choose ')+item.name} aria-describedby={minimal?'offer-description-'+o.id:undefined} disabled={!c} onFocus={()=>setSelected(o.id)} onClick={()=>c&&onAction(c)}>
 <SlotMedallion slot={item.slot}/><div className="offer-illustration">{state.rules>=20&&item.rarity&&item.rarity!=='common'&&<span className="relic-glimmer" aria-hidden="true"/>}<ArtifactArt slot={item.slot} itemId={item.id}/></div>
 <div className="offer-corners">{itemValues(item,state).map(v=><StatBadge key={v.kind} {...v} signed/>)}</div>
 <div className="offer-name">{item.name}{minimal&&<span className="rarity-pips" role="img" title={item.rarity??"common"} aria-label={item.rarity??"common"}>{Array.from({length:({common:1,rare:2,epic:3,legendary:4}[item.rarity??"common"]??1)},(_,i)=><span aria-hidden="true" key={i}>◆</span>)}</span>}</div>{state.rules>=20&&<span className="offer-rarity-name">{item.rarity??'common'} · {slotNames[item.slot]}</span>}
 <div className="offer-effects">{minimal?<><EffectGlyphs item={item} state={state}/>{synergies.length>0&&<span className="relic-synergy" data-synergy={item.id} title={synergies.map(synergyText).join(' ')}><Glyph kind="bind" label={synergies.map(synergyText).join(' ')}/><Glyph kind={synergies[0].glyph} value={synergies.length>1?synergies.length:undefined}/></span>}</>:<>{effects.map((e,i)=><span key={i}>{e}</span>)}{synergies.map((link,i)=><span className="synergy-detail" key={'link-'+i}>{synergyText(link)}</span>)}</>}</div>
 {(h.delta!==0||(state.rules>=20&&state.rules<24))&&<div className={'offer-health '+(h.lethal?'fatal':h.delta===0?'unchanged':'')} data-health-comparison={item.id} role="group" aria-label={'Current HP '+state.hp+' / '+state.maxHp+'; After equipping '+h.hp+' / '+h.maxHp}><StatIcon kind="health"/>{h.delta===0?(minimal?'±0':'Health unchanged'):state.hp+'/'+state.maxHp+' → '+h.hp+'/'+h.maxHp}{h.lethal&&<strong> FATAL</strong>}</div>}
 <div className="offer-accept">{sold?'Purchased':!c?(session.kind==='shop'&&o.price>state.souls?(minimal?<span className="unaffordable" role="img" title={"Need "+(o.price-state.souls)+" more souls"} aria-label={"Need "+(o.price-state.souls)+" more souls"}><Glyph kind="lock" value={'−'+(o.price-state.souls)}/></span>:'Need '+(o.price-state.souls)+' more'):'Unavailable'):session.kind==='shop'?'Buy':'Equip'}{o.price>0&&<span><StatIcon kind="souls"/> {o.price}</span>}</div>
 </button>{minimal&&<span className="visual-sr" id={'offer-description-'+o.id}>{[slotNames[item.slot],item.rarity??'common',old?'Replaces '+old.name:'Empty slot',...effects,...synergies.map(synergyText),...itemValues(item,state).map(v=>statLabels[v.kind]+' '+v.value),h.delta!==0?'Health after equipping '+h.hp+' of '+h.maxHp:'',h.lethal?'Fatal equipment change':'',session.kind==='shop'?'Price '+o.price+' souls':''].filter(Boolean).join('. ')}</span>}{minimal&&<button type="button" className="offer-info" aria-label={"Inspect "+item.name} title={"Inspect "+item.name} onFocus={()=>setSelected(o.id)} onClick={()=>{setSelected(o.id);setInspected(item)}}><Glyph kind="info"/></button>}</div></div>})}
 </div>
 <div className="scene-choice"><span className="choice-signpost" aria-hidden="true">{session.offers.length>1?'‹ Choose ›':'Choose'}</span><button className="scene-discard" disabled={!abandon} onClick={()=>abandon&&onAction(abandon)} aria-label="Abandon reward"><b aria-hidden="true">×</b><span>{minimal?'Skip':session.offers.length===2?'Discard both':'Discard'}</span></button>{active&&<div className="selected-note" aria-live="polite">{health?.lethal?'Fatal equipment change — ends your run':projected?.lethalRisk?'Danger — this turn could kill you':!command?(minimal?'': 'Offer unavailable'):minimal?null:<>{slotNames[active.slot]} · {state.gear[active.slot]?'Replace':'Fill slot'}</>}</div>}</div>
 </div>
 <footer className="scene-player" aria-label="Equipment preview">
 <div className="scene-player-health"><div className="scene-health-bar"><span style={{width:Math.max(0,state.hp/Math.max(1,state.maxHp)*100)+'%'}}/></div><StatIcon kind="health"/><b>{state.hp} / {state.maxHp}</b>{health&&health.delta!==0&&<b className={health.delta>0?'gain':'loss'} data-preview-health>→ {health.hp} / {health.maxHp}</b>}</div>
 <div className="scene-player-stats">{differences.map(d=><div className="scene-stat" key={d.kind} title={statLabels[d.kind]}><StatBadge kind={d.kind} value={['crit','dodge','stealth'].includes(d.kind)?d.before+'%':d.before}/>{d.before!==d.after&&<b className={d.after>d.before?'gain':'loss'} data-stat-delta={d.kind}>{d.after>d.before?'+':''}{d.after-d.before}{['crit','dodge','stealth'].includes(d.kind)?'%':''}</b>}</div>)}<StatBadge kind="shield" value={state.shield}/><StatBadge kind="poison" value={state.poison}/><StatBadge kind="curse" value={curseChance(current)+'%'}/></div>
 <div className="scene-inventory" role="group" aria-label="Current inventory">{slots.map(slot=>{const item=items.find(i=>i.id===state.gear[slot]);return <div key={slot} className={'scene-slot '+(active?.slot===slot?'replacement-slot':'')} title={slotNames[slot]+': '+(item?.name??'Empty')} role="img" aria-label={slotNames[slot]+': '+(item?.name??'Empty')+(active?.slot===slot?'. Replacement slot':'')}><ArtifactArt slot={slot} itemId={item?.id}/></div>})}</div>
 </footer>{inspected&&<RelicInspection item={inspected} state={state} onClose={()=>setInspected(undefined)}/>}</dialog>
}


function RelicInspection({item,state,onClose}:{item:Item;state:State;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;dialog?.showModal();return()=>dialog?.close()},[]);
 const details=artifactDetails(item,state);
 return <dialog ref={ref} className="relic-info-dialog" aria-label={'Details for '+item.name} onCancel={e=>{e.preventDefault();e.stopPropagation();onClose()}}><button autoFocus className="scene-close" aria-label="Close relic details" onClick={onClose}>×</button><ArtifactArt slot={item.slot} itemId={item.id}/><h2>{item.name}</h2><small>{slotNames[item.slot]} · {item.rarity??'common'}</small><div className="relic-info-values">{itemValues(item,state).map(v=><StatBadge key={v.kind} {...v} signed/>)}</div><EffectGlyphs item={item} state={state}/>{details.effects.map((effect,i)=><p key={i}>{effect}</p>)}{relicSynergies(item,state).map((link,i)=><p className="synergy-detail" key={i}><Glyph kind={link.glyph}/> {synergyText(link)}</p>)}{!details.effects.length&&<p>Passive equipment. Listed stats apply while equipped.</p>}</dialog>
}
