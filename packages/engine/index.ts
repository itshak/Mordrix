import {availableItems} from '../content/index.ts';
import {modeContentVersion,challengeContentVersion,hasModifier,normalizeConfig,defaultConfig,dailySeed,effectiveEnemy,bossHalf,type RunConfig} from './modes.ts';
import {campaignContentVersion,enrichedCampaignContentVersion,createCampaign,generateCampaign,advanceCampaign,campaignName,campaignExitLocked,gateText,gateDescription,campaignPolicy,type Campaign} from './campaign.ts';
import {nextEnemyIntent,isNeutral,enemyDefense,type EnemyIntent} from './encounters.ts';
import {statChoices,describeDelta,type StatChoiceKind,type PrimaryStat} from './builds.ts';
import {openReward,applyReward,rerollCost,economyForRules,type RewardSession,type RewardLedger,type RewardOutcome,type RewardAction,type RewardRarity} from './rewards.ts';
import {enemies,dynamicEnemies,advancedEnemies,dynamicSoulYields,dynamicContentVersion,advancedContentVersion,items,legacyItems,itemPrice,contentVersion,expandedContentVersion,rarityOf,soulYields,type Slot,type Stats} from '../content/index.ts';
const itemById=new Map<string|undefined,typeof items[number]>(items.map(i=>[i.id,i]));
const enemyById=new Map<string|undefined,typeof enemies[number]>(enemies.map(e=>[e.id,e]));
export type Card={id:string;kind:'enemy'|'gear'|'heal'|'hazard'|'exit'|'curse'|'shrine';ref?:string;hp?:number;poison?:number;poisonSource?:string;frozen?:boolean;freezeTurns?:number;options?:string[];shop?:boolean;statChoice?:StatChoiceKind;countdown?:number;fleeAge?:number;guarded?:boolean;summoned?:boolean;spawned?:boolean;rewardRarity?:RewardRarity;freeReward?:boolean;bossCharge?:number;bossStage?:number};
export type Command={id:string;action:'attack'|'pass'|'equip'|'decline'|'take'|'exit'|'reroll'|'cast'|'read'|'reward-open'|'reward-choose'|'reward-reroll'|'reward-abandon'|'stat-choose';item?:string;session?:string;revision?:number;offer?:string;target?:string;atTurn?:number};
export type DamageKind='physical'|'piercing'|'curse'|'poison'|'explosion'|'reflect'|'hazard';
export type DamageEvent={type:'damage';source:string;target:string;kind:DamageKind;amount:number;mitigated:number;hpBefore:number;hpAfter:number;critical?:boolean;credit:string};
export type StatusEvent={type:'status';source:string;target:string;kind:'poison'|'shield'|'freeze';before:number;after:number};
export type OutcomeEvent=DamageEvent|StatusEvent|{type:'boss-phase';source:string;target:string;stage:number;charge:number}|{type:'spawn';source:string;target:string;ref:string}|{type:'stance';source:string;target:string;guarded:boolean}|{type:'movement';source:string;target:string;from:number;to:number}|{type:'countdown';source:string;target:string;before:number;after:number}|{type:'escape';source:string;target:string}|{type:'death';source:string;target:string;credit:string;reward:number}|{type:'heal';source:string;target:string;amount:number;hpBefore:number;hpAfter:number}|{type:'reaction';source:string;target:string;kind:'dodge'|'parry'|'stealth'|'curse-resist'};
export type Intent={source:string;target:string;kind:'strike'|'pass'|'explosion'|'poison'|'curse'|'reflect'|'hazard'|'cast'|'heal'|'move'|'countdown'|'escape'|'spawn'|'stance'|'boss-phase';conditional:boolean};
export type ChanceRoll={kind:'stealth'|'dodge'|'parry'|'critical'|'curse-resist';source:string;target:string;chance:number;value:number;success:boolean};
export type Preview={legal:boolean;action:Command;summary:string;intents:Intent[];outgoing?:{min:number;max:number;criticalChance:number};incoming?:{min:number;max:number};chances?:{stealth?:number;dodge?:number;parry?:number;curseResist?:number};poisonTick:number;lethalRisk:boolean|null;projectedHp?:{min:number;max:number};certainOutcomes?:OutcomeEvent[]};
export const ruleProfile={version:6,curseBase:50,curseCap:90,cursePerClarity:1,speedTie:'player-first'} as const;
export type Region="normal"|"sanctuary"|"trial";
export type State={version:2;rules:6|7|8|9|10|11|12|13|14|15|16;content:number;config?:RunConfig;campaign?:Campaign;permanent?:Partial<Record<PrimaryStat,number>>;spellCharge?:number;reward?:RewardSession;openedRewards?:RewardLedger['opened'];seed:number;rng:number;room:number;region:Region;route:Region[];boons:{attack:number;armor:number;clarity:number};turn:number;hp:number;maxHp:number;souls:number;spellReady:number;poison:number;poisonSource?:string;shield:number;gear:Partial<Record<Slot,string>>;ring:Card[];gap:number;status:'playing'|'won'|'lost';log:Command[];message:string};
export const roomNames=['The Ashen Gate','The Mire Below','The Ossuary','The Hollow Crown'];
export function roomName(s:State){return s.campaign?campaignName(s):s.region==='sanctuary'?'The Silent Sanctuary':s.region==='trial'?'The Thorn Crucible':roomNames[s.room]}
export function stats(s:State):Stats{const out:Stats={attack:4+s.boons.attack,armor:s.boons.armor,speed:3,evade:34,shield:0,clarity:s.boons.clarity,crit:0,dodge:0,health:hasModifier(s,'frail')?-4:0,stealth:0};for(const id of Object.values(s.gear)){const item=itemById.get(id);if(item)for(const k of Object.keys(item.stats) as (keyof Stats)[])out[k]+=item.stats[k]??0}if(s.permanent)for(const [key,value] of Object.entries(s.permanent))out[key as PrimaryStat]+=value;out.stealth=clamp(out.evade+out.stealth+Math.floor(out.speed/2),80);out.evade=out.stealth;out.dodge=clamp(out.dodge+Math.floor(out.speed/2),80);out.crit=clamp(out.crit+Math.floor(out.clarity/1.5),80);return out}
/** Preserve missing health across equipment replacement; stats.health is a bonus, not HP. */
export function equipmentHealth(s:State,item:typeof items[number]){
 const nextStats=stats({...s,gear:{...s.gear,[item.slot]:item.id}});
 const maxHp=Math.max(1,16+nextStats.health);
 const rawHp=s.hp+maxHp-s.maxHp;
 const hp=Math.max(0,Math.min(maxHp,rawHp));
 return {hp,maxHp,rawHp,lethal:hp===0,delta:maxHp-s.maxHp};
}
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n));
export function parryChance(defense:number,attack:number,piercing:number){if(defense<attack)return 0;if(!piercing)return 100;const x=defense-attack;return x>=20?80:x>=10?60:x>=8?50:x>=6?40:x>=4?30:x>=2?25:20}
export function curseChance(p:Stats){return clamp(ruleProfile.curseBase+p.clarity*ruleProfile.cursePerClarity,ruleProfile.curseCap)}
export function potionAmount(p:Stats){return 5+Math.max(0,Math.floor(p.clarity/2.5))}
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
export function start(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16=6,config:RunConfig=defaultConfig):State{const s:State={version:2,rules,content:rules===16?challengeContentVersion:rules===15?modeContentVersion:rules===14?enrichedCampaignContentVersion:rules===13?campaignContentVersion:rules===12?advancedContentVersion:rules===11?dynamicContentVersion:rules>=8?expandedContentVersion:contentVersion,seed:seed>>>0,rng:seed>>>0,room:0,region:"normal",route:["normal"],boons:{attack:0,armor:0,clarity:0},turn:0,hp:16,maxHp:16,souls:0,spellReady:0,poison:0,shield:0,gear:{light:"emberlight"},ring:[],gap:0,status:'playing',log:[],message:'The gate opens.'};if(rules>=9){s.permanent={};s.spellCharge=0}if(rules>=13)s.campaign=createCampaign();if(rules>=15){s.config=normalizeConfig(config,rules);if(s.config.mode==='daily'&&s.seed!==dailySeed(s.config.date!))throw Error('Daily seed mismatch');s.gear.light=s.config.light;s.maxHp=Math.max(1,16+stats(s).health);s.hp=s.maxHp;s.shield=stats(s).shield}generate(s);return s}
export function neighbors(s:State):Card[]{const n=s.ring.length;return n?[s.ring[(s.gap+n-1)%n],s.ring[s.gap%n]].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i):[]}
export function rewardInfo(s:State,c:Card){
 const kind=c.shop?'shop':s.rules>=10&&!c.options?'stray':(c.freeReward||s.region==='trial')?'corpse':'treasure';
 const rarity:RewardRarity=c.rewardRarity??(kind==='stray'?rarityOf(itemById.get(c.ref)!):c.shop?'rare':s.rules>=8&&c.options?.every(id=>rarityOf(itemById.get(id)!)==='legendary')?'legendary':s.region==='trial'?'epic':s.rules>=8&&s.room===2?'rare':'common');
 return {kind:kind as 'shop'|'corpse'|'treasure'|'stray',rarity,opening:kind==='treasure'?economyForRules(s.rules,s.config?.difficulty)[rarity].opening:0};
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
 const pool=reroll?catalogue.filter(i=>s.rules>=8&&!c.shop?rarityOf(i)===rewardInfo(s,c).rarity:!c.shop||i.rarity).map(i=>i.id):(c.options??(s.rules>=10&&c.kind==='gear'&&c.ref?[c.ref]:[]));
 return pool.filter(id=>{const i=itemById.get(id);return i&&s.gear[i.slot]!==id});
}
export function legal(s:State):Command[]{
 if(s.status!=='playing')return [];
 const session=pendingReward(s);
 if(session){
  const base={id:session.source,session:session.id,revision:session.revision};
  const c=s.ring.find(x=>x.id===session.source);
  if(!c)return [];
  return [...session.offers.filter(o=>!session.consumed.includes(o.id)&&o.price<=s.souls).map(o=>({...base,action:'reward-choose' as const,offer:o.id,item:o.item})),
   ...(!hasModifier(s,'sealed')&&session.kind!=='shop'&&session.kind!=='stray'&&s.souls>=rerollCost(session,economyForRules(s.rules,s.config?.difficulty))&&rewardPool(s,c,true).some(i=>!session.offers.some(o=>o.item===i))?[{...base,action:'reward-reroll' as const}]:[]),{...base,action:'reward-abandon'}];
 }
 return legacyLegal(s).flatMap(c=>{
  if(s.rules<7)return [c];
  if(s.rules>=9&&s.ring.find(x=>x.id===c.id)?.statChoice&&c.action==='take')return statChoices(s.ring.find(x=>x.id===c.id)!.statChoice!).map(choice=>({id:c.id,action:'stat-choose' as const,item:choice.id}));
  const card=s.ring.find(x=>x.id===c.id);
  if(!card||!isRewardCard(s,card))return [c];
  if(c.action==='pass'||c.action==='decline')return [c];
  return [];
 }).concat(s.rules>=7?neighbors(s).filter(c=>isRewardCard(s,c)&&!s.openedRewards?.some(x=>x.source===c.id)&&s.souls>=rewardInfo(s,c).opening&&rewardPool(s,c).length>0).map(c=>({id:c.id,action:'reward-open' as const})):[]);
}
function legacyLegal(s:State):Command[]{if(s.status!=='playing')return [];return neighbors(s).flatMap(c=>{const actions:Command['action'][]=c.kind==='enemy'?(isNeutral(s,c)?['take','pass']:s.rules>=11&&enemyById.get(c.ref)?.behavior==='blocker'?['attack']:['attack','pass']):c.kind==='gear'?['equip','decline','pass']:c.kind==='exit'?((s.campaign?campaignExitLocked(s):(s.room===3||s.region==='trial')&&s.ring.some(x=>x.kind==='enemy'&&!isNeutral(s,x)))?['pass']:['exit','pass']):['take','pass'];if(c.options){const choices:Command[]=c.options.filter(item=>!c.shop||s.souls>=itemPrice(itemById.get(item)!)).map(item=>({id:c.id,action:'equip',item}));return [...choices,{id:c.id,action:'decline'},{id:c.id,action:'pass'},...(!c.shop&&s.souls>=4?[{id:c.id,action:'reroll' as const}]:[])]}return actions.map(action=>({id:c.id,action}))})}
export const spellRecharge=3;
export function enemyIntents(s:State):EnemyIntent[]{return s.rules>=11&&s.status==='playing'?s.ring.flatMap(c=>{const intent=nextEnemyIntent(s,c,s.turn+1);return intent?[intent]:[]}):[]}
export function artifactActions(s:State):Command[]{
 if(s.status!=='playing'||pendingReward(s))return [];
 const out:Command[]=[];
 if(s.rules>=9){
  if(s.gear.spellbook==='tome'&&(s.spellCharge??0)>=spellRecharge)for(const c of neighbors(s).filter(c=>c.kind==='enemy'&&!isNeutral(s,c)))out.push({id:'spellbook',action:'cast',target:c.id,atTurn:s.turn});
  if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read',target:'player',atTurn:s.turn});
 }else{
  if(s.gear.spellbook==='tome'&&s.turn>=s.spellReady&&neighbors(s).some(c=>c.kind==='enemy'))out.push({id:'spellbook',action:'cast'});
  if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read'});
 }
 return out;
}
function sameCommand(a:Command,b:Command){return a.id===b.id&&a.action===b.action&&a.item===b.item&&a.session===b.session&&a.revision===b.revision&&a.offer===b.offer&&a.target===b.target&&a.atTurn===b.atTurn}
export function label(c:Card){if(c.kind==='exit'&&c.ref&&!['sanctuary','trial'].includes(c.ref))return gateText(c.ref);if(c.statChoice)return c.statChoice==='standard'?'Altar of Growth':c.statChoice==='compromise'?'Altar of Bargains':'Altar of Devotion';if(c.kind==='exit'&&c.ref==='sanctuary')return 'Sanctuary Gate';if(c.kind==='exit'&&c.ref==='trial')return 'Crucible Gate';if(c.kind==='shrine')return c.ref==='attack'?'Shrine of Might':c.ref==='armor'?'Shrine of Stone':'Shrine of Insight';if(c.shop)return 'Wandering Merchant';if(c.options)return 'Relic Cache';if(c.kind==='curse')return 'Cursed Chalice';return c.kind==='enemy'?enemyById.get(c.ref)!.name:c.kind==='gear'?itemById.get(c.ref)!.name:c.kind==='heal'?'Restorative Flask':c.kind==='hazard'?'Razor Bloom':'Descending Gate'}
export function symbol(c:Card){return c.kind==='enemy'?enemyById.get(c.ref)!.symbol:c.kind==='gear'?'⚔':c.kind==='shrine'?'✧':c.kind==='curse'?'☽':c.kind==='heal'?'✚':c.kind==='hazard'?'✷':'◈'}
function remove(s:State,id:string){const i=s.ring.findIndex(c=>c.id===id);if(i<0)return;s.ring.splice(i,1);if(i<s.gap)s.gap--;s.gap=s.ring.length?s.gap%s.ring.length:0}
function pass(s:State,i:number){const n=s.ring.length;s.gap=i===s.gap?(s.gap+1)%n:(s.gap+n-1)%n}
function resolve(state:State,cmd:Command,decide?:(chance:number)=>boolean,internal?:{keepCard:boolean}):{state:State;events:string[];outcomes:OutcomeEvent[];accepted:boolean;rewardOutcomes?:RewardOutcome[];rolls?:ChanceRoll[];reason?:string}{
 if(!decide&&!internal&&![...legal(state),...artifactActions(state)].some(c=>sameCommand(c,cmd)))return {state,events:['Illegal action'],outcomes:[],accepted:false,reason:'This action is no longer available.'};
 const s:State={...state,boons:{...state.boons},gear:{...state.gear},route:[...state.route],ring:state.ring.map(c=>({...c,...(c.options?{options:[...c.options]}:{})})),log:decide?state.log:[...state.log,{...cmd}]};const events:string[]=[],outcomes:OutcomeEvent[]=[],i=s.ring.findIndex(c=>c.id===cmd.id),c=s.ring[i],p=stats(s);s.turn++;
 const rolls:ChanceRoll[]=[];
 const roll=(chance:number,kind:ChanceRoll['kind'],source:string,target:string)=>{
  if(decide)return decide(chance);
  const value=random(s)*100,success=value<chance;
  if(s.rules>=16)rolls.push({kind,source,target,chance,value,success});
  return success;
 };
 const lethal=new Map<string,{source:string;credit:string}>();
 const damage=(source:string,target:Card|'player',kind:DamageKind,amount:number,credit=source,critical=false)=>{
  const isPlayer=target==='player',id=isPlayer?'player':target.id,before=isPlayer?s.hp:target.hp!;
  const shield=isPlayer&&kind!=='curse'?Math.min(s.shield,amount):0;
  if(shield)s.shield-=shield;
  const after=Math.max(kind==='curse'&&before>0?1:0,before-Math.max(0,amount-shield));
  if(isPlayer)s.hp=after;else target.hp=after;
  if(before>0&&after===0)lethal.set(id,{source,credit});
  outcomes.push({type:'damage',source,target:id,kind,amount,mitigated:amount-(before-after),hpBefore:before,hpAfter:after,credit,...(critical?{critical:true}:{})});
  if(isPlayer&&amount)events.push('Damage '+(before-after)+(shield?' (shield '+shield+')':'')+' · '+kind);
  return before-after;
 };
 const heal=(source:string,target:Card|'player',amount:number)=>{const before=target==='player'?s.hp:target.hp!;const max=target==='player'?s.maxHp:effectiveEnemy(s,enemyById.get(target.ref)!).hp;const after=Math.min(max,before+amount);if(target==='player')s.hp=after;else target.hp=after;outcomes.push({type:'heal',source,target:target==='player'?'player':target.id,amount:after-before,hpBefore:before,hpAfter:after});return after-before};
 const poison=(source:string,target:Card|'player',after:number)=>{const before=target==='player'?s.poison:target.poison??0;if(target==='player'){s.poison=after;if(after)s.poisonSource=source;else delete s.poisonSource}else{target.poison=after;if(after)target.poisonSource=source;else delete target.poisonSource}if(before!==after)outcomes.push({type:'status',source,target:target==='player'?'player':target.id,kind:'poison',before,after})};
 const drink=(source:string,target:Card|'player',kind:'normal'|'cursed',amount:number,resisted=false)=>{
  const player=target==='player';
  const effect=potionEffect(player?{id:'player',hp:s.hp,maxHp:s.maxHp,poison:s.poison}:{id:target.id,hp:target.hp!,maxHp:effectiveEnemy(s,enemyById.get(target.ref)!).hp,poison:target.poison??0},source,kind,amount,resisted);
  if(player){s.hp=effect.hp;s.poison=0;delete s.poisonSource}else{target.hp=effect.hp;target.poison=0;delete target.poisonSource}
  outcomes.push(...effect.outcomes);
  return effect;
 };
 const react=(source:string,target:string,kind:Extract<OutcomeEvent,{type:'reaction'}>['kind'])=>outcomes.push({type:'reaction',source,target,kind});
 const singleStrike=(e:typeof enemies[number],target:Card)=>{
  if(target.frozen)return;
  if(roll(p.dodge,'dodge',target.id,'player')){events.push('Dodged '+e.name);react(target.id,'player','dodge');return}
  const piercing=enemyPiercing(e,s.turn),physical=Math.max(0,e.attack-p.armor),parried=piercing>0&&roll(parryChance(p.armor,e.attack,piercing),'parry',target.id,'player');
  if(parried){events.push('Parried piercing');react(target.id,'player','parry')}
  const beforeHp=s.hp;damage(target.id,'player','physical',physical);if(piercing&&!parried)damage(target.id,'player','piercing',piercing);
  if(e.drain&&s.hp<beforeHp){const healed=heal(target.id,target,Math.min(e.drain,beforeHp-s.hp));if(healed>0)events.push(e.name+' drained '+healed+' HP')}
  if(e.poison&&s.hp>0)poison(target.id,'player',s.poison+e.poison);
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
     if(foe){const before=foe.freezeTurns??(foe.frozen?1:0);foe.frozen=true;foe.freezeTurns=Math.max(before,effect.amount);outcomes.push({type:'status',source:id,target:foe.id,kind:'freeze',before,after:foe.freezeTurns});events.push(item!.name+' freezes '+label(foe))}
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
  if(s.ring.length>=16)return;
  const id=source.id+':'+suffix;
  if(s.ring.some(c=>c.id===id))return;
  const at=Math.max(0,Math.min(index,s.ring.length));
  if(at<s.gap)s.gap++;
  s.ring.splice(at,0,{id,kind:'enemy',ref,hp:effectiveEnemy(s,enemyById.get(ref)!).hp,spawned:true});
  outcomes.push({type:'spawn',source:source.id,target:id,ref});events.push(label(source)+' spawns '+enemyById.get(ref)!.name);
 };
 // Resolve one death at a time in ring order. Capture adjacency before removal.
 const deaths=()=>{while(true){const dead=s.ring.find(x=>x.kind==='enemy'&&x.hp!<=0);if(!dead)break;const e=effectiveEnemy(s,enemyById.get(dead.ref)!);const idx=s.ring.indexOf(dead);const adjacent=[s.ring[(idx+s.ring.length-1)%s.ring.length],s.ring[(idx+1)%s.ring.length]];const nearPlayer=neighbors(s).some(x=>x.id===dead.id);const cause=lethal.get(dead.id)??{source:'environment',credit:'environment'};remove(s,dead.id);const reward=(s.rules>=11&&cause.credit==='self-detonation'||s.rules>=12&&(dead.spawned||isNeutral(s,dead)))?0:Math.max(1,Math.round((s.rules>=8?(soulYields[e.id]??dynamicSoulYields[e.id]):e.hp)*(1+Math.max(0,p.clarity)*.035)*(hasModifier(s,'relentless')?.5:1)));s.souls+=reward;outcomes.push({type:'death',source:cause.source,target:dead.id,credit:cause.credit,reward});events.push(e.name+' falls','+'+reward+' souls');if(cause.credit==='player'&&!(s.rules>=12&&(dead.spawned||isNeutral(s,dead))))trigger('kill');if(s.rules>=12&&e.behavior==='split'&&!dead.frozen){spawn(dead,'husk',idx,'split-a');spawn(dead,'wisp',idx+1,'split-b')}if(e.blast&&!dead.frozen){events.push('Explosion');if(nearPlayer)damage(dead.id,'player','explosion',e.blast,cause.credit);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy'&&x.hp!>0)damage(dead.id,x,'explosion',e.blast,cause.credit==='self-detonation'?'environment':cause.credit)}}};
 let pendingExit=false;
 if(cmd.action==='cast'){if(s.rules>=9)s.spellCharge=0;else s.spellReady=s.turn+3;for(const foe of neighbors(s).filter(x=>x.kind==='enemy'&&(s.rules<9||x.id===cmd.target))){const amount=s.rules>=9?5:3;damage('spellbook',foe,'piercing',amount,'player');events.push('Embers hit '+label(foe)+' for '+amount)}deaths()}
 else if(cmd.action==='read'){delete s.gear.scroll;outcomes.push({type:'status',source:'scroll',target:'player',kind:'shield',before:s.shield,after:s.shield+4});s.shield+=4;poison('scroll','player',0);events.push('Ward Sigil: +4 shield, poison cleansed')}
 else if(cmd.action==='reroll'){s.souls-=4;if(!decide){const pool=legacyItems.filter(i=>!c.options!.includes(i.id)&&s.gear[i.slot]!==i.id);c.options=[];while(c.options.length<3&&pool.length){const index=Math.floor(random(s)*pool.length);c.options.push(pool.splice(index,1)[0].id)}c.ref=c.options[0];}events.push('Cache rerolled for 4 souls')}
 else if(isNeutral(s,c)){
  if(cmd.action==='pass'){pass(s,i);events.push('Passed peacefully')}
  else{drink(c.id,'player','normal',3);remove(s,c.id);events.push('Pilgrim offered a blessing')}
 }
 else if(c.kind==='enemy'){const e=effectiveEnemy(s,enemyById.get(c.ref)!);
 if(cmd.action==='pass'){if(c.frozen||roll(p.stealth,'stealth','player',c.id)){events.push('Sneaked past '+e.name);react('player',c.id,'stealth')}else strike(e,c);pass(s,i)}
 else {const deal=(n:number,critical:boolean)=>damage('player',c,'physical',n,'player',critical);const hit=()=>{if(s.rules>=9&&s.gear.spellbook==='tome')s.spellCharge=Math.min(spellRecharge,(s.spellCharge??0)+1);const raw=p.attack-enemyDefense(s,c);const critical=raw>0&&roll(p.crit,'critical','player',c.id);const dealt=Math.max(1,raw)*(critical?2:1);const reflected=s.rules>=12&&e.behavior==='stance'&&c.guarded&&!c.frozen?2:0;deal(dealt,critical);trigger('hit',c);if(c.frozen&&c.hp!>0){delete c.frozen;const remaining=c.freezeTurns??1;delete c.freezeTurns;outcomes.push({type:'status',source:'player',target:c.id,kind:'freeze',before:remaining,after:0})}events.push('Struck '+e.name+' for '+dealt+(critical?' (critical)':''));if(e.thorns||reflected){const thorns=(e.thorns??0)+reflected;damage(c.id,'player','reflect',thorns);events.push((reflected?'Reflection ':'Thorns ')+thorns)}};if(p.speed>=e.speed){hit();if(c.hp!>0&&s.hp>0)strike(e,c)}else{strike(e,c);if(s.hp>0)hit()}deaths()}
 }else if(cmd.action==='pass'){pass(s,i);events.push('Passed '+label(c))}
 else if(c.kind==='gear'){if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;if(c.shop&&!internal){const cost=itemPrice(item);s.souls-=cost;events.push('Spent '+cost+' souls')}const health=equipmentHealth(s,item);s.gear[item.slot]=item.id;if(item.slot==='spellbook'){s.spellReady=s.turn;if(s.rules>=9)s.spellCharge=spellRecharge;}const updated=stats(s);s.hp=health.hp;s.maxHp=health.maxHp;if(health.lethal)lethal.set('player',{source:item.id,credit:'equipment'});s.shield=Math.max(0,s.shield+updated.shield-p.shield);events.push('Equipped '+item.name)}else events.push('Declined '+label(c));if(!internal?.keepCard)remove(s,c.id)}
 else if(c.kind==='heal'){drink(c.id,'player','normal',potionAmount(p));events.push('Restored health');remove(s,c.id)}
 else if(c.kind==='shrine'&&c.statChoice&&cmd.action==='stat-choose'){
  const choice=statChoices(c.statChoice).find(x=>x.id===cmd.item)!;
  s.permanent={...s.permanent};for(const [key,value] of Object.entries(choice.delta)){const k=key as PrimaryStat;s.permanent[k]=(s.permanent[k]??0)+value}
  const maxHp=Math.max(1,16+stats(s).health);s.hp=Math.max(0,Math.min(maxHp,s.hp+maxHp-s.maxHp));s.maxHp=maxHp;
  events.push('Permanent change: '+describeDelta(choice.delta));remove(s,c.id);
 }
 else if(c.kind==='shrine'){const stat=c.ref as keyof State['boons'];s.boons[stat]+=stat==='clarity'?2:1;events.push('Permanent blessing: +'+(stat==='clarity'?2:1)+' '+stat);for(const altar of s.ring.filter(x=>x.kind==='shrine'))remove(s,altar.id)}
 else if(c.kind==='curse'){const before=s.hp;const resisted=roll(curseChance(p),'curse-resist',c.id,'player');drink(c.id,'player','cursed',7,resisted);if(resisted)events.push('Curse resisted: healed up to 7');else{const lost=before-s.hp;events.push('Damage '+lost+' · curse','Curse: lost '+lost+' health')}remove(s,c.id)}
 else if(c.kind==='hazard'){damage(c.id,'player','hazard',3);events.push('Razor Bloom');remove(s,c.id)}
 else if(c.kind==='exit'){pendingExit=true}
 if(s.rules>=11&&!pendingExit&&s.hp>0){
  const actors=s.ring.filter(x=>x.kind==='enemy').map(x=>x.id);
  for(const id of actors){
   if(s.hp<=0)break;
   const actor=s.ring.find(x=>x.id===id);
   if(!actor||actor.hp!<=0)continue;
   const intent=nextEnemyIntent(s,actor,s.turn);
   if(s.rules>=12&&actor.frozen&&actor.freezeTurns!==undefined){
    const before=actor.freezeTurns;actor.freezeTurns=Math.max(0,before-1);
    outcomes.push({type:'status',source:'freeze',target:id,kind:'freeze',before,after:actor.freezeTurns});
    if(!actor.freezeTurns){delete actor.freezeTurns;delete actor.frozen;events.push(label(actor)+' thaws')}
    continue;
   }
   if(!intent)continue;
   if(intent.kind==='move'){
    const from=s.ring.indexOf(actor),to=intent.to!;
    [s.ring[from],s.ring[to]]=[s.ring[to],s.ring[from]];
    outcomes.push({type:'movement',source:id,target:id,from,to});events.push(label(actor)+' '+(intent.reason==='flee'?'flees':intent.reason==='teleport'?'teleports':'advances'));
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
    if(intent.kind==='boss-release'){damage(id,'player','piercing',intent.amount!,id);events.push('Regent releases radiance')}
    else if(intent.kind==='boss-charge')events.push('Regent charges radiance');
    else{if(intent.stage===1){spawn(actor,'sentinel',s.ring.indexOf(actor)+1,'court-veil');events.push('Oracle summons the veil court')}else{spawn(actor,'thorn',s.ring.indexOf(actor)+1,'court-a');spawn(actor,'lancer',s.ring.indexOf(actor)+2,'court-b');events.push('Oracle summons the blood court')}}
   }
   if(intent.kind==='ranged'){damage(id,'player','piercing',intent.amount!,id);events.push(label(actor)+' fires')}
   if(intent.kind==='escape'){remove(s,id);outcomes.push({type:'escape',source:id,target:id});events.push(label(actor)+' escaped with its loot')}
   else if(!actor.frozen&&enemyById.get(actor.ref)?.behavior==='flee')actor.fleeAge=(actor.fleeAge??0)+1;
  }
 }
 if(s.poison>0&&s.hp>0){const source=s.poisonSource??'environment';damage(source,'player','poison',s.poison);poison(source,'player',s.poison-1);events.push('Poison tick')}
 for(const foe of s.ring.filter(x=>x.kind==='enemy'&&x.hp!>0&&(x.poison??0)>0)){const source=foe.poisonSource??'environment';const amount=foe.poison!;damage(source,foe,'poison',amount,source);events.push(label(foe)+' poison tick '+amount);poison(source,foe,amount-1)}deaths();
 if(s.hp<=0){s.status='lost';const cause=lethal.get('player')??{source:'environment',credit:'environment'};outcomes.push({type:'death',target:'player',...cause,reward:0});events.push('You fell in '+roomName(s))}
 else if(pendingExit){if(s.campaign){events.push(advanceCampaign(s,c,!!decide))}else if(s.room===3){s.status='won';events.push('Escaped the Hollow Crown')}else{s.room++;s.region=c.ref==='sanctuary'?'sanctuary':c.ref==='trial'?'trial':'normal';s.route.push(s.region);if(!decide)generate(s);events.push('Descended into '+roomName(s))}}
 s.message=events.join('. ');return {state:s,events,outcomes,accepted:true,...(rolls.length?{rolls}:{})}
}
function resolveCommand(state:State,cmd:Command,decide?:(chance:number)=>boolean):ReturnType<typeof resolve>{
 if(!cmd.action.startsWith('reward-'))return resolve(state,cmd,decide);
 const invalid={state,events:['Illegal reward action'],outcomes:[],accepted:false,reason:'This reward offer is no longer available. Check the price and current offers.'};
 if(!legal(state).some(x=>sameCommand(x,cmd)))return invalid;
 const c=state.ring.find(x=>x.id===cmd.id)!;
 const ledger:RewardLedger={souls:state.souls,rng:state.rng,session:state.reward,opened:state.openedRewards};
 // Opening and rerolling are never simulated by forecasts: they would expose hidden RNG.
 if(decide&&(cmd.action==='reward-open'||cmd.action==='reward-reroll'))return {state,events:[],outcomes:[],accepted:true};
 const info=rewardInfo(state,c);
 const r=cmd.action==='reward-open'?openReward(ledger,{id:'reward:'+c.id,source:c.id,kind:info.kind,rarity:info.rarity,pool:rewardPool(state,c),...(state.rules>=8&&c.shop?{prices:Object.fromEntries(items.map(i=>[i.id,economyForRules(state.rules,state.config?.difficulty)[rarityOf(i)].shop]))}:{})},economyForRules(state.rules,state.config?.difficulty)):
 applyReward(ledger,{session:cmd.session!,revision:cmd.revision!,action:cmd.action==='reward-choose'?'choose':cmd.action==='reward-reroll'?'reroll':'abandon',...(cmd.offer?{offer:cmd.offer}:{})} as RewardAction,economyForRules(state.rules,state.config?.difficulty),rewardPool(state,c,true));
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
 if(cmd.action==='reward-reroll')return 'Reroll · '+rerollCost(s.reward!,economyForRules(s.rules,s.config?.difficulty))+' souls · no combat turn';
 if(cmd.action==='reward-abandon')return 'Abandon reward'+(s.reward?.kind==='shop'?' · no combat turn':' · commits one turn');
 if(cmd.action==='reward-choose'){const offer=s.reward!.offers.find(x=>x.id===cmd.offer)!;const item=itemById.get(offer.item)!;const health=equipmentHealth(s,item);return 'Equip '+item.name+' · '+offer.price+' souls · Health '+s.hp+'/'+s.maxHp+' → '+health.hp+'/'+health.maxHp+(health.lethal?' · FATAL EQUIPMENT CHANGE':'');}
 if(cmd.action==='cast'&&s.rules>=9)return 'Deal 5 piercing damage to '+label(s.ring.find(c=>c.id===cmd.target)!)+' · recharge after 3 executed attacks';
 if(cmd.action==='cast')return 'Deal 3 piercing damage to each adjacent enemy. Recharge after 3 turns.';
 if(cmd.action==='read')return 'Consume scroll: gain 4 shield and cleanse poison.';
 if(cmd.action==='reroll')return 'Spend 4 souls for three new relic choices.';
 const c=s.ring.find(x=>x.id===cmd.id)!,p=stats(s);
 if(c.kind==='exit'&&cmd.action==='exit')return s.campaign?gateDescription(c.ref,s.rules>=14):c.ref==='sanctuary'?'Safe route: healing and one permanent blessing. No merchant or combat.':c.ref==='trial'?'Dangerous route: defeat all three creatures to leave; choose a powerful relic.':'Descend to the next dungeon.';
 if(c.statChoice&&cmd.action==='stat-choose')return 'Permanent '+describeDelta(statChoices(c.statChoice).find(x=>x.id===cmd.item)!.delta);
 if(c.kind==='shrine'&&cmd.action==='take')return 'Permanent +'+(c.ref==='clarity'?2:1)+' '+c.ref+'. Other shrines disappear.';
 if(c.kind==='curse'&&cmd.action==='take')return curseChance(p)+'% chance to heal 7 HP; otherwise lose up to 3 HP (nonlethal, ignores shield). Cleanses poison.';
 if(isNeutral(s,c))return cmd.action==='take'?'Accept blessing: heal 3 HP and cleanse poison.':'Pass peacefully';
 if(c.kind==='enemy'){
 const e=effectiveEnemy(s,enemyById.get(c.ref)!);const piercing=enemyPiercing(e,s.turn+1);const harm=Math.max(0,(Math.max(0,e.attack-p.armor)+piercing)*(s.rules>=12&&(e.behavior==='multi-hit'||s.rules>=14&&e.behavior==='dusk-boss'&&bossHalf(s,c,enemyById.get(c.ref)!))?2:1)-s.shield);const defense=enemyDefense(s,c),damage=Math.max(1,p.attack-defense);const poison=(s.poison||e.poison)?' · Poison risk':'';const parry=piercing?' · '+piercing+' piercing · '+parryChance(p.armor,e.attack,piercing)+'% parry':'';
 if(cmd.action==='pass'&&c.frozen)return 'Frozen creature · safe passage (other effects may still harm).';
 if(cmd.action==='pass')return (c.frozen?100:p.stealth)+'% stealth · '+p.dodge+'% dodge · Up to '+harm+' damage'+parry+poison;
 return 'Deal '+damage+(p.crit&&p.attack>defense?' / '+damage*2+' critical ('+p.crit+'%)':'')+' · '+(p.speed>=e.speed?'You strike first':'Enemy strikes first')+' · '+(p.speed>=e.speed&&damage>=c.hp!?'No counterattack':'Up to '+harm+' return damage')+(e.blast&&!c.frozen?' · Explosion '+e.blast:'')+(e.thorns?' · Thorns '+e.thorns+' even on kill':'')+(s.rules>=12&&e.behavior==='stance'&&c.guarded&&!c.frozen?' · Reflects 2':'')+(s.rules>=14&&e.behavior==='dusk-boss'?' · Two strikes below half health':s.rules>=12&&e.behavior==='multi-hit'?' · Two strikes':'')+(e.drain?' · Drain up to '+e.drain+' HP':'')+parry+poison;
 }
 if(cmd.action==='pass')return 'Pass '+label(c);
 if(cmd.action==='decline')return 'Decline '+label(c);
 if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;const updated=stats({...s,gear:{...s.gear,[item.slot]:item.id}});const health=equipmentHealth(s,item);return 'Equip '+item.name+' · Health '+s.hp+'/'+s.maxHp+' → '+health.hp+'/'+health.maxHp+(health.lethal?' · FATAL EQUIPMENT CHANGE':'')+' · '+Object.entries(updated).filter(([k,v])=>k!=='evade'&&k!=='health'&&v!==p[k as keyof Stats]).map(([k,v])=>k+' '+p[k as keyof Stats]+' → '+v).join(', ')}
 if(c.kind==='heal')return 'Restore up to '+potionAmount(p)+' HP and cleanse poison.';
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
 if(cmd.action==='reward-open'||cmd.action==='reward-reroll'||cmd.action==='reward-abandon'&&s.reward?.kind==='shop'){result.poisonTick=0;result.lethalRisk=false;result.projectedHp={min:s.hp,max:s.hp};return result;}
 if(c?.kind==='curse'&&cmd.action==='take')result.chances={curseResist:curseChance(p)};
 else if(c?.kind==='enemy'&&!isNeutral(s,c)){
  const e=effectiveEnemy(s,enemyById.get(c.ref)!),piercing=enemyPiercing(e,s.turn+1),hit=Math.max(1,p.attack-enemyDefense(s,c)),crit=p.attack>enemyDefense(s,c)?p.crit:0;
  const attack=cmd.action==='attack';
  if(attack)result.outgoing={min:hit,max:crit?hit*2:hit,criticalChance:crit};
  result.chances={dodge:p.dodge,parry:parryChance(p.armor,e.attack,piercing),...(attack?{}:{stealth:c.frozen?100:p.stealth})};
 }
 // Enumerate only boolean combat decisions, never generate new cards or sample the saved RNG.
 // Each currently implemented command has at most four decisions. A guard keeps extensions bounded.
 const missing=Symbol('decision'),branches:ReturnType<typeof resolve>[]=[];
 const visit=(path:boolean[])=>{let cursor=0;try{branches.push(resolveCommand(s,cmd,chance=>{if(chance<=0)return false;if(chance>=100)return true;if(cursor===path.length)throw missing;return path[cursor++]}))}catch(e){if(e!==missing)throw e;if(path.length>=8)throw Error('Preview decision limit exceeded');visit([...path,false]);visit([...path,true])}};
 visit([]);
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
 if(tick)result.summary+=' · Current poison tick '+tick;
 return result;
}
export function forecast(s:State,cmd:Command):string{return preview(s,cmd).summary}
export function restore(raw:string):State{const parsed=JSON.parse(raw) as State;if(parsed.version!==2||(![6,7,8,9,10,11,12,13,14,15,16].includes(parsed.rules))||parsed.content!==(parsed.rules===16?challengeContentVersion:parsed.rules===15?modeContentVersion:parsed.rules===14?enrichedCampaignContentVersion:parsed.rules===13?campaignContentVersion:parsed.rules===12?advancedContentVersion:parsed.rules===11?dynamicContentVersion:parsed.rules>=8?expandedContentVersion:contentVersion)||!Number.isInteger(parsed.seed)||!Array.isArray(parsed.log)||parsed.log.length>100000)throw Error('Incompatible save');let s=start(parsed.seed,parsed.rules,parsed.config);for(const c of parsed.log){const r=transition(s,c);if(!r.accepted)throw Error('Invalid replay');s=r.state}if(JSON.stringify(s)!==JSON.stringify(parsed))throw Error('Save state does not match replay');return s}
export function policy(s:State):Command{const opts=legal(s);if(s.campaign)return campaignPolicy(s,opts);return opts.find(x=>x.action==='reward-choose')??opts.find(x=>x.action==='reward-abandon')??opts.find(x=>x.action==='equip')??opts.find(x=>x.action==='reward-open')??opts.find(x=>x.action==='stat-choose')??opts.find(x=>x.action==='take'&&s.ring.some(c=>c.id===x.id&&(c.kind==='heal'||isNeutral(s,c))))??opts.find(x=>x.action==='attack')??opts.find(x=>x.action==='exit'&&!s.ring.find(c=>c.id===x.id)?.ref)??opts.find(x=>x.action==='take'&&s.ring.find(c=>c.id===x.id)?.kind==='shrine')??opts.find(x=>x.action==='exit')??opts.find(x=>x.action==='pass'&&x.id===s.ring[s.gap]?.id)??opts[0]!}
export function simulate(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16=6){let s=start(seed,rules);while(s.status==='playing'&&s.turn<(s.campaign?900:200)&&s.log.length<(s.campaign?1800:400))s=transition(s,policy(s)).state;return s}


export function branchPolicy(s:State):Command{
 if(s.campaign)return campaignPolicy(s,legal(s),true,'dusk');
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
export function simulateBranch(seed:number,rules:6|7|8|9|10|11|12|13|14|15|16=6){let s=start(seed,rules);while(s.status==='playing'&&s.turn<(s.campaign?900:200)&&s.log.length<(s.campaign?1800:400))s=transition(s,branchPolicy(s)).state;return s}
