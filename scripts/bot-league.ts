import {CURRENT_RULES} from '../packages/engine/release.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {start,transition,restore,creatureStats,stats,type State} from '../packages/engine/index.ts';
import {defaultConfig,difficulties,type Difficulty} from '../packages/engine/modes.ts';
import {summarizeRun} from '../packages/engine/run-summary.ts';
import {unlockGroups} from '../packages/content/index.ts';
import {botNames,observe,chooseBot,newMemory,type BotName} from '../packages/testing/bot-league.ts';
const count=Number(process.env.BOT_SEEDS??(process.env.STRESS==='1'?100:20)),cohort=process.env.BOT_COHORT??'calibration';
if(!Number.isInteger(count)||count<1||count>1000||!['calibration','holdout','validation','release'].includes(cohort))throw Error('Invalid study settings');
const names=process.env.BOT_NAME?botNames.filter(b=>b===process.env.BOT_NAME):botNames;
const levels=process.env.BOT_DIFFICULTY?difficulties.filter(d=>d===process.env.BOT_DIFFICULTY):difficulties;
if(!names.length||!levels.length)throw Error('Invalid profile filter');
const rules=process.env.BOT_RULES==='20'?20:process.env.BOT_RULES==='21'?21:process.env.BOT_RULES==='22'?22:process.env.BOT_RULES==='23'?23:process.env.BOT_RULES==='24'?24:process.env.BOT_RULES==='25'?25:process.env.BOT_RULES==='26'?26:process.env.BOT_RULES==='27'?27:process.env.BOT_RULES==='28'?28:process.env.BOT_RULES==='29'?29:CURRENT_RULES;
const policyVersion=process.env.BOT_POLICY==='2'?2:process.env.BOT_POLICY==='4'?4:process.env.BOT_POLICY==='5'?5:3;
const cap=1200;
const base=cohort==='release'?300000:cohort==='validation'?200000:cohort==='holdout'?100000:0;
const seedFor=(i:number)=>Math.imul(base+i+1,2654435761)>>>0;
const rows:Record<string,unknown>[]=[],runs:Record<string,unknown>[]=[],examples:Record<string,State>={};
for(const difficulty of levels)for(const bot of names){
 let wins=0,stalls=0,depth=0,actions=0,kills=0,passes=0,gear=0,damage=0,healing=0,souls=0;
 const combat={earlyFullHealthAttacks:0,earlyOneShotAttacks:0,earlyCriticalAttacks:0,earlyCriticalOneShots:0,midFullHealthAttacks:0,midOneShotAttacks:0,bossFullHealthAttacks:0,bossOneShotAttacks:0,oracleDefeats:0,oracleDefeatsBeforePhaseTwo:0};
 const artifacts:Record<string,number>={};
 const routes:Record<string,{entered:number;exited:number;deaths:number}>={};
 const causes:Record<string,number>={},deathDepth:Record<string,number>={},endings={dawn:{runs:0,wins:0},dusk:{runs:0,wins:0}};
 for(let i=0;i<count;i++){
  const seed=seedFor(i),ending=i%2===0?'dawn':'dusk',config={...defaultConfig,difficulty,unlocks:i%4<2?[...unlockGroups]:[]};
  let s=start(seed,rules,config);const memory=newMemory();let k=0,p=0,g=0,dmg=0,h=0,earned=0,lastCause='';let finale:undefined|{attack:number;armor:number;permanentAttack:number;permanentArmor:number};
  for(let n=0;n<cap&&s.status==='playing';n++){
   const o=observe(s,ending,bot==='strategist',policyVersion>=5),cmd=chooseBot(bot,o,memory,policyVersion);
   const r=transition(s,cmd);if(!r.accepted)throw Error('Illegal bot action '+bot+' '+seed+' '+JSON.stringify(cmd));
   if(r.state.hp<0||r.state.hp>r.state.maxHp||r.state.souls<0)throw Error('Resource invariant');
   if(cmd.action==='attack'){
    const c=s.ring.find(c=>c.id===cmd.id),e=c&&creatureStats(s,c);
    if(c?.kind==='enemy'&&e&&(c.elite||c.ref==='dusk-oracle')&&c.hp===e.hp){
     const hit=r.outcomes.find(x=>x.type==='damage'&&x.source==='player'&&x.target===c.id&&x.kind==='physical');
     if(hit?.type==='damage'){combat.bossFullHealthAttacks++;combat.bossOneShotAttacks+=Number(hit.hpAfter===0);}
    }
    if(c?.kind==='enemy'&&e&&!e.blast&&!['spore','hive'].includes(c.breed??'')&&e.behavior!=='neutral'&&!c.bossAnchor&&!c.elite&&c.hp===e.hp){
     const hit=r.outcomes.find(x=>x.type==='damage'&&x.source==='player'&&x.target===c.id&&x.kind==='physical');
     if(hit?.type==='damage'){
      const one=hit.hpAfter===0;
      if(s.room<4){combat.earlyFullHealthAttacks++;combat.earlyOneShotAttacks+=Number(one);combat.earlyCriticalAttacks+=Number(!!hit.critical);combat.earlyCriticalOneShots+=Number(one&&!!hit.critical);}
      else if(s.room<10){combat.midFullHealthAttacks++;combat.midOneShotAttacks+=Number(one)}
     }
    }
   }
   const oracle=s.ring.find(c=>c.ref==='dusk-oracle');
   if(oracle&&r.outcomes.some(x=>x.type==='death'&&x.target===oracle.id)){combat.oracleDefeats++;combat.oracleDefeatsBeforePhaseTwo+=Number((oracle.bossStage??1)<2);}
   if(cmd.action==='cast'||cmd.action==='read'){const id=s.gear[cmd.action==='cast'?'spellbook':'scroll']??'unknown';artifacts[id]=(artifacts[id]??0)+1;}
   p+=Number(cmd.action==='pass');g+=(r.rewardOutcomes??[]).filter(e=>e.type==='acquire').length;
   for(const e of r.outcomes){if(e.type==='death'){if(e.target==='player'){lastCause=s.ring.find(c=>c.id===e.source)?.ref??e.credit;}else{k+=Number(e.credit==='player');earned+=e.reward;}}else if(e.type==='damage'&&e.target==='player')dmg+=e.hpBefore-e.hpAfter;else if(e.type==='heal'&&e.target==='player')h+=e.amount;}
   const from=s.campaign?.visit.type,to=r.state.campaign?.visit.type;
   if(from!==to&&to&&!['core','merchant','reward','dawn','dusk'].includes(to)){const row=routes[to]??={entered:0,exited:0,deaths:0};row.entered++;}
   if(from&&routes[from]){if(from!==to)routes[from].exited++;else if(r.state.status==='lost')routes[from].deaths++;}
   s=r.state;
   if(!finale&&['dawn','dusk'].includes(s.campaign?.visit.type??'')){const p=stats(s);finale={attack:p.attack,armor:p.armor,permanentAttack:s.permanent?.attack??0,permanentArmor:s.permanent?.armor??0};}
  }
  if(s.status==='playing'){stalls++;examples[bot+'-'+difficulty+'-stall']??=s;}
  else {
   wins+=Number(s.status==='won');
   if(s.status==='lost'){const cause=lastCause||s.message;causes[cause]=(causes[cause]??0)+1;deathDepth[s.room+1]=(deathDepth[s.room+1]??0)+1;examples[bot+'-'+difficulty+'-loss']??=s;}
   else examples[bot+'-'+difficulty+'-win']??=s;
  }
  endings[ending].runs++;endings[ending].wins+=Number(s.status==='won');
  // Exact replay of representative cases; every action was checked above.
  if(i===0||s.status==='playing')if(JSON.stringify(restore(JSON.stringify(s)))!==JSON.stringify(s))throw Error('Replay mismatch');
  depth+=s.room+1;actions+=s.log.length;kills+=k;passes+=p;gear+=g;damage+=dmg;healing+=h;souls+=earned;
  runs.push({bot,difficulty,seed,ending,unlocks:config.unlocks.length>0,status:s.status==='playing'?'stall':s.status,depth:s.room+1,turns:s.turn,actions:s.log.length,kills:k,passes:p,gear:g,damage:dmg,healing:h,deathCause:lastCause||undefined,remainingSouls:s.souls,visit:s.campaign?.visit.type,finale});
 }
 const row={bot,difficulty,runs:count,wins,losses:count-wins-stalls,stalls,winRate:wins/count,meanDepth:depth/count,meanActions:actions/count,meanKills:kills/count,meanPasses:passes/count,meanAcquisitions:gear/count,meanDamage:damage/count,meanHealing:healing/count,meanKillSouls:souls/count,endings,causes,deathDepth,combat,routes,artifacts};
 rows.push(row);console.log(JSON.stringify(row));
}
const stem='reports/bot-league-v'+policyVersion+'-rules'+rules+'-'+cohort+(process.env.BOT_NAME?'-'+process.env.BOT_NAME:'')+(process.env.BOT_DIFFICULTY?'-'+process.env.BOT_DIFFICULTY:'');
mkdirSync(stem,{recursive:true});writeFileSync(stem+'/report.json',JSON.stringify({rules,policyVersion,cohort,count,cap,rows,runs},null,2));
for(const [name,state] of Object.entries(examples))writeFileSync(stem+'/'+name+'.json',JSON.stringify(state));
const md=['# Bot league — '+cohort,'','| Bot | Difficulty | Wins | Losses | Stalls | Mean depth | Kills/run | Acquisitions/run |','|---|---|---:|---:|---:|---:|---:|---:|',...rows.map(r=>'| '+r.bot+' | '+r.difficulty+' | '+r.wins+'/'+count+' | '+r.losses+' | '+r.stalls+' | '+Number(r.meanDepth).toFixed(2)+' | '+Number(r.meanKills).toFixed(1)+' | '+Number(r.meanAcquisitions).toFixed(1)+' |'),'','Stalls are not losses. Fixed matched seeds, alternating endings, paired unlock cohorts. Research only; no target win rates enforced.'].join('\n');
writeFileSync(stem+'/summary.md',md+'\n');
console.log(md);
