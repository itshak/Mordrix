import {depthCount,scaledEnemyHp,hasModifier} from './modes.ts';
import {enemies,items,availableItems,rarityOf,type Slot} from '../content/index.ts';
import type {Card,State,Command} from './index.ts';
import type {RewardRarity} from './rewards.ts';
export const campaignContentVersion=9;
export const enrichedCampaignContentVersion=10;
export const coreDepths=16;
export const optionalTemplates=['rest','crucible','pilgrim','altar','curse','ambush','hoard','forge'] as const;
export type OptionalTemplate=typeof optionalTemplates[number];
export type VisitType='core'|'merchant'|'reward'|OptionalTemplate|'dawn'|'dusk';
export type Visit={id:number;depth:number;type:VisitType};
export type Campaign={visit:Visit;history:Visit[];suspended?:{ring:Card[];gap:number};ending?:'dawn'|'dusk'};
export const regions=[
 {name:'Ashen Threshold',pool:['husk','wisp','grave-hound','coin-wraith','mire']},
 {name:'Silted Labyrinth',pool:['sentinel','mire','cinder','fuse-moth','dusk-archer','stone-latch']},
 {name:'Veiled Ossuary',pool:['thorn','leech','lancer','mirror-mantle','fractured-shell','veil-stepper']},
 {name:'The Last Silence',pool:['hollow-caller','twin-fang','mirror-mantle','fuse-moth','dusk-archer','grave-hound']}
] as const;
export const visitNames:Record<VisitType,string>={core:'Core dungeon',merchant:'The Lantern Exchange',reward:'The Forgotten Reliquary',rest:'Quiet Hearth',crucible:'Crucible of Echoes',pilgrim:'Pilgrim’s Refuge',altar:'The Three Vows',curse:'Chalice Vault',ambush:'The Broken Watch',hoard:'Moonlit Hoard',forge:'The Ashen Forge',dawn:'Crown of Dawn',dusk:'Court of Dusk'};
const risk:Record<OptionalTemplate,string>={rest:'Safe · restorative flasks',crucible:'Danger · defeat the guardians for an epic reward',pilgrim:'Safe · neutral blessing',altar:'Safe · permanent stat choice',curse:'Risk · cursed chalices',ambush:'Danger · defeat the ambush for a reward',hoard:'Safe · rare free reward',forge:'Safe · specialist choice and equipment'};
export function campaignName(s:State){const v=s.campaign!.visit;return v.type==='core'?v.depth===depthCount(s)-1?'The Last Decision':regions[Math.floor(v.depth/4)].name:visitNames[v.type]}
export function gateText(ref?:string){if(ref==='dawn'||ref==='dusk')return visitNames[ref];if(ref&&optionalTemplates.includes(ref as OptionalTemplate))return visitNames[ref as OptionalTemplate];return 'Descending Gate'}
export function gateDescription(ref?:string,advanced=false){if(advanced&&ref==='dawn')return 'Dawn finale · defeat the Regent; avoid its charged radiance';if(advanced&&ref==='dusk')return 'Dusk finale · defeat the Oracle and its summoned court';if(ref==='dawn')return 'Dawn finale · defeat the Hollow Crown and guardian';if(ref==='dusk')return 'Dusk finale · defeat the court’s three hostile creatures';if(ref&&optionalTemplates.includes(ref as OptionalTemplate))return risk[ref as OptionalTemplate];return 'Continue campaign · return from side visit or advance to next core depth'}
export function campaignExitLocked(s:State){const v=s.campaign!.visit.type;return (['crucible','ambush','dawn','dusk'].includes(v)||s.rules>=14&&v==='core'&&([3,7,11,14].includes(s.room)||hasModifier(s,'relentless')))&&s.ring.some(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim')}
export function createCampaign():Campaign{const visit:Visit={id:0,depth:0,type:'core'};return {visit,history:[visit]}}
export function generateCampaign(s:State){
 const visit=s.campaign!.visit,depth=visit.depth;let index=0;
 const random=()=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296};
 const pick=<T>(pool:readonly T[])=>pool[Math.floor(random()*pool.length)]!;
 const card=(kind:Card['kind'],ref?:string):Card=>({id:'v'+visit.id+'-'+index++,kind,ref});
 const foe=(ref:string):Card=>({...card('enemy',ref),hp:scaledEnemyHp(s,enemies.find(e=>e.id===ref)!)});
 const catalogue=availableItems(s.rules,s.config?.unlocks);
 const gear=(slot:Slot)=>card('gear',pick(catalogue.filter(i=>i.slot===slot&&rarityOf(i)==='common')).id);
 const reward=(rarity:RewardRarity,free=false,shop=false):Card=>{
  const options=catalogue.filter(i=>shop?rarityOf(i)!=='common':rarityOf(i)===rarity).map(i=>i.id);
  return {...card('gear',options[0]),options,rewardRarity:rarity,freeReward:free,shop};
 };
 const altar=(kind:'standard'|'compromise'|'specialist'='standard'):Card=>({...card('shrine'),statChoice:kind});
 const exit=(ref?:string)=>card('exit',ref);
 let ring:Card[];
 const tier:RewardRarity=depth<4?'common':depth<9?'rare':depth<13?'epic':'legendary';
 const equipment:Slot[]=['weapon','armor','head','hands','legs','boots','offhand','mask','necklace','charm','jar','gem'];
 switch(visit.type){
  case 'core':
   if(depth===depthCount(s)-1){ring=[exit('dawn'),card('heal'),exit('dusk')];break}
   ring=[gear(equipment[depth%equipment.length]),foe(pick(regions[Math.floor(depth/4)].pool)),card('heal'),gear(equipment[(depth+1)%equipment.length]),foe(pick(regions[Math.floor(depth/4)].pool)),reward(tier),exit()];
   if(depth%3===0)ring.splice(1,0,altar(depth<6?'standard':'compromise'));
   if(depth===1)ring.splice(1,0,card('gear','tome'));if(depth===6)ring.splice(1,0,card('gear','sigil'));
   if(depth%2===0&&s.config?.mode!=='daily')ring.splice(ring.length-1,0,exit(optionalTemplates[depth/2]));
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
  case 'merchant':ring=[card('heal'),reward(tier,false,true),exit()];break;
  case 'reward':ring=[reward(tier,true),card('heal'),exit()];break;
  case 'rest':ring=[card('heal'),card('heal'),exit()];break;
  case 'crucible':ring=[foe('thorn'),foe('lancer'),reward('epic',true),card('heal'),exit()];break;
  case 'pilgrim':ring=[foe('pale-pilgrim'),card('heal'),exit()];break;
  case 'altar':ring=[altar('compromise'),card('heal'),exit()];break;
  case 'curse':ring=[card('curse'),reward('rare',true),card('curse'),exit()];break;
  case 'ambush':ring=[foe('grave-hound'),foe('twin-fang'),reward('epic',true),card('heal'),exit()];break;
  case 'hoard':ring=[reward('rare',true),reward('epic',true),exit()];break;
  case 'forge':ring=[altar('specialist'),reward('epic',true),exit()];break;
  case 'dawn':ring=s.rules>=14?[foe('dawn-regent'),card('heal'),foe('sentinel'),card('heal'),exit()]:[foe('warden'),card('heal'),foe('sentinel'),card('heal'),exit()];break;
  case 'dusk':ring=s.rules>=14?[foe('dusk-oracle'),card('heal'),foe('twin-fang'),card('heal'),exit()]:[foe('mirror-mantle'),card('heal'),foe('twin-fang'),foe('hollow-caller'),card('heal'),exit()];break;
 }
 if(s.config?.difficulty==='harsh'&&['crucible','ambush','curse','hoard','forge'].includes(visit.type))ring.splice(ring.length-1,0,foe('dusk-archer'));
 s.ring=ring;s.gap=0;
}
export function advanceCampaign(s:State,c:Card,forecast:boolean){
 const old=s.campaign!,v=old.visit;
 const campaign:Campaign={...old,history:[...old.history]};s.campaign=campaign;
 const go=(depth:number,type:VisitType,resume=false)=>{
  const visit:Visit={id:campaign.history.length,depth,type};campaign.visit=visit;campaign.history.push(visit);s.room=depth;
  if(!forecast&&!resume)generateCampaign(s);
 };
 if(v.type==='dawn'||v.type==='dusk'){campaign.ending=v.type;s.status='won';return 'Completed '+visitNames[v.type]}
 if(v.type==='core'&&v.depth===depthCount(s)-1){
  go(v.depth,c.ref==='dusk'?'dusk':'dawn');return 'Entered '+campaignName(s);
 }
 if(v.type==='core'&&c.ref&&optionalTemplates.includes(c.ref as OptionalTemplate)){
  const i=s.ring.findIndex(x=>x.id===c.id),ring=s.ring.filter(x=>x.id!==c.id);
  campaign.suspended={ring,gap:ring.length?((s.gap-(i<s.gap?1:0))%ring.length+ring.length)%ring.length:0};
  go(v.depth,c.ref as OptionalTemplate);return 'Entered '+campaignName(s);
 }
 if(campaign.suspended){
  const saved=campaign.suspended;delete campaign.suspended;
  go(v.depth,'core',true);
  if(!forecast){s.ring=saved.ring;s.gap=saved.gap}
  return 'Returned to '+campaignName(s);
 }
 if(v.type!=='core'){go(v.depth,'core');return 'Entered '+campaignName(s)}
 const depth=v.depth+1;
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
 const target=s.ring.find(c=>c.kind==='exit'&&(v==='core'&&s.room===depthCount(s)-1?c.ref===ending:detours&&v==='core'&&c.ref&&optionalTemplates.includes(c.ref as OptionalTemplate)?true:!c.ref));
 const useful=opts.find(c=>c.action==='stat-choose')??opts.find(c=>c.action==='reward-open'&&s.ring.some(x=>x.id===c.id&&(x.options||x.ref&&items.find(i=>i.id===x.ref)&&!s.gear[items.find(i=>i.id===x.ref)!.slot])))??opts.find(c=>c.action==='take'&&s.ring.some(x=>x.id===c.id&&(x.kind==='heal'||x.ref==='pale-pilgrim')));
 if(useful)return useful;
 const attack=opts.find(c=>c.action==='attack');if(attack)return attack;
 if(target){const enter=find(target.id,'exit');if(enter)return enter}
 const goal=campaignExitLocked(s)?s.ring.find(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim'):detours&&v==='core'?s.ring.find(c=>c.kind==='exit'&&c.ref&&optionalTemplates.includes(c.ref as OptionalTemplate))??target:target;
 if(goal){const n=s.ring.length,offset=(s.ring.indexOf(goal)-s.gap+n)%n;
  const right=s.ring[s.gap],left=s.ring[(s.gap+n-1)%n];
  const pass=find(offset<=n-1-offset?right.id:left.id,'pass')??find(offset<=n-1-offset?left.id:right.id,'pass');if(pass)return pass}
 return opts.find(c=>c.action==='exit')??opts.find(c=>c.action==='pass')??opts[0]!;
}
