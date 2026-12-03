import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const dir='reports/visual';
await mkdir(dir,{recursive:true});
const groups=[];
for(const profile of ['desktop','phone','compact']){
 const folder=join(dir,profile);
 const files=await readdir(folder).catch(()=>[]);
 const scenes=[];
 for(const file of files.filter(f=>f.endsWith('.json')).sort()){
  const report=JSON.parse(await readFile(join(folder,file),'utf8'));
  const stem=file.slice(0,-5);
  if(!files.includes(stem+'.png'))continue;
  scenes.push({stem,report});
 }
 groups.push({profile,scenes});
}
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mordrix visual review</title><style>body{background:#0d111a;color:#eadcc7;font:16px/1.5 system-ui;margin:2rem auto;max-width:1500px;padding:0 1rem}h1,h2{font-family:Georgia;color:#e8c58b}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}figure{margin:0;background:#171e29;border:1px solid #455361;border-radius:8px;padding:12px}img{max-width:100%;height:auto;display:block;margin:auto}a{color:#d8bd8d}figcaption{padding-top:10px}small{display:block;color:#b4c2cd}</style><h1>Mordrix — visual review</h1><p>Seeded real-game screenshots, generated from a production build. Open an image for full size; each JSON report records its geometry, renderer and exact fixture metadata.</p>'+groups.map(({profile,scenes})=>'<h2>'+escape(profile)+' · '+scenes.length+' scenes</h2><div class="gallery">'+scenes.map(({stem,report})=>{const path=profile+'/'+stem;return '<figure><a href="'+path+'.png"><img loading="lazy" src="'+path+'.png" alt="'+escape(stem)+'"></a><figcaption>'+escape(stem)+'<small>'+escape(report.viewport?.width)+' × '+escape(report.viewport?.height)+' · seed '+escape(report.seed)+' · turn '+escape(report.turn)+'</small><a href="'+path+'.json">Geometry and replay metadata</a></figcaption></figure>'}).join('')+'</div>').join('')+'</html>';
await writeFile(join(dir,'index.html'),html);
console.log('Visual review gallery:',groups.reduce((n,g)=>n+g.scenes.length,0),'screenshots');
