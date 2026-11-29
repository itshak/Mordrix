import {mkdirSync,writeFileSync} from 'node:fs';
import {start,transition,policy,branchPolicy,restore,type State} from '../packages/engine/index.ts';
import {difficulties,defaultConfig,dailyConfig,dailySeed,type RunConfig} from '../packages/engine/modes.ts';
const count=process.env.STRESS==='1'?2000:200;
const reports:Record<string,unknown>={};
function study(name:string,seeds:{seed:number;config:RunConfig}[],choose:(s:State)=>ReturnType<typeof policy>){
 if(process.env.MODE_STUDY&&process.env.MODE_STUDY!==name)return;
 const result={won:0,lost:0,unfinished:0,turns:0,maxDepth:0,deathsByDepth:Array(16).fill(0)};
 for(const {seed,config} of seeds){
  let s=start(seed,15,config),balance=0;
  for(let i=0;i<1800&&s.status==='playing';i++){
   const r=transition(s,choose(s));if(!r.accepted)throw Error('Invalid policy action');
   for(const e of r.outcomes)if(e.type==='death')balance+=e.reward;
   for(const e of r.rewardOutcomes??[])if(e.type==='debit')balance-=e.amount;
   if(r.state.souls!==balance||balance<0)throw Error('Ledger mismatch');
   s=r.state;
  }
  if(s.status==='playing'){result.unfinished++;throw Error('Unfinished '+name)}
  result[s.status]++;result.turns+=s.turn;result.maxDepth=Math.max(result.maxDepth,s.room+1);
  if(s.status==='lost')result.deathsByDepth[s.room]++;
  if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Replay mismatch');
 }
 reports[name]={...result,runs:seeds.length,meanTurns:result.turns/seeds.length};console.log(name,JSON.stringify(reports[name]));
}
for(const difficulty of difficulties){
 const seeds=Array.from({length:count},(_,i)=>({seed:Math.imul(i+1,2654435761)>>>0,config:{...defaultConfig,difficulty}}));
 study(difficulty+'-direct',seeds,policy);study(difficulty+'-detours',seeds,branchPolicy);
}
study('daily',Array.from({length:count},(_,i)=>{const date=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);return {seed:dailySeed(date),config:dailyConfig(date)}}),policy);
mkdirSync('reports',{recursive:true});writeFileSync('reports/mode-study'+(process.env.MODE_STUDY?'-'+process.env.MODE_STUDY:'')+'.json',JSON.stringify({rules:15,seedCount:count,seedCorpus:'multiplicative-u32-v1 / consecutive UTC dates',policies:reports},null,2));
