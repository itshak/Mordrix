import test from 'node:test';
import assert from 'node:assert/strict';
import {start,transition,preview,legal,enemyIntents,restore,simulate,simulateBranch,type Card,type State} from '../packages/engine/index.ts';
const enemy=(id:string,ref:string,hp=5):Card=>({id,ref,kind:'enemy',hp});
const heal=(id:string):Card=>({id,kind:'heal'});
const fixture=(ring:Card[],extra:Partial<State>={}):State=>({...start(42,11),ring,gap:0,...extra});
test('pursuit uses player-relative topology, does not cross gap or swap creatures',()=>{
 const s=fixture([heal('a'),enemy('h','grave-hound'),heal('b'),heal('c'),heal('d')]);
 const r=transition(s,{id:'d',action:'pass'});
 assert.ok(r.accepted);assert.ok(r.outcomes.some(e=>e.type==='movement'&&e.target==='h'));
 assert.equal(new Set(r.state.ring.map(c=>c.id)).size,5);
 const blocked=fixture([enemy('b','stone-latch',9),enemy('h','grave-hound'),heal('c'),heal('d'),heal('e')]);
 assert.equal(enemyIntents(blocked).find(i=>i.source==='h')?.reason,'Path blocked');
 assert.ok(!legal(blocked).some(c=>c.id==='b'&&c.action==='pass'));
 assert.ok(!transition(blocked,{id:'b',action:'pass'}).accepted);
 assert.equal(enemyIntents({...s,gap:4}).find(i=>i.source==='h')?.kind,'move');
});
test('fuse arms, ticks, detonates, with no self reward and exact forecast',()=>{
 let s=fixture([enemy('f','fuse-moth'),heal('a'),heal('b'),heal('c')]);
 for(const [id,count] of [['c',2],['b',1]] as const){
  const r=transition(s,{id,action:'take'});assert.equal(r.state.ring.find(x=>x.id==='f')?.countdown,count);s=r.state;
 }
 const cmd={id:'a',action:'take'} as const,p=preview(s,cmd),r=transition(s,cmd);
 assert.equal(r.state.ring.some(x=>x.id==='f'),false);assert.equal(r.state.hp,12);
 assert.equal(r.state.souls,0);assert.ok(r.outcomes.some(e=>e.type==='death'&&e.target==='f'&&e.reward===0));
 assert.deepEqual(p.projectedHp,{min:12,max:12});assert.deepEqual(p,preview({...s,rng:999},cmd));
});
test('frozen timers do not advance and reward opening does not run autonomous phase',()=>{
 const s=fixture([{...enemy('f','fuse-moth'),countdown:1,frozen:true},heal('a'),{id:'g',kind:'gear',ref:'knife'}]);
 const r=transition(s,{id:'g',action:'reward-open'});
 assert.ok(r.accepted);assert.equal(r.state.turn,0);assert.equal(r.state.ring[0].countdown,1);
 const chosen=legal(r.state).find(c=>c.action==='reward-choose')!;
 const t=transition(r.state,chosen);assert.equal(t.state.ring[0].countdown,1);
 assert.ok(!t.outcomes.some(e=>e.type==='countdown'));
});
test('rear ranged intent and escape are deterministic and visible in preview',()=>{
 const s=fixture([heal('a'),enemy('r','dusk-archer'),enemy('w','coin-wraith'),heal('b'),heal('c')],{turn:1});
 const cmd={id:'c',action:'take'} as const;
 const p=preview(s,cmd),r=transition(s,cmd);
 assert.ok(p.intents.some(i=>i.source==='r'&&i.target==='player'));
 assert.equal(r.state.hp,14);assert.ok(r.outcomes.some(e=>e.type==='damage'&&e.source==='r'&&e.amount===2));
 const escaping=fixture([heal('a'),{...enemy('w','coin-wraith'),fleeAge:2},heal('b'),heal('c')]);
 const out=transition(escaping,{id:'c',action:'take'});
 assert.ok(out.outcomes.some(e=>e.type==='escape'));assert.equal(out.state.souls,0);
});
test('new profile replay and distributed policies terminate; previous rules remain intact',()=>{
 for(const run of [simulate,simulateBranch])for(let i=0;i<100;i++){
  const s=run(Math.imul(i+1,2654435761)>>>0,11);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 for(const rule of [6,7,8,9,10] as const){const s=simulate(42,rule);assert.deepEqual(restore(JSON.stringify(s)),s)}
});

import {enemies,finaleEnemies,advancedEnemies,dynamicSoulYields,validateContent} from '../packages/content/index.ts';
import {artifactActions,neighbors} from '../packages/engine/index.ts';
const advanced=(ring:Card[],extra:Partial<State>={}):State=>({...start(42,12),ring,gap:0,...extra});
test('20 authored creature definitions, unique IDs and complete advanced soul values',()=>{
 validateContent();assert.equal(enemies.length-finaleEnemies.length,20);assert.equal(new Set(enemies.map(e=>e.id)).size,enemies.length);
 assert.ok(advancedEnemies.every(e=>Number.isInteger(dynamicSoulYields[e.id])));
});
test('defensive stance alternates, reflects only while guarded, and freeze suppresses defense',()=>{
 const s=advanced([{...enemy('m','mirror-mantle',9),guarded:true},heal('a'),heal('b')],{gear:{},hp:16});
 const cmd={id:'m',action:'attack'} as const;
 const p=preview(s,cmd),r=transition(s,cmd);
 assert.ok(r.accepted);assert.ok(r.outcomes.some(e=>e.type==='damage'&&e.kind==='reflect'&&e.amount===2));
 assert.ok(r.outcomes.some(e=>e.type==='stance'&&!e.guarded));
 assert.ok(r.state.hp>=p.projectedHp!.min&&r.state.hp<=p.projectedHp!.max);
 const frozen=advanced([{...enemy('m','mirror-mantle',9),guarded:true,frozen:true},heal('a'),heal('b')],{gear:{}});
 const t=transition(frozen,cmd);assert.ok(!t.outcomes.some(e=>e.type==='damage'&&e.kind==='reflect'));
 assert.ok(t.outcomes.some(e=>e.type==='damage'&&e.target==='m'&&e.amount===3));
});
test('splitting generates bounded unique nonrewarding offspring, frozen death suppresses splitting',()=>{
 const s=advanced([enemy('p','fractured-shell',1),heal('a'),heal('b')],{gear:{weapon:'knife'}});
 const cmd={id:'p',action:'attack'} as const,p=preview(s,cmd),r=transition(s,cmd);
 assert.equal(r.outcomes.filter(e=>e.type==='spawn').length,2);
 assert.ok(p.intents.some(i=>i.kind==='spawn'));
 assert.equal(r.state.ring.filter(c=>c.spawned).length,2);
 assert.equal(r.state.souls,8);
 const child=neighbors(r.state).find(c=>c.spawned)!;
 const killed=transition(r.state,{id:child.id,action:'attack'});
 assert.equal(killed.state.souls,r.state.souls);
 const frozen=transition(advanced([{...enemy('p','fractured-shell',1),frozen:true},heal('a'),heal('b')],{gear:{weapon:'knife'}}),cmd);
 assert.ok(!frozen.outcomes.some(e=>e.type==='spawn'));
});
test('summoner creates one child per lifetime, never exceeds ring cap and preserves gap',()=>{
 const s=advanced([heal('a'),enemy('c','hollow-caller',7),heal('b'),heal('d')],{gap:3});
 const first=transition(s,{id:'d',action:'pass'});
 assert.ok(first.outcomes.some(e=>e.type==='spawn'&&e.source==='c'));
 assert.equal(first.state.ring.find(c=>c.id==='c')?.summoned,true);
 const next=transition(first.state,legal(first.state).find(c=>c.action==='pass')!);
 assert.ok(!next.outcomes.some(e=>e.type==='spawn'));
 const full=advanced([enemy('c','hollow-caller',7),...Array.from({length:15},(_,i)=>heal('h'+i))]);
 const result=transition(full,{id:'h14',action:'pass'});
 assert.equal(result.state.ring.length,16);assert.ok(!result.outcomes.some(e=>e.type==='spawn'));
});
test('teleport targets a free front position, preserves card identity and does not swap enemies',()=>{
 const s=advanced([heal('a'),enemy('t','veil-stepper'),heal('b'),heal('c'),heal('d')],{turn:2});
 const result=transition(s,{id:'d',action:'take'});
 assert.ok(result.outcomes.some(e=>e.type==='movement'&&e.source==='t'));
 assert.ok(neighbors(result.state).some(c=>c.id==='t'));
 const blocked=advanced([enemy('x','husk'),enemy('t','veil-stepper'),heal('b'),enemy('y','husk')],{turn:2});
 assert.equal(enemyIntents(blocked).find(i=>i.source==='t')?.reason,'Teleport blocked');
});
test('neutral blessing is optional, heals and cleanses without combat, and does not lock exit',()=>{
 const s=advanced([enemy('p','pale-pilgrim',4),{id:'exit',kind:'exit'}],{hp:7,poison:3,room:3,gear:{spellbook:'tome'},spellCharge:3});
 assert.ok(!legal(s).some(c=>c.id==='p'&&c.action==='attack'));
 assert.ok(!artifactActions(s).some(c=>c.target==='p'));
 assert.ok(legal(s).some(c=>c.action==='exit'));
 const cmd={id:'p',action:'take'} as const,p=preview(s,cmd),r=transition(s,cmd);
 assert.equal(r.state.hp,10);assert.equal(r.state.poison,0);assert.equal(r.state.souls,0);
 assert.deepEqual(p.projectedHp,{min:10,max:10});
 const pass=transition(s,{id:'p',action:'pass'});assert.ok(!pass.outcomes.some(e=>e.type==='damage'&&e.source==='p'));
});
test('multi-hit executes two separate melee strikes unless player dies or enemy is frozen',()=>{
 const s=advanced([enemy('t','twin-fang',7),heal('a')],{gear:{},hp:16});
 const cmd={id:'t',action:'attack'} as const,p=preview(s,cmd),r=transition(s,cmd);
 assert.ok(r.outcomes.filter(e=>e.type==='damage'&&e.source==='t').length===2);
 assert.ok(r.state.hp>=p.projectedHp!.min&&r.state.hp<=p.projectedHp!.max);
 const dead=transition({...s,hp:1},cmd);assert.equal(dead.outcomes.filter(e=>e.type==='damage'&&e.source==='t').length,1);
 const frozen=transition({...s,ring:[{...s.ring[0],frozen:true},s.ring[1]]},cmd);
 assert.ok(!frozen.outcomes.some(e=>e.type==='damage'&&e.source==='t'));
});
test('v12 randomized legal actions: bounded identities, exact replay, RNG-free preview and HP bounds',()=>{
 let rng=0x78a12;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 for(let run=0;run<60;run++){
  let s=start(Math.imul(run+1,2654435761)>>>0,12);
  for(let i=0;i<90&&s.status==='playing';i++){
   const opts=[...legal(s),...artifactActions(s)];assert.ok(opts.length);
   const cmd=opts[Math.floor(random()*opts.length)],before=JSON.stringify(s),p=preview(s,cmd);
   assert.deepEqual(p,preview({...s,rng:777},cmd));assert.equal(JSON.stringify(s),before);
   const result=transition(s,cmd);assert.ok(result.accepted);
   assert.ok(result.state.hp>=p.projectedHp!.min&&result.state.hp<=p.projectedHp!.max);
   assert.ok(Number.isFinite(result.state.souls)&&result.state.souls>=0);
   assert.equal(new Set(result.state.ring.map(c=>c.id)).size,result.state.ring.length);
   assert.ok(result.state.ring.length<=16);
   assert.ok(!result.state.ring.length||result.state.gap>=0&&result.state.gap<result.state.ring.length);
   s=result.state;
  }
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
});

test('Frost Soles freeze the next adjacent hostile for two phases; legacy profiles ignore effect',()=>{
 const s=advanced([enemy('a','husk',1),enemy('f','fuse-moth',5),heal('b'),heal('c')],{gear:{boots:'frost-soles',weapon:'knife'}});
 const cmd={id:'a',action:'attack'} as const,r=transition(s,cmd);
 assert.ok(r.outcomes.some(e=>e.type==='status'&&e.kind==='freeze'&&e.target==='f'&&e.after===2));
 assert.equal(r.state.ring.find(c=>c.id==='f')?.freezeTurns,1);
 assert.equal(r.state.ring.find(c=>c.id==='f')?.countdown,undefined);
 const next=transition(r.state,{id:'c',action:'take'});
 assert.equal(next.state.ring.find(c=>c.id==='f')?.frozen,undefined);
 assert.equal(next.state.ring.find(c=>c.id==='f')?.countdown,undefined);
 const old=transition({...s,rules:11},cmd);assert.ok(!old.outcomes.some(e=>e.type==='status'&&e.kind==='freeze'));
});
