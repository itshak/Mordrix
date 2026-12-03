import test from 'node:test';import assert from 'node:assert/strict';import {start,legal,transition,forecast,preview,potionEffect,restore,neighbors,simulate,stats,parryChance,potionAmount,curseChance,artifactActions,type State,type Command} from '../packages/engine/index.ts';import {validateContent,enemies,legacyEnemies,items,legacyItems} from '../packages/content/index.ts';
test('registry',()=>{assert.equal(legacyEnemies.length,9);assert.equal(legacyItems.length,29);assert.ok(items.length>=50);assert.throws(()=>validateContent([...enemies,enemies[0]],items))});
test('deterministic replay, illegal action, topology and forecast invariants',()=>{for(let seed=0;seed<500;seed++){let s=start(seed);for(let i=0;i<100&&s.status==='playing';i++){const before=JSON.stringify(s);const illegal=transition(s,{id:'stale',action:'attack'});assert.equal(illegal.state,s);assert.equal(illegal.accepted,false);const opts=legal(s);assert.ok(opts.length);const cmd=opts[(seed+i*13)%opts.length];assert.ok(neighbors(s).some(c=>c.id===cmd.id));assert.ok(forecast(s,cmd));assert.equal(JSON.stringify(s),before);const r=transition(s,cmd);assert.equal(r.accepted,true);assert.equal(r.state.turn,s.turn+1);assert.equal(new Set(r.state.ring.map(c=>c.id)).size,r.state.ring.length);assert.ok(r.state.gap>=0&&r.state.gap<Math.max(1,r.state.ring.length));assert.deepEqual(transition(s,cmd),r);s=r.state}assert.deepEqual(restore(JSON.stringify(s)),s)}});
test('winning and losing seeds, terminal and corruption',()=>{const runs=Array.from({length:100},(_,i)=>simulate(i));assert.ok(runs.some(s=>s.status==='won'));assert.ok(runs.every(s=>s.status!=='playing'));const w=runs.find(s=>s.status==='won')!;assert.equal(w.room,3);assert.equal(legal(w).length,0);assert.throws(()=>restore(JSON.stringify({...w,hp:999})));assert.throws(()=>restore('{}'));assert.throws(()=>restore('bad'))});
function fixture(ring:State['ring'],props:Partial<State>={}):State{return {...start(1),ring,gap:0,...props}}
test('wrap and removal preserve adjacency',()=>{let s=fixture([{id:'a',kind:'heal'},{id:'b',kind:'hazard'},{id:'c',kind:'heal'}]);s=transition(s,{id:'c',action:'pass'}).state;assert.equal(s.gap,2);assert.deepEqual(neighbors(s).map(c=>c.id),['b','c']);s=transition(s,{id:'c',action:'take'}).state;assert.deepEqual(neighbors(s).map(c=>c.id),['b','a'])});
test('first strike, explosion chain, armor and poison',()=>{let s=fixture([{id:'a',kind:'enemy',ref:'husk',hp:4},{id:'e',kind:'exit'}]);let r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.hp,s.hp);assert.ok(!r.state.ring.some(c=>c.id==='a'));s=fixture([{id:'a',kind:'enemy',ref:'cinder',hp:3},{id:'b',kind:'enemy',ref:'cinder',hp:2},{id:'e',kind:'exit'}]);r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.hp,s.hp-4);assert.equal(r.state.ring.length,1);s=fixture([{id:'a',kind:'enemy',ref:'mire',hp:8},{id:'e',kind:'exit'}],{gear:{armor:'plate'},shield:1});r=transition(s,{id:'a',action:'attack'});assert.equal(r.state.poison,1);assert.equal(r.state.hp,s.hp-1);assert.equal(r.state.shield,0)});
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

test('poison stacks tick 3,2,1 on both targets and potions cleanse',()=>{
 let s=fixture([{id:'a',kind:'heal'},{id:'b',kind:'enemy',ref:'warden',hp:22,poison:3,poisonSource:'player'},{id:'e',kind:'exit'}],{poison:3,poisonSource:'b'});
 for(const amount of [3,2,1]){const r=transition(s,{id:neighbors(s).find(c=>c.kind!=='enemy')!.id,action:'pass'});assert.deepEqual(r.outcomes.flatMap(e=>e.type==='damage'&&e.kind==='poison'?[e.amount]:[]),[amount,amount]);s=r.state}
 assert.equal(s.poison,0);assert.equal(s.hp,10);assert.equal(s.ring.find(c=>c.id==='b')!.hp,16);
 for(const kind of ['heal','curse'] as const){const r=transition(fixture([{id:'p',kind},{id:'e',kind:'exit'}],{poison:4,hp:1,rng:2000}),{id:'p',action:'take'});assert.equal(r.state.poison,0);assert.ok(r.state.hp>=1);assert.ok(!r.outcomes.some(e=>e.type==='damage'&&e.kind==='poison'))}
});
test('curse profile boundaries, nonlethal floor and no shield mitigation',()=>{
 const p=stats(start(0));for(const [clarity,chance] of [[-100,0],[-1,49],[0,50],[1,51],[40,90],[99,90]])assert.equal(curseChance({...p,clarity}),chance);
 for(const hp of [1,2,3]){const s=fixture([{id:'c',kind:'curse'},{id:'e',kind:'exit'}],{hp,shield:4,rng:2000,boons:{attack:0,armor:0,clarity:-100}});const r=transition(s,{id:'c',action:'take'});assert.equal(r.state.hp,1);assert.equal(r.state.shield,4);assert.equal(r.state.status,'playing');assert.ok(r.outcomes.some(e=>e.type==='damage'&&e.kind==='curse'&&e.hpAfter===1))}
});
test('spatial explosion, frozen suppression and independent attribution',()=>{
 const ring:State['ring']=[{id:'a',kind:'heal'},{id:'b',kind:'enemy',ref:'cinder',hp:1,poison:1,poisonSource:'player'},{id:'c',kind:'enemy',ref:'cinder',hp:2},{id:'d',kind:'enemy',ref:'husk',hp:2},{id:'e',kind:'exit'}];
 const s=fixture(ring);const r=transition(s,{id:'a',action:'pass'});const deaths=r.outcomes.filter(e=>e.type==='death');assert.deepEqual(deaths.map(e=>[e.target,e.source,e.credit]),[['b','player','player'],['c','b','player'],['d','c','player']]);assert.equal(r.state.souls,10);assert.equal(r.state.hp,16-4);assert.equal(new Set(deaths.map(e=>e.target)).size,3);
 const distant=fixture(ring,{gap:0});const noBlast=transition(distant,{id:'e',action:'pass'});assert.equal(noBlast.state.hp,16);
 const frozen=transition(fixture([{id:'f',kind:'enemy',ref:'cinder',hp:1,frozen:true},{id:'e',kind:'exit'}]),{id:'f',action:'attack'});assert.equal(frozen.state.hp,16);assert.ok(!frozen.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'));
});
test('stat breakpoints and preview is independent of RNG',()=>{
 for(const [excess,chance] of [[-1,0],[0,20],[1,20],[2,25],[3,25],[4,30],[5,30],[6,40],[7,40],[8,50],[9,50],[10,60],[19,60],[20,80],[100,80]])assert.equal(parryChance(excess+3,3,2),chance);
 assert.equal(parryChance(3,3,0),100);assert.equal(potionAmount({...stats(start(0)),clarity:-9}),5);
 const s=fixture([{id:'c',kind:'curse'},{id:'e',kind:'exit'}],{poison:3,hp:2});const cmd:Command={id:'c',action:'take'};const before=JSON.stringify(s);assert.deepEqual(preview(s,cmd),preview({...s,rng:987654},cmd));assert.equal(JSON.stringify(s),before);assert.equal(preview(s,cmd).poisonTick,0);assert.equal(preview(s,cmd).lethalRisk,false);
 const strike=fixture([{id:'a',kind:'enemy',ref:'husk',hp:4},{id:'e',kind:'exit'}]);const attack:Command={id:'a',action:'attack'};const forecasted=preview(strike,attack);const actual=transition(strike,attack);assert.equal(forecasted.outgoing?.min,4);assert.equal(forecasted.incoming?.max,0);assert.equal(actual.outcomes.filter(e=>e.type==='damage'&&e.target==='player').length,0);assert.ok(!forecasted.intents.some(e=>e.kind==='strike'&&e.target==='player'));
 assert.throws(()=>restore(JSON.stringify({...start(1),version:1})));
});
test('bounded legal action fuzz checks previews, outcomes, state and replay',()=>{
 for(let seed=0;seed<(process.env.STRESS==='1'?2000:200);seed++){let s=start(seed),rng=seed+123;
  for(let i=0;i<120&&s.status==='playing';i++){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   const options=[...legal(s),...artifactActions(s)],cmd=options[rng%options.length];
   assert.ok(cmd);const before=JSON.stringify(s),p=preview(s,cmd);
   assert.deepEqual(p,preview({...s,rng:s.rng^0x12345678},cmd));
   const r=transition(s,cmd);assert.ok(r.accepted);assert.equal(JSON.stringify(s),before);
   assert.ok(p.projectedHp&&r.state.hp>=p.projectedHp.min&&r.state.hp<=p.projectedHp.max);
   if(p.certainOutcomes)assert.deepEqual(r.outcomes,p.certainOutcomes);
   const deaths=r.outcomes.filter(e=>e.type==='death');assert.equal(new Set(deaths.map(e=>e.target)).size,deaths.length);
   for(const e of r.outcomes)if(e.type==='damage'){assert.ok(e.hpAfter>=0&&e.hpAfter<=e.hpBefore);assert.equal(e.amount-e.mitigated,e.hpBefore-e.hpAfter)}
   assert.ok(r.state.hp>=0&&r.state.hp<=r.state.maxHp&&r.state.poison>=0&&r.state.shield>=0);
   s=r.state;
  }
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
});

test('shared potion effects cleanse living creatures without inventing creature AI',()=>{
 const creature={id:'foe',hp:2,maxHp:6,poison:3};
 const heal=potionEffect(creature,'flask','normal',5);
 assert.deepEqual(heal,{hp:6,poison:0,outcomes:[{type:'status',source:'flask',target:'foe',kind:'poison',before:3,after:0},{type:'heal',source:'flask',target:'foe',amount:4,hpBefore:2,hpAfter:6}]});
 const curse=potionEffect(creature,'chalice','cursed',7,false);
 assert.equal(curse.hp,1);assert.equal(curse.poison,0);
 assert.equal(curse.outcomes[0].type,'status');assert.equal(curse.outcomes[1].type,'damage');
 assert.equal(potionEffect(creature,'chalice','cursed',7,true).hp,6);
 assert.equal(potionEffect({...creature,hp:0},'flask','normal',5).hp,0);
 assert.deepEqual(creature,{id:'foe',hp:2,maxHp:6,poison:3});
});
test('preview exposes distant poison explosion and chained target intents',()=>{
 const s=fixture([{id:'a',kind:'heal'},{id:'b',kind:'enemy',ref:'cinder',hp:1,poison:1,poisonSource:'player'},{id:'c',kind:'enemy',ref:'husk',hp:4},{id:'e',kind:'exit'}]);
 const p=preview(s,{id:'e',action:'pass'});
 assert.ok(p.intents.some(i=>i.source==='b'&&i.target==='c'&&i.kind==='explosion'&&!i.conditional));
 assert.ok(!p.intents.some(i=>i.target==='player'&&i.kind==='explosion'));
});

import {rewardAvailability,rewardInfo} from '../packages/engine/index.ts';
test('v16 dice traces reflect real committed RNG and forecasts do not consume it',()=>{
 const initial=start(42,16);let successes=0,attempts=0,failures=0;
 for(let i=0;i<600;i++){
  const s:State={...initial,rng:Math.imul(i+1,2654435761)>>>0,ring:[{id:'foe',kind:'enemy',ref:'husk',hp:4},{id:'exit',kind:'exit'}],gap:0};
  const cmd:Command={id:'foe',action:'pass'};
  const old=JSON.stringify(s);preview(s,cmd);assert.equal(JSON.stringify(s),old);
  const r=transition(s,cmd),roll=r.rolls?.[0];
  assert.ok(roll);assert.equal(roll.kind,'stealth');assert.equal(roll.chance,stats(s).stealth);
  assert.equal(roll.value,((Math.imul(s.rng,1664525)+1013904223)>>>0)/4294967296*100);
  assert.equal(roll.success,roll.value<roll.chance);
  assert.deepEqual(transition(s,cmd),r);attempts++;
  if(roll.success){successes++;assert.ok(r.outcomes.some(e=>e.type==='reaction'&&e.kind==='stealth'))}else failures++;
 }
 assert.ok(successes>0&&failures>0);assert.ok(Math.abs(successes/attempts-stats(initial).stealth/100)<.035);
});
test('v16 unaffordable chest inspection is free and affordable opening uses exact ledger',()=>{
 const s=start(42,16),chest=s.ring.find(c=>c.options)!;s.gap=s.ring.indexOf(chest);
 const before=JSON.stringify(s),cost=rewardInfo(s,chest).opening;
 assert.ok(cost>0);assert.equal(rewardAvailability(s,chest).shortage,cost);
 assert.match(rewardAvailability(s,chest).reason,/souls/);assert.equal(rewardAvailability(s,chest).canOpen,false);
 assert.equal(transition(s,{id:chest.id,action:'reward-open'}).accepted,false);assert.equal(JSON.stringify(s),before);
 s.souls=cost;assert.equal(rewardAvailability(s,chest).canOpen,true);
 const r=transition(s,legal(s).find(c=>c.id===chest.id&&c.action==='reward-open')!);
 assert.equal(r.accepted,true);assert.equal(r.state.souls,0);assert.equal(r.state.turn,s.turn);assert.equal(r.state.reward?.offers.length,2);
});

import {equipmentHealth} from '../packages/engine/index.ts';
import {lethalReward} from './fixtures/lethal-reward.ts';
test('health comparison uses actual current/max HP instead of equipment bonus',()=>{
 const s=start(42,16);
 const item=items.find(i=>i.id==='bramble-cowl')!;
 assert.equal(stats(s).health,0);
 assert.deepEqual(equipmentHealth(s,item),{hp:17,maxHp:17,rawHp:17,lethal:false,delta:1});
 const wounded={...s,hp:6};assert.equal(equipmentHealth(wounded,item).hp,7);
 const negative=items.find(i=>i.id==='bloodsteel')!;
 assert.deepEqual(equipmentHealth(s,negative),{hp:13,maxHp:13,rawHp:13,lethal:false,delta:-3});
 for(const hp of [1,2,3,4]){const p={...s,hp};const next=equipmentHealth(p,negative);assert.equal(next.hp,Math.max(0,hp-3));assert.equal(next.lethal,hp<=3);}
});
test('reachable lethal relic acquisition resolves once, closes session, and replays terminal state',()=>{
 const {state,command}=lethalReward(),item=items.find(i=>i.id===command.item)!;
 assert.equal(state.hp,2);assert.equal(state.maxHp,16);
 assert.equal(equipmentHealth(state,item).rawHp,-1);
 const result=transition(state,command);
 assert.equal(result.accepted,true);assert.equal(result.state.hp,0);assert.equal(result.state.maxHp,13);
 assert.equal(result.state.status,'lost');assert.equal(result.state.reward?.closed,true);assert.equal(result.state.gear[item.slot],item.id);
 assert.ok(result.outcomes.some(e=>e.type==='death'&&e.target==='player'&&e.credit==='equipment'&&e.source===item.id));
 assert.deepEqual(preview(state,command).projectedHp,{min:0,max:0});
 assert.equal(preview(state,command).lethalRisk,true);
 assert.equal(transition(result.state,command).accepted,false);
 assert.deepEqual(restore(JSON.stringify(result.state)),result.state);
});


import {createHash as hashLegacyRuns} from 'node:crypto';
import {simulate as simulateLegacyRun,simulateBranch as simulateLegacyBranch} from '../packages/engine/index.ts';
test('legacy rules-six command-list optimization preserves complete seeded terminal journals',()=>{
 for(const [run,expected] of [[simulateLegacyRun,'42d1371a48bdfc2d116f83fd5ba135405ff7394d7ec579bce8fb95e911527fae'],[simulateLegacyBranch,'55f358bbb554f902eb0b5ebf93a607cbc54765be50c918c975a51df205afe804']] as const){
  const states=Array.from({length:200},(_,seed)=>run(seed,6));
  assert.equal(hashLegacyRuns('sha256').update(JSON.stringify(states)).digest('hex'),expected);
 }
});
