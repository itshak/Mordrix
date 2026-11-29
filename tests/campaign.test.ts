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
