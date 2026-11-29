import {unlockGroups,type UnlockGroup,type Enemy} from '../content/index.ts';
import type {State,Card} from './index.ts';
export const modeContentVersion=11;
export const challengeContentVersion=12;
export const modifiers=['frail','sealed','relentless'] as const;
export type Modifier=typeof modifiers[number];
export const modifierInfo:Record<Modifier,string>={frail:'Frail vessel: −4 maximum health',sealed:'Sealed vaults: no reward rerolls',relentless:'Relentless: clear every core room; half soul income'};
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
 if(!Array.isArray(mods)||!Array.isArray(unlocks)||mods.some(m=>!modifiers.includes(m))||unlocks.some(g=>!unlockGroups.includes(g)))throw Error('Invalid challenge settings');
 if(rules<16&&(config.modifiers!==undefined||config.unlocks!==undefined))throw Error('Challenge settings require rule 16');
 const extra=rules>=16?{modifiers:modifiers.filter(m=>mods.includes(m)),unlocks:unlockGroups.filter(g=>unlocks.includes(g))}:{};
 if(config.mode==='daily'){dailySeed(config.date??'');if(config.difficulty!=='normal'||config.light!=='emberlight'||mods.length||unlocks.length)throw Error('Daily configuration is fixed');return {difficulty:'normal',light:'emberlight',mode:'daily',date:config.date,...extra}}
 if(config.date!==undefined)throw Error('Campaign cannot have daily date');
 return {difficulty:config.difficulty,light:config.light,mode:'campaign',...extra};
}
export const dailyConfig=(date:string,rules=15):RunConfig=>normalizeConfig({difficulty:'normal',light:'emberlight',mode:'daily',date},rules);
export const depthCount=(s:State)=>s.config?.mode==='daily'?7:16;
export function effectiveEnemy(s:State,e:Enemy):Enemy{
 if(!s.config||e.behavior==='neutral')return e;
 const dailyBoss=s.config.mode==='daily'&&(e.behavior==='dawn-boss'||e.behavior==='dusk-boss');
 if(s.config.difficulty==='normal'&&!dailyBoss)return e;
 const p=difficultyInfo[s.config.difficulty],d=(n:number)=>n===0?0:Math.max(1,Math.round(n*p.damage*(dailyBoss?.65:1)));
 return {...e,hp:Math.max(1,Math.round(e.hp*p.hp*(dailyBoss?.65:1))),attack:d(e.attack),poison:d(e.poison),blast:d(e.blast),...(e.piercing===undefined?{}:{piercing:d(e.piercing)}),...(e.thorns===undefined?{}:{thorns:d(e.thorns)})};
}
export function scaleDamage(s:State,n:number,boss=false){return s.config?Math.max(1,Math.round(n*difficultyInfo[s.config.difficulty].damage*(boss&&s.config.mode==='daily'?.65:1))):n}
export function scaledEnemyHp(s:State,e:Enemy){return effectiveEnemy(s,e).hp}
export function bossHalf(s:State,c:Card,e:Enemy){return c.hp!<=Math.floor(effectiveEnemy(s,e).hp/2)}
export function runScore(s:State,kills:number){
 return Math.max(0,(s.room+1)*1000+(s.status==='won'?5000:0)+kills*50+s.souls*3-s.turn*5);
}
