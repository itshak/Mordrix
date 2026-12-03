import {specialArtFamilies} from '../packages/presentation/special-art.ts';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {breeds} from '../packages/engine/dungeon-design.ts';
import {enemies,items} from '../packages/content/index.ts';
import {bestiary} from '../assets/source/bestiary.ts';
import {floors,floorArt} from '../assets/source/regions.ts';
import {audioKeys} from '../assets/source/audio.ts';
import {relic,encounters} from '../assets/source/relics.ts';
const root='public/art',entries:Record<string,{path:string;sha256:string;bytes:number;width?:number;height?:number}>={};
function save(key:string,path:string,data:string|Buffer){
 mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data);
 const bytes=readFileSync(path);entries[key]={path:path.slice('public/'.length),sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};
}
function svg({tone,art}:{tone:string;art:string}){
 const original=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384"><defs>
 <linearGradient id="body" x2=".9" y2="1"><stop stop-color="${tone}"/><stop offset=".25" stop-color="#514252"/><stop offset=".62" stop-color="#232331"/><stop offset="1" stop-color="#0d0e17"/></linearGradient>
 <linearGradient id="metal" x2=".85" y2="1"><stop stop-color="#f5dfb9"/><stop offset=".28" stop-color="${tone}"/><stop offset=".6" stop-color="#67544e"/><stop offset="1" stop-color="#211b29"/></linearGradient>
 <linearGradient id="bone" x2=".8" y2="1"><stop stop-color="#fff0cf"/><stop offset=".45" stop-color="#c1ad93"/><stop offset="1" stop-color="#675052"/></linearGradient>
 <linearGradient id="glass" x2=".9" y2="1"><stop stop-color="${tone}"/><stop offset=".5" stop-color="#354154"/><stop offset="1" stop-color="#131623"/></linearGradient>
 <radialGradient id="ember"><stop stop-color="#fff7d8"/><stop offset=".42" stop-color="${tone}"/><stop offset="1" stop-color="#684038"/></radialGradient>
 <radialGradient id="halo"><stop stop-color="${tone}" stop-opacity=".28"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></radialGradient>
 </defs><circle cx="192" cy="192" r="191" fill="url(#halo)"/>${art}</svg>`;
 // Keep only referenced gradients and group inherited styles on consecutive paths.
 return original.replace(/<(linearGradient|radialGradient) id="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g,(definition,_tag,id)=>original.includes('url(#'+id+')')?definition:'')
 .replace(/>\s+</g,'><')
 .replace(/((?:<path\b[^>]*stroke-linejoin="round" stroke-linecap="round"[^>]*\/>){2,})/g,paths=>'<g stroke-linejoin="round" stroke-linecap="round">'+paths.replaceAll(' stroke-linejoin="round" stroke-linecap="round"','')+'</g>')
 .replace(/((?:<path d="[^"]+" fill="(#[0-9a-fA-F]+)" opacity="\.75"\/>)(?:<path d="[^"]+" fill="\2" opacity="\.75"\/>)+)/g,(paths,_whole,fill)=>'<g fill="'+fill+'">'+paths.replaceAll(' fill="'+fill+'"','')+'</g>');
}
for(const e of enemies){const art=bestiary[e.id];if(!art)throw Error('Missing creature art '+e.id);save('enemy:'+e.id,root+'/enemies/'+e.id+'.svg',svg(art))}
for(const i of items)save('relic:'+i.id,root+'/relics/'+i.id+'.svg',svg(relic(i)));
for(const [id,art] of Object.entries(encounters))save('encounter:'+id,root+'/encounters/'+id+'.svg',svg(art));
for(const f of floors)save('floor:'+f.id,root+'/floors/'+f.id+'.svg',floorArt(f));
// Audio is synthesized locally on activation; no redundant PCM payload.
const paintedPath='public/art/painted/manifest.json';
const painted:Record<string,string>={};
const breedRefs=Object.fromEntries(Object.entries(breeds).map(([id,b])=>[id,b.ref]));
const breedIndex:Record<string,string>={};
const specialIndex:Record<string,string>={};
if(existsSync(paintedPath)){
 const m=JSON.parse(readFileSync(paintedPath,'utf8'));
 if(m.version!==2)throw Error('Use the painted pack importer first');
 for(const [key,e] of Object.entries(m.entries) as [string,{path:string;sha256:string;bytes:number;width:number;height:number}][]){
  if(key.startsWith('special:')){
   const id=key.slice(8);if(!Object.hasOwn(specialArtFamilies,id)||e.path!=='art/painted/specials/'+id+'.webp'||e.width!==384||e.height!==384)throw Error('Invalid special portrait '+key);
   const data=readFileSync('public/'+e.path);if(data.length!==e.bytes||createHash('sha256').update(data).digest('hex')!==e.sha256)throw Error('Invalid special bytes '+key);
   entries['painted:'+key]={path:e.path,sha256:e.sha256,bytes:e.bytes,width:e.width,height:e.height};specialIndex[id]=e.path.slice(4);continue;
  }
  if(key.startsWith('breed:')){
   const id=key.slice(6);if(!Object.hasOwn(breedRefs,id)||e.path!=='art/painted/breeds/'+id+'.webp'||e.width!==384||e.height!==384)throw Error('Invalid breed portrait '+key);
   const data=readFileSync('public/'+e.path);if(data.length!==e.bytes||createHash('sha256').update(data).digest('hex')!==e.sha256)throw Error('Invalid painted bytes '+key);
   entries['painted:'+key]={path:e.path,sha256:e.sha256,bytes:e.bytes,width:e.width,height:e.height};breedIndex[id]=e.path.slice(4);continue;
  }
  const original=entries[key];if(!original||!original.path.endsWith('.svg')||key.startsWith('painted:'))throw Error('Unknown painted identity '+key);
  const expected=original.path.replace('art/','art/painted/').replace(/\.svg$/,'.webp');
  if(e.path!==expected||e.width!==384||e.height!==384)throw Error('Invalid painted path/dimensions '+key);
  const data=readFileSync('public/'+e.path);
  if(data.length!==e.bytes||createHash('sha256').update(data).digest('hex')!==e.sha256)throw Error('Invalid painted bytes '+key);
  entries['painted:'+key]={path:e.path,sha256:e.sha256,bytes:e.bytes};
  painted[original.path.slice(4)]=e.path.slice(4);
 }
}
const renderedPath='public/art/rendered/manifest.json';
const rendered:Record<string,string>={};
if(existsSync(renderedPath)){
 const m=JSON.parse(readFileSync(renderedPath,'utf8'));
 if(m.version!==1)throw Error('Invalid rendered manifest');
 for(const [key,e] of Object.entries(m.entries) as [string,{path:string;sha256:string;bytes:number;width:number;height:number;source:string;sourceSha256:string}][]){
  if((key.startsWith('relic:')||key.startsWith('encounter:'))&&entries['painted:'+key])throw Error('Redundant textured asset: '+key+'; run render-beta-art.py to retire it');
  const original=entries[key],scene=/^scene:(ashen|silted|veiled|silence)$/.exec(key);
  if(!original&&!scene)throw Error('Unknown rendered identity '+key);
  if(original&&!original.path.endsWith('.svg'))throw Error('Invalid rendered source '+key);
  const expected=scene?'art/rendered/scenes/'+scene[1]+'.webp':original.path.replace('art/','art/rendered/').replace(/\.svg$/,'.webp');
  if(e.path!==expected||e.width!==(scene?768:384)||e.height!==(scene?432:384))throw Error('Invalid rendered path/dimensions '+key);
  const data=readFileSync('public/'+e.path);
  if(data.length!==e.bytes||createHash('sha256').update(data).digest('hex')!==e.sha256)throw Error('Invalid rendered bytes '+key);
  if(createHash('sha256').update(readFileSync(e.source)).digest('hex')!==e.sourceSha256)throw Error('Invalid rendered source '+key);
  entries['rendered:'+key]={path:e.path,sha256:e.sha256,bytes:e.bytes,width:e.width,height:e.height};
  rendered[scene?'scenes/'+scene[1]+'.webp':original.path.slice(4)]=e.path.slice(4);
 }
}
writeFileSync('packages/presentation/rendered-index.ts','// Generated by npm run assets:generate. Do not edit.\nexport const renderedIndex:Record<string,string>='+JSON.stringify(rendered,null,2)+';\n');
writeFileSync('packages/presentation/painted-index.ts','// Generated by npm run assets:generate. Do not edit.\nexport const paintedIndex:Record<string,string>='+JSON.stringify(painted,null,2)+';\n');
writeFileSync('packages/presentation/breed-index.ts','// Generated by npm run assets:generate. Do not edit.\nexport const breedIndex:Record<string,string>='+JSON.stringify(breedIndex,null,2)+';\n');
writeFileSync('packages/presentation/special-index.ts','// Generated by npm run assets:generate. Do not edit.\nexport const specialIndex:Record<string,string>='+JSON.stringify(specialIndex,null,2)+';\n');
const coreBytes=Object.entries(entries).filter(([k])=>!k.startsWith('painted:special:')).reduce((n,[,e])=>n+e.bytes,0);
const supplementalBytes=Object.entries(entries).filter(([k])=>k.startsWith('painted:special:')).reduce((n,[,e])=>n+e.bytes,0);
if(coreBytes>=6_000_000||supplementalBytes>1_500_000)throw Error('Artwork budget exceeded');
writeFileSync('public/art/manifest.json',JSON.stringify({version:4,breedRefs,specialRefs:specialArtFamilies,budgets:{coreBytes,supplementalBytes,coreLimit:6000000,supplementalLimit:1500000},audioCues:audioKeys,provenance:'Original Mordrix vector, painted portrait and textured raster artwork',entries},null,2)+'\n');
console.log('Generated',Object.keys(entries).length,'art assets');
