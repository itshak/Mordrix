/** Release study for the actual default rules, not the historical compatibility profiles. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {start,legal,transition,restore,preview,dungeonPolicy} from '../packages/engine/index.ts';
import {defaultConfig,dailyConfig,dailySeed,type RunConfig,type Difficulty} from '../packages/engine/modes.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';
import {unlockGroups} from '../packages/content/index.ts';
import {CURRENT_RULES} from '../packages/engine/release.ts';
const rules=CURRENT_RULES,count=process.env.STRESS==='1'?300:40;
const scenarios:[string,boolean,'dawn'|'dusk',Difficulty,boolean][]=[
 ['normal-main-dawn',false,'dawn','normal',false],['normal-detours-dusk',true,'dusk','normal',false],
 ['normal-main-dusk',false,'dusk','normal',false],['normal-detours-dawn',true,'dawn','normal',false],
 ['harsh-detours',true,'dusk','harsh',false],['daily',false,'dawn','normal',true]
];
const reports:Record<string,unknown>={};let totalActions=0,totalForecasts=0;
for(const [name,detours,ending,difficulty,daily] of scenarios){
 const wins={won:0,lost:0},rooms:Record<string,number>={},acquired=new Set<string>();let actions=0,forecasts=0,uncertain=0,depth=0;
 for(let i=0;i<count;i++){
  const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  const config:RunConfig=daily?dailyConfig(date,rules):{...defaultConfig,difficulty,unlocks:i%2===0?[...unlockGroups]:[]};
  let s=start(daily?dailySeed(date):Math.imul(i+1,2654435761)>>>0,rules,config);
  for(let n=0;n<2000&&s.status==='playing';n++){
   const opts=legal(s);if(!opts.length)throw Error('No legal actions: '+name+' seed '+s.seed);
   const cmd=dungeonPolicy(s,detours,ending);
   const p=n%31===0?preview(s,cmd):undefined;
   const r=transition(s,cmd);if(!r.accepted)throw Error('Rejected legal action: '+name+' seed '+s.seed+' '+JSON.stringify(cmd));
   if(p?.projectedHp){if(r.state.hp<p.projectedHp.min||r.state.hp>p.projectedHp.max)throw Error('Forecast mismatch '+name+' '+s.seed+' '+JSON.stringify(cmd));forecasts++}
   else if(p)uncertain++;
   if(r.state.souls<0||r.state.hp<0||r.state.hp>r.state.maxHp)throw Error('Resource invariant '+name+' '+s.seed);
   s=r.state;actions++;
  }
  if(s.status==='playing')throw Error('Stalled run '+name+' '+s.seed);
  wins[s.status]++;depth+=s.room+1;
  if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Save replay mismatch '+s.seed);
  const sum=summarizeRun(s);
  if(sum.totals.soulsEarned-sum.totals.soulsSpent!==s.souls)throw Error('Summary ledger mismatch '+s.seed);
  for(const a of sum.acquired)acquired.add(a.id);
  for(const visit of s.campaign!.history)rooms[visit.type]=(rooms[visit.type]??0)+1;
 }
 if(difficulty==='normal'&&!wins.won)throw Error('No policy victories '+name);
 totalActions+=actions;totalForecasts+=forecasts;
 reports[name]={...wins,meanDepth:depth/count,actions,forecasts,uncertain,rooms,uniqueItems:acquired.size};
 console.log(name,JSON.stringify(reports[name]));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/release-study.json',JSON.stringify({rules,count,scenarios:reports,runs:count*scenarios.length,totalActions,totalForecasts},null,2));
console.log('Release study:',count*scenarios.length,'terminal runs;',totalActions,'actions;',totalForecasts,'bounded forecasts');
