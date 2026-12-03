import test from 'node:test';
import assert from 'node:assert/strict';
import {start,transition,policy,branchPolicy,restore,legal,preview,stats,enemyIntents,type State} from '../packages/engine/index.ts';
import {enemies} from '../packages/content/index.ts';
import {dailyConfig,dailySeed,depthCount,effectiveEnemy,difficulties,startingLights,defaultConfig,type RunConfig} from '../packages/engine/modes.ts';
import {emptyProfile,loadProfile,recordCompleted,profileSummary,dailyResults} from '../packages/engine/profile.ts';
import {economyForRules} from '../packages/engine/rewards.ts';
function complete(seed:number,config:RunConfig,branch=false){
 let s=start(seed,15,config);for(let i=0;i<1800&&s.status==='playing';i++){const r=transition(s,(branch?branchPolicy:policy)(s));assert.ok(r.accepted);s=r.state}
 assert.notEqual(s.status,'playing');return s;
}
test('difficulty and lights are independent immutable replay settings',()=>{
 for(const difficulty of difficulties)for(const light of startingLights){
  const config:RunConfig={difficulty,light,mode:'campaign'},s=start(42,15,config);
  assert.deepEqual(s.config,config);assert.equal(s.gear.light,light);assert.equal(s.maxHp,16+stats(s).health);
  for(const c of s.ring.filter(c=>c.kind==='enemy'))assert.equal(c.hp,effectiveEnemy(s,enemies.find(e=>e.id===c.ref)!).hp);
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 assert.deepEqual(start(42,14),start(42,14,defaultConfig));
 assert.throws(()=>start(42,15,{...defaultConfig,difficulty:'unknown' as never}));
});
test('story and harsh share authoritative scaling, prices and RNG-free forecasts',()=>{
 for(const difficulty of difficulties){
  const s=start(42,15,{...defaultConfig,difficulty});
  const foe=enemies.find(e=>e.id==='dawn-regent')!;
  const effective=effectiveEnemy(s,foe);
  assert.equal(effective.hp,difficulty==='story'?34:difficulty==='harsh'?57:42);
  assert.equal(economyForRules(15,difficulty).common.opening,difficulty==='story'?7:difficulty==='harsh'?11:9);
  s.ring=[{id:'boss',ref:foe.id,kind:'enemy',hp:effective.hp,bossCharge:1},{id:'exit',kind:'exit'}];s.gap=0;
  const cmd=legal(s).find(c=>c.id==='exit'&&c.action==='pass')!;
  const p=preview(s,cmd),r=transition(s,cmd);
  assert.deepEqual(p,preview({...s,rng:1234},cmd));
  assert.ok(r.state.hp>=p.projectedHp!.min&&r.state.hp<=p.projectedHp!.max);
  assert.ok(enemyIntents(s).some(i=>i.source==='boss'&&i.amount===(difficulty==='story'?3:difficulty==='harsh'?5:4)));
 }
});
test('daily fixed UTC seeds, seven depths and deterministic final result',()=>{
 const date='2026-11-29',config=dailyConfig(date),seed=dailySeed(date);
 assert.notEqual(seed,dailySeed('2026-11-30'));assert.throws(()=>dailySeed('2026-02-30'));
 assert.throws(()=>start(seed+1,15,config));assert.throws(()=>start(seed,15,{...config,difficulty:'harsh'}));
 const initial=start(seed,15,config);assert.equal(depthCount(initial),7);assert.deepEqual(initial,start(seed,15,config));
 const s=complete(seed,config);assert.ok(s.room<=6);assert.ok(!s.campaign!.history.some(v=>['rest','crucible','pilgrim','altar','curse','ambush','hoard','forge'].includes(v.type)));
 assert.deepEqual(restore(JSON.stringify(s)),s);
});
test('verified profile records are idempotent, track collected items and reject forged saves',()=>{
 const s=complete(42,{...defaultConfig,difficulty:'story'});
 assert.equal(s.status,'won');
 const empty=emptyProfile();assert.equal(recordCompleted(empty,start(42,15)),empty);
 const p=recordCompleted(empty,s);assert.equal(profileSummary(p).completed,1);
 assert.equal(recordCompleted(p,s),p);assert.deepEqual(loadProfile(JSON.stringify(p)),p);
 assert.ok(profileSummary(p).lights.includes('pale-beacon'));assert.ok(profileSummary(p).achievements.includes('Crown of Dawn'));
 assert.ok(profileSummary(p).collection.includes('emberlight'));
 assert.throws(()=>recordCompleted(empty,{...s,souls:s.souls+1}));
 assert.throws(()=>loadProfile('{"version":1,"records":[{}]}'));
 const dusk=complete(42,{...defaultConfig,difficulty:'story'},true);
 const both=recordCompleted(p,dusk);assert.ok(profileSummary(both).lights.includes('eclipse-lamp'));
 assert.equal(profileSummary(both).completed,2);
});
test('daily first and best completed results remain distinct and repeat records do not count',()=>{
 const date='2026-11-29',config=dailyConfig(date),seed=dailySeed(date);
 const first=complete(seed,config),second=complete(seed,config,true);
 let p=recordCompleted(emptyProfile(),first);p=recordCompleted(p,second);
 const results=dailyResults(p,date);assert.equal(results.first?.id,p.records[0].id);
 assert.equal(results.best?.score,Math.max(...p.records.map(r=>r.score)));
 assert.equal(dailyResults(p,'2026-11-30').attempts,0);
 assert.equal(recordCompleted(p,first),p);
});

import {availableItems,unlockItems} from '../packages/content/index.ts';
import {modifiers,normalizeConfig,hasModifier} from '../packages/engine/modes.ts';
import {generateCampaign,campaignExitLocked} from '../packages/engine/campaign.ts';
test('v16 canonical modifier configuration and frail health survive replay and equipment changes',()=>{
 const s=start(42,16,{...defaultConfig,modifiers:['sealed','frail','frail'],unlocks:['dusk','dawn']});
 assert.deepEqual(s.config?.modifiers,['frail','sealed']);assert.deepEqual(s.config?.unlocks,['dawn','dusk']);
 assert.equal(s.maxHp,12);assert.ok(hasModifier(s,'frail'));
 const opened=transition(s,policy(s)).state,chosen=transition(opened,policy(opened)).state;
 assert.equal(chosen.maxHp,16+stats(chosen).health);
 assert.deepEqual(restore(JSON.stringify(chosen)),chosen);
 assert.throws(()=>normalizeConfig({...defaultConfig,modifiers:['invalid' as never]},16));
 assert.throws(()=>start(42,15,{...defaultConfig,modifiers:['frail']}));
});
test('v16 sealed blocks reroll without debit; relentless locks ordinary core exit',()=>{
 const s=start(42,16,{...defaultConfig,modifiers:['sealed','relentless']});
 assert.ok(campaignExitLocked(s));
 const chest=s.ring.find(c=>c.options)!;s.souls=100;s.gap=s.ring.indexOf(chest);
 const cmd=legal(s).find(c=>c.id===chest.id&&c.action==='reward-open')!;
 const opened=transition(s,cmd).state;assert.ok(opened.reward&&!opened.reward.closed);
 assert.ok(!legal(opened).some(c=>c.action==='reward-reroll'));
 const r=transition(opened,{id:chest.id,action:'reward-reroll',session:opened.reward!.id,revision:0});
 assert.equal(r.accepted,false);assert.equal(r.state,opened);
});
test('v16 locked pool never leaks into prior saves, daily or reroll; unlocked items appear in actual generated offers',()=>{
 assert.equal(availableItems(15,['dawn','dusk','daily']).length,60);
 assert.equal(availableItems(16).length,60);assert.equal(availableItems(16,['dawn','dusk','daily']).length,66);
 for(const unlocked of [[],['dawn']] as const){
  const s=start(42,16,{...defaultConfig,unlocks:[...unlocked]});s.room=5;s.campaign!.visit={id:4,depth:5,type:'merchant'};generateCampaign(s);
  const shop=s.ring.find(c=>c.shop)!;
  assert.equal(shop.options!.includes(unlockItems.dawn[0].id),unlocked.length>0);
  assert.ok(!shop.options!.includes(unlockItems.dusk[0].id));
  s.room=4;s.campaign!.visit={id:5,depth:4,type:'core'};generateCampaign(s);
  const cache=s.ring.find(c=>c.options)!;s.souls=100;s.gap=s.ring.indexOf(cache);
  let t=transition(s,legal(s).find(c=>c.id===cache.id&&c.action==='reward-open')!).state;
  for(let i=0;i<5;i++){
   assert.ok(t.reward!.offers.every(o=>availableItems(16,[...unlocked]).some(x=>x.id===o.item)));
   const cmd=legal(t).find(c=>c.action==='reward-reroll');if(!cmd)break;t=transition(t,cmd).state;
  }
 }
 const date='2026-11-29',config=dailyConfig(date,16);
 assert.throws(()=>start(dailySeed(date),16,{...config,unlocks:['dawn']}));
 assert.throws(()=>start(dailySeed(date),16,{...config,modifiers:['frail']}));
});
test('v16 terminal profile merges historical records and separates versioned daily results',()=>{
 let s=start(42,16,{...defaultConfig,difficulty:'story',modifiers:[...modifiers]});
 for(let i=0;i<1800&&s.status==='playing';i++)s=transition(s,branchPolicy(s)).state;
 assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);
 const old=complete(42,{...defaultConfig,difficulty:'story'});
 const previous=recordCompleted(emptyProfile(),old),merged=recordCompleted(previous,s);
 assert.equal(merged.records.length,2);assert.equal(recordCompleted(merged,s),merged);
 assert.deepEqual(loadProfile(JSON.stringify(merged)),merged);
 assert.ok(profileSummary(merged).unlocks.includes('dawn'));
 const date='2026-11-29',dailyOld=complete(dailySeed(date),dailyConfig(date));
 let dailyNew=start(dailySeed(date),16,dailyConfig(date,16));
 for(let i=0;i<1800&&dailyNew.status==='playing';i++)dailyNew=transition(dailyNew,policy(dailyNew)).state;
 const both=recordCompleted(recordCompleted(merged,dailyOld),dailyNew);
 assert.equal(dailyResults(both,date,15).attempts,1);assert.equal(dailyResults(both,date,16).attempts,1);
});

test('v16 relentless halves earned souls, without changing earlier profiles or zero-reward spawns',()=>{
 const make=(rules:15|16,relentless=false)=>{const s=start(42,rules,{...defaultConfig,...(relentless?{modifiers:['relentless'] as NonNullable<RunConfig['modifiers']>}: {})});s.ring=[{id:'foe',kind:'enemy',ref:'husk',hp:1},{id:'exit',kind:'exit'}];s.gap=0;return s};
 const cmd={id:'foe',action:'attack'} as const;
 assert.equal(transition(make(15),cmd).state.souls,4);
 assert.equal(transition(make(16,true),cmd).state.souls,2);
 const spawned=make(16,true);spawned.ring[0].spawned=true;assert.equal(transition(spawned,cmd).state.souls,0);
});

test('all six unlocked relics are obtainable through the actual merchant transaction',()=>{
 for(const [group,relics] of Object.entries(unlockItems)){
  for(const item of relics){
   let acquired=false;
   for(let i=0;i<256&&!acquired;i++){
    const s=start(Math.imul(i+1,2654435761)>>>0,16,{...defaultConfig,unlocks:[group as keyof typeof unlockItems]});
    s.room=12;s.campaign!.visit={id:15,depth:12,type:'merchant'};generateCampaign(s);
    const shop=s.ring.find(c=>c.shop)!;s.gap=s.ring.indexOf(shop);s.souls=500;
    const open=legal(s).find(c=>c.id===shop.id&&c.action==='reward-open')!;
    const r=transition(s,open);assert.ok(r.accepted);
    const choice=legal(r.state).find(c=>c.action==='reward-choose'&&c.item===item.id);
    if(choice){
     const purchase=transition(r.state,choice);assert.ok(purchase.accepted);
     assert.equal(purchase.state.gear[item.slot],item.id);
     assert.ok(purchase.rewardOutcomes?.some(e=>e.type==='acquire'&&e.item===item.id));
     acquired=true;
    }
   }
   assert.ok(acquired,item.id+' not obtainable');
  }
 }
});

import {summarizeRun} from '../packages/engine/run-summary.ts';
import {simulate,artifactActions} from '../packages/engine/index.ts';
import {lethalReward} from './fixtures/lethal-reward.ts';
test('terminal summary is verified, complete, immutable and consistent with profile score',()=>{
 for(const seed of [0,1,2,3,4,42]){
  const state=simulate(seed,16),raw=JSON.stringify(state);
  const summary=summarizeRun(state),record=recordCompleted(emptyProfile(),state).records[0];
  assert.equal(summary.status,state.status);assert.equal(summary.hp,state.hp);assert.equal(summary.maxHp,state.maxHp);
  assert.equal(summary.totals.kills,record.kills);assert.equal(summary.score,record.score);
  assert.equal(summary.totals.soulsEarned-summary.totals.soulsSpent,state.souls);
  assert.equal(summary.acquisitions.length,summary.totals.equipmentAcquired);
  assert.deepEqual(summary.acquired.map(a=>a.id).sort(),record.items);
  assert.ok(Object.values(state.gear).every(id=>summary.acquired.some(a=>a.id===id)));
  assert.ok(summary.acquired.some(a=>a.starting));
  assert.deepEqual(summary,summarizeRun(restore(raw)));assert.equal(JSON.stringify(state),raw);
  assert.throws(()=>summarizeRun({...state,souls:state.souls+1}));
 }
 assert.throws(()=>summarizeRun(start(42,16)));
 const f=lethalReward(),defeat=summarizeRun(transition(f.state,f.command).state);
 assert.equal(defeat.cause,'Equipment: Bloodsteel Edge');assert.equal(defeat.hp,0);
});
test('summary retains replaced equipment and consumed scrolls, not just final gear',()=>{
 let s=start(0,16,{...defaultConfig,difficulty:'story'});
 for(let i=0;i<1800&&s.status==='playing';i++){
  const read=artifactActions(s).find(c=>c.action==='read');
  s=transition(s,read??policy(s)).state;
 }
 const summary=summarizeRun(s);
 assert.ok(summary.acquired.some(a=>!Object.values(s.gear).includes(a.id)));
 assert.ok(summary.totals.scrolls>0);assert.ok(summary.acquired.some(a=>a.id==='sigil'));
 assert.ok(!Object.values(s.gear).includes('sigil'));
});


test('rules 27 Harsh retains tougher enemies but removes compounded early pressure',()=>{
 const config:RunConfig={...defaultConfig,difficulty:'harsh'};
 const old=start(42,26,config),next=start(42,27,config),normal=start(42,27);
 assert.deepEqual(next.ring.map(c=>c.id),old.ring.map(c=>c.id));
 const husk=next.ring.find(c=>c.breed==='husk')!;
 assert.equal(husk.hp,11);assert.equal(old.ring.find(c=>c.breed==='husk')!.hp,12);
 assert.equal(normal.ring.find(c=>c.breed==='husk')!.hp,9);
 const moth=next.ring.find(c=>c.breed==='bead')!;
 assert.ok(moth.hp!>=normal.ring.find(c=>c.breed==='bead')!.hp!);
 assert.deepEqual(restore(JSON.stringify(next)),next);
 assert.deepEqual(normal.ring,start(42,26).ring);
 const date='2026-12-02',seed=dailySeed(date);
 assert.deepEqual(start(seed,27,dailyConfig(date,27)).ring,start(seed,26,dailyConfig(date,26)).ring);
});
test('rules 27 late-game economy reduces premium price cliffs but preserves daily and old prices',()=>{
 const old=economyForRules(26,'normal','campaign'),now=economyForRules(27,'normal','campaign');
 assert.deepEqual(now.common,old.common);assert.deepEqual(now.rare,old.rare);
 assert.equal(now.epic.opening,65);assert.equal(now.legendary.opening,125);
 assert.equal(now.legendary.shop,90);assert.equal(now.legendary.firstReroll,15);
 assert.deepEqual(economyForRules(27,'normal','daily'),old);
 const harsh=economyForRules(27,'harsh','campaign');
 assert.equal(harsh.common.opening,21);assert.equal(harsh.legendary.opening,131);
 assert.ok(harsh.epic.opening>now.epic.opening);
});
