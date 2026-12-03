import {routeOffer} from '../engine/campaign.ts';
import type {State} from '../engine/index.ts';
export type ArenaTheme='regional'|'dawn'|'dusk';
export type ArenaPalette={stone:string;floor:string;fog:string;lamp:string;rim:string};
const finalePalettes={
 dawn:{stone:'#544735',floor:'#1b140b',fog:'#100c08',lamp:'#efba69',rim:'#fff0c2'},
 dusk:{stone:'#392b45',floor:'#130b1d',fog:'#0b0513',lamp:'#c198f0',rim:'#e5c5ff'}
} satisfies Record<Exclude<ArenaTheme,'regional'>,ArenaPalette>;
export function arenaTheme(state:State):ArenaTheme{
 const visit=state.campaign?.visit.type;
 return state.rules>=20&&(visit==='dawn'||visit==='dusk')?visit:'regional';
}
export function arenaPalette(theme:ArenaTheme,regional?:ArenaPalette){return theme==='regional'?regional:finalePalettes[theme]}
export function backdropTint(theme:ArenaTheme){return theme==='dawn'?'#3e220d55':theme==='dusk'?'#290a405e':'#05081190'}

// Side-path lighting is stable for the visit, not animated every frame.
export function routePalette(state:State,base:ArenaPalette|undefined):ArenaPalette|undefined{
 if(state.rules<30||!base)return base;
 const route=routeOffer(state,state.campaign?.visit.type);
 if(route?.kind==='safe')return {...base,floor:'#10201c',fog:'#091511',lamp:'#9bd7bc',rim:'#d3f4df'};
 if(route?.kind==='combat')return {...base,floor:'#241317',fog:'#150a10',lamp:'#e89b75',rim:'#ffd0a5'};
 return base;
}
