import type {State,Card} from './index.ts';
/** Original relic assignments of documented general mechanics; no reference catalogue copying. */
export const referenceEffects:Readonly<Record<string,readonly string[]>>={
 'basalt-fists':['Melee hit: push the struck creature away before death effects.'],
 'mist-cloth':['Melee hit: ensnare for two creature phases. Ensnared creatures cannot move and have half physical attack.'],
 'iron-vow':['Melee hit: intimidate the creature, preventing retaliation this turn.'],
 'ivory-visage':['Melee hit: apply 2 petrify, reducing enemy maximum health.'],
 'oracle-shard':['Melee hit: apply 3 petrify.'],
 'moth-mask':['Successful stealth: ensnare the passed creature for two phases.'],
 'moth-wraps':['Successful dodge: recharge spellbook by one attack.'],
 'quiet-idol':['Casting a spell guarantees the next stealth attempt.'],
 'quickstep':['First melee attack in each dungeon is guaranteed critical.'],
};
export const eliteTitles={farshot:'The Farshot',bond:'The Bound Twin',attrition:'The Iron Will',thaw:'The Winter Keeper',veil:'The Veiled Witness'} as const;
export type EliteKind=keyof typeof eliteTitles;
export const equipped=(s:State,id:string)=>Object.values(s.gear).includes(id);
export const enemyMaxHealth=(base:number,c:Card)=>Math.max(0,base-(c.petrify??0));

import type {Item} from '../content/index.ts';
export function referenceItemStats(item:Item,rules:number){
 if(rules<17)return item.stats;
 if(item.id==='emberlight')return {...item.stats,stealth:20};
 if(item.id==='moth-lantern')return {health:5,dodge:5,clarity:-1};
 return item.stats;
}
