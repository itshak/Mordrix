import {breed,baseBreed,rangedDistance} from './dungeon-design.ts';
import {effectiveEnemy} from './modes.ts';
import {bossHalf,scaleDamage} from './modes.ts';
import {enemies} from '../content/index.ts';
import type {Card,State} from './index.ts';
export type EnemyIntent={source:string;kind:'move'|'arm'|'countdown'|'detonate'|'ranged'|'escape'|'wait'|'block'|'stance'|'summon'|'neutral'|'multi-hit'|'boss-charge'|'boss-release'|'boss-summon'|'pulse'|'periodic-strike';reason:string;to?:number;countdown?:number;amount?:number;guarded?:boolean;stage?:number};
// Linearize at the player gap. Never cross either end or swap another creature.
export function phaseShielded(s:State,c:Card,turn=s.turn+1){return s.rules>=20&&c.breed==='phaser'&&!c.elite&&!c.frozen&&turn%3!==0}
export function nextEnemyIntent(s:State,c:Card,turn:number):EnemyIntent|undefined{
 if(c.kind!=='enemy'||(c.hp??0)<=0)return;
 const behavior=enemies.find(x=>x.id===c.ref)?.behavior;
 const intent=(kind:EnemyIntent['kind'],reason:string,extra:Partial<EnemyIntent>={}):EnemyIntent=>({source:c.id,kind,reason,...extra});
 if(s.rules>=18&&(c.awaken??0)>0)return intent('wait','Awakens in '+c.awaken+' turns');
 if(c.frozen&&(behavior||s.rules>=12))return intent('wait',s.rules>=17?'Frozen until struck':'Frozen'+(c.freezeTurns!==undefined?' · '+c.freezeTurns+' phases':''));
 if(!behavior&&s.rules<20)return;
 const n=s.ring.length,i=s.ring.findIndex(x=>x.id===c.id);
 if(i<0||!n)return;
 const offset=(i-s.gap+n)%n,front=offset===0||offset===n-1;
 const toward=offset<=n-1-offset?-1:1;
 if(s.rules>=20&&c.breed==='pulse')return turn%3===0?intent('pulse','Soul pulse · 2 to every other creature and you',{amount:2}):intent('wait','Soul pulse in '+(3-turn%3)+' turns');
 if(s.rules>=20&&c.breed==='rage')return front&&turn%4===0?intent('periodic-strike','Unprovoked melee attack'):intent('wait','Periodic strike in '+(4-turn%4)%4+' turns · adjacent only');
 if(s.rules>=20&&c.breed==='phaser'&&!c.elite&&front)return intent('wait',phaseShielded(s,c,turn)?'Phase shield · opens in '+(3-turn%3)+' turns':'Vulnerable now');
 const movement=(direction:number,reason:string)=>{
  if(s.rules>=17&&c.ensnared)return intent('wait','Ensnared · cannot move');
  const next=offset+direction;if(next<0||next>=n)return intent('wait','At boundary');
  const to=(s.gap+next)%n,other=s.ring[to];
  if(!(s.rules>=18?['gear','heal','hazard','curse','shrine'].includes(other.kind):['gear','heal','hazard','curse'].includes(other.kind))||(s.rules<18&&other.options)||other.shop)return intent('wait','Path blocked');
  return intent('move',reason,{to});
 };
 if(s.rules>=17&&c.elite==='farshot'){
  if(s.rules>=28){
   if(front)return movement(-toward,'retreat');
   return rangedDistance(s,c)<=2?intent('ranged','Farshot projectile',{amount:scaleDamage(s,4)}):intent('wait','Out of range');
  }

  if(front){const next=offset+(offset===0?1:-1);if(next>=0&&next<n){const to=(s.gap+next)%n;return intent('move','Retreating',{to})}return intent('wait','At close range')}
  return intent('ranged','Farshot projectile',{amount:scaleDamage(s,4)})
 }
 if(s.rules>=17&&c.elite==='thaw')return intent('wait','Thaws one frozen creature');
 if(s.rules>=17&&c.elite==='veil')return front?movement(-toward,'retreat'):intent('wait','Obscures encounters when hit');
 if(behavior==='dawn-boss'){
  const stage=bossHalf(s,c,enemies.find(e=>e.id===c.ref)!)?2:1;
  if((c.bossCharge??0)>0)return intent('boss-release','Radiance · '+scaleDamage(s,stage===2?7:4,true)+' piercing',{amount:scaleDamage(s,stage===2?7:4,true),stage});
  return intent('boss-charge',stage===2?'Enraged · charging radiance':'Charging radiance',{stage});
 }
 if(s.rules>=17&&c.bossAnchor)return intent('wait','Soul Anchor · destroy to stun the Oracle');
 if(s.rules>=17&&behavior==='dusk-boss'&&s.campaign?.visit.type==='dusk'){
  if(c.bossStun)return intent('wait','Vulnerable · '+c.bossStun+' turns');
  if((c.bossStage??1)>=2)return intent('wait',c.bossCharge?'Marked-position attack in '+c.bossCharge+' turns':'Marks nearby positions');
  return front?intent('wait','At front · lure toward explosions'):movement(toward,'pursuit');
 }
 if(behavior==='dusk-boss'){
  const stage=bossHalf(s,c,enemies.find(e=>e.id===c.ref)!)?2:1;
  if((c.bossStage??0)<stage&&s.ring.length<16)return intent('boss-summon',stage===1?'Veil court · summon guardian':'Blood court · summon two guardians',{stage});
  const guards=s.ring.filter(x=>x.id.startsWith(c.id+':court-')&&(x.hp??0)>0).length;
  return intent('wait',(stage===2?'Blood court · two melee strikes':'Veil court · poison strike')+(guards?' · guardian defense +'+Math.min(6,guards*2):''),{stage});
 }
 if(behavior==='neutral')return intent('neutral','Offer: heal 3 HP, cleanse poison');
 if(behavior==='multi-hit')return intent('multi-hit','Two melee strikes');
 if(behavior==='split')return intent('wait','Splits on defeat');
 if(s.rules>=20&&['vessel','furnace','hive'].includes(c.breed??''))return intent('wait',c.breed==='hive'?'Stationary · poison on death':'Stationary · explodes on death');
 if(s.rules>=20&&c.breed==='spore'){
  if(c.countdown!==undefined)return c.countdown<=1?intent('detonate','Poison burst',{countdown:0}):intent('countdown','Poison fuse',{countdown:c.countdown-1});
  return front?intent('arm','Arms poison fuse',{countdown:2}):movement(toward,'pursuit');
 }
 if(s.rules>=20&&['venom','plague','lancer','snare'].includes(c.breed??''))return front?intent('wait','At front'):movement(toward,'pursuit');
 if(s.rules>=20&&!behavior)return intent('wait','Stationary');
 if(behavior==='stance')return intent('stance',c.guarded?'Guarded: +2 defense, reflects 2; opens next':'Exposed; guards next',{guarded:!c.guarded});
 if(behavior==='summon')return !c.summoned&&s.ring.length<16?intent('summon','Summons one Grave Husk'):intent('wait',c.summoned?'Summon spent':'Ring full');
 if(s.rules>=17&&c.ensnared&&(behavior==='teleport'||behavior==='flee'))return intent('wait','Ensnared · cannot move');
 if(behavior==='teleport'){
  if(front||turn%3!==0)return intent('wait',front?'At front':'Phasing');
  const targets=[s.gap,(s.gap+n-1)%n].filter(to=>['gear','heal','hazard','curse'].includes(s.ring[to].kind)&&!s.ring[to].options&&!s.ring[to].shop);
  return targets.length?intent('move','teleport',{to:targets[0]}):intent('wait','Teleport blocked');
 }
 if(s.rules>=18&&c.breed==='sleeper')return front?intent('block','Awakened · cannot pass'):movement(toward,'pursuit');
 if(behavior==='blocker')return intent('block','Cannot pass');
 if(s.rules>=18&&behavior==='ranged')return (s.rules>=20?rangedDistance(s,c)>0&&rangedDistance(s,c)<=(c.breed==='sniper'?2:1):rangedDistance(s,c)===1)?intent('ranged','Ranged shot',{amount:scaleDamage(s,breed(c)?.ranged??2)}):intent('wait',front?'Too close to fire':'Out of range');
 if(behavior==='ranged')return !front&&(s.rules>=17||turn%2===0)?intent('ranged','Ranged shot',{amount:scaleDamage(s,2)}):intent('wait',front?'Too close to fire':'Aiming');
 if(behavior==='bomber'){
  if(c.countdown!==undefined)return c.countdown<=1?intent('detonate','Detonates',{countdown:0}):intent('countdown','Fuse ticks',{countdown:c.countdown-1});
  if(front)return intent('arm','Arms fuse',{countdown:2});
 }
 if(s.rules>=18&&behavior==='flee'){
  const gate=s.ring.findIndex(x=>x.kind==='exit'&&!x.ref);
  if(gate<0||turn%3!==0)return intent('wait','Escapes toward exit every three turns');
  const goal=(gate-s.gap+n)%n;if(Math.abs(goal-offset)<=1)return intent('escape','Escapes through gate');
  return movement(goal<offset?-1:1,'flee');
 }
 if(behavior==='flee')return (c.fleeAge??0)>=2?intent('escape','Escapes with loot'):movement(-toward,'flee');
 return front?intent('wait','At front'):movement(toward,'pursuit');
}
export function intentText(i:EnemyIntent){
 return i.kind==='move'?(i.reason==='flee'?'Fleeing':i.reason==='teleport'?'Teleporting to front':i.reason==='retreat'?'Retreating':'Advancing'):i.kind==='arm'?'Arms fuse: 2 turns':i.kind==='countdown'?'Fuse: '+i.countdown:i.kind==='ranged'?'Ranged: '+i.amount+' damage':i.reason;
}

export function isNeutral(s:State,c:Card){return s.rules>=12&&c.kind==='enemy'&&enemies.find(e=>e.id===c.ref)?.behavior==='neutral'}
export function enemyDefense(s:State,c:Card){const original=enemies.find(x=>x.id===c.ref);const e=original&&s.rules>=18?effectiveEnemy(s,baseBreed(original,c,s)):original;return (s.rules>=17&&c.bossAnchor?0:e?.armor??0)+(s.rules>=17&&c.ref==='dusk-oracle'&&s.campaign?.visit.type==='dusk'?(c.bossStun?-2:6):0)+(s.rules>=17?(c.eliteBoost??0)-(c.eliteWeakness??0):0)+(s.rules>=12&&e?.behavior==='stance'&&c.guarded&&!c.frozen?2:0)+(s.rules>=14&&e?.behavior==='dusk-boss'&&!c.frozen?Math.min(6,s.ring.filter(x=>x.id.startsWith(c.id+':court-')&&(x.hp??0)>0).length*2):0)}
