import {nextEnemyIntent,phaseShielded} from '../engine/encounters.ts';
import type {OutcomeEvent,State} from '../engine/index.ts';
// Deterministic, bounded particles. Presentation never uses the engine RNG.
export type BurstKind='ranged'|'explosion'|'poison'|'soul'|'oracle'|'critical'|'guard'|'heal'|'summon'|'parry';
export const burstStyle={
 ranged:{color:'#ffdfac',duration:340,count:10,spread:.52},
 explosion:{color:'#ffae65',duration:620,count:28,spread:1.8},
 poison:{color:'#9bd96d',duration:630,count:20,spread:.85},
 soul:{color:'#c9b4ff',duration:560,count:22,spread:1.3},
 oracle:{color:'#e8a6ff',duration:680,count:28,spread:2.1},
 critical:{color:'#ffe19c',duration:470,count:24,spread:1.1},
 guard:{color:'#b9e8ff',duration:360,count:12,spread:.65},
 heal:{color:'#91ffd3',duration:620,count:20,spread:.78},
 summon:{color:'#caadff',duration:650,count:24,spread:1.05},
 parry:{color:'#c5f1ff',duration:430,count:16,spread:.85}
} as const;
export function particleOffsets(kind:BurstKind){
 const {count,spread}=burstStyle[kind];const offsets=new Float32Array(count*3);
 for(let i=0;i<count;i++){const a=i*2.399963,r=spread*(.35+(i%7)/10);offsets[i*3]=Math.sin(a)*r;offsets[i*3+1]=.18+(i%5)*.17;offsets[i*3+2]=Math.cos(a)*r}
 return offsets;
}

/** A single phase flourish, not a burst for each ordinary countdown tick. */
export function oraclePhaseSources(before:State,after:State,events:readonly OutcomeEvent[]){
 if(before.rules<20||before.campaign?.visit.type!=='dusk'||before.campaign.visit.id!==after.campaign?.visit.id)return [];
 return [...new Set(events.filter(e=>e.type==='boss-phase'&&e.stage===2&&before.ring.some(c=>c.id===e.source&&!c.obscured&&c.ref==='dusk-oracle'&&(c.bossStage??1)<2)).map(e=>e.source))];
}


export type MotionCue={kind:BurstKind;source:string;target:string;delay?:number};
/** Prioritize resolved outcomes, cap concurrent bursts, and never expose hidden creatures. */
export function motionCues(before:State,after:State,events:readonly OutcomeEvent[]):MotionCue[]{
 if(before.rules<20||before.campaign?.visit.id!==after.campaign?.visit.id)return [];
 const cues:MotionCue[]=oraclePhaseSources(before,after,events).map(id=>({kind:'oracle',source:id,target:id}));
 const visible=(id:string)=>!before.ring.some(c=>c.id===id&&c.obscured)&&!after.ring.some(c=>c.id===id&&c.obscured);
 for(const e of events){
  if(!visible(e.source)||!visible(e.target))continue;
  if(e.type==='damage'){
   if(e.hpBefore!==e.hpAfter){
    if(e.critical&&e.source==='player')cues.push({kind:'critical',source:e.target,target:e.target});
    else if(e.kind==='ranged'||e.kind==='explosion'||e.kind==='poison'||e.kind==='soul')cues.push({kind:e.kind,source:e.kind==='poison'?e.target:e.source,target:e.target});
   }else if(e.amount===0&&e.source==='player'&&e.kind==='physical')cues.push({kind:'guard',source:e.target,target:e.target});
  }else if(e.type==='heal'&&e.hpAfter>e.hpBefore)cues.push({kind:'heal',source:e.target,target:e.target});
  else if(e.type==='spawn')cues.push({kind:'summon',source:e.target,target:e.target});
  else if(e.type==='reaction'&&e.kind==='parry')cues.push({kind:before.rules>=30?'parry':'guard',source:e.target,target:e.target});
  else if(before.rules>=22&&e.type==='status'&&e.kind==='poison'&&e.after>e.before)cues.push({kind:'poison',source:e.target,target:e.target});
  else if(before.rules>=22&&e.type==='reaction'&&e.kind==='dodge'&&e.target==='player'){
   const source=before.ring.find(c=>c.id===e.source);
   if(source&&nextEnemyIntent(before,source,after.turn)?.kind==='ranged')cues.push({kind:'ranged',source:e.source,target:e.target});
  }
 }
 if(before.rules>=22){
  // Detonations follow the resolved journal, not target order or RNG. Each
  // visible source gets one shockwave even when it hits multiple creatures.
  const blasts=[...new Set(cues.filter(c=>c.kind==='explosion').map(c=>c.source))];
  const explosionCues=blasts.slice(0,4).map((source,i):MotionCue=>({kind:'explosion',source,target:source,delay:i*120}));
  const order:Record<BurstKind,number>={oracle:0,explosion:1,critical:2,ranged:3,guard:4,parry:4,heal:5,summon:6,soul:7,poison:8};
  const others=cues.filter(c=>c.kind!=='explosion').sort((a,b)=>order[a.kind]-order[b.kind]).map(c=>({...c,delay:0}));
  const seen=new Set<string>();
  return [...explosionCues,...others.filter(c=>{const key=c.kind+':'+c.source+':'+c.target;if(seen.has(key))return false;seen.add(key);return true})].slice(0,6);
 }
 const priority:Record<BurstKind,number>={oracle:0,explosion:1,critical:2,ranged:3,guard:4,parry:4,heal:5,summon:6,soul:7,poison:8};
 const seen=new Set<string>();
 return cues.sort((a,b)=>priority[a.kind]-priority[b.kind]).filter(c=>{const key=c.kind+':'+c.source;if(seen.has(key))return false;seen.add(key);return true}).slice(0,4);
}
/** Normalized, bounded choreography for finite spring-driven effects. */
export function burstFrame(kind:BurstKind,t:number){
 t=Math.max(0,Math.min(1,t));
 const fade=(1-t)**1.3,projectile=kind==='ranged',ward=kind==='guard'||kind==='parry',rise=kind==='heal'||kind==='summon';
 return {opacity:Math.min(1,t*9)*fade*.85,particles:Math.min(1,t*7)*fade,
  scale:projectile?.65+Math.sin(Math.PI*t)*.55:ward?.8+.55*t:.32+(kind==='oracle'?3.0:2.15)*t,
  lift:rise?.8*t:kind==='explosion'?-.45*t*t:0,
  rotation:ward?0:kind==='oracle'?t*Math.PI:rise?t*.8:0};
}
export function defeatFrame(t:number){
 t=Math.max(0,Math.min(1,t));
 // Small recoil, then lift, tip and dissolve. No timing dependency on gameplay.
 return {scale:t<.16?1+.07*Math.sin(t/.16*Math.PI):Math.max(0,1-((t-.16)/.84)**1.4),
  opacity:Math.min(1,(1-t)*1.8),lift:.85*t,tilt:-.12-.36*t,roll:.20*Math.sin(Math.PI*t)};
}


/** Card acting is derived from resolved events, not predictions of future attacks. */
export type ActorMotionKind='lunge'|'fire'|'advance'|'retreat'|'blink'|'arm'|'guard'|'open'|'summon'|'stagger'|'venom'|'phase';
export type ActorCue={id:string;kind:ActorMotionKind;direction:1|-1};
const actorPriority:Record<ActorMotionKind,number>={lunge:0,fire:1,arm:2,blink:3,summon:4,guard:5,open:6,stagger:7,advance:8,retreat:9,venom:-1,phase:6};
export function actorCues(before:State,after:State,events:readonly OutcomeEvent[]):ActorCue[]{
 if(before.rules<20||before.campaign?.visit.id!==after.campaign?.visit.id)return [];
 const candidates:ActorCue[]=[];
 const add=(id:string,kind:ActorMotionKind,direction:1|-1=1)=>{
  const a=before.ring.find(c=>c.id===id),b=after.ring.find(c=>c.id===id);
  if(a?.kind==='enemy'&&b&&!a.obscured&&!b.obscured)candidates.push({id,kind,direction});
 };
 for(const e of events){
  if(e.type==='movement'){
   const c=before.ring.find(x=>x.id===e.source);
   const i=c&&nextEnemyIntent(before,c,after.turn);
   const n=before.ring.length,direction=(e.to-e.from+n)%n===1?1:-1;
   add(e.source,i?.reason==='teleport'?'blink':i?.reason==='flee'||i?.reason==='retreat'||i?.reason==='Retreating'?'retreat':'advance',direction);
  }else if(e.type==='damage'){
   if(e.target==='player'&&(e.kind==='physical'||e.kind==='piercing'))add(e.source,'lunge');
   if(e.target==='player'&&e.kind==='ranged')add(e.source,'fire');
   if(e.hpAfter<e.hpBefore&&e.source!=='player')add(e.target,'stagger');
  }else if(before.rules>=22&&e.type==='status'&&e.kind==='poison'&&e.after>e.before)add(e.source,'venom');
  else if(e.type==='reaction'&&e.target==='player'){
   if(e.kind==='dodge'){const c=before.ring.find(x=>x.id===e.source);const intent=c&&nextEnemyIntent(before,c,after.turn);add(e.source,intent?.kind==='ranged'?'fire':'lunge');}
   if(e.kind==='parry')add(e.source,'lunge');
  }else if(e.type==='countdown'&&e.before===0&&e.after>0)add(e.source,'arm');
  else if(e.type==='stance')add(e.source,e.guarded?'guard':'open');
  else if(e.type==='spawn')add(e.source,'summon');
 }
 if(before.rules>=22&&after.turn>before.turn)for(const c of before.ring){
  const next=after.ring.find(x=>x.id===c.id);
  if(next&&c.breed==='phaser'&&phaseShielded(before,c)!==phaseShielded(after,next))add(c.id,'phase');
 }
 const seen=new Set<string>();
 return candidates.sort((a,b)=>actorPriority[a.kind]-actorPriority[b.kind]).filter(c=>{if(seen.has(c.id))return false;seen.add(c.id);return true}).slice(0,5);
}
export const actorDuration:Record<ActorMotionKind,number>={lunge:440,fire:360,advance:360,retreat:360,blink:410,arm:560,guard:380,open:380,summon:570,stagger:320,venom:440,phase:420};
export function actorFrame(kind:ActorMotionKind,t:number,direction:1|-1=1){
 t=Math.max(0,Math.min(1,t));
 const pulse=Math.sin(Math.PI*t),snap=Math.sin(Math.PI*Math.min(1,t*1.65))*(1-t),wobble=Math.sin(t*Math.PI*4)*(1-t)*pulse;
 const result={radial:0,lift:0,roll:0,pitch:0,scale:1,glow:0};
 if(t===0||t===1)return result;
 if(kind==='lunge'){result.radial=t<.23?.25*Math.sin(t/.23*Math.PI):-.62*Math.sin((t-.23)/.77*Math.PI)*(1-t*.35);result.pitch=.17*pulse;result.roll=.035*wobble}
 if(kind==='fire'){result.radial=.26*snap;result.pitch=-.14*snap;result.glow=.38*pulse}
 if(kind==='advance'||kind==='retreat'){result.lift=.18*pulse;result.roll=direction*.095*pulse;result.pitch=kind==='advance'?.07*pulse:-.05*pulse}
 if(kind==='blink'){result.scale=1-.16*pulse;result.lift=.29*pulse;result.glow=.42*pulse}
 if(kind==='arm'){result.scale=1+.075*pulse+.035*wobble;result.roll=.12*wobble;result.glow=.65*pulse}
 if(kind==='guard'||kind==='open'){result.pitch=(kind==='guard'?-1:1)*.14*pulse;result.scale=1+(kind==='guard'?.045:-.045)*pulse;result.glow=kind==='guard'?.32*pulse:0}
 if(kind==='summon'){result.lift=.32*pulse;result.scale=1+.065*pulse;result.glow=.48*pulse}
 if(kind==='venom'){result.radial=-.38*pulse;result.pitch=.14*pulse;result.roll=.075*wobble;result.glow=.45*pulse}
 if(kind==='phase'){result.scale=1-.12*pulse;result.lift=.20*pulse;result.roll=.04*wobble;result.glow=.55*pulse}
 if(kind==='stagger'){result.radial=.19*snap;result.roll=.12*wobble}
 return result;
}


/** Preserve the exact prior target when the shortest arc is numerical noise.
 * React Spring's distance-relative precision can otherwise be smaller than a
 * representable double increment, leaving a stationary card perpetually awake.
 */
export function unwrapCardAngle(previous:number,angle:number){
 const delta=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous));
 return Math.abs(delta)<1e-9?previous:previous+delta;
}

export type CollateralCue={id:string;delay:number};
/** Actual visible enemy deaths only, not every card removed by navigation. */
export function collateralCues(before:State,after:State,events:readonly OutcomeEvent[],primary?:string):CollateralCue[]{
 if(before.rules<22||before.campaign?.visit.id!==after.campaign?.visit.id)return [];
 const blasts=motionCues(before,after,events).filter(c=>c.kind==='explosion');
 const seen=new Set<string>();const cues:CollateralCue[]=[];
 for(const e of events){if(e.type!=='death'||e.target===primary||seen.has(e.target)||after.ring.some(c=>c.id===e.target))continue;
  const old=before.ring.find(c=>c.id===e.target&&c.kind==='enemy'&&!c.obscured);if(!old)continue;
  const blast=blasts.find(c=>c.source===e.target)??blasts.find(c=>c.source===e.source);
  seen.add(e.target);cues.push({id:e.target,delay:blast?(blast.delay??0)+100:0});
 }
 return cues.slice(0,4);
}

/** Resource cards lift toward the player rather than dying like enemies. */
export function collectionFrame(t:number){
 t=Math.max(0,Math.min(1,t));
 const lift=Math.sin(Math.PI*t)*.45+1.05*t;
 return {scale:t<.25?1+.12*Math.sin(t/.25*Math.PI/2):1.12*(1-((t-.25)/.75)**1.35),opacity:Math.min(1,(1-t)*2.2),lift,tilt:-.12+.32*t,roll:.08*Math.sin(Math.PI*t),forward:.7*t};
}
