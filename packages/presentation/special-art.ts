// Special interactions have distinct identities, with existing encounter family fallbacks.
import {allOptionalTemplates,type OptionalTemplate} from '../engine/campaign.ts';
import type {Card} from '../engine/index.ts';
export const interactionArtFamilies={
 bloodwell:'shrine',wish:'shrine',sacrifice:'shrine',shuffle:'shrine',grave:'hazard',pillar:'shrine','large-heal':'heal',compromise:'shrine',specialist:'shrine'
} as const;
export type GateArtId=`gate-${OptionalTemplate}`;
export const gateArtFamilies=Object.fromEntries(allOptionalTemplates.map(ref=>['gate-'+ref,'exit'])) as Record<GateArtId,'exit'>;
export const specialArtFamilies={...interactionArtFamilies,...gateArtFamilies};
export type SpecialArtId=keyof typeof specialArtFamilies;
export function specialArtId(c:Card):SpecialArtId|undefined{
 if(c.obscured)return;
 if(c.kind==='exit'&&c.ref&&allOptionalTemplates.includes(c.ref as OptionalTemplate))return ('gate-'+c.ref) as GateArtId;
 if(c.kind==='heal'&&c.potionSize===10)return 'large-heal';
 if(c.kind==='hazard'&&c.ref==='grave')return 'grave';
 if(c.kind==='shrine'){
  if(c.ref&&Object.hasOwn(specialArtFamilies,c.ref)&&specialArtFamilies[c.ref as SpecialArtId]==='shrine')return c.ref as SpecialArtId;
  if(c.statChoice==='compromise'||c.statChoice==='specialist')return c.statChoice;
 }
}
