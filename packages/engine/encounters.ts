import {enemies} from '../content/index.ts';
import type {Card,State} from './index.ts';
export type EnemyIntent={source:string;kind:'move'|'arm'|'countdown'|'detonate'|'ranged'|'escape'|'wait'|'block';reason:string;to?:number;countdown?:number;amount?:number};
// Linearize at the player gap. Never cross either end or swap another creature.
export function nextEnemyIntent(s:State,c:Card,turn:number):EnemyIntent|undefined{
 if(c.kind!=='enemy'||(c.hp??0)<=0)return;
 const behavior=enemies.find(x=>x.id===c.ref)?.behavior;
 if(!behavior)return;
 const intent=(kind:EnemyIntent['kind'],reason:string,extra:Partial<EnemyIntent>={}):EnemyIntent=>({source:c.id,kind,reason,...extra});
 if(c.frozen)return intent('wait','Frozen');
 const n=s.ring.length,i=s.ring.findIndex(x=>x.id===c.id);
 if(i<0||!n)return;
 const offset=(i-s.gap+n)%n,front=offset===0||offset===n-1;
 const toward=offset<=n-1-offset?-1:1;
 const movement=(direction:number,reason:string)=>{
  const next=offset+direction;if(next<0||next>=n)return intent('wait','At boundary');
  const to=(s.gap+next)%n,other=s.ring[to];
  if(!['gear','heal','hazard','curse'].includes(other.kind)||other.options||other.shop)return intent('wait','Path blocked');
  return intent('move',reason,{to});
 };
 if(behavior==='blocker')return intent('block','Cannot pass');
 if(behavior==='ranged')return !front&&turn%2===0?intent('ranged','Ranged shot',{amount:2}):intent('wait',front?'Too close to fire':'Aiming');
 if(behavior==='bomber'){
  if(c.countdown!==undefined)return c.countdown<=1?intent('detonate','Detonates',{countdown:0}):intent('countdown','Fuse ticks',{countdown:c.countdown-1});
  if(front)return intent('arm','Arms fuse',{countdown:2});
 }
 if(behavior==='flee')return (c.fleeAge??0)>=2?intent('escape','Escapes with loot'):movement(-toward,'flee');
 return front?intent('wait','At front'):movement(toward,'pursuit');
}
export function intentText(i:EnemyIntent){
 return i.kind==='move'?(i.reason==='flee'?'Fleeing':'Advancing'):i.kind==='arm'?'Arms fuse: 2 turns':i.kind==='countdown'?'Fuse: '+i.countdown:i.kind==='ranged'?'Ranged: '+i.amount+' piercing':i.reason;
}
