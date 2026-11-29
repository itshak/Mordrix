import type {Enemy} from '../content/index.ts';
import type {State,Card} from './index.ts';
export const modeContentVersion=11;
export const difficulties=['story','normal','harsh'] as const;
export type Difficulty=typeof difficulties[number];
export const startingLights=['emberlight','moth-lantern','pale-beacon','eclipse-lamp'] as const;
export type StartingLight=typeof startingLights[number];
export type RunConfig={difficulty:Difficulty;light:StartingLight;mode:'campaign'|'daily';date?:string};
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
export function normalizeConfig(config:RunConfig=defaultConfig):RunConfig{
 if(!config||!difficulties.includes(config.difficulty)||!startingLights.includes(config.light)||!['campaign','daily'].includes(config.mode))throw Error('Invalid run configuration');
 if(config.mode==='daily'){dailySeed(config.date??'');if(config.difficulty!=='normal'||config.light!=='emberlight')throw Error('Daily configuration is fixed');return {difficulty:'normal',light:'emberlight',mode:'daily',date:config.date}}
 if(config.date!==undefined)throw Error('Campaign cannot have daily date');
 return {difficulty:config.difficulty,light:config.light,mode:'campaign'};
}
export const dailyConfig=(date:string):RunConfig=>normalizeConfig({difficulty:'normal',light:'emberlight',mode:'daily',date});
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
