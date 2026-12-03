import {useAssetImage,artEnabled} from '../../packages/presentation/assets.ts';
import type {Slot} from '../../packages/content/index.ts';
import {useId} from 'react';
const silhouettes:Record<Slot,string>={
 light:'M24 5h16v8l6 8v29l-6 5H24l-6-5V21l6-8z M25 24h14v21H25z',
 head:'M9 29Q10 8 32 5Q54 8 55 29L48 45 41 40 39 31H25L23 40 16 45z',
 armor:'M17 10L26 7 32 14 38 7 47 10 58 22 49 32 44 28 43 55H21L20 28 15 32 6 22z',
 hands:'M13 32L9 18 15 14 23 29 19 10 26 8 32 25 32 7 39 9 41 25 45 13 52 15 49 38 43 54H24z',
 legs:'M18 8h28l3 47H35l-3-27-3 27H15z',
 boots:'M10 8h17v30l8 6v10H5V43l5-6z M39 8h15v29l5 7v10H39V43z',
 offhand:'M32 5L55 15 51 38Q45 50 32 59Q19 50 13 38L9 15z M32 15l12 7-3 14-9 12-9-12-3-14z',
 weapon:'M49 5L57 5 57 14 27 45 20 38z M12 33l19 19-6 6-7-7-7 8-5-5 8-8-8-7z',
 mask:'M9 13Q32 3 55 13L52 33 43 51 32 58 21 51 12 33z M17 23l11 3-8 9z M47 23l-11 3 8 9z',
 necklace:'M12 7Q9 31 32 43Q55 31 52 7L47 7Q50 29 32 37Q14 29 17 7z M32 34l12 13-12 12-12-12z',
 charm:'M32 5l7 17 18 3-13 12 3 19-15-9-15 9 3-19L7 25l18-3z',
 jar:'M22 5h20v9l8 8v25Q50 56 32 58Q14 56 14 47V22l8-8z M19 29h26v14H19z',
 gem:'M32 4l21 18-8 25-13 13-13-13-8-25z M11 22h42 M32 4l-9 18 9 38 9-38z',
 spellbook:'M8 10L29 6 32 12 35 6 56 10v43l-21-3-3 5-3-5-21 3z M32 12v40',
 scroll:'M12 11Q5 17 13 22h6v28q0 8 8 8h23q-7-6-7-13V15q0-9-9-9H13z M19 22h24 M26 29h11 M26 36h11'
};
const colors=['#f5c45b','#55b6e6','#8ed0d7','#f0b68a','#9a8bdc','#65b5da','#a0ccd2','#60c9ff','#b7a7f3','#e0a76f','#a9d58d','#93c8ae','#d6b3f8','#d38bdc','#ead1a0'];
const order=Object.keys(silhouettes);
export function ArtifactArt({slot,itemId,emphasized=false}:{slot:Slot;itemId?:string;emphasized?:boolean}){
 const id=useId(),color=colors[order.indexOf(slot)],equipped=!!itemId||emphasized;
 const shape=silhouettes[slot];
 const rule=Number(new URLSearchParams(location.search).get('rules')??19);
 const file=itemId&&artEnabled(rule)?'relics/'+itemId+'.svg':undefined;
 const image=useAssetImage(file);
 if(image&&file)return <img src={image.src} className="artifact-art" alt="" aria-hidden="true" draggable={false} data-relic-art={itemId}/>;

 return <svg aria-hidden="true" viewBox="0 0 64 64" className="artifact-art">
 <defs><linearGradient id={id+'metal'} x1="0" y1="0" x2=".85" y2="1"><stop stopColor={equipped?'#fff4ce':'#263341'}/><stop offset=".38" stopColor={equipped?color:'#141d29'}/><stop offset="1" stopColor={equipped?'#14202d':'#080d15'}/></linearGradient><radialGradient id={id+'halo'}><stop stopColor={color} stopOpacity={equipped?.6:0}/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient></defs>
 <circle cx="32" cy="32" r="30" fill={'url(#'+id+'halo)'}/>
 <path d={shape} fill={'url(#'+id+'metal)'} fillRule="evenodd" stroke={equipped?color:'#354251'} strokeWidth={equipped?1.7:1.1} strokeLinejoin="round"/>
 {equipped&&<><path d="M10 12l3 5-3 5-3-5z M52 41l2 4-2 4-2-4z" fill="#f6e6b8"/><path d="M24 14l8-4 8 4" fill="none" stroke="#fff3d2" strokeOpacity=".6"/></>}
 </svg>
}
