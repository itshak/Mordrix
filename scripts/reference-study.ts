import assert from 'node:assert/strict';
import {start,transition,policy,branchPolicy,preview,restore,type State} from '../packages/engine/index.ts';
import {defaultConfig,difficulties,dailyConfig,dailySeed} from '../packages/engine/modes.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';
let actions=0,forecasts=0,unknown=0;
const results:Record<string,{won:number;lost:number;playing:number}>={};
function run(s:State,key:string,branch=false,check=false){
 const totals=results[key]??={won:0,lost:0,playing:0};
 for(let i=0;i<1800&&s.status==='playing';i++){
  const c=(branch?branchPolicy:policy)(s);
  const p=check?preview(s,c):undefined;
  const raw=check?JSON.stringify(s):'';
  const r=transition(s,c);assert.ok(r.accepted,JSON.stringify({key,c,room:s.room,seed:s.seed}));actions++;
  if(p){forecasts++;assert.equal(JSON.stringify(s),raw);if(p.projectedHp){assert.ok(r.state.hp>=p.projectedHp.min&&r.state.hp<=p.projectedHp.max,JSON.stringify({key,seed:s.seed,c,hp:r.state.hp,p}));}else unknown++;if(r.state.status==='lost')assert.notEqual(p.lethalRisk,false);}
  s=r.state;
 }
 totals[s.status]++;assert.notEqual(s.status,'playing',JSON.stringify({key,seed:s.seed,room:s.room}));
 if(check){assert.deepEqual(restore(JSON.stringify(s)),s);summarizeRun(s);}
 return s;
}
for(const difficulty of difficulties)for(const branch of [false,true])for(let i=0;i<200;i++)run(start(Math.imul(i+1,2654435761)>>>0,17,{...defaultConfig,difficulty}),difficulty+(branch?'-dusk':'-dawn'),branch,i%20===0);
for(let i=0;i<365;i++){const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);run(start(dailySeed(date),17,dailyConfig(date,17)),'daily',false,i%10===0);}
console.log(JSON.stringify({results,actions,forecasts,unknown},null,2));
