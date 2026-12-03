import {legendaryDescription} from '../../packages/engine/legendary-effects.ts';
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArtifactArt} from './ArtifactArt.tsx';
import {slotNames,type Item,type Slot,type Stats} from '../../packages/content/index.ts';
import {referenceEffects,referenceItemStats} from '../../packages/engine/reference-effects.ts';
import {activeEffect,arsenalDescriptions} from '../../packages/engine/arsenal-effects.ts';
import {bookCharge,spellRecharge,type State} from '../../packages/engine/index.ts';

const names:Record<keyof Stats,string>={attack:'Attack',armor:'Defense',speed:'Speed',clarity:'Clarity',health:'Max health',evade:'Stealth',stealth:'Stealth',crit:'Critical chance',dodge:'Dodge chance',shield:'Shield'};
const percent=new Set(['evade','stealth','crit','dodge']);
export function artifactDetails(item:Item,state:State){
 const values=Object.entries(referenceItemStats(item,state.rules)).filter(([,v])=>v!==0).map(([k,v])=>({label:names[k as keyof Stats],value:(v>0?'+':'')+v+(percent.has(k)?'%':'')}));
 const effects=state.rules>=9?(item.effects??[]).filter(e=>e.kind!=='freeze'||state.rules>=12).map(e=>{
  switch(e.kind){
   case 'poison':return 'On hit: inflict '+e.amount+' poison on a surviving enemy.';
   case 'heal':return 'On credited kill: restore up to '+e.amount+' health.';
   case 'shield':return 'On credited kill: gain '+e.amount+' shield.';
   case 'cleanse':return 'On credited kill: remove all your poison.';
   case 'freeze':return 'On credited kill: freeze an adjacent hostile creature for '+e.amount+' turns (ends early when struck).';
  }
 }):[];
 if(state.rules>=17){
  if(item.effects?.some(e=>e.kind==='freeze')){const i=effects.findIndex(e=>e?.includes('freeze'));if(i>=0)effects[i]='On credited kill: freeze an adjacent hostile until struck.'}
  effects.push(...(referenceEffects[item.id]??[]));if(item.id==='deep-vessel')effects.push('Melee hit: transform surviving ordinary creature once, retaining its relative health.');
 }
 if(state.rules>=19){
  effects.push(...(arsenalDescriptions[item.id]??[]));const legendary=legendaryDescription(state,item.id);if(legendary)effects.push(legendary);
  const active=activeEffect(item.id,state.rules);if(active){effects.push(active.description+(active.charge?' Recharges after '+active.charge+' attacks.':' Consumed on use.')+' Free action.');if(item.slot==='spellbook'&&state.gear.spellbook===item.id)effects.push('Charge: '+(state.spellCharge??0)+' / '+active.charge);}
 }else if(item.slot==='spellbook'){
  effects.push(state.rules>=9?'Cast: deal 5 defense-ignoring damage to one adjacent enemy. Recharges after '+spellRecharge+' attacks.'+(state.rules>=17?' Free action.':''):'Cast: deal 3 damage to adjacent enemies; 3-turn recharge.');
  effects.push(state.rules>=9?'Charge: '+(state.spellCharge??0)+' / '+spellRecharge:state.spellReady>state.turn?'Recharge: '+(state.spellReady-state.turn)+' turns':'Ready to cast.');
 }else if(item.slot==='scroll')effects.push('Read once: gain 4 shield and remove all your poison.'+(state.rules>=17?' Free action.':''));
 return {values,effects};
}
type Props={slot:Slot;item?:Item;state:State;active:boolean;large:boolean;reduced?:boolean;blocked:boolean;onActivate:()=>void};
export function EquippedArtifact({slot,item,state,active,large,reduced=false,blocked,onActivate}:Props){
 const id=useId(),anchor=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
 const [hover,setHover]=useState(false),[focused,setFocused]=useState(false),[pinned,setPinned]=useState(false),[dismissed,setDismissed]=useState(false);
 const open=!!item&&!blocked&&!dismissed&&(hover||focused||pinned);
 const details=item?artifactDetails(item,state):undefined;
 useLayoutEffect(()=>{
  if(!open)return;
  const position=()=>{
   const a=anchor.current?.getBoundingClientRect(),el=panel.current;if(!a||!el)return;
   const vp=window.visualViewport;const left=vp?.offsetLeft??0,top=vp?.offsetTop??0,w=vp?.width??window.innerWidth,h=vp?.height??window.innerHeight;
   const margin=10;el.style.maxWidth=Math.max(140,w-2*margin)+'px';el.style.maxHeight=Math.max(120,h-2*margin)+'px';
   const bounds=el.getBoundingClientRect(),width=bounds.width,height=bounds.height;
   const x=Math.max(left+margin,Math.min(a.left+(a.width-width)/2,left+w-margin-width));
   const above=a.top-top-margin;
   const y=above>=height+8?a.top-height-8:a.bottom+height+8<=top+h-margin?a.bottom+8:Math.max(top+margin,Math.min(a.top-height-8,top+h-margin-height));
   el.style.left=x+'px';el.style.top=y+'px';
  };
  position();window.addEventListener('resize',position);window.addEventListener('scroll',position,true);window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
  const hide=(e:PointerEvent)=>{if(!anchor.current?.contains(e.target as Node)){setPinned(false);setFocused(false)}};
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setPinned(false);setDismissed(true);e.stopPropagation();e.preventDefault()}};
  document.addEventListener('pointerdown',hide,true);document.addEventListener('keydown',escape,true);
  return()=>{window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);document.removeEventListener('pointerdown',hide,true);document.removeEventListener('keydown',escape,true)};
 },[open,item?.id,state.turn,large]);
 const priorItem=useRef(item?.id);const [equipPulse,setEquipPulse]=useState(0);
 useEffect(()=>{if(priorItem.current!==item?.id){priorItem.current=item?.id;if(item&&state.rules>=30&&!reduced)setEquipPulse(n=>n+1);else setEquipPulse(0)}else if(reduced)setEquipPulse(0)},[item?.id,state.rules,reduced]);
 const charge=slot==='spellbook'&&item&&state.rules>=29?bookCharge(state):0;
 const accessible=details?[item!.rarity??'common',...details.values.map(v=>v.label+' '+v.value),...details.effects].join('. '):'Empty slot';
 return <>
 <button type="button" ref={anchor} className={'artifact-slot '+(item?'filled ':'')+(['spellbook','scroll'].includes(slot)?'active-slot':'')+(state.rules>=29&&active?' artifact-ready':'')} aria-label={slotNames[slot]+': '+(item?.name??'Empty')+(active?' · '+(slot==='spellbook'?'Cast':'Read'):'')} aria-describedby={id+'-description'}
 onPointerEnter={e=>{if(e.pointerType!=='touch'){setHover(true);setDismissed(false)}}} onPointerLeave={()=>{setHover(false);setPinned(false)}}
 onFocus={()=>{setFocused(true);setDismissed(false)}} onBlur={()=>{setFocused(false);setPinned(false)}}
 onClick={()=>{if(active){setDismissed(true);setPinned(false);onActivate()}else if(item){setPinned(!pinned);setDismissed(pinned)}else onActivate()}}>
 <ArtifactArt slot={slot} itemId={item?.id}/>{equipPulse>0&&<span key={equipPulse} className="equip-pulse" aria-hidden="true" onAnimationEnd={()=>setEquipPulse(0)}/ >}{charge>0&&<span className="spell-charge-meter" aria-label={Math.min(state.spellCharge??0,charge)+" of "+charge+" charges"}>{Array.from({length:charge},(_,i)=><i key={i} data-filled={i<(state.spellCharge??0)}/>)}</span>}<small>{slot==='spellbook'&&item&&state.rules>=9?(state.spellCharge??0)<bookCharge(state)?'Charge '+(state.spellCharge??0)+'/'+bookCharge(state):state.rules>=29&&!active?'Ready':'Cast':slot==='spellbook'&&item?Math.max(0,state.spellReady-state.turn)>0?'Recharge '+(state.spellReady-state.turn):'Cast':slot==='scroll'&&item?'Read':slotNames[slot]}</small>{item&&<i className="equipped-dot" aria-hidden="true"/>}
 </button>
 <span className="artifact-sr-description" id={id+'-description'}>{accessible}</span>
 {open&&item&&details&&createPortal(<div ref={panel} role="tooltip" className={'equipped-artifact-tooltip rarity-'+(item.rarity??'common')+(large?' tooltip-large':'')} data-artifact-tooltip={item.id} aria-hidden="true">
 <div className="artifact-tooltip-heading"><ArtifactArt slot={slot} itemId={item.id}/><div><strong>{item.name}</strong><small>{slotNames[slot]} · {item.rarity??'common'} · Equipped</small></div></div>
 {details.values.length>0&&<dl>{details.values.map((v,i)=><React.Fragment key={i}><dt>{v.label}</dt><dd className={v.value.startsWith('-')?'loss':'gain'}>{v.value}</dd></React.Fragment>)}</dl>}
 {details.effects.map((effect,i)=><p key={i}>{effect}</p>)}
 {!details.effects.length&&<p className="artifact-tooltip-muted">Passive equipment. Its listed stats apply while equipped.</p>}
 </div>,document.body)}
 </>;
}
