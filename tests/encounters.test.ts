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
