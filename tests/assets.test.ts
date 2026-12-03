import {encounterVisual} from '../packages/presentation/encounter-visuals.ts';
import {allOptionalTemplates} from '../packages/engine/campaign.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {enemies,items} from '../packages/content/index.ts';
import {bestiary} from '../assets/source/bestiary.ts';
import {encounters} from '../assets/source/relics.ts';
import {floors} from '../assets/source/regions.ts';
import {audioKeys,synthesize} from '../assets/source/audio.ts';
import {renderedIndex} from '../packages/presentation/rendered-index.ts';
import {breedIndex} from '../packages/presentation/breed-index.ts';
import {breeds} from '../packages/engine/dungeon-design.ts';
import {cardArtPath,artCandidates} from '../packages/presentation/assets.ts';
import {paintedIndex} from '../packages/presentation/painted-index.ts';
import {actionCue,loadAudio,defaultAudio} from '../packages/presentation/audio.ts';
const manifest=JSON.parse(readFileSync('public/art/manifest.json','utf8')) as {version:number;entries:Record<string,{path:string;sha256:string;bytes:number}>};
test('asset registry covers every creature, relic, encounter and cue, with verified bytes and no external references',()=>{
 const installed=existsSync('public/art/painted/manifest.json')?JSON.parse(readFileSync('public/art/painted/manifest.json','utf8')).entries:{};
 const rendered=JSON.parse(readFileSync('public/art/rendered/manifest.json','utf8')).entries;
 assert.equal(Object.keys(installed).filter(k=>k.startsWith('enemy:')).length,enemies.length);for(const item of items)assert.ok(installed['relic:'+item.id],'Missing painted relic '+item.id);
 assert.equal(Object.keys(rendered).length,items.filter(i=>!installed['relic:'+i.id]).length+Object.keys(encounters).filter(id=>!installed['encounter:'+id]).length+floors.length*2);
 for(const item of items){const key='relic:'+item.id;assert.equal(Number(Boolean(installed[key]))+Number(Boolean(rendered[key])),1,key+' must have exactly one primary raster');if(installed[key])assert.ok(!existsSync('public/art/rendered/relics/'+item.id+'.webp'),key+' unused duplicate raster');}
 const expected=[...Object.keys(rendered).map(k=>'rendered:'+k),...Object.keys(installed).map(k=>'painted:'+k),...enemies.map(e=>'enemy:'+e.id),...items.map(i=>'relic:'+i.id),...Object.keys(encounters).map(k=>'encounter:'+k),...floors.map(f=>'floor:'+f.id)].sort();
 assert.deepEqual(Object.keys(manifest.entries).sort(),expected);
 assert.deepEqual(paintedIndex,Object.fromEntries(Object.keys(installed).filter(k=>!k.startsWith('breed:')&&!k.startsWith('special:')).map(k=>[manifest.entries[k].path.slice(4),manifest.entries['painted:'+k].path.slice(4)])));assert.equal(Object.keys(bestiary).length,enemies.length);
 assert.deepEqual(renderedIndex,Object.fromEntries(Object.keys(rendered).map(k=>[k.startsWith('scene:')?'scenes/'+k.slice(6)+'.webp':manifest.entries[k].path.slice(4),manifest.entries['rendered:'+k].path.slice(4)])));
 const core=Object.entries(manifest.entries).filter(([k])=>!k.startsWith('painted:special:')).reduce((n,[,e])=>n+e.bytes,0),extra=Object.entries(manifest.entries).filter(([k])=>k.startsWith('painted:special:')).reduce((n,[,e])=>n+e.bytes,0);assert.ok(core<6_000_000,'core artwork budget exceeded');assert.ok(extra<=1_500_000,'supplemental artwork budget exceeded');assert.ok(core+extra<=7_500_000,'offline artwork budget exceeded');
 const hashes=new Set<string>();
 for(const [key,e] of Object.entries(manifest.entries)){
  assert.match(e.path,/^art\/(?:painted\/|rendered\/)?(enemies|relics|encounters|floors|audio|scenes|breeds|specials)\/[a-z0-9-]+\.(svg|wav|webp)$/);
  const data=readFileSync('public/'+e.path);assert.equal(data.length,e.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),e.sha256);
  assert.ok(!hashes.has(e.sha256),key+' duplicate asset');hashes.add(e.sha256);
  if(e.path.endsWith('.svg')){assert.match(data.toString(),/^<svg[^>]+viewBox="0 0 384 384"/);assert.ok(!/<script|<image|<foreignObject|href=|url\(https?:/i.test(data.toString()))}
  else if(e.path.endsWith('.webp')){assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(data.readUInt32LE(4)+8,data.length)}
  else{assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WAVE');assert.equal(data.readUInt32LE(4)+8,data.length);assert.equal(data.readUInt32LE(40)+44,data.length)}
 }
});
test('audio preferences default muted, clamp values and distinguish accepted outcomes',()=>{
 assert.deepEqual(loadAudio(null),defaultAudio);assert.deepEqual(loadAudio('{'),defaultAudio);
 assert.equal(loadAudio('{"effects":true,"effectsVolume":99}').effectsVolume,1);
 assert.equal(loadAudio('{"ambience":true,"ambienceVolume":-3}').ambienceVolume,0);
 assert.equal(actionCue({id:'x',action:'reward-open'},[],'playing'),'souls');
 assert.equal(actionCue({id:'x',action:'attack'},[],'playing'),'guard');
 assert.equal(actionCue({id:'x',action:'exit'},[],'won'),'victory');
 assert.equal(actionCue({id:'x',action:'equip'},[],'playing'),'equip');
});

test('every rendered illustration retains source provenance and exact authored bytes',()=>{
 const m=JSON.parse(readFileSync('public/art/rendered/manifest.json','utf8'));
 for(const [key,e] of Object.entries(m.entries) as [string,{source:string;sourceSha256:string;width:number;height:number}][]){
  assert.equal(createHash('sha256').update(readFileSync(e.source)).digest('hex'),e.sourceSha256,key);
  assert.equal(e.width,key.startsWith('scene:')?768:384);assert.equal(e.height,key.startsWith('scene:')?432:384);
 }
});

test('compact ambient PCM preserves the sixteen-second loop and all effect rates',()=>{
 const ambient=synthesize('ambience');assert.equal(ambient.readUInt32LE(24),4000);assert.equal(ambient.readUInt32LE(40),16*4000*2);
 for(let i=0;i<64000;i+=137){const a=i/64000;const tau=2*Math.PI;const expected=.16*Math.sin(tau*704*a)*(.65+.35*Math.cos(tau*a))+.07*Math.sin(tau*1056*a)+.04*Math.sin(tau*1409*a)*Math.cos(tau*3*a)+.025*Math.sin(tau*2111*a)*Math.sin(tau*2*a);assert.ok(Math.abs(ambient.readInt16LE(44+i*2)/32767-expected)<1/32767);}
 for(const id of audioKeys.filter(k=>!k.startsWith('ambience')))assert.equal(synthesize(id).readUInt32LE(24),22050);
});

test('breed portraits map to actual variants and retain base painted and vector fallback',()=>{
 assert.deepEqual(Object.keys(breedIndex).sort(),Object.keys(breeds).sort(),'Every breed must have its own painting');
 for(const [id,b] of Object.entries(breeds)){
  const base='enemies/'+b.ref+'.svg',card={id:'fixture',kind:'enemy' as const,ref:b.ref,breed:id as keyof typeof breeds,hp:b.hp};
  assert.equal(cardArtPath(card),breedIndex[id]??base);
  if(breedIndex[id])assert.deepEqual(artCandidates(cardArtPath(card)),[breedIndex[id],paintedIndex[base],base]);
  assert.equal(cardArtPath({...card,bossAnchor:true}),base);
  assert.equal(cardArtPath({...card,ref:'dusk-oracle'}),'enemies/dusk-oracle.svg');
 }
});

test('elemental variants retain distinct image paths without changing their underlying families',()=>{
 const pairs=[['bead','spore'],['vessel','hive']] as const;
 for(const [a,b] of pairs){
  assert.equal(breeds[a].ref,breeds[b].ref);
  assert.notEqual(breedIndex[a],breedIndex[b]);
  for(const id of [a,b]){
   const c={id:'fixture',kind:'enemy' as const,ref:breeds[id].ref,breed:id,hp:breeds[id].hp};
   assert.equal(cardArtPath(c),breedIndex[id]);
   assert.equal(artCandidates(cardArtPath(c))[1],paintedIndex['enemies/'+c.ref+'.svg']);
  }
 }
});

test('procedural audio reproduces every previously shipped WAV byte for byte',()=>{
 const expected=JSON.parse(readFileSync('tests/fixtures/audio-waveform-sha256.json','utf8'));
 assert.equal(Object.keys(expected).length,12);assert.ok(Object.keys(expected).every(id=>audioKeys.includes(id)));
 for(const id of Object.keys(expected))assert.equal(createHash('sha256').update(synthesize(id)).digest('hex'),expected[id],id);
 const metadata=JSON.parse(readFileSync('public/art/manifest.json','utf8'));
 assert.deepEqual(metadata.audioCues,audioKeys);
 assert.ok(!Object.keys(metadata.entries).some(k=>k.startsWith('audio:')));
});

test('all primary encounters are painted and every side route has a truthful visual cue',()=>{
 const installed=JSON.parse(readFileSync('public/art/painted/manifest.json','utf8')).entries;
 for(const id of Object.keys(encounters)){
  assert.ok(installed['encounter:'+id],id);
  assert.deepEqual(artCandidates('encounters/'+id+'.svg'),['painted/encounters/'+id+'.webp','encounters/'+id+'.svg']);
 }
 for(const ref of allOptionalTemplates)assert.ok(encounterVisual({id:'gate',kind:'exit',ref})?.caption,ref);
 for(const ref of ['bloodwell','wish','sacrifice','shuffle','pillar'])assert.ok(encounterVisual({id:'event',kind:'shrine',ref}));
 assert.equal(encounterVisual({id:'hidden',kind:'exit',ref:'volatile',obscured:true}),undefined);
});

import {specialArtFamilies,interactionArtFamilies,gateArtFamilies,specialArtId} from '../packages/presentation/special-art.ts';
import {specialIndex} from '../packages/presentation/special-index.ts';
test('all special interaction paintings have exact registry identities and family fallbacks',()=>{
 const fixtures=[{id:'b',kind:'shrine',ref:'bloodwell'},{id:'w',kind:'shrine',ref:'wish'},{id:'s',kind:'shrine',ref:'sacrifice'},{id:'r',kind:'shrine',ref:'shuffle'},{id:'g',kind:'hazard',ref:'grave'},{id:'p',kind:'shrine',ref:'pillar'},{id:'h',kind:'heal',potionSize:10},{id:'c',kind:'shrine',statChoice:'compromise'},{id:'d',kind:'shrine',statChoice:'specialist'}] as const;
 assert.ok(Object.keys(interactionArtFamilies).every(k=>specialIndex[k]));
 for(const c of fixtures){const id=specialArtId(c)!;const base='encounters/'+specialArtFamilies[id]+'.svg';
  assert.equal(cardArtPath(c,20),specialIndex[id]);assert.deepEqual(artCandidates(cardArtPath(c,20)),[specialIndex[id],paintedIndex[base],base]);assert.equal(cardArtPath(c,19),base);assert.equal(cardArtPath({...c,obscured:true},20),base);}
});

test('all side routes have an explicit artwork identity, with a family fallback until painted',()=>{
 assert.equal(Object.keys(gateArtFamilies).length,25);
 const accepted=['rest','crucible','pilgrim','altar','curse','ambush','hoard','forge','volatile','overwhelm','reckless','maneuver','aggression','patience','chills','instability','crossroads'];
 for(const ref of allOptionalTemplates){
  const c={id:'gate',kind:'exit' as const,ref},id=specialArtId(c)!;
  assert.equal(id,'gate-'+ref);
  const base='encounters/exit.svg';
  if(accepted.includes(ref))assert.ok(specialIndex[id],ref);
  assert.equal(cardArtPath(c,20),specialIndex[id]??base);
  assert.deepEqual(artCandidates(cardArtPath(c,20)),specialIndex[id]?[specialIndex[id],paintedIndex[base],base]:[paintedIndex[base],base]);
  assert.equal(cardArtPath(c,19),base);
  assert.equal(cardArtPath({...c,obscured:true},20),base);
 }
});


import {ambienceCue,actionSoundscape} from '../packages/presentation/audio.ts';
import {isAmbience} from '../packages/presentation/sound-synthesis.ts';
import {start,transition,dungeonPolicy} from '../packages/engine/index.ts';
test('original ambience loops and rarity flourishes are distinct, bounded and deterministic',()=>{
 const hashes=new Set<string>();
 for(const name of audioKeys){
  const data=synthesize(name),rate=data.readUInt32LE(24),count=data.readUInt32LE(40)/2;
  assert.equal(rate,isAmbience(name)?4000:22050);
  const hash=createHash('sha256').update(data).digest('hex');assert.ok(!hashes.has(hash),name);hashes.add(hash);
  assert.deepEqual(data,synthesize(name));
  let peak=0;for(let i=0;i<count;i++)peak=Math.max(peak,Math.abs(data.readInt16LE(44+i*2)));
  assert.ok(peak>100&&peak<32767,name);
  if(isAmbience(name)){assert.equal(count,16*rate);assert.ok(Math.abs(data.readInt16LE(44)-data.readInt16LE(data.length-2))<6500,name+' loop seam');}
  else assert.ok(count<=Math.round(rate*1.4));
 }
 assert.equal(ambienceCue(start(1,6)),'ambience');
 let s=start(1,20);
 const heard=new Set<string>(),rarities=new Set<string>();
 for(let i=0;i<364;i++){
  heard.add(ambienceCue(s));const c=dungeonPolicy(s),r=transition(s,c);
  const sounds=actionSoundscape(c,r.outcomes,r.state.status,s.rules,r.state.reward?.rarity);
  assert.ok(sounds.length<=2);assert.ok(sounds.every(x=>audioKeys.includes(x.name)&&x.volume<=1&&x.delay<=.2));
  assert.equal(sounds[0].name,actionCue(c,r.outcomes,r.state.status,s.rules));
  if(c.action==='reward-open'&&r.state.reward?.rarity!=='common')for(const cue of sounds.slice(1))rarities.add(cue.name);
  s=r.state;
 }
 heard.add(ambienceCue(s));
 assert.deepEqual([...heard],['ambience-ashen','ambience-silted','ambience-veiled','ambience-silence','ambience-dawn']);
 for(const rarity of ['rare','epic','legendary'])assert.ok(rarities.has('relic-'+rarity));
 assert.deepEqual(actionSoundscape({id:'x',action:'reward-open'},[],'playing',19,'legendary'),[{name:'souls',volume:1,delay:0}]);
 assert.deepEqual(actionSoundscape({id:'x',action:'exit'},[],'won',20,'legendary'),[{name:'victory',volume:1,delay:0}]);
});

import {ImageCache} from '../packages/presentation/image-cache.ts';
test('image cache deduplicates pending requests, bounds concurrent loading and evicts by bytes',async()=>{
 const calls:string[]=[],finish=new Map<string,(v:number)=>void>();
 const cache=new ImageCache<number>(key=>{calls.push(key);return new Promise(resolve=>finish.set(key,resolve))},n=>n,10,3,2);
 const a=cache.get('a'),b=cache.get('b'),c=cache.get('c');
 assert.equal(cache.get('a'),a);await Promise.resolve();assert.deepEqual(calls,['a','b']);assert.equal(cache.diagnostics().pending,3);
 finish.get('a')!(6);await a;await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls,['a','b','c']);finish.get('b')!(4);await b;await new Promise(resolve=>setImmediate(resolve));
 assert.equal(await cache.get('a'),6);finish.get('c')!(5);await c;await new Promise(resolve=>setImmediate(resolve));
 assert.equal(cache.diagnostics().bytes,5);assert.equal(cache.diagnostics().entries,1);assert.equal(cache.diagnostics().peak,2);
 const retry=new ImageCache<number>(async()=>{throw Error('failed')},n=>n);
 await assert.rejects(retry.get('x'));await new Promise(resolve=>setImmediate(resolve));assert.equal(retry.diagnostics().pending,0);
});
