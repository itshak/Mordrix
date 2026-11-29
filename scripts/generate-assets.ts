import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {enemies,items} from '../packages/content/index.ts';
import {bestiary} from '../assets/source/bestiary.ts';
import {floors,floorArt} from '../assets/source/regions.ts';
import {audioKeys,synthesize} from '../assets/source/audio.ts';
import {relic,encounters} from '../assets/source/relics.ts';
const root='public/art',entries:Record<string,{path:string;sha256:string;bytes:number}>={};
function save(key:string,path:string,data:string|Buffer){
 mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data);
 const bytes=readFileSync(path);entries[key]={path:path.slice('public/'.length),sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};
}
function svg({tone,art}:{tone:string;art:string}){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384"><defs>
 <linearGradient id="body" x2=".9" y2="1"><stop stop-color="${tone}"/><stop offset=".25" stop-color="#514252"/><stop offset=".62" stop-color="#232331"/><stop offset="1" stop-color="#0d0e17"/></linearGradient>
 <linearGradient id="metal" x2=".85" y2="1"><stop stop-color="#f5dfb9"/><stop offset=".28" stop-color="${tone}"/><stop offset=".6" stop-color="#67544e"/><stop offset="1" stop-color="#211b29"/></linearGradient>
 <linearGradient id="bone" x2=".8" y2="1"><stop stop-color="#fff0cf"/><stop offset=".45" stop-color="#c1ad93"/><stop offset="1" stop-color="#675052"/></linearGradient>
 <linearGradient id="glass" x2=".9" y2="1"><stop stop-color="${tone}"/><stop offset=".5" stop-color="#354154"/><stop offset="1" stop-color="#131623"/></linearGradient>
 <radialGradient id="ember"><stop stop-color="#fff7d8"/><stop offset=".42" stop-color="${tone}"/><stop offset="1" stop-color="#684038"/></radialGradient>
 <radialGradient id="halo"><stop stop-color="${tone}" stop-opacity=".28"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></radialGradient>
 </defs><circle cx="192" cy="192" r="191" fill="url(#halo)"/>${art}</svg>`;
}
for(const e of enemies){const art=bestiary[e.id];if(!art)throw Error('Missing creature art '+e.id);save('enemy:'+e.id,root+'/enemies/'+e.id+'.svg',svg(art))}
for(const i of items)save('relic:'+i.id,root+'/relics/'+i.id+'.svg',svg(relic(i)));
for(const [id,art] of Object.entries(encounters))save('encounter:'+id,root+'/encounters/'+id+'.svg',svg(art));
for(const f of floors)save('floor:'+f.id,root+'/floors/'+f.id+'.svg',floorArt(f));
for(const id of audioKeys)save('audio:'+id,root+'/audio/'+id+'.wav',synthesize(id));
writeFileSync('public/art/manifest.json',JSON.stringify({version:2,provenance:'Original Mordrix authored vector compositions',entries},null,2)+'\n');
console.log('Generated',Object.keys(entries).length,'art assets');
