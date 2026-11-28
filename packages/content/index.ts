export type Slot = 'weapon'|'armor'|'charm'|'boots';
export type Stats = {attack:number; armor:number; speed:number; evade:number; shield:number};
export type Enemy = {id:string;name:string;hp:number;attack:number;armor:number;speed:number;poison:number;blast:number;symbol:string};
export const enemies: Enemy[] = [
{id:'husk',name:'Grave Husk',hp:4,attack:2,armor:0,speed:1,poison:0,blast:0,symbol:'☠'},
{id:'wisp',name:'Needle Wisp',hp:3,attack:2,armor:0,speed:5,poison:0,blast:0,symbol:'✦'},
{id:'sentinel',name:'Iron Revenant',hp:6,attack:3,armor:2,speed:1,poison:0,blast:0,symbol:'⬟'},
{id:'mire',name:'Mire Weaver',hp:4,attack:2,armor:0,speed:2,poison:2,blast:0,symbol:'✺'},
{id:'cinder',name:'Cinder Vessel',hp:3,attack:2,armor:0,speed:1,poison:0,blast:2,symbol:'✹'},
{id:'warden',name:'The Hollow Crown',hp:22,attack:6,armor:1,speed:3,poison:0,blast:0,symbol:'♛'}
];
export type Item = {id:string;name:string;slot:Slot;stats:Partial<Stats>};
export const items:Item[]=[
{id:'knife',name:'Grave Knife',slot:'weapon',stats:{attack:2}},
{id:'axe',name:'Ash Cleaver',slot:'weapon',stats:{attack:3,speed:-1}},
{id:'rapier',name:'Thorn Rapier',slot:'weapon',stats:{attack:1,speed:2}},
{id:'hide',name:'Worn Hide',slot:'armor',stats:{armor:1}},
{id:'plate',name:'Crypt Plate',slot:'armor',stats:{armor:2,speed:-1}},
{id:'mail',name:'Ember Mail',slot:'armor',stats:{armor:1,shield:1}},
{id:'eye',name:'Blind Eye',slot:'charm',stats:{evade:20}},
{id:'bone',name:'Bone Seal',slot:'charm',stats:{shield:2}},
{id:'fang',name:'Night Fang',slot:'charm',stats:{attack:1}},
{id:'treads',name:'Silent Treads',slot:'boots',stats:{evade:25}},
{id:'spurs',name:'Silver Spurs',slot:'boots',stats:{speed:2}},
{id:'greaves',name:'Stone Greaves',slot:'boots',stats:{armor:1,speed:1}}
];
export const contentVersion=1;
export function validateContent(es=enemies,gear=items){
 const ids=new Set<string>(); for(const e of es){if(ids.has(e.id)||e.hp<=0||e.attack<0||e.armor<0||e.poison<0||e.blast<0)throw Error('Invalid enemy '+e.id);ids.add(e.id)}
 for(const i of gear){if(ids.has(i.id)||!['weapon','armor','charm','boots'].includes(i.slot)||Object.entries(i.stats).some(([k,v])=>!['attack','armor','speed','evade','shield'].includes(k)||!Number.isFinite(v)))throw Error('Invalid item '+i.id);ids.add(i.id)}
}
validateContent();
