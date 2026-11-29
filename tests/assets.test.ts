import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {enemies,items} from '../packages/content/index.ts';
import {bestiary} from '../assets/source/bestiary.ts';
import {encounters} from '../assets/source/relics.ts';
import {floors} from '../assets/source/regions.ts';
import {audioKeys} from '../assets/source/audio.ts';
import {paintedIndex} from '../packages/presentation/painted-index.ts';
import {actionCue,loadAudio,defaultAudio} from '../packages/presentation/audio.ts';
const manifest=JSON.parse(readFileSync('public/art/manifest.json','utf8')) as {version:number;entries:Record<string,{path:string;sha256:string;bytes:number}>};
test('asset registry covers every creature, relic, encounter and cue, with verified bytes and no external references',()=>{
 const installed=existsSync('public/art/painted/manifest.json')?JSON.parse(readFileSync('public/art/painted/manifest.json','utf8')).entries:{};
 const expected=[...Object.keys(installed).map(k=>'painted:'+k),...enemies.map(e=>'enemy:'+e.id),...items.map(i=>'relic:'+i.id),...Object.keys(encounters).map(k=>'encounter:'+k),...floors.map(f=>'floor:'+f.id),...audioKeys.map(k=>'audio:'+k)].sort();
 assert.deepEqual(Object.keys(manifest.entries).sort(),expected);
 assert.deepEqual(paintedIndex,Object.fromEntries(Object.keys(installed).map(k=>[manifest.entries[k].path.slice(4),manifest.entries['painted:'+k].path.slice(4)])));assert.equal(Object.keys(bestiary).length,enemies.length);
 const hashes=new Set<string>();
 for(const [key,e] of Object.entries(manifest.entries)){
  assert.match(e.path,/^art\/(?:painted\/)?(enemies|relics|encounters|floors|audio)\/[a-z0-9-]+\.(svg|wav|webp)$/);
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
