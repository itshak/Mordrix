import type {State} from './index.ts';
export const legendaryEffects={
 'last-oath':'Melee hit while at or below 35% health: deal 3 additional soul damage to a surviving hostile.',
 'sundown-mail':'Reduce each ranged hit received by 2 before shield.',
 'eclipse-lamp':'Successful stealth: remove up to 2 poison before the next poison tick.',
 'starless-diamond':'Critical melee hit: recharge the equipped spellbook by one additional attack.'
} as const;
export type LegendaryId=keyof typeof legendaryEffects;
export function legendaryEnabled(s:Pick<State,'rules'|'config'>){return s.rules>=30&&s.config?.mode!=='daily'}
export function legendaryDescription(s:Pick<State,'rules'|'config'>,id:string){return legendaryEnabled(s)?legendaryEffects[id as LegendaryId]:undefined}
export function lastOathReady(hp:number,maxHp:number){return hp>0&&hp*100<=maxHp*35}
