import {unlockGroups,type UnlockGroup,type Enemy} from '../content/index.ts';
import type {State,Card} from './index.ts';
export const modeContentVersion=11;
export const challengeContentVersion=12;
export const referenceContentVersion=13;
export const modifiers=['frail','sealed','relentless'] as const;
export const referenceDailyModifiers=['berserker','clear-minded','committed','vampire','bloodlust','demolitions','giants-fall','high-explosives','lashing-out','lunge-attacks','one-choice','power-bounty','strong-brews'] as const;
export type Modifier=typeof modifiers[number]|typeof referenceDailyModifiers[number];
export const modifierInfo:Record<Modifier,string>={frail:'Frail vessel: −4 maximum health',sealed:'Sealed vaults: no reward rerolls',relentless:'Relentless: clear every core room; half soul income',berserker:'Berserker: no spellbooks or scrolls', 'clear-minded':'Clear minded: 1 attack, 10 clarity at start', committed:'Committed: occupied slots cannot be replaced',vampire:'Vampire: attacks heal half damage; no potions',
 bloodlust:'Bloodlust: heal fully on kill; lose 1 HP each turn; no potions',
 demolitions:'Demolitions: +10 max HP; creatures without an explosion explode for 4',
 'giants-fall':'Giants fall: start with 100 HP; no potions',
 'high-explosives':'High explosives: double explosion damage',
 'lashing-out':'Lashing out: guaranteed critical hits; no positive defense from equipment',
 'lunge-attacks':'Lunge attacks: pass the attacked creature',
 'one-choice':'One choice: no rerolls',
 'power-bounty':'Power bounty: +1 random primary stat on credited kill',
 'strong-brews':'Strong brews: double healing from potions, fewer potions'
};
export const hasModifier=(s:State,m:Modifier)=>s.rules>=16&&!!s.config?.modifiers?.includes(m);
export const difficulties=['story','normal','harsh'] as const;
export type Difficulty=typeof difficulties[number];
export const startingLights=['emberlight','moth-lantern','pale-beacon','eclipse-lamp'] as const;
export type StartingLight=typeof startingLights[number];
export type RunConfig={difficulty:Difficulty;light:StartingLight;mode:'campaign'|'daily';date?:string;modifiers?:Modifier[];unlocks?:UnlockGroup[]};
export const defaultConfig:RunConfig={difficulty:'normal',light:'emberlight',mode:'campaign'};
export const difficultyInfo:Record<Difficulty,{hp:number;damage:number;price:number;description:string}>={
 story:{hp:.8,damage:.75,price:.8,description:'Lower enemy health, damage and prices'},
 normal:{hp:1,damage:1,price:1,description:'Standard campaign'},
 harsh:{hp:1.35,damage:1.3,price:1.2,description:'Stronger enemies and higher prices'}
};
export function dailySeed(date:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('Invalid UTC date');
 let h=2166136261;for(const c of 'mordrix-daily-v1:'+date){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0}return h;
}
export function normalizeConfig(config:RunConfig=defaultConfig,rules=15):RunConfig{
 if(!config||!difficulties.includes(config.difficulty)||!startingLights.includes(config.light)||!['campaign','daily'].includes(config.mode))throw Error('Invalid run configuration');
 const mods=config.modifiers??[],unlocks=config.unlocks??[];
 if(!Array.isArray(mods)||!Array.isArray(unlocks)||mods.some(m=>!(rules>=17?[...modifiers,...referenceDailyModifiers]:[...modifiers]).includes(m))||unlocks.some(g=>!unlockGroups.includes(g)))throw Error('Invalid challenge settings');
 if(rules<16&&(config.modifiers!==undefined||config.unlocks!==undefined))throw Error('Challenge settings require rule 16');
 const extra=rules>=16?{modifiers:[...modifiers,...(rules>=17?referenceDailyModifiers:[])].filter(m=>mods.includes(m)),unlocks:unlockGroups.filter(g=>unlocks.includes(g))}:{};
 if(config.mode==='daily'){
 const seed=dailySeed(config.date??'');
 if(config.difficulty!=='normal'||config.light!=='emberlight'||unlocks.length)throw Error('Daily configuration is fixed');
 if(rules>=17){const first=seed%referenceDailyModifiers.length;const second=(first+1+(seed>>>8)%(referenceDailyModifiers.length-1))%referenceDailyModifiers.length;const selected=referenceDailyModifiers.filter((_,i)=>i===first||i===second);if(mods.length&&JSON.stringify(mods)!==JSON.stringify(selected))throw Error('Daily modifiers mismatch');return {difficulty:'normal',light:'emberlight',mode:'daily',date:config.date,modifiers:selected,unlocks:[]}}
 if(mods.length)throw Error('Daily configuration is fixed');return {difficulty:'normal',light:'emberlight',mode:'daily',date:config.date,...extra}
 }
 if(config.date!==undefined)throw Error('Campaign cannot have daily date');
 return {difficulty:config.difficulty,light:config.light,mode:'campaign',...extra};
}
/** At 17:00 Pacific local time the next daily identity begins, including DST. */
export function referenceDailyDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const part=(name:string)=>parts.find(p=>p.type===name)!.value;
 const date=new Date(Date.UTC(Number(part('year')),Number(part('month'))-1,Number(part('day'))));
 if(Number(part('hour'))<17)date.setUTCDate(date.getUTCDate()-1);
 return date.toISOString().slice(0,10);
}
export const dailyConfig=(date:string,rules=15):RunConfig=>normalizeConfig({difficulty:'normal',light:'emberlight',mode:'daily',date},rules);
export const depthCount=(s:State)=>s.config?.mode==='daily'?7:16;
export function difficultyFor(s:State){const p=difficultyInfo[s.config?.difficulty??"normal"];return s.rules>=27&&s.config?.mode==="campaign"&&s.config.difficulty==="harsh"?{...p,hp:1.2,damage:1.15,price:1.05}:p;}
export function effectiveEnemy(s:State,e:Enemy):Enemy{
 if(!s.config||e.behavior==='neutral')return e;
 const dailyBoss=s.config.mode==='daily'&&(e.behavior==='dawn-boss'||e.behavior==='dusk-boss');
 if(s.config.difficulty==='normal'&&!dailyBoss)return e;
 const p=difficultyFor(s),d=(n:number)=>n===0?0:Math.max(1,Math.round(n*p.damage*(dailyBoss?.65:1)));
 return {...e,hp:Math.max(1,Math.round(e.hp*p.hp*(dailyBoss?.65:1))),attack:d(e.attack),poison:d(e.poison),blast:d(e.blast),...(e.piercing===undefined?{}:{piercing:d(e.piercing)}),...(e.thorns===undefined?{}:{thorns:d(e.thorns)})};
}
export function scaleDamage(s:State,n:number,boss=false){return s.config?Math.max(1,Math.round(n*difficultyFor(s).damage*(boss&&s.config.mode==='daily'?.65:1))):n}
export function scaledEnemyHp(s:State,e:Enemy){return effectiveEnemy(s,e).hp}
export function bossHalf(s:State,c:Card,e:Enemy){return c.hp!<=Math.floor(effectiveEnemy(s,e).hp/2)}
export function runScore(s:State,kills:number,soulsEarned=s.souls){
 if(s.rules>=17&&s.config?.mode==='daily')return Math.max(0,250+(s.status==='won'?7:s.room)*750+(s.status==='won'?1000:0)+kills*50+soulsEarned*2-s.turn*20);

 return Math.max(0,(s.room+1)*1000+(s.status==='won'?5000:0)+kills*50+s.souls*3-s.turn*5);
}
