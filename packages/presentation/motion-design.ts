import type {OutcomeEvent,State} from '../engine/index.ts';
// Deterministic, bounded particles. Presentation never uses the engine RNG.
export type BurstKind='ranged'|'explosion'|'poison'|'soul'|'oracle';
export const burstStyle={
 ranged:{color:'#ffdfac',duration:340,count:10,spread:.52},
 explosion:{color:'#ffae65',duration:620,count:28,spread:1.8},
 poison:{color:'#9bd96d',duration:630,count:20,spread:.85},
 soul:{color:'#c9b4ff',duration:560,count:22,spread:1.3},
 oracle:{color:'#e8a6ff',duration:680,count:28,spread:2.1}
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
