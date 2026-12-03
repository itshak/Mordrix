import React,{useEffect,useRef} from 'react';
import {assetUrl,useAssetImage} from '../../packages/presentation/assets.ts';
import {Glyph} from './VisualGlyph.tsx';
export type DeathMoment={cause:string;art?:string};
export function DefeatMoment({moment,reduced,depth,onSummary,onRetry}:{moment:DeathMoment;reduced:boolean;depth:number;onSummary:()=>void;onRetry:()=>void}){
 const heading=useRef<HTMLHeadingElement>(null),portrait=useAssetImage(moment.art);
 useEffect(()=>{heading.current?.focus()},[]);
 return <main className={'defeat-moment'+(reduced?' reduced-motion':'')} aria-labelledby="defeat-title" style={{backgroundImage:'linear-gradient(180deg,#090b13aa,#100912dd),url('+assetUrl('rendered/scenes/ashen.webp')+')'}}>
  <div className="defeat-rift" aria-hidden="true"/>
  <section className="defeat-content">
   <div className="defeat-portrait" aria-hidden="true">{portrait?<img src={portrait.src} alt=""/>:<Glyph kind="kill"/>}</div>
   <div className="defeat-mark"><Glyph kind="health" value="0"/><Glyph kind="depth" value={depth}/></div>
   <h1 ref={heading} tabIndex={-1} id="defeat-title">YOU FELL</h1>
   <p>{moment.cause}</p>
   <div className="defeat-actions"><button onClick={onSummary}>View statistics</button><button onClick={onRetry}>Retry seed</button></div>
  </section>
 </main>
}
