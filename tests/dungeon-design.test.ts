import test from 'node:test';
import assert from 'node:assert/strict';
import {start,creatureStats,transition,legal,preview,stats,restore,simulate,simulateBranch,type State,type Card} from '../packages/engine/index.ts';
import {generateCampaign,allOptionalTemplates,campaignExitLocked} from '../packages/engine/campaign.ts';
import {breeds,bandFor,extraPaths,pathRules,rangedDistance} from '../packages/engine/dungeon-design.ts';
import {items,enemies} from '../packages/content/index.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';
const room=(seed:number,depth:number,type:NonNullable<State['campaign']>['visit']['type']='core')=>{
 const s=start(seed,18);s.room=depth;s.campaign!.visit={id:depth+1,depth,type};generateCampaign(s);return s;
};
test('every ordinary combat floor has guaranteed density and rewards with depth-gated breeds',()=>{
 const seen=new Set<string>();let count=0;
 for(let depth=0;depth<15;depth++)for(let seed=0;seed<80;seed++){
  const s=room(seed,depth),foes=s.ring.filter(c=>c.kind==='enemy'),gear=s.ring.filter(c=>c.kind==='gear');
  const band=bandFor(depth);assert.ok(foes.length>=band.foes[0]&&foes.length<=band.foes[1]);
  assert.ok(gear.length>=4);assert.ok(s.ring.some(c=>c.kind==='exit'&&!c.ref));assert.ok(s.ring.some(c=>c.kind==='exit'&&c.ref));
  assert.ok(s.ring.some(c=>c.kind==='heal'));assert.ok(s.ring.some(c=>c.statChoice));
  for(const c of foes){assert.ok(c.breed&&band.pool.includes(c.breed));assert.equal(c.hp,creatureStats(s,c).hp);seen.add(c.breed!);}
  assert.equal(new Set(s.ring.map(c=>c.id)).size,s.ring.length);
  assert.ok(s.ring.length<=24);count++;
 }
 assert.ok(seen.size>=24);assert.equal(count,1200);
});
test('all 25 detour templates are constructible, danger rooms never empty; all breeds have original art families',()=>{
 assert.equal(allOptionalTemplates.length,25);
 for(const id of extraPaths){const rule=pathRules[id],s=room(123,rule.min,id);assert.ok(s.ring.some(c=>c.kind==='exit'));assert.equal(s.ring.filter(c=>c.kind==='enemy').length,rule.foes.length,id);}
 for(const b of Object.values(breeds))assert.ok(enemies.some(e=>e.id===b.ref));
});
test('early pressure and late stat checks are authored, not scaled to current build',()=>{
 const s=room(42,0);const foes=s.ring.filter(c=>c.kind==='enemy');
 assert.ok(foes.some(c=>c.hp!>stats(s).attack));assert.equal(s.ring[0].kind,'gear');
 const late=room(42,14),heavy=late.ring.filter(c=>c.kind==='enemy');assert.ok(heavy.every(c=>c.hp!>=18));
 const c=heavy[0],original=creatureStats(late,c);assert.deepEqual(creatureStats({...late,permanent:{attack:500}},c),original);
});
test('exploders use breed blast damage, poison exploders apply poison without melee blast',()=>{
 const s=start(42,18);s.ring=[{id:'b',kind:'enemy',ref:'fuse-moth',breed:'colossal',hp:1},{id:'x',kind:'enemy',ref:'husk',breed:'triad',hp:30},{id:'e',kind:'exit'}];s.gap=0;
 const r=transition(s,legal(s).find(c=>c.id==='b'&&c.action==='attack')!);assert.ok(r.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'&&e.amount===18));
 s.ring[0]={id:'b',kind:'enemy',ref:'fuse-moth',breed:'spore',hp:1};
 const p=transition(s,legal(s).find(c=>c.id==='b'&&c.action==='attack')!);
 assert.ok(p.outcomes.some(e=>e.type==='status'&&e.kind==='poison'&&e.target==='player'&&e.after>=3));assert.ok(!p.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'));
});
test('rule 18 preserves journals and terminal summary',()=>{
 for(const branch of [false,true])for(const seed of [1,8,19,42]){
  const s=(branch?simulateBranch:simulate)(seed,18);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);summarizeRun(s);
 }
});
