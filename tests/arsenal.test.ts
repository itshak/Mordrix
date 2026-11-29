import test from 'node:test';
import assert from 'node:assert/strict';
import {items,availableItems,slots} from '../packages/content/index.ts';
import {arsenal} from '../packages/content/relic-expansion.ts';
import {activeEffect,arsenalDescriptions} from '../packages/engine/arsenal-effects.ts';
import {start,transition,artifactActions,bookCharge,legal,preview,restore,simulate,stats,type State,type Card} from '../packages/engine/index.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';
const exit:Card={id:'exit',kind:'exit'};
function fixture(extra:Partial<State>={}):State{return {...start(42,19),ring:[{id:'foe',kind:'enemy',ref:'husk',breed:'husk',hp:5},{id:'other',kind:'enemy',ref:'husk',breed:'hound',hp:7},exit],gap:0,...extra}}
test('arsenal adds three original relics in every slot, only for new rules',()=>{
 assert.equal(arsenal.length,45);assert.equal(items.length,111);
 assert.equal(availableItems(18).length,60);assert.equal(availableItems(19).length,105);assert.equal(availableItems(19,['dawn','dusk','daily']).length,111);
 for(const slot of slots)assert.equal(arsenal.filter(i=>i.slot===slot).length,3);
 for(const item of arsenal.filter(i=>['spellbook','scroll'].includes(i.slot)))assert.ok(activeEffect(item.id,19));
});
test('mending and venom books have distinct free effects and cooldowns',()=>{
 const s=fixture({gear:{light:'emberlight',spellbook:'mending-pages'},spellCharge:4,hp:8,poison:3});
 const cmd=artifactActions(s)[0];assert.equal(cmd.target,'player');assert.equal(bookCharge(s),4);
 const r=transition(s,cmd);assert.ok(r.accepted);assert.equal(r.state.turn,s.turn);assert.equal(r.state.hp,12);assert.equal(r.state.poison,0);assert.equal(r.state.spellCharge,0);assert.equal(artifactActions(r.state).length,0);
 assert.equal(preview(s,cmd).projectedHp?.min,12);
 const v=fixture({gear:{light:'emberlight',spellbook:'venom-pages'},spellCharge:3,poison:2});
 const poison=transition(v,artifactActions(v)[0]);assert.equal(poison.state.ring[0].poison,5);assert.equal(poison.state.hp,v.hp);assert.equal(poison.state.turn,v.turn);
});
test('targeted scroll splash, immediate deaths, consumption and spell synergies',()=>{
 const s=fixture({gear:{light:'emberlight',scroll:'shatter-script',necklace:'soul-chime',jar:'echo-vessel'},hp:9});
 const r=transition(s,artifactActions(s)[0]);assert.ok(r.accepted);assert.equal(r.state.turn,s.turn);assert.equal(r.state.gear.scroll,undefined);assert.equal(r.state.hp,11);
 assert.equal(r.state.ring.find(c=>c.id==='other')!.hp,3);assert.ok(!r.state.ring.some(c=>c.id==='foe'));assert.equal(r.state.souls,7);
 assert.equal(transition(r.state,artifactActions(s)[0]).accepted,false);
});
test('freeze book suppresses explosive death effect and needs four attacks to recharge',()=>{
 const s=fixture({gear:{light:'emberlight',spellbook:'winter-pages'},spellCharge:4,ring:[{id:'b',kind:'enemy',ref:'fuse-moth',breed:'bead',hp:1},exit]});
 const r=transition(s,artifactActions(s)[0]);assert.equal(r.state.ring[0].frozen,true);
 const hit=transition(r.state,legal(r.state).find(c=>c.action==='attack')!);assert.ok(hit.accepted);assert.equal(hit.state.spellCharge,1);assert.ok(!hit.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'));
});
test('empty-slot clarity and splash are real mechanical effects',()=>{
 const s=fixture({gear:{light:'emberlight',gem:'void-pearl',weapon:'bell-hammer'}});
 assert.equal(stats(s).clarity,7);
 const hit=transition(s,legal(s).find(c=>c.action==='attack')!);
 assert.ok(hit.outcomes.some(e=>e.type==='damage'&&e.target==='other'&&e.amount===2&&e.kind==='soul'));
});
test('new run journals reconstruct full acquisition statistics and preserve currency',()=>{
 for(const seed of [1,8,19,42]){const s=simulate(seed,19);assert.notEqual(s.status,'playing');assert.deepEqual(restore(JSON.stringify(s)),s);const sum=summarizeRun(s);assert.equal(sum.totals.soulsEarned-sum.totals.soulsSpent,s.souls);}
});
