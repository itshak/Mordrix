import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
import {start,legal,preview,transition,restore,policy,branchPolicy,type State} from '../packages/engine/index.ts';
const count=200;
const seeds=Array.from({length:count},(_,i)=>Math.imul(i+1,2654435761)>>>0);
const samples:State[]=[],complete:State[]=[];
function run(seed:number,detours:boolean,collect=false){
 let s=start(seed,16);
 for(let i=0;i<1800&&s.status==='playing';i++){
  const r=transition(s,(detours?branchPolicy:policy)(s));if(!r.accepted)throw Error('Rejected command');
  if(collect&&(s.turn===1||s.turn===20||s.turn===50))samples.push(s);
  s=r.state;
 }
 if(s.status==='playing')throw Error('Stall');return s;
}
for(const seed of seeds)complete.push(run(seed,false,true));
let sink=0;
const tasks:Record<string,{operations:number;fn:()=>void}>={
 generation:{operations:count,fn:()=>{for(const seed of seeds)sink+=start(seed,16).ring.length}},
 legal:{operations:samples.length,fn:()=>{for(const s of samples)sink+=legal(s).length}},
 preview:{operations:samples.length,fn:()=>{for(const s of samples)sink+=preview(s,policy(s)).summary.length}},
 transition:{operations:samples.length,fn:()=>{for(const s of samples)sink+=transition(s,policy(s)).state.turn}},
 replay:{operations:count,fn:()=>{for(const s of complete)sink+=restore(JSON.stringify(s)).hp}},
 campaign:{operations:count,fn:()=>{for(const seed of seeds)sink+=run(seed,false).turn}},
 detours:{operations:count,fn:()=>{for(const seed of seeds)sink+=run(seed,true).turn}}
};
const metrics=Object.entries(tasks).map(([name,{fn,operations}])=>{
 for(let i=0;i<2;i++)fn();const samples=Array.from({length:5},()=>{const t=performance.now();fn();return performance.now()-t});
 const sorted=[...samples].sort((a,b)=>a-b),p50=sorted[2],p95=sorted[4];return {name,operations,samples,p50,p95,throughput:operations/(p50/1000)};
});
const report={version:2,workload:'asset-backed-campaign-v1',rules:16,commit:process.env.GITHUB_SHA??'local',platform:process.platform,cpu:os.cpus()[0]?.model,node:process.version,seedCount:count,seedCorpus:'multiplicative-u32-v1',warmup:2,metrics,sink};
mkdirSync('reports',{recursive:true});writeFileSync('reports/asset-engine.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
