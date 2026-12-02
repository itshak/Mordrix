import type {OutcomeEvent,State} from '../engine/index.ts';
// Deterministic, bounded particles. Presentation never uses the engine RNG.
export type BurstKind='ranged'|'explosion'|'poison'|'soul'|'oracle'|'critical'|'guard'|'heal'|'summon';
export const burstStyle={
 ranged:{color:'#ffdfac',duration:340,count:10,spread:.52},
 explosion:{color:'#ffae65',duration:620,count:28,spread:1.8},
 poison:{color:'#9bd96d',duration:630,count:20,spread:.85},
 soul:{color:'#c9b4ff',duration:560,count:22,spread:1.3},
 oracle:{color:'#e8a6ff',duration:680,count:28,spread:2.1},
 critical:{color:'#ffe19c',duration:470,count:24,spread:1.1},
 guard:{color:'#b9e8ff',duration:360,count:12,spread:.65},
 heal:{color:'#91ffd3',duration:620,count:20,spread:.78},
 summon:{color:'#caadff',duration:650,count:24,spread:1.05}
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


export type MotionCue={kind:BurstKind;source:string;target:string};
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
  else if(e.type==='reaction'&&e.kind==='parry')cues.push({kind:'guard',source:e.target,target:e.target});
 }
 const priority:Record<BurstKind,number>={oracle:0,explosion:1,critical:2,ranged:3,guard:4,heal:5,summon:6,soul:7,poison:8};
 const seen=new Set<string>();
 return cues.sort((a,b)=>priority[a.kind]-priority[b.kind]).filter(c=>{const key=c.kind+':'+c.source;if(seen.has(key))return false;seen.add(key);return true}).slice(0,4);
}
/** Normalized, bounded choreography for finite spring-driven effects. */
export function burstFrame(kind:BurstKind,t:number){
 t=Math.max(0,Math.min(1,t));
 const fade=(1-t)**1.3,projectile=kind==='ranged',ward=kind==='guard',rise=kind==='heal'||kind==='summon';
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
