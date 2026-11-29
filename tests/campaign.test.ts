import test from 'node:test';
import assert from 'node:assert/strict';
import {start,transition,legal,policy,branchPolicy,restore,preview,simulate,simulateBranch,type State} from '../packages/engine/index.ts';
import {optionalTemplates,coreDepths,regions,generateCampaign} from '../packages/engine/campaign.ts';
test('campaign generation exposes all sixteen depths and four regional pools',()=>{
 const s=start(42,13);assert.equal(s.content,9);assert.equal(coreDepths,16);assert.equal(regions.length,4);
 for(let depth=0;depth<16;depth++){
  const v={...s,campaign:{visit:{id:depth,depth,type:'core' as const},history:[]},room:depth};
  generateCampaign(v);assert.ok(v.ring.some(c=>c.kind==='exit'));assert.equal(new Set(v.ring.map(c=>c.id)).size,v.ring.length);
  assert.ok(v.ring.every(c=>c.id.startsWith('v'+depth+'-')));
  if(depth<15)assert.ok(v.ring.filter(c=>c.kind==='enemy').every(c=>regions[Math.floor(depth/4)].pool.includes(c.ref as never)));
  else assert.deepEqual(v.ring.filter(c=>c.kind==='exit').map(c=>c.ref),['dawn','dusk']);
 }
});
test('optional detour resumes exact core ring, removed gate, no duplicate identities or RNG rewind',()=>{
 let s=start(42,13);
 for(let i=0;i<100&&s.campaign!.visit.type==='core';i++){
  const cmd=branchPolicy(s),r=transition(s,cmd);assert.ok(r.accepted);
  if(r.state.campaign!.visit.type==='rest'){
   assert.equal(r.state.room,0);assert.equal(r.state.campaign!.visit.id,1);
   assert.deepEqual(r.state.campaign!.suspended!.ring,s.ring.filter(c=>c.id!==cmd.id));
   assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
  }
  s=r.state;
 }
 assert.equal(s.campaign!.visit.type,'rest');
 const saved=structuredClone(s.campaign!.suspended!);
 for(let i=0;i<20&&s.campaign!.visit.type==='rest';i++){
  const cmd=branchPolicy(s),before=s.rng,p=preview(s,cmd),r=transition(s,cmd);assert.ok(r.accepted);
  if(r.state.campaign!.visit.type==='core'){assert.equal(r.state.rng,before);assert.deepEqual(r.state.ring,saved.ring);assert.equal(r.state.gap,saved.gap)}
  assert.ok(r.state.hp>=p.projectedHp!.min&&r.state.hp<=p.projectedHp!.max);s=r.state;
 }
 assert.equal(s.room,0);assert.equal(s.campaign!.visit.type,'core');assert.equal(s.campaign!.suspended,undefined);
 assert.ok(!s.ring.some(c=>c.ref==='rest'));assert.deepEqual(restore(JSON.stringify(s)),s);
});
test('scheduled visits do not replace core depths; all special rooms and both endings reached',()=>{
 for(const [run,ending] of [[simulate,'dawn'],[simulateBranch,'dusk']] as const){
  const s=run(42,13);assert.equal(s.status,'won');assert.equal(s.campaign!.ending,ending);
  const history=s.campaign!.history;
  assert.deepEqual([...new Set(history.filter(v=>v.type==='core').map(v=>v.depth))],Array.from({length:16},(_,i)=>i));
  assert.deepEqual(history.filter(v=>v.type==='merchant').map(v=>v.depth),[3,6,9,12]);
  assert.deepEqual(history.filter(v=>v.type==='reward').map(v=>v.depth),[5,11]);
  if(ending==='dusk')assert.deepEqual(history.filter(v=>optionalTemplates.includes(v.type as never)).map(v=>v.type),[...optionalTemplates]);
  else assert.ok(!history.some(v=>optionalTemplates.includes(v.type as never)));
  assert.equal(s.room,15);assert.deepEqual(restore(JSON.stringify(s)),s);
 }
});
test('finale gates stay locked until all hostiles are defeated; forecast preserves hidden RNG',()=>{
 for(const type of ['dawn','dusk'] as const){
  const s=start(42,13);s.room=15;s.campaign!.visit={id:21,depth:15,type};generateCampaign(s);
  assert.ok(!legal(s).some(c=>c.action==='exit'));
  const cmd=legal(s)[0];assert.deepEqual(preview(s,cmd),preview({...s,rng:987},cmd));
  s.ring=s.ring.filter(c=>c.kind!=='enemy');s.gap=0;
  const gate=legal(s).find(c=>c.action==='exit')!;assert.ok(gate);
  const r=transition(s,gate);assert.equal(r.state.status,'won');assert.equal(r.state.campaign!.ending,type);
 }
});
test('distributed campaign replays preserve history and terminate, with earlier profiles intact',()=>{
 for(const run of [simulate,simulateBranch])for(let i=0;i<40;i++){
  const s=run(Math.imul(i+1,2654435761)>>>0,13);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.equal(new Set(s.campaign!.history.map(v=>v.id)).size,s.campaign!.history.length);
 }
 for(const rule of [6,7,8,9,10,11,12] as const){const s=simulate(42,rule);assert.deepEqual(restore(JSON.stringify(s)),s)}
});

import {enemyIntents,artifactActions,neighbors,type Card} from '../packages/engine/index.ts';
import {enemyDefense} from '../packages/engine/encounters.ts';
import {enemies,finaleEnemies} from '../packages/content/index.ts';
const bossFixture=(id:string,hp:number,extra:Partial<Card>={}):State=>{
 const s=start(42,14);s.room=15;s.campaign!.visit={id:30,depth:15,type:id==='dawn-regent'?'dawn':'dusk'};
 s.ring=[{id:'boss',kind:'enemy',ref:id,hp,...extra},{id:'heal-a',kind:'heal'},{id:'heal-b',kind:'heal'},{id:'exit',kind:'exit'}];s.gap=0;return s;
};
test('v14 richer seeded generation preserves safe opening, region membership and checkpoints',()=>{
 assert.equal(enemies.length,22);assert.equal(finaleEnemies.length,2);
 const s=start(42,14);assert.equal(s.content,10);
 for(let depth=0;depth<15;depth++){
  const v={...s,campaign:{visit:{id:depth,depth,type:'core' as const},history:[]},room:depth};generateCampaign(v);
  assert.equal(v.ring[0].kind,'gear');assert.ok(v.ring.length<=16);
  assert.equal(v.ring.filter(c=>c.kind==='enemy').length,depth===0?2:depth<8?3:4);
  assert.ok(v.ring.filter(c=>c.kind==='enemy').every(c=>regions[Math.floor(depth/4)].pool.includes(c.ref as never)));
  const gate=v.ring.find(c=>c.kind==='exit'&&!c.ref)!;v.gap=v.ring.indexOf(gate);
  assert.equal(legal(v).some(c=>c.id===gate.id&&c.action==='exit'),![3,7,11,14].includes(depth));
 }
});
test('Dawn Regent charges and releases, half-health phase increases radiance; freeze suppresses it',()=>{
 for(const hp of [42,21]){
  const s=bossFixture('dawn-regent',hp);s.ring.splice(0,0,{id:'front-heal',kind:'heal'});
  const a=transition(s,{id:'front-heal',action:'take'});assert.equal(a.state.ring.find(c=>c.id==='boss')?.bossCharge,1);
  assert.ok(a.outcomes.some(e=>e.type==='boss-phase'&&e.stage===(hp===21?2:1)&&e.charge===1));
  const cmd={id:'exit',action:'pass'} as const,p=preview(a.state,cmd),b=transition(a.state,cmd);
  assert.ok(b.outcomes.some(e=>e.type==='damage'&&e.source==='boss'&&e.kind==='piercing'&&e.amount===(hp===21?7:4)));
  assert.ok(b.state.hp>=p.projectedHp!.min&&b.state.hp<=p.projectedHp!.max);
  const f=bossFixture('dawn-regent',hp,{frozen:true,bossCharge:1});
  const frozen=transition(f,{id:'exit',action:'pass'});assert.ok(!frozen.outcomes.some(e=>e.type==='boss-phase'));
 }
});
test('Dusk court summons once per phase, guards protect Oracle and spawned creatures cannot farm souls',()=>{
 const s=bossFixture('dusk-oracle',36);const a=transition(s,{id:'exit',action:'pass'});
 assert.equal(a.outcomes.filter(e=>e.type==='spawn').length,1);
 const oracle=a.state.ring.find(c=>c.id==='boss')!;assert.equal(enemyDefense(a.state,oracle),4);
 const second=transition(a.state,{id:'exit',action:'pass'});assert.ok(!second.outcomes.some(e=>e.type==='spawn'));
 const low={...a.state,ring:a.state.ring.map(c=>c.id==='boss'?{...c,hp:18}:c)};
 const b=transition(low,{id:'exit',action:'pass'});assert.equal(b.outcomes.filter(e=>e.type==='spawn').length,2);
 assert.equal(enemyDefense(b.state,b.state.ring.find(c=>c.id==='boss')!),8);
 assert.ok(b.state.ring.filter(c=>c.spawned).every(c=>c.id.startsWith('boss:court-')));
 assert.ok(!legal(b.state).some(c=>c.action==='exit'));
});
test('v14 complete campaign paths and earlier v13 replay remain compatible',()=>{
 for(const run of [simulate,simulateBranch])for(let i=0;i<30;i++){
  const s=run(Math.imul(i+1,2654435761)>>>0,14);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 for(const run of [simulate,simulateBranch]){const s=run(42,13);assert.equal(s.status,'won');assert.deepEqual(restore(JSON.stringify(s)),s)}
});
test('v14 randomized choices mixed with progression policy preserve forecasts, ledger and replay',()=>{
 let rng=0x23ad91;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 for(let i=0;i<40;i++){
  let s=start(Math.imul(i+1,2654435761)>>>0,14),balance=0;
  for(let j=0;j<500&&s.status==='playing';j++){
   const opts=[...legal(s),...artifactActions(s)];assert.ok(opts.length);
   const cmd=random()<.2?opts[Math.floor(random()*opts.length)]:i%2?branchPolicy(s):policy(s);
   const before=JSON.stringify(s),p=preview(s,cmd),r=transition(s,cmd);
   assert.equal(JSON.stringify(s),before);assert.ok(r.accepted);
   assert.deepEqual(p,preview({...s,rng:987},cmd));assert.ok(r.state.hp>=p.projectedHp!.min&&r.state.hp<=p.projectedHp!.max);
   for(const e of r.outcomes)if(e.type==='death')balance+=e.reward;
   for(const e of r.rewardOutcomes??[])if(e.type==='debit')balance-=e.amount;
   assert.equal(r.state.souls,balance);assert.ok(balance>=0);
   assert.equal(new Set(r.state.ring.map(c=>c.id)).size,r.state.ring.length);
   assert.ok(r.state.ring.length<=16);s=r.state;
  }
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
});

import {rewardInfo} from '../packages/engine/index.ts';
import {economyForRules,liveCampaignEconomy,demoEconomy} from '../packages/engine/rewards.ts';
test('v14 economy is profile-bound and UI prices use same authoritative cost',()=>{
 for(const rules of [13,14] as const){
  const s=start(42,rules),chest=s.ring.find(c=>c.options)!;s.souls=8;s.gap=s.ring.indexOf(chest);
  const price=rules===14?9:4;
  assert.equal(rewardInfo(s,chest).opening,price);
  assert.equal(legal(s).some(c=>c.id===chest.id&&c.action==='reward-open'),rules===13);
  s.souls=price;
  const command=legal(s).find(c=>c.id===chest.id&&c.action==='reward-open')!;
  const r=transition(s,command);assert.equal(r.state.souls,0);assert.equal(r.state.reward!.openingPaid,price);
  assert.equal(economyForRules(rules),rules===14?liveCampaignEconomy:demoEconomy);
 }
});
