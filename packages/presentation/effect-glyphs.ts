// Explicit icon recipes, not a natural-language guess at gameplay mechanics.
// A recipe is a compact mnemonic; the original rule is always available.
export type GlyphKey='attack'|'armor'|'speed'|'clarity'|'health'|'crit'|'dodge'|'stealth'|'shield'|'parry'|'souls'|'poison'|'curse'|'blast'|'piercing'|'kill'|'adjacent'|'freeze'|'cast'|'cleanse'|'push'|'bind'|'transform'|'first'|'empty'|'recharge'|'info'|'lock'|'target'|'turn'|'depth'|'relic'|'trophy'|'check'|'cross'|'wait'|'soulDamage'|'damageTaken'|'petrify'|'retaliation'|'equip'|'ranged';
export type GlyphToken={key:GlyphKey;value?:string};
const g=(key:GlyphKey,value?:string):GlyphToken=>({key,value});
const chain=(...tokens:GlyphToken[])=>tokens;
const recipes:Record<string,GlyphToken[][]>={
 'basalt-fists':[chain(g('attack'),g('push'))],
 'mist-cloth':[chain(g('attack'),g('bind','2'))],
 'iron-vow':[chain(g('attack'),g('retaliation'))],
 'ivory-visage':[chain(g('attack'),g('petrify','2'))],
 'oracle-shard':[chain(g('attack'),g('petrify','3'))],
 'moth-mask':[chain(g('stealth'),g('bind','2'))],
 'moth-wraps':[chain(g('dodge'),g('recharge','+1'))],
 'quiet-idol':[chain(g('cast'),g('stealth','100%'))],
 'quickstep':[chain(g('first'),g('attack'),g('crit','100%'))],
 'deep-vessel':[chain(g('attack'),g('transform'))],
 'bell-hammer':[chain(g('attack'),g('adjacent'),g('attack','2'))],
 'grave-scythe':[chain(g('attack'),g('adjacent'),g('attack','4'))],
 'bone-carapace':[chain(g('damageTaken'),g('health','+1'))],
 'ember-shell':[chain(g('blast','−4'))],
 'ashen-sun':[chain(g('kill'),g('souls','+2'))],
 'crown-of-cinders':[chain(g('cast'),g('adjacent'),g('soulDamage','4'))],
 'bell-gloves':[chain(g('crit'),g('soulDamage','3'))],
 'spore-weave':[chain(g('kill'),g('adjacent'),g('poison','2'))],
 'grave-striders':[chain(g('stealth'),g('souls','+1'))],
 'bloodstep':[chain(g('stealth'),g('health','+2'))],
 'venom-aegis':[chain(g('damageTaken'),g('poison','3'))],
 'sun-disc':[chain(g('parry'),g('shield','+2'))],
 'veil-of-stars':[chain(g('dodge'),g('stealth','100%'))],
 'soul-chime':[chain(g('cast'),g('souls','+2'))],
 'ember-token':[chain(g('kill'),g('souls','+1'))],
 'quiet-bell':[chain(g('stealth'),g('recharge','+1'))],
 'brine-flask':[chain(g('poison','−1'))],
 'venom-urn':[chain(g('attack'),g('poison'),g('soulDamage','2'))],
 'echo-vessel':[chain(g('cast'),g('health','+2'))],
 'void-pearl':[chain(g('empty','3'),g('clarity','+1'))],
 'scarlet-opal':[chain(g('crit'),g('shield','+2'))],
 tome:[chain(g('cast'),g('piercing','5'),g('recharge','3'))],
 sigil:[chain(g('cast'),g('shield','4'),g('cleanse'))],
 'mending-pages':[chain(g('cast'),g('health','4'),g('cleanse'),g('recharge','4'))],
 'winter-pages':[chain(g('cast'),g('freeze'),g('recharge','4'))],
 'venom-pages':[chain(g('cast'),g('poison','5'),g('recharge','3'))],
 'mercy-script':[chain(g('cast'),g('health','8'),g('cleanse'))],
 'shatter-script':[chain(g('cast'),g('soulDamage','12'),g('adjacent'),g('soulDamage','4'))],
 'veil-script':[chain(g('cast'),g('stealth','100%'))],
};
import type {Item} from '../content/index.ts';
import {legendaryDescription} from '../engine/legendary-effects.ts';
import type {State} from '../engine/index.ts';
const legendaryRecipes:Record<string,GlyphToken[]>={
 'last-oath':chain(g('health','≤35%'),g('attack'),g('soulDamage','3')),
 'sundown-mail':chain(g('ranged','−2')),
 'eclipse-lamp':chain(g('stealth'),g('poison','−2')),
 'starless-diamond':chain(g('crit'),g('recharge','+1'))
};
export function effectRecipes(item:Item,state?:Pick<State,'rules'|'config'>){
 const base=(item.effects??[]).map(e=>chain(g(e.trigger==='kill'?'kill':'attack'),...(e.kind==='freeze'?[g('adjacent'),g('freeze')]:e.kind==='cleanse'?[g('cleanse')]:[g(e.kind==='heal'?'health':e.kind,e.kind==='heal'||e.kind==='shield'?'+'+e.amount:String(e.amount))])));
 return [...base,...(recipes[item.id]??[]),...(state&&legendaryDescription(state,item.id)?[legendaryRecipes[item.id]]:[])];
}
export const glyphNames:Record<string,string>={kill:'Credited kill',adjacent:'Adjacent creatures',freeze:'Freeze until struck',cast:'Spell or scroll',cleanse:'Cleanse poison',push:'Push',bind:'Ensnare',transform:'Transform',first:'First attack',empty:'Empty slots',recharge:'Attack recharge',info:'Special effect — inspect',lock:'Locked',target:'Marked position',turn:'Turn',depth:'Depth',relic:'Relic',trophy:'Score',check:'Success',cross:'Failed',wait:'Stationary',soulDamage:'Soul damage',damageTaken:'After melee damage',petrify:'Petrify',retaliation:'Prevent retaliation',equip:'Equip',ranged:'Ranged damage'};
export const extraGlyphs:Partial<Record<GlyphKey,string>>={
 kill:'M12 2a9 9 0 0 0-6 16v3h12v-3a9 9 0 0 0-6-16z M7 8h3v4H7z M14 8h3v4h-3z M11 15h2v4h-2z',
 adjacent:'M2 5h5v14H2z M9 3h6v18H9z M17 5h5v14h-5z',
 freeze:'M11 1h2v22h-2z M2 6l1-2 19 14-1 2z M2 18L21 4l1 2L3 20z',
 cast:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M3 2h3v3H3z M18 19h3v3h-3z',
 cleanse:'M11 2h2v20h-2z M2 11h20v2H2z M5 5l2-2 14 14-2 2z',
 push:'M2 5h5v14H2z M9 10h8V5l6 7-6 7v-5H9z',
 bind:'M3 3h6l4 5-3 3-4-4H3z M21 21h-6l-4-5 3-3 4 4h3z M7 15l8-8 2 2-8 8z',
 transform:'M3 7l5-5v3h8l4 4-2 2-3-3H8v4z M21 17l-5 5v-3H8l-4-4 2-2 3 3h7v-4z',
 first:'M12 1l10 11-10 11L2 12z M11 6h2v12h-2z',
 empty:'M3 3h18v18H3z M6 6v12h12V6z',
 recharge:'M4 11a8 8 0 1 1 3 7l-2 2-4-7 8 1-2 2a5 5 0 1 0-1-5z',
 info:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M11 6h2v2h-2z M11 10h2v8h-2z',
 lock:'M5 10h14v12H5z M7 10V6a5 5 0 0 1 10 0v4h-2V6a3 3 0 0 0-6 0v4z M11 14h2v4h-2z',
 target:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
 turn:'M4 2h16v3l-6 7 6 7v3H4v-3l6-7-6-7z M7 5l5 5 5-5z',
 depth:'M2 3h20v3H2z M5 8h14v3H5z M8 13h8v3H8z M9 18h6l-3 5z',
 relic:'M12 1l10 8-4 11-6 3-6-3L2 9z M12 5l-5 6 5 8 5-8z',
 trophy:'M6 2h12v4h4v5l-5 4-3 1v4h5v2H5v-2h5v-4l-3-1-5-4V6h4z M4 8v2l3 2V8z M17 8v4l3-2V8z',
 check:'M2 12l3-3 5 5 9-10 3 3-12 14z',
 cross:'M3 5l2-2 7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7z',
 soulDamage:'M12 1l8 7-4 11-4 4-4-4L4 8z M12 5l-4 4 4 8 4-8z',
 damageTaken:'M12 2l9 4v7c0 4-5 8-9 10-4-2-9-6-9-10V6z M12 6l-4 7h3l-1 5 6-8h-4z',
 petrify:'M12 1l10 7-2 11-8 4-8-4L2 8z M12 5l-4 5 4 9 4-9z',
 retaliation:'M3 5l2-2 16 16-2 2z M18 2l4 4-7 7-3-3z M3 17l4 4 4-4-4-4z',
 equip:'M12 2l9 8h-6v12H9V10H3z',
 ranged:'M3 20L19 4l2 2L5 22z M13 3h9v9h-2V6h-7z M2 9l3-3 3 3-3 3z',
 wait:'M6 4h4v16H6z M14 4h4v16h-4z'
};
