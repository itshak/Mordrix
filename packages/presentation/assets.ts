import {specialArtFamilies,specialArtId,type SpecialArtId} from './special-art.ts';
import {specialIndex} from './special-index.ts';
import {useEffect,useState} from 'react';
import {renderedIndex} from './rendered-index.ts';
import {breedIndex} from './breed-index.ts';
import {breeds} from '../engine/dungeon-design.ts';
import {paintedIndex} from './painted-index.ts';
import type {Card} from '../engine/index.ts';
export const artEnabled=(rules:number)=>rules>=16&&new URLSearchParams(location.search).get('art')!=='legacy';
export const assetUrl=(key:string)=>new URL('./art/'+key,document.baseURI).href;
export function cardArtPath(card:Card,rules=20){
 const id=rules>=20?specialArtId(card):undefined;if(id&&specialIndex[id])return specialIndex[id];
 if(card.kind==='enemy'){
  if(card.breed&&!card.elite&&!card.bossAnchor&&breeds[card.breed].ref===card.ref&&breedIndex[card.breed])return breedIndex[card.breed];
  return 'enemies/'+card.ref+'.svg';
 }
 if(card.kind==='gear')return card.shop?'encounters/merchant.svg':card.options?'encounters/cache.svg':'relics/'+card.ref+'.svg';
 if(card.kind==='exit'&&['dawn','dusk'].includes(card.ref??''))return 'encounters/'+card.ref+'.svg';
 return 'encounters/'+card.kind+'.svg';
}
const MAX_DECODED_IMAGES=40;
const images=new Map<string,Promise<HTMLImageElement>>();
function load(path:string){
 let pending=images.get(path);
 if(!pending){
  pending=new Promise<HTMLImageElement>((resolve,reject)=>{
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Art unavailable: '+path));img.src=assetUrl(path);
  });
  images.set(path,pending);
  while(images.size>MAX_DECODED_IMAGES)images.delete(images.keys().next().value!);
  pending.catch(()=>{if(images.get(path)===pending)images.delete(path)});
 }
 else{images.delete(path);images.set(path,pending)}
 return pending;
}
export function artCandidates(path:string):string[]{
 const id=Object.keys(breedIndex).find(k=>breedIndex[k]===path);
 const special=Object.keys(specialIndex).find(k=>specialIndex[k]===path) as SpecialArtId|undefined;
 const fallback=special?'encounters/'+specialArtFamilies[special]+'.svg':id?'enemies/'+breeds[id as keyof typeof breeds].ref+'.svg':path;
 return [id||special?path:undefined,paintedIndex[fallback],renderedIndex[fallback],fallback].filter((v,i,a):v is string=>!!v&&a.indexOf(v)===i);
}
export function useAssetImage(path:string|undefined){
 const [loaded,setLoaded]=useState<{path:string;image:HTMLImageElement}>();
 useEffect(()=>{let active=true;if(path){const choices=artCandidates(path);const selected=choices.slice(1).reduce((pending,next)=>pending.catch(()=>load(next)),load(choices[0]));selected.then(image=>{if(active)setLoaded({path,image})}).catch(()=>{})};return()=>{active=false}},[path]);
 return loaded?.path===path?loaded?.image:undefined;
}
export const regionalPalettes=[
 {stone:'#45372f',floor:'#100c10',fog:'#08070b',lamp:'#e6a76f',rim:'#ffe0ac'},
 {stone:'#283c39',floor:'#081311',fog:'#040d0c',lamp:'#74c6ae',rim:'#bbe4cf'},
 {stone:'#393047',floor:'#100d1a',fog:'#090710',lamp:'#ba9ace',rim:'#e3c9f0'},
 {stone:'#302f3c',floor:'#0a0b14',fog:'#04050c',lamp:'#97aee0',rim:'#c8dcff'}
] as const;
