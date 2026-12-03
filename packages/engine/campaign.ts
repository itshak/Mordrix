import {breeds,bandFor,learningFloors,bridgeFloors,pressureFamily,extraPaths,extraNames,pathRules,baseBreed,type BreedId} from './dungeon-design.ts';
import {type EliteKind,eliteTitles} from './reference-effects.ts';
import {primaryStats,type PrimaryStat} from './builds.ts';
import {depthCount,scaledEnemyHp,hasModifier,effectiveEnemy} from './modes.ts';
import {enemies,items,availableItems,rarityOf,type Slot} from '../content/index.ts';
import type {Card,State,Command} from './index.ts';
import type {RewardRarity} from './rewards.ts';
export const campaignContentVersion=9;
export const enrichedCampaignContentVersion=10;
export const coreDepths=16;
export const optionalTemplates=['rest','crucible','pilgrim','altar','curse','ambush','hoard','forge'] as const;
export const allOptionalTemplates=[...optionalTemplates,...extraPaths] as const;
export type OptionalTemplate=typeof allOptionalTemplates[number];
export type VisitType='core'|'merchant'|'reward'|OptionalTemplate|'dawn'|'dusk';
export type Visit={id:number;depth:number;type:VisitType;stage?:number};
export type Campaign={visit:Visit;history:Visit[];suspended?:{ring:Card[];gap:number};ending?:'dawn'|'dusk';finaleStage?:number};
export const regions=[
 {name:'Ashen Threshold',pool:['husk','wisp','grave-hound','coin-wraith','mire']},
 {name:'Silted Labyrinth',pool:['sentinel','mire','cinder','fuse-moth','dusk-archer','stone-latch']},
 {name:'Veiled Ossuary',pool:['thorn','leech','lancer','mirror-mantle','fractured-shell','veil-stepper']},
 {name:'The Last Silence',pool:['hollow-caller','twin-fang','mirror-mantle','fuse-moth','dusk-archer','grave-hound']}
] as const;
export const visitNames:Record<VisitType,string>={core:'Core dungeon',merchant:'The Lantern Exchange',reward:'The Forgotten Reliquary',rest:'Quiet Hearth',crucible:'Crucible of Echoes',pilgrim:'Pilgrim’s Refuge',altar:'The Three Vows',curse:'Chalice Vault',ambush:'The Broken Watch',hoard:'Moonlit Hoard',forge:'The Ashen Forge',dawn:'Crown of Dawn',dusk:'Court of Dusk',...extraNames};
const risk:Record<OptionalTemplate,string>={rest:'Safe · restorative flasks',crucible:'Danger · defeat the guardians for an epic reward',pilgrim:'Safe · neutral blessing',altar:'Safe · permanent stat choice',curse:'Risk · cursed chalices',ambush:'Danger · defeat the ambush for a reward',hoard:'Safe · rare free reward',forge:'Safe · specialist choice and equipment',...Object.fromEntries(extraPaths.map(p=>[p,pathRules[p].risk]))} as Record<OptionalTemplate,string>;
export function campaignName(s:State){const v=s.campaign!.visit;if(s.rules>=17&&v.type==='dawn')return 'Trial '+((s.campaign!.finaleStage??0)+1)+' of 5 · '+eliteTitles[(['farshot','bond','attrition','thaw','veil'] as const)[s.campaign!.finaleStage??0]];return v.type==='core'?v.depth===depthCount(s)-1&&!(s.rules>=17&&s.config?.mode==='daily')?'The Last Decision':regions[Math.floor(v.depth/4)].name:visitNames[v.type]}
export function gateText(ref?:string){if(ref==='dawn'||ref==='dusk')return visitNames[ref];if(ref&&allOptionalTemplates.includes(ref as OptionalTemplate))return visitNames[ref as OptionalTemplate];return 'Descending Gate'}
export function gateDescription(ref?:string,advanced=false){if(advanced&&ref==='dawn')return 'Dawn finale · defeat the Regent; avoid its charged radiance';if(advanced&&ref==='dusk')return 'Dusk finale · defeat the Oracle and its summoned court';if(ref==='dawn')return 'Dawn finale · defeat the Hollow Crown and guardian';if(ref==='dusk')return 'Dusk finale · defeat the court’s three hostile creatures';if(ref&&allOptionalTemplates.includes(ref as OptionalTemplate))return risk[ref as OptionalTemplate];return 'Continue campaign · return from side visit or advance to next core depth'}
export function campaignExitLocked(s:State){const v=s.campaign!.visit.type;if(s.rules>=17&&v==='core')return hasModifier(s,'relentless')&&s.ring.some(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim');if(s.rules>=17&&v==='dawn')return s.ring.some(c=>c.elite&&c.hp!>0);if(s.rules>=17&&v==='dusk')return s.ring.some(c=>c.ref==='dusk-oracle'&&c.hp!>0);return ((['crucible','ambush','dawn','dusk'].includes(v)||s.rules>=14&&v==='core'&&([3,7,11,14].includes(s.room)||hasModifier(s,'relentless')))&&s.ring.some(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim'))}
// Public route contracts: distinguish guaranteed room properties from possible gains.
export type RouteOffer={kind:'safe'|'trade'|'combat';free:number;locked:boolean;threat:string;reward:string};
export function routeOffer(s:State,ref?:string):RouteOffer|undefined{
 if(s.rules<26||s.config?.mode==='daily'||!ref||!allOptionalTemplates.includes(ref as OptionalTemplate))return;
 const path=ref as OptionalTemplate;
 const specials:Partial<Record<OptionalTemplate,RouteOffer>>={
  rest:{kind:'safe',free:0,locked:false,threat:'No hostiles',reward:'Two restorative flasks'},
  pilgrim:{kind:'safe',free:0,locked:false,threat:'No hostiles',reward:'Pilgrim blessing and flask'},
  altar:{kind:'trade',free:0,locked:false,threat:'Stat trade',reward:'Permanent stat choice and flask'},
  hoard:{kind:'safe',free:1,locked:false,threat:'No hostiles',reward:'One free cache and one paid cache'},
  forge:{kind:'trade',free:1,locked:false,threat:'Specialist stat trade',reward:'Free cache and specialist altar'},
  crucible:{kind:'combat',free:2,locked:true,threat:'Must defeat all guardians',reward:'Two free caches and a flask'},
  ambush:{kind:'combat',free:1,locked:true,threat:'Must defeat all attackers',reward:'Free cache and two flasks'},
  curse:{kind:'combat',free:1,locked:false,threat:'Buried offerings and hostiles',reward:'Free cache; optional risky offerings'},
  fountain:{kind:'trade',free:0,locked:false,threat:'Maximum-health trade',reward:'Healing'},
  wishful:{kind:'trade',free:0,locked:false,threat:'Soul expenditure',reward:'Permanent upgrades'},
  neglect:{kind:'trade',free:1,locked:false,threat:'Stat sacrifice',reward:'Free cache and optional sacrifice'},
  crossroads:{kind:'safe',free:0,locked:false,threat:'No hostiles',reward:'Choose another route'},
 };
 if(specials[path])return specials[path];
 const spec=pathRules[path as typeof extraPaths[number]];
 return {kind:spec.foes.length?'combat':'safe',free:Math.min(2,spec.loot),locked:false,threat:spec.risk,reward:Math.min(2,spec.loot)+' free caches'+(spec.loot>2?' and '+(spec.loot-2)+' paid':'')+(path==='patience'?'; leave before awakening':'')};
}
export function createCampaign():Campaign{const visit:Visit={id:0,depth:0,type:'core'};return {visit,history:[visit]}}
export function generateCampaign(s:State){
 const visit=s.campaign!.visit,depth=visit.depth;let index=0;
 const random=()=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296};
 const pick=<T>(pool:readonly T[])=>pool[Math.floor(random()*pool.length)]!;
 const card=(kind:Card['kind'],ref?:string):Card=>({id:'v'+visit.id+'-'+index++,kind,ref});
 const foe=(ref:string):Card=>({...card('enemy',ref),hp:scaledEnemyHp(s,enemies.find(e=>e.id===ref)!)});
 const specimen=(id:BreedId):Card=>{const b=breeds[id],c:Card={...card('enemy',b.ref),breed:id};c.hp=effectiveEnemy(s,baseBreed(enemies.find(e=>e.id===b.ref)!,c,s)).hp;if(id==='sleeper')c.awaken=9;return c};
 const catalogue=availableItems(s.rules,s.config?.unlocks).filter(i=>!hasModifier(s,'berserker')||!['spellbook','scroll'].includes(i.slot));
 const gear=(slot:Slot)=>card('gear',pick(catalogue.filter(i=>i.slot===slot&&rarityOf(i)==='common')).id);
 const reward=(rarity:RewardRarity,free=false,shop=false):Card=>{
  const options=catalogue.filter(i=>shop?(s.rules>=17?true:rarityOf(i)!=='common'):rarityOf(i)===rarity).map(i=>i.id);
  return {...card('gear',options[0]),options,rewardRarity:rarity,freeReward:free,shop};
 };
 const altar=(kind:'standard'|'compromise'|'specialist'='standard'):Card=>{
 const c:Card={...card('shrine'),statChoice:kind};
 if(s.rules>=17){const options:PrimaryStat[]=[...primaryStats],chosen:PrimaryStat[]=[];while(chosen.length<3)chosen.push(options.splice(Math.floor(random()*options.length),1)[0]);c.statOptions=chosen;c.statAmount=kind==='standard'?(depth>=9?2:1):kind==='compromise'?(depth>=9?4:3):4;if(kind==='standard'&&depth>0&&random()<.25)c.cursedStat=true;}
 return c;
 };
 const exit=(ref?:string)=>card('exit',ref);
 let ring:Card[];
 const tier:RewardRarity=depth<4?'common':depth<9?'rare':depth<13?'epic':'legendary';
 const equipment:Slot[]=['weapon','armor','head','hands','legs','boots','offhand','mask','necklace','charm','jar','gem'];
 const shuffle=<T>(list:T[])=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list};
 const tiers:RewardRarity[]=['common','rare','epic','legendary'];
 const higher=tiers[Math.min(3,tiers.indexOf(tier)+1)];
 const normalPaths:OptionalTemplate[]=['rest','crucible','pilgrim','altar','curse','ambush','hoard','forge'];
 const gradual=s.rules>=21&&s.config?.mode!=='daily';
 const delayedPaths:Partial<Record<OptionalTemplate,number>>={ambush:2,crucible:3,curse:4,volatile:1,maneuver:1,aggression:5,patience:10,separation:4,overwhelm:9,reckless:6,quick:10,positioned:8,chaos:9,instability:8,chills:10};
 const paths=()=>[...normalPaths.filter(p=>depth>=2||['rest','pilgrim','altar','ambush'].includes(p)),...extraPaths.filter(p=>depth>=pathRules[p].min&&depth<=pathRules[p].max)].filter(p=>!gradual||depth>=(delayedPaths[p]??0));
 const populate=(pool:readonly BreedId[],count:number)=>Array.from({length:count},()=>specimen(pick(pool)));
 if(s.rules>=18&&visit.type==='core'&&(depth<depthCount(s)-1||s.config?.mode==='daily')){
  const bridge=s.rules>=22&&gradual;
  const lesson=gradual?(learningFloors[depth]??(bridge?bridgeFloors[depth-10]:undefined)):undefined;
  const band=lesson??bandFor(depth),count=band.foes[0]+Math.floor(random()*(band.foes[1]-band.foes[0]+1));
  const monsters=populate(band.pool,count-1);
  // At least one deliberate threat from the current tier; no random empty combat room.
  monsters.push(specimen(lesson?.intro??(depth<2?'hound':depth<6?'triad':depth<10?'brute':'hunter')));
  if(s.rules>=20&&!lesson){const required:BreedId[]=depth===0?['bead']:depth===1?['vessel']:depth===2?['archer']:depth===3?['rage']:depth===4?['spore']:depth===5?['latch']:depth===6?['mantle']:depth===7?['phaser']:depth===8?['pulse']:depth===9?['venom']:depth===10?['sniper']:['phaser','colossal'];
   required.forEach((id,j)=>{if(!monsters.some(c=>c.breed===id))monsters[j]=specimen(id)})}

  if(bridge&&depth>=6&&depth<=11){
   // Reserve the focal monster first, then limit passive pressure in its escorts.
   const counts={projectile:0,explosive:0,pulse:0};
   for(let j=monsters.length-1;j>=0;j--){
    const family=pressureFamily(monsters[j].breed!);if(!family)continue;
    if(++counts[family]>(family==='pulse'?1:2)){
     const old=monsters[j];const replacement=specimen(depth<8?'triad':'brute');monsters[j]={...replacement,id:old.id};
    }
   }
  }

  if(s.rules>=25&&gradual&&depth===1){
   // At least two durable targets for the stationary explosion lesson.
   const ordinary=(c:Card)=>c.breed==='husk'||c.breed==='hound';
   for(let i=0;monsters.filter(ordinary).length<2&&i<monsters.length;i++)if(monsters[i].breed==='bead'){
    const old=monsters[i];monsters[i]={...specimen('husk'),id:old.id};
   }
  }
  const rewards:Card[]=[reward(tier,depth<3||random()<.35),reward(tier,depth<2||random()<.25),reward(depth>=3&&random()<.35?higher:tier,random()<.18)];
  if(depth===0){if(gradual)rewards.pop();const weapon=gear('weapon');
   if(s.rules>=24&&gradual){
    // Both approaches are always available; seeded variation within each.
    const heavy=weapon.ref==='axe'||weapon.ref==='rust-hook'?'axe':'knife';
    const agile=weapon.ref==='rapier'||weapon.ref==='knife'?'rapier':'rust-hook';
    rewards.push({...weapon,ref:heavy,options:[heavy,agile],freeReward:true,rewardRarity:'common',starterWeapon:true});
   }else rewards.push(weapon);
  }
  else if(depth<5)rewards.push(gear(equipment[(depth+1)%equipment.length]));
  else rewards.push(reward(random()<.4?higher:tier,random()<.3));
  if(depth>=9)rewards.push(reward(higher,random()<.2));
  if(s.rules>=19&&!hasModifier(s,'berserker')){
   const slot=depth===1?'spellbook':depth>1&&depth%3===2?'scroll':undefined;
   if(slot){const pool=catalogue.filter(i=>i.slot===slot&&tiers.indexOf(rarityOf(i))<=Math.min(2,tiers.indexOf(tier)+1));if(pool.length)rewards[rewards.length-1]=card('gear',pick(pool).id);}
  }
  const resources=[{...card('heal'),potionSize:10 as const},card('heal'),altar(depth<6?'standard':'compromise')];
  if(depth>=3)resources.push(altar(depth>=10?'specialist':'standard'));
  if(depth>=4)resources.push(card('shrine','shuffle'));
  if(depth>=7)resources.push(card('curse'));
  const choices=shuffle(gradual&&depth<2?paths().filter(p=>['rest','pilgrim','altar','crossroads','fountain','wishful','volatile'].includes(p)):paths());
  const countPaths=depth===0?1:random()<.48?2:1;
  let chosen=choices.slice(0,countPaths);
  if(s.rules>=26&&gradual&&depth>=2){
   const recent=s.campaign!.history.filter(v=>allOptionalTemplates.includes(v.type as OptionalTemplate)).slice(-2).map(v=>v.type);
   const ranked=[...choices.filter(p=>!recent.includes(p)),...choices.filter(p=>recent.includes(p))];
   const calm=ranked.find(p=>routeOffer(s,p)?.kind!=='combat'),danger=ranked.find(p=>routeOffer(s,p)?.kind==='combat');
   if(countPaths===2&&calm&&danger)chosen=[calm,danger];else chosen=ranked.slice(0,countPaths);
  }
  ring=shuffle([...monsters,...rewards,...resources,exit(),...chosen.map(exit)]);
  if(depth===0){const first=ring.findIndex(c=>c.kind==='gear'&&(!c.options||c.starterWeapon));[ring[0],ring[first]]=[ring[first],ring[0]];const free=ring.findIndex(c=>c.freeReward&&!c.starterWeapon);[ring[ring.length-1],ring[free]]=[ring[free],ring[ring.length-1]];if(gradual){const bead=ring.findIndex(c=>c.breed==='bead');[ring[2],ring[bead]]=[ring[bead],ring[2]];const heal=ring.findIndex(c=>c.kind==='heal');[ring[3],ring[heal]]=[ring[heal],ring[3]];}}
  if(s.rules>=25&&gradual&&depth===0){
   const moth=ring.findIndex(c=>c.breed==='bead');[ring[1],ring[moth]]=[ring[moth],ring[1]];
   const husk=ring.findIndex(c=>c.breed==='husk');[ring[2],ring[husk]]=[ring[husk],ring[2]];
  }
  if(s.rules>=25&&gradual&&depth===1){
   const vessel=ring.findIndex(c=>c.breed==='vessel'),n=ring.length;
   const neighbors=[(vessel+n-1)%n,(vessel+1)%n];
   for(const pos of neighbors)if(!['husk','hound'].includes(ring[pos].breed??'')){
    const target=ring.findIndex((c,i)=>!neighbors.includes(i)&&['husk','hound'].includes(c.breed??''));
    if(target>=0)[ring[pos],ring[target]]=[ring[target],ring[pos]];
   }
  }
 }else if(s.rules>=18&&extraPaths.includes(visit.type as typeof extraPaths[number])){
  const kind=visit.type as typeof extraPaths[number],spec=pathRules[kind];
  const foes=spec.foes.map(id=>specimen(depth>=10&&id==='bead'?'colossal':depth>=10&&id==='vessel'?'furnace':depth>=10&&id==='archer'?'sniper':id));
  const loot=Array.from({length:spec.loot},(_,i)=>reward(i===0?higher:tier,i<2));
  if(kind==='crossroads')ring=[exit(),...shuffle(paths().filter(p=>p!=='crossroads')).slice(0,3).map(exit)];
  else if(kind==='fountain')ring=[{...card('shrine','bloodwell'),countdown:3},exit()];
  else if(kind==='wishful')ring=[{...card('shrine','wish'),countdown:3},exit()];
  else if(kind==='neglect')ring=[{...card('shrine','sacrifice'),countdown:3},...loot,exit()];
  else if(s.rules>=26&&gradual&&kind==='volatile')ring=[card('heal'),foes[0],foes[3],foes[1],loot[0],foes[4],foes[2],loot[1],altar(),exit()];
  else if(s.rules>=26&&gradual&&kind==='maneuver')ring=[loot[0],foes[0],foes[2],foes[4],card('heal'),foes[3],foes[1],loot[1],loot[2],altar(),exit()];
  else if(s.rules>=26&&gradual&&kind==='separation')ring=[loot[0],foes[0],loot[1],foes[2],altar(),foes[1],loot[2],card('heal'),exit()];
  else if(kind==='patience')ring=[card('heal'),...loot.slice(0,2),foes[0],exit(),foes[1],...loot.slice(2),altar()];
  else ring=shuffle([...foes,...loot,card('heal'),altar(),...(spec.foes.length?[card('shrine','shuffle')]:[]),exit()]);
 }else if(s.rules>=18&&['ambush','crucible','curse'].includes(visit.type)){
  const pool=gradual&&learningFloors[depth]?[...learningFloors[depth].pool,learningFloors[depth].intro]:bandFor(depth).pool;
  if(s.rules>=26&&gradual){
   if(visit.type==='ambush')ring=[card('heal'),specimen(depth<5?'hound':'brute'),specimen(depth<5?'husk':'triad'),reward(higher,true),specimen(depth<5?'bead':'venom'),card('heal'),exit()];
   else if(visit.type==='crucible')ring=[specimen(depth<7?'hound':'brute'),reward(higher,true),specimen('latch'),card('heal'),specimen(depth<7?'vessel':'furnace'),specimen(depth<7?'triad':'mantle'),reward(tier,true),exit()];
   else ring=[card('hazard','grave'),specimen(depth<6?'husk':'triad'),reward(higher,true),card('hazard','grave'),specimen(depth<6?'hound':'venom'),card('heal'),card('hazard','grave'),exit()];
  }else ring=shuffle([...populate(pool,visit.type==='curse'?4:5),reward(higher,true),reward(tier),card('heal'),altar(),exit(),...(visit.type==='curse'?[card('hazard','grave'),card('hazard','grave'),card('hazard','grave')]:[])]);
 }else switch(visit.type){
  case 'core':
   if(depth===depthCount(s)-1&&!(s.rules>=17&&s.config?.mode==='daily')){ring=s.rules>=17?[exit('dawn'),...Array.from({length:4},()=>({...card('shrine','pillar'),countdown:3})),card('heal'),exit('dusk')]:[exit('dawn'),card('heal'),exit('dusk')];break}
   ring=[gear(equipment[depth%equipment.length]),foe(pick(regions[Math.floor(depth/4)].pool)),card('heal'),gear(equipment[(depth+1)%equipment.length]),foe(pick(regions[Math.floor(depth/4)].pool)),reward(tier),exit()];
   if(depth%3===0)ring.splice(1,0,altar(depth<6?'standard':'compromise'));
   if(!hasModifier(s,'berserker')){if(depth===1)ring.splice(1,0,card('gear','tome'));if(depth===6)ring.splice(1,0,card('gear','sigil'));}
   if(depth%2===0&&(s.rules>=17||s.config?.mode!=='daily'))ring.splice(ring.length-1,0,exit(optionalTemplates[depth/2]));
   if(s.rules>=14&&depth>0){
    const pool=regions[Math.floor(depth/4)].pool;
    // Keep opening equipment and exit locations stable. Shuffle interior only.
    const end=ring.findIndex(c=>c.kind==='exit');
    ring.splice(end,0,foe(pick(pool)));
    if(depth>=8)ring.splice(3,0,foe(pick(pool)));
    if(depth>=4)ring.splice(3,0,card(depth%2?'curse':'hazard'));
    const last=ring.findIndex(c=>c.kind==='exit');
    for(let i=last-1;i>1;i--){const j=1+Math.floor(random()*i);[ring[i],ring[j]]=[ring[j],ring[i]]}
   }
   break;
  case 'merchant':{
  const storeTier:RewardRarity=s.rules>=17?(depth<=3?'common':depth<=6?'rare':depth<=9?'epic':'legendary'):tier;
  const shop=reward(storeTier,false,true);
  if(s.rules>=17){const tiers=['common','rare','epic','legendary'],i=tiers.indexOf(storeTier);shop.options=catalogue.filter(item=>Math.abs(tiers.indexOf(rarityOf(item))-i)<=1).map(i=>i.id);shop.ref=shop.options[0];}
  ring=[card('heal'),shop,exit()];break;
 }
  case 'reward':ring=s.rules>=17?[card('gear',pick(catalogue.filter(i=>rarityOf(i)===tier)).id),exit()]:[reward(tier,true),card('heal'),exit()];break;
  case 'rest':ring=[card('heal'),card('heal'),exit()];break;
  case 'crucible':ring=[foe('thorn'),foe('lancer'),reward('epic',true),card('heal'),exit()];break;
  case 'pilgrim':ring=[foe('pale-pilgrim'),card('heal'),exit()];break;
  case 'altar':ring=[altar('compromise'),card('heal'),exit()];break;
  case 'curse':ring=s.rules>=17?[card('hazard','grave'),foe('mire'),card('hazard','grave'),card('hazard','grave'),reward('rare',true),exit()]:[card('curse'),reward('rare',true),card('curse'),exit()];break;
  case 'ambush':ring=[foe('grave-hound'),foe('twin-fang'),reward('epic',true),card('heal'),exit()];break;
  case 'hoard':ring=s.rules>=26&&gradual?[reward(higher,true),reward(tier),exit()]:[reward('rare',true),reward('epic',true),exit()];break;
  case 'forge':ring=[altar('specialist'),reward(s.rules>=26&&gradual?higher:'epic',true),exit()];break;
  case 'dawn':
  if(s.rules>=17){
   const stage=s.campaign!.finaleStage??0;
   const kind:EliteKind=(['farshot','bond','attrition','thaw','veil'] as const)[stage];
   const boss=foe(['dusk-archer','mirror-mantle','sentinel','mire','veil-stepper'][stage]);boss.elite=kind;boss.hp!+=12;if(s.rules>=18){boss.breed=(['sniper','mantle','glacier','plague','phaser'] as const)[stage];boss.hp=effectiveEnemy(s,baseBreed(enemies.find(e=>e.id===boss.ref)!,boss,s)).hp+12;}
   const guardA=foe(['stone-latch','fractured-shell','fuse-moth','twin-fang','thorn'][stage]),guardB=foe(['grave-hound','cinder','dusk-archer','lancer','fuse-moth'][stage]);
   if(stage===3){guardA.frozen=true;guardB.frozen=true;}
   if(s.rules>=28&&gradual){
    const escorts:BreedId[][]=[['latch','hound','vessel','sniper'],['mantle','triad','brute','latch'],['shell','vessel','thorn','rage'],['glacier','lancer','venom','hive'],['phaser','spore','mantle','wisp']];
    const [a,b,c,d]=escorts[stage].map(specimen);
    if(stage===3){a.frozen=true;b.frozen=true;}
    const cache=reward('epic',true),premium=reward('legendary'),blessing=altar('specialist');
    const flask={...card('heal'),potionSize:10 as const},small=card('heal'),gate=exit();
    // Each trial has its own spatial puzzle and one accessible recovery option.
    ring=stage===0?[boss,a,cache,b,flask,c,premium,d,blessing,small,gate]:
     stage===1?[flask,a,boss,b,cache,c,blessing,d,premium,small,gate]:
     stage===2?[flask,a,cache,b,boss,c,premium,d,blessing,small,gate]:
     stage===3?[boss,a,cache,flask,b,blessing,c,premium,d,small,gate]:
     [flask,a,cache,b,boss,c,blessing,d,premium,small,gate];
    break;
   }
   ring=[boss,card('heal'),guardA,reward('epic',true),guardB,card('heal'),exit()];if(s.rules>=18)ring.splice(3,0,specimen('furnace'),specimen('hunter'),reward('legendary'),altar('specialist'));break;
  }
  ring=s.rules>=14?[foe('dawn-regent'),card('heal'),foe('sentinel'),card('heal'),exit()]:[foe('warden'),card('heal'),foe('sentinel'),card('heal'),exit()];break;
  case 'dusk':
   if(s.rules>=28&&gradual){ring=[{...card('heal'),potionSize:10},specimen('latch'),specimen('bead'),foe('dusk-oracle'),specimen('vessel'),card('heal'),exit()];break}
   ring=s.rules>=17?[foe('fuse-moth'),card('heal'),foe('stone-latch'),foe('dusk-oracle'),foe('cinder'),card('heal'),exit()]:s.rules>=14?[foe('dusk-oracle'),card('heal'),foe('twin-fang'),card('heal'),exit()]:[foe('mirror-mantle'),card('heal'),foe('twin-fang'),foe('hollow-caller'),card('heal'),exit()];break;
 }
 if(!ring!)throw Error('Unknown dungeon type '+visit.type);
 if(s.rules<18&&s.config?.difficulty==='harsh'&&['crucible','ambush','curse','hoard','forge'].includes(visit.type))ring.splice(ring.length-1,0,foe('dusk-archer'));
 if(s.rules>=17){
  if(hasModifier(s,'vampire')||hasModifier(s,'bloodlust')||hasModifier(s,'giants-fall'))ring=ring.filter(c=>c.kind!=='heal'&&c.kind!=='curse');
  // Preserve an explicit exit if all shop choices are unaffordable or filtered.
  if(visit.type==='merchant'&&ring.some(c=>c.kind==='heal'))ring=ring.filter(c=>c.kind!=='exit');
  if(visit.type==='core'&&depth%3===2){const chest=ring.find(c=>c.kind==='gear'&&c.options);if(chest)chest.freeReward=true}
  if(hasModifier(s,'strong-brews')&&visit.type!=='merchant'){let index=0;ring=ring.filter(c=>c.kind!=='heal'&&c.kind!=='curse'||index++%2===0)}
  for(const c of ring){if(c.kind==='heal'||c.kind==='curse')c.potionSize=s.rules>=18&&c.potionSize?c.potionSize:visit.type==='merchant'?3:random()<.28?10:3;}
  if(s.rules<18&&visit.type==='core'&&depth>0&&depth%3===1)ring.splice(Math.max(1,ring.length-1),0,card('shrine','shuffle'));
 }
 s.ring=ring;s.gap=0;
}
export function advanceCampaign(s:State,c:Card,forecast:boolean){
 const old=s.campaign!,v=old.visit;
 const campaign:Campaign={...old,history:[...old.history]};s.campaign=campaign;
 const go=(depth:number,type:VisitType,resume=false)=>{
  const visit:Visit={id:campaign.history.length,depth,type,...(s.rules>=17&&type==='dawn'?{stage:campaign.finaleStage??0}:{})};campaign.visit=visit;campaign.history.push(visit);s.room=depth;
  if(!forecast&&!resume)generateCampaign(s);
 };
 if(s.rules>=17&&v.type==='dawn'&&(campaign.finaleStage??0)<4){campaign.finaleStage=(campaign.finaleStage??0)+1;go(v.depth,'dawn');return 'Entered '+campaignName(s)}
 if(v.type==='dawn'||v.type==='dusk'){campaign.ending=v.type;s.status='won';return 'Completed '+visitNames[v.type]}
 if(s.rules>=17&&s.config?.mode==='daily'&&v.type==='core'&&v.depth===depthCount(s)-1&&!c.ref){s.status='won';return 'Completed the daily dungeon'}
 if(v.type==='core'&&v.depth===depthCount(s)-1&&!(s.rules>=17&&s.config?.mode==='daily')){
  if(s.rules>=17&&c.ref!=='dusk')campaign.finaleStage=0;go(v.depth,c.ref==='dusk'?'dusk':'dawn');return 'Entered '+campaignName(s);
 }
 if(v.type==='core'&&c.ref&&allOptionalTemplates.includes(c.ref as OptionalTemplate)){
  if(s.rules>=17){go(v.depth,c.ref as OptionalTemplate);return 'Entered '+campaignName(s)}
  const i=s.ring.findIndex(x=>x.id===c.id),ring=s.ring.filter(x=>x.id!==c.id);
  campaign.suspended={ring,gap:ring.length?((s.gap-(i<s.gap?1:0))%ring.length+ring.length)%ring.length:0};
  go(v.depth,c.ref as OptionalTemplate);return 'Entered '+campaignName(s);
 }
 if(campaign.suspended){
  if(s.rules>=17&&s.config?.mode==='daily'&&v.depth===depthCount(s)-1){delete campaign.suspended;s.status='won';return 'Completed daily dungeon after side path'}
  const saved=campaign.suspended;delete campaign.suspended;
  go(v.depth,'core',true);
  if(!forecast){s.ring=saved.ring;s.gap=saved.gap}
  return 'Returned to '+campaignName(s);
 }
 if(s.rules>=18&&v.type==='crossroads'&&c.ref&&allOptionalTemplates.includes(c.ref as OptionalTemplate)&&c.ref!=='crossroads'){go(v.depth,c.ref as OptionalTemplate);return 'Entered '+campaignName(s)}
 if(s.rules>=17&&allOptionalTemplates.includes(v.type as OptionalTemplate)){
  if(s.config?.mode==='daily'&&v.depth===depthCount(s)-1){s.status='won';return 'Completed daily dungeon after side path'}
  const depth=v.depth+1,daily=s.config?.mode==='daily',swapped=(s.seed&1)===1;
  go(depth,s.rules>=18&&(daily?[swapped?5:3]:[3,6,9,12]).includes(depth)?'merchant':(daily?[swapped?3:5]:[1,7]).includes(depth)?'reward':'core');return 'Entered '+campaignName(s);
 }
 if(v.type!=='core'){go(v.depth,'core');return 'Entered '+campaignName(s)}
 const depth=v.depth+1;
 if(s.rules>=17){const daily=s.config?.mode==='daily';const swapped=(s.seed&1)===1;go(depth,(daily?[swapped?5:3]:[3,6,9,12]).includes(depth)?'merchant':(daily?[swapped?3:5]:[1,7]).includes(depth)?'reward':'core');return 'Entered '+campaignName(s)}
 go(depth,(s.config?.mode==='daily'?[3]:[3,6,9,12]).includes(depth)?'merchant':(s.config?.mode==='daily'?[5]:[5,11]).includes(depth)?'reward':'core');
 return 'Entered '+campaignName(s);
}
// Coverage policy: choose useful actions and approach a known goal rather than
// indefinitely circling the same boundary. No lookahead into saved RNG.
export function campaignPolicy(s:State,opts:Command[],detours=false,ending:'dawn'|'dusk'='dawn'):Command{
 const find=(id:string,action:Command['action'])=>opts.find(c=>c.id===id&&c.action===action);
 if(s.rules>=14){
  const choices=opts.filter(c=>c.action==='reward-choose');
  if(choices.length){const score=(c:Command)=>{const item=items.find(i=>i.id===c.item)!;const old=items.find(i=>i.id===s.gear[item.slot]);const val=(i:typeof item|undefined)=>i?(i.stats.attack??0)*3+(i.stats.armor??0)*3+(i.stats.health??0)*1.5+(i.stats.speed??0)*2+(i.stats.clarity??0)*.6+(i.stats.shield??0)*.7+(i.effects?.length??0)*3:0;return val(item)-val(old)};const best=[...choices].sort((a,b)=>score(b)-score(a))[0];if(score(best)>=0)return best;return opts.find(c=>c.action==='reward-abandon')??best}
 }
 const pending=opts.find(c=>c.action==='reward-choose')??opts.find(c=>c.action==='reward-abandon');
 if(pending)return pending;
 const v=s.campaign!.visit.type;
 const target=s.ring.find(c=>c.kind==='exit'&&(v==='core'&&s.room===depthCount(s)-1&&!(s.rules>=17&&s.config?.mode==='daily')?c.ref===ending:detours&&v==='core'&&c.ref&&allOptionalTemplates.includes(c.ref as OptionalTemplate)?true:!c.ref));
 const useful=(s.rules>=17&&ending==='dusk'?opts.find(c=>c.action==='take'&&s.ring.find(x=>x.id===c.id)?.ref==='pillar'):undefined)??opts.find(c=>c.action==='stat-choose')??opts.find(c=>c.action==='reward-open'&&s.ring.some(x=>x.id===c.id&&(x.options||x.ref&&items.find(i=>i.id===x.ref)&&!s.gear[items.find(i=>i.id===x.ref)!.slot])))??opts.find(c=>c.action==='take'&&s.ring.some(x=>x.id===c.id&&(x.kind==='heal'||x.ref==='pale-pilgrim')));
 if(useful)return useful;
 const attack=(s.rules>=17&&v==='dusk'?opts.find(c=>c.action==='attack'&&s.ring.find(x=>x.id===c.id)?.bossAnchor):undefined)??opts.find(c=>c.action==='attack');if(attack)return attack;
 if(target){const enter=find(target.id,'exit');if(enter)return enter}
 const goal=s.rules>=17&&ending==='dusk'&&s.room===15&&s.ring.some(c=>c.ref==='pillar')?s.ring.find(c=>c.ref==='pillar'):campaignExitLocked(s)?(s.rules>=17&&v==='dawn'?s.ring.find(c=>c.elite):s.rules>=17&&v==='dusk'?s.ring.find(c=>c.bossAnchor)??s.ring.find(c=>c.ref==='dusk-oracle'):s.ring.find(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim')):detours&&v==='core'?s.ring.find(c=>c.kind==='exit'&&c.ref&&allOptionalTemplates.includes(c.ref as OptionalTemplate))??target:target;
 if(goal){const n=s.ring.length,offset=(s.ring.indexOf(goal)-s.gap+n)%n;
  const right=s.ring[s.gap],left=s.ring[(s.gap+n-1)%n];
  const pass=find(offset<=n-1-offset?right.id:left.id,'pass')??find(offset<=n-1-offset?left.id:right.id,'pass');if(pass)return pass}
 return opts.find(c=>c.action==='exit')??opts.find(c=>c.action==='pass')??opts[0]!;
}
