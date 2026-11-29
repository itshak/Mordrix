import React from 'react';
import {statShapes,statColors,statLabels,type StatKey} from '../../packages/presentation/stat-icons.ts';
export {statLabels,type StatKey};
export function StatIcon({kind}:{kind:StatKey}){return <svg className="stat-emblem" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={statShapes[kind]} fill={statColors[kind]} fillRule="evenodd"/></svg>}
export function StatBadge({kind,value,signed=false}:{kind:StatKey;value:number|string;signed?:boolean}){const label=typeof value==='number'&&signed&&value>0?'+'+value:String(value);return <span className={'corner-stat '+(signed&&typeof value==='number'?(value>0?'gain':value<0?'loss':''):'')} title={statLabels[kind]+' '+label} aria-label={statLabels[kind]+' '+label}><StatIcon kind={kind}/><b>{label}</b></span>}
