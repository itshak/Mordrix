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

// Specialization remains worthwhile, but repeated large attack/armor blessings
// stop adding four points at a time. Every offered positive gain stays positive.
export function progressionChoices(s:Pick<import('./index.ts').State,'rules'|'config'|'permanent'>,kind:StatChoiceKind,options?:readonly PrimaryStat[],amount?:number):StatChoice[]{
 const choices=statChoices(kind,options,amount);
 if(s.rules<29||s.config?.mode==='daily')return choices;
 return choices.map(c=>{
  if(c.id!=='attack'&&c.id!=='armor')return c;
  const invested=s.permanent?.[c.id]??0,raw=c.delta[c.id]??0;
  const gain=invested>=16?1:invested>=8?Math.ceil(raw/2):raw;
  return {...c,delta:{...c.delta,[c.id]:Math.min(raw,gain)}};
 });
}
