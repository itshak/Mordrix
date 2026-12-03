// Correctness/economy study, not a performance benchmark or a full campaign.
import {mkdirSync,writeFileSync} from 'node:fs';
import {baseItems as items,rarityOf,soulYields} from '../packages/content/index.ts';
import {openReward,applyReward,rerollCost,campaignEconomy,demoEconomy,rarities,type RewardLedger,type RewardRarity,type EconomyProfile} from '../packages/engine/rewards.ts';
import {start,legal,neighbors,policy,branchPolicy,transition,rewardInfo,isRewardCard,restore,type State} from '../packages/engine/index.ts';
const count=process.env.STRESS==='1'?2000:200;
const seeds=Array.from({length:count},(_,i)=>Math.imul(i+1,2654435761)>>>0);
const emptyDepth=()=>({visits:0,income:0,spent:0,treasuresSeen:0,affordable:0,opened:0,freeOpened:0,strays:0,shops:0,purchases:0,rerolls:0,acquired:0,remaining:0,deaths:0});
type Depth=ReturnType<typeof emptyDepth>;
function sumDepth(a:Depth,b:Depth){for(const key of Object.keys(a) as (keyof Depth)[])a[key]+=b[key]}
const group=()=>({runs:0,won:0,lost:0,unfinished:0,zeroReward:0,totalBalance:0,items:new Set<string>(),depth:Array.from({length:16},emptyDepth)});
type Group=ReturnType<typeof group>;
const pack=(g:Group)=>({...g,items:[...g.items].sort(),depth:g.depth.map((d,i)=>({depth:i+1,...d}))});
const candidatePools=Object.fromEntries(rarities.map(r=>[r,items.filter(i=>rarityOf(i)===r).map(i=>i.id)])) as Record<RewardRarity,string[]>;
function synthetic(seed:number,profile:EconomyProfile,reroll:boolean){
 let ledger:RewardLedger={souls:0,rng:seed};let rng=seed,received=0,spent=0;
 const acquired=new Set<string>(),depth=Array.from({length:16},emptyDepth);
 const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 // Explicit hypothesis: 4 bands of four depths, 2–5 defeated enemies/depth,
 // yields sampled from authored enemies plus 0..3 depth-band income.
 for(let i=0;i<16;i++){
  const d=depth[i],tier=rarities[Math.floor(i/4)],n=2+Math.floor(random()*4),yields=Object.values(soulYields).filter(x=>x<20);
  d.visits++;for(let j=0;j<n;j++)d.income+=yields[Math.floor(random()*yields.length)]+Math.floor(i/4);
  ledger={...ledger,souls:ledger.souls+d.income};received+=d.income;
  const apply=(r:ReturnType<typeof applyReward>)=>{if(!r.accepted)throw Error('Rejected synthetic operation '+r.reason);for(const event of r.outcomes){if(event.type==='debit'){d.spent+=event.amount;spent+=event.amount}if(event.type==='acquire'){d.acquired++;acquired.add(event.item)}}ledger=r.state;if(ledger.souls<0||ledger.souls!==received-spent)throw Error('Synthetic ledger imbalance')};
  const visit=(kind:'treasure'|'corpse'|'shop')=>{
   const id=i+':'+kind,pool=candidatePools[tier];
   if(kind==='treasure'){d.treasuresSeen++;if(ledger.souls<profile[tier].opening)return;d.affordable++;d.opened++}
   else if(kind==='corpse')d.freeOpened++;else d.shops++;
   apply(openReward(ledger,{id,source:id,kind,rarity:tier,pool},profile));
   let s=ledger.session!;
   if(reroll&&kind!=='shop'&&ledger.souls>=rerollCost(s,profile)&&pool.some(x=>!s.offers.some(o=>o.item===x))){
    apply(applyReward(ledger,{session:id,revision:s.revision,action:'reroll'},profile,pool));d.rerolls++;s=ledger.session!;
   }
   for(const o of s.offers){
    if(ledger.session!.closed)break;
    if(ledger.souls<o.price)continue;
    apply(applyReward(ledger,{session:id,revision:s.revision,action:'choose',offer:o.id},profile,pool));if(kind==='shop')d.purchases++;
   }
   if(!ledger.session!.closed)apply(applyReward(ledger,{session:id,revision:s.revision,action:'abandon'},profile,pool));
  };
  visit('treasure');if(i%3===1)visit('corpse');if(i%4===3)visit('shop');
  d.remaining=ledger.souls;
 }
 return {depth,acquired,balance:ledger.souls};
}
function live(seed:number,run:(s:State)=>ReturnType<typeof policy>){
 let s=start(seed,10);
 const first=s.ring.find(c=>c.kind==='gear'&&items.find(i=>i.id===c.ref)?.slot==='weapon')?.ref??'unknown';
 const depth=Array.from({length:16},emptyDepth),acquired=new Set<string>(),seen=new Set<string>();depth[0].visits++;
 let received=0,spent=0;
 while(s.status==='playing'&&s.log.length<400&&s.turn<200){
  const d=depth[s.room];
  for(const c of neighbors(s)){
   if(!isRewardCard(s,c)||rewardInfo(s,c).kind!=='treasure'||seen.has(c.id))continue;
   seen.add(c.id);d.treasuresSeen++;if(s.souls>=rewardInfo(s,c).opening)d.affordable++;
  }
  const cmd=run(s);if(!cmd)throw Error('No legal policy action');
  const r=transition(s,cmd);if(!r.accepted)throw Error('Policy rejected '+JSON.stringify(cmd));
  if(cmd.action==='reward-open'){
   const kind=r.state.reward!.kind;if(kind==='treasure')d.opened++;else if(kind==='corpse')d.freeOpened++;else if(kind==='shop')d.shops++;else d.strays++;
  }
  if(cmd.action==='reward-reroll')d.rerolls++;
  for(const e of r.outcomes)if(e.type==='death'){received+=e.reward;d.income+=e.reward}
  for(const e of r.rewardOutcomes??[]){if(e.type==='debit'){spent+=e.amount;d.spent+=e.amount}if(e.type==='acquire'){d.acquired++;acquired.add(e.item);if(s.reward?.kind==='shop')d.purchases++}}
  if(r.state.souls!==received-spent||r.state.souls<0)throw Error('Live ledger imbalance');
  d.remaining=r.state.souls;if(r.state.room!==s.room)depth[r.state.room].visits++;
  s=r.state;
 }
 if(s.status==='lost')depth[s.room].deaths++;
 if(s.status==='playing')throw Error('Unfinished live economy simulation');
 if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Replay mismatch');
 return {first,depth,acquired,balance:s.souls,status:s.status};
}
function collect(g:Group,r:{depth:Depth[];acquired:Set<string>;balance:number;status?:string}){
 g.runs++;g.totalBalance+=r.balance;if(!r.acquired.size)g.zeroReward++;
 if(r.status==='won')g.won++;else if(r.status==='lost')g.lost++;else if(r.status==='playing')g.unfinished++;
 r.acquired.forEach(x=>g.items.add(x));r.depth.forEach((d,i)=>sumDepth(g.depth[i],d));
}
const syntheticReports:Record<string,unknown>={};
for(const [profileName,profile] of [['campaign',campaignEconomy],['demo',demoEconomy]] as const)for(const reroll of [false,true]){
 const g=group();for(const seed of seeds)collect(g,synthetic(seed,profile,reroll));
 syntheticReports[profileName+(reroll?'-one-reroll':'-conserve')]=pack(g);
}
// Deliberately seek affordable paid treasure before exiting a normal room.
// This is a coverage policy, not a claim of optimal gameplay.
function treasurePolicy(s:State):ReturnType<typeof policy>{
 const opts=legal(s),base=policy(s);
 if(s.reward&&!s.reward.closed){
  if(s.reward.kind==='treasure'&&s.reward.rerollCount===0){
   const reroll=opts.find(c=>c.action==='reward-reroll');if(reroll)return reroll;
  }
  return base;
 }
 const target=s.ring.find(c=>isRewardCard(s,c)&&rewardInfo(s,c).kind==='treasure'&&s.souls>=rewardInfo(s,c).opening);
 if(target&&s.region==='normal'){
  const opening=opts.find(c=>c.id===target.id&&c.action==='reward-open');if(opening)return opening;
  if(base?.action==='exit'){
   const n=s.ring.length,i=s.ring.findIndex(c=>c.id===target.id);
   const right=(i-s.gap+n)%n,left=(s.gap+n-1-i+n)%n;
   const card=s.ring[(right<=left?s.gap:s.gap+n-1)%n];
   const move=opts.find(c=>c.action==='pass'&&c.id===card.id);if(move)return move;
  }
 }
 return base;
}
const liveReports:Record<string,unknown>={};
for(const [name,run] of [['normal',policy],['branch',branchPolicy],['reward-seeking',treasurePolicy]] as const){
 const g=group(),byGear=new Map<string,Group>();
 for(const seed of seeds){const r=live(seed,run);collect(g,r);const gear=byGear.get(r.first)??group();collect(gear,r);byGear.set(r.first,gear)}
 if(name==='reward-seeking'&&(!g.depth.some(d=>d.opened)||!g.depth.some(d=>d.rerolls)))throw Error('Reward coverage policy did not exercise paid openings/rerolls');
 liveReports[name]={...pack(g),byStartingGear:Object.fromEntries([...byGear].map(([id,v])=>[id,pack(v)]))};
}
mkdirSync('reports',{recursive:true});
writeFileSync('reports/economy-study.json',JSON.stringify({seedCount:count,seedCorpus:'multiplicative-u32-v1',syntheticAssumptions:'16 hypothetical depths; four equal rarity bands; 2–5 kills/depth; one treasure/depth, corpse every third, merchant every fourth. No combat, deaths or full-campaign claim.',synthetic:syntheticReports,liveRules:10,live:liveReports},null,2));
for(const [name,r] of Object.entries(syntheticReports)){const g=r as ReturnType<typeof pack>;console.log(name,JSON.stringify({opened:g.depth.reduce((a,d)=>a+d.opened,0),seen:g.depth.reduce((a,d)=>a+d.treasuresSeen,0),meanBalance:g.totalBalance/count,uniqueItems:g.items.length}))}
for(const [name,r] of Object.entries(liveReports)){const g=r as ReturnType<typeof pack>;console.log(name,JSON.stringify({won:g.won,lost:g.lost,zeroReward:g.zeroReward,meanBalance:g.totalBalance/count,uniqueItems:g.items.length}))}
