import test from 'node:test';import assert from 'node:assert/strict';import {start,legal,transition,forecast,restore,neighbors,simulate,stats,parryChance,potionAmount,curseChance,artifactActions,type State,type Command} from '../packages/engine/index.ts';import {validateContent,enemies,items} from '../packages/content/index.ts';
test('registry',()=>{assert.equal(enemies.length,9);assert.equal(items.length,29);assert.throws(()=>validateContent([...enemies,enemies[0]],items))});
test('deterministic replay, illegal action, topology and forecast invariants',()=>{for(let seed=0;seed<500;seed++){let s=start(seed);for(let i=0;i<100&&s.status==='playing';i++){const before=JSON.stringify(s);const illegal=transition(s,{id:'stale',action:'attack'});assert.equal(illegal.state,s);assert.equal(illegal.accepted,false);const opts=legal(s);assert.ok(opts.length);const cmd=opts[(seed+i*13)%opts.length];assert.ok(neighbors(s).some(c=>c.id===cmd.id));assert.ok(forecast(s,cmd));assert.equal(JSON.stringify(s),before);const r=transition(s,cmd);assert.equal(r.accepted,true);assert.equal(r.state.turn,s.turn+1);assert.equal(new Set(r.state.ring.map(c=>c.id)).size,r.state.ring.length);assert.ok(r.state.gap>=0&&r.state.gap<Math.max(1,r.state.ring.length));assert.deepEqual(transition(s,cmd),r);s=r.state}assert.deepEqual(restore(JSON.stringify(s)),s)}});
test('winning and losing seeds, terminal and corruption',()=>{const runs=Array.from({length:100},(_,i)=>simulate(i));assert.ok(runs.some(s=>s.status==='won'));assert.ok(runs.every(s=>s.status!=='playing'));const w=runs.find(s=>s.status==='won')!;assert.equal(w.room,3);assert.equal(legal(w).length,0);assert.throws(()=>restore(JSON.stringify({...w,hp:999})));assert.throws(()=>restore('{}'));assert.throws(()=>restore('bad'))});
function fixture(ring:State['ring'],props:Partial<State>={}):State{return {...start(1),ring,gap:0,...props}}
test('wrap and removal preserve adjacency',()=>{let s=fixture([{id:'a',kind:'heal'},{id:'b',kind:'hazard'},{id:'c',kind:'heal'}]);s=transition(s,{id:'c',action:'pass'}).state;assert.equal(s.gap,2);assert.deepEqual(neighbors(s).map(c=>c.id),['b','c']);s=transition(s,{id:'c',action:'take'}).state;assert.deepEqual(neighbors(s).map(c=>c.id),['b','a'])});
test('first strike, explosion chain, armor and poison',()=>{let s=fixture([{id:'a',kind:'enemy',ref:'husk',hp:4},{id:'e',kind:'exit'}]);let r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.hp,s.hp);assert.ok(!r.state.ring.some(c=>c.id==='a'));s=fixture([{id:'a',kind:'enemy',ref:'cinder',hp:3},{id:'b',kind:'enemy',ref:'cinder',hp:2},{id:'e',kind:'exit'}]);r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.hp,s.hp-4);assert.equal(r.state.ring.length,1);s=fixture([{id:'a',kind:'enemy',ref:'mire',hp:8},{id:'e',kind:'exit'}],{gear:{armor:'plate'},shield:1});r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.poison,1);assert.equal(r.state.hp,s.hp);assert.equal(r.state.shield,0)});
test('gear replacement, decline, boss lock',()=>{let s=fixture([{id:'a',kind:'gear',ref:'axe'},{id:'e',kind:'exit'}],{gear:{weapon:'knife'}});assert.equal(stats(s).attack,6);s=transition(s,{id:'a',action:'equip'}).state;assert.equal(stats(s).attack,7);s=fixture([{id:'a',kind:'gear',ref:'axe'},{id:'e',kind:'exit'}],{gear:{weapon:'knife'}});assert.equal(transition(s,{id:'a',action:'decline'}).state.gear.weapon,'knife');s=fixture([{id:'a',kind:'enemy',ref:'warden',hp:16},{id:'e',kind:'exit'}],{room:3});assert.ok(!legal(s).some(c=>c.action==='exit'))});


test('reference stats and minimum attack',()=>{const s=fixture([{id:'a',kind:'enemy',ref:'sentinel',hp:6},{id:'e',kind:'exit'}],{gear:{}});assert.equal(stats(s).stealth,35);assert.equal(stats(s).dodge,1);assert.equal(parryChance(3,3,2),20);assert.equal(parryChance(23,3,2),80);assert.equal(potionAmount({...stats(s),clarity:5}),7);assert.equal(transition(s,{id:'a',action:'attack'}).state.ring[0].hp,4);});

test('cache options, reroll cost and deterministic choice',()=>{
 const cache={id:'cache',kind:'gear' as const,ref:'hood',options:['hood','tome','gauntlets']};
 const s=fixture([cache,{id:'exit',kind:'exit'}],{souls:5});
 assert.equal(legal(s).filter(c=>c.action==='equip').length,3);
 assert.equal(transition(s,{id:'cache',action:'equip',item:'knife'}).accepted,false);
 assert.equal(transition(s,{id:'cache',action:'equip'}).accepted,false);
 const roll=transition(s,{id:'cache',action:'reroll'});
 assert.equal(roll.state.souls,1);assert.equal(roll.state.ring[0].options?.length,3);
 assert.ok(roll.state.ring[0].options?.every(x=>!cache.options.includes(x)));
 assert.deepEqual(roll,transition(s,{id:'cache',action:'reroll'}));
 assert.equal(transition(roll.state,{id:'cache',action:'reroll'}).accepted,false);
 const equip=transition(s,{id:'cache',action:'equip',item:'tome'}).state;
 assert.equal(equip.gear.spellbook,'tome');assert.equal(equip.ring.length,1);
 assert.equal(s.souls,5);
});
test('spellbook hits adjacent enemies only and recharges; scroll consumes itself',()=>{
 const s=fixture([{id:'a',kind:'enemy',ref:'husk',hp:4},{id:'b',kind:'enemy',ref:'husk',hp:4},{id:'c',kind:'enemy',ref:'husk',hp:4},{id:'e',kind:'exit'}],{gap:1,gear:{spellbook:'tome',scroll:'sigil'},poison:2});
 const cast=transition(s,{id:'spellbook',action:'cast'}).state;
 assert.deepEqual(cast.ring.map(c=>c.hp),[1,1,4,undefined]);assert.equal(cast.spellReady,4);
 assert.equal(artifactActions(cast).some(c=>c.action==='cast'),false);
 assert.equal(transition(cast,{id:'spellbook',action:'cast'}).accepted,false);
 const read=transition(cast,{id:'scroll',action:'read'}).state;
 assert.equal(read.shield,4);assert.equal(read.poison,0);assert.equal(read.gear.scroll,undefined);
 assert.equal(transition(read,{id:'scroll',action:'read'}).accepted,false);
 const ready={...read,turn:4};assert.ok(artifactActions(ready).some(c=>c.action==='cast'));
 const killed=transition(ready,{id:'spellbook',action:'cast'}).state;assert.equal(killed.souls,8);assert.equal(killed.ring.length,2);
});
test('artifact and cache replay through generated rooms',()=>{
 let s=start(0);
 const apply=(cmd:Command)=>{const result=transition(s,cmd);assert.equal(result.accepted,true);s=result.state};
 apply({id:neighbors(s)[0].id,action:'exit'});
 apply({id:neighbors(s)[0].id,action:'pass'});
 const cache=neighbors(s).find(c=>c.options)!;
 apply({id:cache.id,action:'equip',item:'tome'});
 assert.equal(s.gear.spellbook,'tome');
 for(let i=0;i<8&&!artifactActions(s).some(c=>c.action==='cast');i++)apply({id:neighbors(s)[0].id,action:'pass'});
 assert.ok(artifactActions(s).some(c=>c.action==='cast'));
 apply({id:'spellbook',action:'cast'});
 assert.deepEqual(restore(JSON.stringify(s)),s);
});

test('merchant prices, insufficient funds, rarity and one purchase',()=>{
 const shop={id:'shop',kind:'gear' as const,shop:true,options:['bloodsteel','moonward','nightglove']};
 const s=fixture([shop,{id:'exit',kind:'exit'}],{souls:8});
 assert.equal(transition(s,{id:'shop',action:'equip',item:'bloodsteel'}).accepted,false);
 assert.equal(transition(s,{id:'shop',action:'reroll'}).accepted,false);
 const result=transition(s,{id:'shop',action:'equip',item:'moonward'});
 assert.equal(result.accepted,true);assert.equal(result.state.souls,0);assert.equal(result.state.gear.armor,'moonward');assert.equal(result.state.ring.length,1);
 assert.equal(s.souls,8);assert.equal(transition(result.state,{id:'shop',action:'equip',item:'nightglove'}).accepted,false);
});
test('curse is deterministic, clarity improves chance, and shields do not absorb curse',()=>{
 assert.equal(curseChance({...stats(start(0)),clarity:0}),50);assert.equal(curseChance({...stats(start(0)),clarity:99}),90);
 const outcomes=new Set<string>();
 for(let rng=0;rng<5000;rng+=113){const s=fixture([{id:'curse',kind:'curse'},{id:'exit',kind:'exit'}],{rng,hp:8,shield:4,gear:{}});const cmd:Command={id:'curse',action:'take'};const r=transition(s,cmd);assert.equal(r.state.shield,4);assert.ok([5,15].includes(r.state.hp));assert.deepEqual(r,transition(s,cmd));outcomes.add(String(r.state.hp));assert.ok(forecast(s,cmd).includes('50%'))}
 assert.equal(outcomes.size,2);
});
test('unrelated equipment does not refill spent shield',()=>{
 const s=fixture([{id:'a',kind:'gear',ref:'knife'},{id:'e',kind:'exit'}],{gear:{charm:'bone'},shield:0});
 assert.equal(transition(s,{id:'a',action:'equip'}).state.shield,0);
});

test('branch routes are optional, deterministic, and shrine choice is exclusive',()=>{
 let s=start(42);
 const apply=(cmd:Command)=>{const result=transition(s,cmd);assert.equal(result.accepted,true);s=result.state};
 apply({id:neighbors(s)[0].id,action:'pass'});
 const gate=neighbors(s).find(c=>c.ref==='sanctuary')!;
 assert.ok(forecast(s,{id:gate.id,action:'exit'}).includes('Safe route'));
 apply({id:gate.id,action:'exit'});
 assert.equal(s.region,'sanctuary');assert.equal(s.room,1);
 assert.equal(s.ring.some(c=>c.kind==='enemy'),false);
 apply({id:neighbors(s).at(-1)!.id,action:'take'});
 const altar=neighbors(s).find(c=>c.kind==='shrine')!;
 apply({id:altar.id,action:'take'});
 assert.equal(s.boons.attack,1);assert.equal(stats(s).attack,5);assert.equal(s.ring.some(c=>c.kind==='shrine'),false);
 apply({id:neighbors(s)[0].id,action:'pass'});
 const trial=neighbors(s).find(c=>c.ref==='trial')!;
 apply({id:trial.id,action:'exit'});
 assert.equal(s.region,'trial');assert.equal(s.room,2);
 assert.deepEqual(s.route,['normal','sanctuary','trial']);
 assert.equal(legal(s).some(c=>c.action==='exit'),false);
 assert.deepEqual(restore(JSON.stringify(s)),s);
});
test('new enemy abilities and trial exit lock',()=>{
 const e={id:'exit',kind:'exit' as const};
 let s=fixture([{id:'thorn',kind:'enemy',ref:'thorn',hp:1},e],{gear:{},region:'trial'});
 const r=transition(s,{id:'thorn',action:'attack'});
 assert.equal(r.state.hp,s.hp-1);assert.ok(r.events.includes('Thorns 1'));assert.ok(legal(r.state).some(c=>c.action==='exit'));
 s=fixture([{id:'leech',kind:'enemy',ref:'leech',hp:2},e],{rng:1000,gear:{},region:'trial'});
 const leech=transition(s,{id:'leech',action:'attack'});
 assert.ok(leech.events.some(e=>e.includes('drained 2 HP')));
 s=fixture([{id:'lancer',kind:'enemy',ref:'lancer',hp:5},e],{rng:1000,gear:{},region:'trial'});
 const attack=transition(s,{id:'lancer',action:'attack'});
 assert.equal(attack.state.hp,s.hp-4);assert.ok(forecast(s,{id:'lancer',action:'attack'}).includes('4 return damage'));
});
