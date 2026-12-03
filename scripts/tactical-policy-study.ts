/** Research only: uses visible forecast bounds, never saved RNG outcomes. */
import {start,legal,transition,preview,dungeonPolicy,artifactActions} from '../packages/engine/index.ts';
import {defaultConfig} from '../packages/engine/modes.ts';
import {unlockGroups} from '../packages/content/index.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
const count=process.env.STRESS==='1'?300:40;
const cap=process.env.UNBOUNDED==='1'?Infinity:12;
const thresholds=process.env.BEST_ONLY==='1'?[20]:[0,8,12,20];
const results=[];
for(const difficulty of ['harsh','normal'] as const)for(const threshold of thresholds){
 let wins=0,stalls=0,depth=0,overrides=0;
 for(let i=0;i<count;i++){
  let s=start(Math.imul(i+1,2654435761)>>>0,20,{...defaultConfig,difficulty,unlocks:i%2===0?[...unlockGroups]:[]});
  let n=0,lastOverride=-10,visit=-1,used=0;
  for(;n<2000&&s.status==='playing';n++){
   if(visit!==s.campaign!.visit.id){visit=s.campaign!.visit.id;used=0;}
   const c=dungeonPolicy(s,true,'dusk');let pick=c;
   if(used<cap&&s.hp<=threshold&&n-lastOverride>2&&preview(s,c).lethalRisk===true){
    const ranked=[...legal(s),...artifactActions(s)].filter(a=>a.action!=='reward-reroll'&&a.action!=='reward-abandon').map(a=>({a,p:preview(s,a)})).filter(x=>x.p.lethalRisk===false&&x.p.projectedHp).sort((a,b)=>(b.p.projectedHp!.min-a.p.projectedHp!.min)||((b.a.action==='exit'?1:0)-(a.a.action==='exit'?1:0)));
    if(ranked.length){pick=ranked[0].a;overrides++;used++;lastOverride=n}
   }
   const r=transition(s,pick);if(!r.accepted)throw Error('Invalid research-policy command');s=r.state;
  }
  wins+=Number(s.status==='won');stalls+=Number(s.status==='playing');depth+=s.room+1;
 }
 const row={difficulty,threshold,wins,stalls,losses:count-wins-stalls,meanDepth:depth/count,overrides};results.push(row);console.log(row);
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/tactical-policy-study.json',JSON.stringify({rules:20,count,overrideCap:Number.isFinite(cap)?cap:null,results},null,2));
