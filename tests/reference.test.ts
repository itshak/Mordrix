import test from 'node:test';
import assert from 'node:assert/strict';
import {start,transition,legal,preview,artifactActions,stats,equipmentHealth,restore,simulate,simulateBranch,policy,branchPolicy,rewardInfo,potionFor,type State,type Card} from '../packages/engine/index.ts';
import {items} from '../packages/content/index.ts';
import {dailyConfig,dailySeed,referenceDailyDate,defaultConfig,difficulties} from '../packages/engine/modes.ts';
import {generateCampaign,campaignExitLocked} from '../packages/engine/campaign.ts';
import {economyForRules} from '../packages/engine/rewards.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';

function fixture(ring:Card[],extra:Partial<State>={}):State{return {...start(42,17),ring,gap:0,...extra}}
const exit:Card={id:'exit',kind:'exit'};
function act(s:State,action:string,id?:string){const cmd=[...legal(s),...artifactActions(s)].find(c=>c.action===action&&(!id||c.id===id));assert.ok(cmd,action);const r=transition(s,cmd);assert.ok(r.accepted);return r.state}
test('reference light bonuses, potion sizes and fatal zero maximum health',()=>{
 const s=start(42,17);assert.equal(stats(s).stealth,21);
 assert.equal(potionFor(s,{id:'p',kind:'heal',potionSize:3}),3);
 assert.equal(potionFor(s,{id:'p',kind:'heal',potionSize:10}),10);
 const item=items.find(i=>i.id==='bloodsteel')!;
 const low=fixture([{id:'g',kind:'gear',ref:item.id},exit],{permanent:{health:-13},hp:3,maxHp:3});
 assert.equal(equipmentHealth(low,item).maxHp,0);
 const opened=act(low,'reward-open','g');const dead=act(opened,'reward-choose','g');
 assert.equal(dead.hp,0);assert.equal(dead.maxHp,0);assert.equal(dead.status,'lost');
});
test('spell and scroll are free actions with no poison or creature turn',()=>{
 const s=fixture([{id:'f',kind:'enemy',ref:'husk',hp:20},{id:'r',kind:'enemy',ref:'dusk-archer',hp:5},exit],{gear:{light:'emberlight',spellbook:'tome',scroll:'sigil'},spellCharge:3,poison:2});
 const cast=artifactActions(s).find(c=>c.action==='cast')!;
 const p=preview(s,cast);assert.equal(p.poisonTick,0);
 const next=transition(s,cast).state;assert.equal(next.turn,s.turn);assert.equal(next.hp,s.hp);assert.equal(next.poison,2);assert.equal(next.ring[0].hp,15);assert.equal(next.spellCharge,0);
 const read=act(next,'read');assert.equal(read.turn,s.turn);assert.equal(read.poison,0);assert.equal(read.shield,4);assert.equal(read.gear.scroll,undefined);
});
test('ranged projectile can be dodged and preview is independent of RNG',()=>{
 let hits=0,dodges=0;
 for(let i=0;i<100;i++){
  const s=fixture([{id:'p',kind:'heal',potionSize:3},{id:'r',kind:'enemy',ref:'dusk-archer',hp:5},exit],{rng:(Math.imul(i+1,2654435761)>>>0),permanent:{speed:100}});
  const cmd=legal(s).find(c=>c.action==='take'&&c.id==='p')!;
  // Removing the potion makes the archer adjacent; use an extra card to keep it remote.
  s.ring.splice(1,0,{id:'p2',kind:'heal',potionSize:3});
  const raw=JSON.stringify(s),p=preview(s,cmd),r=transition(s,cmd);
  assert.ok(r.accepted);assert.equal(JSON.stringify(s),raw);
  assert.deepEqual(p,preview({...s,rng:1234},cmd));
  if(r.outcomes.some(e=>e.type==='damage'&&e.kind==='ranged'))hits++;
  if(r.outcomes.some(e=>e.type==='reaction'&&e.kind==='dodge'&&e.source==='r'))dodges++;
 }
 assert.ok(hits>0&&dodges>0,JSON.stringify({hits,dodges}));
});
test('freeze persists and suppresses explosion on death',()=>{
 let s=fixture([{id:'f',kind:'enemy',ref:'fuse-moth',hp:1,frozen:true,freezeTurns:1},exit]);
 s=act(s,'pass','f');assert.equal(s.ring.find(c=>c.id==='f')!.frozen,true);
 const r=transition(s,legal(s).find(c=>c.action==='attack'&&c.id==='f')!);
 assert.ok(r.accepted);assert.ok(!r.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'));assert.ok(!r.state.ring.some(c=>c.id==='f'));
});
test('reference costs, one merchant purchase and ordinary exit availability',()=>{
 const econ=economyForRules(17,'normal');
 assert.deepEqual(Object.values(econ).map(x=>x.opening),[20,40,75,160]);
 const s=start(42,17);s.room=3;s.campaign!.visit={id:8,depth:3,type:'merchant'};generateCampaign(s);s.souls=500;
 const c=s.ring.find(c=>c.shop)!;s.gap=s.ring.indexOf(c);
 const opened=act(s,'reward-open',c.id);const bought=act(opened,'reward-choose',c.id);
 assert.equal(bought.campaign!.visit.type,'core');assert.ok(!bought.reward||bought.reward.closed);
 const core=fixture([{id:'f',kind:'enemy',ref:'husk',hp:4},exit],{room:7});assert.equal(campaignExitLocked(core),false);assert.ok(legal(core).some(c=>c.action==='exit'));
});
test('reference finale sequence, pillar gate and replay',()=>{
 const dawn=Array.from({length:12},(_,i)=>simulate(i,17)).find(s=>s.status==='won')!;
 assert.ok(dawn);assert.deepEqual(dawn.campaign!.history.filter(v=>v.type==='dawn').map(v=>v.stage),[0,1,2,3,4]);assert.deepEqual(restore(JSON.stringify(dawn)),dawn);
 const dusk=Array.from({length:20},(_,i)=>simulateBranch(i,17)).find(s=>s.status==='won')!;
 assert.ok(dusk);assert.ok(dusk.campaign!.history.some(v=>v.type==='dusk'));assert.deepEqual(restore(JSON.stringify(dusk)),dusk);
});
test('daily modifier pair, Pacific daylight reset and no final boss',()=>{
 assert.equal(referenceDailyDate(new Date('2026-01-02T00:59:59Z')),'2025-12-31');
 assert.equal(referenceDailyDate(new Date('2026-01-02T01:00:00Z')),'2026-01-01');
 assert.equal(referenceDailyDate(new Date('2026-07-02T00:00:00Z')),'2026-07-01');
 let wins=0;
 for(let day=1;day<=31;day++){
  const date='2026-01-'+String(day).padStart(2,'0'),config=dailyConfig(date,17);
  assert.equal(new Set(config.modifiers).size,2);let s=start(dailySeed(date),17,config);
  for(let i=0;i<1800&&s.status==='playing';i++)s=transition(s,policy(s)).state;
  assert.notEqual(s.status,'playing');assert.ok(!s.campaign!.history.some(v=>v.type==='dawn'||v.type==='dusk'));
  if(s.status==='won'){wins++;assert.equal(s.room,6);}
  assert.deepEqual(restore(JSON.stringify(s)),s);summarizeRun(s);
 }
 assert.ok(wins>0);
});
