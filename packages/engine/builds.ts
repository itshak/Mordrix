import type {Stats} from '../content/index.ts';
export const primaryStats=['attack','armor','speed','clarity','health'] as const;
export type PrimaryStat=typeof primaryStats[number];
export type StatChoiceKind='standard'|'compromise'|'specialist';
export type StatChoice={id:PrimaryStat;delta:Partial<Record<PrimaryStat,number>>};
const offered=['attack','armor','clarity'] as const;
export function statChoices(kind:StatChoiceKind,options?:readonly PrimaryStat[],amount?:number):StatChoice[]{
 const candidates=options??(kind==='specialist'?primaryStats:offered);
 return candidates.map(id=>{
  const delta:StatChoice['delta']={};
  if(kind!=='standard')for(const other of kind==='specialist'?primaryStats:candidates)if(other!==id)delta[other]=-1;
  delta[id]=amount??(kind==='standard'?(id==='clarity'?2:1):kind==='compromise'?3:4);
  return {id,delta};
 });
}
export function describeDelta(delta:Partial<Stats>){return Object.entries(delta).map(([key,n])=>key+' '+(n!>0?'+':'')+n).join(' · ')}
