import type {Command,OutcomeEvent} from '../engine/index.ts';
import {assetUrl} from './assets.ts';
export type AudioPreferences={effects:boolean;ambience:boolean;effectsVolume:number;ambienceVolume:number};
export const audioKey='mordrix-audio-v1';
export const defaultAudio:AudioPreferences={effects:false,ambience:false,effectsVolume:.65,ambienceVolume:.28};
export function loadAudio(raw:string|null):AudioPreferences{
 try{const p=JSON.parse(raw??'null');if(!p)return {...defaultAudio};const volume=(n:unknown,f:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(1,n)):f;
 return {effects:p.effects===true,ambience:p.ambience===true,effectsVolume:volume(p.effectsVolume,.65),ambienceVolume:volume(p.ambienceVolume,.28)}}catch{return {...defaultAudio}}
}
export function actionCue(cmd:Command,outcomes:OutcomeEvent[],status:string){
 if(status==='won')return 'victory';if(status==='lost')return 'defeat';
 if(outcomes.some(e=>e.type==='damage'&&e.kind==='explosion'))return 'blast';
 if(cmd.action==='reward-choose'||cmd.action==='equip')return 'equip';
 if(cmd.action==='reward-open'||cmd.action==='reward-reroll')return 'souls';
 if(cmd.action==='exit')return 'gate';
 if(outcomes.some(e=>e.type==='heal'))return 'heal';
 if(outcomes.some(e=>e.type==='status'&&e.kind==='poison'))return 'curse';
 if(cmd.action==='attack'||cmd.action==='cast')return outcomes.some(e=>e.type==='damage'&&e.amount>0)?'hit':'guard';
 return 'move';
}
export class GameAudio{
 private context?:AudioContext;private effects?:GainNode;private ambientGain?:GainNode;
 private ambient?:AudioBufferSourceNode;private ambientPending=false;
 private buffers=new Map<string,Promise<AudioBuffer>>();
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
  if(!pending){pending=fetch(assetUrl('audio/'+name+'.wav')).then(r=>{if(!r.ok)throw Error('Missing cue');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));this.buffers.set(name,pending);pending.catch(()=>this.buffers.delete(name))}
  return pending;
 }
 configure(p:AudioPreferences,gesture=false){
  this.preferences=p;
  if(this.effects)this.effects.gain.value=p.effects?p.effectsVolume:0;
  if(this.ambientGain)this.ambientGain.gain.value=p.ambienceVolume;
  if(!p.ambience&&this.ambient){try{this.ambient.stop()}catch{}this.ambient.disconnect();this.ambient=undefined}
  if(!gesture||!p.ambience||this.ambient||this.ambientPending||this.closed)return;
  try{
   const ctx=this.activate(),gain=this.ambientGain!;
   gain.gain.value=p.ambienceVolume;this.ambientPending=true;
   void this.buffer('ambience',ctx).then(buffer=>{
    if(this.closed||!this.preferences.ambience||this.ambient)return;
    const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();this.ambient=source;
   }).catch(()=>{}).finally(()=>{this.ambientPending=false});
  }catch{}
 }
 cue(name:string){
  if(this.closed||!this.preferences.effects)return;
  try{
   const ctx=this.activate(),gain=this.effects!;gain.gain.value=this.preferences.effectsVolume;
   void this.buffer(name,ctx).then(buffer=>{if(this.closed||!this.preferences.effects)return;const source=ctx.createBufferSource();source.buffer=buffer;source.connect(gain);source.start();source.onended=()=>source.disconnect()}).catch(()=>{});
  }catch{}
 }
 close(){this.closed=true;if(this.ambient){try{this.ambient.stop()}catch{}this.ambient.disconnect();this.ambient=undefined}void this.context?.close().catch(()=>{});this.buffers.clear()}
}
