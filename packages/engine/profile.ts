import {start,restore,transition,type State} from './index.ts';
import {items,type UnlockGroup} from '../content/index.ts';
import {runScore,normalizeConfig,startingLights,type RunConfig,type StartingLight} from './modes.ts';
export type RunRecord={id:string;rules?:15|16;seed:number;config:RunConfig;status:'won'|'lost';depth:number;turns:number;kills:number;score:number;ending?:'dawn'|'dusk';items:string[]};
export type PlayerProfile={version:1;records:RunRecord[]};
export const emptyProfile=():PlayerProfile=>({version:1,records:[]});
export const profileKey='mordrix-player-v1';
const integer=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
export function loadProfile(raw:string|null):PlayerProfile{
 if(!raw)return emptyProfile();
 const p=JSON.parse(raw) as PlayerProfile;
 if(p.version!==1||!Array.isArray(p.records))throw Error('Invalid player profile');
 const seen=new Set<string>();
 for(const r of p.records){
  if(!r||typeof r.id!=='string'||seen.has(r.id)||!integer(r.seed)||r.seed>0xffffffff||!integer(r.depth)||r.depth<1||r.depth>16||!integer(r.turns)||!integer(r.kills)||!integer(r.score)||!['won','lost'].includes(r.status)||!Array.isArray(r.items)||!r.items.every(id=>items.some(i=>i.id===id)))throw Error('Invalid player record');
  if(r.rules!==undefined&&r.rules!==15&&r.rules!==16)throw Error('Invalid record rules');normalizeConfig(r.config,r.rules??15);if(r.ending!==undefined&&!['dawn','dusk'].includes(r.ending))throw Error('Invalid ending');seen.add(r.id);
 }
 return p;
}
export function recordCompleted(profile:PlayerProfile,state:State):PlayerProfile{
 if(state.rules<15||!state.config||state.status==='playing')return profile;
 // Exact canonical identity, not a lossy fingerprint. Repeated reload/import is idempotent.
 const id=JSON.stringify(state.rules===15?[state.seed,state.config,state.log]:[state.rules,state.seed,state.config,state.log]);
 if(profile.records.some(r=>r.id===id))return profile;
 const verified=restore(JSON.stringify(state));
 let replay=start(verified.seed,verified.rules,verified.config),kills=0;
 const acquired=new Set<string>(Object.values(replay.gear));
 for(const cmd of verified.log){
  const r=transition(replay,cmd);for(const e of r.outcomes)if(e.type==='death'&&e.credit==='player'&&e.target!=='player')kills++;
  for(const e of r.rewardOutcomes??[])if(e.type==='acquire')acquired.add(e.item);
  Object.values(r.state.gear).forEach(x=>acquired.add(x));replay=r.state;
 }
 const record:RunRecord={id,...(verified.rules===16?{rules:16 as const}:{}),seed:verified.seed,config:verified.config!,status:verified.status as 'won'|'lost',depth:verified.room+1,turns:verified.turn,kills,score:runScore(verified,kills),...(verified.campaign?.ending?{ending:verified.campaign.ending}:{}),items:[...acquired].sort()};
 return {...profile,records:[...profile.records,record]};
}
export function profileSummary(p:PlayerProfile){
 const records=p.records,won=records.filter(r=>r.status==='won'),collection=[...new Set(records.flatMap(r=>r.items))].sort();
 const achievements:string[]=[];
 if(records.length)achievements.push('First Descent');
 if(won.length)achievements.push('Survivor');
 if(won.some(r=>r.ending==='dawn'))achievements.push('Crown of Dawn');
 if(won.some(r=>r.ending==='dusk'))achievements.push('Court of Dusk');
 if(won.some(r=>r.config.difficulty==='harsh'))achievements.push('Against the Dark');
 if(collection.length>=20)achievements.push('Relic Seeker');
 if(won.some(r=>r.config.mode==='daily'))achievements.push('Daily Victor');
 if(won.some(r=>r.config.modifiers?.length===3))achievements.push('Threefold Oath');
 const unlocks:UnlockGroup[]=[];
 if(won.some(r=>r.config.mode==='campaign'&&r.ending==='dawn'))unlocks.push('dawn');
 if(won.some(r=>r.config.mode==='campaign'&&r.ending==='dusk'))unlocks.push('dusk');
 if(won.some(r=>r.config.mode==='daily'))unlocks.push('daily');
 const lights:StartingLight[]=['emberlight','moth-lantern'];
 if(won.some(r=>r.config.mode==='campaign'))lights.push('pale-beacon');
 if(won.some(r=>r.ending==='dawn')&&won.some(r=>r.ending==='dusk'))lights.push('eclipse-lamp');
 return {completed:records.length,won:won.length,lost:records.length-won.length,bestDepth:Math.max(0,...records.map(r=>r.depth)),collection,achievements,unlocks,lights:startingLights.filter(l=>lights.includes(l))};
}
export function dailyResults(p:PlayerProfile,date:string,rules=15){
 const records=p.records.filter(r=>r.config.mode==='daily'&&r.config.date===date&&(r.rules??15)===rules);
 return {attempts:records.length,first:records[0],best:records.reduce<RunRecord|undefined>((best,r)=>!best||r.score>best.score?r:best,undefined)};
}
