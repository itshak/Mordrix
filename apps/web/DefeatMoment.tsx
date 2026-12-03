import React,{useEffect,useRef} from 'react';
import {assetUrl,useAssetImage} from '../../packages/presentation/assets.ts';
import {Glyph} from './VisualGlyph.tsx';
export type DeathMoment={cause:string;art?:string};
export function DefeatMoment({moment,reduced,depth,won=false,ending,onSummary,onRetry}:{moment:DeathMoment;reduced:boolean;depth:number;won?:boolean;ending?:string;onSummary:()=>void;onRetry:()=>void}){
 const heading=useRef<HTMLHeadingElement>(null),portrait=useAssetImage(moment.art);
 useEffect(()=>{heading.current?.focus()},[]);
 return <main className={'defeat-moment'+(won?' victory-moment '+(ending==='dusk'?'victory-dusk':'victory-dawn'):'')+(reduced?' reduced-motion':'')} aria-labelledby="defeat-title" style={{backgroundImage:'linear-gradient(180deg,#090b13aa,#100912dd),url('+assetUrl('rendered/scenes/'+(won?'silence':'ashen')+'.webp')+')'}}>
  <div className="defeat-rift" aria-hidden="true"/>
  <section className="defeat-content">
   <div className="defeat-portrait" aria-hidden="true">{portrait?<img src={portrait.src} alt=""/>:<Glyph kind="kill"/>}</div>
   <div className="defeat-mark"><Glyph kind={won?"check":"health"} value={won?undefined:"0"}/><Glyph kind="depth" value={depth}/></div>
   <h1 ref={heading} tabIndex={-1} id="defeat-title">{won?(ending==="dusk"?"DUSK VICTORY":ending==="dawn"?"DAWN VICTORY":"ESCAPED"):"YOU FELL"}</h1>
   <p>{moment.cause}</p>
   <div className="defeat-actions"><button onClick={onSummary}>View statistics</button><button onClick={onRetry}>Retry seed</button></div>
  </section>
 </main>
}
