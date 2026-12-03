import {routeOffer} from '../engine/campaign.ts';
import {items} from '../content/index.ts';
import type {Command,OutcomeEvent,State} from '../engine/index.ts';
import {synthesizeWav} from './sound-synthesis.ts';
export type AudioPreferences={effects:boolean;ambience:boolean;effectsVolume:number;ambienceVolume:number};
export const audioKey='mordrix-audio-v1';
export const defaultAudio:AudioPreferences={effects:false,ambience:false,effectsVolume:.65,ambienceVolume:.28};
export function loadAudio(raw:string|null):AudioPreferences{
 try{const p=JSON.parse(raw??'null');if(!p)return {...defaultAudio};const volume=(n:unknown,f:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(1,n)):f;
 return {effects:p.effects===true,ambience:p.ambience===true,effectsVolume:volume(p.effectsVolume,.65),ambienceVolume:volume(p.ambienceVolume,.28)}}catch{return {...defaultAudio}}
}
export function actionCue(cmd:Command,outcomes:OutcomeEvent[],status:string,rules=19){
 if(status==='won')return 'victory';if(status==='lost')return 'defeat';
 if(outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'))return 'blast';
 if(rules>=20){
  if(outcomes.some(e=>e.type==='damage'&&e.kind==='ranged'&&e.hpAfter<e.hpBefore))return 'arrow';
  if(outcomes.some(e=>e.type==='damage'&&e.kind==='soul'&&e.hpAfter<e.hpBefore))return 'pulse';
  if(outcomes.some(e=>e.type==='damage'&&e.critical&&e.hpAfter<e.hpBefore))return 'critical';
  if(outcomes.some(e=>e.type==='damage'&&e.source==='player'&&e.kind==='physical'&&e.amount===0))return 'shield';
  if(outcomes.some(e=>e.type==='reaction'&&e.target==='player'&&e.kind==='dodge'))return 'dodge';
  if(outcomes.some(e=>e.type==='countdown'&&e.before===0&&e.after===2))return 'fuse';
  if(outcomes.some(e=>e.type==='status'&&e.kind==='poison'&&e.after>e.before))return 'venom';
 }
 if(cmd.action==='reward-choose'||cmd.action==='equip')return 'equip';
 if(cmd.action==='reward-open'||cmd.action==='reward-reroll')return 'souls';
 if(cmd.action==='exit')return 'gate';
 if(outcomes.some(e=>e.type==='heal'))return 'heal';
 if(outcomes.some(e=>e.type==='status'&&e.kind==='poison'))return 'curse';
 if(cmd.action==='attack'||cmd.action==='cast')return outcomes.some(e=>e.type==='damage'&&e.amount>0)?'hit':'guard';
 return 'move';
}
export function ambienceCue(state:State){
 if(state.rules<20)return 'ambience';
 const visit=state.campaign?.visit.type;
 if(visit==='dawn'||visit==='dusk')return 'ambience-'+visit;
 if(state.rules>=30){const route=routeOffer(state,visit);if(route?.kind==='safe')return 'ambience-refuge';if(route?.kind==='combat')return 'ambience-trial';}
 return 'ambience-'+['ashen','silted','veiled','silence'][Math.min(3,Math.max(0,Math.floor(state.room/4)))];
}
/** A primary outcome plus at most one quieter, informative secondary layer. */
export function actionSoundscape(cmd:Command,outcomes:OutcomeEvent[],status:string,rules:number,rewardRarity?:string,before?:State){
 const primary=actionCue(cmd,outcomes,status,rules);
 if(rules<20||status!=='playing')return [{name:primary,volume:1,delay:0}];
 if(rules>=22&&primary==='blast'&&new Set(outcomes.filter(e=>e.type==='damage'&&e.kind==='explosion').map(e=>e.source)).size>1)return [{name:'blast',volume:1,delay:0},{name:'blast',volume:.65,delay:.12}];
 const rarity=cmd.action==='reward-open'||cmd.action==='reward-reroll'?rewardRarity:cmd.action==='reward-choose'||cmd.action==='equip'?items.find(i=>i.id===cmd.item)?.rarity:undefined;
 // Use resolved, visible actors only. Never leak a veiled enemy's identity.
 const visible=(id:string)=>before?.ring.find(c=>c.id===id&&!c.obscured&&c.kind==='enemy');
 let identity:string|undefined;
 if(rules>=30&&before){
  for(const e of outcomes){
   const actor=visible(e.source);
   if(e.type==='damage'&&e.kind==='explosion'&&actor&&['colossal','furnace'].includes(actor.breed??'')){identity='heavy-blast';break;}
   if(!identity&&e.type==='reaction'&&e.kind==='parry'&&e.target==='player')identity='parry';
   if(!identity&&e.type==='status'&&e.kind==='freeze'&&e.after>e.before&&visible(e.target))identity='freeze';
   if(!identity&&actor&&e.type==='damage'&&e.target==='player'&&e.kind==='physical'&&['hound','brute','hunter','twin'].includes(actor.breed??''))identity='hound-lunge';
   if(!identity&&actor&&(e.type==='movement'||e.type==='stance')&&['latch','bastion','sleeper','mantle'].includes(actor.breed??''))identity='stone-shift';
   if(!identity&&actor&&e.type==='movement'&&['phaser','wisp'].includes(actor.breed??''))identity='veil-shift';
  }
 }
 const secondary=rarity&&['rare','epic','legendary'].includes(rarity)?'relic-'+rarity:
 outcomes.some(e=>e.type==='boss-phase'&&e.stage===2&&e.charge===0)?'boss-phase':
 outcomes.some(e=>e.type==='spawn')?'enemy-summon':
 identity?identity:
 outcomes.some(e=>e.type==='heal'&&e.hpAfter>e.hpBefore)&&primary!=='heal'?'heal':
 outcomes.some(e=>e.type==='death'&&e.reward>0)&&primary!=='souls'?'souls':undefined;
 return [{name:primary,volume:1,delay:0},...(secondary&&secondary!==primary?[{name:secondary,volume:.4,delay:.075}]:[])];
}
export class GameAudio{
 private context?:AudioContext;private effects?:GainNode;private ambientGain?:GainNode;
 private ambient?:{source:AudioBufferSourceNode;gain:GainNode;name:string};private ambientRequest=0;private ambientName='ambience';private ambientPending?:string;private retiring=new Set<{source:AudioBufferSourceNode;gain:GainNode;name:string}>();
 private buffers=new Map<string,Promise<AudioBuffer>>();private voices=new Map<AudioBufferSourceNode,GainNode>();
 private preferences:AudioPreferences={...defaultAudio};private closed=false;
 private activate(){
  if(!this.context){
   this.context=new AudioContext();this.effects=this.context.createGain();this.ambientGain=this.context.createGain();
   this.effects.connect(this.context.destination);this.ambientGain.connect(this.context.destination);
  }
  void this.context.resume().catch(()=>{});
  return this.context;
 }
 private buffer(name:string,ctx:AudioContext){
  let pending=this.buffers.get(name);
  if(!pending){pending=Promise.resolve().then(()=>ctx.decodeAudioData(synthesizeWav(name)));this.buffers.set(name,pending);pending.catch(()=>this.buffers.delete(name))}
  return pending;
 }
 private retireAmbient(old:NonNullable<GameAudio['ambient']>,fade:boolean){
  const ctx=this.context;if(!ctx)return;
  this.retiring.add(old);old.source.onended=()=>{old.source.disconnect();old.gain.disconnect();this.retiring.delete(old)};
  if(fade){const t=ctx.currentTime;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setTargetAtTime(0,t,.09);try{old.source.stop(t+.45)}catch{}}
  else{try{old.source.stop()}catch{}old.source.disconnect();old.gain.disconnect();this.retiring.delete(old)}
 }
 configure(p:AudioPreferences,gesture=false,name=this.ambientName){
  this.preferences=p;this.ambientName=name;
  if(this.effects)this.effects.gain.setTargetAtTime(p.effects?p.effectsVolume:0,this.context!.currentTime,.025);
  if(this.ambientGain)this.ambientGain.gain.setTargetAtTime(p.ambience?p.ambienceVolume:0,this.context!.currentTime,.05);
  if(!p.ambience){this.ambientRequest++;this.ambientPending=undefined;if(this.ambient){this.retireAmbient(this.ambient,false);this.ambient=undefined}for(const old of this.retiring)this.retireAmbient(old,false);return}
  if(!gesture||this.closed||this.ambient?.name===name||this.ambientPending===name)return;
  try{
   const ctx=this.activate(),gain=this.ambientGain!,request=++this.ambientRequest;
   gain.gain.value=p.ambienceVolume;this.ambientPending=name;
   void this.buffer(name,ctx).then(buffer=>{
    if(this.closed||!this.preferences.ambience||request!==this.ambientRequest||this.ambientName!==name)return;
    const source=ctx.createBufferSource(),channel=ctx.createGain();source.buffer=buffer;source.loop=true;source.connect(channel);channel.connect(gain);
    channel.gain.value=0;channel.gain.setTargetAtTime(1,ctx.currentTime,.12);source.start();
    for(const old of this.retiring)this.retireAmbient(old,false);
    if(this.ambient)this.retireAmbient(this.ambient,true);
    this.ambient={source,gain:channel,name};
   }).catch(()=>{}).finally(()=>{if(request===this.ambientRequest)this.ambientPending=undefined});
  }catch{}
 }
 cue(name:string,volume=1,delay=0){
  if(this.closed||!this.preferences.effects)return;
  try{
   const ctx=this.activate(),gain=this.effects!;gain.gain.value=this.preferences.effectsVolume;
   void this.buffer(name,ctx).then(buffer=>{if(this.closed||!this.preferences.effects)return;const source=ctx.createBufferSource(),channel=ctx.createGain();source.buffer=buffer;while(this.voices.size>=4){const [old,oldGain]=this.voices.entries().next().value!;this.voices.delete(old);try{old.stop()}catch{}old.disconnect();oldGain.disconnect()}
    channel.gain.value=Math.max(0,Math.min(1,volume));source.connect(channel);channel.connect(gain);this.voices.set(source,channel);source.onended=()=>{this.voices.delete(source);source.disconnect();channel.disconnect()};source.start(ctx.currentTime+Math.max(0,Math.min(.2,delay)))}).catch(()=>{});
  }catch{}
 }

 close(){this.closed=true;this.ambientRequest++;for(const [voice,gain] of this.voices){try{voice.stop()}catch{}voice.disconnect();gain.disconnect()}this.voices.clear();if(this.ambient){this.retireAmbient(this.ambient,false);this.ambient=undefined}for(const old of this.retiring)this.retireAmbient(old,false);void this.context?.close().catch(()=>{});this.buffers.clear()}
}
