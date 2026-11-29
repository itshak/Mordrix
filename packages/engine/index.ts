import {enemies,items,itemPrice,contentVersion,type Slot,type Stats} from '../content/index.ts';
export type Card={id:string;kind:'enemy'|'gear'|'heal'|'hazard'|'exit'|'curse'|'shrine';ref?:string;hp?:number;options?:string[];shop?:boolean};
export type Command={id:string;action:'attack'|'pass'|'equip'|'decline'|'take'|'exit'|'reroll'|'cast'|'read';item?:string};
export type Region="normal"|"sanctuary"|"trial";
export type State={version:1;content:number;seed:number;rng:number;room:number;region:Region;route:Region[];boons:{attack:number;armor:number;clarity:number};turn:number;hp:number;maxHp:number;souls:number;spellReady:number;poison:number;shield:number;gear:Partial<Record<Slot,string>>;ring:Card[];gap:number;status:'playing'|'won'|'lost';log:Command[];message:string};
export const roomNames=['The Ashen Gate','The Mire Below','The Ossuary','The Hollow Crown'];
export function roomName(s:State){return s.region==='sanctuary'?'The Silent Sanctuary':s.region==='trial'?'The Thorn Crucible':roomNames[s.room]}
export function stats(s:State):Stats{const out:Stats={attack:4+s.boons.attack,armor:s.boons.armor,speed:3,evade:34,shield:0,clarity:s.boons.clarity,crit:0,dodge:0,health:0,stealth:0};for(const id of Object.values(s.gear)){const item=items.find(i=>i.id===id);if(item)for(const k of Object.keys(item.stats) as (keyof Stats)[])out[k]+=item.stats[k]??0}out.stealth=clamp(out.evade+out.stealth+Math.floor(out.speed/2),80);out.evade=out.stealth;out.dodge=clamp(out.dodge+Math.floor(out.speed/2),80);out.crit=clamp(out.crit+Math.floor(out.clarity/1.5),80);return out}
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n));
export function parryChance(defense:number,attack:number,piercing:number){if(defense<attack)return 0;if(!piercing)return 100;const x=defense-attack;return x>=20?80:x>=10?60:x>=8?50:x>=6?40:x>=4?30:x>=2?25:20}
export function curseChance(p:Stats){return clamp(50+Math.max(0,p.clarity)*5,90)}
export function potionAmount(p:Stats){return 5+Math.max(0,Math.floor(p.clarity/2.5))}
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
export function start(seed:number):State{const s:State={version:1,content:contentVersion,seed:seed>>>0,rng:seed>>>0,room:0,region:"normal",route:["normal"],boons:{attack:0,armor:0,clarity:0},turn:0,hp:16,maxHp:16,souls:0,spellReady:0,poison:0,shield:0,gear:{light:"emberlight"},ring:[],gap:0,status:'playing',log:[],message:'The gate opens.'};generate(s);return s}
export function neighbors(s:State):Card[]{const n=s.ring.length;return n?[s.ring[(s.gap+n-1)%n],s.ring[s.gap%n]].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i):[]}
export function legal(s:State):Command[]{if(s.status!=='playing')return [];return neighbors(s).flatMap(c=>{const actions:Command['action'][]=c.kind==='enemy'?['attack','pass']:c.kind==='gear'?['equip','decline','pass']:c.kind==='exit'?((s.room===3||s.region==='trial')&&s.ring.some(x=>x.kind==='enemy')?['pass']:['exit','pass']):['take','pass'];if(c.options){const choices:Command[]=c.options.filter(item=>!c.shop||s.souls>=itemPrice(items.find(i=>i.id===item)!)).map(item=>({id:c.id,action:'equip',item}));return [...choices,{id:c.id,action:'decline'},{id:c.id,action:'pass'},...(!c.shop&&s.souls>=4?[{id:c.id,action:'reroll' as const}]:[])]}return actions.map(action=>({id:c.id,action}))})}
export function artifactActions(s:State):Command[]{if(s.status!=='playing')return [];const out:Command[]=[];if(s.gear.spellbook==='tome'&&s.turn>=s.spellReady&&neighbors(s).some(c=>c.kind==='enemy'))out.push({id:'spellbook',action:'cast'});if(s.gear.scroll==='sigil')out.push({id:'scroll',action:'read'});return out}
function sameCommand(a:Command,b:Command){return a.id===b.id&&a.action===b.action&&a.item===b.item}
export function label(c:Card){if(c.kind==='exit'&&c.ref==='sanctuary')return 'Sanctuary Gate';if(c.kind==='exit'&&c.ref==='trial')return 'Crucible Gate';if(c.kind==='shrine')return c.ref==='attack'?'Shrine of Might':c.ref==='armor'?'Shrine of Stone':'Shrine of Insight';if(c.shop)return 'Wandering Merchant';if(c.options)return 'Relic Cache';if(c.kind==='curse')return 'Cursed Chalice';return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.name:c.kind==='gear'?items.find(i=>i.id===c.ref)!.name:c.kind==='heal'?'Restorative Flask':c.kind==='hazard'?'Razor Bloom':'Descending Gate'}
export function symbol(c:Card){return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.symbol:c.kind==='gear'?'⚔':c.kind==='shrine'?'✧':c.kind==='curse'?'☽':c.kind==='heal'?'✚':c.kind==='hazard'?'✷':'◈'}
function hurt(s:State,n:number,events:string[]){const d=Math.max(0,n);const absorbed=Math.min(s.shield,d);s.shield-=absorbed;s.hp=Math.max(0,s.hp-d+absorbed);if(d)events.push('Damage '+(d-absorbed)+(absorbed?' (shield '+absorbed+')':''))}
function remove(s:State,id:string){const i=s.ring.findIndex(c=>c.id===id);if(i<0)return;s.ring.splice(i,1);if(i<s.gap)s.gap--;s.gap=s.ring.length?s.gap%s.ring.length:0}
function pass(s:State,i:number){const n=s.ring.length;s.gap=i===s.gap?(s.gap+1)%n:(s.gap+n-1)%n}
export function transition(state:State,cmd:Command):{state:State;events:string[];accepted:boolean}{
 if(![...legal(state),...artifactActions(state)].some(c=>sameCommand(c,cmd)))return {state,events:['Illegal action'],accepted:false};
 const s=structuredClone(state),events:string[]=[],i=s.ring.findIndex(c=>c.id===cmd.id),c=s.ring[i],p=stats(s);s.turn++;s.log.push({...cmd});
 const strike=(e:typeof enemies[number],target:Card)=>{if(random(s)*100<p.dodge){events.push('Dodged '+e.name);return}const piercing=enemyPiercing(e,s.turn);const physical=Math.max(0,e.attack-p.armor);const parried=piercing>0&&random(s)*100<parryChance(p.armor,e.attack,piercing);if(parried)events.push('Parried piercing');const beforeHp=s.hp;hurt(s,physical+(parried?0:piercing),events);if(e.drain&&s.hp<beforeHp){const healed=Math.min(e.hp-target.hp!,e.drain,beforeHp-s.hp);target.hp!+=healed;if(healed>0)events.push(e.name+' drained '+healed+' HP')}if(e.poison&&s.hp>0)s.poison=Math.max(s.poison,e.poison)};
 const deaths=()=>{while(true){const dead=s.ring.find(x=>x.kind==='enemy'&&x.hp!<=0);if(!dead)break;const e=enemies.find(x=>x.id===dead.ref)!;const idx=s.ring.indexOf(dead);const adjacent=[s.ring[(idx+s.ring.length-1)%s.ring.length],s.ring[(idx+1)%s.ring.length]];remove(s,dead.id);const reward=Math.max(1,Math.round(e.hp*(1+Math.max(0,p.clarity)*.035)));s.souls+=reward;events.push(e.name+' falls','+'+reward+' souls');if(e.blast){events.push('Explosion');hurt(s,e.blast,events);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy')x.hp!-=e.blast}}};
 if(cmd.action==='cast'){s.spellReady=s.turn+3;for(const foe of neighbors(s).filter(x=>x.kind==='enemy')){foe.hp!-=3;events.push('Embers hit '+label(foe)+' for 3')}deaths()}
 else if(cmd.action==='read'){delete s.gear.scroll;s.shield+=4;s.poison=0;events.push('Ward Sigil: +4 shield, poison cleansed')}
 else if(cmd.action==='reroll'){s.souls-=4;const pool=items.filter(i=>!c.options!.includes(i.id)&&s.gear[i.slot]!==i.id);c.options=[];while(c.options.length<3&&pool.length){const index=Math.floor(random(s)*pool.length);c.options.push(pool.splice(index,1)[0].id)}c.ref=c.options[0];events.push('Cache rerolled for 4 souls')}
 else if(c.kind==='enemy'){const e=enemies.find(x=>x.id===c.ref)!;
 if(cmd.action==='pass'){if(random(s)*100<p.stealth)events.push('Sneaked past '+e.name);else strike(e,c);pass(s,i)}
 else {const hit=()=>{const raw=p.attack-e.armor;const critical=raw>0&&random(s)*100<p.crit;const damage=Math.max(1,raw)*(critical?2:1);c.hp!-=damage;events.push('Struck '+e.name+' for '+damage+(critical?' (critical)':''));if(e.thorns){hurt(s,e.thorns,events);events.push('Thorns '+e.thorns)}};if(p.speed>=e.speed){hit();if(c.hp!>0)strike(e,c)}else{strike(e,c);if(s.hp>0)hit()}deaths()}
 }else if(cmd.action==='pass'){pass(s,i);events.push('Passed '+label(c))}
 else if(c.kind==='gear'){if(cmd.action==='equip'){const item=items.find(x=>x.id===(cmd.item??c.ref))!;if(c.shop){const cost=itemPrice(item);s.souls-=cost;events.push('Spent '+cost+' souls')}s.gear[item.slot]=item.id;if(item.slot==='spellbook')s.spellReady=s.turn;const updated=stats(s);const maxHp=Math.max(1,16+updated.health);s.hp=Math.max(0,Math.min(maxHp,s.hp+maxHp-s.maxHp));s.maxHp=maxHp;s.shield=Math.max(0,s.shield+updated.shield-p.shield);events.push('Equipped '+item.name)}else events.push('Declined '+label(c));remove(s,c.id)}
 else if(c.kind==='heal'){s.hp=Math.min(s.maxHp,s.hp+potionAmount(p));events.push('Restored health');remove(s,c.id)}
 else if(c.kind==='shrine'){const stat=c.ref as keyof State['boons'];s.boons[stat]+=stat==='clarity'?2:1;events.push('Permanent blessing: +'+(stat==='clarity'?2:1)+' '+stat);for(const altar of s.ring.filter(x=>x.kind==='shrine'))remove(s,altar.id)}
 else if(c.kind==='curse'){if(random(s)*100<curseChance(p)){s.hp=Math.min(s.maxHp,s.hp+7);events.push('Curse resisted: healed up to 7')}else{s.hp=Math.max(0,s.hp-3);events.push('Curse: lost 3 health')}remove(s,c.id)}
 else if(c.kind==='hazard'){hurt(s,3,events);events.push('Razor Bloom');remove(s,c.id)}
 else if(c.kind==='exit'){if(s.room===3){s.status='won';events.push('Escaped the Hollow Crown')}else{s.room++;s.region=c.ref==='sanctuary'?'sanctuary':c.ref==='trial'?'trial':'normal';s.route.push(s.region);generate(s);events.push('Descended into '+roomName(s))}}
 if(s.poison>0){hurt(s,1,events);s.poison--;events.push('Poison tick')}
 if(s.hp<=0){s.status='lost';events.push('You fell in '+roomName(s))}
 s.message=events.join('. ');return {state:s,events,accepted:true}
}
export function enemyPiercing(e:typeof enemies[number],turn:number){return (e.piercing??0)+(e.id==='warden'&&turn%3===0?2:0)}
export function forecast(s:State,cmd:Command):string{
 if(![...legal(s),...artifactActions(s)].some(x=>sameCommand(x,cmd)))return 'Unavailable';
 if(cmd.action==='cast')return 'Deal 3 piercing damage to each adjacent enemy. Recharge after 3 turns.';
 if(cmd.action==='read')return 'Consume scroll: gain 4 shield and cleanse poison.';
 if(cmd.action==='reroll')return 'Spend 4 souls for three new relic choices.';
 const c=s.ring.find(x=>x.id===cmd.id)!,p=stats(s);
 if(c.kind==='exit'&&cmd.action==='exit')return c.ref==='sanctuary'?'Safe route: healing and one permanent blessing. No merchant or combat.':c.ref==='trial'?'Dangerous route: defeat all three creatures to leave; choose a powerful relic.':'Descend to the next dungeon.';
 if(c.kind==='shrine'&&cmd.action==='take')return 'Permanent +'+(c.ref==='clarity'?2:1)+' '+c.ref+'. Other shrines disappear.';
 if(c.kind==='curse'&&cmd.action==='take')return curseChance(p)+'% chance to heal 7 HP; otherwise lose 3 HP (ignores shield).';
 if(c.kind==='enemy'){
 const e=enemies.find(x=>x.id===c.ref)!;const piercing=enemyPiercing(e,s.turn+1);const harm=Math.max(0,Math.max(0,e.attack-p.armor)+piercing-s.shield);const damage=Math.max(1,p.attack-e.armor);const poison=(s.poison||e.poison)?' · Poison risk':'';const parry=piercing?' · '+piercing+' piercing · '+parryChance(p.armor,e.attack,piercing)+'% parry':'';
 if(cmd.action==='pass')return p.stealth+'% stealth · '+p.dodge+'% dodge · Up to '+harm+' damage'+parry+poison;
 return 'Deal '+damage+(p.crit&&p.attack>e.armor?' / '+damage*2+' critical ('+p.crit+'%)':'')+' · '+(p.speed>=e.speed?'You strike first':'Enemy strikes first')+' · '+(p.speed>=e.speed&&damage>=c.hp!?'No counterattack':'Up to '+harm+' return damage')+(e.blast?' · Explosion '+e.blast:'')+(e.thorns?' · Thorns '+e.thorns+' even on kill':'')+(e.drain?' · Drain up to '+e.drain+' HP':'')+parry+poison;
 }
 const r=transition(s,cmd);return r.events.join('. ')+' · Health '+s.hp+' → '+r.state.hp+(r.state.status==='lost'?' · FATAL':'')+(cmd.action==='equip'?' · '+Object.entries(stats(r.state)).filter(([k,v])=>k!=='evade'&&v!==p[k as keyof Stats]).map(([k,v])=>k+' '+p[k as keyof Stats]+' → '+v).join(', '):'')
}
export function restore(raw:string):State{const parsed=JSON.parse(raw) as State;if(parsed.version!==1||parsed.content!==contentVersion||!Number.isInteger(parsed.seed)||!Array.isArray(parsed.log)||parsed.log.length>100000)throw Error('Incompatible save');let s=start(parsed.seed);for(const c of parsed.log){const r=transition(s,c);if(!r.accepted)throw Error('Invalid replay');s=r.state}if(JSON.stringify(s)!==JSON.stringify(parsed))throw Error('Save state does not match replay');return s}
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
