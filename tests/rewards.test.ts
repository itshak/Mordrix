import test from 'node:test';import assert from 'node:assert/strict';
import {openReward,applyReward,rerollCost,demoEconomy,campaignEconomy,type RewardLedger,type OpenReward} from '../packages/engine/rewards.ts';
const pool=['a','b','c','d','e','f'];
const request:OpenReward={id:'r1',source:'room-1-cache',kind:'treasure',rarity:'common',pool};
const open=(souls=20,overrides:Partial<OpenReward>={})=>openReward({souls,rng:42},{...request,...overrides},demoEconomy);
test('paid opening exactly once; offers persist, inspection and rejected operations do not spend or advance RNG',()=>{
 const r=open();assert.equal(r.accepted,true);assert.equal(r.state.souls,16);assert.equal(r.state.session!.offers.length,2);assert.equal(r.commitsTurn,false);
 const restored:RewardLedger=JSON.parse(JSON.stringify(r.state));assert.deepEqual(restored,r.state);
 const again=openReward(restored,request,demoEconomy);assert.equal(again.accepted,false);assert.equal(again.state,restored);
 const insufficient=open(3);assert.equal(insufficient.accepted,false);assert.equal(insufficient.state.rng,42);
 assert.deepEqual(open(),r);
});
test('common rerolls start free, escalate and reject stale offer commands atomically',()=>{
 let state=open().state;const stale=state.session!.offers[0].id;
 for(let i=0;i<3;i++){const prior=state;assert.equal(rerollCost(prior.session!,demoEconomy),i);const r=applyReward(prior,{session:'r1',revision:i,action:'reroll'},demoEconomy,pool);assert.equal(r.accepted,true);assert.equal(r.state.souls,prior.souls-i);assert.equal(r.state.session!.revision,i+1);assert.equal(r.commitsTurn,false);state=r.state}
 const bad=applyReward(state,{session:'r1',revision:0,action:'choose',offer:stale},demoEconomy,pool);assert.equal(bad.state,state);assert.equal(bad.accepted,false);
 const valid={session:'r1',revision:3,action:'choose' as const,offer:state.session!.offers[0].id};
 const chosen=applyReward(state,valid,demoEconomy,pool);assert.equal(chosen.commitsTurn,true);assert.equal(chosen.state.session!.closed,true);assert.equal(applyReward(chosen.state,valid,demoEconomy,pool).accepted,false);
});
test('shop charges per offer once; distinct purchases and insufficient funds',()=>{
 const state=open(10,{kind:'shop'}).state;assert.equal(state.souls,10);const [a,b]=state.session!.offers;
 const buy=(s:RewardLedger,offer:string)=>applyReward(s,{session:'r1',revision:0,action:'choose',offer},demoEconomy,pool);
 const first=buy(state,a.id);assert.equal(first.state.souls,5);assert.equal(first.state.session!.closed,false);
 assert.equal(buy(first.state,a.id).accepted,false);const second=buy(first.state,b.id);assert.equal(second.state.souls,0);assert.equal(second.state.session!.closed,true);
 const poor=open(4,{kind:'shop'}).state;assert.equal(buy(poor,poor.session!.offers[0].id).state,poor);
});
test('limited pools terminate; free corpse and stray rules; explicit abandonment',()=>{
 const empty=open(20,{pool:[]});assert.equal(empty.accepted,false);
 const single=open(20,{kind:'corpse',pool:['a','a']}).state;assert.equal(single.souls,20);assert.equal(single.session!.offers.length,1);
 assert.equal(applyReward(single,{session:'r1',revision:0,action:'reroll'},demoEconomy,['a']).state,single);
 const stray=open(20,{kind:'stray'}).state;assert.equal(stray.session!.offers.length,1);
 assert.equal(applyReward(stray,{session:'r1',revision:0,action:'reroll'},demoEconomy,pool).accepted,false);
 const closed=applyReward(single,{session:'r1',revision:0,action:'abandon'},demoEconomy,pool);assert.equal(closed.commitsTurn,true);assert.equal(closed.state.session!.closed,true);
});
test('profile prices remain independent and all rarity boundaries are deterministic',()=>{
 for(const rarity of ['common','rare','epic','legendary'] as const){
 const r=openReward({souls:200,rng:123},{...request,rarity},campaignEconomy);
 assert.equal(r.state.souls,200-campaignEconomy[rarity].opening);
 assert.equal(rerollCost(r.state.session!,campaignEconomy),campaignEconomy[rarity].firstReroll);
 const rerolled=applyReward(r.state,{session:'r1',revision:0,action:'reroll'},campaignEconomy,pool);
 assert.equal(rerollCost(rerolled.state.session!,campaignEconomy),campaignEconomy[rarity].firstReroll+campaignEconomy[rarity].increment);
 }
});

test('completed reward identity is retained after later sessions',()=>{
 const first=open().state;
 const closed=applyReward(first,{session:'r1',revision:0,action:'abandon'},demoEconomy,pool).state;
 const next=openReward(closed,{...request,id:'r2',source:'room-2-cache'},demoEconomy).state;
 const done=applyReward(next,{session:'r2',revision:0,action:'abandon'},demoEconomy,pool).state;
 assert.equal(openReward(done,request,demoEconomy).state,done);
 assert.equal(openReward(done,{...request,id:'r3'},demoEconomy).state,done);
});

import {reachableReward} from './fixtures/reward-run.ts';
import {legal,transition,restore,preview,stats,simulate,simulateBranch,start} from '../packages/engine/index.ts';
import {items} from '../packages/content/index.ts';
test('v7 reachable treasure: opening and rerolls do not tick poison or turns; replay restores offers and costs',()=>{
 const {state,command}=reachableReward('treasure');
 const snapshot=JSON.stringify(state);const forecast=preview(state,command);
 assert.equal(forecast.poisonTick,0);assert.equal(JSON.stringify(state),snapshot);
 assert.deepEqual(preview({...state,rng:999},command),forecast);
 const opened=transition(state,command);assert.ok(opened.accepted);assert.equal(opened.state.turn,state.turn);
 assert.equal(opened.state.souls,state.souls-4);assert.equal(opened.state.reward!.offers.length,2);
 assert.equal(opened.rewardOutcomes?.[0].type,'debit');assert.deepEqual(restore(JSON.stringify(opened.state)),opened.state);
 assert.equal(transition(opened.state,command).state,opened.state);
 assert.ok(legal(opened.state).every(c=>c.action.startsWith('reward-')));
 const stale=legal(opened.state).find(c=>c.action==='reward-choose')!;
 const reroll=legal(opened.state).find(c=>c.action==='reward-reroll')!;
 const rolled=transition(opened.state,reroll);assert.ok(rolled.accepted);assert.equal(rolled.state.turn,state.turn);assert.equal(rolled.state.souls,opened.state.souls);
 assert.deepEqual(restore(JSON.stringify(rolled.state)),rolled.state);
 assert.equal(transition(rolled.state,stale).state,rolled.state);
 const chosen=legal(rolled.state).find(c=>c.action==='reward-choose')!;
 const predicted=preview(rolled.state,chosen);
 const result=transition(rolled.state,chosen);assert.ok(result.accepted);assert.equal(result.state.turn,state.turn+1);
 const item=items.find(i=>i.id===chosen.item)!;assert.equal(result.state.gear[item.slot],item.id);
 assert.ok(predicted.projectedHp!.min<=result.state.hp&&predicted.projectedHp!.max>=result.state.hp);
 assert.equal(result.state.reward!.closed,true);assert.ok(!result.state.ring.some(c=>c.id===command.id));
 assert.equal(transition(result.state,chosen).state,result.state);
 assert.deepEqual(restore(JSON.stringify(result.state)),result.state);
});
test('v7 shop retains remaining offer after purchase and commits exactly one turn per purchase',()=>{
 const {state,command}=reachableReward('shop');
 const opened=transition(state,command).state;assert.equal(opened.souls,state.souls);
 const choices=legal(opened).filter(c=>c.action==='reward-choose');assert.equal(choices.length,2);
 const first=transition(opened,choices[0]).state;
 assert.equal(first.souls,opened.souls-opened.reward!.offers[0].price);
 assert.equal(first.turn,opened.turn+1);assert.equal(first.reward!.closed,false);
 assert.equal(transition(first,choices[0]).state,first);
 assert.ok(first.ring.some(c=>c.id===command.id));assert.deepEqual(restore(JSON.stringify(first)),first);
 const second=transition(first,choices[1]).state;assert.equal(second.turn,first.turn+1);assert.ok(second.reward!.closed);
 assert.equal(second.souls,first.souls-opened.reward!.offers[1].price);
 assert.ok(!second.ring.some(c=>c.id===command.id));assert.deepEqual(restore(JSON.stringify(second)),second);
});
test('v6 saves remain compatible; v7 seeded policies terminate and replay',()=>{
 const old=start(42);assert.equal(old.rules,6);assert.deepEqual(restore(JSON.stringify(old)),old);
 for(const policy of [simulate,simulateBranch])for(let i=0;i<40;i++){
  const s=policy(i,7);assert.notEqual(s.status,'playing');assert.equal(s.rules,7);assert.deepEqual(restore(JSON.stringify(s)),s);assert.ok(Number.isFinite(stats(s).attack));
 }
});

import {slots,rarityOf,soulYields,legacyEnemies,validateContent} from '../packages/content/index.ts';
test('expanded registry covers all 15 slots, four rarity tiers and original build roles',()=>{
 assert.equal(slots.length,15);assert.ok(items.length>=50);validateContent();
 for(const slot of slots)assert.ok(items.some(i=>i.slot===slot),slot);
 for(const r of ['common','rare','epic','legendary'])assert.ok(items.some(i=>rarityOf(i)===r),r);
 for(const role of ['offense-guard','vitality-control','clarity-resources','agility-status'])assert.ok(items.some(i=>i.role===role),role);
 assert.ok(items.every(i=>i.role));assert.ok(legacyEnemies.every(e=>Number.isSafeInteger(soulYields[e.id])&&soulYields[e.id]>0));
});
test('v8 merchant prices derive from actual item rarity and preserve old profiles',()=>{
 const {state,command}=reachableReward('shop',8);
 const opened=transition(state,command);assert.ok(opened.accepted);assert.equal(opened.state.content,6);
 for(const o of opened.state.reward!.offers)assert.equal(o.price,demoEconomy[rarityOf(items.find(i=>i.id===o.item)!)].shop);
 assert.deepEqual(restore(JSON.stringify(opened.state)),opened.state);
 for(const rules of [6,7] as const){const old=simulate(42,rules);assert.equal(old.content,5);assert.deepEqual(restore(JSON.stringify(old)),old)}
});
test('v8 reward rarity pools, rerolls and replacement apply exactly',()=>{
 const {state,command}=reachableReward('treasure',8);
 const opened=transition(state,command).state;
 assert.equal(opened.reward!.rarity,'common');
 for(const o of opened.reward!.offers)assert.equal(rarityOf(items.find(i=>i.id===o.item)!),'common');
 const rerolled=transition(opened,legal(opened).find(c=>c.action==='reward-reroll')!).state;
 assert.equal(rerolled.reward!.revision,1);
 for(const o of rerolled.reward!.offers)assert.equal(rarityOf(items.find(i=>i.id===o.item)!),'common');
 const choice=legal(rerolled).find(c=>c.action==='reward-choose')!,item=items.find(i=>i.id===choice.item)!;
 const expected=stats({...rerolled,gear:{...rerolled.gear,[item.slot]:item.id}});
 const result=transition(rerolled,choice).state;
 assert.deepEqual(stats(result),expected);assert.equal(result.gear[item.slot],item.id);
 assert.deepEqual(restore(JSON.stringify(result)),result);
});
test('v8 negative health and shield replacement do not refill spent shields',()=>{
 const base={...start(42,8),gear:{weapon:'last-oath',jar:'sealed-night',offhand:'mirror-buckler'} as const,maxHp:21,hp:10,shield:1,ring:[{id:'swap',kind:'gear' as const,ref:'salt-jar'},{id:'exit',kind:'exit' as const}],gap:0};
 const r=transition(base,{id:'swap',action:'equip'});
 assert.equal(r.state.maxHp,14);assert.equal(r.state.hp,3);assert.equal(r.state.shield,0);assert.equal(r.state.gear.weapon,'last-oath');
 const gem={...base,ring:[{id:'swap',kind:'gear' as const,ref:'smoke-quartz'},{id:'exit',kind:'exit' as const}]};
 const g=transition(gem,{id:'swap',action:'equip'});assert.equal(g.state.shield,1);
});
test('v8 distributed seeds terminate, acquire original gear and replay',()=>{
 const acquired=new Set<string>();
 for(const run of [simulate,simulateBranch])for(let i=0;i<100;i++){
  const s=run(Math.imul(i+1,2654435761)>>>0,8);assert.notEqual(s.status,'playing');assert.ok(s.souls>=0);Object.values(s.gear).forEach(x=>acquired.add(x));assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 assert.ok([...acquired].some(id=>items.find(i=>i.id===id)?.slot==='jar'));
 assert.ok([...acquired].some(id=>items.find(i=>i.id===id)?.slot==='gem'));
});

import {statChoices} from '../packages/engine/builds.ts';
import {artifactActions,type State} from '../packages/engine/index.ts';
test('v9 standard, compromise and specialist deltas apply once with exact HP preview',()=>{
 for(const kind of ['standard','compromise','specialist'] as const){
  for(const option of statChoices(kind)){
   const state:State={...start(42,9),ring:[{id:'altar',kind:'shrine',statChoice:kind},{id:'exit',kind:'exit'}],gap:0};
   const command=legal(state).find(c=>c.action==='stat-choose'&&c.item===option.id)!;
   const prediction=preview(state,command),r=transition(state,command);
   assert.ok(r.accepted);assert.deepEqual(r.state.permanent,option.delta);
   assert.equal(r.state.turn,1);assert.equal(r.state.maxHp,16+(option.delta.health??0));
   assert.deepEqual(prediction.projectedHp,{min:r.state.hp,max:r.state.hp});
   assert.equal(transition(r.state,command).state,r.state);
  }
 }
});
test('v9 spell targeting is explicit, stale targets are rejected and recharge requires three executed attacks',()=>{
 let s:State={...start(42,9),gear:{spellbook:'tome',scroll:'sigil',weapon:'knife'},spellCharge:3,ring:[{id:'a',kind:'enemy',ref:'husk',hp:20},{id:'b',kind:'enemy',ref:'husk',hp:20},{id:'c',kind:'enemy',ref:'husk',hp:20},{id:'e',kind:'enemy',ref:'husk',hp:20}],gap:0};
 const cast=artifactActions(s).find(c=>c.action==='cast'&&c.target==='a')!;
 assert.ok(cast);assert.equal(transition(s,{...cast,target:'b'}).state,s);assert.equal(transition(s,{...cast,atTurn:-1}).state,s);
 const r=transition(s,cast);assert.ok(r.accepted);assert.equal(r.state.spellCharge,0);
 assert.equal(r.state.ring.find(c=>c.id==='a')!.hp,15);assert.equal(r.state.ring.find(c=>c.id==='e')!.hp,20);
 assert.equal(transition(r.state,cast).state,r.state);s=r.state;
 const read=artifactActions(s).find(c=>c.action==='read')!;
 s=transition(s,read).state;assert.equal(s.gear.scroll,undefined);assert.equal(s.spellCharge,0);
 s=transition(s,{id:'a',action:'pass'}).state;assert.equal(s.spellCharge,0);
 for(let i=0;i<3;i++){const attack=legal(s).find(c=>c.action==='attack')!;s=transition(s,attack).state;assert.equal(s.spellCharge,i+1)}
 assert.ok(artifactActions(s).some(c=>c.action==='cast'));
});
test('v9 equipped triggered effects apply deterministically, disappear on replacement and do not affect v8',()=>{
 const state:State={...start(42,9),gear:{weapon:'glass-needle',jar:'deep-vessel',offhand:'mirror-buckler'},shield:0,hp:8,maxHp:22,ring:[{id:'a',kind:'enemy',ref:'husk',hp:8},{id:'b',kind:'enemy',ref:'husk',hp:1},{id:'e',kind:'exit'}],gap:0};
 const hit=transition(state,{id:'a',action:'attack'});assert.ok(hit.outcomes.some(e=>e.type==='status'&&e.kind==='poison'&&e.target==='a'&&e.after===2));
 const kill=transition({...state,ring:[{id:'a',kind:'enemy',ref:'husk',hp:1},{id:'e',kind:'exit'}]},{id:'a',action:'attack'});
 assert.equal(kill.state.hp,10);assert.equal(kill.state.shield,1);
 const old=transition({...state,rules:8},{id:'a',action:'attack'});assert.ok(!old.outcomes.some(e=>e.type==='status'&&e.kind==='poison'));
 const replacement=transition({...state,ring:[{id:'swap',kind:'gear',ref:'salt-jar'},{id:'e',kind:'exit'}]},{id:'swap',action:'equip'}).state;
 const replaced={...replacement,ring:[{id:'a',kind:'enemy' as const,ref:'husk',hp:1},{id:'e',kind:'exit' as const}],gap:0};
 assert.ok(!transition(replaced,{id:'a',action:'attack'}).outcomes.some(e=>e.type==='heal'&&e.source==='deep-vessel'));
});
test('v9 distributed replay retains permanent changes and all earlier profiles',()=>{
 let count=0;
 for(const run of [simulate,simulateBranch])for(let i=0;i<100;i++){
  const s=run(Math.imul(i+1,2654435761)>>>0,9);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);if(Object.keys(s.permanent??{}).length)count++;
 }
 assert.ok(count>0);
});

test('v10 known stray relic uses one free offer, explicit abandon and exact journal replay',()=>{
 const state=start(42,10),command=legal(state).find(c=>c.action==='reward-open')!;
 assert.ok(command);const card=state.ring.find(c=>c.id===command.id)!;
 const r=transition(state,command);assert.ok(r.accepted);assert.equal(r.state.reward!.kind,'stray');
 assert.equal(r.state.reward!.offers.length,1);assert.equal(r.state.reward!.offers[0].item,card.ref);
 assert.equal(r.state.souls,state.souls);assert.equal(r.state.turn,state.turn);
 assert.equal(transition(r.state,command).state,r.state);
 assert.ok(!legal(r.state).some(c=>c.action==='reward-reroll'||c.action==='pass'));
 assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
 const abandon=legal(r.state).find(c=>c.action==='reward-abandon')!;
 const forfeited=transition(r.state,abandon);assert.equal(forfeited.state.turn,1);assert.ok(forfeited.state.reward!.closed);
 assert.equal(forfeited.state.ring.some(c=>c.id===card.id),false);
 const choose=legal(r.state).find(c=>c.action==='reward-choose')!;
 const chosen=transition(r.state,choose);assert.ok(chosen.accepted);assert.equal(chosen.state.turn,1);assert.equal(chosen.state.gear.weapon,card.ref);
 assert.equal(transition(chosen.state,choose).state,chosen.state);
 assert.deepEqual(restore(JSON.stringify(chosen.state)),chosen.state);
 assert.ok(legal(start(42,9)).some(c=>c.action==='equip'));
});
