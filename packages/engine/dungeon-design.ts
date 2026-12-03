import type {Enemy} from '../content/index.ts';
import type {Card,State} from './index.ts';
// Authored ecological roster. Original variants use existing original portrait families.
// Numbers are independently tuned, not extracted original game tables.
type Breed={name:string;ref:string;hp:number;attack:number;armor:number;speed:number;piercing?:number;poison?:number;blast?:number;thorns?:number;souls:number;behavior?:Enemy['behavior'];poisonBurst?:number;ranged?:number;periodic?:number};
export const breeds={
 husk:{name:'Grave Husk',ref:'husk',hp:5,attack:3,armor:1,speed:3,souls:4},
 hound:{name:'Grave Hound',ref:'grave-hound',hp:7,attack:4,armor:1,speed:5,piercing:1,souls:6},
 wisp:{name:'Needle Wisp',ref:'wisp',hp:4,attack:3,armor:0,speed:8,piercing:2,souls:4},
 bead:{name:'Fuse Moth',ref:'fuse-moth',hp:3,attack:0,armor:1,speed:4,blast:5,souls:3},
 vessel:{name:'Cinder Vessel',ref:'cinder',hp:4,attack:0,armor:1,speed:2,blast:7,souls:7},
 scavenger:{name:'Coin Wraith',ref:'coin-wraith',hp:10,attack:4,armor:2,speed:6,piercing:1,souls:2},
 triad:{name:'Ravenous Husk',ref:'husk',hp:9,attack:6,armor:2,speed:7,piercing:1,souls:7},
 venom:{name:'Mire Weaver',ref:'mire',hp:8,attack:5,armor:1,speed:10,poison:2,souls:6},
 archer:{name:'Dusk Archer',ref:'dusk-archer',hp:7,attack:2,armor:1,speed:5,ranged:2,souls:6},
 brute:{name:'Carrion Hound',ref:'grave-hound',hp:16,attack:9,armor:2,speed:11,piercing:2,souls:9},
 latch:{name:'Stone Latch',ref:'stone-latch',hp:13,attack:3,armor:5,speed:3,piercing:2,souls:7},
 spore:{name:'Spore Moth',ref:'fuse-moth',hp:4,attack:1,armor:0,speed:7,blast:0,poisonBurst:3,souls:5},
 hive:{name:'Venom Vessel',ref:'cinder',hp:5,attack:0,armor:1,speed:3,blast:0,poisonBurst:4,souls:8},
 shell:{name:'Fractured Shell',ref:'fractured-shell',hp:18,attack:6,armor:2,speed:6,poison:2,souls:8},
 thorn:{name:'Briar Carapace',ref:'thorn',hp:15,attack:7,armor:7,speed:5,thorns:3,souls:8},
 leech:{name:'Vein Leech',ref:'leech',hp:17,attack:9,armor:3,speed:9,souls:9},
 mantle:{name:'Mirror Mantle',ref:'mirror-mantle',hp:20,attack:9,armor:6,speed:7,souls:10},
 lancer:{name:'Ash Lancer',ref:'lancer',hp:20,attack:10,armor:3,speed:12,piercing:4,souls:10},
 colossal:{name:'Colossal Fuse Moth',ref:'fuse-moth',hp:20,attack:1,armor:1,speed:10,blast:18,souls:9},
 furnace:{name:'Furnace Vessel',ref:'cinder',hp:22,attack:2,armor:2,speed:5,blast:19,souls:12},
 plague:{name:'Plague Weaver',ref:'mire',hp:34,attack:13,armor:7,speed:15,poison:4,piercing:2,souls:16},
 hunter:{name:'Dread Hound',ref:'grave-hound',hp:29,attack:16,armor:5,speed:16,piercing:3,souls:14},
 bastion:{name:'Obsidian Latch',ref:'stone-latch',hp:38,attack:9,armor:10,speed:4,piercing:3,souls:12},
 spined:{name:'Crowned Carapace',ref:'thorn',hp:42,attack:14,armor:13,speed:9,thorns:7,souls:13},
 snare:{name:'Veiled Lancer',ref:'lancer',hp:21,attack:9,armor:5,speed:17,piercing:6,souls:12},
 sniper:{name:'Hollow Archer',ref:'dusk-archer',hp:18,attack:4,armor:2,speed:9,ranged:3,souls:10},
 phaser:{name:'Veil Stepper',ref:'veil-stepper',hp:24,attack:15,armor:4,speed:17,piercing:2,souls:13},
 caller:{name:'Hollow Caller',ref:'hollow-caller',hp:28,attack:10,armor:5,speed:9,souls:12},
 twin:{name:'Twin Fang',ref:'twin-fang',hp:29,attack:9,armor:5,speed:14,piercing:2,souls:13},
 glacier:{name:'Glacial Revenant',ref:'sentinel',hp:30,attack:11,armor:7,speed:8,piercing:2,souls:14},
 sleeper:{name:'Slumbering Colossus',ref:'stone-latch',hp:65,attack:19,armor:12,speed:3,piercing:4,souls:22},
 pulse:{name:'Resonant Caller',ref:'hollow-caller',hp:36,attack:12,armor:8,speed:8,souls:18,periodic:3},
 rage:{name:'Raging Husk',ref:'husk',hp:18,attack:11,armor:3,speed:10,piercing:2,souls:10,periodic:4}
} satisfies Record<string,Breed>;
export type BreedId=keyof typeof breeds;
export const breed=(c:Card):Breed|undefined=>c.breed?breeds[c.breed]:undefined;
// Rules 23 campaign: authored health/damage breakpoints, never scaled to the
// player's gear. Fragile exploders remain tactically distinct.
export const combatBreeds:Partial<Record<BreedId,{hp:number;attack?:number}>>={
 husk:{hp:9,attack:2},hound:{hp:12,attack:3},wisp:{hp:7,attack:3},
 triad:{hp:15,attack:4},venom:{hp:13,attack:4},archer:{hp:11},scavenger:{hp:14,attack:3},
 brute:{hp:23,attack:7},latch:{hp:18},rage:{hp:23,attack:9},
 mantle:{hp:26,attack:8},phaser:{hp:29,attack:13},thorn:{hp:20,attack:6},
 leech:{hp:23,attack:8},shell:{hp:23,attack:5},lancer:{hp:25,attack:9},
 sniper:{hp:23},pulse:{hp:42},hunter:{hp:34},plague:{hp:39},
};
export function baseBreed(e:Enemy,c:Card,s?:State):Enemy{
 const b=breed(c);const authored=s&&s.rules>=23&&s.config?.mode!=='daily'&&c.breed?combatBreeds[c.breed]:undefined;
 return b?{...e,...b,...authored,id:e.id,behavior:b.behavior??e.behavior,poison:b.poison??0,blast:b.blast??0,piercing:b.piercing??0,thorns:b.thorns??0}:e;
}
export const bands:readonly {min:number;max:number;foes:[number,number];pool:readonly BreedId[]}[]=[
 {min:0,max:1,foes:[4,5],pool:['husk','husk','hound','wisp','bead','vessel','scavenger']},
 {min:2,max:5,foes:[5,7],pool:['husk','hound','triad','wisp','bead','vessel','scavenger','venom']},
 {min:6,max:9,foes:[6,8],pool:['venom','archer','brute','latch','spore','hive','shell','thorn','leech','scavenger','vessel']},
 {min:10,max:14,foes:[7,10],pool:['plague','hunter','bastion','spined','snare','sniper','phaser','caller','twin','colossal','furnace','mantle']}
];
export const bandFor=(depth:number)=>bands.find(b=>depth>=b.min&&depth<=b.max)??bands[3];
export function rangedDistance(s:State,c:Card){const n=s.ring.length,offset=(s.ring.indexOf(c)-s.gap+n)%n;return Math.min(offset,n-1-offset)}
export const extraPaths=['volatile','overwhelm','reckless','maneuver','aggression','patience','chills','instability','crossroads','fountain','neglect','wishful','separation','quick','positioned','chaos','ravaged'] as const;
export const extraNames={volatile:'Ember Tangle',overwhelm:'Venom Barrage',reckless:'Hunter’s Den',maneuver:'Cinder Crossing',aggression:'Ravenous Nest',patience:'Sleeping Vault',chills:'Glacial Tomb',instability:'Resonant Ruin',crossroads:'Forked Passage',fountain:'Bloodwell',neglect:'Ash Offering',wishful:'Wishing Cistern',separation:'Twin Reliquary',quick:'Spear Corridor',positioned:'Thorn Gauntlet',chaos:'Shifting Maze',ravaged:'Forsaken Refuge'} as const;
export const pathRules:Record<typeof extraPaths[number],{min:number;max:number;risk:string;foes:BreedId[];loot:number}>={
 volatile:{min:1,max:14,risk:'Explosive pursuit · use chains',foes:['bead','bead','bead','vessel','vessel'],loot:2},
 overwhelm:{min:6,max:14,risk:'Ranged and poison crossfire',foes:['archer','archer','spore','spore','hive'],loot:3},
 reckless:{min:6,max:14,risk:'Fast pursuing hunters',foes:['brute','brute','hunter'],loot:3},
 maneuver:{min:2,max:14,risk:'Explosive positioning',foes:['bead','bead','vessel','vessel','scavenger'],loot:3},
 aggression:{min:3,max:14,risk:'Periodic strikes and pursuit',foes:['rage','rage','brute'],loot:3},
 patience:{min:2,max:14,risk:'Leave before dormant guards awaken',foes:['sleeper','sleeper'],loot:4},
 chills:{min:8,max:14,risk:'Freeze-resistant guardians',foes:['glacier','glacier','glacier'],loot:3},
 instability:{min:8,max:14,risk:'Periodic room-wide damage',foes:['pulse','latch','shell','spore','archer'],loot:3},
 crossroads:{min:1,max:14,risk:'Safe · choose another path',foes:[],loot:0},
 fountain:{min:1,max:14,risk:'Safe · trade maximum health for healing',foes:[],loot:0},
 neglect:{min:2,max:14,risk:'Safe · sacrifice stats for loot',foes:[],loot:1},
 wishful:{min:1,max:14,risk:'Safe · trade souls for upgrades',foes:[],loot:0},
 separation:{min:4,max:14,risk:'Two barricades · reunite or fight',foes:['latch','latch','scavenger'],loot:3},
 quick:{min:6,max:14,risk:'Fast piercing enemies',foes:['lancer','lancer','snare'],loot:2},
 positioned:{min:6,max:14,risk:'Armored thorns and piercing',foes:['thorn','thorn','lancer','brute'],loot:3},
 chaos:{min:5,max:14,risk:'Unstable transforming creatures',foes:['shell','wisp','venom','brute','bead'],loot:3},
 ravaged:{min:8,max:14,risk:'Safe · recovered treasure',foes:[],loot:3}
};

// Rules 21: introduce mechanics gradually (zero-based core depths).
export const learningFloors:readonly {foes:[number,number];pool:readonly BreedId[];intro:BreedId}[]=[
 {foes:[4,4],pool:['husk'],intro:'bead'},
 {foes:[4,5],pool:['husk','hound','bead'],intro:'vessel'},
 {foes:[5,5],pool:['husk','hound','bead','vessel'],intro:'archer'},
 {foes:[5,6],pool:['hound','husk','bead','archer'],intro:'venom'},
 {foes:[5,6],pool:['hound','triad','bead','venom','archer'],intro:'latch'},
 {foes:[5,7],pool:['triad','venom','archer','vessel','latch'],intro:'rage'},
 {foes:[6,7],pool:['triad','brute','venom','archer','latch','rage'],intro:'mantle'},
 {foes:[6,8],pool:['brute','venom','archer','mantle','latch','rage'],intro:'phaser'},
 {foes:[6,8],pool:['brute','venom','phaser','mantle','thorn','leech'],intro:'pulse'},
 {foes:[6,8],pool:['brute','spore','hive','phaser','pulse','thorn','shell'],intro:'sniper'},
];

// A bridge into the advanced roster instead of a sudden all-elite stat jump.
export const bridgeFloors:readonly {foes:[number,number];pool:readonly BreedId[];intro:BreedId}[]=[
 {foes:[7,8],pool:['brute','venom','mantle','sniper','phaser','shell','lancer'],intro:'colossal'},
 {foes:[7,9],pool:['brute','hunter','plague','mantle','sniper','phaser','shell','lancer'],intro:'furnace'},
];
// Multiple simultaneous autonomous sources can remove most HP without a melee
// interaction. Limit their overlap in ordinary learning/bridge rooms only.
export function pressureFamily(id:BreedId):'projectile'|'explosive'|'pulse'|undefined{
 if(['archer','sniper'].includes(id))return 'projectile';
 if(['bead','vessel','spore','hive','colossal','furnace'].includes(id))return 'explosive';
 if(id==='pulse')return 'pulse';
}
