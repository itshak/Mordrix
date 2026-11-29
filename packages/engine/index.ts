import {enemies,items,itemPrice,contentVersion,type Slot,type Stats} from '../content/index.ts';
export type Card={id:string;kind:'enemy'|'gear'|'heal'|'hazard'|'exit'|'curse'|'shrine';ref?:string;hp?:number;poison?:number;poisonSource?:string;frozen?:boolean;options?:string[];shop?:boolean};
export type Command={id:string;action:'attack'|'pass'|'equip'|'decline'|'take'|'exit'|'reroll'|'cast'|'read';item?:string};
export type DamageKind='physical'|'piercing'|'curse'|'poison'|'explosion'|'reflect'|'hazard';
export type DamageEvent={type:'damage';source:string;target:string;kind:DamageKind;amount:number;mitigated:number;hpBefore:number;hpAfter:number;critical?:boolean;credit:string};
export type StatusEvent={type:'status';source:string;target:string;kind:'poison'|'shield'|'freeze';before:number;after:number};
export type OutcomeEvent=DamageEvent|StatusEvent|{type:'death';source:string;target:string;credit:string;reward:number}|{type:'heal';source:string;target:string;amount:number;hpBefore:number;hpAfter:number}|{type:'reaction';source:string;target:string;kind:'dodge'|'parry'|'stealth'|'curse-resist'};
export type Intent={source:string;target:string;kind:'strike'|'pass'|'explosion'|'poison'|'curse'|'reflect'|'hazard'|'cast'|'heal';conditional:boolean};
export type Preview={legal:boolean;action:Command;summary:string;intents:Intent[];outgoing?:{min:number;max:number;criticalChance:number};incoming?:{min:number;max:number};chances?:{stealth?:number;dodge?:number;parry?:number;curseResist?:number};poisonTick:number;lethalRisk:boolean|null;projectedHp?:{min:number;max:number};certainOutcomes?:OutcomeEvent[]};
export const ruleProfile={version:6,curseBase:50,curseCap:90,cursePerClarity:1,speedTie:'player-first'} as const;
export type Region="normal"|"sanctuary"|"trial";
export type State={version:2;rules:6;content:number;seed:number;rng:number;room:number;region:Region;route:Region[];boons:{attack:number;armor:number;clarity:number};turn:number;hp:number;maxHp:number;souls:number;spellReady:number;poison:number;poisonSource?:string;shield:number;gear:Partial<Record<Slot,string>>;ring:Card[];gap:number;status:'playing'|'won'|'lost';log:Command[];message:string};
export const roomNames=['The Ashen Gate','The Mire Below','The Ossuary','The Hollow Crown'];
export function roomName(s:State){return s.region==='sanctuary'?'The Silent Sanctuary':s.region==='trial'?'The Thorn Crucible':roomNames[s.room]}
export function stats(s:State):Stats{const out:Stats={attack:4+s.boons.attack,armor:s.boons.armor,speed:3,evade:34,shield:0,clarity:s.boons.clarity,crit:0,dodge:0,health:0,stealth:0};for(const id of Object.values(s.gear)){const item=items.find(i=>i.id===id);if(item)for(const k of Object.keys(item.stats) as (keyof Stats)[])out[k]+=item.stats[k]??0}out.stealth=clamp(out.evade+out.stealth+Math.floor(out.speed/2),80);out.evade=out.stealth;out.dodge=clamp(out.dodge+Math.floor(out.speed/2),80);out.crit=clamp(out.crit+Math.floor(out.clarity/1.5),80);return out}
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n));
export function parryChance(defense:number,attack:number,piercing:number){if(defense<attack)return 0;if(!piercing)return 100;const x=defense-attack;return x>=20?80:x>=10?60:x>=8?50:x>=6?40:x>=4?30:x>=2?25:20}
export function curseChance(p:Stats){return clamp(ruleProfile.curseBase+p.clarity*ruleProfile.cursePerClarity,ruleProfile.curseCap)}
export function potionAmount(p:Stats){return 5+Math.max(0,Math.floor(p.clarity/2.5))}
// A target-independent potion effect: callers supply a resolved resistance decision.
export type PotionTarget={id:string;hp:number;maxHp:number;poison:number};
export type PotionEffect={hp:number;poison:number;outcomes:OutcomeEvent[]};
export function potionEffect(target:PotionTarget,source:string,kind:'normal'|'cursed',healAmount:number,resisted=false):PotionEffect{
 const outcomes:OutcomeEvent[]=[];
 if(target.poison)outcomes.push({type:'status',source,target:target.id,kind:'poison',before:target.poison,after:0});
 if(kind==='cursed'&&resisted)outcomes.push({type:'reaction',source,target:target.id,kind:'curse-resist'});
 let hp=target.hp;
 if(target.hp>0){
  if(kind==='normal'||resisted){
   hp=Math.min(target.maxHp,target.hp+Math.max(0,healAmount));
   outcomes.push({type:'heal',source,target:target.id,amount:hp-target.hp,hpBefore:target.hp,hpAfter:hp});
  }else{
   hp=Math.max(1,target.hp-3);
   outcomes.push({type:'damage',source,target:target.id,kind:'curse',amount:3,mitigated:3-(target.hp-hp),hpBefore:target.hp,hpAfter:hp,credit:source});
  }
 }
 return {hp,poison:0,outcomes};
}
function random(s:State){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function choose<T>(s:State,a:T[]):T{return a[Math.floor(random(s)*a.length)]!}
function generate(s:State){let n=0;const card=(kind:Card['kind'],ref?:string,hp?:number):Card=>({id:s.room+'-'+n++,kind,ref,hp});const foe=(id:string)=>card('enemy',id,enemies.find(e=>e.id===id)!.hp);
 const slot:Slot[]=['weapon','armor','charm','boots'];
 const gear=(sl:Slot)=>card('gear',choose(s,items.filter(i=>i.slot===sl&&!i.rarity)).id);
 s.ring=s.room===3?[gear('weapon'),foe('warden'),card('heal'),gear('armor'),card('exit')]:[gear(slot[s.room]),foe(choose(s,enemies.slice(0,Math.min(5,3+s.room))).id),card('heal'),gear(slot[s.room+1]),foe(choose(s,enemies.slice(0,5)).id),card('hazard'),card('exit')];
 if(s.room>0&&s.room<3){const extra:Slot[]=['head','hands','legs','offhand','mask','necklace'];const reward=gear(extra[Math.floor(random(s)*extra.length)]);reward.options=[reward.ref!,s.room===1?'tome':'sigil',items.find(i=>i.slot===extra[(extra.indexOf(items.find(i=>i.id===reward.ref)!.slot)+1)%extra.length])!.id];s.ring.splice(s.ring.length-1,0,reward)}
 if(s.room===1)s.ring.splice(5,0,card('curse'));
 if(s.room===2){const merchant=card('gear');merchant.shop=true;const pool=items.filter(i=>i.rarity);merchant.options=[];while(merchant.options.length<3){const n=Math.floor(random(s)*pool.length);merchant.options.push(pool.splice(n,1)[0].id)}merchant.ref=merchant.options[0];s.ring.splice(5,0,merchant)}
 if(s.region==='sanctuary'){
  s.ring=[card('heal'),card('shrine','attack'),card('shrine','armor'),card('shrine','clarity'),card('exit','trial'),card('exit')];
 }else if(s.region==='trial'){
  const reward=card('gear','bloodsteel');reward.options=['bloodsteel','hollowheart','moonward'];
  s.ring=[foe('thorn'),foe('leech'),card('heal'),foe('lancer'),reward,card('heal'),card('exit')];
 }else if(s.room<2){const gate=card('exit',s.room===0?'sanctuary':'trial');s.ring.splice(s.ring.findIndex(c=>c.kind==='hazard'),1,gate)}
 s.gap=0;
}
export function start(seed:number):State{const s:State={version:2,rules:6,content:contentVersion,seed:seed>>>0,rng:seed>>>0,room:0,region:"normal",route:["normal"],boons:{attack:0,armor:0,clarity:0},turn:0,hp:16,maxHp:16,souls:0,spellReady:0,poison:0,shield:0,gear:{light:"emberlight"},ring:[],gap:0,status:'playing',log:[],message:'The gate opens.'};generate(s);return s}
export function neighbors(s:State):Card[]{const n=s.ring.length;return n?[s.ring[(s.gap+n-1)%n],s.ring[s.gap%n]].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i):[]}
export function legal(s:State):Command[]{if(s.status!=='playing')return [];return neighbors(s).flatMap(c=>{const actions:Command['action'][]=c.kind==='enemy'?['attack','pass']:c.kind==='gear'?['equip','decline','pass']:c.kind==='exit'?((s.room===3||s.region==='trial')&&s.ring.some(x=>x.kind==='enemy')?['pass']:['exit','pass']):['take','pass'];if(c.options){const choices:Command[]=c.options.filter(item=>!c.shop||s.souls>=itemPrice(items.find(i=>i.id===item)!)).map(item=>({id:c.id,action:'equip',item}));return [...choices,{id:c.id,action:'decline'},{id:c.id,action:'pass'},...(!c.shop&&s.souls>=4?[{id:c.id,action:'reroll' as const}]:[])]}return actions.map(action=>({id:c.id,action}))})}
export function artifactActions(s:State):Command[]{if(s.status!=='playing')return [];const out:Command[]=[];if(s.gear.spellbook==='tome'&&s.turn>=s.spellReady&&neighbors(s).some(c=>c.kind==='enemy'))out.push({id:'spellbook',action:'cast'});if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read'});return out}
function sameCommand(a:Command,b:Command){return a.id===b.id&&a.action===b.action&&a.item===b.item}
export function label(c:Card){if(c.kind==='exit'&&c.ref==='sanctuary')return 'Sanctuary Gate';if(c.kind==='exit'&&c.ref==='trial')return 'Crucible Gate';if(c.kind==='shrine')return c.ref==='attack'?'Shrine of Might':c.ref==='armor'?'Shrine of Stone':'Shrine of Insight';if(c.shop)return 'Wandering Merchant';if(c.options)return 'Relic Cache';if(c.kind==='curse')return 'Cursed Chalice';return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.name:c.kind==='gear'?items.find(i=>i.id===c.ref)!.name:c.kind==='heal'?'Restorative Flask':c.kind==='hazard'?'Razor Bloom':'Descending Gate'}
export function symbol(c:Card){return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.symbol:c.kind==='gear'?'⚔':c.kind==='shrine'?'✧':c.kind==='curse'?'☽':c.kind==='heal'?'✚':c.kind==='hazard'?'✷':'◈'}
function remove(s:State,id:string){const i=s.ring.findIndex(c=>c.id===id);if(i<0)return;s.ring.splice(i,1);if(i<s.gap)s.gap--;s.gap=s.ring.length?s.gap%s.ring.length:0}
function pass(s:State,i:number){const n=s.ring.length;s.gap=i===s.gap?(s.gap+1)%n:(s.gap+n-1)%n}
function resolve(state:State,cmd:Command,decide?:(chance:number)=>boolean):{state:State;events:string[];outcomes:OutcomeEvent[];accepted:boolean}{
 if(!decide&&![...legal(state),...artifactActions(state)].some(c=>sameCommand(c,cmd)))return {state,events:['Illegal action'],outcomes:[],accepted:false};
 const s:State={...state,boons:{...state.boons},gear:{...state.gear},route:[...state.route],ring:state.ring.map(c=>({...c,...(c.options?{options:[...c.options]}:{})})),log:decide?state.log:[...state.log,{...cmd}]};const events:string[]=[],outcomes:OutcomeEvent[]=[],i=s.ring.findIndex(c=>c.id===cmd.id),c=s.ring[i],p=stats(s);s.turn++;
 const roll=(chance:number)=>decide?decide(chance):random(s)*100<chance;
 const lethal=new Map<string,{source:string;credit:string}>();
 const damage=(source:string,target:Card|'player',kind:DamageKind,amount:number,credit=source,critical=false)=>{
  const isPlayer=target==='player',id=isPlayer?'player':target.id,before=isPlayer?s.hp:target.hp!;
  const shield=isPlayer&&kind!=='curse'?Math.min(s.shield,amount):0;
  if(shield)s.shield-=shield;
  const after=Math.max(kind==='curse'&&before>0?1:0,before-Math.max(0,amount-shield));
  if(isPlayer)s.hp=after;else target.hp=after;
  if(before>0&&after===0)lethal.set(id,{source,credit});
  outcomes.push({type:'damage',source,target:id,kind,amount,mitigated:amount-(before-after),hpBefore:before,hpAfter:after,credit,...(critical?{critical:true}:{})});
  if(isPlayer&&amount)events.push('Damage '+(before-after)+(shield?' (shield '+shield+')':'')+' · '+kind);
  return before-after;
 };
 const heal=(source:string,target:Card|'player',amount:number)=>{const before=target==='player'?s.hp:target.hp!;const max=target==='player'?s.maxHp:enemies.find(e=>e.id===target.ref)!.hp;const after=Math.min(max,before+amount);if(target==='player')s.hp=after;else target.hp=after;outcomes.push({type:'heal',source,target:target==='player'?'player':target.id,amount:after-before,hpBefore:before,hpAfter:after});return after-before};
 const poison=(source:string,target:Card|'player',after:number)=>{const before=target==='player'?s.poison:target.poison??0;if(target==='player'){s.poison=after;if(after)s.poisonSource=source;else delete s.poisonSource}else{target.poison=after;if(after)target.poisonSource=source;else delete target.poisonSource}if(before!==after)outcomes.push({type:'status',source,target:target==='player'?'player':target.id,kind:'poison',before,after})};
 const drink=(source:string,target:Card|'player',kind:'normal'|'cursed',amount:number,resisted=false)=>{
  const player=target==='player';
  const effect=potionEffect(player?{id:'player',hp:s.hp,maxHp:s.maxHp,poison:s.poison}:{id:target.id,hp:target.hp!,maxHp:enemies.find(e=>e.id===target.ref)!.hp,poison:target.poison??0},source,kind,amount,resisted);
  if(player){s.hp=effect.hp;s.poison=0;delete s.poisonSource}else{target.hp=effect.hp;target.poison=0;delete target.poisonSource}
  outcomes.push(...effect.outcomes);
  return effect;
 };
 const react=(source:string,target:string,kind:Extract<OutcomeEvent,{type:'reaction'}>['kind'])=>outcomes.push({type:'reaction',source,target,kind});
 const strike=(e:typeof enemies[number],target:Card)=>{
  if(target.frozen)return;
  if(roll(p.dodge)){events.push('Dodged '+e.name);react(target.id,'player','dodge');return}
  const piercing=enemyPiercing(e,s.turn),physical=Math.max(0,e.attack-p.armor),parried=piercing>0&&roll(parryChance(p.armor,e.attack,piercing));
  if(parried){events.push('Parried piercing');react(target.id,'player','parry')}
  const beforeHp=s.hp;damage(target.id,'player','physical',physical);if(piercing&&!parried)damage(target.id,'player','piercing',piercing);
  if(e.drain&&s.hp<beforeHp){const healed=heal(target.id,target,Math.min(e.drain,beforeHp-s.hp));if(healed>0)events.push(e.name+' drained '+healed+' HP')}
  if(e.poison&&s.hp>0)poison(target.id,'player',s.poison+e.poison);
 };
 // Resolve one death at a time in ring order. Capture adjacency before removal.
 const deaths=()=>{while(true){const dead=s.ring.find(x=>x.kind==='enemy'&&x.hp!<=0);if(!dead)break;const e=enemies.find(x=>x.id===dead.ref)!;const idx=s.ring.indexOf(dead);const adjacent=[s.ring[(idx+s.ring.length-1)%s.ring.length],s.ring[(idx+1)%s.ring.length]];const nearPlayer=neighbors(s).some(x=>x.id===dead.id);const cause=lethal.get(dead.id)??{source:'environment',credit:'environment'};remove(s,dead.id);const reward=Math.max(1,Math.round(e.hp*(1+Math.max(0,p.clarity)*.035)));s.souls+=reward;outcomes.push({type:'death',source:cause.source,target:dead.id,credit:cause.credit,reward});events.push(e.name+' falls','+'+reward+' souls');if(e.blast&&!dead.frozen){events.push('Explosion');if(nearPlayer)damage(dead.id,'player','explosion',e.blast,cause.credit);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy'&&x.hp!>0)damage(dead.id,x,'explosion',e.blast,cause.credit)}}};
 let pendingExit=false;
 if(cmd.action==='cast'){s.spellReady=s.turn+3;for(const foe of neighbors(s).filter(x=>x.kind==='enemy')){damage('spellbook',foe,'piercing',3,'player');events.push('Embers hit '+label(foe)+' for 3')}deaths()}
 else if(cmd.action==='read'){delete s.gear.scroll;outcomes.push({type:'status',source:'scroll',target:'player',kind:'shield',before:s.shield,after:s.shield+4});s.shield+=4;poison('scroll','player',0);events.push('Ward Sigil: +4 shield, poison cleansed')}
 else if(cmd.action==='reroll'){s.souls-=4;if(!decide){const pool=items.filter(i=>!c.options!.includes(i.id)&&s.gear[i.slot]!==i.id);c.options=[];while(c.options.length<3&&pool.length){const index=Math.floor(random(s)*pool.length);c.options.push(pool.splice(index,1)[0].id)}c.ref=c.options[0];}events.push('Cache rerolled for 4 souls')}
 else if(c.kind==='enemy'){const e=enemies.find(x=>x.id===c.ref)!;
 if(cmd.action==='pass'){if(c.frozen||roll(p.stealth)){events.push('Sneaked past '+e.name);react('player',c.id,'stealth')}else strike(e,c);pass(s,i)}
 else {const deal=(n:number,critical:boolean)=>damage('player',c,'physical',n,'player',critical);const hit=()=>{const raw=p.attack-e.armor;const critical=raw>0&&roll(p.crit);const dealt=Math.max(1,raw)*(critical?2:1);deal(dealt,critical);if(c.frozen&&c.hp!>0){delete c.frozen;outcomes.push({type:'status',source:'player',target:c.id,kind:'freeze',before:1,after:0})}events.push('Struck '+e.name+' for '+dealt+(critical?' (critical)':''));if(e.thorns){damage(c.id,'player','reflect',e.thorns);events.push('Thorns '+e.thorns)}};if(p.speed>=e.speed){hit();if(c.hp!>0&&s.hp>0)strike(e,c)}else{strike(e,c);if(s.hp>0)hit()}deaths()}
 }else if(cmd.action==='pass'){pass(s,i);events.push('Passed '+label(c))}
 else if(c.kind==='gear'){if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;if(c.shop){const cost=itemPrice(item);s.souls-=cost;events.push('Spent '+cost+' souls')}s.gear[item.slot]=item.id;if(item.slot==='spellbook')s.spellReady=s.turn;const updated=stats(s);const maxHp=Math.max(1,16+updated.health);s.hp=Math.max(0,Math.min(maxHp,s.hp+maxHp-s.maxHp));s.maxHp=maxHp;s.shield=Math.max(0,s.shield+updated.shield-p.shield);events.push('Equipped '+item.name)}else events.push('Declined '+label(c));remove(s,c.id)}
 else if(c.kind==='heal'){drink(c.id,'player','normal',potionAmount(p));events.push('Restored health');remove(s,c.id)}
 else if(c.kind==='shrine'){const stat=c.ref as keyof State['boons'];s.boons[stat]+=stat==='clarity'?2:1;events.push('Permanent blessing: +'+(stat==='clarity'?2:1)+' '+stat);for(const altar of s.ring.filter(x=>x.kind==='shrine'))remove(s,altar.id)}
 else if(c.kind==='curse'){const before=s.hp;const resisted=roll(curseChance(p));drink(c.id,'player','cursed',7,resisted);if(resisted)events.push('Curse resisted: healed up to 7');else{const lost=before-s.hp;events.push('Damage '+lost+' · curse','Curse: lost '+lost+' health')}remove(s,c.id)}
 else if(c.kind==='hazard'){damage(c.id,'player','hazard',3);events.push('Razor Bloom');remove(s,c.id)}
 else if(c.kind==='exit'){pendingExit=true}
 if(s.poison>0&&s.hp>0){const source=s.poisonSource??'environment';damage(source,'player','poison',s.poison);poison(source,'player',s.poison-1);events.push('Poison tick')}
 for(const foe of s.ring.filter(x=>x.kind==='enemy'&&x.hp!>0&&(x.poison??0)>0)){const source=foe.poisonSource??'environment';const amount=foe.poison!;damage(source,foe,'poison',amount,source);events.push(label(foe)+' poison tick '+amount);poison(source,foe,amount-1)}deaths();
 if(s.hp<=0){s.status='lost';const cause=lethal.get('player')??{source:'environment',credit:'environment'};outcomes.push({type:'death',target:'player',...cause,reward:0});events.push('You fell in '+roomName(s))}
 else if(pendingExit){if(s.room===3){s.status='won';events.push('Escaped the Hollow Crown')}else{s.room++;s.region=c.ref==='sanctuary'?'sanctuary':c.ref==='trial'?'trial':'normal';s.route.push(s.region);if(!decide)generate(s);events.push('Descended into '+roomName(s))}}
 s.message=events.join('. ');return {state:s,events,outcomes,accepted:true}
}
export function transition(state:State,cmd:Command){return resolve(state,cmd)}
export function enemyPiercing(e:typeof enemies[number],turn:number){return (e.piercing??0)+(e.id==='warden'&&turn%3===0?2:0)}
function describe(s:State,cmd:Command):string{
 if(![...legal(s),...artifactActions(s)].some(x=>sameCommand(x,cmd)))return 'Unavailable';
 if(cmd.action==='cast')return 'Deal 3 piercing damage to each adjacent enemy. Recharge after 3 turns.';
 if(cmd.action==='read')return 'Consume scroll: gain 4 shield and cleanse poison.';
 if(cmd.action==='reroll')return 'Spend 4 souls for three new relic choices.';
 const c=s.ring.find(x=>x.id===cmd.id)!,p=stats(s);
 if(c.kind==='exit'&&cmd.action==='exit')return c.ref==='sanctuary'?'Safe route: healing and one permanent blessing. No merchant or combat.':c.ref==='trial'?'Dangerous route: defeat all three creatures to leave; choose a powerful relic.':'Descend to the next dungeon.';
 if(c.kind==='shrine'&&cmd.action==='take')return 'Permanent +'+(c.ref==='clarity'?2:1)+' '+c.ref+'. Other shrines disappear.';
 if(c.kind==='curse'&&cmd.action==='take')return curseChance(p)+'% chance to heal 7 HP; otherwise lose up to 3 HP (nonlethal, ignores shield). Cleanses poison.';
 if(c.kind==='enemy'){
 const e=enemies.find(x=>x.id===c.ref)!;const piercing=enemyPiercing(e,s.turn+1);const harm=Math.max(0,Math.max(0,e.attack-p.armor)+piercing-s.shield);const damage=Math.max(1,p.attack-e.armor);const poison=(s.poison||e.poison)?' · Poison risk':'';const parry=piercing?' · '+piercing+' piercing · '+parryChance(p.armor,e.attack,piercing)+'% parry':'';
 if(cmd.action==='pass'&&c.frozen)return 'Frozen creature · safe passage (other effects may still harm).';
 if(cmd.action==='pass')return (c.frozen?100:p.stealth)+'% stealth · '+p.dodge+'% dodge · Up to '+harm+' damage'+parry+poison;
 return 'Deal '+damage+(p.crit&&p.attack>e.armor?' / '+damage*2+' critical ('+p.crit+'%)':'')+' · '+(p.speed>=e.speed?'You strike first':'Enemy strikes first')+' · '+(p.speed>=e.speed&&damage>=c.hp!?'No counterattack':'Up to '+harm+' return damage')+(e.blast&&!c.frozen?' · Explosion '+e.blast:'')+(e.thorns?' · Thorns '+e.thorns+' even on kill':'')+(e.drain?' · Drain up to '+e.drain+' HP':'')+parry+poison;
 }
 if(cmd.action==='pass')return 'Pass '+label(c);
 if(cmd.action==='decline')return 'Decline '+label(c);
 if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;const updated=stats({...s,gear:{...s.gear,[item.slot]:item.id}});return 'Equip '+item.name+' · '+Object.entries(updated).filter(([k,v])=>k!=='evade'&&v!==p[k as keyof Stats]).map(([k,v])=>k+' '+p[k as keyof Stats]+' → '+v).join(', ')}
 if(c.kind==='heal')return 'Restore up to '+potionAmount(p)+' HP and cleanse poison.';
 if(c.kind==='hazard')return 'Razor Bloom · '+Math.max(0,3-s.shield)+' damage.';
 return label(c);
}
export function preview(s:State,cmd:Command):Preview{
 const allowed=[...legal(s),...artifactActions(s)].some(x=>sameCommand(x,cmd));
 const c=s.ring.find(x=>x.id===cmd.id),p=stats(s);
 const cleanses=cmd.action==='read'||cmd.action==='take'&&(c?.kind==='heal'||c?.kind==='curse');
 const tick=cleanses?0:s.poison;
 const result:Preview={legal:allowed,action:{...cmd},summary:describe(s,cmd),intents:[],poisonTick:tick,lethalRisk:null};
 if(!allowed)return result;
 if(c?.kind==='curse'&&cmd.action==='take')result.chances={curseResist:curseChance(p)};
 else if(c?.kind==='enemy'){
  const e=enemies.find(x=>x.id===c.ref)!,piercing=enemyPiercing(e,s.turn+1),hit=Math.max(1,p.attack-e.armor),crit=p.attack>e.armor?p.crit:0;
  const attack=cmd.action==='attack';
  if(attack)result.outgoing={min:hit,max:crit?hit*2:hit,criticalChance:crit};
  result.chances={dodge:p.dodge,parry:parryChance(p.armor,e.attack,piercing),...(attack?{}:{stealth:c.frozen?100:p.stealth})};
 }
 // Enumerate only boolean combat decisions, never generate new cards or sample the saved RNG.
 // Each currently implemented command has at most four decisions. A guard keeps extensions bounded.
 const missing=Symbol('decision'),branches:ReturnType<typeof resolve>[]=[];
 const visit=(path:boolean[])=>{let cursor=0;try{branches.push(resolve(s,cmd,chance=>{if(chance<=0)return false;if(chance>=100)return true;if(cursor===path.length)throw missing;return path[cursor++]}))}catch(e){if(e!==missing)throw e;if(path.length>=8)throw Error('Preview decision limit exceeded');visit([...path,false]);visit([...path,true])}};
 visit([]);
 // Collect all possible effect intents with conditionality derived from branch coverage.
 const intents=new Map<string,{intent:Intent;count:number}>();
 for(const branch of branches){
  const seen=new Set<string>();
  for(const event of branch.outcomes){
   let kind:Intent['kind']|undefined;
   if(event.type==='damage')kind=event.kind==='physical'||event.kind==='piercing'?(event.source==='spellbook'?'cast':cmd.action==='pass'?'pass':'strike'):event.kind;
   else if(event.type==='heal')kind='heal';
   else if(event.type==='status'&&event.kind==='poison'&&event.after>event.before)kind='poison';
   if(!kind)continue;
   const key=event.source+'|'+event.target+'|'+kind;
   if(seen.has(key))continue;seen.add(key);
   const prior=intents.get(key);if(prior)prior.count++;else intents.set(key,{intent:{source:event.source,target:event.target,kind,conditional:false},count:1});
  }
 }
 result.intents=Array.from(intents.values(),({intent,count})=>({...intent,conditional:count!==branches.length}));
 const totals=branches.map(b=>b.outcomes.filter((e):e is DamageEvent=>e.type==='damage'&&e.target==='player').reduce((sum,e)=>sum+e.hpBefore-e.hpAfter,0));
 const health=branches.map(b=>b.state.hp);
 result.incoming={min:Math.min(...totals),max:Math.max(...totals)};
 result.projectedHp={min:Math.min(...health),max:Math.max(...health)};
 result.lethalRisk=branches.some(b=>b.state.status==='lost');
 if(branches.every(b=>JSON.stringify(b.outcomes)===JSON.stringify(branches[0].outcomes)))result.certainOutcomes=branches[0].outcomes;
 if(result.outgoing){const amounts=branches.map(b=>b.outcomes.filter((e):e is DamageEvent=>e.type==='damage'&&e.source==='player'&&e.target===c?.id).reduce((n,e)=>n+e.amount,0));result.outgoing.min=Math.min(...amounts);result.outgoing.max=Math.max(...amounts)}
 if(result.incoming.max||result.projectedHp.min!==s.hp||result.projectedHp.max!==s.hp)result.summary+=' · HP '+result.projectedHp.min+(result.projectedHp.min===result.projectedHp.max?'':'–'+result.projectedHp.max)+(result.lethalRisk?' · LETHAL RISK':'');
 if(tick)result.summary+=' · Current poison tick '+tick;
 return result;
}
export function forecast(s:State,cmd:Command):string{return preview(s,cmd).summary}
export function restore(raw:string):State{const parsed=JSON.parse(raw) as State;if(parsed.version!==2||parsed.rules!==6||parsed.content!==contentVersion||!Number.isInteger(parsed.seed)||!Array.isArray(parsed.log)||parsed.log.length>100000)throw Error('Incompatible save');let s=start(parsed.seed);for(const c of parsed.log){const r=transition(s,c);if(!r.accepted)throw Error('Invalid replay');s=r.state}if(JSON.stringify(s)!==JSON.stringify(parsed))throw Error('Save state does not match replay');return s}
export function policy(s:State):Command{const opts=legal(s);return opts.find(x=>x.action==='equip')??opts.find(x=>x.action==='take'&&s.ring.find(c=>c.id===x.id)?.kind==='heal')??opts.find(x=>x.action==='attack')??opts.find(x=>x.action==='exit'&&!s.ring.find(c=>c.id===x.id)?.ref)??opts.find(x=>x.action==='take'&&s.ring.find(c=>c.id===x.id)?.kind==='shrine')??opts.find(x=>x.action==='exit')??opts.find(x=>x.action==='pass'&&x.id===s.ring[s.gap]?.id)??opts[0]!}
export function simulate(seed:number){let s=start(seed);while(s.status==='playing'&&s.turn<200)s=transition(s,policy(s)).state;return s}


export function branchPolicy(s:State):Command{
 const opts=legal(s);
 const gate=opts.find(c=>c.action==='exit'&&s.ring.find(x=>x.id===c.id)?.ref===(s.room===0?'sanctuary':'trial'));
 const shrine=opts.find(c=>c.action==='take'&&s.ring.find(x=>x.id===c.id)?.kind==='shrine');
 const heal=opts.find(c=>c.action==='take'&&s.ring.find(x=>x.id===c.id)?.kind==='heal');
 const gear=opts.find(c=>c.action==='equip'&&c.item==='moonward')??opts.find(c=>{if(c.action!=='equip')return false;const item=items.find(i=>i.id===(c.item??s.ring.find(x=>x.id===c.id)?.ref));const old=items.find(i=>i.id===s.gear[item!.slot]);return !old||(item!.stats.attack??0)>(old.stats.attack??0)||(item!.stats.armor??0)>(old.stats.armor??0)});
 if(s.room===0){if(gear&&!s.gear.weapon)return gear;return gate??opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 if(s.region==='sanctuary'){if(shrine&&!Object.values(s.boons).some(Boolean))return shrine;if(heal)return heal;if(gate&&Object.values(s.boons).some(Boolean))return gate;return opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 if(s.room===3&&!s.gear.armor){const armor=opts.find(c=>c.action==='equip'&&items.find(i=>i.id===(c.item??s.ring.find(x=>x.id===c.id)?.ref))?.slot==='armor');return armor??opts.find(c=>c.action==='pass'&&c.id===neighbors(s)[0]?.id)??policy(s)}
 return gear??(s.hp<s.maxHp?heal:undefined)??opts.find(c=>c.action==='attack')??opts.find(c=>c.action==='exit')??opts.find(c=>c.action==='pass'&&c.id===neighbors(s).at(-1)?.id)??policy(s)
}
export function simulateBranch(seed:number){let s=start(seed);while(s.status==='playing'&&s.turn<200)s=transition(s,branchPolicy(s)).state;return s}
