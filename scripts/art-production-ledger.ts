import {allOptionalTemplates,visitNames} from '../packages/engine/campaign.ts';
import {encounters} from '../assets/source/relics.ts';
import {items,enemies} from '../packages/content/index.ts';
import {breeds} from '../packages/engine/dungeon-design.ts';
import {readFileSync,writeFileSync} from 'node:fs';
const m=JSON.parse(readFileSync('public/art/painted/manifest.json','utf8'));
const missing=items.filter(i=>!m.entries['relic:'+i.id]);
const missingBreeds=Object.entries(breeds).filter(([id])=>!m.entries['breed:'+id]);
const missingEncounters=Object.keys(encounters).filter(id=>!m.entries['encounter:'+id]);
const specialCount=Object.keys(m.entries).filter(k=>k.startsWith('special:')&&!k.startsWith('special:gate-')).length;
const missingGates=allOptionalTemplates.filter(ref=>!m.entries['special:gate-'+ref]);
const runtime=JSON.parse(readFileSync('public/art/manifest.json','utf8'));
const bytes=Object.values(runtime.entries as Record<string,{bytes:number}>).reduce((n,e)=>n+e.bytes,0);
const text=('# Painted artwork production ledger\n\nGenerated from current content registry and verified painted manifest. All outstanding entries remain explicit.\n\n'
 + 'Equipment: '+(items.length-missing.length)+'/'+items.length+' painted. Base creatures: '+enemies.filter(e=>m.entries['enemy:'+e.id]).length+'/'+enemies.length+' painted. Distinct breeds: '+(Object.keys(breeds).length-missingBreeds.length)+'/'+Object.keys(breeds).length+' painted. Encounter families: '+(Object.keys(encounters).length-missingEncounters.length)+'/'+Object.keys(encounters).length+' painted. Runtime assets: '+Object.keys(runtime.entries).length+', '+bytes+' bytes (core '+runtime.budgets.coreBytes+', supplemental '+runtime.budgets.supplementalBytes+'). Special interaction paintings: '+specialCount+'. Side-route gate paintings: '+(allOptionalTemplates.length-missingGates.length)+'/'+allOptionalTemplates.length+'.\n\n'
 + '## Missing equipment ('+missing.length+')\n\n'+missing.map(i=>'- [ ] '+i.id+' — '+i.name+' ('+i.slot+')').join('\n')
 + '\n\n## Distinct creature breed illustrations ('+missingBreeds.length+')\n\n'+missingBreeds.map(([id,b])=>'- [ ] '+id+' — '+b.name+' (currently uses '+b.ref+')').join('\n')
 + '\n\n## Encounter artwork\n\n'+missingEncounters.map(id=>'- [ ] '+id).join('\n')+'\n- [x] Primary encounter families painted; all side paths and special interactions have semantic sigils.\n- [ ] Verify final environmental and boss presentation in the game.\n\n## Missing side-route gate paintings ('+missingGates.length+')\n\n'+missingGates.map(ref=>'- [ ] '+ref+' — '+visitNames[ref]).join('\n')).trimEnd()+'\n';
const path='docs/branding/ART-PRODUCTION-LEDGER.md';
if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==text)throw Error('Artwork production ledger is stale; regenerate with npm run assets:ledger');}
else writeFileSync(path,text);
console.log('Remaining equipment:',missing.length,'Runtime bytes:',bytes);
