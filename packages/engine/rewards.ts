/** M2 pure reward-session core. Integration with run journal and UI is a separate step. */
export const rarities=['common','rare','epic','legendary'] as const;
export type RewardRarity=typeof rarities[number];
export type RewardKind='treasure'|'corpse'|'stray'|'shop';
export type EconomyTier={opening:number;firstReroll:number;increment:number;shop:number};
export type EconomyProfile=Readonly<Record<RewardRarity,EconomyTier>>;
export const campaignEconomy:EconomyProfile={
 common:{opening:20,firstReroll:0,increment:2,shop:15},
 rare:{opening:40,firstReroll:3,increment:3,shop:30},
 epic:{opening:75,firstReroll:6,increment:6,shop:60},
 legendary:{opening:160,firstReroll:20,increment:20,shop:100}
};
// Provisional four-room values, pending economy simulations. Never substitute campaign prices silently.
export const demoEconomy:EconomyProfile={
 common:{opening:4,firstReroll:0,increment:1,shop:5},
 rare:{opening:8,firstReroll:2,increment:2,shop:8},
 epic:{opening:12,firstReroll:4,increment:3,shop:12},
 legendary:{opening:20,firstReroll:8,increment:5,shop:18}
};
// Initial live 16-depth calibration, distinct from reference-inspired anchors.
export const liveCampaignEconomy:EconomyProfile={
 common:{opening:9,firstReroll:0,increment:2,shop:9},
 rare:{opening:16,firstReroll:2,increment:3,shop:15},
 epic:{opening:28,firstReroll:5,increment:4,shop:25},
 legendary:{opening:48,firstReroll:10,increment:8,shop:40}
};
export function economyForRules(rules:number,difficulty?:'story'|'normal'|'harsh',mode?:'campaign'|'daily'):EconomyProfile{
 const tuned=rules>=27&&mode!=='daily';
 const base=tuned?{...campaignEconomy,epic:{opening:65,firstReroll:5,increment:5,shop:55},legendary:{opening:125,firstReroll:15,increment:15,shop:90}}:rules>=17?campaignEconomy:rules>=14?liveCampaignEconomy:demoEconomy;
 if(rules<15||!difficulty||difficulty==='normal')return base;
 const factor=difficulty==='story'?.8:tuned?1.05:1.2;
 return Object.fromEntries(rarities.map(r=>[r,Object.fromEntries(Object.entries(base[r]).map(([k,n])=>[k,n===0?0:Math.max(1,Math.round(n*factor))]))])) as EconomyProfile;
}
export type Offer={id:string;item:string;price:number};
export type RewardSession={id:string;source:string;kind:RewardKind;rarity:RewardRarity;revision:number;rerollCount:number;openingPaid:number;offers:Offer[];consumed:string[];closed:boolean};
export type RewardLedger={souls:number;rng:number;session?:RewardSession;opened?:Array<{id:string;source:string}>};
export type RewardOutcome={type:'debit';amount:number}|{type:'offer';revision:number;offers:Offer[]}|{type:'acquire';item:string;offerId:string}|{type:'close';reason:'chosen'|'abandoned'|'sold-out'};
export type RewardResult={accepted:boolean;state:RewardLedger;outcomes:RewardOutcome[];reason?:string;commitsTurn:boolean};
export type OpenReward={source:string;id:string;kind:RewardKind;rarity:RewardRarity;pool:readonly string[];prices?:Readonly<Record<string,number>>};
export type RewardAction={session:string;revision:number;action:'choose';offer:string}|{session:string;revision:number;action:'reroll'|'abandon'};
const reject=(state:RewardLedger,reason:string):RewardResult=>({accepted:false,state,outcomes:[],reason,commitsTurn:false});
const validMoney=(n:number)=>Number.isSafeInteger(n)&&n>=0;
function sample(pool:readonly string[],rng:number,count:number){
 const candidates=[...new Set(pool)].filter(Boolean),chosen:string[]=[];
 while(chosen.length<count&&candidates.length){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const i=Math.floor(rng/4294967296*candidates.length);chosen.push(candidates.splice(i,1)[0]!)}
 return {rng,chosen};
}
function makeOffers(session:string,revision:number,items:readonly string[],price:number):Offer[]{return items.map((item,i)=>({id:session+':'+revision+':'+i,item,price}))}
export function rerollCost(session:RewardSession,profile:EconomyProfile){const tier=profile[session.rarity];return tier.firstReroll+session.rerollCount*tier.increment}
export function openReward(state:RewardLedger,request:OpenReward,profile:EconomyProfile):RewardResult{
 if(!validMoney(state.souls)||!request.id||!request.source||!rarities.includes(request.rarity))return reject(state,'invalid request');
 const old=state.session;
 if(old?.id===request.id||old?.source===request.source||state.opened?.some(x=>x.id===request.id||x.source===request.source))return reject(state,'already opened; inspect existing session');
 if(old&&!old.closed)return reject(state,'session pending');
 const tier=profile[request.rarity],cost=request.kind==='treasure'?tier.opening:0;
 if(!validMoney(cost)||state.souls<cost)return reject(state,'insufficient souls');
 const picked=sample(request.pool,state.rng,request.kind==='stray'?1:2);
 if(!picked.chosen.length)return reject(state,'empty pool');
 const offers=makeOffers(request.id,0,picked.chosen,request.kind==='shop'?tier.shop:0).map(o=>request.kind==='shop'&&request.prices?{...o,price:request.prices[o.item]??o.price}:o);
 if(offers.some(o=>!validMoney(o.price)))return reject(state,'invalid offer price');
 const session:RewardSession={id:request.id,source:request.source,kind:request.kind,rarity:request.rarity,revision:0,rerollCount:0,openingPaid:cost,offers,consumed:[],closed:false};
 return {accepted:true,state:{...state,souls:state.souls-cost,rng:picked.rng,session,opened:[...(state.opened??[]),{id:request.id,source:request.source}]},outcomes:[...(cost?[{type:'debit' as const,amount:cost}]:[]),{type:'offer',revision:0,offers}],commitsTurn:false};
}
export function applyReward(state:RewardLedger,cmd:RewardAction,profile:EconomyProfile,pool:readonly string[],singleShopPurchase=false):RewardResult{
 const s=state.session;
 if(!s||s.closed||s.id!==cmd.session||s.revision!==cmd.revision||!validMoney(state.souls))return reject(state,'stale or closed session');
 if(cmd.action==='abandon')return {accepted:true,state:{...state,session:{...s,closed:true}},outcomes:[{type:'close',reason:'abandoned'}],commitsTurn:s.kind!=='shop'};
 if(cmd.action==='reroll'){
  if(s.kind!=='treasure'&&s.kind!=='corpse')return reject(state,'cannot reroll');
  const cost=rerollCost(s,profile);
  if(!validMoney(cost)||state.souls<cost)return reject(state,'insufficient souls');
  const previous=new Set(s.offers.map(o=>o.item)),alternatives=pool.filter(i=>!previous.has(i));
  // No identical reroll and no unbounded retries; a small pool may yield one offer.
  const picked=sample(alternatives,state.rng,2);
  if(!picked.chosen.length)return reject(state,'no alternative offers');
  const revision=s.revision+1,offers=makeOffers(s.id,revision,picked.chosen,0);
  return {accepted:true,state:{souls:state.souls-cost,rng:picked.rng,session:{...s,revision,rerollCount:s.rerollCount+1,offers,consumed:[]}},outcomes:[...(cost?[{type:'debit' as const,amount:cost}]:[]),{type:'offer',revision,offers}],commitsTurn:false};
 }
 if(cmd.action!=='choose')return reject(state,'invalid action');
 const offer=s.offers.find(o=>o.id===cmd.offer);
 if(!offer||s.consumed.includes(offer.id)||!validMoney(offer.price)||state.souls<offer.price)return reject(state,'invalid or unaffordable offer');
 const consumed=[...s.consumed,offer.id],closed=s.kind!=='shop'||singleShopPurchase||consumed.length===s.offers.length;
 return {accepted:true,state:{...state,souls:state.souls-offer.price,session:{...s,consumed,closed}},outcomes:[...(offer.price?[{type:'debit' as const,amount:offer.price}]:[]),{type:'acquire',item:offer.item,offerId:offer.id},...(closed?[{type:'close' as const,reason:s.kind==='shop'?'sold-out' as const:'chosen' as const}]:[])],commitsTurn:true};
}
