import {performance} from 'node:perf_hooks';import {writeFileSync,mkdirSync} from 'node:fs';import os from 'node:os';import {start,legal,forecast,transition,restore,simulate,simulateBranch,policy,type State,type Command} from '../packages/engine/index.ts';
const count=process.env.STRESS==='1'?2000:200;const seeds=Array.from({length:count},(_,i)=>i);const states=seeds.map(seed=>start(seed));let sink=0;
// Explicit representative combat fixture: a poison death triggers an explosion chain;
 // each input is reused unchanged and never modifies the seed or other samples.
const combatStates=seeds.map(seed=>({...start(seed),ring:[{id:'a',kind:'enemy' as const,ref:'lancer',hp:5},{id:'b',kind:'enemy' as const,ref:'cinder',hp:1,poison:1,poisonSource:'player'},{id:'c',kind:'enemy' as const,ref:'cinder',hp:2},{id:'d',kind:'heal' as const},{id:'e',kind:'exit' as const}],gap:0,poison:2}) satisfies State);
const combatCommand:Command={id:'a',action:'attack'};
const tasks:Record<string,()=>void>={generation:()=>{for(const i of seeds)sink+=start(i).ring.length},legal:()=>{for(const s of states)sink+=legal(s).length},forecast:()=>{for(const s of states)for(const c of legal(s))sink+=forecast(s,c).length},transition:()=>{for(const s of states)sink+=transition(s,policy(s)).state.turn},serialization:()=>{for(const s of states)sink+=restore(JSON.stringify(s)).hp},simulation:()=>{for(const i of seeds)sink+=simulate(i).turn},branchSimulation:()=>{for(const i of seeds)sink+=simulateBranch(i).turn},combatPreview:()=>{for(const s of combatStates)sink+=forecast(s,combatCommand).length},combatChain:()=>{for(const s of combatStates)sink+=transition(s,combatCommand).outcomes.length}};
const metrics=process.env.VERIFY_ONLY==='1'?[]:Object.entries(tasks).map(([name,fn])=>{for(let i=0;i<3;i++)fn();const samples=Array.from({length:7},()=>{const t=performance.now();fn();return performance.now()-t}).sort((a,b)=>a-b);return {name,samples,p50:samples[3],p95:samples[6],throughput:count/(samples[3]/1000)}});
const results=seeds.map(seed=>simulate(seed));const outcomes={won:results.filter(s=>s.status==='won').length,lost:results.filter(s=>s.status==='lost').length,unfinished:results.filter(s=>s.status==='playing').length};if(outcomes.unfinished||!outcomes.won)throw Error(JSON.stringify(outcomes));const branch=seeds.map(seed=>simulateBranch(seed));const branchOutcomes={won:branch.filter(s=>s.status==="won").length,lost:branch.filter(s=>s.status==="lost").length,unfinished:branch.filter(s=>s.status==="playing").length,sanctuary:branch.filter(s=>s.route.includes("sanctuary")).length,trial:branch.filter(s=>s.route.includes("trial")).length};if(branchOutcomes.unfinished||!branchOutcomes.won||branchOutcomes.trial!==count)throw Error(JSON.stringify(branchOutcomes));const groups=(runs:State[])=>Array.from({length:Math.ceil(runs.length/200)},(_,i)=>{const slice=runs.slice(i*200,i*200+200);return {firstSeed:i*200,count:slice.length,won:slice.filter(s=>s.status==="won").length,lost:slice.filter(s=>s.status==="lost").length,unfinished:slice.filter(s=>s.status==="playing").length}});const report={version:1,commit:process.env.GITHUB_SHA??'local',platform:process.platform,cpu:os.cpus()[0]?.model,node:process.version,seedCount:count,warmup:3,metrics,outcomes,branchOutcomes,seedBands:{normal:groups(results),branch:groups(branch)},sink};mkdirSync('reports',{recursive:true});writeFileSync('reports/engine.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));

// M2 is opt-in while M1 is the default UI. Always verify both rulesets in
// correctness CI; use a distributed corpus for the new economy diagnostic.
if(process.env.VERIFY_ONLY==='1'){
 const v7seeds=Array.from({length:count},(_,i)=>Math.imul(i+1,2654435761)>>>0);
 const policies=[['normal',simulate],['branch',simulateBranch]] as const;
 for(const rules of [7,8,9,10,11,12,13,14,15,16] as const){
  const results=Object.fromEntries(policies.map(([name,run])=>{
   const states=v7seeds.map(seed=>run(seed,rules));
   const summary={won:states.filter(s=>s.status==='won').length,lost:states.filter(s=>s.status==='lost').length,unfinished:states.filter(s=>s.status==='playing').length,rewardRuns:states.filter(s=>s.reward).length,uniqueEquippedItems:[...new Set(states.flatMap(s=>Object.values(s.gear)))].sort(),minSouls:Math.min(...states.map(s=>s.souls)),permanentChoiceRuns:states.filter(s=>Object.keys(s.permanent??{}).length>0).length};
   if(summary.unfinished||!summary.won)throw Error('v'+rules+' '+name+' '+JSON.stringify(summary));
   return [name,summary];
  }));
  writeFileSync('reports/reward-simulation-v'+rules+'.json',JSON.stringify({rules,seedCount:count,seedCorpus:'multiplicative-u32-v1',policies:results},null,2));console.log(JSON.stringify({rules,results}));
 }
}
