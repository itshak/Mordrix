import {stats,creatureStats,neighbors,legal,type Card,type State,type OutcomeEvent,type DamageEvent} from '../engine/index.ts';
import {breed} from '../engine/dungeon-design.ts';
import {hasModifier} from '../engine/modes.ts';
import {cachedPreview} from './preview-cache.ts';
import {nextEnemyIntent,phaseShielded,intentText,enemyDefense,isNeutral} from '../engine/encounters.ts';
/** Marked positions are public only when the charging Oracle is visible. */
export function oracleMark(s:State,c:Card):number|undefined{
 if(s.rules<20||c.obscured||s.campaign?.visit.type!=='dusk')return;
 return s.ring.find(b=>!b.obscured&&b.ref==='dusk-oracle'&&b.bossCharge&&b.bossMarks?.includes(c.id))?.bossCharge;
}
export type Telegraph={mark:string;title:string;detail:string;tone:string;urgent:boolean};
export function tacticalTelegraph(s:State,c:Card):Telegraph|undefined{
 if(s.rules<20||c.obscured||c.kind!=='enemy')return;
 const i=nextEnemyIntent(s,c,s.turn+1);if(!i)return;
 const make=(mark:string,title:string,tone:string,urgent=false):Telegraph=>({mark,title,detail:intentText(i),tone,urgent});
 if(c.frozen)return make('❄','Frozen','#a8e7ff');
 if(c.awaken)return make('◷','Wake in '+c.awaken,'#a8e7ff');
 if(phaseShielded(s,c))return make('◐','Shield · '+(3-(s.turn+1)%3)+' turns','#b9d8ff');
 if(c.breed==='phaser'&&!c.elite)return make('◉','Vulnerable now','#a9e9c7');
 if(i.kind==='detonate')return make('✹','Detonates next','#ff9a87',true);
 if(i.kind==='arm')return make('✹','Arms fuse next','#ffcb91',true);
 if(i.kind==='countdown')return make('✹','Fuse · '+(c.countdown??2),'#ffcb91',true);
 if(s.rules>=28&&c.elite==='farshot'&&i.kind!=='ranged')return make('➶',i.kind==='move'?'Retreating':i.reason==='Out of range'?'Out of range':'Retreat blocked','#a9e9c7');
 if(i.kind==='ranged')return make('➶','Shot · '+i.amount,'#ffbc91',true);
 if(i.kind==='pulse')return make('◎','Soul pulse · '+i.amount,'#d2b9ff',true);
 if(i.kind==='periodic-strike')return make('⚔','Strikes next','#ffbc91',true);
 if(s.rules>=21&&['bead','colossal','spore'].includes(c.breed??'')&&i.kind==='move')return make('✹','Explosive pursuer','#ffcb91');
 if(s.rules>=21&&['archer','sniper'].includes(c.breed??'')&&i.kind==='wait')return make('➶',i.reason,'#e6d2ad');
 if(s.rules>=21&&['vessel','furnace'].includes(c.breed??''))return make('✹','Explodes on death','#ffcb91');
 if(i.kind==='move')return make('➤',i.reason==='flee'?'Fleeing':i.reason==='teleport'?'Teleporting':'Advancing','#e6d2ad');
 if(i.kind==='block')return make('⬟','Blocks passage','#d5c9b5');
 if(i.kind==='stance')return make('◐',c.guarded?'Guarded':'Exposed','#c7d9e5');
 if(i.kind==='summon')return make('✦','Summons next','#d2b9ff',true);
 if(c.ref==='dusk-oracle'&&(c.bossStage??1)>=2){
  if(c.bossStun)return make('◉','Stunned · '+c.bossStun,'#a9e9c7');
  return c.bossCharge?make('◎','Marked strike · '+c.bossCharge,'#efb4ff',true):make('◎','Marks positions next','#efb4ff',true);
 }
 if(i.kind==='boss-release')return make('✹','Radiance · '+i.amount,'#ffbc91',true);
 return make('·',i.reason,'#ddd1bc');
}
// Presentation-only aggregation: preserve the engine's exact event journal.
// Sum consecutive damage of the same kind to the same target within one action.
export function compactFeedback(events:readonly OutcomeEvent[]):OutcomeEvent[]{
 const out:OutcomeEvent[]=[];const damage=new Map<string,number>();
 for(const e of events){
  if(e.type==='damage'){
   const key=[e.source,e.target,e.kind,!!e.critical].join('|'),at=damage.get(key);
   if(at!==undefined){const previous=out[at] as DamageEvent;if(previous.hpAfter===e.hpBefore){out[at]={...previous,amount:previous.amount+e.amount,mitigated:previous.mitigated+e.mitigated,hpAfter:e.hpAfter};continue}}
   damage.set(key,out.length);out.push(e);continue;
  }
  if(e.type==='movement'||e.type==='countdown'&&e.after!==0&&e.after!==2)continue;
  if(e.type==='status'&&e.kind==='poison'&&e.after<e.before)continue;
  out.push(e);
 }
 return out;
}
export function impactLabel(e:OutcomeEvent):string|undefined{
 if(e.type!=='damage'||e.hpBefore!==e.hpAfter)return;
 return e.amount===0?'BLOCKED':'ABSORBED';
}

// Baseline melee strikes at current defense, not a promise about future turns.
export function basicStrikesToDefeat(s:State,c:Card):number|undefined{
 if(s.rules<23||c.kind!=='enemy'||c.obscured||!c.hp||isNeutral(s,c)||c.breed==='phaser'||c.breed==='mantle'||c.elite||c.bossAnchor||c.ref==='dawn-regent'||c.ref==='dusk-oracle')return;
 return Math.ceil(c.hp/Math.max(1,stats(s).attack-enemyDefense(s,c)));
}

// A positional footprint, not a guarantee of a future detonation.
export function blastFootprint(s:State,c:Card|undefined){
 if(s.rules<25||!c||c.kind!=='enemy'||c.obscured||c.frozen||c.bossAnchor||!c.hp)return;
 const e=creatureStats(s,c),blast=(e.blast||hasModifier(s,'demolitions')?e.blast||4:0)*(hasModifier(s,'high-explosives')?2:1),poison=breed(c)?.poisonBurst??0;
 if(!blast&&!poison)return;
 const i=s.ring.findIndex(x=>x.id===c.id),n=s.ring.length;if(i<0||n<2)return;
 const targets=[...new Set([s.ring[(i+n-1)%n],s.ring[(i+1)%n]])].filter(x=>x!==c&&x.kind==='enemy'&&!x.obscured&&!!x.hp);
 return {blast,poison,player:neighbors(s).some(x=>x.id===c.id),targets:targets.map(x=>x.id)};
}
export type MoveRisk={min:number;max:number;lethal:boolean};
export function movementRisk(s:State):[MoveRisk|undefined,MoveRisk|undefined]{
 if(s.rules<25||s.ring.some(c=>c.obscured)||s.reward&&!s.reward.closed||s.status!=='playing')return [undefined,undefined];
 // Only invoke the bounded forecast for a relevant threat. No hidden identity or RNG.
 const relevant=s.poison>0||s.ring.some(c=>c.kind==='enemy'&&!isNeutral(s,c)&&(neighbors(s).some(x=>x.id===c.id)||nextEnemyIntent(s,c,s.turn+1)?.kind==='ranged'||nextEnemyIntent(s,c,s.turn+1)?.kind==='detonate'||c.breed==='pulse'||c.breed==='rage'||c.ref==='dawn-regent'||c.ref==='dusk-oracle'||c.elite==='farshot'||c.breed==='archer'||c.breed==='sniper'));
 if(!relevant)return [undefined,undefined];
 const adjacent=neighbors(s),commands=legal(s);
 const risk=(c:Card|undefined)=>{
  const cmd=commands.find(x=>x.id===c?.id&&x.action==='pass')??commands.find(x=>x.id===c?.id&&x.action==='decline');
  if(!cmd)return;
  const p=cachedPreview(s,cmd);
  return p.incoming&&p.lethalRisk!==null?{...p.incoming,lethal:p.lethalRisk}:undefined;
 };
 return [risk(adjacent[0]),risk(adjacent.at(-1))];
}
