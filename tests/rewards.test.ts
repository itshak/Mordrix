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
