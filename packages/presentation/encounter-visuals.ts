// Functional sigils for special encounters. These supplement the painted base
// illustration; they are not additional paintings or gameplay rules.
import type {Card} from '../engine/index.ts';
import type {OptionalTemplate} from '../engine/campaign.ts';
type Visual={mark:string;tone:string;caption:string};
const safe='#a4e7c6',risk='#ffba85',magic='#c9b4ff',gold='#ffdb91',ice='#a1dfff';
const paths:Record<OptionalTemplate,Visual>={
 rest:{mark:'✚',tone:safe,caption:'Rest'},
 crucible:{mark:'⚔',tone:risk,caption:'Guardians'},
 pilgrim:{mark:'✦',tone:safe,caption:'Blessing'},
 altar:{mark:'◇',tone:magic,caption:'Stat choice'},
 curse:{mark:'☾',tone:magic,caption:'Curse risk'},
 ambush:{mark:'⚔',tone:risk,caption:'Ambush'},
 hoard:{mark:'◈',tone:gold,caption:'Treasure'},
 forge:{mark:'⚒',tone:gold,caption:'Forge'},
 volatile:{mark:'✹',tone:risk,caption:'Explosions'},
 overwhelm:{mark:'➶',tone:risk,caption:'Crossfire'},
 reckless:{mark:'➤',tone:risk,caption:'Pursuit'},
 maneuver:{mark:'↔',tone:risk,caption:'Positioning'},
 aggression:{mark:'⚔',tone:risk,caption:'Aggression'},
 patience:{mark:'◷',tone:ice,caption:'Dormant foes'},
 chills:{mark:'❄',tone:ice,caption:'Frost'},
 instability:{mark:'≈',tone:magic,caption:'Room damage'},
 crossroads:{mark:'⤨',tone:safe,caption:'Choose route'},
 fountain:{mark:'✚',tone:safe,caption:'Health trade'},
 neglect:{mark:'−',tone:gold,caption:'Sacrifice'},
 wishful:{mark:'◈',tone:gold,caption:'Soul trade'},
 separation:{mark:'║',tone:risk,caption:'Barricades'},
 quick:{mark:'➤',tone:risk,caption:'Piercing'},
 positioned:{mark:'⬟',tone:risk,caption:'Armored foes'},
 chaos:{mark:'↻',tone:magic,caption:'Transformation'},
 ravaged:{mark:'◈',tone:gold,caption:'Recovered loot'}
};
export function encounterVisual(c:Card):Visual|undefined{
 if(c.obscured)return;
 if(c.kind==='exit'&&c.ref&&Object.hasOwn(paths,c.ref))return paths[c.ref as OptionalTemplate];
 if(c.kind==='heal'&&c.potionSize===10)return {mark:'✚',tone:safe,caption:'Large restorative'};
 if(c.kind==='hazard'&&c.ref==='grave')return {mark:'†',tone:gold,caption:'Buried offering'};
 if(c.kind==='shrine'){
  if(c.ref==='bloodwell')return {mark:'♥',tone:'#ff8ba8',caption:'Health trade'};
  if(c.ref==='wish')return {mark:'◈',tone:gold,caption:'Soul trade'};
  if(c.ref==='sacrifice')return {mark:'−',tone:risk,caption:'Stat sacrifice'};
  if(c.ref==='shuffle')return {mark:'↻',tone:magic,caption:'Shuffle ring'};
  if(c.ref==='pillar')return {mark:'◆',tone:magic,caption:'Veil pillar'};
  if(c.cursedStat)return {mark:'☾',tone:magic,caption:'Cursed blessing'};
  if(c.statChoice==='compromise')return {mark:'±',tone:gold,caption:'Stat bargain'};
  if(c.statChoice==='specialist')return {mark:'✦',tone:gold,caption:'Devotion'};
 }
}
