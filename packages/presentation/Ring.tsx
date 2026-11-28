import {useEffect,useMemo,useRef} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {label,symbol,neighbors,type Card,type State} from '../engine/index.ts';
function CardMesh({card,angle,active,selected,onPick,reduced}:{card:Card;angle:number;active:boolean;selected:boolean;onPick:()=>void;reduced:boolean}){
 const ref=useRef<THREE.Group>(null);
 const texture=useMemo(()=>{
 const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d')!;
 const color=card.kind==='enemy'?'#752f3d':card.kind==='gear'?'#927244':card.kind==='heal'?'#407a68':card.kind==='hazard'?'#a54c36':'#596594';
 const g=x.createLinearGradient(0,0,384,512);g.addColorStop(0,'#22242c');g.addColorStop(.5,color);g.addColorStop(1,'#0b0d13');x.fillStyle=g;x.fillRect(0,0,384,512);
 x.strokeStyle='#d7b47a';x.lineWidth=4;x.strokeRect(12,12,360,488);x.strokeStyle='#b9a68a';x.lineWidth=1;x.strokeRect(23,23,338,466);
 x.save();x.translate(192,218);for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.strokeStyle='#e7c99255';x.beginPath();x.moveTo(0,-140);x.lineTo(25,-112);x.lineTo(0,-94);x.stroke()}x.restore();
 x.fillStyle='#fff3d6';x.textAlign='center';x.font='bold 96px Georgia';x.fillText(symbol(card),192,250);x.font='bold 24px Georgia';x.fillText(label(card),192,356,330);x.font='24px sans-serif';x.fillText(card.kind==='enemy'?card.hp+' HP':card.kind.toUpperCase(),192,410);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t
 },[card.kind,card.ref,card.hp]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 useFrame((_,dt)=>{const o=ref.current;if(!o)return;const a=Math.atan2(o.position.x,o.position.z);const d=Math.atan2(Math.sin(angle-a),Math.cos(angle-a));const n=reduced?angle:a+d*Math.min(1,dt*9);o.position.set(Math.sin(n)*3.9,active?.18:0,Math.cos(n)*3.9);o.rotation.y=n});
 return <group ref={ref} position={[Math.sin(angle)*3.9,0,Math.cos(angle)*3.9]} rotation={[0,angle,0]} onPointerDown={e=>{e.stopPropagation();onPick()}}>
 <mesh position={[0,1,0]}><boxGeometry args={[1.48,2.04,.10]}/><meshStandardMaterial color={selected?'#f2c77c':active?'#b7a17b':'#393740'} emissive={selected?'#59401f':'#000000'}/></mesh>
 <mesh position={[0,1,.061]}><planeGeometry args={[1.37,1.92]}/><meshBasicMaterial map={texture}/></mesh></group>
}
export function Ring({state,selected,onPick,reduced}:{state:State;selected:string;onPick:(id:string)=>void;reduced:boolean}){
 const near=neighbors(state).map(c=>c.id);return <Canvas camera={{position:[0,8.5,10.2],fov:43}} dpr={[1,1.5]} fallback={<p>3D unavailable. Use the encounter controls below.</p>} aria-hidden="true">
 <color attach="background" args={['#10131a']}/><fog attach="fog" args={['#10131a',14,26]}/><ambientLight intensity={1.2}/><pointLight position={[0,5,2]} intensity={38} color="#ffbc79"/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.13,0]}><ringGeometry args={[2.8,4.8,96]}/><meshStandardMaterial color="#332b2b" roughness={.7} side={THREE.DoubleSide}/></mesh>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.12,0]}><circleGeometry args={[2.7,64]}/><meshStandardMaterial color="#191b22"/></mesh>
 <mesh position={[0,.35,0]}><octahedronGeometry args={[.54]}/><meshStandardMaterial color="#e8c18a" emissive="#785024"/></mesh>
 {state.ring.map((c,i)=><CardMesh key={c.id} card={c} angle={(i-state.gap+.5)*Math.PI*2/state.ring.length} active={near.includes(c.id)} selected={selected===c.id} onPick={()=>onPick(c.id)} reduced={reduced}/>)}
 </Canvas>
}
