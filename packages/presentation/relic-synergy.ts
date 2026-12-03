import {items,type Item} from '../content/index.ts';
import {legendaryEnabled} from '../engine/legendary-effects.ts';
import {activeEffect} from '../engine/arsenal-effects.ts';
import type {State} from '../engine/index.ts';
import type {GlyphKey} from './effect-glyphs.ts';
export type Synergy={partner:string;glyph:GlyphKey;description:string};
type Link={a:readonly string[];b:readonly string[];glyph:GlyphKey;description:string};
const poison=['rust-hook','glass-needle','viper-grips','venom-pages','venom-aegis','spore-weave'];
const spells=items.filter(i=>!!activeEffect(i.id,19)).map(i=>i.id);
const books=spells.filter(id=>items.find(i=>i.id===id)?.slot==='spellbook');
const links:readonly Link[]=[
 {a:poison,b:['venom-urn'],glyph:'poison',description:'Poisoned enemies take 2 additional soul damage from your melee hits.'},
 {a:['quickstep','needle-visor','starless','starless-diamond','eclipse-lamp','ivory-visage','moth-wraps','smoke-quartz'],b:['bell-gloves','scarlet-opal'],glyph:'crit',description:'Critical hits activate your critical-hit relic effects.'},
 {a:['bell-gloves'],b:['scarlet-opal'],glyph:'crit',description:'A critical hit can inflict extra soul damage and grant shield.'},
 {a:['veil-of-stars'],b:['bloodstep','grave-striders','moth-mask','quiet-bell'],glyph:'stealth',description:'Dodging guarantees a stealth attempt that can activate the other relic.'},
 {a:['quiet-idol'],b:['bloodstep','grave-striders','moth-mask','quiet-bell'],glyph:'stealth',description:'Casting guarantees a stealth attempt that can activate the other relic.'},
 {a:spells,b:['crown-of-cinders','echo-vessel','soul-chime'],glyph:'cast',description:'When both are equipped, spell or scroll use triggers the passive relic effect.'},
 {a:books,b:['quiet-idol'],glyph:'cast',description:'Casting the spellbook guarantees the next stealth attempt.'},
 {a:books,b:['quiet-bell'],glyph:'recharge',description:'Successful stealth recharges the spellbook by one attack.'},
 {a:books,b:['moth-wraps'],glyph:'recharge',description:'Successful dodge recharges the spellbook by one attack.'},
];
/** Compare a hypothetical loadout, excluding the relic that would be replaced. */
export function relicSynergies(item:Item,state:State):Synergy[]{
 if(state.rules<24)return [];
 const equipped=Object.entries(state.gear).filter(([slot,id])=>slot!==item.slot&&id!==item.id).map(([,id])=>id!);
 const result:Synergy[]=[];
 const extra:Link[]=legendaryEnabled(state)?[{a:books,b:['starless-diamond'],glyph:'recharge',description:'Critical melee hits give the spellbook an extra charge.'},{a:['eclipse-lamp'],b:['quiet-idol','veil-of-stars'],glyph:'cleanse',description:'Guaranteed stealth can cleanse poison before its next tick.'}]:[];
 for(const link of [...links,...extra])for(const partner of equipped){
  if((link.a.includes(item.id)&&link.b.includes(partner))||(link.b.includes(item.id)&&link.a.includes(partner))){
   if(!result.some(x=>x.partner===partner&&x.description===link.description))result.push({partner,glyph:link.glyph,description:link.description});
  }
 }
 return result;
}
export function synergyText(link:Synergy){return (items.find(i=>i.id===link.partner)?.name??link.partner)+': '+link.description}
