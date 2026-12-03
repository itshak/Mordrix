import {arsenal} from './relic-expansion.ts';
export const legacySlots=['light','head','armor','hands','legs','boots','offhand','weapon','mask','necklace','charm','spellbook','scroll'] as const;
export const slots=['light','head','armor','hands','legs','boots','offhand','weapon','mask','necklace','charm','jar','gem','spellbook','scroll'] as const;
export type Slot=typeof slots[number];
export const slotNames:Record<Slot,string>={light:'Light',head:'Head',armor:'Body',hands:'Hands',legs:'Legs',boots:'Feet',offhand:'Off-hand',weapon:'Weapon',mask:'Mask',necklace:'Necklace',charm:'Charm',jar:'Jar',gem:'Gem',spellbook:'Spellbook',scroll:'Scroll'};
export type Stats = {attack:number; armor:number; speed:number; evade:number; shield:number; clarity:number; crit:number; dodge:number; health:number; stealth:number};
export type Behavior="pursuit"|"bomber"|"ranged"|"blocker"|"flee"|"stance"|"split"|"teleport"|"summon"|"neutral"|"multi-hit"|"dawn-boss"|"dusk-boss";
export type Enemy = {id:string;name:string;hp:number;attack:number;armor:number;speed:number;poison:number;blast:number;symbol:string;thorns?:number;piercing?:number;drain?:number;behavior?:Behavior;};
export const legacyEnemies: Enemy[] = [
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
export const dynamicEnemies:Enemy[]=[
 {id:'grave-hound',name:'Grave Hound',hp:6,attack:3,armor:0,speed:4,poison:0,blast:0,symbol:'◇',behavior:'pursuit'},
 {id:'fuse-moth',name:'Fuse Moth',hp:5,attack:1,armor:0,speed:3,poison:0,blast:4,symbol:'✹',behavior:'bomber'},
 {id:'dusk-archer',name:'Dusk Archer',hp:5,attack:2,armor:0,speed:2,poison:0,blast:0,symbol:'➶',behavior:'ranged'},
 {id:'stone-latch',name:'Stone Latch',hp:9,attack:1,armor:2,speed:0,poison:0,blast:0,symbol:'▣',behavior:'blocker'},
 {id:'coin-wraith',name:'Coin Wraith',hp:4,attack:1,armor:0,speed:5,poison:0,blast:0,symbol:'◈',behavior:'flee'}
];
export const advancedEnemies:Enemy[]=[
 {id:'mirror-mantle',name:'Mirror Mantle',hp:9,attack:3,armor:1,speed:2,poison:0,blast:0,symbol:'◐',behavior:'stance'},
 {id:'fractured-shell',name:'Fractured Shell',hp:7,attack:2,armor:1,speed:1,poison:0,blast:0,symbol:'◒',behavior:'split'},
 {id:'veil-stepper',name:'Veil Stepper',hp:5,attack:3,armor:0,speed:5,poison:0,blast:0,symbol:'⌁',behavior:'teleport'},
 {id:'hollow-caller',name:'Hollow Caller',hp:7,attack:2,armor:0,speed:2,poison:0,blast:0,symbol:'◎',behavior:'summon'},
 {id:'pale-pilgrim',name:'Pale Pilgrim',hp:4,attack:0,armor:0,speed:1,poison:0,blast:0,symbol:'✧',behavior:'neutral'},
 {id:'twin-fang',name:'Twin Fang',hp:7,attack:2,armor:0,speed:4,poison:0,blast:0,symbol:'⋈',behavior:'multi-hit'}
];
export const finaleEnemies:Enemy[]=[
 {id:'dawn-regent',name:'The Dawn Regent',hp:42,attack:8,armor:3,speed:4,poison:0,blast:0,piercing:3,symbol:'☀',behavior:'dawn-boss'},
 {id:'dusk-oracle',name:'The Dusk Oracle',hp:36,attack:6,armor:2,speed:6,poison:1,blast:0,piercing:2,symbol:'☾',behavior:'dusk-boss'}
];
export const enemies:Enemy[]=[...legacyEnemies,...dynamicEnemies,...advancedEnemies,...finaleEnemies];
export const dynamicSoulYields:Readonly<Record<string,number>>={'grave-hound':7,'fuse-moth':6,'dusk-archer':6,'stone-latch':8,'coin-wraith':12,'mirror-mantle':9,'fractured-shell':8,'veil-stepper':7,'hollow-caller':8,'pale-pilgrim':0,'twin-fang':8,'dawn-regent':30,'dusk-oracle':30};
export const dynamicContentVersion=7;
export const advancedContentVersion=8;
export type Rarity="common"|"rare"|"epic"|"legendary";
export type BuildRole="offense-guard"|"vitality-control"|"clarity-resources"|"agility-status"|"shared";
export type ItemEffect={trigger:"hit";kind:"poison";amount:number}|{trigger:"kill";kind:"heal"|"shield"|"cleanse"|"freeze";amount:number};
export type Item = {id:string;name:string;slot:Slot;stats:Partial<Stats>;rarity?:Rarity;role?:BuildRole;effects?:readonly ItemEffect[]};
export const itemPrice=(item:Item)=>item.rarity==="legendary"?18:item.rarity==="epic"?12:item.rarity==="rare"?8:5;
export const legacyItems:Item[]=[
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
// Authored original expansion. Legacy registry and ordering stay immutable.
const expansion:Item[]=[
 {id:'duskbrand',name:'Duskbrand',slot:'weapon',rarity:'rare',role:'offense-guard',stats:{attack:4,speed:-1}},
 {id:'glass-needle',name:'Glass Needle',slot:'weapon',rarity:'epic',role:'agility-status',effects:[{trigger:'hit',kind:'poison',amount:2}],stats:{attack:3,speed:3,health:-2}},
 {id:'last-oath',name:'Last Oath',slot:'weapon',rarity:'legendary',role:'offense-guard',stats:{attack:7,armor:1,health:-4}},
 {id:'wax-coat',name:'Waxen Coat',slot:'armor',rarity:'common',role:'vitality-control',stats:{health:3,armor:1}},
 {id:'iron-vow',name:'Iron Vow',slot:'armor',rarity:'epic',role:'offense-guard',stats:{armor:4,shield:2,speed:-2}},
 {id:'sundown-mail',name:'Sundown Mail',slot:'armor',rarity:'legendary',role:'vitality-control',stats:{armor:4,health:6,speed:-2}},
 {id:'moth-lantern',name:'Moth Lantern',slot:'light',rarity:'common',role:'clarity-resources',stats:{clarity:2}},
 {id:'pale-beacon',name:'Pale Beacon',slot:'light',rarity:'rare',role:'clarity-resources',stats:{clarity:4,health:-1}},
 {id:'eclipse-lamp',name:'Eclipse Lamp',slot:'light',rarity:'legendary',role:'clarity-resources',stats:{clarity:7,crit:8,health:-3}},
 {id:'bramble-cowl',name:'Bramble Cowl',slot:'head',rarity:'common',role:'offense-guard',stats:{armor:1,health:1}},
 {id:'oracle-crown',name:'Oracle Crown',slot:'head',rarity:'epic',role:'clarity-resources',stats:{clarity:5,dodge:5}},
 {id:'moth-wraps',name:'Moth Wraps',slot:'hands',rarity:'rare',role:'agility-status',stats:{speed:2,crit:5}},
 {id:'basalt-fists',name:'Basalt Fists',slot:'hands',rarity:'epic',role:'offense-guard',stats:{attack:3,armor:1,speed:-1}},
 {id:'cinder-greaves',name:'Cinder Greaves',slot:'legs',rarity:'rare',role:'offense-guard',stats:{armor:2,health:2}},
 {id:'mist-cloth',name:'Mist Cloth',slot:'legs',rarity:'epic',role:'agility-status',stats:{speed:3,stealth:10}},
 {id:'frost-soles',name:'Frost Soles',slot:'boots',rarity:'epic',role:'agility-status',effects:[{trigger:'kill',kind:'freeze',amount:2}],stats:{speed:4,dodge:8,armor:-1}},
 {id:'pilgrim-shoes',name:'Pilgrim Shoes',slot:'boots',rarity:'common',role:'vitality-control',stats:{health:2,speed:1}},
 {id:'mirror-buckler',name:'Mirror Buckler',slot:'offhand',rarity:'epic',role:'offense-guard',effects:[{trigger:'kill',kind:'shield',amount:1}],stats:{shield:5,armor:2,speed:-1}},
 {id:'moth-mask',name:'Moth Mask',slot:'mask',rarity:'common',role:'agility-status',stats:{stealth:12,dodge:4}},
 {id:'ivory-visage',name:'Ivory Visage',slot:'mask',rarity:'epic',role:'clarity-resources',stats:{clarity:4,crit:10}},
 {id:'mire-chain',name:'Mire Chain',slot:'necklace',rarity:'common',role:'vitality-control',stats:{health:3}},
 {id:'oath-thread',name:'Oath Thread',slot:'necklace',rarity:'epic',role:'offense-guard',stats:{attack:2,shield:2}},
 {id:'quiet-idol',name:'Quiet Idol',slot:'charm',rarity:'rare',role:'agility-status',stats:{stealth:18,speed:1}},
 {id:'salt-jar',name:'Salt Jar',slot:'jar',rarity:'common',role:'vitality-control',stats:{health:2}},
 {id:'ash-jar',name:'Ash Jar',slot:'jar',rarity:'rare',role:'clarity-resources',stats:{clarity:3,shield:1}},
 {id:'deep-vessel',name:'Deep Vessel',slot:'jar',rarity:'epic',role:'vitality-control',effects:[{trigger:'kill',kind:'heal',amount:2}],stats:{health:6,armor:1}},
 {id:'sealed-night',name:'Sealed Night',slot:'jar',rarity:'legendary',role:'vitality-control',effects:[{trigger:'kill',kind:'cleanse',amount:1}],stats:{health:9,shield:3,speed:-1}},
 {id:'smoke-quartz',name:'Smoke Quartz',slot:'gem',rarity:'common',role:'shared',stats:{clarity:1,crit:3}},
 {id:'blood-prism',name:'Blood Prism',slot:'gem',rarity:'rare',role:'offense-guard',stats:{attack:2,health:-1}},
 {id:'lunar-splinter',name:'Lunar Splinter',slot:'gem',rarity:'epic',role:'agility-status',stats:{speed:2,dodge:8,clarity:1}},
 {id:'starless-diamond',name:'Starless Diamond',slot:'gem',rarity:'legendary',role:'clarity-resources',stats:{clarity:6,crit:12,armor:-1}}
];
const legacyRole=(i:Item):BuildRole=>i.slot==='weapon'||i.slot==='offhand'||i.slot==='armor'?'offense-guard':i.slot==='light'||i.slot==='spellbook'||i.slot==='mask'?'clarity-resources':i.slot==='boots'||i.slot==='hands'?'agility-status':'vitality-control';
export const baseItems:Item[]=[...legacyItems.map(i=>({...i,role:legacyRole(i)})),...expansion];
export const unlockGroups=['dawn','dusk','daily'] as const;
export type UnlockGroup=typeof unlockGroups[number];
export const unlockItems:Record<UnlockGroup,Item[]>={
 dawn:[
 {id:'sunken-standard',name:'Sunken Standard',slot:'offhand',rarity:'rare',role:'offense-guard',stats:{attack:2,armor:1,speed:-1}},
 {id:'regent-ashes',name:'Regent Ashes',slot:'jar',rarity:'legendary',role:'vitality-control',stats:{health:5,shield:4,speed:-2},effects:[{trigger:'kill',kind:'heal',amount:2}]}],
 dusk:[
 {id:'veil-stitch',name:'Veil Stitch',slot:'hands',rarity:'rare',role:'agility-status',stats:{speed:3,health:-1}},
 {id:'oracle-shard',name:'Oracle Shard',slot:'gem',rarity:'legendary',role:'clarity-resources',stats:{clarity:5,dodge:9,attack:-1}}],
 daily:[
 {id:'hourglass-bone',name:'Hourglass Bone',slot:'charm',rarity:'epic',role:'agility-status',stats:{speed:2,crit:7,armor:-1}},
 {id:'daybreak-thread',name:'Daybreak Thread',slot:'necklace',rarity:'rare',role:'vitality-control',stats:{health:4,clarity:1,attack:-1}}]
};
export const items:Item[]=[...baseItems,...unlockGroups.flatMap(g=>unlockItems[g]),...arsenal];
export function availableItems(rules:number,unlocked:readonly UnlockGroup[]=[]){return rules<8?legacyItems:rules<16?baseItems:[...baseItems,...unlockGroups.filter(g=>unlocked.includes(g)).flatMap(g=>unlockItems[g]),...(rules>=19?arsenal:[])]}
export const rarityOf=(i:Item):Rarity=>i.rarity??'common';
export const expandedContentVersion=6;
export const soulYields:Readonly<Record<string,number>>={husk:4,wisp:3,sentinel:7,mire:5,cinder:3,warden:24,thorn:8,leech:7,lancer:6};
export const contentVersion=5;
export function validateContent(es=enemies,gear=items){
 const ids=new Set<string>(); for(const e of es){if(ids.has(e.id)||e.behavior!==undefined&&!["pursuit","bomber","ranged","blocker","flee","stance","split","teleport","summon","neutral","multi-hit","dawn-boss","dusk-boss"].includes(e.behavior)||e.hp<=0||e.attack<0||e.armor<0||e.poison<0||e.blast<0||[e.thorns,e.piercing,e.drain].some(x=>x!==undefined&&(!Number.isInteger(x)||x<0)))throw Error('Invalid enemy '+e.id);ids.add(e.id)}
 for(const i of gear){if(ids.has(i.id)||!slots.includes(i.slot)||(i.rarity!==undefined&&!["common","rare","epic","legendary"].includes(i.rarity))||Object.entries(i.stats).some(([k,v])=>!['attack','armor','speed','evade','shield','clarity','crit','dodge','health','stealth'].includes(k)||!Number.isSafeInteger(v)))throw Error('Invalid item '+i.id);for(const effect of i.effects??[]){if(!Number.isSafeInteger(effect.amount)||effect.amount<=0||!(effect.trigger==='hit'&&effect.kind==='poison'||effect.trigger==='kill'&&['heal','shield','cleanse','freeze'].includes(effect.kind)))throw Error('Invalid item effect '+i.id)}ids.add(i.id)}
}
validateContent();
