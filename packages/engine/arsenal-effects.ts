export type ActiveEffect={effect:'ember'|'ward'|'mend'|'freeze'|'venom'|'shatter'|'veil';target:'enemy'|'player';charge:number;description:string};
const actives:Record<string,ActiveEffect>={
 tome:{effect:'ember',target:'enemy',charge:3,description:'Deal 5 defense-ignoring damage to an adjacent enemy.'},
 sigil:{effect:'ward',target:'player',charge:0,description:'Gain 4 shield and cleanse poison.'},
 'mending-pages':{effect:'mend',target:'player',charge:4,description:'Heal 4 HP and cleanse poison.'},
 'winter-pages':{effect:'freeze',target:'enemy',charge:4,description:'Freeze an adjacent enemy until struck.'},
 'venom-pages':{effect:'venom',target:'enemy',charge:3,description:'Apply 5 poison to an adjacent enemy.'},
 'mercy-script':{effect:'mend',target:'player',charge:0,description:'Heal 8 HP and cleanse poison.'},
 'shatter-script':{effect:'shatter',target:'enemy',charge:0,description:'Deal 12 soul damage to the target and 4 to its creature neighbors.'},
 'veil-script':{effect:'veil',target:'player',charge:0,description:'Guarantee the next stealth attempt.'}
};
export function activeEffect(id:string|undefined,rules:number){return id&&(rules>=19||id==='tome'||id==='sigil')?actives[id]:undefined}
export const arsenalDescriptions:Record<string,string[]>={
 'bell-hammer':['Melee hit: splash 2 damage to neighboring creatures.'],
 'grave-scythe':['Melee hit: splash 4 damage to neighboring creatures.'],
 'bone-carapace':['After taking melee damage: heal 1 HP if alive.'],
 'ember-shell':['Reduce explosion damage received by 4.'],
 'ashen-sun':['On credited kill: gain 2 extra souls.'],
 'crown-of-cinders':['On spell or scroll use: deal 4 soul damage to each adjacent hostile.'],
 'bell-gloves':['Critical melee hit: inflict 3 additional soul damage.'],
 'spore-weave':['On credited kill: poison both adjacent hostiles by 2.'],
 'grave-striders':['Successful stealth: gain 1 soul.'],
 'bloodstep':['Successful stealth: restore 2 HP.'],
 'venom-aegis':['After melee damage: apply 3 poison to the attacker.'],
 'sun-disc':['After a successful parry: gain 2 shield (maximum 4 from this effect).'],
 'veil-of-stars':['Successful dodge: guarantee the next stealth attempt.'],
 'soul-chime':['On spell or scroll use: gain 2 souls.'],
 'ember-token':['On credited kill: gain 1 additional soul.'],
 'quiet-bell':['Successful stealth: reduce spellbook cooldown by one attack.'],
 'brine-flask':['Reduce each poison application to you by 1.'],
 'venom-urn':['Melee hits against poisoned creatures deal 2 additional soul damage.'],
 'echo-vessel':['On spell or scroll use: restore 2 HP.'],
 'void-pearl':['Gain 1 clarity per three empty equipment slots.'],
 'scarlet-opal':['On critical melee hit: gain 2 shield (maximum 4 from this effect).']
};
