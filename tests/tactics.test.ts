import {artifactActions} from '../packages/engine/index.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {start,transition,preview,legal,restore,creatureStats,neighbors,type Card,type State} from '../packages/engine/index.ts';
import {breeds,type BreedId} from '../packages/engine/dungeon-design.ts';
import {nextEnemyIntent,phaseShielded} from '../packages/engine/encounters.ts';
import {generateCampaign} from '../packages/engine/campaign.ts';
const foe=(id:BreedId,name:string=id):Card=>({id:name,kind:'enemy',breed:id,ref:breeds[id].ref,hp:breeds[id].hp});
const heal=(id:string):Card=>({id,kind:'heal',potionSize:3});
const fixture=(ring:Card[],turn=0):State=>({...start(5,20),ring,gap:0,turn,hp:80,maxHp:80,gear:{weapon:'knife'},permanent:{health:64,armor:12,speed:30},poison:0});
test('every third action opens phase shield, preview and actual melee agree; rules 19 unchanged',()=>{
 const cmd={id:'phaser',action:'attack'} as const;
 for(const turn of [0,1,2,3,4,5]){
  const s=fixture([foe('phaser'),heal('a'),heal('b')],turn),r=transition(s,cmd),p=preview(s,cmd);
  assert.ok(r.accepted);const before=s.ring[0].hp!,after=r.state.ring.find(c=>c.id==='phaser')?.hp??0;
  assert.equal(phaseShielded(s,s.ring[0]),(turn+1)%3!==0);
  if((turn+1)%3!==0){assert.equal(after,before);assert.equal(p.outgoing?.max,0);assert.equal(p.outgoing?.min,0)}
  else {assert.ok(after<before);assert.ok(p.outgoing!.max>0)}
 }
 const old={...fixture([foe('phaser'),heal('a')]),rules:19 as const};assert.ok(transition(old,cmd).state.ring[0].hp!<old.ring[0].hp!);
 const frozen=fixture([{...foe('phaser'),frozen:true},heal('a')]);assert.ok(transition(frozen,cmd).state.ring[0].hp!<frozen.ring[0].hp!);
});
test('ranged attacks occur every in-range turn, but never from the front',()=>{
 const s=fixture([heal('a'),foe('archer'),heal('b'),heal('c')]);
 assert.equal(nextEnemyIntent(s,s.ring[1],1)?.kind,'ranged');
 assert.equal(nextEnemyIntent(s,s.ring[1],2)?.kind,'ranged');
 const front=fixture([foe('archer'),heal('a'),heal('b')]);assert.equal(nextEnemyIntent(front,front.ring[0],1)?.kind,'wait');
 const far=fixture([heal('a'),heal('b'),foe('sniper'),heal('c'),heal('d'),heal('e')]);assert.equal(nextEnemyIntent(far,far.ring[2],1)?.kind,'ranged');
 const r=transition(s,{id:'c',action:'take'});assert.ok(r.outcomes.some(e=>e.source==='archer'&&(e.type==='damage'&&e.kind==='ranged'||e.type==='reaction'&&e.kind==='dodge')));
});
test('pursuer moves across an empty object while stationary vessels never arm; roaming fuse arms on arrival and chain detonates',()=>{
 const s=fixture([heal('a'),foe('bead'),heal('b'),heal('c'),heal('d')]);
 assert.equal(nextEnemyIntent(s,s.ring[1],1)?.kind,'move');
 const r=transition(s,{id:'d',action:'take'});assert.equal(r.state.ring.find(c=>c.id==='bead')?.countdown,2);
 const vessel=fixture([foe('vessel'),heal('a'),heal('b')]);assert.equal(nextEnemyIntent(vessel,vessel.ring[0],1)?.kind,'wait');
 const chain=fixture([{...foe('bead'),countdown:1},{...foe('vessel'),hp:1},foe('hound'),heal('b')]);
 const hit=transition(chain,{id:'b',action:'pass'});
 assert.ok(hit.outcomes.some(e=>e.type==='death'&&e.target==='bead'));
 assert.ok(hit.outcomes.some(e=>e.type==='death'&&e.target==='vessel'));
 assert.ok(hit.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'&&e.source==='vessel'));
});
test('poison fuse and periodic pulse advertise and resolve their behavior',()=>{
 const spore=fixture([{...foe('spore'),countdown:1},heal('a'),heal('b')]);
 assert.equal(nextEnemyIntent(spore,spore.ring[0],1)?.kind,'detonate');
 const r=transition(spore,{id:'b',action:'take'});assert.ok(r.outcomes.some(e=>e.type==='status'&&e.kind==='poison'&&e.source==='spore'));
 const pulse=fixture([foe('pulse'),heal('a'),foe('husk'),heal('b')],2);
 assert.equal(nextEnemyIntent(pulse,pulse.ring[0],3)?.kind,'pulse');
 const result=transition(pulse,{id:'b',action:'take'});
 assert.ok(result.outcomes.some(e=>e.type==='damage'&&e.source==='pulse'&&e.target==='player'));
 const rage=fixture([foe('rage'),heal('a'),heal('b')],3);assert.equal(nextEnemyIntent(rage,rage.ring[0],4)?.kind,'periodic-strike');
});
test('threat introductions guaranteed in every seed; new saves replay and legacy rules stay independent',()=>{
 const required=['bead','vessel','archer','rage','spore','latch','mantle','phaser','pulse','venom','sniper'];
 for(let depth=0;depth<required.length;depth++)for(let seed=0;seed<25;seed++){
  const s=start(seed,20);s.room=depth;s.campaign!.visit={id:depth+1,depth,type:'core'};generateCampaign(s);
  assert.ok(s.ring.some(c=>c.breed===required[depth]),depth+' '+seed);
 }
 for(const rules of [19,20] as const){let s=start(42,rules);for(let i=0;i<20&&s.status==='playing';i++)s=transition(s,legal(s)[0]).state;assert.deepEqual(restore(JSON.stringify(s)),s);}
});

import {tacticalTelegraph,compactFeedback,impactLabel} from '../packages/presentation/tactical-feedback.ts';
import {cachedPreview} from '../packages/presentation/preview-cache.ts';
test('telegraph matches true attack window even away from player; hidden cards do not leak',()=>{
 const s=fixture([heal('a'),foe('phaser'),heal('b'),heal('c')]);
 assert.equal(tacticalTelegraph(s,s.ring[1])?.title,'Shield · 2 turns');
 assert.equal(tacticalTelegraph({...s,turn:2},s.ring[1])?.title,'Vulnerable now');
 assert.equal(tacticalTelegraph(s,{...s.ring[1],obscured:true}),undefined);
 assert.equal(tacticalTelegraph(s,{...s.ring[1],frozen:true})?.title,'Frozen');
 const imminent=fixture([{...foe('bead'),countdown:1},heal('a')]);
 assert.equal(tacticalTelegraph(imminent,imminent.ring[0])?.title,'Detonates next');
});
test('feedback groups repeated damage without altering exact outcomes and shared preview cache is state-scoped',()=>{
 const s=fixture([foe('phaser'),heal('a')]),cmd={id:'phaser',action:'attack'} as const;
 const r=transition(s,cmd);const original=JSON.stringify(r.outcomes);
 assert.ok(compactFeedback(r.outcomes).some(e=>impactLabel(e)==='BLOCKED'));
 assert.equal(JSON.stringify(r.outcomes),original);
 const p=cachedPreview(s,cmd);assert.equal(p,cachedPreview(s,{...cmd}));assert.deepEqual(p,preview(s,cmd));
 assert.notEqual(cachedPreview({...s,turn:2},cmd),p);
});

import {burstStyle,particleOffsets} from '../packages/presentation/motion-design.ts';
import {actionCue} from '../packages/presentation/audio.ts';
import {synthesizeWav} from '../packages/presentation/sound-synthesis.ts';
test('distinct bounded combat particles are deterministic and finite',()=>{
 for(const k of Object.keys(burstStyle) as (keyof typeof burstStyle)[]){
  const a=particleOffsets(k);assert.deepEqual(a,particleOffsets(k));assert.equal(a.length,burstStyle[k].count*3);assert.ok(a.every(Number.isFinite));assert.ok(a.length<=84);assert.ok(burstStyle[k].duration<700);
 }
});
test('tactical audio distinguishes resolved outcomes without modifying historical cue selection',()=>{
 const shield=fixture([foe('phaser'),heal('a')]),cmd={id:'phaser',action:'attack'} as const;
 const r=transition(shield,cmd);
 assert.equal(actionCue(cmd,r.outcomes,r.state.status,20),'shield');
 assert.equal(actionCue(cmd,r.outcomes,r.state.status,19),'guard');
 const kinds=['arrow','critical','shield','fuse','pulse','dodge','venom'];
 const signals=kinds.map(k=>new Int16Array(synthesizeWav(k),44));
 for(const samples of signals){assert.ok(samples.length>1000);assert.ok(samples.some(x=>x!==0));assert.ok(samples.every(x=>Math.abs(x)<32767))}
 assert.equal(new Set(signals.map(a=>a.length)).size,7);
});

import {arenaTheme,arenaPalette,backdropTint} from '../packages/presentation/scene-design.ts';
test('finale lighting follows actual visit, with distinct palettes and legacy preservation',()=>{
 const state=start(1,20);
 assert.equal(arenaTheme(state),'regional');
 for(const ending of ['dawn','dusk'] as const){
  const finale={...state,campaign:{...state.campaign!,visit:{...state.campaign!.visit,type:ending}}};
  assert.equal(arenaTheme(finale),ending);
  assert.equal(arenaTheme({...finale,rules:19}),'regional');
 }
 assert.notEqual(arenaPalette('dawn')!.lamp,arenaPalette('dusk')!.lamp);
 assert.notEqual(backdropTint('dawn'),backdropTint('dusk'));
 assert.equal(arenaPalette('regional'),undefined);
});

import {dungeonPolicy} from '../packages/engine/index.ts';
import {oraclePhaseSources} from '../packages/presentation/motion-design.ts';
import {oracleMark} from '../packages/presentation/tactical-feedback.ts';
test('real Oracle phase transition deduplicates motion and marks the exact visible targets',()=>{
 let s=start(3816266512,20);
 for(let i=0;i<386;i++)s=transition(s,dungeonPolicy(s,false,'dusk')).state;
 const r=transition(s,dungeonPolicy(s,false,'dusk')),boss=r.state.ring.find(c=>c.ref==='dusk-oracle')!;
 assert.equal(boss.bossCharge,2);
 assert.deepEqual(oraclePhaseSources(s,r.state,r.outcomes),[boss.id]);
 assert.deepEqual(oraclePhaseSources(r.state,r.state,r.outcomes),[]);
 for(const c of r.state.ring){
  assert.equal(oracleMark(r.state,c),boss.bossMarks!.includes(c.id)?2:undefined);
  assert.equal(oracleMark(r.state,{...c,obscured:true}),undefined);
  assert.equal(oracleMark({...r.state,rules:19},c),undefined);
 }
 assert.equal(oracleMark({...r.state,ring:r.state.ring.map(c=>c.id===boss.id?{...c,obscured:true}:c)},boss),undefined);
 assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
});

import {motionCues,burstFrame,defeatFrame} from '../packages/presentation/motion-design.ts';
test('motion cue priority, hidden-information boundary, and finite choreography',()=>{
 const state=start(1,20),target=state.ring.find(c=>c.kind==='enemy')!.id;
 const damage={type:'damage' as const,source:'player',target,kind:'physical' as const,amount:4,mitigated:0,hpBefore:5,hpAfter:1,critical:true,credit:'player'};
 const heal={type:'heal' as const,source:'potion',target:'player',amount:3,hpBefore:4,hpAfter:7};
 const guard={...damage,critical:false,amount:0,hpAfter:5};
 assert.deepEqual(motionCues(state,state,[damage,damage,heal,guard]).map(c=>c.kind),['critical','guard','heal']);
 const hidden={...state,ring:state.ring.map(c=>c.id===target?{...c,obscured:true}:c)};
 assert.deepEqual(motionCues(hidden,hidden,[damage,guard,heal]).map(c=>c.kind),['heal']);
 assert.deepEqual(motionCues({...state,rules:19},state,[damage]),[]);
 assert.deepEqual(motionCues(state,{...state,campaign:{...state.campaign!,visit:{...state.campaign!.visit,id:99}}},[damage]),[]);
 for(const kind of Object.keys(burstStyle) as (keyof typeof burstStyle)[]){
  for(let i=0;i<=20;i++){const v=burstFrame(kind,i/20);assert.ok(Object.values(v).every(Number.isFinite));assert.ok(v.opacity>=0&&v.opacity<=1&&v.scale>0)}
  assert.equal(burstFrame(kind,1).opacity,0);assert.equal(burstFrame(kind,1).particles,0);
 }
 assert.equal(defeatFrame(0).scale,1);assert.equal(defeatFrame(1).scale,0);assert.equal(defeatFrame(1).opacity,0);
});

import {actorCues,actorDuration,actorFrame,type ActorMotionKind} from '../packages/presentation/motion-design.ts';
test('real enemy acting follows resolved outcomes and returns exactly to rest',()=>{
 const wanted=new Map<number,ActorMotionKind>([[4,'lunge'],[12,'advance'],[80,'arm'],[123,'guard'],[124,'open'],[147,'blink'],[169,'stagger'],[194,'retreat'],[240,'fire'],[309,'summon']]);
 let state=start(1,20);
 for(let i=0;i<=309;i++){
  const result=transition(state,dungeonPolicy(state));
  assert.equal(result.accepted,true);
  const cues=actorCues(state,result.state,result.outcomes);
  assert.ok(cues.length<=5);
  assert.equal(new Set(cues.map(c=>c.id)).size,cues.length);
  if(wanted.has(i))assert.ok(cues.some(c=>c.kind===wanted.get(i)),i+': '+JSON.stringify(cues));
  state=result.state;
 }
 for(const kind of Object.keys(actorDuration) as ActorMotionKind[]){
  assert.deepEqual(actorFrame(kind,0),actorFrame(kind,1));
  assert.deepEqual(actorFrame(kind,1),{radial:0,lift:0,roll:0,pitch:0,scale:1,glow:0});
  assert.ok(actorDuration[kind]<=600);
  for(let i=0;i<=20;i++){const f=actorFrame(kind,i/20);assert.ok(Object.values(f).every(Number.isFinite));assert.ok(Math.abs(f.radial)<=.62&&Math.abs(f.roll)<=.12&&f.scale>=.84&&f.scale<=1.12);}
 }
 const before=start(1,20),id=before.ring.find(c=>c.kind==='enemy')!.id;
 const hidden={...before,ring:before.ring.map(c=>c.id===id?{...c,obscured:true}:c)};
 const event={type:'countdown' as const,source:id,target:id,before:0,after:2};
 assert.equal(actorCues(before,before,[event]).length,1);
 assert.deepEqual(actorCues(before,hidden,[event]),[]);
 assert.deepEqual(actorCues({...before,rules:19},before,[event]),[]);
});

import {unwrapCardAngle} from '../packages/presentation/motion-design.ts';
test('card angles preserve exact resting targets and choose shortest arc across wrap',()=>{
 const previous=-1.253864217863266,goal=-1.2538642178632653;
 assert.equal(unwrapCardAngle(previous,goal),previous);
 let target=3.1;
 target=unwrapCardAngle(target,-3.1);
 assert.ok(target>3.1&&target<3.3);
 for(let i=0;i<100;i++)assert.equal(unwrapCardAngle(target,-3.1),target);
 assert.ok(Math.abs(unwrapCardAngle(0,1)-1)<1e-12);
});


import {effectRecipes,extraGlyphs} from '../packages/presentation/effect-glyphs.ts';
import {statShapes} from '../packages/presentation/stat-icons.ts';
import {items as glyphItems} from '../packages/content/index.ts';
import {referenceEffects as glyphReferenceEffects} from '../packages/engine/reference-effects.ts';
import {arsenalDescriptions as glyphArsenalDescriptions,activeEffect as glyphActiveEffect} from '../packages/engine/arsenal-effects.ts';
test('every current relic effect has an explicit glyph recipe and valid artwork',()=>{
 for(const item of glyphItems){
  const expected=(item.effects?.length??0)+(glyphReferenceEffects[item.id]?.length??0)+(item.id==='deep-vessel'?1:0)+(glyphArsenalDescriptions[item.id]?.length??0)+(glyphActiveEffect(item.id,20)?1:0);
  const recipes=effectRecipes(item);
  assert.equal(recipes.length,expected,item.id);
  for(const recipe of recipes){assert.ok(recipe.length>0);for(const token of recipe)assert.ok(extraGlyphs[token.key]||token.key in statShapes,item.id+': '+token.key)}
 }
 assert.deepEqual(effectRecipes(glyphItems.find(i=>i.id==='spore-weave')!)[0].map(t=>t.key),['kill','adjacent','poison']);
 assert.ok(effectRecipes(glyphItems.find(i=>i.id==='shatter-script')!)[0].some(t=>t.key==='soulDamage'));
});


test('rules 21 starts with two families and guarantees gradual core introductions across seeds and modes',()=>{
 const expected=['bead','vessel','archer','venom','latch','rage','mantle','phaser','pulse','sniper'];
 for(const difficulty of ['story','normal','harsh'] as const)for(let seed=0;seed<40;seed++){
  const opening=start(seed,21,{difficulty,light:'emberlight',mode:'campaign',modifiers:[],unlocks:[]});
  const foes=opening.ring.filter(c=>c.kind==='enemy');
  assert.deepEqual(foes.map(c=>c.breed).sort(),['bead','husk','husk','husk']);
  assert.equal(opening.ring[2].breed,'bead');assert.equal(opening.ring[3].kind,'heal');
  assert.equal(opening.ring[0].kind,'gear');assert.equal(opening.ring.filter(c=>c.kind==='heal').length,2);
  assert.equal(opening.ring.filter(c=>c.freeReward).length,2);assert.deepEqual(restore(JSON.stringify(opening)),opening);
  for(let depth=1;depth<expected.length;depth++){
   const s={...opening,room:depth,campaign:{...opening.campaign!,visit:{id:depth,depth,type:'core' as const}}};generateCampaign(s);
   assert.ok(s.ring.some(c=>c.breed===expected[depth]),String(depth));
   if(depth<2)assert.ok(s.ring.filter(c=>c.kind==='enemy').every(c=>['husk','hound','bead','vessel'].includes(c.breed!)));
  }
 }
});
test('rules 21 archer hits from one intervening card, sniper from two; neither shoots in melee',()=>{
 const s={...fixture([heal('a'),foe('archer'),heal('b'),heal('c')]),rules:21 as const};
 const result=transition(s,{id:'c',action:'pass'});assert.ok(result.outcomes.some(e=>e.type==='damage'&&e.kind==='ranged'&&e.source==='archer'&&e.target==='player'||e.type==='reaction'&&e.kind==='dodge'&&e.source==='archer'));
 for(const b of ['archer','sniper'] as const){const far={...fixture([heal('a'),heal('b'),foe(b),heal('c'),heal('d'),heal('e')]),rules:21 as const};assert.equal(nextEnemyIntent(far,far.ring[2],1)?.kind,b==='archer'?'wait':'ranged');const front={...fixture([foe(b),heal('a'),heal('b')]),rules:21 as const};assert.equal(nextEnemyIntent(front,front.ring[0],1)?.kind,'wait');}
});
test('rules 21 fuse arms, ticks, then explodes and damages adjacent creatures even when the player escapes',()=>{
 let s:State={...fixture([foe('bead'),foe('husk'),heal('a'),heal('b'),heal('c'),heal('d')]),rules:21 as const};
 const step=(id:string)=>{const r=transition(s,{id,action:'pass'});assert.ok(r.accepted);s=r.state;return r;};
 step('d'); // player moves away; pursue or arm depending on geometry
 // Controlled armed fixture proves the full countdown and environmental blast.
 s={...fixture([{...foe('bead'),countdown:2},foe('husk'),heal('a'),heal('b'),heal('c'),heal('d')]),rules:21 as const};
 const tick=step('d');assert.equal(tick.state.ring.find(c=>c.id==='bead')?.countdown,1);
 const blast=step('c');assert.ok(blast.outcomes.some(e=>e.type==='death'&&e.target==='bead'));assert.ok(blast.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'&&e.source==='bead'&&e.target==='husk'));assert.ok(!blast.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'&&e.source==='bead'&&e.target==='player'));
});


import {pressureFamily} from '../packages/engine/dungeon-design.ts';
test('rules 22 preserves opening and constrains autonomous pressure through the bridge',()=>{
 for(const difficulty of ['story','normal','harsh'] as const)for(let seed=0;seed<60;seed++){
  const config={difficulty,light:'emberlight' as const,mode:'campaign' as const,modifiers:[],unlocks:[]};
  const old=start(seed,21,config),now=start(seed,22,config);
  assert.deepEqual(now.ring,old.ring);assert.deepEqual(restore(JSON.stringify(now)),now);
  for(let depth=6;depth<=11;depth++){
   const s={...now,room:depth,campaign:{...now.campaign!,visit:{id:depth,depth,type:'core' as const}}};generateCampaign(s);
   const foes=s.ring.filter(c=>c.kind==='enemy');const families=foes.map(c=>pressureFamily(c.breed!));
   assert.ok(families.filter(f=>f==='projectile').length<=2);assert.ok(families.filter(f=>f==='explosive').length<=2);assert.ok(families.filter(f=>f==='pulse').length<=1);
   if(depth===10)assert.ok(foes.some(c=>c.breed==='colossal')&&foes.length<=8);
   if(depth===11)assert.ok(foes.some(c=>c.breed==='furnace')&&foes.length<=9);
   assert.equal(new Set(s.ring.map(c=>c.id)).size,s.ring.length);
  }
 }
});


import {collateralCues} from '../packages/presentation/motion-design.ts';
import {actionSoundscape} from '../packages/presentation/audio.ts';
test('real rules 22 three-enemy chain has ordered shockwaves, collateral deaths and bounded sound layers',()=>{
 let s=start(2,22);for(let i=0;i<42;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),r=transition(s,cmd);assert.ok(r.accepted&&r.state.status==='playing');
 const blasts=motionCues(s,r.state,r.outcomes).filter(c=>c.kind==='explosion');
 assert.deepEqual(blasts.map(c=>c.delay),[0,120,240]);assert.equal(new Set(blasts.map(c=>c.source)).size,3);assert.ok(blasts.every(c=>c.source===c.target));
 const fallen=collateralCues(s,r.state,r.outcomes,cmd.id);assert.deepEqual(fallen.map(c=>c.delay),[100,220,340]);assert.ok(fallen.every(c=>!r.state.ring.some(x=>x.id===c.id)));
 assert.deepEqual(actionSoundscape(cmd,r.outcomes,r.state.status,22),[{name:'blast',volume:1,delay:0},{name:'blast',volume:.65,delay:.12}]);
 assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
 const hidden={...s,ring:s.ring.map(c=>c.id===blasts[0].source?{...c,obscured:true}:c)};
 assert.ok(motionCues(hidden,r.state,r.outcomes).every(c=>c.source!==blasts[0].source&&c.target!==blasts[0].source));
 assert.ok(collateralCues(hidden,r.state,r.outcomes,cmd.id).every(c=>c.id!==blasts[0].source));
 assert.deepEqual(collateralCues({...s,rules:21},r.state,r.outcomes),[]);
});


import {packFeedback,feedbackMetrics,playerHitLevel} from '../packages/presentation/feedback-layout.ts';
test('crowded impact labels pack deterministically without overlap at desktop and phone sizes',()=>{
 for(const [width,height] of [[1280,620],[390,490],[320,330],[800,300]]){
  const anchors=Array.from({length:8},(_,i)=>({id:i,left:68+i*.4,top:22+i*.5,priority:i===0?4:2}));
  const pos=packFeedback(anchors,width,height),m=feedbackMetrics(width,height);
  assert.deepEqual(pos,packFeedback(anchors,width,height));assert.equal(pos.size,anchors.length);
  const boxes=[...pos.values()].map(p=>({x:p.left/100*width,y:p.top/100*height}));
  for(let i=0;i<boxes.length;i++){
   const a=boxes[i];assert.ok(a.x>=m.boxWidth/2&&a.x<=width-m.boxWidth/2&&a.y>=0&&a.y+m.boxHeight<=height);
   for(const b of boxes.slice(0,i))assert.ok(Math.abs(a.x-b.x)>=m.boxWidth||Math.abs(a.y-b.y)>=m.boxHeight);
  }
 }
 assert.equal(playerHitLevel(0,20),'none');assert.equal(playerHitLevel(4,20),'hit');assert.equal(playerHitLevel(5,20),'heavy');
});
test('real campaign phase changes, poison application and dodged arrows have distinct finite cues',()=>{
 const targets=new Map([[135,'phase'],[217,'dodge'],[254,'venom']]);let s=start(3,22);
 for(let i=0;i<=254;i++){
  const cmd=dungeonPolicy(s),r=transition(s,cmd),wanted=targets.get(i);
  if(wanted==='phase'||wanted==='venom')assert.ok(actorCues(s,r.state,r.outcomes).some(c=>c.kind===wanted));
  if(wanted==='venom')assert.ok(motionCues(s,r.state,r.outcomes).some(c=>c.kind==='poison'));
  if(wanted==='dodge'){assert.ok(r.outcomes.some(e=>e.type==='reaction'&&e.kind==='dodge'));assert.ok(motionCues(s,r.state,r.outcomes).some(c=>c.kind==='ranged'))}
  s=r.state;
 }
});


import {dailyConfig,dailySeed} from '../packages/engine/modes.ts';
import {basicStrikesToDefeat} from '../packages/presentation/tactical-feedback.ts';
test('rules 23 ordinary early enemies require multiple normal melee hits, exploders remain fragile',()=>{
 for(let seed=0;seed<80;seed++){
  const old=start(seed,22),s=start(seed,23);
  assert.deepEqual(s.ring.map(c=>[c.id,c.kind,c.ref,c.breed]),old.ring.map(c=>[c.id,c.kind,c.ref,c.breed]));
  for(const c of s.ring.filter(c=>c.breed==='husk')){
   assert.equal(c.hp,9);assert.equal(creatureStats(s,c).attack,2);
   for(const weapon of ['knife','axe','rapier','rust-hook']){
    const armed={...s,gear:{...s.gear,weapon}};
    assert.ok(basicStrikesToDefeat(armed,c)!>=2);
    const strong={...armed,permanent:{attack:100}};
    assert.equal(basicStrikesToDefeat(strong,c),1);
    assert.equal(creatureStats(strong,c).hp,9);
   }
  }
  assert.equal(s.ring.find(c=>c.breed==='bead')?.hp,3);
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 const date='2026-12-02',seed=dailySeed(date),a=start(seed,22,dailyConfig(date,22)),b=start(seed,23,dailyConfig(date,23));
 assert.deepEqual(a.ring,b.ring);
});
test('rules 23 attack forecast, retaliation and multi-hit HP persistence agree',()=>{
 const enemy={...foe('husk'),hp:9};
 let s:State={...fixture([enemy,heal('a'),heal('b')]),rules:23,gear:{weapon:'knife'},permanent:{health:64,speed:10},rng:123};
 const cmd={id:'husk',action:'attack'} as const;
 assert.equal(basicStrikesToDefeat(s,enemy),2);
 const first=transition(s,cmd);assert.ok(first.accepted);assert.equal(first.state.ring.find(c=>c.id==='husk')?.hp,4);
 assert.ok(first.outcomes.some(e=>e.type==='damage'&&e.target==='player'&&e.source==='husk'));
 assert.ok(preview(s,cmd).outgoing?.min===5);
 s=first.state;assert.equal(basicStrikesToDefeat(s,s.ring.find(c=>c.id==='husk')!),1);
 const second=transition(s,cmd);assert.ok(second.outcomes.some(e=>e.type==='death'&&e.target==='husk'));
 assert.ok(!second.outcomes.some(e=>e.type==='damage'&&e.target==='player'&&e.source==='husk'));
 assert.equal(basicStrikesToDefeat(s,{...enemy,obscured:true}),undefined);
});


import {relicSynergies} from '../packages/presentation/relic-synergy.ts';
test('rules 24 opening offers two contrasting weapons, free and non-rerollable, with replay',()=>{
 for(let seed=0;seed<100;seed++){
  const s=start(seed,24),old=start(seed,23),c=s.ring[0];
  assert.equal(c.starterWeapon,true);assert.equal(c.options?.length,2);
  assert.ok(['knife','axe'].includes(c.options![0]));assert.ok(['rapier','rust-hook'].includes(c.options![1]));
  assert.equal(s.ring.length,old.ring.length);assert.deepEqual(s.ring.filter(x=>x.kind==='enemy'),old.ring.filter(x=>x.kind==='enemy'));
  const opened=transition(s,{id:c.id,action:'reward-open'});assert.ok(opened.accepted);assert.equal(opened.state.turn,s.turn);assert.equal(opened.state.souls,s.souls);
  assert.deepEqual(opened.state.reward!.offers.map(o=>o.item).sort(),[...c.options!].sort());
  assert.ok(!legal(opened.state).some(x=>x.action==='reward-reroll'));
  for(const choice of legal(opened.state).filter(x=>x.action==='reward-choose')){
   const next=transition(opened.state,choice);assert.ok(next.accepted);assert.equal(next.state.gear.weapon,choice.item);assert.deepEqual(restore(JSON.stringify(next.state)),next.state);
  }
 }
 const date='2026-12-02',seed=dailySeed(date);assert.deepEqual(start(seed,24,dailyConfig(date,24)).ring,start(seed,23,dailyConfig(date,23)).ring);
});
test('synergy hints are real compatible interactions, not same-slot or category guesses',()=>{
 const state=start(1,24),item=(id:string)=>glyphItems.find(i=>i.id===id)!;
 const poison={...state,gear:{weapon:'rust-hook',jar:'brine-flask'}};
 assert.equal(relicSynergies(item('venom-urn'),poison)[0].partner,'rust-hook');
 assert.deepEqual(relicSynergies(item('axe'),poison),[]);
 assert.deepEqual(relicSynergies(item('glass-needle'),{...state,gear:{weapon:'rust-hook'}}),[]);
 assert.equal(relicSynergies(item('scarlet-opal'),{...state,gear:{boots:'quickstep',hands:'bell-gloves'}}).length,2);
 assert.equal(relicSynergies(item('echo-vessel'),{...state,gear:{spellbook:'tome'}})[0].glyph,'cast');
 assert.deepEqual(relicSynergies(item('venom-urn'),{...poison,rules:23}),[]);
 assert.deepEqual(relicSynergies(item('quiet-idol'),{...state,gear:{scroll:'sigil'}}),[]);
 assert.equal(relicSynergies(item('quiet-idol'),{...state,gear:{spellbook:'tome',scroll:'sigil'}}).length,1);
});


import {blastFootprint,movementRisk} from '../packages/presentation/tactical-feedback.ts';
test('rules 25 opening demonstrates bomb collateral; stationary vessel has two ordinary neighbors',()=>{
 for(let seed=0;seed<100;seed++){
  const s=start(seed,25);
  assert.equal(s.ring[0].starterWeapon,true);assert.equal(s.ring[1].breed,'bead');assert.equal(s.ring[2].breed,'husk');
  assert.deepEqual(s.ring.filter(c=>c.kind==='enemy').map(c=>c.breed).sort(),['bead','husk','husk','husk']);
  assert.deepEqual(restore(JSON.stringify(s)),s);
  const next={...s,room:1,campaign:{...s.campaign!,visit:{id:1,depth:1,type:'core' as const}}};generateCampaign(next);
  const i=next.ring.findIndex(c=>c.breed==='vessel'),n=next.ring.length;
  assert.ok(i>=0);assert.ok([next.ring[(i+n-1)%n],next.ring[(i+1)%n]].every(c=>['husk','hound'].includes(c.breed!)));
  assert.equal(new Set(next.ring.map(c=>c.id)).size,n);
 }
 const date='2026-12-02',seed=dailySeed(date);assert.deepEqual(start(seed,25,dailyConfig(date,25)).ring,start(seed,24,dailyConfig(date,24)).ring);
});
test('rules 25 player can retreat from opening fuse and injure a husk without taking damage',()=>{
 let s=start(1,25);
 const moth=s.ring[1].id,husk=s.ring[2].id;
 assert.deepEqual(blastFootprint(s,s.ring[1]),{blast:5,poison:0,player:false,targets:[husk]});
 s=transition(s,{id:s.ring[0].id,action:'reward-open'}).state;
 s=transition(s,legal(s).find(c=>c.action==='reward-choose')!).state;
 assert.equal(s.ring.find(c=>c.id===moth)?.countdown,2);
 const retreat=()=>legal(s).find(c=>c.action==='pass'&&c.id===neighbors(s)[0].id)!;
 s=transition(s,retreat()).state;
 assert.deepEqual(movementRisk(s),[{min:0,max:0,lethal:false},{min:5,max:5,lethal:false}]);
 const before=JSON.stringify(s);movementRisk(s);blastFootprint(s,s.ring.find(c=>c.id===moth));
 assert.equal(JSON.stringify(s),before);
 const r=transition(s,retreat());assert.equal(r.state.hp,s.hp);
 assert.equal(r.state.ring.find(c=>c.id===husk)?.hp,4);
 assert.ok(!r.state.ring.some(c=>c.id===moth));
 assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
 const hidden={...s,ring:s.ring.map(c=>c.id===husk?{...c,obscured:true}:c)};
 assert.deepEqual(movementRisk(hidden),[undefined,undefined]);
 assert.equal(blastFootprint(hidden,hidden.ring.find(c=>c.id===moth))?.targets.includes(husk),false);
 assert.equal(blastFootprint(s,{...s.ring.find(c=>c.id===moth)!,frozen:true}),undefined);
});


import {routeOffer,allOptionalTemplates,campaignExitLocked} from '../packages/engine/campaign.ts';
test('rules 26 public side-room contracts match generated rewards, hostiles and exit locks',()=>{
 for(const difficulty of ['story','normal','harsh'] as const)for(let seed=0;seed<12;seed++){
  const initial=start(seed,26,{difficulty,light:'emberlight',mode:'campaign'});
  for(const depth of [4,8,12])for(const type of allOptionalTemplates){
   const s={...initial,room:depth,campaign:{...initial.campaign!,visit:{id:1,depth,type}}};generateCampaign(s);
   const offer=routeOffer(s,type)!;
   assert.equal(s.ring.filter(c=>c.kind==='gear'&&c.freeReward).length,offer.free,type);
   assert.equal(campaignExitLocked(s),offer.locked,type);
   if(offer.kind!=='combat')assert.ok(s.ring.every(c=>c.kind!=='enemy'||c.ref==='pale-pilgrim'),type);
   assert.equal(new Set(s.ring.map(c=>c.id)).size,s.ring.length);
   assert.ok(s.ring.some(c=>c.kind==='exit'&&!c.ref),type);
  }
 }
});
test('rules 26 two optional gates contrast calm and dangerous routes; opening and daily preserved',()=>{
 let paired=0;
 for(let seed=0;seed<100;seed++){
  const s=start(seed,26);assert.deepEqual(s.ring,start(seed,25).ring);
  for(const depth of [2,3,4,8,12,14]){
   const q={...s,room:depth,campaign:{...s.campaign!,visit:{id:1,depth,type:'core' as const}}};generateCampaign(q);
   const paths=q.ring.filter(c=>c.kind==='exit'&&c.ref);
   if(paths.length===2){paired++;assert.equal(paths.filter(c=>routeOffer(q,c.ref)?.kind==='combat').length,1);}
  }
  assert.deepEqual(restore(JSON.stringify(s)),s);
 }
 assert.ok(paired>100);
 const date='2026-12-02',seed=dailySeed(date);assert.deepEqual(start(seed,26,dailyConfig(date,26)).ring,start(seed,25,dailyConfig(date,25)).ring);
});


test('rules 28 five Dawn trials have distinct escorts, accessible recovery and unique card IDs',()=>{
 const signatures=new Set<string>();
 for(let stage=0;stage<5;stage++)for(let seed=0;seed<20;seed++){
  const s=start(seed,28);
  s.room=15;s.campaign={...s.campaign!,finaleStage:stage,visit:{id:1,depth:15,type:'dawn',stage}};
  generateCampaign(s);
  const foes=s.ring.filter(c=>c.kind==='enemy'),boss=foes.find(c=>c.elite)!;
  assert.equal(foes.length,5);assert.equal(foes.filter(c=>c.elite).length,1);
  assert.equal(boss.elite,['farshot','bond','attrition','thaw','veil'][stage]);
  assert.equal(s.ring.filter(c=>c.kind==='heal').length,2);
  assert.ok(s.ring.some(c=>c.kind==='heal'&&c.potionSize===10));
  assert.ok(s.ring.some(c=>c.kind==='gear'&&c.freeReward));
  assert.equal(new Set(s.ring.map(c=>c.id)).size,s.ring.length);
  signatures.add(foes.filter(c=>!c.elite).map(c=>c.breed).sort().join(','));
 }
 assert.equal(signatures.size,5);
});
test('rules 28 Farshot is bounded by range, obstacles and ensnare; historical behavior unchanged',()=>{
 const elite={...foe('sniper'),elite:'farshot' as const,hp:35};
 const front={...fixture([elite,foe('latch'),heal('a'),heal('b')]),rules:28 as const};
 assert.equal(nextEnemyIntent(front,elite,1)?.kind,'wait');
 assert.equal(nextEnemyIntent({...front,rules:27},elite,1)?.kind,'move');
 const clear={...front,ring:[elite,heal('a'),heal('b'),heal('c')]};
 assert.equal(nextEnemyIntent(clear,elite,1)?.kind,'move');
 const held={...elite,ensnared:2},ensnared={...clear,ring:[held,...clear.ring.slice(1)]};
 assert.equal(nextEnemyIntent(ensnared,held,1)?.kind,'wait');
 const far={...front,ring:[heal('a'),heal('b'),heal('c'),elite,heal('d'),heal('e'),heal('f'),heal('g')]};
 assert.equal(nextEnemyIntent(far,elite,1)?.kind,'wait');
 assert.equal(nextEnemyIntent({...far,rules:27},elite,1)?.kind,'ranged');
 const inRange={...far,gap:1};assert.equal(nextEnemyIntent(inRange,elite,1)?.kind,'ranged');
});
test('rules 28 Bound Twin growth is capped and anchor destruction cancels pending Oracle marks',()=>{
 const twin={...foe('mantle'),elite:'bond' as const,hp:80,eliteBoost:3};
 const guard={...foe('husk'),hp:80};
 const a={...fixture([guard,twin,heal('a')]),rules:28 as const};
 const r=transition(a,{id:guard.id,action:'attack'});
 assert.ok(r.accepted);assert.equal(r.state.ring.find(c=>c.id===twin.id)?.eliteBoost,3);
 const anchor:Card={id:'anchor',kind:'enemy',ref:'sentinel',hp:1,bossAnchor:true};
 const oracle:Card={id:'oracle',kind:'enemy',ref:'dusk-oracle',hp:15,bossStage:2,bossCharge:1,bossMarks:['anchor','a']};
 const b={...fixture([anchor,oracle,heal('a')]),rules:28 as const};
 b.campaign={...b.campaign!,visit:{id:1,depth:15,type:'dusk'}};
 const hit=transition(b,{id:anchor.id,action:'attack'});assert.ok(hit.accepted);
 const boss=hit.state.ring.find(c=>c.id===oracle.id)!;
 assert.ok(boss.bossStun!>0);assert.equal(boss.bossCharge,0);assert.equal(boss.bossMarks,undefined);
});
test('rules 28 actual finale replays preserve opening and daily, and place explosives beside the Oracle',()=>{
 for(const ending of ['dawn','dusk'] as const){
  let s=start(1,28);
  for(let i=0;i<500&&s.status==='playing'&&s.campaign!.visit.type!==ending;i++)s=transition(s,dungeonPolicy(s,false,ending)).state;
  assert.equal(s.campaign!.visit.type,ending);assert.deepEqual(restore(JSON.stringify(s)),s);
  if(ending==='dusk'){const i=s.ring.findIndex(c=>c.ref==='dusk-oracle');assert.equal(s.ring[i-1].breed,'bead');assert.equal(s.ring[i+1].breed,'vessel');}
 }
 assert.deepEqual(start(1,28).ring,start(1,27).ring);
 const date='2026-12-02',seed=dailySeed(date);assert.deepEqual(start(seed,28,dailyConfig(date,28)).ring,start(seed,27,dailyConfig(date,27)).ring);
});


test('rules 28 Oracle cannot skip its second phase even with lethal melee damage',()=>{
 const oracle:Card={id:'oracle',kind:'enemy',ref:'dusk-oracle',hp:36};
 const s={...fixture([oracle,heal('a'),heal('b')]),rules:28 as const,permanent:{attack:100,health:64,armor:12,speed:30}};
 s.campaign={...s.campaign!,visit:{id:1,depth:15,type:'dusk'}};
 const cmd={id:oracle.id,action:'attack'} as const,r=transition(s,cmd);
 assert.ok(r.accepted);const boss=r.state.ring.find(c=>c.id===oracle.id)!;
 assert.equal(boss.hp,18);assert.equal(boss.bossStage,2);assert.equal(boss.bossCharge,0);
 assert.equal(r.outcomes.filter(e=>e.type==='boss-phase'&&e.stage===2).length,1);
 assert.ok(!r.outcomes.some(e=>e.type==='death'&&e.target===oracle.id));
 const next=transition(r.state,cmd);assert.ok(next.outcomes.some(e=>e.type==='death'&&e.target===oracle.id));
});


import {progressionChoices} from '../packages/engine/builds.ts';
test('rules 29 repeated attack and armor specialization slows without eliminating gains',()=>{
 for(const stat of ['attack','armor'] as const)for(const [prior,expected] of [[0,4],[7,4],[8,2],[15,2],[16,1],[50,1]]){
  const s={...start(1,29),permanent:{[stat]:prior}};
  const a=progressionChoices(s,'specialist',[stat],4)[0];
  assert.equal(a.delta[stat],expected);
  assert.equal(a.delta.health,-1);
  assert.equal(progressionChoices({...s,rules:28},'specialist',[stat],4)[0].delta[stat],4);
  assert.equal(progressionChoices(s,'standard',[stat],1)[0].delta[stat],1);
  assert.equal(progressionChoices({...s,config:{...s.config!,mode:'daily'}},'specialist',[stat],4)[0].delta[stat],4);
 }
 assert.equal(progressionChoices({...start(1,29),permanent:{speed:30}},'specialist',['speed'],4)[0].delta.speed,4);
});
test('rules 29 actual shrine upgrade, forecast and replay use the same effective delta',()=>{
 let s=start(1,29);for(let i=0;i<173;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),card=s.ring.find(c=>c.id===cmd.id)!;
 assert.equal(cmd.action,'stat-choose');assert.equal(cmd.item,'attack');assert.equal(s.permanent!.attack,9);
 assert.equal(progressionChoices(s,card.statChoice!,card.statOptions,card.statAmount).find(c=>c.id==='attack')!.delta.attack,2);
 assert.match(preview(s,cmd).summary,/attack \+2/);
 const r=transition(s,cmd);assert.ok(r.accepted);assert.equal(r.state.permanent!.attack,11);assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
 assert.deepEqual(start(1,29).ring,start(1,28).ring);
});

import {artifactPreview} from '../packages/presentation/artifact-preview.ts';
test('rules 29 exact spell forecast shows actual HP loss and hides veiled outcomes',()=>{
 let s=start(2,29);for(let i=0;i<23;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=artifactActions(s).find(c=>c.action==='cast'&&c.target==='v2-0')!;
 const snapshot=JSON.stringify(s);
 assert.deepEqual(artifactPreview(s,cmd),{damage:3,collateral:0,harm:5,heal:0,cleanse:false,kills:1,lethal:false});
 assert.equal(JSON.stringify(s),snapshot);
 const r=transition(s,cmd);assert.equal(r.state.hp,s.hp-5);assert.equal(r.state.turn,s.turn);assert.deepEqual(restore(JSON.stringify(r.state)),r.state);
 assert.equal(artifactPreview({...s,ring:s.ring.map((c,i)=>i===2?{...c,obscured:true}:c)},cmd),undefined);
});


import {legendaryDescription,legendaryEffects} from '../packages/engine/legendary-effects.ts';
test('rules 30 Last Oath adds soul damage only at low health; Starless Diamond adds critical recharge',()=>{
 const enemy={...foe('husk'),hp:80};
 const base={...fixture([enemy,heal('a'),heal('b')]),rules:30 as const,gear:{weapon:'last-oath',gem:'starless-diamond',spellbook:'tome',boots:'quickstep'},spellCharge:0,hp:20};
 const cmd={id:enemy.id,action:'attack'} as const;
 const r=transition(base,cmd);assert.ok(r.accepted);
 assert.ok(r.outcomes.some(e=>e.type==='damage'&&e.source==='last-oath'&&e.amount===3));
 assert.equal(r.state.spellCharge,2);
 const healthy=transition({...base,hp:60},cmd);assert.ok(!healthy.outcomes.some(e=>e.source==='last-oath'));
 const old=transition({...base,rules:29},cmd);assert.equal(old.state.spellCharge,1);assert.ok(!old.outcomes.some(e=>e.source==='last-oath'));
 const daily=transition({...base,config:{...base.config!,mode:'daily'}},cmd);assert.equal(daily.state.spellCharge,1);assert.ok(!daily.outcomes.some(e=>e.source==='last-oath'));
});
test('rules 30 Sundown Mail reduces ranged damage and Eclipse Lamp cleanses during stealth',()=>{
 const s={...fixture([heal('a'),foe('archer'),heal('b'),heal('c')]),rules:30 as const,gear:{armor:'sundown-mail'},shield:0};
 const cmd={id:'c',action:'pass'} as const;
 const old=transition({...s,rules:29},cmd),now=transition(s,cmd);
 const oldShot=old.outcomes.find(e=>e.type==='damage'&&e.kind==='ranged'),shot=now.outcomes.find(e=>e.type==='damage'&&e.kind==='ranged');
 assert.ok(oldShot?.type==='damage'&&shot?.type==='damage');assert.equal(oldShot.hpBefore-oldShot.hpAfter-(shot.hpBefore-shot.hpAfter),2);
 const stealth={...fixture([foe('husk'),heal('a'),heal('b')]),rules:30 as const,gear:{light:'eclipse-lamp'},guaranteedStealth:true,poison:4};
 const pass={id:'husk',action:'pass'} as const;
 const clean=transition(stealth,pass);assert.ok(clean.outcomes.some(e=>e.type==='status'&&e.source==='eclipse-lamp'&&e.before===4&&e.after===2));
 assert.equal(clean.state.poison,1);assert.equal(transition({...stealth,rules:29},pass).state.poison,3);
});
test('rules 30 new legendary effects have explicit versioned icons, synergies and preserve opening replay',()=>{
 const s=start(1,30);
 for(const id of Object.keys(legendaryEffects)){
  const item=glyphItems.find(i=>i.id===id)!;
  assert.ok(legendaryDescription(s,id));assert.equal(legendaryDescription({...s,rules:29},id),undefined);
  assert.equal(effectRecipes(item,s).length,effectRecipes(item).length+1);
 }
 const diamond=glyphItems.find(i=>i.id==='starless-diamond')!;
 assert.ok(relicSynergies(diamond,{...s,gear:{spellbook:'tome'}}).some(x=>x.glyph==='recharge'));
 assert.deepEqual(s.ring,start(1,29).ring);assert.deepEqual(restore(JSON.stringify(s)),s);
 const date='2026-12-02',seed=dailySeed(date);assert.deepEqual(start(seed,30,dailyConfig(date,30)).ring,start(seed,29,dailyConfig(date,29)).ring);
});

import {collectionFrame} from '../packages/presentation/motion-design.ts';
test('resource pickup motion is finite, lifts toward the player and ends invisible',()=>{
 const a=collectionFrame(0),b=collectionFrame(1);
 assert.equal(a.scale,1);assert.equal(a.opacity,1);assert.equal(b.scale,0);assert.equal(b.opacity,0);assert.ok(b.forward>0);
 for(let i=0;i<=100;i++){const f=collectionFrame(i/100);assert.ok(Object.values(f).every(Number.isFinite));assert.ok(f.scale>=0&&f.scale<=1.12&&f.opacity>=0&&f.opacity<=1);}
});

import {routePalette} from '../packages/presentation/scene-design.ts';
import {ambienceCue} from '../packages/presentation/audio.ts';
test('rules 30 creature-specific sounds follow actual visible events without changing historical cues',()=>{
 const seen=new Set<string>(),special=['hound-lunge','stone-shift','veil-shift','heavy-blast','freeze','parry'];
 for(const seed of [1,2]){
  let s=start(seed,30);
  for(let i=0;i<650&&s.status==='playing';i++){
   const cmd=dungeonPolicy(s,true),r=transition(s,cmd),sounds=actionSoundscape(cmd,r.outcomes,r.state.status,s.rules,r.state.reward?.rarity,s);
   assert.ok(sounds.length<=2);
   for(const cue of sounds){
    if(!special.includes(cue.name))continue;
    seen.add(cue.name);
    assert.ok(!actionSoundscape(cmd,r.outcomes,r.state.status,29,r.state.reward?.rarity,s).some(c=>special.includes(c.name)));
    if(cue.name!=='parry'){
     const hidden={...s,ring:s.ring.map(c=>({...c,obscured:true}))};
     assert.ok(!actionSoundscape(cmd,r.outcomes,r.state.status,30,r.state.reward?.rarity,hidden).some(c=>c.name===cue.name));
    }
   }
   s=r.state;
  }
 }
 assert.deepEqual([...seen].sort(),special.sort());
});
test('rules 30 side-room palette and ambience distinguish safe and dangerous visits without affecting daily',()=>{
 const base={stone:'#45372f',floor:'#100c10',fog:'#08070b',lamp:'#e6a76f',rim:'#ffe0ac'};
 const s=start(1,30),room=(type:'rest'|'curse')=>({...s,campaign:{...s.campaign!,visit:{...s.campaign!.visit,type}}});
 const safe=room('rest'),danger=room('curse');
 assert.equal(ambienceCue(safe),'ambience-refuge');assert.equal(ambienceCue(danger),'ambience-trial');
 assert.notEqual(routePalette(safe,base)?.lamp,routePalette(danger,base)?.lamp);
 assert.equal(routePalette(s,base),base);
 assert.equal(routePalette({...safe,rules:29},base),base);
 assert.equal(routePalette({...safe,config:{...safe.config!,mode:'daily'}},base),base);
});

test('rules 30 parry has distinct visible motion and historical guard remains intact',()=>{
 const s=start(1,30),enemy=s.ring.find(c=>c.kind==='enemy')!;
 const reaction={type:'reaction',source:enemy.id,target:'player',kind:'parry'} as const;
 assert.deepEqual(motionCues(s,s,[reaction]).map(c=>c.kind),['parry']);
 const old={...s,rules:29 as const};assert.deepEqual(motionCues(old,old,[reaction]).map(c=>c.kind),['guard']);
 const hidden={...s,ring:s.ring.map(c=>c.id===enemy.id?{...c,obscured:true}:c)};
 assert.deepEqual(motionCues(hidden,hidden,[reaction]),[]);
 for(let i=0;i<=20;i++)assert.ok(Object.values(burstFrame('parry',i/20)).every(Number.isFinite));
});

import {PerspectiveCamera,Vector3} from 'three';
import {cameraFov,cameraPosition,cameraTarget,cardPosition,impactScreenPosition} from '../packages/presentation/ring-geometry.ts';
test('renderer-independent projection agrees with Three at every sampled ring position',()=>{
 for(const [width,height] of [[320,240],[390,540],[768,480],[1440,720]])for(let count=1;count<=18;count++){
  const camera=new PerspectiveCamera(cameraFov(width/height),width/height,.1,60);
  camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
  for(let i=0;i<count;i++)for(const elevated of [false,true]){
   const pos=cardPosition(i,2,count,elevated),p=new Vector3(pos[0],pos[1]+.38,pos[2]).project(camera);
   const expected={left:Math.max(10,Math.min(90,(p.x+1)*50)),top:Math.max(12,Math.min(72,(1-p.y)*50*height/(height+80)+7))};
   const actual=impactScreenPosition(pos,width,height,height+80,1);
   assert.ok(Math.abs(actual.left-expected.left)<1e-9);assert.ok(Math.abs(actual.top-expected.top)<1e-9);
  }
 }
});
