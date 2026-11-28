import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useThree} from '@react-three/fiber';
import {animated,useSpring,to} from '@react-spring/three';
import * as THREE from 'three';
import {label,neighbors,legal,type Card,type State} from '../engine/index.ts';
import {enemies,items} from '../content/index.ts';
const palette={enemy:['#7d364a','#ffc2bc'],gear:['#8c6a35','#ffe2a4'],heal:['#276f61','#b8ffe0'],hazard:['#934d2f','#ffc38e'],exit:['#3d6092','#c3e0ff']} as const;
function art(card:Card){
 const c=document.createElement('canvas');c.width=512;c.height=704;const x=c.getContext('2d')!;
 const [dark,light]=palette[card.kind];const g=x.createLinearGradient(0,0,512,704);g.addColorStop(0,'#191625');g.addColorStop(.45,dark);g.addColorStop(1,'#0b0c13');x.fillStyle=g;x.fillRect(0,0,512,704);
 x.strokeStyle=light;x.lineWidth=5;x.strokeRect(10,10,492,684);x.lineWidth=2;x.strokeRect(22,22,468,660);
 const glow=x.createRadialGradient(256,280,18,256,280,225);glow.addColorStop(0,light+'99');glow.addColorStop(1,'#00000000');x.fillStyle=glow;x.fillRect(25,45,462,450);
 x.save();x.translate(256,275);x.strokeStyle=light+'65';x.lineWidth=3;for(let i=0;i<16;i++){x.rotate(Math.PI/8);x.beginPath();x.moveTo(0,-184);x.lineTo(12,-164);x.lineTo(0,-148);x.stroke()}for(const r of [132,187]){x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke()}
 function shape(points:number[][],fill='#16111b',stroke=light){x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill();x.strokeStyle=stroke;x.lineWidth=4;x.stroke()}
 function circle(a:number,b:number,r:number,fill:string){x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fillStyle=fill;x.fill()}
 if(card.kind==='enemy'){
 switch(card.ref){
 case 'wisp':shape([[0,-148],[38,-60],[117,-32],[53,19],[80,128],[0,80],[-84,135],[-53,19],[-117,-32],[-38,-60]],'#272239');circle(0,-15,30,light);break;
 case 'mire':for(let i=0;i<8;i++){const a=i*Math.PI/4;shape([[0,0],[Math.cos(a-.3)*110,Math.sin(a-.3)*110],[Math.cos(a)*166,Math.sin(a)*166],[Math.cos(a+.25)*95,Math.sin(a+.25)*95]],'#251b25')}circle(0,0,63,'#1b1a24');for(let i=-1;i<=1;i++)circle(i*24,-12,8,light);break;
 case 'cinder':shape([[0,-148],[62,-72],[112,22],[74,120],[-74,120],[-112,22],[-62,-72]],'#271c23');shape([[0,-85],[45,8],[13,72],[-42,16]],'#e7a06b');break;
 case 'sentinel':shape([[-91,-90],[-39,-133],[39,-133],[91,-90],[85,43],[48,99],[-48,99],[-85,43]],'#272c39');shape([[-62,-31],[62,-31],[41,-8],[-41,-8]],light);shape([[-100,24],[-140,110],[140,110],[100,24]],'#24222c');break;
 default:shape([[-102,100],[-64,34],[-87,-30],[-65,-101],[-25,-128],[25,-128],[65,-101],[87,-30],[64,34],[102,100],[0,142]],'#19151e');shape([[-58,-15],[-12,-3],[-39,19]],light);shape([[58,-15],[12,-3],[39,19]],light);shape([[-27,54],[0,39],[27,54],[0,79]],'#08090e');if(card.ref==='warden')shape([[-88,-86],[-112,-160],[-45,-133],[0,-192],[45,-133],[112,-160],[88,-86]],'#8b6947');break;}
 }else if(card.kind==='gear'){
 const slot=items.find(i=>i.id===card.ref)?.slot;
 if(slot==='weapon'){shape([[-18,50],[-14,-93],[0,-151],[24,-92],[15,50]],'#c5cbd0');shape([[-65,52],[65,52],[55,72],[-55,72]],'#87654d');shape([[-15,72],[15,72],[15,139],[-15,139]],'#30232b')}
 else if(slot==='armor'){shape([[-88,-90],[-38,-119],[0,-76],[38,-119],[88,-90],[121,-26],[80,10],[70,125],[-70,125],[-80,10],[-121,-26]],'#4c424b');shape([[0,-48],[48,12],[0,80],[-48,12]],'#c49b66')}
 else if(slot==='charm'){circle(0,0,94,'#211e2b');shape([[0,-106],[67,0],[0,106],[-67,0]],'#896b8b');circle(0,0,25,light)}
 else {shape([[-82,-103],[-15,-103],[-15,55],[24,85],[24,123],[-101,123],[-101,70]],'#453441');shape([[22,-103],[87,-103],[87,55],[125,85],[125,123],[15,123],[15,70]],'#624951')}
 }else if(card.kind==='heal'){shape([[-35,-123],[35,-123],[35,-58],[87,-8],[87,95],[56,131],[-56,131],[-87,95],[-87,-8],[-35,-58]],'#1c5549');shape([[-65,31],[65,31],[65,87],[45,110],[-45,110],[-65,87]],'#79c6a9');x.fillStyle=light;x.fillRect(-12,36,24,60);x.fillRect(-30,54,60,24)}
 else if(card.kind==='exit'){shape([[-120,135],[-120,-35],[-86,-102],[0,-149],[86,-102],[120,-35],[120,135]],'#1a243c');shape([[-65,135],[-65,-30],[0,-88],[65,-30],[65,135]],'#718fa9');for(let i=0;i<4;i++){x.fillStyle='#202a40';x.fillRect(-60,20+i*29,120,10)}}
 else{for(let i=0;i<8;i++){x.rotate(Math.PI/4);shape([[0,0],[-33,-62],[0,-156],[33,-62]],'#773b37')}circle(0,0,37,light)}
 x.restore();x.fillStyle='#100e16ee';x.fillRect(23,495,466,184);x.strokeStyle=light;x.beginPath();x.moveTo(40,495);x.lineTo(472,495);x.stroke();x.textAlign='center';x.fillStyle=light;x.font='bold 25px system-ui';x.fillText(card.kind.toUpperCase(),256,77);x.fillStyle='#fff3dd';x.font='bold 37px Georgia';x.fillText(label(card),256,553,438);x.font='bold 30px system-ui';const enemy=enemies.find(e=>e.id===card.ref);x.fillText(enemy?card.hp+' HP  /  '+enemy.attack+' ATK':card.kind==='gear'?'EQUIPMENT':card.kind==='heal'?'+5 HP':card.kind==='exit'?'DESCEND':'TRAP',256,618,430);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export const radius=4.25;
export function cameraFov(aspect:number){return Math.max(42,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(42/2))*1.24/aspect)))}
function FitCamera(){const {camera,size}=useThree();useEffect(()=>{if(camera instanceof THREE.PerspectiveCamera){camera.fov=cameraFov(size.width/size.height);camera.lookAt(0,1,0);camera.updateProjectionMatrix()}},[camera,size.width,size.height]);return null}
function TurnCrystal({turn,reduced}:{turn:number;reduced:boolean}){const [spring,api]=useSpring(()=>({scale:1,rotation:0}));useEffect(()=>{if(turn===0||reduced){api.set({scale:1,rotation:0});return}void api.start({from:{scale:1.3,rotation:Math.PI/4},to:{scale:1,rotation:0},config:{tension:160,friction:14}})},[turn,reduced,api]);return <animated.mesh position={[0,.6,0]} scale={spring.scale} rotation-y={spring.rotation}><octahedronGeometry args={[.58]}/><meshStandardMaterial color="#e8c18a" emissive="#985f30" emissiveIntensity={.8}/></animated.mesh>}

export function cardPosition(i:number,gap:number,count:number):[number,number,number]{const a=(i-gap+.5)*Math.PI*2/count;return [Math.sin(a)*radius,1.5,Math.cos(a)*radius]}
function CardMesh({card,i,state,active,selected,reduced,onHover,onActivate,onPass}:{card:Card;i:number;state:State;active:boolean;selected:boolean;reduced:boolean;onHover:(id:string)=>void;onActivate:(id:string)=>void;onPass:(id:string)=>void}){
 const [hover,setHover]=useState(false);const texture=useMemo(()=>art(card),[card.kind,card.ref,card.hp]);useEffect(()=>()=>texture.dispose(),[texture]);
 const a=(i-state.gap+.5)*Math.PI*2/state.ring.length;const previousAngle=useRef(a);
 const target=previousAngle.current+Math.atan2(Math.sin(a-previousAngle.current),Math.cos(a-previousAngle.current));previousAngle.current=target;
 const spring=useSpring({angle:target,lift:hover?.22:0,tilt:Math.sin(a)*.11,scale:hover?1.12:active?1.06:.87,config:{mass:.8,tension:210,friction:27},immediate:reduced});
 const position=to([spring.angle,spring.lift],(angle,lift)=>[Math.sin(angle)*radius,1.5+lift,Math.cos(angle)*radius] as [number,number,number]);
 return <animated.group position={position} rotation-x={-.58} rotation-y={spring.tilt} scale={spring.scale}
 onPointerOver={e=>{e.stopPropagation();setHover(true);onHover(card.id);document.body.style.cursor=active?'pointer':'help'}}
 onPointerOut={()=>{setHover(false);document.body.style.cursor=''}}
 onClick={e=>{e.stopPropagation();onActivate(card.id)}}
 onContextMenu={e=>{e.stopPropagation();e.nativeEvent.preventDefault();onPass(card.id)}}>
 <mesh><boxGeometry args={[1.86,2.55,.13]}/><meshStandardMaterial color={selected?'#f9dc9f':active?'#bfa275':'#6e6058'} emissive={selected?'#805323':'#201914'} emissiveIntensity={.7}/></mesh>
 <mesh position={[0,0,.075]}><planeGeometry args={[1.76,2.42]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>
 {active&&<mesh position={[0,-1.39,.05]}><boxGeometry args={[1.25,.07,.1]}/><meshBasicMaterial color="#ffe5a5"/></mesh>}
 </animated.group>
}
export function Ring({state,selected,onHover,onActivate,onPass,reduced}:{state:State;selected:string;onHover:(id:string)=>void;onActivate:(id:string)=>void;onPass:(id:string)=>void;reduced:boolean}){
 const near=neighbors(state).map(c=>c.id);const playable=legal(state);return <Canvas camera={{position:[0,12,12],fov:42,near:.1,far:60}} onCreated={({camera,gl})=>{camera.lookAt(0,1,0);gl.domElement.dataset.renderer='three-webgl';}} dpr={[1,1.5]} fallback={<p>3D unavailable. Use the encounter controls.</p>} aria-hidden="true">
 <FitCamera/><color attach="background" args={['#10101a']}/><fog attach="fog" args={['#10101a',22,40]}/><ambientLight intensity={1.6}/><directionalLight position={[2,9,5]} intensity={2.4} color="#ffd5a3"/><pointLight position={[0,2,0]} intensity={22} color="#bf7958"/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.18,0]}><circleGeometry args={[6.2,96]}/><meshStandardMaterial color="#302731" roughness={.9}/></mesh>
 {[2.65,3.15,5.35,5.8].map((r,i)=><mesh key={r} rotation={[-Math.PI/2,0,0]} position={[0,-.15+i*.002,0]}><ringGeometry args={[r,r+.045,96]}/><meshBasicMaterial color={i%2?'#745441':'#ac8054'} side={THREE.DoubleSide}/></mesh>)}
 {Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return <mesh key={i} position={[Math.sin(a)*5.57,-.08,Math.cos(a)*5.57]} rotation={[0,a,0]}><boxGeometry args={[.085,.06,.28]}/><meshBasicMaterial color="#b38b5d"/></mesh>})}
 <mesh position={[0,.25,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.85,1.02,48]}/><meshBasicMaterial color="#ddb479" side={THREE.DoubleSide}/></mesh>
 <TurnCrystal turn={state.turn} reduced={reduced}/>
 {state.ring.map((c,i)=><CardMesh key={c.id} card={c} i={i} state={state} active={near.includes(c.id)&&playable.some(p=>p.id===c.id)} selected={selected===c.id} reduced={reduced} onHover={onHover} onActivate={onActivate} onPass={onPass}/>)}
 </Canvas>
}

