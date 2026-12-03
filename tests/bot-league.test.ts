import test from 'node:test';
import assert from 'node:assert/strict';
import {dungeonPolicy,start,transition,legal,artifactActions,restore,type State} from '../packages/engine/index.ts';
import {defaultConfig} from '../packages/engine/modes.ts';
import {observe,chooseBot,newMemory,botNames} from '../packages/testing/bot-league.ts';

test('bot observation excludes seed, RNG, hidden identities and unopened treasure pool',()=>{
 const s=start(1,20);
 const hidden={...s,ring:s.ring.map(c=>({...c,obscured:true}))};
 const a=observe(hidden,'dawn',true);
 assert.ok(a.cards.every(c=>Object.keys(c).sort().join(',')==='direction,distance,id,kind'));
 assert.ok(a.candidates.every(c=>!c.forecast&&!c.command.item&&['pass','attack'].includes(c.command.action)));
 assert.ok(!('seed' in a)&&!('rng' in a)&&!('log' in a)&&!('campaign' in a));
 assert.deepEqual(a,observe({...hidden,seed:999,rng:123456},'dawn',true));
 const visible=observe(s,'dawn',true);
 assert.deepEqual(visible,observe({...s,seed:999,rng:123456},'dawn',true));
 for(const c of s.ring.filter(x=>x.kind==='gear'&&x.options))assert.equal(visible.cards.find(x=>x.id===c.id)?.ref,undefined);
});

test('all skill profiles choose legal actions deterministically and preserve replay',()=>{
 for(const bot of botNames){
  const run=()=>{
   let s=start(17,20,{...defaultConfig,difficulty:'normal'}),m=newMemory();
   for(let n=0;n<160&&s.status==='playing';n++){
    const snapshot=JSON.stringify(s),o=observe(s,'dawn',bot==='strategist'),cmd=chooseBot(bot,o,m);
    assert.equal(JSON.stringify(s),snapshot);
    assert.ok([...legal(s),...artifactActions(s)].some(c=>JSON.stringify(c)===JSON.stringify(cmd)),bot);
    const result=transition(s,cmd);assert.equal(result.accepted,true);
    assert.ok(result.state.hp>=0&&result.state.hp<=result.state.maxHp&&result.state.souls>=0);
    s=result.state;
   }
   return s;
  };
  const a=run(),b=run();assert.deepEqual(a,b,bot);assert.deepEqual(restore(JSON.stringify(a)),a);
 }
});

test('direct fighters attack while a collector prioritizes a visible free relic',()=>{
 const s=start(1,20),o=observe(s,'dawn');
 const attack={id:'test-enemy',action:'attack' as const},reward={id:'test-reward',action:'reward-open' as const};
 const enemy={id:attack.id,kind:'enemy' as const,distance:0,direction:'left' as const,hp:8,attack:5,armor:0,speed:4};
 const relic={id:reward.id,kind:'gear' as const,distance:0,direction:'right' as const,opening:0,available:true};
 const fixture={...o,cards:[enemy,relic],left:enemy.id,right:relic.id,candidates:[{command:attack,card:enemy},{command:reward,card:relic}]};
 assert.equal(chooseBot('berserker',fixture,newMemory()).action,'attack');
 assert.equal(chooseBot('collector',fixture,newMemory()).action,'reward-open');
});

test('a full-health final potion does not stall a side visit',()=>{
 const s=start(1,20),o=observe(s,'dawn');
 const potion={id:'last',kind:'heal' as const,distance:0,direction:'right' as const,healing:5};
 const fixture={...o,hp:o.maxHp,visitType:'merchant',cards:[potion],left:potion.id,right:potion.id,candidates:[{command:{id:potion.id,action:'pass' as const},card:potion},{command:{id:potion.id,action:'take' as const},card:potion}]};
 for(const bot of botNames)assert.equal(chooseBot(bot,fixture,newMemory()).action,'take',bot);
});


test('exhausted pursuit of a ranged elite behind a locked gate consumes a potion instead of circling',()=>{
 const o=observe(start(1,20),'dawn');
 const enemy={id:'elite',kind:'enemy' as const,distance:1,direction:'right' as const,hp:11,boss:true};
 const heal={id:'heal',kind:'heal' as const,distance:0,direction:'right' as const,healing:3};
 const gate={id:'gate',kind:'exit' as const,distance:0,direction:'left' as const};
 const fixture={...o,hp:o.maxHp,visitType:'dawn',cards:[enemy,heal,gate],left:gate.id,right:heal.id,candidates:[{command:{id:heal.id,action:'pass' as const},card:heal},{command:{id:heal.id,action:'take' as const},card:heal},{command:{id:gate.id,action:'pass' as const},card:gate}]};
 const m=newMemory();m.visit=o.visit;m.actions=60;m.passes=20;
 assert.equal(chooseBot('tactician',fixture,m).action,'take');
});


test('exhausted locked gate pursuit can consume an unfavorable but nonlethal shrine',()=>{
 const o=observe(start(1,22),'dawn');
 const enemy={id:'elite',kind:'enemy' as const,distance:1,direction:'right' as const,hp:9,boss:true};
 const shrine={id:'shrine',kind:'shrine' as const,distance:0,direction:'right' as const,statChoice:true};
 const gate={id:'gate',kind:'exit' as const,distance:0,direction:'left' as const};
 const fixture={...o,hp:10,visitType:'dawn',cards:[enemy,shrine,gate],left:gate.id,right:shrine.id,candidates:[{command:{id:shrine.id,action:'pass' as const},card:shrine},{command:{id:gate.id,action:'pass' as const},card:gate},{command:{id:shrine.id,action:'stat-choose' as const,item:'speed'},card:shrine,upgrade:-2,statHealthDelta:0},{command:{id:shrine.id,action:'stat-choose' as const,item:'health'},card:shrine,upgrade:-1,statHealthDelta:-10}]};
 const memory=()=>{const m=newMemory();m.visit=o.visit;m.actions=90;m.passes=20;return m};
 assert.equal(chooseBot('tactician',fixture,memory(),2).action,'pass');
 assert.deepEqual(chooseBot('tactician',fixture,memory(),3),{id:'shrine',action:'stat-choose',item:'speed'});
});

test('spell-aware policy detects self-damaging blast, preserves old policy and hides unknown outcomes',()=>{
 let s=start(2,29);for(let i=0;i<23;i++)s=transition(s,dungeonPolicy(s)).state;
 const o=observe(s,'dawn',true,true),a=o.candidates.find(c=>c.command.action==='cast'&&c.command.target==='v2-0')!;
 assert.ok(a.artifactScore!==undefined&&a.artifactScore<0);
 assert.equal(observe(s,'dawn',true).candidates.find(c=>c.command.action==='cast'&&c.command.target==='v2-0')?.artifactScore,undefined);
 const hidden={...s,ring:s.ring.map((c,i)=>i===2?{...c,obscured:true}:c)};
 assert.ok(observe(hidden,'dawn',true,true).candidates.every(c=>c.artifactScore===undefined));
 assert.deepEqual(o,observe({...s,seed:99,rng:77},'dawn',true,true));
});
