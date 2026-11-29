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
