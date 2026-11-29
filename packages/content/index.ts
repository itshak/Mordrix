export const slots=['light','head','armor','hands','legs','boots','offhand','weapon','mask','necklace','charm','spellbook','scroll'] as const;
export type Slot=typeof slots[number];
export const slotNames:Record<Slot,string>={light:'Light',head:'Head',armor:'Body',hands:'Hands',legs:'Legs',boots:'Feet',offhand:'Off-hand',weapon:'Weapon',mask:'Mask',necklace:'Necklace',charm:'Charm',spellbook:'Spellbook',scroll:'Scroll'};
export type Stats = {attack:number; armor:number; speed:number; evade:number; shield:number; clarity:number; crit:number; dodge:number; health:number; stealth:number};
export type Enemy = {id:string;name:string;hp:number;attack:number;armor:number;speed:number;poison:number;blast:number;symbol:string;thorns?:number;piercing?:number;drain?:number};
export const enemies: Enemy[] = [
{id:'husk',name:'Grave Husk',hp:4,attack:2,armor:0,speed:1,poison:0,blast:0,symbol:'☠'},
{id:'wisp',name:'Needle Wisp',hp:3,attack:2,armor:0,speed:5,poison:0,blast:0,symbol:'✦'},
{id:'sentinel',name:'Iron Revenant',hp:6,attack:3,armor:2,speed:1,poison:0,blast:0,symbol:'⬟'},
{id:'mire',name:'Mire Weaver',hp:4,attack:2,armor:0,speed:2,poison:2,blast:0,symbol:'✺'},
{id:'cinder',name:'Cinder Vessel',hp:3,attack:2,armor:0,speed:1,poison:0,blast:2,symbol:'✹'},
{id:'warden',name:'The Hollow Crown',hp:22,attack:6,armor:1,speed:3,poison:0,blast:0,symbol:'♛'},
{id:'thorn',name:'Briar Carapace',hp:7,attack:2,armor:1,speed:2,poison:0,blast:0,thorns:1,symbol:'✳'},
{id:'leech',name:'Vein Leech',hp:6,attack:3,armor:0,speed:4,poison:0,blast:0,drain:2,symbol:'◉'},
{id:'lancer',name:'Ash Lancer',hp:5,attack:2,armor:0,speed:3,poison:0,blast:0,piercing:2,symbol:'†'}
];
export type Rarity="common"|"rare"|"epic";
export type Item = {id:string;name:string;slot:Slot;stats:Partial<Stats>;rarity?:Rarity};
export const itemPrice=(item:Item)=>item.rarity==="epic"?12:item.rarity==="rare"?8:5;
export const items:Item[]=[
{id:'knife',name:'Grave Knife',slot:'weapon',stats:{attack:2}},
{id:'axe',name:'Ash Cleaver',slot:'weapon',stats:{attack:3,speed:-1}},
{id:'rapier',name:'Thorn Rapier',slot:'weapon',stats:{attack:1,speed:2}},
{id:'hide',name:'Worn Hide',slot:'armor',stats:{armor:1}},
{id:'plate',name:'Crypt Plate',slot:'armor',stats:{armor:2,speed:-1}},
{id:'mail',name:'Ember Mail',slot:'armor',stats:{armor:1,shield:1}},
{id:'eye',name:'Blind Eye',slot:'charm',stats:{clarity:3,evade:20}},
{id:'bone',name:'Bone Seal',slot:'charm',stats:{shield:2}},
{id:'fang',name:'Night Fang',slot:'charm',stats:{attack:1}},
{id:'treads',name:'Silent Treads',slot:'boots',stats:{evade:25,dodge:8}},
{id:'spurs',name:'Silver Spurs',slot:'boots',stats:{speed:2}},
{id:'greaves',name:'Stone Greaves',slot:'boots',stats:{armor:1,speed:1}},
{id:'emberlight',name:'Ember Lantern',slot:'light',stats:{clarity:1}},
{id:'hood',name:'Ashen Hood',slot:'head',stats:{clarity:2,speed:1}},
{id:'gauntlets',name:'Iron Grasp',slot:'hands',stats:{attack:1,armor:1}},
{id:'leggings',name:'Mire Wrap',slot:'legs',stats:{health:3,speed:1}},
{id:'buckler',name:'Grave Ward',slot:'offhand',stats:{armor:1,shield:1}},
{id:'veil',name:'Moon Veil',slot:'mask',stats:{clarity:2,dodge:5}},
{id:'pendant',name:'Sable Pendant',slot:'necklace',stats:{stealth:10,health:2}},
{id:'tome',name:'Tome of Embers',slot:'spellbook',stats:{clarity:1,crit:5}},
{id:'sigil',name:'Ward Sigil',slot:'scroll',stats:{armor:1}},
{id:'bloodsteel',name:'Bloodsteel Edge',slot:'weapon',rarity:'epic',stats:{attack:5,health:-3}},
{id:'moonward',name:'Moonward Shell',slot:'armor',rarity:'rare',stats:{armor:3,speed:-1}},
{id:'quickstep',name:'Miststep Boots',slot:'boots',rarity:'rare',stats:{speed:3,dodge:10}},
{id:'starless',name:'Starless Lens',slot:'mask',rarity:'rare',stats:{clarity:4,crit:4}},
{id:'emberguard',name:'Emberguard',slot:'offhand',rarity:'rare',stats:{shield:3,armor:1}},
{id:'hollowheart',name:'Hollow Heart',slot:'charm',rarity:'epic',stats:{health:5,attack:2,clarity:-1}},
{id:'silverthread',name:'Silver Thread',slot:'necklace',rarity:'rare',stats:{stealth:15,dodge:5}},
{id:'nightglove',name:'Nightweave Gloves',slot:'hands',rarity:'common',stats:{attack:1,speed:2}}
];
export const contentVersion=5;
export function validateContent(es=enemies,gear=items){
 const ids=new Set<string>(); for(const e of es){if(ids.has(e.id)||e.hp<=0||e.attack<0||e.armor<0||e.poison<0||e.blast<0||[e.thorns,e.piercing,e.drain].some(x=>x!==undefined&&(!Number.isInteger(x)||x<0)))throw Error('Invalid enemy '+e.id);ids.add(e.id)}
 for(const i of gear){if(ids.has(i.id)||!slots.includes(i.slot)||(i.rarity!==undefined&&!["common","rare","epic"].includes(i.rarity))||Object.entries(i.stats).some(([k,v])=>!['attack','armor','speed','evade','shield','clarity','crit','dodge','health','stealth'].includes(k)||!Number.isFinite(v)))throw Error('Invalid item '+i.id);ids.add(i.id)}
}
validateContent();
