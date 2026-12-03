import {legendaryDescription} from '../../packages/engine/legendary-effects.ts';
import {statShapes,statColors,statLabels,type StatKey} from '../../packages/presentation/stat-icons.ts';
import {extraGlyphs,glyphNames,effectRecipes,type GlyphKey} from '../../packages/presentation/effect-glyphs.ts';
import type {Item} from '../../packages/content/index.ts';
import type {State} from '../../packages/engine/index.ts';
import {referenceItemStats} from '../../packages/engine/reference-effects.ts';
import {artifactDetails} from './EquippedArtifact.tsx';
export function Glyph({kind,value,label}:{kind:GlyphKey;value?:string|number;label?:string}){
 const name=label??((statLabels[kind as StatKey]??glyphNames[kind]??kind)+(value===undefined?'':' '+value));
 return <span className="visual-glyph" role="img" title={name} aria-label={name}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={extraGlyphs[kind]??statShapes[kind as StatKey]} fill={statColors[kind as StatKey]??'#e5d1ac'} fillRule="evenodd"/></svg>{value!==undefined&&<b>{value}</b>}</span>
}
export function EffectGlyphs({item,state}:{item:Item;state:State}){
 const effects=artifactDetails(item,state).effects.filter(e=>!e.startsWith('Charge:'));
 const recipes=effectRecipes(item,state);
 return <div className="effect-glyphs">{effects.map((description,i)=><span key={i} className={"effect-chain"+(description===legendaryDescription(state,item.id)?" legendary-effect":"")} role="img" title={description} aria-label={description}>{(recipes[i]??[{key:'info' as const}]).map((token,j)=><Glyph key={j} kind={token.key} value={token.value}/>)}</span>)}</div>
}

export function RelicStats({item,state}:{item:Item;state:State}){
 const values=referenceItemStats(item,state.rules);
 const entries=Object.entries(values).filter(([,v])=>v!==0) as [StatKey,number][];
 return <div className="relic-stat-glyphs">{entries.map(([key,value])=><Glyph key={key} kind={key==='evade'?'stealth':key} value={(value>0?'+':'')+value+(['evade','stealth','crit','dodge'].includes(key)?'%':'')}/>)}</div>
}
