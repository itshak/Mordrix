import {legendaryEnabled,lastOathReady} from './legendary-effects.ts';
import {activeEffect} from './arsenal-effects.ts';
import {breed,baseBreed,breeds,bandFor,type BreedId} from './dungeon-design.ts';
import {equipped,enemyMaxHealth,eliteTitles,referenceItemStats,type EliteKind} from './reference-effects.ts';
import {availableItems} from '../content/index.ts';
import {modeContentVersion,challengeContentVersion,referenceContentVersion,hasModifier,normalizeConfig,defaultConfig,dailySeed,effectiveEnemy,bossHalf,type RunConfig} from './modes.ts';
import {campaignContentVersion,enrichedCampaignContentVersion,createCampaign,generateCampaign,advanceCampaign,campaignName,campaignExitLocked,gateText,gateDescription,routeOffer,campaignPolicy,type Campaign} from './campaign.ts';
import {nextEnemyIntent,isNeutral,enemyDefense,phaseShielded,type EnemyIntent} from './encounters.ts';
import {progressionChoices,describeDelta,primaryStats,type StatChoiceKind,type PrimaryStat} from './builds.ts';
import {openReward,applyReward,rerollCost,economyForRules,type RewardSession,type RewardLedger,type RewardOutcome,type RewardAction,type RewardRarity} from './rewards.ts';
import {enemies,dynamicEnemies,advancedEnemies,dynamicSoulYields,dynamicContentVersion,advancedContentVersion,items,legacyItems,itemPrice,contentVersion,expandedContentVersion,rarityOf,soulYields,type Slot,type Stats} from '../content/index.ts';
const itemById=new Map<string|undefined,typeof items[number]>(items.map(i=>[i.id,i]));
const enemyById=new Map<string|undefined,typeof enemies[number]>(enemies.map(e=>[e.id,e]));
export type Card={id:string;kind:'enemy'|'gear'|'heal'|'hazard'|'exit'|'curse'|'shrine';ref?:string;hp?:number;breed?:BreedId;awaken?:number;poison?:number;poisonSource?:string;frozen?:boolean;freezeTurns?:number;options?:string[];shop?:boolean;statChoice?:StatChoiceKind;statOptions?:PrimaryStat[];statAmount?:number;potionSize?:3|10;ensnared?:number;petrify?:number;elite?:EliteKind;eliteBoost?:number;eliteWeakness?:number;obscured?:boolean;transformed?:boolean;cursedStat?:boolean;bossStun?:number;bossAnchor?:boolean;bossMarks?:string[];countdown?:number;fleeAge?:number;guarded?:boolean;summoned?:boolean;spawned?:boolean;rewardRarity?:RewardRarity;freeReward?:boolean;starterWeapon?:boolean;bossCharge?:number;bossStage?:number};
export type Command={id:string;action:'attack'|'pass'|'equip'|'decline'|'take'|'exit'|'reroll'|'cast'|'read'|'reward-open'|'reward-choose'|'reward-reroll'|'reward-abandon'|'stat-choose';item?:string;session?:string;revision?:number;offer?:string;target?:string;atTurn?:number};
export type DamageKind='physical'|'piercing'|'ranged'|'soul'|'curse'|'poison'|'explosion'|'reflect'|'hazard';
export type DamageEvent={type:'damage';source:string;target:string;kind:DamageKind;amount:number;mitigated:number;hpBefore:number;hpAfter:number;critical?:boolean;credit:string};
export type StatusEvent={type:'status';source:string;target:string;kind:'poison'|'shield'|'freeze'|'ensnare'|'petrify'|'intimidate';before:number;after:number};
export type OutcomeEvent=DamageEvent|StatusEvent|{type:'boss-phase';source:string;target:string;stage:number;charge:number}|{type:'spawn';source:string;target:string;ref:string}|{type:'stance';source:string;target:string;guarded:boolean}|{type:'movement';source:string;target:string;from:number;to:number}|{type:'countdown';source:string;target:string;before:number;after:number}|{type:'escape';source:string;target:string}|{type:'death';source:string;target:string;credit:string;reward:number}|{type:'heal';source:string;target:string;amount:number;hpBefore:number;hpAfter:number}|{type:'reaction';source:string;target:string;kind:'dodge'|'parry'|'stealth'|'curse-resist'};
export type Intent={source:string;target:string;kind:'strike'|'pass'|'ranged'|'soul'|'explosion'|'poison'|'curse'|'reflect'|'hazard'|'cast'|'heal'|'move'|'countdown'|'escape'|'spawn'|'stance'|'boss-phase';conditional:boolean};
export type ChanceRoll={kind:'stealth'|'dodge'|'parry'|'critical'|'curse-resist'|'transform'|'grave'|'stat-selection';source:string;target:string;chance:number;value:number;success:boolean};
export type Preview={legal:boolean;action:Command;summary:string;intents:Intent[];outgoing?:{min:number;max:number;criticalChance:number};incoming?:{min:number;max:number};chances?:{stealth?:number;dodge?:number;parry?:number;curseResist?:number};poisonTick:number;lethalRisk:boolean|null;projectedHp?:{min:number;max:number};certainOutcomes?:OutcomeEvent[]};
export const ruleProfile={version:6,curseBase:50,curseCap:90,cursePerClarity:1,speedTie:'player-first'} as const;
export type Region="normal"|"sanctuary"|"trial";
export type State={version:2;rules:6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30;content:number;config?:RunConfig;campaign?:Campaign;permanent?:Partial<Record<PrimaryStat,number>>;spellCharge?:number;guaranteedStealth?:boolean;firstStrikeVisit?:number;reward?:RewardSession;openedRewards?:RewardLedger['opened'];seed:number;rng:number;room:number;region:Region;route:Region[];boons:{attack:number;armor:number;clarity:number};turn:number;hp:number;maxHp:number;souls:number;spellReady:number;poison:number;poisonSource?:string;shield:number;gear:Partial<Record<Slot,string>>;ring:Card[];gap:number;status:'playing'|'won'|'lost';log:Command[];message:string};
export const roomNames=['The Ashen Gate','The Mire Below','The Ossuary','The Hollow Crown'];
export function roomName(s:State){return s.campaign?campaignName(s):s.region==='sanctuary'?'The Silent Sanctuary':s.region==='trial'?'The Thorn Crucible':roomNames[s.room]}
export function stats(s:State):Stats{const out:Stats={attack:(hasModifier(s,'clear-minded')?1:4)+s.boons.attack,armor:s.boons.armor,speed:3,evade:s.rules>=17?0:34,shield:0,clarity:s.boons.clarity+(hasModifier(s,'clear-minded')?9:0),crit:0,dodge:0,health:(hasModifier(s,'frail')?-4:0)+(hasModifier(s,'giants-fall')?84:0)+(hasModifier(s,'demolitions')?10:0),stealth:0};for(const id of Object.values(s.gear)){const item=itemById.get(id);if(item){const values=referenceItemStats(item,s.rules);for(const k of Object.keys(values) as (keyof Stats)[])out[k]+=(k==='armor'&&hasModifier(s,'lashing-out')?Math.min(0,values[k]??0):values[k]??0)}}if(s.rules>=19&&equipped(s,'void-pearl'))out.clarity+=Math.floor((15-Object.values(s.gear).filter(Boolean).length)/3);if(s.permanent)for(const [key,value] of Object.entries(s.permanent))out[key as PrimaryStat]+=value;out.stealth=clamp(out.evade+out.stealth+Math.floor(out.speed/2),80);out.evade=out.stealth;out.dodge=clamp(out.dodge+Math.floor(out.speed/2),80);out.crit=clamp(out.crit+Math.floor(out.clarity/1.5),80);
 if(s.rules>=17){if(hasModifier(s,'lashing-out'))out.crit=100;if(s.guaranteedStealth){out.stealth=100;out.evade=100}if(equipped(s,'quickstep')&&s.firstStrikeVisit!==(s.campaign?.visit.id??s.room))out.crit=100;}
 return out}
/** Preserve missing health across equipment replacement; stats.health is a bonus, not HP. */
export function creatureStats(s:State,c:Card){
 const base=enemyById.get(c.ref)!;const e=effectiveEnemy(s,s.rules>=18?baseBreed(base,c,s):base);
 if(s.rules<17)return e;
 const boost=c.eliteBoost??0,weak=c.eliteWeakness??0;
 if(c.bossAnchor)return {...e,hp:8,attack:0,armor:0,speed:0,piercing:0,poison:0,blast:0,thorns:0};
 return {...e,hp:Math.max(1,e.hp-(c.petrify??0)+(c.elite?12:0)),attack:Math.max(0,e.attack+boost-weak),armor:e.armor+boost-weak,speed:e.speed+boost-weak};
}
export function equipmentHealth(s:State,item:typeof items[number]){
 const nextStats=stats({...s,gear:{...s.gear,[item.slot]:item.id}});
 const maxHp=Math.max(s.rules>=17?0:1,16+nextStats.health);
 const rawHp=s.hp+maxHp-s.maxHp;
 const hp=Math.max(0,Math.min(maxHp,rawHp));
 return {hp,maxHp,rawHp,lethal:hp===0,delta:maxHp-s.maxHp};
}
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n));
export function parryChance(defense:number,attack:number,piercing:number){if(defense<attack)return 0;if(!piercing)return 100;const x=defense-attack;return x>=20?80:x>=10?60:x>=8?50:x>=6?40:x>=4?30:x>=2?25:20}
export function curseChance(p:Stats){return clamp(ruleProfile.curseBase+p.clarity*ruleProfile.cursePerClarity,ruleProfile.curseCap)}
export function potionAmount(p:Stats,base=5){return base+Math.max(0,Math.floor(p.clarity/2.5))}
export function potionFor(s:State,c:Card,p=stats(s)){return potionAmount(p,c.potionSize??5)*(hasModifier(s,'strong-brews')?2:1)}
// A target-independent potion effect: callers supply a resolved resistance decision.
export type PotionTarget={id:string;hp:number;maxHp:number;poison:number};
export type PotionEffect={hp:number;poison:number;outcomes:OutcomeEvent[]};
export function potionEffect(target:PotionTarget,source:string,kind:'normal'|'cursed',healAmount:number,resisted=false):PotionEffect{
 const outcomes:OutcomeEvent[]=[];
 if(target.poison)outcomes.push({type:'status',source,target:target.id,kind:'poison',before:target.poison,after:0});
 if(kind==='cursed'&&resisted)outcomes.push({type:'reaction',source,target:target.id,kind:'curse-resist'});
 let hp=target.hp;
 if(target.hp>0){
  if(kind==='normal'||resisted){
   hp=Math.min(target.maxHp,target.hp+Math.max(0,healAmount));
   outcomes.push({type:'heal',source,target:target.id,amount:hp-target.hp,hpBefore:target.hp,hpAfter:hp});
  }else{
   hp=Math.max(1,target.hp-3);
   outcomes.push({type:'damage',source,target:target.id,kind:'curse',amount:3,mitigated:3-(target.hp-hp),hpBefore:target.hp,hpAfter:hp,credit:source});
  }
 }
 return {hp,poison:0,outcomes};
}
function random(s:State){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function choose<T>(s:State,a:T[]):T{return a[Math.floor(random(s)*a.length)]!}
function generate(s:State){if(s.campaign){generateCampaign(s);return}let n=0;const card=(kind:Card['kind'],ref?:string,hp?:number):Card=>({id:s.room+'-'+n++,kind,ref,hp});const foe=(id:string)=>card('enemy',id,enemyById.get(id)!.hp);
 const catalogue=availableItems(s.rules,s.config?.unlocks);
 const slot:Slot[]=['weapon','armor','charm','boots'];
 const gear=(sl:Slot)=>card('gear',choose(s,catalogue.filter(i=>i.slot===sl&&(s.rules>=8?rarityOf(i)==='common':!i.rarity))).id);
 s.ring=s.room===3?[gear('weapon'),foe('warden'),card('heal'),gear('armor'),card('exit')]:[gear(slot[s.room]),foe(choose(s,enemies.slice(0,Math.min(5,3+s.room))).id),card('heal'),gear(slot[s.room+1]),foe(choose(s,enemies.slice(0,5)).id),card('hazard'),card('exit')];
 if(s.room>0&&s.room<3){const extra:Slot[]=['head','hands','legs','offhand','mask','necklace'];const reward=gear(extra[Math.floor(random(s)*extra.length)]);reward.options=[reward.ref!,s.room===1?'tome':'sigil',items.find(i=>i.slot===extra[(extra.indexOf(itemById.get(reward.ref)!.slot)+1)%extra.length])!.id];s.ring.splice(s.ring.length-1,0,reward)}
 if(s.room===1)s.ring.splice(5,0,card('curse'));
 if(s.room===2){const merchant=card('gear');merchant.shop=true;const pool=catalogue.filter(i=>i.rarity);merchant.options=[];while(merchant.options.length<3){const n=Math.floor(random(s)*pool.length);merchant.options.push(pool.splice(n,1)[0].id)}merchant.ref=merchant.options[0];s.ring.splice(5,0,merchant)}
 if(s.region==='sanctuary'){
  s.ring=[card('heal'),card('shrine','attack'),card('shrine','armor'),card('shrine','clarity'),card('exit','trial'),card('exit')];
 }else if(s.region==='trial'){
  const reward=card('gear','bloodsteel');reward.options=['bloodsteel','hollowheart','moonward'];
  s.ring=[foe('thorn'),foe('leech'),card('heal'),foe('lancer'),reward,card('heal'),card('exit')];
 }else if(s.room<2){const gate=card('exit',s.room===0?'sanctuary':'trial');s.ring.splice(s.ring.findIndex(c=>c.kind==='hazard'),1,gate)}
 if(s.rules>=8){
  for(const c of s.ring.filter(c=>c.options)){
   if(c.shop){c.options=catalogue.filter(i=>rarityOf(i)!=='common').map(i=>i.id);c.ref=c.options[0]}
   else{const rarity=s.region==='trial'?'epic':s.room===1?'common':'rare';c.options=catalogue.filter(i=>rarityOf(i)===rarity).map(i=>i.id);c.ref=c.options[0]}
  }
  if(s.region==='normal'&&(s.room===1||s.room===2)){
   // Dedicated active relics are discoverable independently of the large treasure pool.
   s.ring.splice(s.rules>=9?1:s.ring.length-1,0,card('gear',s.room===1?'tome':'sigil'));
  }
  if(s.room===2&&s.region==='normal'){const chest=card('gear','last-oath');chest.options=catalogue.filter(i=>rarityOf(i)==='legendary').map(i=>i.id);s.ring.splice(s.ring.length-1,0,chest)}
 }
 if(s.rules>=9&&s.region==='normal'&&s.room<3){
  const shrine=card('shrine');shrine.statChoice=(['standard','compromise','specialist'] as const)[s.room];
  s.ring.splice(1,0,shrine);
 }
 if(s.rules>=11&&s.region==='normal'&&s.room<3){
  const e=choose(s,s.rules>=12?[...dynamicEnemies,...advancedEnemies]:dynamicEnemies);
  s.ring.splice(Math.min(4,s.ring.length-1),0,foe(e.id));
 }
 s.gap=0;
}
export function start(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30=6,config:RunConfig=defaultConfig):State{const s:State={version:2,rules,content:rules===30?26:rules===29?25:rules===28?24:rules===27?23:rules===26?22:rules===25?21:rules===24?20:rules===23?19:rules===22?18:rules===21?17:rules===20?16:rules===19?15:rules===18?14:rules===17?referenceContentVersion:rules===16?challengeContentVersion:rules===15?modeContentVersion:rules===14?enrichedCampaignContentVersion:rules===13?campaignContentVersion:rules===12?advancedContentVersion:rules===11?dynamicContentVersion:rules>=8?expandedContentVersion:contentVersion,seed:seed>>>0,rng:seed>>>0,room:0,region:"normal",route:["normal"],boons:{attack:0,armor:0,clarity:0},turn:0,hp:16,maxHp:16,souls:0,spellReady:0,poison:0,shield:0,gear:{light:"emberlight"},ring:[],gap:0,status:'playing',log:[],message:'The gate opens.'};if(rules>=9){s.permanent={};s.spellCharge=0}if(rules>=13)s.campaign=createCampaign();if(rules>=15){s.config=normalizeConfig(config,rules);if(s.config.mode==='daily'&&s.seed!==dailySeed(s.config.date!))throw Error('Daily seed mismatch');s.gear.light=s.config.light;s.maxHp=Math.max(1,16+stats(s).health);s.hp=s.maxHp;s.shield=stats(s).shield}generate(s);return s}
export function neighbors(s:State):Card[]{const n=s.ring.length;return n?[s.ring[(s.gap+n-1)%n],s.ring[s.gap%n]].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i):[]}
export function rewardInfo(s:State,c:Card){
 const kind=c.shop?'shop':s.rules>=10&&!c.options?'stray':(c.freeReward||s.region==='trial')?'corpse':'treasure';
 const rarity:RewardRarity=c.rewardRarity??(kind==='stray'?rarityOf(itemById.get(c.ref)!):c.shop?'rare':s.rules>=8&&c.options?.every(id=>rarityOf(itemById.get(id)!)==='legendary')?'legendary':s.region==='trial'?'epic':s.rules>=8&&s.room===2?'rare':'common');
 return {kind:kind as 'shop'|'corpse'|'treasure'|'stray',rarity,opening:kind==='treasure'?economyForRules(s.rules,s.config?.difficulty,s.config?.mode)[rarity].opening:0};
}
// Inspecting a reward never changes RNG, turn, or the pending session.
export function rewardAvailability(s:State,c:Card){
 const info=rewardInfo(s,c),adjacent=neighbors(s).some(x=>x.id===c.id);
 const shortage=Math.max(0,info.opening-s.souls);
 const pending=!!pendingReward(s),resume=pending&&s.reward?.source===c.id;
 const available=!pending&&rewardPool(s,c).length>0&&!s.openedRewards?.some(x=>x.source===c.id);
 const reason=resume?'Resume existing reward':pending?'Finish or abandon the current reward first':!adjacent?'Move next to the treasure to open it':shortage?'Requires '+info.opening+' souls — you have '+s.souls+' (need '+shortage+' more)':!available?'No new relics available':'';
 return {...info,adjacent,shortage,canOpen:adjacent&&!shortage&&available,reason};
}
export const isRewardCard=(s:State,c:Card)=>c.kind==='gear'&&(!!c.options||s.rules>=10);
const pendingReward=(s:State)=>s.rules>=7&&s.reward&&!s.reward.closed?s.reward:undefined;
function rewardPool(s:State,c:Card,reroll=false){
 const catalogue=availableItems(s.rules,s.config?.unlocks);
 const pool=reroll&&c.starterWeapon?[]:reroll?catalogue.filter(i=>s.rules>=8&&!c.shop?rarityOf(i)===rewardInfo(s,c).rarity:!c.shop||i.rarity).map(i=>i.id):(c.options??(s.rules>=10&&c.kind==='gear'&&c.ref?[c.ref]:[]));
 return pool.filter(id=>{const i=itemById.get(id);return i&&s.gear[i.slot]!==id&&!(hasModifier(s,'committed')&&s.gear[i.slot])&&!(hasModifier(s,'berserker')&&['spellbook','scroll'].includes(i.slot))});
}
export function legal(s:State):Command[]{
 if(s.status!=='playing')return [];
 const session=pendingReward(s);
 if(session){
  const base={id:session.source,session:session.id,revision:session.revision};
  const c=s.ring.find(x=>x.id===session.source);
  if(!c)return [];
  return [...session.offers.filter(o=>!session.consumed.includes(o.id)&&o.price<=s.souls).map(o=>({...base,action:'reward-choose' as const,offer:o.id,item:o.item})),
   ...(!hasModifier(s,'sealed')&&!hasModifier(s,'one-choice')&&session.kind!=='shop'&&session.kind!=='stray'&&s.souls>=rerollCost(session,economyForRules(s.rules,s.config?.difficulty,s.config?.mode))&&rewardPool(s,c,true).some(i=>!session.offers.some(o=>o.item===i))?[{...base,action:'reward-reroll' as const}]:[]),{...base,action:'reward-abandon'}];
 }
 // Rules 6 has no reward transformation; avoid rebuilding its complete command list.
 if(s.rules<7)return legacyLegal(s);
 return legacyLegal(s).flatMap(c=>{
  if(s.rules>=9&&s.ring.find(x=>x.id===c.id)?.statChoice&&c.action==='take')return progressionChoices(s,s.ring.find(x=>x.id===c.id)!.statChoice!,s.ring.find(x=>x.id===c.id)!.statOptions,s.ring.find(x=>x.id===c.id)!.statAmount).map(choice=>({id:c.id,action:'stat-choose' as const,item:choice.id}));
  const card=s.ring.find(x=>x.id===c.id);
  if(s.rules>=18&&card?.ref==='wish'&&c.action==='take'&&s.souls<10)return [];if(!card||!isRewardCard(s,card))return [c];
  if(c.action==='pass'||c.action==='decline')return [c];
  return [];
 }).concat(s.rules>=7?neighbors(s).filter(c=>isRewardCard(s,c)&&!s.openedRewards?.some(x=>x.source===c.id)&&s.souls>=rewardInfo(s,c).opening&&rewardPool(s,c).length>0).map(c=>({id:c.id,action:'reward-open' as const})):[]);
}
function legacyLegal(s:State):Command[]{if(s.status!=='playing')return [];return neighbors(s).flatMap(c=>{const actions:Command['action'][]=c.kind==='enemy'?(isNeutral(s,c)?['take','pass']:s.rules>=11&&enemyById.get(c.ref)?.behavior==='blocker'&&!(s.rules>=18&&(c.awaken??0)>0)?['attack']:['attack','pass']):c.kind==='gear'?['equip','decline','pass']:c.kind==='exit'?((s.campaign?(campaignExitLocked(s)||s.rules>=17&&c.ref==='dusk'&&s.ring.some(x=>x.ref==='pillar')):(s.room===3||s.region==='trial')&&s.ring.some(x=>x.kind==='enemy'&&!isNeutral(s,x)))?['pass']:['exit','pass']):['take','pass'];if(c.options){const choices:Command[]=c.options.filter(item=>!c.shop||s.souls>=itemPrice(itemById.get(item)!)).map(item=>({id:c.id,action:'equip',item}));return [...choices,{id:c.id,action:'decline'},{id:c.id,action:'pass'},...(!c.shop&&s.souls>=4?[{id:c.id,action:'reroll' as const}]:[])]}return actions.map(action=>({id:c.id,action}))})}
export const spellRecharge=3;
export const bookCharge=(s:State)=>activeEffect(s.gear.spellbook,s.rules)?.charge??spellRecharge;
export function enemyIntents(s:State):EnemyIntent[]{return s.rules>=11&&s.status==='playing'?s.ring.flatMap(c=>{const intent=nextEnemyIntent(s,c,s.turn+1);return intent?[intent]:[]}):[]}
export function artifactActions(s:State):Command[]{
 if(s.status!=='playing'||pendingReward(s))return [];
 const out:Command[]=[];
 if(s.rules>=19){
  for(const slot of ['spellbook','scroll'] as const){const effect=activeEffect(s.gear[slot],s.rules);if(!effect||slot==='spellbook'&&(s.spellCharge??0)<effect.charge)continue;const targets=effect.target==='player'?['player']:neighbors(s).filter(c=>c.kind==='enemy'&&!isNeutral(s,c)).map(c=>c.id);for(const target of targets)out.push({id:slot,action:slot==='spellbook'?'cast':'read',target,atTurn:s.turn});}
 }else if(s.rules>=9){
  if(s.gear.spellbook==='tome'&&(s.spellCharge??0)>=spellRecharge)for(const c of neighbors(s).filter(c=>c.kind==='enemy'&&!isNeutral(s,c)))out.push({id:'spellbook',action:'cast',target:c.id,atTurn:s.turn});
  if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read',target:'player',atTurn:s.turn});
 }else{
  if(s.gear.spellbook==='tome'&&s.turn>=s.spellReady&&neighbors(s).some(c=>c.kind==='enemy'))out.push({id:'spellbook',action:'cast'});
  if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read'});
 }
 return out;
}
function sameCommand(a:Command,b:Command){return a.id===b.id&&a.action===b.action&&a.item===b.item&&a.session===b.session&&a.revision===b.revision&&a.offer===b.offer&&a.target===b.target&&a.atTurn===b.atTurn}
export function label(c:Card){if(c.breed&&!c.elite)return breed(c)!.name;if(c.ref==='bloodwell')return 'Bloodwell';if(c.ref==='wish')return 'Wishing Cistern';if(c.ref==='sacrifice')return 'Ash Offering';if(c.kind==='exit'&&c.ref&&!['sanctuary','trial'].includes(c.ref))return gateText(c.ref);if(c.bossAnchor)return 'Soul Anchor';if(c.elite)return eliteTitles[c.elite];if(c.ref==='shuffle'&&c.kind==='shrine')return 'Whorl Prism';if(c.ref==='grave'&&c.kind==='hazard')return 'Buried Offering';if(c.ref==='pillar'&&c.kind==='shrine')return 'Veil Pillar';if(c.statChoice)return c.statChoice==='standard'?'Altar of Growth':c.statChoice==='compromise'?'Altar of Bargains':'Altar of Devotion';if(c.kind==='exit'&&c.ref==='sanctuary')return 'Sanctuary Gate';if(c.kind==='exit'&&c.ref==='trial')return 'Crucible Gate';if(c.kind==='shrine')return c.ref==='attack'?'Shrine of Might':c.ref==='armor'?'Shrine of Stone':'Shrine of Insight';if(c.shop)return 'Wandering Merchant';if(c.starterWeapon)return 'Weapon Cache';if(c.options)return 'Relic Cache';if(c.kind==='curse')return 'Cursed Chalice';return c.kind==='enemy'?enemyById.get(c.ref)!.name:c.kind==='gear'?itemById.get(c.ref)!.name:c.kind==='heal'?(c.potionSize===10?'Large Restorative Flask':c.potionSize===3?'Small Restorative Flask':'Restorative Flask'):c.kind==='hazard'?'Razor Bloom':'Descending Gate'}
export function symbol(c:Card){return c.kind==='enemy'?enemyById.get(c.ref)!.symbol:c.kind==='gear'?'⚔':c.kind==='shrine'?'✧':c.kind==='curse'?'☽':c.kind==='heal'?'✚':c.kind==='hazard'?'✷':'◈'}
function remove(s:State,id:string){const i=s.ring.findIndex(c=>c.id===id);if(i<0)return;s.ring.splice(i,1);if(i<s.gap)s.gap--;s.gap=s.ring.length?s.gap%s.ring.length:0}
function pass(s:State,i:number){const n=s.ring.length;s.gap=i===s.gap?(s.gap+1)%n:(s.gap+n-1)%n}
function resolve(state:State,cmd:Command,decide?:(chance:number)=>boolean,internal?:{keepCard:boolean}):{state:State;events:string[];outcomes:OutcomeEvent[];accepted:boolean;rewardOutcomes?:RewardOutcome[];rolls?:ChanceRoll[];reason?:string}{
 if(!decide&&!internal&&![...legal(state),...artifactActions(state)].some(c=>sameCommand(c,cmd)))return {state,events:['Illegal action'],outcomes:[],accepted:false,reason:'This action is no longer available.'};
 const s:State={...state,boons:{...state.boons},gear:{...state.gear},route:[...state.route],ring:state.ring.map(c=>({...c,...(c.options?{options:[...c.options]}:{})})),log:decide?state.log:[...state.log,{...cmd}]};const events:string[]=[],outcomes:OutcomeEvent[]=[],i=s.ring.findIndex(c=>c.id===cmd.id),c=s.ring[i],p=stats(s);const free=s.rules>=17&&(cmd.action==='cast'||cmd.action==='read');if(!free)s.turn++;
 const rolls:ChanceRoll[]=[];
 const roll=(chance:number,kind:ChanceRoll['kind'],source:string,target:string)=>{
  if(decide)return decide(chance);
  const value=random(s)*100,success=value<chance;
  if(s.rules>=16)rolls.push({kind,source,target,chance,value,success});
  return success;
 };
 const lethal=new Map<string,{source:string;credit:string}>();
 let intimidated:string|undefined;
 const phaseTransitions=new Set<string>();
 const damage=(source:string,target:Card|'player',kind:DamageKind,amount:number,credit=source,critical=false)=>{
  const isPlayer=target==='player',id=isPlayer?'player':target.id,before=isPlayer?s.hp:target.hp!;
  if(!isPlayer&&s.rules>=17&&target.ref==='dusk-oracle'&&kind==='explosion'&&(target.bossStage??1)<2&&!target.bossStun){target.bossStun=5;events.push('Oracle stunned by explosion for five turns');outcomes.push({type:'status',source,target:id,kind:'intimidate',before:0,after:5})}
  const reduction=s.rules>=19&&isPlayer&&kind==='explosion'&&equipped(s,'ember-shell')?Math.min(4,amount):legendaryEnabled(s)&&isPlayer&&kind==='ranged'&&equipped(s,'sundown-mail')?Math.min(2,amount):0;const shield=isPlayer&&kind!=='curse'?Math.min(s.shield,amount-reduction):0;
  if(shield)s.shield-=shield;
  let after=Math.max(kind==='curse'&&before>0?1:0,before-Math.max(0,amount-shield-reduction));
  if(!isPlayer&&s.rules>=28&&target.ref==='dusk-oracle'&&s.campaign?.visit.type==='dusk'&&before>0){
   const half=Math.max(1,Math.floor(effectiveEnemy(s,enemyById.get(target.ref)!).hp/2));
   if((target.bossStage??1)<2&&after<=half){
    target.bossStage=2;target.bossCharge=0;delete target.bossMarks;phaseTransitions.add(id);
    events.push('Oracle enters the second phase · excess damage absorbed');
    outcomes.push({type:'boss-phase',source:id,target:id,stage:2,charge:0});
   }
   if(phaseTransitions.has(id))after=Math.max(after,Math.min(before,half));
  }
  if(isPlayer)s.hp=after;else target.hp=after;
  if(before>0&&after===0)lethal.set(id,{source,credit});
  outcomes.push({type:'damage',source,target:id,kind,amount,mitigated:amount-(before-after),hpBefore:before,hpAfter:after,credit,...(critical?{critical:true}:{})});
  if(isPlayer&&amount)events.push('Damage '+(before-after)+(shield?' (shield '+shield+')':'')+' · '+kind);
  return before-after;
 };
 const heal=(source:string,target:Card|'player',amount:number)=>{const before=target==='player'?s.hp:target.hp!;const max=target==='player'?s.maxHp:creatureStats(s,target).hp;const after=Math.min(max,before+amount);if(target==='player')s.hp=after;else target.hp=after;outcomes.push({type:'heal',source,target:target==='player'?'player':target.id,amount:after-before,hpBefore:before,hpAfter:after});return after-before};
 const poison=(source:string,target:Card|'player',after:number)=>{const before=target==='player'?s.poison:target.poison??0;if(target==='player'){if(s.rules>=19&&equipped(s,'brine-flask')&&after>before)after=Math.max(before,after-1);s.poison=after;if(after)s.poisonSource=source;else delete s.poisonSource}else{target.poison=after;if(after)target.poisonSource=source;else delete target.poisonSource}if(before!==after)outcomes.push({type:'status',source,target:target==='player'?'player':target.id,kind:'poison',before,after})};
 const drink=(source:string,target:Card|'player',kind:'normal'|'cursed',amount:number,resisted=false)=>{
  const player=target==='player';
  const effect=potionEffect(player?{id:'player',hp:s.hp,maxHp:s.maxHp,poison:s.poison}:{id:target.id,hp:target.hp!,maxHp:creatureStats(s,target).hp,poison:target.poison??0},source,kind,amount,resisted);
  if(player){s.hp=effect.hp;s.poison=0;delete s.poisonSource}else{target.hp=effect.hp;target.poison=0;delete target.poisonSource}
  outcomes.push(...effect.outcomes);
  return effect;
 };
 const react=(source:string,target:string,kind:Extract<OutcomeEvent,{type:'reaction'}>['kind'])=>outcomes.push({type:'reaction',source,target,kind});
 const ensnare=(source:string,target:Card,amount:number)=>{
  if(s.rules<17||target.hp!<=0)return;
  const before=target.ensnared??0;target.ensnared=Math.max(before,amount);
  outcomes.push({type:'status',source,target:target.id,kind:'ensnare',before,after:target.ensnared});
 };
 const petrify=(source:string,target:Card,amount:number)=>{
  if(s.rules<17||target.hp!<=0)return;
  const before=target.petrify??0;target.petrify=before+amount;
  outcomes.push({type:'status',source,target:target.id,kind:'petrify',before,after:target.petrify});
  if(target.petrify>=target.hp!){damage(source,target,'soul',target.hp!,'player');return}
  const max=creatureStats(s,target).hp;
  if(target.hp!>max)damage(source,target,'soul',target.hp!-max,'player');
 };
 const knockback=(target:Card)=>{
  const n=s.ring.length;if(n<3)return;
  const from=s.ring.indexOf(target),offset=(from-s.gap+n)%n;
  if(offset!==0&&offset!==n-1)return;
  const to=(from+(offset===0?1:n-1))%n;
  const other=s.ring[to];if(other.kind==='exit'||other.shop)return;
  [s.ring[from],s.ring[to]]=[s.ring[to],s.ring[from]];
  outcomes.push({type:'movement',source:'player',target:target.id,from,to});
  events.push(label(target)+' knocked back');
 };
 const singleStrike=(e:typeof enemies[number],target:Card)=>{
  if(s.rules>=18&&(target.awaken??0)>0)return;
  if(s.rules>=20&&phaseShielded(s,target,s.turn))return;
  if(target.frozen||s.rules>=17&&(target.bossAnchor||target.bossStun||intimidated===target.id||target.elite==='farshot'||e.behavior==='ranged'))return;
  if(roll(p.dodge,'dodge',target.id,'player')){events.push('Dodged '+e.name);react(target.id,'player','dodge');if(s.rules>=17&&equipped(s,'moth-wraps')&&(s.gear.spellbook==='tome'||s.rules>=19&&activeEffect(s.gear.spellbook,s.rules)))s.spellCharge=Math.min(bookCharge(s),(s.spellCharge??0)+1);if(s.rules>=19&&equipped(s,'veil-of-stars'))s.guaranteedStealth=true;return}
  const piercing=enemyPiercing(e,s.turn),attack=s.rules>=17&&target.ensnared?Math.floor(e.attack/2):e.attack,physical=Math.max(0,attack-p.armor),parried=piercing>0&&roll(parryChance(p.armor,attack,piercing),'parry',target.id,'player');
  if(parried){events.push('Parried piercing');react(target.id,'player','parry');if(s.rules>=19&&equipped(s,'sun-disc')){const before=s.shield;s.shield+=Math.max(0,Math.min(2,4-before));if(s.shield!==before)outcomes.push({type:'status',source:'sun-disc',target:'player',kind:'shield',before,after:s.shield})}}
  const beforeHp=s.hp;damage(target.id,'player','physical',physical);if(piercing&&!parried)damage(target.id,'player','piercing',piercing);
  if(e.drain&&s.hp<beforeHp){const healed=heal(target.id,target,Math.min(e.drain,beforeHp-s.hp));if(healed>0)events.push(e.name+' drained '+healed+' HP')}
  if(e.poison&&s.hp>0)poison(target.id,'player',s.poison+e.poison);if(s.rules>=19&&s.hp>0&&s.hp<beforeHp){if(equipped(s,'bone-carapace'))heal('bone-carapace','player',1);if(equipped(s,'venom-aegis')&&target.hp!>0){poison('venom-aegis',target,(target.poison??0)+3);target.poisonSource='player'}}
 };
 const strike=(e:typeof enemies[number],target:Card)=>{
  singleStrike(e,target);
  if(s.rules>=12&&(e.behavior==='multi-hit'||s.rules>=14&&e.behavior==='dusk-boss'&&bossHalf(s,target,enemyById.get(target.ref)!))&&s.hp>0&&!target.frozen)singleStrike(e,target);
 };
 // Effects are declarative, ordered by item ID, and never recursively dispatch
 // another trigger. Read only currently equipped items; older profiles ignore metadata.
 const trigger=(kind:'hit'|'kill',target?:Card)=>{
  if(s.rules<9||s.hp<=0)return;
  for(const id of Object.values(s.gear).filter(Boolean).sort()){
   const item=itemById.get(id);
   for(const effect of item?.effects??[]){
    if(effect.trigger!==kind)continue;
    if(effect.kind==='poison'&&target&&target.hp!>0){poison(id,target,(target.poison??0)+effect.amount);target.poisonSource='player';events.push(item!.name+': poison +'+effect.amount)}
    if(effect.kind==='freeze'&&s.rules>=12){
     const foe=neighbors(s).find(c=>c.kind==='enemy'&&!isNeutral(s,c)&&c.hp!>0);
     if(foe&&s.rules>=18&&foe.breed==='glacier'){foe.eliteBoost=(foe.eliteBoost??0)+5;events.push('Glacial Revenant grows stronger instead of freezing')}else if(foe){const before=foe.freezeTurns??(foe.frozen?1:0);foe.frozen=true;foe.freezeTurns=Math.max(before,effect.amount);outcomes.push({type:'status',source:id,target:foe.id,kind:'freeze',before,after:foe.freezeTurns});events.push(item!.name+' freezes '+label(foe))}
    }
    if(effect.kind==='heal')heal(id,'player',effect.amount);
    if(effect.kind==='cleanse'&&s.poison)poison(id,'player',0);
    if(effect.kind==='shield'){
     const before=s.shield;s.shield+=Math.min(effect.amount,Math.max(0,stats(s).shield-before));
     if(s.shield!==before)outcomes.push({type:'status',source:id,target:'player',kind:'shield',before,after:s.shield});
    }
   }
  }
 };
 const spawn=(source:Card,ref:string,index:number,suffix:string)=>{
  if(s.ring.length>=(s.rules>=18?24:16))return;
  const id=source.id+':'+suffix;
  if(s.ring.some(c=>c.id===id))return;
  const at=Math.max(0,Math.min(index,s.ring.length));
  if(at<s.gap)s.gap++;
  s.ring.splice(at,0,{id,kind:'enemy',ref,hp:effectiveEnemy(s,enemyById.get(ref)!).hp,spawned:true});
  outcomes.push({type:'spawn',source:source.id,target:id,ref});events.push(label(source)+' spawns '+enemyById.get(ref)!.name);
 };
 // Resolve one death at a time in ring order. Capture adjacency before removal.
 const deaths=()=>{while(true){const dead=s.ring.find(x=>x.kind==='enemy'&&x.hp!<=0);if(!dead)break;const e=s.rules>=18?creatureStats(s,dead):effectiveEnemy(s,enemyById.get(dead.ref)!);const idx=s.ring.indexOf(dead);const adjacent=[s.ring[(idx+s.ring.length-1)%s.ring.length],s.ring[(idx+1)%s.ring.length]];const nearPlayer=neighbors(s).some(x=>x.id===dead.id);const cause=lethal.get(dead.id)??{source:'environment',credit:'environment'};remove(s,dead.id);if(s.rules>=17&&dead.bossAnchor){const boss=s.ring.find(x=>x.ref==='dusk-oracle'&&x.hp!>0);if(boss&&!boss.bossStun){boss.bossStun=5;if(s.rules>=28){boss.bossCharge=0;delete boss.bossMarks;}events.push('Soul Anchor destroyed · Oracle stunned for five turns');outcomes.push({type:'status',source:dead.id,target:boss.id,kind:'intimidate',before:0,after:5})}}
 let reward=(s.rules>=11&&s.rules<17&&cause.credit==='self-detonation'||s.rules>=12&&(dead.spawned||isNeutral(s,dead)||dead.bossAnchor))?0:Math.max(1,Math.round((s.rules>=8?(s.rules>=18&&breed(dead)?breed(dead)!.souls:soulYields[e.id]??dynamicSoulYields[e.id]):e.hp)*(1+Math.max(0,p.clarity)*.035)*(hasModifier(s,'relentless')?.5:1)));if(s.rules>=19&&reward>0&&cause.credit==='player')reward+=(equipped(s,'ashen-sun')?2:0)+(equipped(s,'ember-token')?1:0);s.souls+=reward;outcomes.push({type:'death',source:cause.source,target:dead.id,credit:cause.credit,reward});events.push(e.name+' falls','+'+reward+' souls');if(cause.credit==='player'&&!(s.rules>=12&&(dead.spawned||isNeutral(s,dead)||dead.bossAnchor)))trigger('kill');
 if(s.rules>=19&&s.hp>0&&reward>0&&cause.credit==='player'&&equipped(s,'spore-weave'))for(const foe of neighbors(s).filter(c=>c.kind==='enemy'&&c.hp!>0)){poison('spore-weave',foe,(foe.poison??0)+2);foe.poisonSource='player'}
 if(s.rules>=17&&cause.credit==='player'&&s.hp>0&&!dead.bossAnchor&&!isNeutral(s,dead)){
  if(hasModifier(s,'bloodlust'))heal('bloodlust','player',s.maxHp-s.hp);
  if(hasModifier(s,'power-bounty')){let lo=0,hi:number=primaryStats.length;while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(roll((mid-lo)/(hi-lo)*100,'stat-selection','power-bounty','player'))hi=mid;else lo=mid}const key=primaryStats[lo];s.permanent={...s.permanent,[key]:(s.permanent?.[key]??0)+1};if(key==='health'){s.maxHp++;s.hp++}events.push('Power bounty: +1 '+key)}
 }
 if(s.rules>=18&&!dead.frozen){
 if(breed(dead)?.poisonBurst){const amount=breed(dead)!.poisonBurst!;if(nearPlayer&&s.hp>0)poison(dead.id,'player',s.poison+amount);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy'&&x.hp!>0)poison(dead.id,x,(x.poison??0)+amount);events.push('Poison cloud')}
 if(dead.breed==='scavenger'){const cards:Card[]=[{id:dead.id+':flask',kind:'heal',potionSize:3},{id:dead.id+':stat',kind:'shrine',statChoice:'standard',statOptions:['attack','armor','speed'],statAmount:1}];const at=Math.min(idx,s.ring.length);if(at<s.gap)s.gap+=cards.length;s.ring.splice(at,0,...cards);events.push('Scavenger drops supplies')}
 }
 if(s.rules>=12&&e.behavior==='split'&&!dead.frozen){spawn(dead,'husk',idx,'split-a');spawn(dead,'wisp',idx+1,'split-b')}const blast=(e.blast||hasModifier(s,'demolitions')&&s.rules>=17?e.blast||4:0)*(hasModifier(s,'high-explosives')?2:1);if(blast&&!dead.frozen&&!dead.bossAnchor){events.push('Explosion');if(nearPlayer)damage(dead.id,'player','explosion',blast,cause.credit);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy'&&x.hp!>0)damage(dead.id,x,'explosion',blast,cause.credit==='self-detonation'?'environment':cause.credit)}}};
 let pendingExit=false;
 if(s.rules>=19&&(cmd.action==='cast'||cmd.action==='read')){
  const slot=cmd.action==='cast'?'spellbook':'scroll',id=s.gear[slot]!,effect=activeEffect(id,s.rules)!;
  if(slot==='spellbook')s.spellCharge=0;else delete s.gear.scroll;
  const target=s.ring.find(c=>c.id===cmd.target);
  if(effect.effect==='ember'&&target)damage(id,target,'soul',5,'player');
  if(effect.effect==='mend'){heal(id,'player',slot==='scroll'?8:4);poison(id,'player',0);}
  if(effect.effect==='ward'){const before=s.shield;s.shield+=4;outcomes.push({type:'status',source:id,target:'player',kind:'shield',before,after:s.shield});poison(id,'player',0);}
  if(effect.effect==='freeze'&&target){if(target.breed==='glacier'){target.eliteBoost=(target.eliteBoost??0)+5;events.push('Glacial Revenant grows stronger')}else{target.frozen=true;target.freezeTurns=1;outcomes.push({type:'status',source:id,target:target.id,kind:'freeze',before:0,after:1});}}
  if(effect.effect==='venom'&&target){poison(id,target,(target.poison??0)+5);target.poisonSource='player'}
  if(effect.effect==='shatter'&&target){const i=s.ring.indexOf(target),n=s.ring.length;damage(id,target,'soul',12,'player');for(const c of new Set([s.ring[(i+n-1)%n],s.ring[(i+1)%n]]))if(c!==target&&c.kind==='enemy'&&c.hp!>0)damage(id,c,'soul',4,'player');}
  if(effect.effect==='veil'||slot==='spellbook'&&equipped(s,'quiet-idol'))s.guaranteedStealth=true;
  if(equipped(s,'soul-chime'))s.souls+=2;
  if(equipped(s,'echo-vessel'))heal('echo-vessel','player',2);
  if(equipped(s,'crown-of-cinders'))for(const c of neighbors(s).filter(c=>c.kind==='enemy'&&c.hp!>0&&!isNeutral(s,c)))damage('crown-of-cinders',c,'soul',4,'player');
  events.push(itemById.get(id)!.name+': '+effect.description);deaths();
 }else if(cmd.action==='cast'){if(s.rules>=17&&equipped(s,'quiet-idol'))s.guaranteedStealth=true;if(s.rules>=9)s.spellCharge=0;else s.spellReady=s.turn+3;for(const foe of neighbors(s).filter(x=>x.kind==='enemy'&&(s.rules<9||x.id===cmd.target))){const amount=s.rules>=9?5:3;damage('spellbook',foe,'piercing',amount,'player');events.push('Embers hit '+label(foe)+' for '+amount)}deaths()}
 else if(cmd.action==='read'){delete s.gear.scroll;outcomes.push({type:'status',source:'scroll',target:'player',kind:'shield',before:s.shield,after:s.shield+4});s.shield+=4;poison('scroll','player',0);events.push('Ward Sigil: +4 shield, poison cleansed')}
 else if(cmd.action==='reroll'){s.souls-=4;if(!decide){const pool=legacyItems.filter(i=>!c.options!.includes(i.id)&&s.gear[i.slot]!==i.id);c.options=[];while(c.options.length<3&&pool.length){const index=Math.floor(random(s)*pool.length);c.options.push(pool.splice(index,1)[0].id)}c.ref=c.options[0];}events.push('Cache rerolled for 4 souls')}
 else if(isNeutral(s,c)){
  if(cmd.action==='pass'){pass(s,i);events.push('Passed peacefully')}
  else{drink(c.id,'player','normal',3);remove(s,c.id);events.push('Pilgrim offered a blessing')}
 }
 else if(c.kind==='enemy'){const e=creatureStats(s,c);
 if(cmd.action==='pass'){if(c.frozen||s.rules>=20&&phaseShielded(s,c,s.turn)||roll(s.rules>=17&&s.guaranteedStealth?100:p.stealth,'stealth','player',c.id)){if(s.rules>=17){delete s.guaranteedStealth;if(equipped(s,'moth-mask'))ensnare('moth-mask',c,2);if(s.rules>=19){if(equipped(s,'grave-striders'))s.souls++;if(equipped(s,'bloodstep'))heal('bloodstep','player',2);if(legendaryEnabled(s)&&equipped(s,'eclipse-lamp')&&s.poison)poison('eclipse-lamp','player',Math.max(0,s.poison-2));if(equipped(s,'quiet-bell')&&activeEffect(s.gear.spellbook,s.rules))s.spellCharge=Math.min(bookCharge(s),(s.spellCharge??0)+1)}}events.push('Sneaked past '+e.name);react('player',c.id,'stealth')}else strike(e,c);pass(s,i)}
 else {const deal=(n:number,critical:boolean)=>damage('player',c,'physical',n,'player',critical);const hit=()=>{if(s.rules>=20&&phaseShielded(s,c,s.turn)){damage('player',c,'physical',0,'player');events.push(label(c)+' is phase-shielded');return}if(s.rules>=9&&(s.gear.spellbook==='tome'||s.rules>=19&&activeEffect(s.gear.spellbook,s.rules)))s.spellCharge=Math.min(bookCharge(s),(s.spellCharge??0)+1);const raw=p.attack-enemyDefense(s,c);const first=s.rules>=17&&equipped(s,'quickstep')&&s.firstStrikeVisit!==(s.campaign?.visit.id??s.room);if(first)s.firstStrikeVisit=s.campaign?.visit.id??s.room;const critical=(raw>0||s.rules>=17&&s.rules<20)&&roll(first?100:p.crit,'critical','player',c.id);const dealt=Math.max(1,raw)*(critical&&raw>0?2:1);const reflected=s.rules>=12&&e.behavior==='stance'&&c.guarded&&!c.frozen?2:0;const inflicted=deal(dealt,critical);if(s.rules>=19){
 const splash=equipped(s,'grave-scythe')?4:equipped(s,'bell-hammer')?2:0;
 if(splash){const n=s.ring.length,i=s.ring.indexOf(c);for(const foe of new Set([s.ring[(i+n-1)%n],s.ring[(i+1)%n]]))if(foe!==c&&foe.kind==='enemy'&&foe.hp!>0)damage('player',foe,'soul',splash,'player')}
 if(c.hp!>0&&c.poison&&equipped(s,'venom-urn'))damage('venom-urn',c,'soul',2,'player');
 if(legendaryEnabled(s)&&c.hp!>0&&equipped(s,'last-oath')&&lastOathReady(s.hp,s.maxHp))damage('last-oath',c,'soul',3,'player');
 if(critical&&raw>0){if(legendaryEnabled(s)&&equipped(s,'starless-diamond')&&activeEffect(s.gear.spellbook,s.rules))s.spellCharge=Math.min(bookCharge(s),(s.spellCharge??0)+1);if(c.hp!>0&&equipped(s,'bell-gloves'))damage('bell-gloves',c,'soul',3,'player');if(equipped(s,'scarlet-opal')){const before=s.shield;s.shield+=Math.max(0,Math.min(2,4-s.shield));if(s.shield!==before)outcomes.push({type:'status',source:'scarlet-opal',target:'player',kind:'shield',before,after:s.shield})}}
 }if(s.rules>=17){
 const linked=s.ring.find(x=>x.elite==='bond'&&x.hp!>0);
 if(linked){const recipient=c.id===linked.id?s.ring.find(x=>x.kind==='enemy'&&x.id!==linked.id&&x.hp!>0&&!x.frozen):linked;if(recipient&&(s.rules<28||(recipient.eliteBoost??0)<3)){recipient.eliteBoost=(recipient.eliteBoost??0)+1;events.push(label(recipient)+' gains strength');}}
 if(c.elite==='attrition'){c.eliteWeakness=(c.eliteWeakness??0)+1;events.push(label(c)+' weakens')}
 if(c.elite==='veil'){const obscured=s.ring.find(x=>x.id!==c.id&&!x.obscured&&x.kind!=='exit');if(obscured)obscured.obscured=true}
 if(equipped(s,'iron-vow')&&c.hp!>0){intimidated=c.id;outcomes.push({type:'status',source:'iron-vow',target:c.id,kind:'intimidate',before:0,after:1});}
 if(equipped(s,'mist-cloth'))ensnare('mist-cloth',c,2);
 if(equipped(s,'ivory-visage'))petrify('ivory-visage',c,2);
 if(equipped(s,'oracle-shard'))petrify('oracle-shard',c,3);
 if(equipped(s,'basalt-fists'))knockback(c);
 if(equipped(s,'deep-vessel')&&c.hp!>0&&!c.transformed&&!c.elite&&!c.bossAnchor&&!['dawn-regent','dusk-oracle','pale-pilgrim'].includes(c.ref??'')){
  const candidates=enemies.filter(x=>x.id!==c.ref&&!x.behavior?.includes('boss')&&x.behavior!=='neutral'&&x.id!=='warden');
  // Select a uniform index with a branchable binary decision tree; predictions enumerate exactly.
  let lo=0,hi=candidates.length;while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(roll((mid-lo)/(hi-lo)*100,'transform','deep-vessel',c.id))hi=mid;else lo=mid;}
  const oldMax=creatureStats(s,c).hp,oldName=label(c);c.ref=candidates[lo].id;c.transformed=true;
  delete c.breed;delete c.awaken;delete c.petrify;delete c.countdown;delete c.fleeAge;delete c.guarded;delete c.summoned;delete c.eliteBoost;delete c.eliteWeakness;
  c.hp=Math.max(1,Math.round(c.hp!*creatureStats(s,c).hp/Math.max(1,oldMax)));events.push(oldName+' transforms into '+label(c));
 }

 if(hasModifier(s,'vampire')&&inflicted>0)heal('vampire','player',Math.floor(inflicted/2));
 }trigger('hit',c);if(c.frozen&&c.hp!>0){delete c.frozen;const remaining=c.freezeTurns??1;delete c.freezeTurns;outcomes.push({type:'status',source:'player',target:c.id,kind:'freeze',before:remaining,after:0})}events.push('Struck '+e.name+' for '+dealt+(critical?' (critical)':''));if((e.thorns||reflected)&&!(s.rules>=17&&c.frozen)){const thorns=(e.thorns??0)+reflected;damage(c.id,'player','reflect',thorns);events.push((reflected?'Reflection ':'Thorns ')+thorns)}};if(p.speed>=e.speed){hit();if(c.hp!>0&&s.hp>0&&(s.rules<17||neighbors(s).some(x=>x.id===c.id)))strike(s.rules>=17?creatureStats(s,c):e,c)}else{strike(e,c);if(s.hp>0)hit()}if(s.rules>=17&&hasModifier(s,'lunge-attacks')&&neighbors(s).some(x=>x.id===c.id))pass(s,s.ring.indexOf(c));deaths()}
 }else if(cmd.action==='pass'){pass(s,i);events.push('Passed '+label(c))}
 else if(c.kind==='gear'){if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;if(c.shop&&!internal){const cost=itemPrice(item);s.souls-=cost;events.push('Spent '+cost+' souls')}const health=equipmentHealth(s,item);s.gear[item.slot]=item.id;if(item.slot==='spellbook'){s.spellReady=s.turn;if(s.rules>=9)s.spellCharge=bookCharge(s);}const updated=stats(s);s.hp=health.hp;s.maxHp=health.maxHp;if(health.lethal)lethal.set('player',{source:item.id,credit:'equipment'});s.shield=Math.max(0,s.shield+updated.shield-p.shield);events.push('Equipped '+item.name)}else events.push('Declined '+label(c));if(!internal?.keepCard)remove(s,c.id)}
 else if(c.kind==='heal'){drink(c.id,'player','normal',potionFor(s,c,p));events.push('Restored health');remove(s,c.id)}
 else if(c.kind==='shrine'&&c.statChoice&&cmd.action==='stat-choose'){
  const choice=progressionChoices(s,c.statChoice,c.statOptions,c.statAmount).find(x=>x.id===cmd.item)!;
  if(s.rules>=17&&c.cursedStat&&!roll(curseChance(p),'curse-resist',c.id,'player')){damage(c.id,'player','curse',3);events.push('Cursed stat boost');}
  s.permanent={...s.permanent};for(const [key,value] of Object.entries(choice.delta)){const k=key as PrimaryStat;s.permanent[k]=(s.permanent[k]??0)+value}
  const maxHp=Math.max(s.rules>=17?0:1,16+stats(s).health);s.hp=Math.max(0,Math.min(maxHp,s.hp+maxHp-s.maxHp));s.maxHp=maxHp;
  events.push('Permanent change: '+describeDelta(choice.delta));remove(s,c.id);
 }
 else if(s.rules>=18&&c.kind==='shrine'&&['bloodwell','wish','sacrifice'].includes(c.ref??'')){
  let key:PrimaryStat='health';if(c.ref!=='bloodwell'){let lo=0,hi:number=primaryStats.length;while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(roll((mid-lo)/(hi-lo)*100,'stat-selection',c.id,'player'))hi=mid;else lo=mid}key=primaryStats[lo]}
  const delta=c.ref==='wish'?1:-1;if(c.ref==='wish')s.souls-=10;if(c.ref==='sacrifice')s.souls+=10;
  s.permanent={...s.permanent,[key]:(s.permanent?.[key]??0)+delta};
  if(key==='health'){s.maxHp=Math.max(0,s.maxHp+delta);s.hp=Math.max(0,Math.min(s.maxHp,s.hp+delta))}
  if(c.ref==='bloodwell'&&s.hp>0)heal(c.id,'player',9);
  c.countdown=(c.countdown??3)-1;if(c.countdown<=0)remove(s,c.id);events.push('Changed '+key+' by '+delta);
 }
 else if(s.rules>=17&&c.kind==='shrine'&&c.ref==='pillar'){
  c.countdown=(c.countdown??3)-1;events.push('Pillar: '+c.countdown+' interactions remaining');if(c.countdown<=0)remove(s,c.id);
 }
 else if(s.rules>=17&&c.kind==='hazard'&&c.ref==='grave'){
  if(roll(100/3,'grave',c.id,'player')){s.souls+=10;events.push('Unearthed 10 souls')}
  else if(roll(50,'grave',c.id,'player')){poison(c.id,'player',s.poison+2);events.push('Grave poison')}
  else if(!roll(curseChance(p),'curse-resist',c.id,'player')){damage(c.id,'player','curse',3);events.push('Grave curse')}
  remove(s,c.id);
 }
 else if(s.rules>=17&&c.kind==='shrine'&&c.ref==='shuffle'){remove(s,c.id);if(!decide){for(let j=s.ring.length-1;j>0;j--){const k=Math.floor(random(s)*(j+1));[s.ring[j],s.ring[k]]=[s.ring[k],s.ring[j]]}}events.push('Shuffled the ring')}
 else if(c.kind==='shrine'){const stat=c.ref as keyof State['boons'];s.boons[stat]+=stat==='clarity'?2:1;events.push('Permanent blessing: +'+(stat==='clarity'?2:1)+' '+stat);for(const altar of s.ring.filter(x=>x.kind==='shrine'))remove(s,altar.id)}
 else if(c.kind==='curse'){const before=s.hp;const resisted=roll(curseChance(p),'curse-resist',c.id,'player');const amount=s.rules>=17?potionFor(s,{...c,potionSize:c.potionSize??3},p):7;drink(c.id,'player','cursed',amount,resisted);if(resisted)events.push('Curse resisted: healed up to '+amount);else{const lost=before-s.hp;events.push('Damage '+lost+' · curse','Curse: lost '+lost+' health')}remove(s,c.id)}
 else if(c.kind==='hazard'){damage(c.id,'player','hazard',3);events.push('Razor Bloom');remove(s,c.id)}
 else if(c.kind==='exit'){pendingExit=true}
 if(s.rules>=17&&(s.campaign?.visit.type==='merchant'&&(cmd.action==='equip'||cmd.action==='take'&&c?.kind==='heal')||s.campaign?.visit.type==='reward'&&(cmd.action==='equip'||cmd.action==='decline')))pendingExit=true;
 if(s.rules>=11&&!free&&!pendingExit&&s.hp>0){
  if(s.rules>=18&&s.campaign?.visit.type==='chaos'){
  const candidates=s.ring.filter(c=>c.kind==='enemy'&&!c.frozen&&!c.transformed&&!c.elite&&c.hp!>0);
  const select=<T>(a:T[])=>{let lo=0,hi=a.length;while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(roll((mid-lo)/(hi-lo)*100,'transform','chaos','room'))hi=mid;else lo=mid}return a[lo]};
  if(candidates.length){const c=select(candidates),oldMax=creatureStats(s,c).hp,oldName=label(c);const pool=bandFor(s.room).pool.filter(id=>id!==c.breed);const next=select([...pool]);c.breed=next;c.ref=breeds[next].ref;c.transformed=true;delete c.petrify;delete c.countdown;delete c.fleeAge;delete c.guarded;delete c.summoned;delete c.awaken;c.hp=Math.max(1,Math.round(c.hp!*creatureStats(s,c).hp/Math.max(1,oldMax)));events.push(oldName+' shifts into '+label(c))}
 }
 const actors=s.ring.filter(x=>x.kind==='enemy').map(x=>x.id);
  for(const id of actors){
   if(s.hp<=0)break;
   const actor=s.ring.find(x=>x.id===id);
   if(!actor||actor.hp!<=0)continue;
   if(s.rules>=18&&!actor.frozen){
    if((actor.awaken??0)>0){const before=actor.awaken!;actor.awaken=before-1;outcomes.push({type:'countdown',source:id,target:id,before,after:actor.awaken});continue;}
    const b=breed(actor);
    if(s.rules<20&&b?.periodic&&s.turn%b.periodic===0){if(actor.breed==='pulse'){for(const target of s.ring.filter(x=>x.kind==='enemy'&&x.id!==id&&x.hp!>0))damage(id,target,'soul',2,id);damage(id,'player','soul',2,id);deaths()}else if(neighbors(s).some(x=>x.id===id))strike(creatureStats(s,actor),actor);if(!s.ring.includes(actor))continue;}
   }
   if(s.rules>=17&&actor.ref==='dusk-oracle'&&s.campaign?.visit.type==='dusk'){
    if(phaseTransitions.has(id))continue;
    if(actor.bossStun){actor.bossStun--;events.push('Oracle vulnerable · '+actor.bossStun+' turns remain');continue;}
    const phase=actor.hp!<=Math.floor(effectiveEnemy(s,enemyById.get(actor.ref)!).hp/2)?2:1;
    if(phase===2&&(actor.bossStage??1)<2){actor.bossStage=2;actor.bossCharge=0;delete actor.bossMarks;events.push('Oracle enters the second phase');outcomes.push({type:'boss-phase',source:id,target:id,stage:2,charge:0})}
    if(phase===2){
     if(!s.ring.some(x=>x.bossAnchor)&&s.ring.length<15){const index=s.ring.indexOf(actor);for(let j=0;j<2&&s.ring.length<16;j++){const anchor:Card={id:id+':anchor:'+s.turn+':'+j,kind:'enemy',ref:'sentinel',hp:8,bossAnchor:true,spawned:true};if(index+1<s.gap)s.gap++;s.ring.splice(index+1,0,anchor);outcomes.push({type:'spawn',source:id,target:anchor.id,ref:'sentinel'})}events.push('Oracle summons two Soul Anchors')}
     if(!actor.bossCharge){actor.bossCharge=2;actor.bossMarks=neighbors(s).map(x=>x.id);events.push('Oracle marks the two adjacent positions · two turns');}
     else{actor.bossCharge--;if(!actor.bossCharge){const marks=actor.bossMarks??[];const adjacent=neighbors(s);const hits=adjacent.filter(x=>marks.includes(x.id)).length;for(const marked of s.ring.filter(x=>marks.includes(x.id)&&x.kind==='enemy'&&x.id!==id))damage(id,marked,'soul',4,id);if(hits)damage(id,'player','soul',hits*4,id);delete actor.bossMarks;events.push('Oracle releases a marked-position attack');deaths()}}
     outcomes.push({type:'boss-phase',source:id,target:id,stage:2,charge:actor.bossCharge});
     continue;
    }
    if(!s.ring.some(x=>x.ref==='cinder'||x.ref==='fuse-moth')&&s.ring.length<15){spawn(actor,'cinder',s.ring.indexOf(actor)+1,'exploder-'+s.turn);}
   }
   const intent=nextEnemyIntent(s,actor,s.turn);
   if(s.rules>=17&&actor.frozen)continue;
   if(s.rules>=17&&actor.ensnared){const before=actor.ensnared;actor.ensnared--;outcomes.push({type:'status',source:'ensnare',target:id,kind:'ensnare',before,after:actor.ensnared});if(!actor.ensnared)delete actor.ensnared;if(intent?.kind==='move'||intent?.kind==='escape')continue;}
   if(s.rules>=12&&actor.frozen&&actor.freezeTurns!==undefined){
    const before=actor.freezeTurns;actor.freezeTurns=Math.max(0,before-1);
    outcomes.push({type:'status',source:'freeze',target:id,kind:'freeze',before,after:actor.freezeTurns});
    if(!actor.freezeTurns){delete actor.freezeTurns;delete actor.frozen;events.push(label(actor)+' thaws')}
    continue;
   }
   if(!intent)continue;
   if(s.rules>=17&&actor.elite==='thaw'){
    const targets=s.ring.filter(c=>c.kind==='enemy'&&c.frozen&&c.id!==actor.id&&c.hp!>0);
    if(targets.length){let lo=0,hi=targets.length;while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(roll((mid-lo)/(hi-lo)*100,'transform',actor.id,'thaw'))hi=mid;else lo=mid}const foe=targets[lo],before=foe.freezeTurns??1;delete foe.frozen;delete foe.freezeTurns;outcomes.push({type:'status',source:id,target:foe.id,kind:'freeze',before,after:0});events.push(label(foe)+' thaws')}
    continue;
   }
   if(s.rules>=20&&intent.kind==='pulse'){for(const target of s.ring.filter(x=>x.kind==='enemy'&&x.id!==id&&x.hp!>0))damage(id,target,'soul',2,id);damage(id,'player','soul',2,id);deaths();continue}
   if(s.rules>=20&&intent.kind==='periodic-strike'){if(cmd.id!==id||cmd.action!=='attack'&&cmd.action!=='pass')strike(creatureStats(s,actor),actor);deaths();continue}
   if(intent.kind==='move'){
    const from=s.ring.indexOf(actor),to=intent.to!;
    [s.ring[from],s.ring[to]]=[s.ring[to],s.ring[from]];
    outcomes.push({type:'movement',source:id,target:id,from,to});
    if(s.rules>=20&&['bead','colossal','spore'].includes(actor.breed??'')&&actor.countdown===undefined&&neighbors(s).some(x=>x.id===id)){actor.countdown=2;outcomes.push({type:'countdown',source:id,target:id,before:0,after:2});events.push(label(actor)+' arms its fuse')}
    events.push(label(actor)+' '+(intent.reason==='flee'?'flees':intent.reason==='teleport'?'teleports':'advances'));
   }
   if(intent.kind==='arm'||intent.kind==='countdown'||intent.kind==='detonate'){
    const before=actor.countdown??0;actor.countdown=intent.countdown!;
    outcomes.push({type:'countdown',source:id,target:id,before,after:actor.countdown});
    events.push(label(actor)+(intent.kind==='detonate'?' detonates':' fuse '+actor.countdown));
    if(intent.kind==='detonate'){damage(id,actor,'explosion',actor.hp!,'self-detonation');deaths()}
   }
   if(intent.kind==='stance'){actor.guarded=intent.guarded;outcomes.push({type:'stance',source:id,target:id,guarded:!!actor.guarded});events.push(label(actor)+(actor.guarded?' guards':' opens'))}
   if(intent.kind==='summon'){actor.summoned=true;spawn(actor,'husk',s.ring.indexOf(actor)+1,'summon')}
   if(intent.kind==='boss-charge'||intent.kind==='boss-release'||intent.kind==='boss-summon'){
    actor.bossStage=intent.stage;
    actor.bossCharge=intent.kind==='boss-charge'?1:0;
    outcomes.push({type:'boss-phase',source:id,target:id,stage:intent.stage!,charge:actor.bossCharge});
    if(intent.kind==='boss-release'){damage(id,'player',s.rules>=17?'soul':'piercing',intent.amount!,id);events.push('Regent releases radiance')}
    else if(intent.kind==='boss-charge')events.push('Regent charges radiance');
    else{if(intent.stage===1){spawn(actor,'sentinel',s.ring.indexOf(actor)+1,'court-veil');events.push('Oracle summons the veil court')}else{spawn(actor,'thorn',s.ring.indexOf(actor)+1,'court-a');spawn(actor,'lancer',s.ring.indexOf(actor)+2,'court-b');events.push('Oracle summons the blood court')}}
   }
   if(intent.kind==='ranged'){if(s.rules>=17&&roll(p.dodge,'dodge',id,'player')){react(id,'player','dodge');if(s.rules>=19){if(equipped(s,'veil-of-stars'))s.guaranteedStealth=true;if(equipped(s,'moth-wraps')&&activeEffect(s.gear.spellbook,s.rules))s.spellCharge=Math.min(bookCharge(s),(s.spellCharge??0)+1)}events.push('Dodged '+label(actor)+' ranged attack')}else{damage(id,'player',s.rules>=17?'ranged':'piercing',intent.amount!,id);events.push(label(actor)+' fires')}}
   if(intent.kind==='escape'){remove(s,id);outcomes.push({type:'escape',source:id,target:id});events.push(label(actor)+' escaped with its loot')}
   else if(!actor.frozen&&enemyById.get(actor.ref)?.behavior==='flee')actor.fleeAge=(actor.fleeAge??0)+1;
  }
 }
 if(!free&&s.poison>0&&s.hp>0){const source=s.poisonSource??'environment';damage(source,'player','poison',s.poison);poison(source,'player',s.poison-1);events.push('Poison tick')}
 for(const foe of s.ring.filter(x=>!free&&x.kind==='enemy'&&x.hp!>0&&(x.poison??0)>0)){const source=foe.poisonSource??'environment';const amount=foe.poison!;damage(source,foe,'poison',amount,source);events.push(label(foe)+' poison tick '+amount);poison(source,foe,amount-1)}deaths();
 if(s.rules>=17&&hasModifier(s,'bloodlust')&&s.hp>0&&(!free||cmd.action==='read'))damage('bloodlust','player','soul',1);
 if(s.hp<=0){s.status='lost';const cause=lethal.get('player')??{source:'environment',credit:'environment'};outcomes.push({type:'death',target:'player',...cause,reward:0});events.push('You fell in '+roomName(s))}
 else if(pendingExit){if(s.campaign){events.push(advanceCampaign(s,c,!!decide))}else if(s.room===3){s.status='won';events.push('Escaped the Hollow Crown')}else{s.room++;s.region=c.ref==='sanctuary'?'sanctuary':c.ref==='trial'?'trial':'normal';s.route.push(s.region);if(!decide)generate(s);events.push('Descended into '+roomName(s))}}
 s.message=events.join('. ');return {state:s,events,outcomes,accepted:true,...(rolls.length?{rolls}:{})}
}
function themedPool(s:State,c:Card,reroll=false){
 const pool=rewardPool(s,c,reroll);
 if(s.rules<17||c.shop||c.starterWeapon||rewardInfo(s,c).kind==='stray')return pool;
 const families=['offense-guard','vitality-control','clarity-resources','agility-status'];
 const family=families[Math.floor(((Math.imul(s.rng,1664525)+1013904223)>>>0)/4294967296*families.length)];
 const themed=pool.filter(id=>{const role=itemById.get(id)?.role;return role===family||role==='shared'});
 const alternatives=reroll?themed.filter(id=>!s.reward?.offers.some(o=>o.item===id)):themed;
 const selected=alternatives.length>=2?themed:pool;
 if(s.rules>=19){const empty=selected.filter(id=>!s.gear[itemById.get(id)!.slot]&&(!reroll||!s.reward?.offers.some(o=>o.item===id)));if(empty.length>=2&&((Math.imul(s.rng,1664525)+1013904223)>>>0)%4!==0)return empty;}
 return selected;
}
function resolveCommand(state:State,cmd:Command,decide?:(chance:number)=>boolean):ReturnType<typeof resolve>{
 if(!cmd.action.startsWith('reward-'))return resolve(state,cmd,decide);
 const invalid={state,events:['Illegal reward action'],outcomes:[],accepted:false,reason:'This reward offer is no longer available. Check the price and current offers.'};
 if(!legal(state).some(x=>sameCommand(x,cmd)))return invalid;
 const c=state.ring.find(x=>x.id===cmd.id)!;
 const themed=state.rules>=17&&!c.shop&&rewardInfo(state,c).kind!=='stray'&&(cmd.action==='reward-open'||cmd.action==='reward-reroll');
 const ledger:RewardLedger={souls:state.souls,rng:themed?(Math.imul(state.rng,1664525)+1013904223)>>>0:state.rng,session:state.reward,opened:state.openedRewards};
 // Opening and rerolling are never simulated by forecasts: they would expose hidden RNG.
 if(decide&&(cmd.action==='reward-open'||cmd.action==='reward-reroll'))return {state,events:[],outcomes:[],accepted:true};
 const info=rewardInfo(state,c);
 const r=cmd.action==='reward-open'?openReward(ledger,{id:'reward:'+c.id,source:c.id,kind:info.kind,rarity:info.rarity,pool:themedPool(state,c),...(state.rules>=8&&c.shop?{prices:Object.fromEntries(items.map(i=>[i.id,economyForRules(state.rules,state.config?.difficulty,state.config?.mode)[rarityOf(i)].shop]))}:{})},economyForRules(state.rules,state.config?.difficulty,state.config?.mode)):
 applyReward(ledger,{session:cmd.session!,revision:cmd.revision!,action:cmd.action==='reward-choose'?'choose':cmd.action==='reward-reroll'?'reroll':'abandon',...(cmd.offer?{offer:cmd.offer}:{})} as RewardAction,economyForRules(state.rules,state.config?.difficulty,state.config?.mode),themedPool(state,c,true),state.rules>=17);
 if(!r.accepted)return {...invalid,reason:r.reason??invalid.reason};
 const next:State={...state,souls:r.state.souls,rng:r.state.rng,reward:r.state.session,openedRewards:r.state.opened,log:decide?state.log:[...state.log,{...cmd}]};
 const acquired=r.outcomes.find(o=>o.type==='acquire');
 const message=cmd.action==='reward-open'?'Opened '+label(c):cmd.action==='reward-reroll'?'Rerolled relic offers':cmd.action==='reward-abandon'?'Abandoned '+label(c):'Acquired '+itemById.get(cmd.item)!.name;
 if(!r.commitsTurn){
  if(r.state.session?.closed){next.ring=[...state.ring];remove(next,c.id)}
  next.message=message;return {state:next,events:[message],outcomes:[],rewardOutcomes:r.outcomes,accepted:true};
 }
 const action:Command=acquired?{id:c.id,action:'equip',item:acquired.item}:{id:c.id,action:'decline'};
 // Debit already committed by the reward ledger. Reuse the authoritative
 // equipment, HP/shield and combat-tick path; journal only the external command.
 const applied=resolve(next,action,decide,{keepCard:!r.state.session!.closed});
 applied.state.log=next.log;
 if(applied.state.status!=='playing'&&applied.state.reward)applied.state.reward={...applied.state.reward,closed:true};
 applied.state.message=[message,applied.state.message].join('. ');
 return {...applied,rewardOutcomes:r.outcomes};
}
export function transition(state:State,cmd:Command){return resolveCommand(state,cmd)}
export function enemyPiercing(e:typeof enemies[number],turn:number){return (e.piercing??0)+(e.id==='warden'&&turn%3===0?2:0)}
function describe(s:State,cmd:Command):string{
 if(![...legal(s),...artifactActions(s)].some(x=>sameCommand(x,cmd)))return 'Unavailable';
 if(cmd.action==='reward-open'){const c=s.ring.find(x=>x.id===cmd.id)!;const info=rewardInfo(s,c);return 'Open '+info.rarity+' '+info.kind+' · '+info.opening+' souls · no combat turn';}
 if(cmd.action==='reward-reroll')return 'Reroll · '+rerollCost(s.reward!,economyForRules(s.rules,s.config?.difficulty,s.config?.mode))+' souls · no combat turn';
 if(cmd.action==='reward-abandon')return 'Abandon reward'+(s.reward?.kind==='shop'?' · no combat turn':' · commits one turn');
 if(cmd.action==='reward-choose'){const offer=s.reward!.offers.find(x=>x.id===cmd.offer)!;const item=itemById.get(offer.item)!;const health=equipmentHealth(s,item);return 'Equip '+item.name+' · '+offer.price+' souls'+(s.rules>=19&&health.delta===0?'':' · Health '+s.hp+'/'+s.maxHp+' → '+health.hp+'/'+health.maxHp)+(health.lethal?' · FATAL EQUIPMENT CHANGE':'');}
 if(s.rules>=19&&(cmd.action==='cast'||cmd.action==='read')){const a=activeEffect(s.gear[cmd.id as 'spellbook'|'scroll'],s.rules)!;return a.description+(a.charge?' Recharge after '+a.charge+' attacks.':' Consumed on use.')+' Free action.'}
 if(cmd.action==='cast'&&s.rules>=9)return 'Deal 5 piercing damage to '+label(s.ring.find(c=>c.id===cmd.target)!)+' · recharge after 3 executed attacks'+(s.rules>=17?' · Free action':'');
 if(cmd.action==='cast')return 'Deal 3 piercing damage to each adjacent enemy. Recharge after 3 turns.';
 if(cmd.action==='read')return 'Consume scroll: gain 4 shield and cleanse poison.'+(s.rules>=17?' Free action.':'');
 if(cmd.action==='reroll')return 'Spend 4 souls for three new relic choices.';
 const c=s.ring.find(x=>x.id===cmd.id)!,p=stats(s);
 if(c.kind==='exit'&&cmd.action==='exit'){const route=routeOffer(s,c.ref);if(route)return route.threat+' · '+route.reward;}
 if(c.kind==='exit'&&cmd.action==='exit')return s.rules>=18&&s.campaign&&!c.ref?'Descend to the next dungeon (uncollected loot is left behind).':s.campaign?gateDescription(c.ref,s.rules>=14):c.ref==='sanctuary'?'Safe route: healing and one permanent blessing. No merchant or combat.':c.ref==='trial'?'Dangerous route: defeat all three creatures to leave; choose a powerful relic.':'Descend to the next dungeon.';
 if(c.statChoice&&cmd.action==='stat-choose')return 'Permanent '+describeDelta(progressionChoices(s,c.statChoice,c.statOptions,c.statAmount).find(x=>x.id===cmd.item)!.delta)+(c.cursedStat?' · '+curseChance(p)+'% curse resistance':'');
 if(c.kind==='shrine'&&c.ref==='bloodwell'&&cmd.action==='take')return 'Trade 1 maximum HP for up to 9 healing';
 if(c.kind==='shrine'&&c.ref==='wish'&&cmd.action==='take')return 'Spend 10 souls for a random primary stat';
 if(c.kind==='shrine'&&c.ref==='sacrifice'&&cmd.action==='take')return 'Sacrifice a random primary stat for souls';
 if(c.kind==='hazard'&&c.ref==='grave'&&cmd.action==='take')return 'Dig for souls · risk of poison or curse';
 if(c.kind==='shrine'&&c.ref==='pillar'&&cmd.action==='take')return 'Weaken pillar · '+(c.countdown??3)+' interactions remaining';
 if(c.kind==='shrine'&&c.ref==='shuffle'&&cmd.action==='take')return 'Shuffle remaining encounters, then resolve creature actions';
 if(c.kind==='shrine'&&cmd.action==='take')return 'Permanent +'+(c.ref==='clarity'?2:1)+' '+c.ref+'. Other shrines disappear.';
 if(c.kind==='curse'&&cmd.action==='take')return curseChance(p)+'% chance to heal '+(s.rules>=17?potionFor(s,{...c,potionSize:c.potionSize??3},p):7)+' HP; otherwise lose up to 3 HP (nonlethal, ignores shield). Cleanses poison.';
 if(isNeutral(s,c))return cmd.action==='take'?'Accept blessing: heal 3 HP and cleanse poison.':'Pass peacefully';
 if(c.kind==='enemy'){
 const e=creatureStats(s,c);const attackValue=s.rules>=17&&c.ensnared?Math.floor(e.attack/2):e.attack;const piercing=enemyPiercing(e,s.turn+1);const harm=Math.max(0,(Math.max(0,attackValue-p.armor)+piercing)*(s.rules>=12&&(e.behavior==='multi-hit'||s.rules>=14&&e.behavior==='dusk-boss'&&bossHalf(s,c,enemyById.get(c.ref)!))?2:1)-s.shield);const defense=enemyDefense(s,c),damage=Math.max(1,p.attack-defense);const poison=(s.poison||e.poison)?' · Poison risk':'';const parry=piercing?' · '+piercing+' piercing · '+parryChance(p.armor,attackValue,piercing)+'% parry':'';
 if(s.rules>=20&&phaseShielded(s,c,s.turn+1))return cmd.action==='attack'?'Phase shield · 0 melee damage · opens in '+(3-(s.turn+1)%3)+' turns':'Phase shield · safe from this creature’s melee (other threats may act)';
 if(cmd.action==='pass'&&c.frozen)return 'Frozen creature · safe passage (other effects may still harm).';
 if(cmd.action==='pass')return (c.frozen||s.rules>=17&&s.guaranteedStealth?100:p.stealth)+'% stealth · '+p.dodge+'% dodge · Up to '+harm+' damage'+parry+poison;
 return 'Deal '+damage+(p.crit&&p.attack>defense?' / '+damage*2+' critical ('+p.crit+'%)':'')+' · '+(p.speed>=e.speed?'You strike first':'Enemy strikes first')+' · '+(p.speed>=e.speed&&damage>=c.hp!?'No counterattack':'Up to '+harm+' return damage')+(e.blast&&!c.frozen?' · Explosion '+e.blast:'')+(e.thorns?' · Thorns '+e.thorns+' even on kill':'')+(s.rules>=12&&e.behavior==='stance'&&c.guarded&&!c.frozen?' · Reflects 2':'')+(s.rules>=14&&e.behavior==='dusk-boss'?' · Two strikes below half health':s.rules>=12&&e.behavior==='multi-hit'?' · Two strikes':'')+(e.drain?' · Drain up to '+e.drain+' HP':'')+parry+poison;
 }
 if(cmd.action==='pass')return 'Pass '+label(c);
 if(cmd.action==='decline')return 'Decline '+label(c);
 if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;const updated=stats({...s,gear:{...s.gear,[item.slot]:item.id}});const health=equipmentHealth(s,item);return 'Equip '+item.name+(health.delta===0?'':' · Health '+s.hp+'/'+s.maxHp+' → '+health.hp+'/'+health.maxHp)+(health.lethal?' · FATAL EQUIPMENT CHANGE':'')+' · '+Object.entries(updated).filter(([k,v])=>k!=='evade'&&k!=='health'&&v!==p[k as keyof Stats]).map(([k,v])=>k+' '+p[k as keyof Stats]+' → '+v).join(', ')}
 if(c.kind==='heal')return 'Restore up to '+potionFor(s,c,p)+' HP and cleanse poison.';
 if(c.kind==='hazard')return 'Razor Bloom · '+Math.max(0,3-s.shield)+' damage.';
 return label(c);
}
export function preview(s:State,cmd:Command):Preview{
 const allowed=[...legal(s),...artifactActions(s)].some(x=>sameCommand(x,cmd));
 const c=s.ring.find(x=>x.id===cmd.id),p=stats(s);
 const cleanses=cmd.action==='read'||cmd.action==='take'&&(c?.kind==='heal'||c?.kind==='curse'||c&&isNeutral(s,c));
 const tick=cleanses?0:s.poison;
 const result:Preview={legal:allowed,action:{...cmd},summary:describe(s,cmd),intents:[],poisonTick:tick,lethalRisk:null};
 if(!allowed)return result;
 if(s.rules>=17&&c?.ref==='shuffle'&&cmd.action==='take'){result.summary+=' · Position-dependent risk after shuffle';return result;}
 if(s.rules>=17&&(cmd.action==='cast'||cmd.action==='read'))result.poisonTick=0;
 if(cmd.action==='reward-open'||cmd.action==='reward-reroll'||cmd.action==='reward-abandon'&&s.reward?.kind==='shop'){result.poisonTick=0;result.lethalRisk=false;result.projectedHp={min:s.hp,max:s.hp};return result;}
 if(c?.kind==='curse'&&cmd.action==='take')result.chances={curseResist:curseChance(p)};
 else if(c?.kind==='enemy'&&!isNeutral(s,c)){
  const e=creatureStats(s,c),piercing=enemyPiercing(e,s.turn+1),hit=Math.max(1,p.attack-enemyDefense(s,c)),crit=s.rules>=17&&equipped(s,'quickstep')&&s.firstStrikeVisit!==(s.campaign?.visit.id??s.room)?100:p.attack>enemyDefense(s,c)?p.crit:0;
  const attack=cmd.action==='attack';
  if(attack)result.outgoing=s.rules>=20&&phaseShielded(s,c,s.turn+1)?{min:0,max:0,criticalChance:0}:{min:hit,max:crit&&p.attack>enemyDefense(s,c)?hit*2:hit,criticalChance:crit};
  result.chances={dodge:p.dodge,parry:parryChance(p.armor,s.rules>=17&&c.ensnared?Math.floor(e.attack/2):e.attack,piercing),...(attack?{}:{stealth:c.frozen||s.rules>=20&&phaseShielded(s,c,s.turn+1)||s.rules>=17&&s.guaranteedStealth?100:p.stealth})};
 }
 // Enumerate only boolean combat decisions, never generate new cards or sample the saved RNG.
 // Each currently implemented command has at most four decisions. A guard keeps extensions bounded.
 const missing=Symbol('decision'),budget=Symbol('budget'),branches:ReturnType<typeof resolve>[]=[];let visited=0;
 const visit=(path:boolean[])=>{if(s.rules>=17&&++visited>512)throw budget;let cursor=0;try{branches.push(resolveCommand(s,cmd,chance=>{if(chance<=0)return false;if(chance>=100)return true;if(cursor===path.length)throw missing;return path[cursor++]}))}catch(e){if(e!==missing)throw e;if(path.length>=(s.rules>=17?16:8)){if(s.rules>=17)throw budget;throw Error('Preview decision limit exceeded')}visit([...path,false]);visit([...path,true])}};
 try{visit([])}catch(e){if(e!==budget)throw e;result.summary+=' · Complex random outcome; exact bounds unavailable';result.projectedHp=undefined;result.lethalRisk=null;return result}
 // Collect all possible effect intents with conditionality derived from branch coverage.
 const intents=new Map<string,{intent:Intent;count:number}>();
 for(const branch of branches){
  const seen=new Set<string>();
  for(const event of branch.outcomes){
   let kind:Intent['kind']|undefined;
   if(event.type==='damage')kind=event.kind==='physical'||event.kind==='piercing'?(event.source==='spellbook'?'cast':cmd.action==='pass'?'pass':'strike'):event.kind;
   else if(event.type==='heal')kind='heal';else if(event.type==='movement')kind='move';else if(event.type==='countdown')kind='countdown';else if(event.type==='escape')kind='escape';else if(event.type==='spawn')kind='spawn';else if(event.type==='stance')kind='stance';else if(event.type==='boss-phase')kind='boss-phase';
   else if(event.type==='status'&&event.kind==='poison'&&event.after>event.before)kind='poison';
   if(!kind)continue;
   const key=event.source+'|'+event.target+'|'+kind;
   if(seen.has(key))continue;seen.add(key);
   const prior=intents.get(key);if(prior)prior.count++;else intents.set(key,{intent:{source:event.source,target:event.target,kind,conditional:false},count:1});
  }
 }
 result.intents=Array.from(intents.values(),({intent,count})=>({...intent,conditional:count!==branches.length}));
 const totals=branches.map(b=>b.outcomes.filter((e):e is DamageEvent=>e.type==='damage'&&e.target==='player').reduce((sum,e)=>sum+e.hpBefore-e.hpAfter,0));
 const health=branches.map(b=>b.state.hp);
 result.incoming={min:Math.min(...totals),max:Math.max(...totals)};
 result.projectedHp={min:Math.min(...health),max:Math.max(...health)};
 result.lethalRisk=branches.some(b=>b.state.status==='lost');
 if(branches.every(b=>JSON.stringify(b.outcomes)===JSON.stringify(branches[0].outcomes)))result.certainOutcomes=branches[0].outcomes;
 if(result.outgoing){const amounts=branches.map(b=>b.outcomes.filter((e):e is DamageEvent=>e.type==='damage'&&e.source==='player'&&e.target===c?.id).reduce((n,e)=>n+e.amount,0));result.outgoing.min=Math.min(...amounts);result.outgoing.max=Math.max(...amounts)}
 if(result.incoming.max||result.projectedHp.min!==s.hp||result.projectedHp.max!==s.hp)result.summary+=' · HP '+result.projectedHp.min+(result.projectedHp.min===result.projectedHp.max?'':'–'+result.projectedHp.max)+(result.lethalRisk?' · LETHAL RISK':'');
 if(result.poisonTick)result.summary+=' · Current poison tick '+result.poisonTick;
 return result;
}
export function forecast(s:State,cmd:Command):string{return preview(s,cmd).summary}
export function restore(raw:string):State{const parsed=JSON.parse(raw) as State;if(parsed.version!==2||(![6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30].includes(parsed.rules))||parsed.content!==(parsed.rules===30?26:parsed.rules===29?25:parsed.rules===28?24:parsed.rules===27?23:parsed.rules===26?22:parsed.rules===25?21:parsed.rules===24?20:parsed.rules===23?19:parsed.rules===22?18:parsed.rules===21?17:parsed.rules===20?16:parsed.rules===19?15:parsed.rules===18?14:parsed.rules===17?referenceContentVersion:parsed.rules===16?challengeContentVersion:parsed.rules===15?modeContentVersion:parsed.rules===14?enrichedCampaignContentVersion:parsed.rules===13?campaignContentVersion:parsed.rules===12?advancedContentVersion:parsed.rules===11?dynamicContentVersion:parsed.rules>=8?expandedContentVersion:contentVersion)||!Number.isInteger(parsed.seed)||!Array.isArray(parsed.log)||parsed.log.length>100000)throw Error('Incompatible save');let s=start(parsed.seed,parsed.rules,parsed.config);for(const c of parsed.log){const r=transition(s,c);if(!r.accepted)throw Error('Invalid replay');s=r.state}if(JSON.stringify(s)!==JSON.stringify(parsed))throw Error('Save state does not match replay');return s}
export function dungeonPolicy(s:State,detours=false,ending:'dawn'|'dusk'='dawn'):Command{
 const opts=legal(s),v=s.campaign!.visit,n=s.ring.length,p=stats(s);
 if(s.reward&&!s.reward.closed)return campaignPolicy(s,opts,detours,ending);
 const distance=(c:Card)=>{const o=(s.ring.indexOf(c)-s.gap+n)%n;return Math.min(o,n-1-o)};
 const by=(a:Command)=>s.ring.find(c=>c.id===a.id)!;
 const find=(id:string,action:Command['action'])=>opts.find(c=>c.id===id&&c.action===action);
 const free=opts.find(a=>a.action==='reward-open'&&rewardInfo(s,by(a)).opening===0);if(free)return free;
 const heal=opts.find(a=>a.action==='take'&&by(a).kind==='heal');if(heal&&s.hp<=s.maxHp-3)return heal;
 const stat=opts.filter(a=>a.action==='stat-choose').sort((a,b)=>{const value=(x:Command)=>x.item==='attack'?3:x.item==='armor'?2.8:x.item==='speed'?2:x.item==='health'?1.7:.4;return value(b)-value(a)})[0];if(stat)return stat;
 const cast=artifactActions(s).find(a=>a.action==='cast'&&(a.target==='player'?s.hp<=s.maxHp-4||s.poison>=2:s.ring.find(c=>c.id===a.target)?.hp!<=5));if(cast)return cast;
 const read=artifactActions(s).find(a=>a.action==='read');if(read&&(s.poison>=2||s.hp<=5))return read;
 const safeAttack=opts.filter(a=>a.action==='attack').map(a=>{const c=by(a),e=creatureStats(s,c),hit=s.rules>=20&&phaseShielded(s,c,s.turn+1)?0:Math.max(1,p.attack-enemyDefense(s,c));const cost=(p.speed>=e.speed&&hit>=c.hp!?0:Math.max(0,e.attack-p.armor)+(e.piercing??0)+e.poison)+(e.blast??0)+(breed(c)?.poisonBurst??0)+(e.thorns??0);return {a,cost,hit}}).filter(x=>x.cost<=Math.min(3,Math.max(0,s.hp-6))&&x.hit>0).sort((a,b)=>a.cost-b.cost)[0];if(safeAttack)return safeAttack.a;
 let turnsHere=0;for(let i=s.log.length-1;i>=0;i--){if(!s.log[i].id.startsWith('v'+v.id+'-'))break;turnsHere++}
 const exits=s.ring.filter(c=>c.kind==='exit'&&(!c.ref||v.type==='core'&&v.depth===15&&c.ref===ending||detours&&v.type==='core'&&c.ref&&v.depth<15));
 const chosenExit=exits.sort((a,b)=>distance(a)-distance(b))[0];
 const emergency=s.hp<=5||turnsHere>Math.max(45,n*4);
 if(emergency&&chosenExit){const cmd=find(chosenExit.id,'exit');if(cmd)return cmd}
 const pillar=ending==='dusk'&&v.depth===15?s.ring.find(c=>c.ref==='pillar'):undefined;
 const targets=s.ring.filter(c=>c.kind==='gear'&&!s.openedRewards?.some(o=>o.source===c.id)&&rewardPool(s,c).length>0&&rewardInfo(s,c).opening<=s.souls||c.kind==='heal'&&s.hp<=s.maxHp-3||c.statChoice);
 const score=(c:Card)=>distance(c)*1.0+(c.kind==='heal'?-4:c.statChoice?-2:rewardInfo(s,c).opening===0?-3:0);
 const target=!emergency?targets.sort((a,b)=>score(a)-score(b))[0]:undefined;
 if(target){const open=find(target.id,'reward-open');if(open)return open}
 const goal=pillar??(campaignExitLocked(s)?s.ring.find(c=>c.kind==='enemy'&&(c.elite||c.bossAnchor||c.ref==='dusk-oracle'))??s.ring.find(c=>c.kind==='enemy'&&c.ref!=='pale-pilgrim'):target??chosenExit);
 if(goal){const direct=opts.find(a=>a.id===goal.id&&['exit','take','attack','reward-open'].includes(a.action));if(direct)return direct;
 const o=(s.ring.indexOf(goal)-s.gap+n)%n;const right=s.ring[s.gap],left=s.ring[(s.gap+n-1)%n],toward=o<=n-1-o?right:left;
 return find(toward.id,'pass')??find(toward.id,'attack')??opts.find(c=>c.action==='exit')??opts.find(c=>c.action==='pass')??opts[0]!;
 }
 return campaignPolicy(s,opts,detours,ending);
}
export function policy(s:State):Command{if(s.rules>=18)return dungeonPolicy(s);const opts=legal(s);if(s.campaign)return campaignPolicy(s,opts);return opts.find(x=>x.action==='reward-choose')??opts.find(x=>x.action==='reward-abandon')??opts.find(x=>x.action==='equip')??opts.find(x=>x.action==='reward-open')??opts.find(x=>x.action==='stat-choose')??opts.find(x=>x.action==='take'&&s.ring.some(c=>c.id===x.id&&(c.kind==='heal'||isNeutral(s,c))))??opts.find(x=>x.action==='attack')??opts.find(x=>x.action==='exit'&&!s.ring.find(c=>c.id===x.id)?.ref)??opts.find(x=>x.action==='take'&&s.ring.find(c=>c.id===x.id)?.kind==='shrine')??opts.find(x=>x.action==='exit')??opts.find(x=>x.action==='pass'&&x.id===s.ring[s.gap]?.id)??opts[0]!}
export function simulate(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30=6){let s=start(seed,rules);while(s.status==='playing'&&s.turn<(s.campaign?900:200)&&s.log.length<(s.campaign?1800:400))s=transition(s,policy(s)).state;return s}


export function branchPolicy(s:State):Command{
 if(s.rules>=18)return dungeonPolicy(s,true,'dusk');if(s.campaign)return campaignPolicy(s,legal(s),true,'dusk');
 if(pendingReward(s))return policy(s);
 const opts=legal(s);
 if(s.rules>=9){const blessing=opts.find(c=>c.action==='stat-choose');if(blessing)return blessing}
 const gate=opts.find(c=>c.action==='exit'&&s.ring.find(x=>x.id===c.id)?.ref===(s.room===0?'sanctuary':'trial'));
 const shrine=opts.find(c=>c.action==='take'&&s.ring.find(x=>x.id===c.id)?.kind==='shrine');
 const heal=opts.find(c=>c.action==='take'&&s.ring.some(x=>x.id===c.id&&(x.kind==='heal'||isNeutral(s,x))));
 const gear=opts.find(c=>c.action==='equip'&&c.item==='moonward')??opts.find(c=>{if(c.action!=='equip'&&!(s.rules>=10&&c.action==='reward-open'&&!s.ring.find(x=>x.id===c.id)?.options))return false;const item=items.find(i=>i.id===(c.item??s.ring.find(x=>x.id===c.id)?.ref));const old=items.find(i=>i.id===s.gear[item!.slot]);return !old||(item!.stats.attack??0)>(old.stats.attack??0)||(item!.stats.armor??0)>(old.stats.armor??0)});
 if(s.room===0){if(gear&&!s.gear.weapon)return gear;return gate??opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 if(s.region==='sanctuary'){if(shrine&&!Object.values(s.boons).some(Boolean))return shrine;if(heal)return heal;if(gate&&Object.values(s.boons).some(Boolean))return gate;return opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 if(s.room===3&&!s.gear.armor){const armor=opts.find(c=>(c.action==='equip'||s.rules>=10&&c.action==='reward-open'&&!s.ring.find(x=>x.id===c.id)?.options)&&items.find(i=>i.id===(c.item??s.ring.find(x=>x.id===c.id)?.ref))?.slot==='armor');return armor??opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 return gear??opts.find(x=>x.action==='stat-choose')??opts.find(x=>x.action==='reward-open')??(s.hp<s.maxHp?heal:undefined)??opts.find(c=>c.action==='attack')??opts.find(c=>c.action==='exit')??opts.find(c=>c.action==='pass'&&c.id===neighbors(s).at(-1)?.id)??policy(s)
}
export function simulateBranch(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30=6){let s=start(seed,rules);while(s.status==='playing'&&s.turn<(s.campaign?900:200)&&s.log.length<(s.campaign?1800:400))s=transition(s,branchPolicy(s)).state;return s}
