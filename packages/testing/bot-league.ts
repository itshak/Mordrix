import {legendaryDescription} from '../engine/legendary-effects.ts';
import {routeOffer,type RouteOffer} from '../engine/campaign.ts';
/** Research-only player models. Not imported by the application or engine. */
import {legal,artifactActions,stats,creatureStats,rewardInfo,potionFor,preview,equipmentHealth,type State,type Command,type Preview} from '../engine/index.ts';
import {nextEnemyIntent,isNeutral,phaseShielded,enemyDefense} from '../engine/encounters.ts';
import {referenceItemStats} from '../engine/reference-effects.ts';
import {activeEffect,arsenalDescriptions} from '../engine/arsenal-effects.ts';
import {progressionChoices} from '../engine/builds.ts';
import {items,type Stats} from '../content/index.ts';

export const botNames=['berserker','collector','survivor','tactician','strategist'] as const;
export type BotName=typeof botNames[number];
export type VisibleCard={id:string;kind:State['ring'][number]['kind']|'hidden';distance:number;direction:'left'|'right';ref?:string;hp?:number;attack?:number;armor?:number;speed?:number;blast?:number;poison?:number;piercing?:number;thorns?:number;phase?:boolean;frozen?:boolean;neutral?:boolean;boss?:boolean;anchor?:boolean;intent?:string;opening?:number;available?:boolean;healing?:number;statChoice?:boolean;mark?:number;route?:RouteOffer};
type Candidate={command:Command;card?:VisibleCard;upgrade?:number;statHealthDelta?:number;healthAfter?:number;effect?:string;artifactScore?:number;forecast?:Pick<Preview,'incoming'|'outgoing'|'projectedHp'|'lethalRisk'>};
export type Observation={hp:number;maxHp:number;souls:number;poison:number;shield:number;stats:Stats;depth:number;visit:number;visitType:string;cards:VisibleCard[];left:string;right:string;pending:boolean;ending:'dawn'|'dusk';candidates:Candidate[]};
export type BotMemory={visit:number;actions:number;passes:number;lastPass?:'left'|'right';opened:Set<string>;seen:Map<string,number>};
export const newMemory=():BotMemory=>({visit:-1,actions:0,passes:0,opened:new Set(),seen:new Map()});
const weights:Partial<Record<keyof Stats,number>>={attack:3.7,armor:4,speed:2.1,health:1.6,clarity:.75,crit:.13,dodge:.16,stealth:.12,evade:.12,shield:.8};
const value=(v:Partial<Stats>)=>Object.entries(v).reduce((sum,[k,n])=>sum+(weights[k as keyof Stats]??0)*(n??0),0);
function itemValue(id:string|undefined,rules:number,s?:State){
 const i=items.find(x=>x.id===id);return i?value(referenceItemStats(i,rules))+(i.effects?.length??0)*2.5+(arsenalDescriptions[i.id]?.length??0)*3+(activeEffect(i.id,rules)?5:0)+(s&&legendaryDescription(s,i.id)?3:0):0;
}
export function observe(s:State,ending:'dawn'|'dusk',forecasts=false,artifactPlanning=false):Observation{
 const n=s.ring.length,p=stats(s),cards:VisibleCard[]=s.ring.map((c,i)=>{
  const offset=(i-s.gap+n)%n,distance=Math.min(offset,n-1-offset),direction=offset<=n-1-offset?'right':'left';
  const base={id:c.id,distance,direction} as const;
  if(c.obscured)return {...base,kind:'hidden'};
  const visible:VisibleCard={...base,kind:c.kind,ref:c.kind==='gear'&&c.options?undefined:c.ref};
  if(c.kind==='enemy'){const e=creatureStats(s,c);Object.assign(visible,{hp:c.hp,attack:e.attack,armor:enemyDefense(s,c),speed:e.speed,blast:e.blast,poison:e.poison,piercing:e.piercing??0,thorns:e.thorns??0,phase:phaseShielded(s,c,s.turn+1),...(artifactPlanning?{frozen:!!c.frozen}:{}),neutral:isNeutral(s,c),boss:!!c.elite||c.ref==='dusk-oracle',anchor:!!c.bossAnchor,intent:nextEnemyIntent(s,c,s.turn+1)?.kind});}
  if(c.kind==='gear'){const info=rewardInfo(s,c);visible.opening=info.opening;visible.available=!s.openedRewards?.some(o=>o.source===c.id)&&info.opening<=s.souls;}
  if(c.kind==='heal')visible.healing=potionFor(s,c);
  if(c.kind==='exit')visible.route=routeOffer(s,c.ref);
  visible.statChoice=!!c.statChoice;
  visible.mark=s.ring.find(x=>!x.obscured&&x.ref==='dusk-oracle'&&x.bossMarks?.includes(c.id))?.bossCharge;
  return visible;
 });
 // No exact previews in a partially obscured room. Seed/RNG are replaced
 // even for fully visible rooms; never call transition from a strategy.
 const canForecast=forecasts&&cards.every(c=>c.kind!=='hidden');
 const neutralState=canForecast?{...s,seed:0,rng:0}:undefined;
 const commands=[...legal(s),...artifactActions(s)];
 const candidates=commands.filter(command=>{
  if(s.reward&&!s.reward.closed)return true;
  const c=cards.find(x=>x.id===(command.target??command.id));
  if(c?.kind!=='hidden')return true;
  return command.action==='pass'||command.action==='attack'&&!commands.some(a=>a.id===command.id&&a.action==='pass');
 }).map(command=>{
  const card=cards.find(c=>c.id===(command.target??command.id));
  const out:Candidate={command:{...command},card};
  if(command.action==='reward-choose'||command.action==='equip'){
   const i=items.find(x=>x.id===command.item);if(i){out.upgrade=itemValue(i.id,s.rules,s)-itemValue(s.gear[i.slot],s.rules,s);out.healthAfter=equipmentHealth(s,i).hp;}
  }
  if(command.action==='stat-choose'&&card?.kind!=='hidden'){
   const raw=s.ring.find(c=>c.id===command.id);if(raw?.statChoice){const option=progressionChoices(s,raw.statChoice,raw.statOptions,raw.statAmount).find(x=>x.id===command.item);out.upgrade=value(option?.delta??{});out.statHealthDelta=option?.delta.health??0;}
  }
  if(command.action==='cast'||command.action==='read')out.effect=activeEffect(s.gear[command.id==='spellbook'?'spellbook':'scroll'],s.rules)?.effect;
  if(neutralState&&s.ring.length>1&&['attack','pass','take','stat-choose','cast','read','reward-choose'].includes(command.action)){
   const f=preview(neutralState,command);out.forecast={incoming:f.incoming,outgoing:f.outgoing,projectedHp:f.projectedHp,lethalRisk:f.lethalRisk};
  }
  if(artifactPlanning&&['cast','read'].includes(command.action)&&cards.every(c=>c.kind!=='hidden')){
   const f=preview({...s,seed:0,rng:0},command);
   if(f.lethalRisk===false&&f.certainOutcomes){
    let score=0;
    for(const e of f.certainOutcomes){
     const victim=cards.find(x=>x.id===e.target);
     if(e.type==='damage')score+=(e.hpBefore-e.hpAfter)*(e.target==='player'?-5:victim&&hostile(victim)?1:0);
     if(e.type==='death'&&victim&&hostile(victim))score+=victim.boss?12:6;
     if(e.type==='heal'&&e.target==='player')score+=e.amount*2;
     if(e.type==='status'){
      if(e.target==='player'&&e.kind==='poison')score+=(e.before-e.after)*3;
      if(e.target==='player'&&e.kind==='shield')score+=Math.min(e.after-e.before,Math.max(0,4-s.shield))*1.5;
      if(victim&&hostile(victim)&&e.kind==='freeze'&&!victim.frozen&&e.after>e.before)score+=3+(victim.blast??0)+(victim.poison??0)+Math.max(0,(victim.attack??0)-p.armor)+(victim.intent==='ranged'?4:0);
      if(victim&&hostile(victim)&&e.kind==='poison')score+=Math.min(victim.hp??0,e.after-e.before)*1.2;
     }
    }
    if(out.effect==='veil'&&!s.guaranteedStealth&&cards.some(x=>hostile(x)&&x.distance===0))score+=Math.max(0,100-p.stealth)/12;
    out.artifactScore=score;
   }
  }
  return out;
 });
 return {hp:s.hp,maxHp:s.maxHp,souls:s.souls,poison:s.poison,shield:s.shield,stats:{...p},depth:s.room+1,visit:s.campaign!.visit.id,visitType:s.campaign!.visit.type,cards,left:s.ring[(s.gap+n-1)%n]?.id??'',right:s.ring[s.gap]?.id??'',pending:!!s.reward&&!s.reward.closed,ending,candidates};
}
const hostile=(c:VisibleCard)=>c.kind==='enemy'&&!c.neutral;
const exitAllowed=(c:VisibleCard,o:Observation)=>c.kind==='exit'&&(!c.ref||c.ref===o.ending);
const walk=(o:Observation,goal:VisibleCard|undefined,m:BotMemory,clockwise=false)=>{
 const preferred=clockwise?'right':goal?.direction??m.lastPass??'right';
 return o.candidates.find(a=>a.command.action==='pass'&&a.command.id===o[preferred])??o.candidates.find(a=>a.command.action==='pass');
};
function estimatedCost(o:Observation,c:VisibleCard){
 const hit=Math.max(1,o.stats.attack-(c.armor??0));
 if(c.phase)return {hit:0,cost:Math.max(0,(c.attack??0)-o.stats.armor)};
 const kill=hit>=(c.hp??Infinity);
 return {hit,cost:Math.max(0,(kill&&o.stats.speed>=(c.speed??0)?0:Math.max(0,(c.attack??0)-o.stats.armor)+(c.piercing??0)+(c.poison??0))+(kill?(c.blast??0):0)+(c.thorns??0)-o.shield)};
}
export function chooseBot(name:BotName,o:Observation,m:BotMemory,policyVersion:2|3|4|5=3):Command{
 if(m.visit!==o.visit){m.visit=o.visit;m.actions=0;m.passes=0;m.lastPass=undefined;m.opened.clear();m.seen.clear();}
 const a=o.candidates,find=(action:Command['action'])=>a.find(c=>c.command.action===action),sorted=(arr:Candidate[],score:(c:Candidate)=>number)=>[...arr].sort((x,y)=>score(y)-score(x))[0];
 const primitive=name==='berserker'||name==='collector',strong=name==='tactician'||name==='strategist',strategist=name==='strategist';
 const chooseReward=()=>{
  const options=a.filter(c=>c.command.action==='reward-choose');
  if(primitive)return options[0]??find('reward-abandon');
  const best=sorted(options.filter(c=>(c.healthAfter??1)>0),c=>(c.upgrade??0)+(c.healthAfter!<o.hp?(c.healthAfter!-o.hp)*(o.hp<6?3:.9):0));
  return best&&(best.upgrade??0)>=0?best:find('reward-abandon')??best;
 };
 let chosen:Candidate|undefined;
 if(o.pending)chosen=chooseReward();
 else{
  const enemies=o.cards.filter(hostile),loot=o.cards.filter(c=>c.kind==='gear'&&c.available&&!m.opened.has(c.id));
  const heal=a.find(c=>c.command.action==='take'&&c.card?.kind==='heal'),attacks=a.filter(c=>c.command.action==='attack');
  const upgrades=a.filter(c=>c.command.action==='stat-choose'),open=a.filter(c=>c.command.action==='reward-open'&&!m.opened.has(c.command.id));
  const take=a.filter(c=>c.command.action==='take'&&c.card?.kind!=='heal');
  const gates=o.cards.filter(c=>exitAllowed(c,o));
  const exit=a.find(c=>c.command.action==='exit'&&c.card&&exitAllowed(c.card,o));
  const gate=[...gates].sort((a,b)=>a.distance-b.distance)[0];
  if(primitive){
   // Berserker attacks before collecting; collector picks up everything first.
   const attack=attacks[0],collect=open[0]??heal??upgrades[0]??take.find(c=>c.card?.kind!=='exit');
   chosen=name==='berserker'?attack??collect:collect??attack;
   if(!chosen){const target=[...(name==='berserker'?enemies:loot),...(name==='berserker'?loot:enemies),...o.cards.filter(c=>c.kind==='heal'||c.kind==='shrine')].find(c=>c.distance>0&&!m.opened.has(c.id));
    chosen=(!target||m.passes>=Math.max(12,o.cards.length*3))&&exit?exit:walk(o,target??gate,m,true);}
  }else{
   const urgent=o.hp<=Math.max(5,o.maxHp*.27);
   const safe=(c:Candidate)=>c.forecast?.lethalRisk!==true&&(c.healthAfter??1)>0;
   const harm=(c:Candidate)=>c.forecast?.projectedHp?o.hp-c.forecast.projectedHp.min:c.card&&hostile(c.card)?estimatedCost(o,c.card).cost:0;
   const artifact=sorted(a.filter(c=>['cast','read'].includes(c.command.action)&&safe(c)&&m.actions<140),c=>{
    const e=c.effect,enemy=c.card;
    if(e==='mend')return o.maxHp-o.hp>=4||o.poison>=2?15:0;
    if(e==='ward')return o.poison>=2||o.shield<2&&urgent?12:0;
    if(e==='ember'||e==='shatter')return enemy&&((enemy.hp??99)<=(e==='ember'?5:12)||urgent)?14:0;
    if(e==='freeze'||e==='venom')return strong&&enemy&&estimatedCost(o,enemy).cost>=3?10:0;
    return 0;
   });
   const usefulArtifact=artifact&&(artifact.effect==='mend'?(o.maxHp-o.hp>=4||o.poison>=2):artifact.effect==='ward'?(o.poison>=2||o.shield<2&&urgent):artifact.effect==='ember'||artifact.effect==='shatter'?!!artifact.card&&((artifact.card.hp??99)<=(artifact.effect==='ember'?5:12)||urgent):strong&&['freeze','venom'].includes(artifact.effect??'')&&!!artifact.card&&estimatedCost(o,artifact.card).cost>=3);
   if(heal&&o.hp<=o.maxHp-(urgent?1:3)&&safe(heal))chosen=heal;
   if(!chosen&&strong&&policyVersion>=5){
    const planned=sorted(a.filter(c=>c.artifactScore!==undefined&&c.artifactScore>=(c.command.action==='read'?8:4)),c=>c.artifactScore!-(c.command.action==='read'?3:0));
    if(planned)chosen=planned;
   }else if(!chosen&&strong&&usefulArtifact)chosen=artifact;
   // Side visits return when their last encounter is consumed. A full-HP
   // potion can still be essential for progression.
   if(!chosen&&o.cards.length===1&&heal&&safe(heal))chosen=heal;
   if(!chosen){const best=sorted(upgrades.filter(safe),c=>c.upgrade??0);if(best&&(best.upgrade??0)>0)chosen=best;}
   if(!chosen)chosen=open.find(c=>safe(c)&&(c.card?.opening===0||!urgent&&o.souls>=(c.card?.opening??0)+5));
   if(!chosen){const best=sorted(attacks.filter(c=>safe(c)&&c.card&&!c.card.phase),c=>{const e=estimatedCost(o,c.card!);return (e.hit>=(c.card!.hp??99)?7:0)+e.hit*.5-harm(c)*3+(strategist&&c.card!.anchor?8:0)});
    if(best&&harm(best)<=Math.min(strong?3:1,Math.max(0,o.hp-5)))chosen=best;}
   if(!chosen&&take.find(c=>c.card?.ref==='pillar'&&o.ending==='dusk'))chosen=take.find(c=>c.card?.ref==='pillar');
   const exhausted=m.actions>=Math.max(55,o.cards.length*5)||m.passes>=Math.max(14,o.cards.length*3);
   if(!chosen&&(urgent||exhausted)&&exit)chosen=exit;
   if(!chosen){
    const targets=[...o.cards.filter(c=>c.kind==='heal'&&o.hp<o.maxHp-2),...loot,...o.cards.filter(c=>c.statChoice||c.neutral||c.ref==='pillar'&&o.ending==='dusk')];
    const boss=enemies.filter(c=>c.anchor||c.boss).sort((x,y)=>Number(!!y.anchor)-Number(!!x.anchor)||x.distance-y.distance)[0];
    const goal=(o.visitType==='dawn'||o.visitType==='dusk')&&boss?boss:urgent||exhausted?gate:targets.sort((x,y)=>(x.distance-(x.kind==='heal'?3:0))-(y.distance-(y.kind==='heal'?3:0)))[0]??gate;
    const direct=goal&&a.find(c=>c.command.id===goal.id&&['exit','take','reward-open','stat-choose'].includes(c.command.action)&&safe(c));
    const movement=walk(o,goal,m);
    const alternatives=a.filter(c=>c.command.action==='pass'&&safe(c));
    if(direct)chosen=direct;
    else if(strategist&&movement&&harm(movement)>Math.max(2,o.hp*.2)&&alternatives.length)chosen=sorted(alternatives,c=>-harm(c)-(c.command.id===movement.command.id?0:1));
    else chosen=movement;
    if((exhausted||((o.visitType==='dawn'||o.visitType==='dusk')&&boss))&&!exit&&attacks.length){const best=sorted(attacks,c=>(c.card?.anchor?10:0)+(c.card?.boss?5:0)-harm(c));if(best&&!best.card?.phase)chosen=best;}
    if(chosen?.command.action==='pass'&&m.passes>4&&m.seen.get(chosen.command.id)!>=3){const other=alternatives.find(c=>c.command.id!==chosen?.command.id);if(other&&m.passes%3===0)chosen=other;}
    if(!chosen)chosen=attacks[0]??exit;
    // In a side room without an exit, consume the remaining interactions.
    // On a locked core/finale gate, use the nearest remaining hostile.
    if(exhausted&&!gate){const progress=a.find(c=>['take','stat-choose','reward-open','decline'].includes(c.command.action));if(progress)chosen=progress;else if(enemies.length&&!attacks.length)chosen=walk(o,[...enemies].sort((x,y)=>x.distance-y.distance)[0],m);}
    if(exhausted&&gate&&!exit&&enemies.length&&!attacks.length){
     chosen=walk(o,[...enemies].sort((x,y)=>x.distance-y.distance)[0],m);
     // An evasive ranged elite can maintain a constant offset indefinitely.
     // After a full movement budget, shrink the ring using visible legal
     // interactions rather than chasing the same target forever.
     if(m.passes>=Math.max(14,o.cards.length*3)){
      const progress=a.find(c=>safe(c)&&c.card?.kind==='heal'&&c.command.action==='take')
       ??a.find(c=>safe(c)&&c.command.action==='reward-open')
       ??a.find(c=>safe(c)&&c.command.action==='decline'&&c.card?.kind==='gear')
       ??(policyVersion>=3?sorted(upgrades.filter(c=>safe(c)&&o.hp+(c.statHealthDelta??0)>0),c=>c.upgrade??0):undefined);
      if(progress)chosen=progress;
     }
    }
   }
  }
 }
 // Route-aware player uses only public adjacent gate information.
 if(policyVersion>=4&&o.visitType==='core'&&!o.pending&&chosen&&['exit','pass'].includes(chosen.command.action)){
  const options=a.filter(c=>c.command.action==='exit'&&c.card?.route);
  const ratio=o.hp/Math.max(1,o.maxHp);
  const scored=options.map(c=>{const r=c.card!.route!;
   if(r.kind==='safe')return {c,score:r.free*3+(c.card?.ref==='rest'||c.card?.ref==='pilgrim'?(1-ratio)*7:0)};
   if(r.kind==='trade')return {c,score:ratio>.65&&r.free?2:0};
   return {c,score:ratio>.8&&o.poison===0&&o.depth>=3&&o.stats.armor>=3&&o.stats.attack>=7?r.free*2-(r.locked?1:0):0};
  }).filter(x=>x.score>1).sort((a,b)=>b.score-a.score);
  if(scored.length)chosen=scored[0].c;
 }
 chosen??=a.find(c=>c.command.action!=='reward-reroll'&&c.command.action!=='reroll')??a[0];
 if(!chosen)throw Error('No legal command');
 const cmd=chosen.command;m.actions++;
 if(cmd.action==='pass'){m.passes++;m.lastPass=cmd.id===o.right?'right':'left';m.seen.set(cmd.id,(m.seen.get(cmd.id)??0)+1);}else if(!['cast','read'].includes(cmd.action)){m.passes=0;m.seen.clear();}
 if(cmd.action==='reward-open')m.opened.add(cmd.id);
 return {...cmd};
}
