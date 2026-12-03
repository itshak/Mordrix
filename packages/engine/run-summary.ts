import {start,transition,stats,curseChance,roomName,label,type Card,type State,type ChanceRoll} from './index.ts';
import {items,enemies,type Slot} from '../content/index.ts';
import {runScore,depthCount} from './modes.ts';
import {eliteTitles} from './reference-effects.ts';
import {visitNames,regions} from './campaign.ts';

export function summarizeRun(final:State){
 if(final.status==='playing')throw Error('Run is not complete');
 let s=start(final.seed,final.rules,final.config);
 const starting=s.gear.light;
 const acquired=new Map<string,{id:string;count:number;firstTurn:number;starting:boolean}>();
 function collect(id:string,turn:number,starting=false){
  const old=acquired.get(id);
  if(old)old.count++;else acquired.set(id,{id,count:1,firstTurn:turn,starting});
 }
 for(const id of Object.values(s.gear))if(id)collect(id,0,true);
 const totals={kills:0,otherDeaths:0,damageDealt:0,damageTaken:0,healing:0,soulsEarned:0,soulsSpent:0,attacks:0,passes:0,potions:0,treasuresOpened:0,rerolls:0,spells:0,scrolls:0,statUpgrades:0,equipmentAcquired:0,criticalHits:0,poisonDamage:0,explosionDamage:0};
 const chances:Record<ChanceRoll['kind'],{attempts:number;successes:number}>={stealth:{attempts:0,successes:0},dodge:{attempts:0,successes:0},parry:{attempts:0,successes:0},critical:{attempts:0,successes:0},'curse-resist':{attempts:0,successes:0},transform:{attempts:0,successes:0},grave:{attempts:0,successes:0},'stat-selection':{attempts:0,successes:0}};
 const defeated=new Map<string,{id:string;kills:number;other:number}>();
 const acquisitions:{id:string;turn:number;slot:Slot}[]=[];
 let cause:string|undefined,causeCard:Card|undefined,highestMaxHp=s.maxHp;
 for(const cmd of final.log){
  const before=s,card=s.ring.find(c=>c.id===cmd.id),r=transition(s,cmd);
  if(!r.accepted)throw Error('Invalid run journal');
  let earned=0;
  const found=new Set<string>();
  for(const e of r.rewardOutcomes??[])if(e.type==='acquire')found.add(e.item);
  for(const [slot,id] of Object.entries(r.state.gear))if(id&&id!==before.gear[slot as Slot])found.add(id);
  for(const id of found){
   const item=items.find(i=>i.id===id)!;
   collect(id,r.state.turn);totals.equipmentAcquired++;
   acquisitions.push({id,turn:r.state.turn,slot:item.slot});
  }
  for(const e of r.outcomes){
   if(e.type==='death'){
    if(e.target==='player'){
     const source=before.ring.find(c=>c.id===e.source)??r.state.ring.find(c=>c.id===e.source);
     cause=e.credit==='equipment'?'Equipment: '+(items.find(i=>i.id===e.source)?.name??e.source):source?.ref?enemies.find(x=>x.id===source.ref)?.name??'Dungeon encounter':undefined;
     if(final.rules>=30&&e.credit!=='equipment'&&source&&!source.obscured&&source.kind==='enemy'){cause=label(source);causeCard={...source};}
    }else{
     if(e.credit==='player')totals.kills++;else totals.otherDeaths++;
     earned+=e.reward;
     const dead=before.ring.find(c=>c.id===e.target)??r.state.ring.find(c=>c.id===e.target);
     if(dead?.ref&&enemies.some(x=>x.id===dead.ref)){
      const tally=defeated.get(dead.ref)??{id:dead.ref,kills:0,other:0};
      if(e.credit==='player')tally.kills++;else tally.other++;
      defeated.set(dead.ref,tally);
     }
    }
   }else if(e.type==='damage'){
    const loss=e.hpBefore-e.hpAfter;
    if(e.target==='player'){totals.damageTaken+=loss;if(e.kind==='poison')totals.poisonDamage+=loss;if(e.kind==='explosion')totals.explosionDamage+=loss}
    else if(e.credit==='player'){totals.damageDealt+=loss;if(e.critical)totals.criticalHits++}
   }else if(e.type==='heal'&&e.target==='player')totals.healing+=e.amount;
  }
  if(final.rules>=19){
   const spent=(r.rewardOutcomes??[]).reduce((n,e)=>n+(e.type==='debit'?e.amount:0),0)+(card?.ref==='wish'&&cmd.action==='take'?10:0);
   const extra=r.state.souls-before.souls+spent-earned;
   totals.soulsEarned+=earned+Math.max(0,extra);totals.soulsSpent+=spent+Math.max(0,-extra);
  }else{if(final.rules>=17&&(card?.ref==='grave'||card?.ref==='sacrifice')&&cmd.action==='take')earned+=Math.max(0,r.state.souls-before.souls-earned);totals.soulsEarned+=earned;totals.soulsSpent+=Math.max(0,before.souls+earned-r.state.souls);}
  for(const roll of r.rolls??[]){const t=chances[roll.kind];t.attempts++;if(roll.success)t.successes++}
  if(cmd.action==='attack')totals.attacks++;
  if(cmd.action==='pass')totals.passes++;
  if(cmd.action==='take'&&(card?.kind==='heal'||card?.kind==='curse'))totals.potions++;
  if(cmd.action==='reward-open'&&r.state.reward?.kind==='treasure')totals.treasuresOpened++;
  if(cmd.action==='reward-reroll'||cmd.action==='reroll')totals.rerolls++;
  if(cmd.action==='cast')totals.spells++;
  if(cmd.action==='read')totals.scrolls++;
  if(cmd.action==='stat-choose'||cmd.action==='take'&&card?.kind==='shrine')totals.statUpgrades++;
  s=r.state;highestMaxHp=Math.max(highestMaxHp,s.maxHp);
 }
 if(JSON.stringify(s)!==JSON.stringify(final))throw Error('Run summary does not match replay');
 const route=final.campaign?.history.map(v=>({depth:v.depth+1,visit:v.id+1,name:v.type==='core'?(v.depth===depthCount(final)-1?'The Last Decision':regions[Math.floor(v.depth/4)]?.name??'Core dungeon'):v.type==='dawn'&&v.stage!==undefined?eliteTitles[(['farshot','bond','attrition','thaw','veil'] as const)[v.stage]]:visitNames[v.type]}))??[];
 return {status:final.status,seed:final.seed,starting,depth:final.room+1,depths:final.campaign?depthCount(final):4,turns:final.turn,actions:final.log.length,visits:route.length||final.route.length,route,score:runScore(final,totals.kills,totals.soulsEarned),totals,chances,defeated:[...defeated.values()],acquired:[...acquired.values()],acquisitions,gear:{...final.gear},stats:stats(final),hp:final.hp,maxHp:final.maxHp,highestMaxHp,curseResist:curseChance(stats(final)),cause:final.status==='lost'?cause??final.message:undefined,...(causeCard?{causeCard}:{}),location:roomName(final),remainingSouls:final.souls};
}
