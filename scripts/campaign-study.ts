import {mkdirSync,writeFileSync} from 'node:fs';
import {start,policy,branchPolicy,transition,restore,legal,type State} from '../packages/engine/index.ts';
import {campaignPolicy} from '../packages/engine/campaign.ts';
const rules=process.env.CAMPAIGN_RULES==='13'?13:14;
const count=process.env.STRESS==='1'?2000:200;
const seeds=Array.from({length:count},(_,i)=>Math.imul(i+1,2654435761)>>>0);
const reports:Record<string,unknown>={};
const variants:[string,(s:State)=>ReturnType<typeof policy>][]=[['main-dawn',policy],['detours-dusk',branchPolicy]];
if(process.env.CAMPAIGN_CROSSOVER==='1')variants.push(['main-dusk',s=>campaignPolicy(s,legal(s),false,'dusk')],['detours-dawn',s=>campaignPolicy(s,legal(s),true,'dawn')]);
for(const [name,choose] of variants){
 if(process.env.CAMPAIGN_POLICY&&process.env.CAMPAIGN_POLICY!==name)continue;
 const result={won:0,lost:0,unfinished:0,depth:Array.from({length:16},(_,i)=>({depth:i+1,entered:0,deaths:0,income:0,spent:0,opened:0,endingBalance:0})),visits:{} as Record<string,number>,endings:{} as Record<string,number>,turns:0,items:new Set<string>()};
 for(const seed of seeds){
  let s=start(seed,rules),income=0,spent=0;
  result.depth[0].entered++;
  while(s.status==='playing'&&s.turn<900&&s.log.length<1800){
   const cmd=choose(s),r=transition(s,cmd);
   if(!r.accepted)throw Error('Rejected policy command');
   const depth=result.depth[s.room];
   for(const e of r.outcomes)if(e.type==='death'){income+=e.reward;depth.income+=e.reward}
   for(const e of r.rewardOutcomes??[]){if(e.type==='debit'){spent+=e.amount;depth.spent+=e.amount}if(e.type==='acquire')result.items.add(e.item)}
   if(cmd.action==='reward-open'&&r.state.reward?.kind==='treasure')depth.opened++;
   if(r.state.souls!==income-spent||r.state.souls<0)throw Error('Campaign ledger imbalance');
   if(r.state.room!==s.room){result.depth[r.state.room].entered++;depth.endingBalance+=r.state.souls}
   s=r.state;
  }
  if(s.status==='playing'){result.unfinished++;throw Error('Campaign stalled: '+seed)}
  result[s.status]++;result.turns+=s.turn;
  if(s.status==='lost')result.depth[s.room].deaths++;
  result.depth[s.room].endingBalance+=s.souls;
  for(const v of s.campaign!.history)result.visits[v.type]=(result.visits[v.type]??0)+1;
  if(s.campaign!.ending)result.endings[s.campaign!.ending]=(result.endings[s.campaign!.ending]??0)+1;
  if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Campaign replay mismatch');
 }
 if(!result.won)throw Error('No policy victory');
 reports[name]={...result,items:[...result.items].sort(),meanTurns:result.turns/count};
 console.log(name,JSON.stringify({won:result.won,lost:result.lost,unfinished:result.unfinished,visits:result.visits,endings:result.endings,meanTurns:result.turns/count,uniqueItems:result.items.size,income:result.depth.reduce((n,d)=>n+d.income,0)/count,spent:result.depth.reduce((n,d)=>n+d.spent,0)/count,paidOpened:result.depth.reduce((n,d)=>n+d.opened,0)}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/campaign-study-v'+rules+(process.env.CAMPAIGN_POLICY?'-'+process.env.CAMPAIGN_POLICY:'')+'.json',JSON.stringify({rules,seedCount:count,seedCorpus:'multiplicative-u32-v1',economy:rules===14?'live campaign calibration v1':'provisional demo prices',policies:reports},null,2));
