import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {enemies,items} from '../packages/content/index.ts';
import {bestiary} from '../assets/source/bestiary.ts';
import {encounters} from '../assets/source/relics.ts';
import {floors} from '../assets/source/regions.ts';
import {audioKeys} from '../assets/source/audio.ts';
import {renderedIndex} from '../packages/presentation/rendered-index.ts';
import {paintedIndex} from '../packages/presentation/painted-index.ts';
import {actionCue,loadAudio,defaultAudio} from '../packages/presentation/audio.ts';
const manifest=JSON.parse(readFileSync('public/art/manifest.json','utf8')) as {version:number;entries:Record<string,{path:string;sha256:string;bytes:number}>};
test('asset registry covers every creature, relic, encounter and cue, with verified bytes and no external references',()=>{
 const installed=existsSync('public/art/painted/manifest.json')?JSON.parse(readFileSync('public/art/painted/manifest.json','utf8')).entries:{};
 const rendered=JSON.parse(readFileSync('public/art/rendered/manifest.json','utf8')).entries;
 assert.equal(Object.keys(installed).filter(k=>k.startsWith('enemy:')).length,enemies.length);for(const id of ['knife','axe','rapier','hide','plate','mail','eye','bone','fang','treads','spurs','greaves','emberlight','hood','gauntlets','leggings','buckler','veil','pendant','tome','sigil','bloodsteel','moonward','quickstep','starless','emberguard','hollowheart','silverthread','nightglove','duskbrand','glass-needle','last-oath','wax-coat','iron-vow','sundown-mail','moth-lantern','pale-beacon','eclipse-lamp','bramble-cowl','oracle-crown','moth-wraps','basalt-fists','cinder-greaves','mist-cloth','frost-soles','ivory-visage','scarlet-opal','quiet-idol','bloodstep','oracle-shard','pilgrim-shoes','mirror-buckler','moth-mask','mire-chain','oath-thread','salt-jar','ash-jar','deep-vessel','sealed-night','smoke-quartz','blood-prism','lunar-splinter','starless-diamond','sunken-standard','regent-ashes','veil-stitch','hourglass-bone','daybreak-thread','crown-of-cinders','bell-hammer','hollow-helm','venom-urn','mending-pages','winter-pages','venom-pages','mercy-script','shatter-script','veil-script','reed-coat','bone-carapace','ember-shell','echo-vessel','rust-hook','grave-scythe','wick-stone','lantern-of-reeds','ashen-sun','reed-cap','viper-grips','grave-mitts','bell-gloves','patched-shroud','brass-plates','spore-weave','reed-sandals','grave-striders','wooden-aegis','venom-aegis','sun-disc','wax-mask','quiet-bell'])assert.ok(installed['relic:'+id],'Missing painted relic '+id);
 assert.equal(Object.keys(rendered).length,items.filter(i=>!installed['relic:'+i.id]).length+Object.keys(encounters).length+floors.length*2);
 for(const item of items){const key='relic:'+item.id;assert.equal(Number(Boolean(installed[key]))+Number(Boolean(rendered[key])),1,key+' must have exactly one primary raster');if(installed[key])assert.ok(!existsSync('public/art/rendered/relics/'+item.id+'.webp'),key+' unused duplicate raster');}
 const expected=[...Object.keys(rendered).map(k=>'rendered:'+k),...Object.keys(installed).map(k=>'painted:'+k),...enemies.map(e=>'enemy:'+e.id),...items.map(i=>'relic:'+i.id),...Object.keys(encounters).map(k=>'encounter:'+k),...floors.map(f=>'floor:'+f.id),...audioKeys.map(k=>'audio:'+k)].sort();
 assert.deepEqual(Object.keys(manifest.entries).sort(),expected);
 assert.deepEqual(paintedIndex,Object.fromEntries(Object.keys(installed).map(k=>[manifest.entries[k].path.slice(4),manifest.entries['painted:'+k].path.slice(4)])));assert.equal(Object.keys(bestiary).length,enemies.length);
 assert.deepEqual(renderedIndex,Object.fromEntries(Object.keys(rendered).map(k=>[k.startsWith('scene:')?'scenes/'+k.slice(6)+'.webp':manifest.entries[k].path.slice(4),manifest.entries['rendered:'+k].path.slice(4)])));
 assert.ok(Object.values(manifest.entries).reduce((n,e)=>n+e.bytes,0)<6_000_000,'runtime asset budget exceeded');
 const hashes=new Set<string>();
 for(const [key,e] of Object.entries(manifest.entries)){
  assert.match(e.path,/^art\/(?:painted\/|rendered\/)?(enemies|relics|encounters|floors|audio|scenes)\/[a-z0-9-]+\.(svg|wav|webp)$/);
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
