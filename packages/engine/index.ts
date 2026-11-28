import {enemies,items,contentVersion,type Slot,type Stats} from '../content/index.ts';
export type Card={id:string;kind:'enemy'|'gear'|'heal'|'hazard'|'exit';ref?:string;hp?:number};
export type Command={id:string;action:'attack'|'pass'|'equip'|'decline'|'take'|'exit'};
export type State={version:1;content:number;seed:number;rng:number;room:number;turn:number;hp:number;maxHp:number;poison:number;shield:number;gear:Partial<Record<Slot,string>>;ring:Card[];gap:number;status:'playing'|'won'|'lost';log:Command[];message:string};
export const roomNames=['The Ashen Gate','The Mire Below','The Ossuary','The Hollow Crown'];
export function stats(s:State):Stats{const out={attack:4,armor:0,speed:3,evade:35,shield:0};for(const id of Object.values(s.gear)){const item=items.find(i=>i.id===id);if(item)for(const k of Object.keys(item.stats) as (keyof Stats)[])out[k]+=item.stats[k]??0}out.evade=Math.min(90,Math.max(0,out.evade));return out}
function random(s:State){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function choose<T>(s:State,a:T[]):T{return a[Math.floor(random(s)*a.length)]!}
function generate(s:State){let n=0;const card=(kind:Card['kind'],ref?:string,hp?:number):Card=>({id:s.room+'-'+n++,kind,ref,hp});const foe=(id:string)=>card('enemy',id,enemies.find(e=>e.id===id)!.hp);
 const slot:Slot[]=['weapon','armor','charm','boots'];
 const gear=(sl:Slot)=>card('gear',choose(s,items.filter(i=>i.slot===sl)).id);
 s.ring=s.room===3?[gear('weapon'),foe('warden'),card('heal'),gear('armor'),card('exit')]:[gear(slot[s.room]),foe(choose(s,enemies.slice(0,Math.min(5,3+s.room))).id),card('heal'),gear(slot[s.room+1]),foe(choose(s,enemies.slice(0,5)).id),card('hazard'),card('exit')];
 s.gap=0;
}
export function start(seed:number):State{const s:State={version:1,content:contentVersion,seed:seed>>>0,rng:seed>>>0,room:0,turn:0,hp:16,maxHp:16,poison:0,shield:0,gear:{},ring:[],gap:0,status:'playing',log:[],message:'The gate opens.'};generate(s);return s}
export function neighbors(s:State):Card[]{const n=s.ring.length;return n?[s.ring[(s.gap+n-1)%n],s.ring[s.gap%n]].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i):[]}
export function legal(s:State):Command[]{if(s.status!=='playing')return [];return neighbors(s).flatMap(c=>{const actions:Command['action'][]=c.kind==='enemy'?['attack','pass']:c.kind==='gear'?['equip','decline','pass']:c.kind==='exit'?(s.room===3&&s.ring.some(x=>x.ref==='warden')?['pass']:['exit','pass']):['take','pass'];return actions.map(action=>({id:c.id,action}))})}
export function label(c:Card){return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.name:c.kind==='gear'?items.find(i=>i.id===c.ref)!.name:c.kind==='heal'?'Restorative Flask':c.kind==='hazard'?'Razor Bloom':'Descending Gate'}
export function symbol(c:Card){return c.kind==='enemy'?enemies.find(e=>e.id===c.ref)!.symbol:c.kind==='gear'?'⚔':c.kind==='heal'?'✚':c.kind==='hazard'?'✷':'◈'}
function hurt(s:State,n:number,events:string[]){const d=Math.max(0,n);const absorbed=Math.min(s.shield,d);s.shield-=absorbed;s.hp=Math.max(0,s.hp-d+absorbed);if(d)events.push('Damage '+(d-absorbed)+(absorbed?' (shield '+absorbed+')':''))}
function remove(s:State,id:string){const i=s.ring.findIndex(c=>c.id===id);if(i<0)return;s.ring.splice(i,1);if(i<s.gap)s.gap--;s.gap=s.ring.length?s.gap%s.ring.length:0}
function pass(s:State,i:number){const n=s.ring.length;s.gap=i===s.gap?(s.gap+1)%n:(s.gap+n-1)%n}
export function transition(state:State,cmd:Command):{state:State;events:string[];accepted:boolean}{
 if(!legal(state).some(c=>c.id===cmd.id&&c.action===cmd.action))return {state,events:['Illegal action'],accepted:false};
 const s=structuredClone(state),events:string[]=[],i=s.ring.findIndex(c=>c.id===cmd.id),c=s.ring[i],p=stats(s);s.turn++;s.log.push({...cmd});
 const strike=(e:typeof enemies[number])=>{hurt(s,Math.max(0,e.attack-p.armor)+(e.id==='warden'&&s.turn%3===0?2:0),events);if(e.poison&&s.hp>0)s.poison=Math.max(s.poison,e.poison)};
 const deaths=()=>{while(true){const dead=s.ring.find(x=>x.kind==='enemy'&&x.hp!<=0);if(!dead)break;const e=enemies.find(x=>x.id===dead.ref)!;const idx=s.ring.indexOf(dead);const adjacent=[s.ring[(idx+s.ring.length-1)%s.ring.length],s.ring[(idx+1)%s.ring.length]];remove(s,dead.id);events.push(e.name+' falls');if(e.blast){events.push('Explosion');hurt(s,e.blast,events);for(const x of new Set(adjacent))if(x!==dead&&x.kind==='enemy')x.hp!-=e.blast}}};
 if(c.kind==='enemy'){const e=enemies.find(x=>x.id===c.ref)!;
 if(cmd.action==='pass'){if(random(s)*100<p.evade)events.push('Evaded '+e.name);else strike(e);pass(s,i)}
 else {const hit=()=>{c.hp!-=Math.max(0,p.attack-e.armor);events.push('Struck '+e.name+' for '+Math.max(0,p.attack-e.armor))};if(p.speed>=e.speed){hit();if(c.hp!>0)strike(e)}else{strike(e);if(s.hp>0)hit()}deaths()}
 }else if(cmd.action==='pass'){pass(s,i);events.push('Passed '+label(c))}
 else if(c.kind==='gear'){if(cmd.action==='equip'){const item=items.find(x=>x.id===c.ref)!;s.gear[item.slot]=item.id;s.shield=stats(s).shield;events.push('Equipped '+item.name)}else events.push('Declined '+label(c));remove(s,c.id)}
 else if(c.kind==='heal'){s.hp=Math.min(s.maxHp,s.hp+5);events.push('Restored health');remove(s,c.id)}
 else if(c.kind==='hazard'){hurt(s,3,events);events.push('Razor Bloom');remove(s,c.id)}
 else if(c.kind==='exit'){if(s.room===3){s.status='won';events.push('Escaped the Hollow Crown')}else{s.room++;generate(s);events.push('Descended into '+roomNames[s.room])}}
 if(s.poison>0){hurt(s,1,events);s.poison--;events.push('Poison tick')}
 if(s.hp<=0){s.status='lost';events.push('You fell in '+roomNames[s.room])}
 s.message=events.join('. ');return {state:s,events,accepted:true}
}
export function forecast(s:State,cmd:Command):string{if(!legal(s).some(x=>x.id===cmd.id&&x.action===cmd.action))return 'Unavailable';const c=s.ring.find(x=>x.id===cmd.id)!;if(c.kind==='enemy'&&cmd.action==='pass'){const p=stats(s),e=enemies.find(x=>x.id===c.ref)!;return p.evade+'% evade; otherwise '+Math.max(0,e.attack-p.armor+(e.id==='warden'&&(s.turn+1)%3===0?2:0)-s.shield)+' strike damage'+(e.poison?' and poison':'')+(s.poison?' + poison tick':'')}
 const r=transition(s,cmd);return r.events.join('. ')+' · Health '+s.hp+' → '+r.state.hp+(r.state.status==='lost'?' · FATAL':'')+(cmd.action==='equip'?' · Stats '+Object.entries(stats(r.state)).filter(([k,v])=>v!==stats(s)[k as keyof Stats]).map(([k,v])=>k+' '+stats(s)[k as keyof Stats]+' → '+v).join(', '):'')}
export function restore(raw:string):State{const parsed=JSON.parse(raw) as State;if(parsed.version!==1||parsed.content!==contentVersion||!Number.isInteger(parsed.seed)||!Array.isArray(parsed.log)||parsed.log.length>100000)throw Error('Incompatible save');let s=start(parsed.seed);for(const c of parsed.log){const r=transition(s,c);if(!r.accepted)throw Error('Invalid replay');s=r.state}if(JSON.stringify(s)!==JSON.stringify(parsed))throw Error('Save state does not match replay');return s}
export function policy(s:State):Command{const opts=legal(s);return opts.find(x=>x.action==='equip')??opts.find(x=>x.action==='take'&&s.ring.find(c=>c.id===x.id)?.kind==='heal')??opts.find(x=>x.action==='attack')??opts.find(x=>x.action==='exit')??opts.find(x=>x.action==='pass'&&x.id===s.ring[s.gap]?.id)??opts[0]!}
export function simulate(seed:number){let s=start(seed);while(s.status==='playing'&&s.turn<200)s=transition(s,policy(s)).state;return s}

