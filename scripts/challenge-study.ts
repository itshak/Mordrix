import {mkdirSync,writeFileSync} from 'node:fs';
import {start,transition,restore,legal,type State} from '../packages/engine/index.ts';
import {campaignPolicy} from '../packages/engine/campaign.ts';
import {defaultConfig,modifiers,dailySeed,dailyConfig,type RunConfig,type Modifier} from '../packages/engine/modes.ts';
import {unlockGroups,unlockItems} from '../packages/content/index.ts';
const count=process.env.STRESS==='1'?2000:200;
const reports:Record<string,unknown>={};
const seeds=Array.from({length:count},(_,i)=>Math.imul(i+1,2654435761)>>>0);
function study(name:string,mods:Modifier[],detours:boolean,ending:'dawn'|'dusk',unlock=false,daily=false){
 if(process.env.CHALLENGE_STUDY&&process.env.CHALLENGE_STUDY!==name)return;
 const result={won:0,lost:0,unfinished:0,rerolls:0,turns:0,income:0,spent:0,unlockedAcquired:new Set<string>(),deathsByDepth:Array(16).fill(0)};
 for(let i=0;i<count;i++){
  const date=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
  const config:RunConfig=daily?dailyConfig(date,16):{...defaultConfig,modifiers:mods,unlocks:unlock?[...unlockGroups]:[]};
  let s=start(daily?dailySeed(date):seeds[i],16,config),balance=0;
  const unlocked=new Set(unlockGroups.flatMap(g=>unlockItems[g].map(i=>i.id)));
  for(let j=0;j<1800&&s.status==='playing';j++){
   const opts=legal(s);
   // Coverage policy uses one affordable reroll per treasure, rather than
   // comparing a no-reroll policy against a no-reroll restriction.
   const reroll=s.reward&&!s.reward.closed&&s.reward.kind==='treasure'&&s.reward.rerollCount===0?opts.find(c=>c.action==='reward-reroll'):undefined;
   const cmd=reroll??campaignPolicy(s,opts,detours,ending);
   const r=transition(s,cmd);if(!r.accepted)throw Error('Rejected '+name);
   if(cmd.action==='reward-reroll')result.rerolls++;
   for(const e of r.outcomes)if(e.type==='death'){balance+=e.reward;result.income+=e.reward}
   for(const e of r.rewardOutcomes??[]){
    if(e.type==='debit'){balance-=e.amount;result.spent+=e.amount}
    if(e.type==='acquire'&&unlocked.has(e.item)){if(!unlock)throw Error('Locked reward leak');result.unlockedAcquired.add(e.item)}
   }
   if(balance!==r.state.souls||balance<0)throw Error('Ledger mismatch');
   s=r.state;
  }
  if(s.status==='playing'){result.unfinished++;throw Error('Stalled '+name)}
  result[s.status]++;result.turns+=s.turn;
  if(s.status==='lost')result.deathsByDepth[s.room]++;
  if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Replay mismatch');
 }
 if(mods.includes('sealed')&&result.rerolls)throw Error('Sealed reroll leak');
 if(unlock&&!result.unlockedAcquired.size)throw Error('No unlock acquisition coverage');
 reports[name]={...result,unlockedAcquired:[...result.unlockedAcquired].sort(),runs:count,meanTurns:result.turns/count,meanIncome:result.income/count,meanSpent:result.spent/count};console.log(name,JSON.stringify(reports[name]));
}
for(const detours of [false,true])for(const mods of [[],['frail'],['sealed'],['relentless'],[...modifiers]] as Modifier[][])study((detours?'detours':'direct')+'-'+(mods.join('+')||'none'),mods,detours,'dawn');
study('unlocked-dusk',[],true,'dusk',true);
study('daily',[],false,'dawn',false,true);
mkdirSync('reports',{recursive:true});writeFileSync('reports/challenge-study'+(process.env.CHALLENGE_STUDY?'-'+process.env.CHALLENGE_STUDY:'')+'.json',JSON.stringify({rules:16,seedCount:count,policy:'one affordable reroll per treasure, same finale Dawn except unlock coverage',policies:reports},null,2));
