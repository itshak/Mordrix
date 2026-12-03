import {routeOffer} from '../engine/campaign.ts';
import {extraGlyphs} from './effect-glyphs.ts';
import {arenaTheme,arenaPalette,routePalette,backdropTint,type ArenaTheme} from './scene-design.ts';
import {burstStyle,particleOffsets,burstFrame,defeatFrame,collectionFrame,actorDuration,actorFrame,unwrapCardAngle,type ActorCue,type BurstKind} from './motion-design.ts';
import {tacticalTelegraph,oracleMark,blastFootprint} from './tactical-feedback.ts';
import {encounterVisual} from './encounter-visuals.ts';
import {statShapes,statColors,type StatKey} from './stat-icons.ts';
import {referenceItemStats} from '../engine/reference-effects.ts';
import {breed} from '../engine/dungeon-design.ts';
import {artEnabled,cardArtPath,useAssetImage,regionalPalettes} from './assets.ts';
import {effectiveEnemy} from '../engine/modes.ts';
import {memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useThree,useFrame} from '@react-three/fiber';
import {animated,useSpring,to,easings} from '@react-spring/three';
import * as THREE from 'three';
import {label,neighbors,legal,rewardInfo,potionFor,stats,creatureStats,type Card,type State} from '../engine/index.ts';
import {nextEnemyIntent,intentText,enemyDefense,isNeutral,phaseShielded} from '../engine/encounters.ts';
import {enemies,items,rarityOf,soulYields,dynamicSoulYields} from '../content/index.ts';
const palette={enemy:['#7d364a','#ffc2bc'],gear:['#8c6a35','#ffe2a4'],heal:['#276f61','#b8ffe0'],hazard:['#934d2f','#ffc38e'],curse:['#66316c','#f4b0ef'],shrine:['#326a62','#b5f7d7'],exit:['#3d6092','#c3e0ff']} as const;
function illustratedArt(card:Card,intent:string,state:State,illustration?:HTMLImageElement,minimal=false){
 const c=document.createElement('canvas');c.width=512;c.height=704;const x=c.getContext('2d')!;
 const item=card.kind==='gear'&&!card.options?items.find(i=>i.id===card.ref):undefined;
 const rarity=item?rarityOf(item):card.rewardRarity;
 const creature=card.kind==='enemy'&&!isNeutral(state,card);
 const special=encounterVisual(card);
 const accent=special?.tone??(card.kind==='gear'?(rarity==='legendary'?'#e9bc67':rarity==='epic'?'#be94ef':rarity==='rare'?'#76b9e8':'#b5c8d0'):palette[card.kind][1]);
 const marked=oracleMark(state,card);
 const markFrame=()=>{if(!marked)return;frame(8);x.strokeStyle='#eab1ff';x.lineWidth=12;x.stroke();x.fillStyle='#572269';x.beginPath();x.roundRect(137,card.kind==='enemy'?491:465,238,48,12);x.fill();x.strokeStyle='#eab1ff';x.lineWidth=3;x.stroke();x.fillStyle='#fff2ff';x.font='bold 28px system-ui';x.textAlign='center';x.fillText('◎ MARKED · '+marked,256,card.kind==='enemy'?524:498);};
 const frame=(inset:number)=>{x.beginPath();x.moveTo(inset+28,inset);x.lineTo(512-inset-28,inset);x.lineTo(512-inset,inset+28);x.lineTo(512-inset,704-inset-28);x.lineTo(512-inset-28,704-inset);x.lineTo(inset+28,704-inset);x.lineTo(inset,704-inset-28);x.lineTo(inset,inset+28);x.closePath()};
 const background=x.createRadialGradient(256,40,0,256,160,580);background.addColorStop(0,creature?'#291d2a':palette[card.kind][0]);background.addColorStop(.6,'#101923');background.addColorStop(1,'#080c14');frame(4);x.fillStyle=background;x.fill();x.strokeStyle=accent;x.lineWidth=6;x.stroke();frame(17);x.strokeStyle='#536775';x.lineWidth=3;x.stroke();
 const badge=(key:StatKey,value:string|number,px:number,py:number,width=112)=>{
  x.fillStyle='#090f18';x.strokeStyle='#8294a3';x.lineWidth=3;x.beginPath();x.roundRect(px,py,width,50,10);x.fill();x.stroke();
  x.save();x.translate(px+8,py+8);x.scale(34/24,34/24);x.fillStyle=statColors[key];x.fill(new Path2D(statShapes[key]),'evenodd');x.restore();
  x.fillStyle='#fff3df';x.font='bold 30px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText(String(value),px+width*.69,py+26,width-42);x.textBaseline='alphabetic';
 };
 if(card.obscured){x.fillStyle='#d6c8e3';x.font='bold 170px Georgia';x.textAlign='center';x.fillText('?',256,350);}
 else if(illustration){x.drawImage(illustration,19,creature?120:68,474,474)}
 else{x.fillStyle=accent;x.font='bold 142px Georgia';x.textAlign='center';x.fillText(card.kind==='enemy'?'◇':card.kind==='gear'?'✧':card.kind==='exit'?'◈':card.kind==='heal'?'✚':'✦',256,350)}
 // Compact numeric badges replace the long bottom characteristic sentence.
 if(!card.obscured&&creature){
  const e=creatureStats(state,card),yieldBase=breed(card)?.souls??soulYields[e.id]??dynamicSoulYields[e.id]??0;
  const yieldActual=card.spawned||card.bossAnchor?0:Math.max(1,Math.round(yieldBase*(1+Math.max(0,stats(state).clarity)*.035)*(state.config?.modifiers?.includes('relentless')?.5:1)));
  // Health is an actual creature's current/max health, never an item modifier.
  x.fillStyle='#240f23';x.beginPath();x.roundRect(21,27,470,54,9);x.fill();x.strokeStyle='#8b627f';x.lineWidth=3;x.stroke();
  const ratio=Math.max(0,Math.min(1,(card.hp??0)/Math.max(1,e.hp)));
  const blood=x.createLinearGradient(0,29,0,80);blood.addColorStop(0,'#ff79b7');blood.addColorStop(.55,'#bb356c');blood.addColorStop(1,'#731a40');
  if(ratio>0){x.fillStyle=blood;x.beginPath();x.roundRect(25,31,462*ratio,46,5);x.fill()}
  x.fillStyle='#fff2e8';x.textAlign='center';x.font='bold 33px Georgia';x.fillText((card.hp??0)+' / '+e.hp,256,65);
  badge('souls',yieldActual,22,94,103);
  if(card.poison)badge('poison',card.poison,382,94);
  if(e.blast)badge('blast',e.blast,382,card.poison?149:94);
  // A separate bottom rail holds the three base combat characteristics.
  badge('attack',e.attack,28,614,137);badge('armor',enemyDefense(state,card),187,614,137);badge('speed',e.speed,346,614,137);
  const next=nextEnemyIntent(state,card,state.turn+1);
  const telegraph=tacticalTelegraph(state,card);const shielded=phaseShielded(state,card);const mark=telegraph?.mark??(shielded?'◐':state.rules>=20&&card.breed==='phaser'?'◉':next?.kind==='pulse'?'◎':next?.kind==='periodic-strike'?'⚔':card.frozen?'❄':card.awaken?'◷':next?.kind==='detonate'||next?.kind==='countdown'||next?.kind==='arm'?'✹':next?.kind==='ranged'?'➶':next?.kind==='move'?'➤':next?.kind==='block'?'⬟':next?.kind==='summon'?'✦':'');
  if(mark){const highThreat=state.rules>=22&&!!telegraph?.urgent;x.fillStyle=highThreat?'#722b2d':telegraph?.urgent?'#682c35':next?.kind==='detonate'?'#b52b35':'#111923';x.strokeStyle=telegraph?.tone??(next?.kind==='detonate'?'#ff8e77':'#b0c1cd');x.lineWidth=4;x.beginPath();x.arc(256,104,highThreat?38:31,0,Math.PI*2);x.fill();x.stroke();x.fillStyle=telegraph?.tone??(card.frozen?'#92e3ff':'#ffe3aa');x.font=highThreat?'bold 43px system-ui':'bold 35px system-ui';x.fillText(mark,256,117);const number=card.countdown??card.awaken??(state.rules>=22&&next?.kind==='ranged'?next.amount:undefined);if(number!==undefined&&(state.rules>=22||number)){x.font=highThreat?'bold 34px Georgia':'bold 25px Georgia';x.fillText(String(number),highThreat?318:307,115)}}
  x.fillStyle='#090d15e8';x.fillRect(22,553,468,55);x.font='bold 31px Georgia';x.fillStyle='#f0d9b6';x.fillText(label(card),256,minimal?590:state.rules>=20?578:590,448);
  if(state.rules>=20&&!minimal){x.font='bold 23px Georgia';x.fillStyle=telegraph?.tone??'#d6c6ab';x.fillText(telegraph?.title??(intent||'Stationary'),256,602,450)}
  markFrame();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
 }else if(!card.obscured&&item){
  let row=0;const values=referenceItemStats(item,state.rules);
  for(const key of ['attack','armor','speed','clarity','health','shield','crit','dodge','stealth'] as StatKey[]){const value=key==='stealth'?(values.stealth??0)+(values.evade??0):values[key as keyof typeof values]??0;if(value)badge(key,(value>0?'+':'')+value,382,24+row++*55);}
 }else if(!card.obscured&&card.kind==='gear'){badge('souls',rewardInfo(state,card).opening,22,24,120)}
 else if(!card.obscured&&card.kind==='heal'){badge('health','+'+potionFor(state,card),376,24,120)}
 if(special){x.fillStyle='#0b111be8';x.strokeStyle=special.tone;x.lineWidth=4;x.beginPath();x.arc(72,72,42,0,Math.PI*2);x.fill();x.stroke();x.font='bold 48px system-ui';x.textAlign='center';x.fillStyle=special.tone;x.fillText(special.mark,72,88);}
 if(!card.obscured&&card.kind==='exit'){
  const route=routeOffer(state,card.ref);
  if(route&&(route.free>0||route.locked)){
   x.fillStyle='#101823';x.strokeStyle=route.kind==='combat'?'#dca581':'#9ac7b7';x.lineWidth=3;
   x.beginPath();x.roundRect(358,28,127,58,10);x.fill();x.stroke();
   x.save();x.translate(369,38);x.scale(36/24,36/24);x.fillStyle='#e9d1a2';x.fill(new Path2D(extraGlyphs.relic!),'evenodd');x.restore();
   x.font='bold 32px Georgia';x.fillStyle='#fff3df';x.textAlign='center';x.fillText(String(route.free),434,69);
   if(route.locked){x.save();x.translate(411,101);x.scale(36/24,36/24);x.fillStyle='#ffbd96';x.fill(new Path2D(extraGlyphs.lock!),'evenodd');x.restore();}
  }
 }
 const ribbon=x.createLinearGradient(20,0,492,0);ribbon.addColorStop(0,'#896039');ribbon.addColorStop(.16,'#eed19b');ribbon.addColorStop(.84,'#dfb985');ribbon.addColorStop(1,'#896039');
 x.fillStyle=ribbon;x.fillRect(12,537,488,67);x.fillStyle='#241a12';x.font='bold 35px Georgia';x.textAlign='center';x.fillText(card.obscured?'Veiled encounter':label(card),256,582,455);
 x.fillStyle='#0a111a';x.fillRect(20,607,472,77);x.fillStyle='#ebd4ae';x.font='bold 27px Georgia';
 const e=creature?creatureStats(state,card):undefined;
 const caption=card.obscured?'':special?.caption??(creature?(card.frozen?'Frozen':intent||((e?.blast??0)>0?'Explosion '+e!.blast:breed(card)?.poisonBurst?'Poison burst '+breed(card)!.poisonBurst:e?.poison?'Poison '+e.poison:'')):card.kind==='gear'?(card.shop?'Trade':card.options?(rewardInfo(state,card).opening?'Open':'Free choice'):'Equip'):card.kind==='heal'?'Restore health':card.kind==='exit'?'Enter':card.kind==='shrine'?'Choose boon':card.kind==='curse'?'Cursed':'Interact');
 if(minimal){const key=card.kind==='gear'?(card.shop||card.options?'souls':'equip'):card.kind==='heal'?'health':card.kind==='exit'?'speed':card.kind==='curse'?'curse':card.kind==='hazard'?'blast':'crit';if(!card.obscured){x.save();x.translate(236,620);x.scale(40/24,40/24);x.fillStyle=key==='equip'?'#e5d1ac':statColors[key];x.fill(new Path2D(key==='equip'?extraGlyphs.equip!:statShapes[key]),'evenodd');x.restore()}}else x.fillText(caption,256,652,438);markFrame();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
let textureBuilds=0;
function art(card:Card,intent='',state?:State,illustration?:HTMLImageElement,minimal=false){
 textureBuilds++;
 if(state&&state.rules>=19)return illustratedArt(card,intent,state,illustration,minimal);
 const c=document.createElement('canvas');c.width=512;c.height=704;const x=c.getContext('2d')!;
 const [dark,light]=palette[card.kind];const g=x.createLinearGradient(0,0,512,704);g.addColorStop(0,'#191625');g.addColorStop(.45,dark);g.addColorStop(1,'#0b0c13');x.fillStyle=g;x.fillRect(0,0,512,704);
 x.strokeStyle=light;x.lineWidth=5;x.strokeRect(10,10,492,684);x.lineWidth=2;x.strokeRect(22,22,468,660);
 const glow=x.createRadialGradient(256,280,18,256,280,225);glow.addColorStop(0,light+'99');glow.addColorStop(1,'#00000000');x.fillStyle=glow;x.fillRect(25,45,462,450);
 x.save();x.translate(256,275);x.strokeStyle=light+'65';x.lineWidth=3;for(let i=0;i<16;i++){x.rotate(Math.PI/8);x.beginPath();x.moveTo(0,-184);x.lineTo(12,-164);x.lineTo(0,-148);x.stroke()}for(const r of [132,187]){x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke()}
 function shape(points:number[][],fill='#16111b',stroke=light){x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill();x.strokeStyle=stroke;x.lineWidth=4;x.stroke()}
 function circle(a:number,b:number,r:number,fill:string){x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fillStyle=fill;x.fill()}
 if(card.obscured){x.fillStyle='#0b0c13';x.fillRect(-192,-165,384,384);x.fillStyle='#c0abc8';x.font='bold 100px Georgia';x.textAlign='center';x.fillText('?',0,40)}else if(illustration){x.drawImage(illustration,-192,-165,384,384)}else if(card.kind==='enemy'){
 switch(card.ref){
 case 'thorn':for(let i=0;i<8;i++){x.rotate(Math.PI/4);shape([[-32,25],[0,-157],[32,25]],'#4b3438')}circle(0,0,73,'#242a30');circle(0,-12,25,light);break;
 case 'leech':shape([[-90,-105],[0,-148],[90,-105],[65,60],[0,135],[-65,60]],'#49202e');circle(0,-18,60,'#160e20');for(let i=0;i<8;i++){x.rotate(Math.PI/4);shape([[-10,-55],[0,-25],[10,-55]],'#f4c2a2')}break;
 case 'lancer':shape([[-70,-90],[0,-130],[70,-90],[42,115],[-42,115]],'#33394b');shape([[65,-155],[93,-101],[78,100],[60,100]],'#e1bc86');circle(0,-35,22,light);break;
 case 'wisp':shape([[0,-148],[38,-60],[117,-32],[53,19],[80,128],[0,80],[-84,135],[-53,19],[-117,-32],[-38,-60]],'#272239');circle(0,-15,30,light);break;
 case 'mire':for(let i=0;i<8;i++){const a=i*Math.PI/4;shape([[0,0],[Math.cos(a-.3)*110,Math.sin(a-.3)*110],[Math.cos(a)*166,Math.sin(a)*166],[Math.cos(a+.25)*95,Math.sin(a+.25)*95]],'#251b25')}circle(0,0,63,'#1b1a24');for(let i=-1;i<=1;i++)circle(i*24,-12,8,light);break;
 case 'cinder':shape([[0,-148],[62,-72],[112,22],[74,120],[-74,120],[-112,22],[-62,-72]],'#271c23');shape([[0,-85],[45,8],[13,72],[-42,16]],'#e7a06b');break;
 case 'sentinel':shape([[-91,-90],[-39,-133],[39,-133],[91,-90],[85,43],[48,99],[-48,99],[-85,43]],'#272c39');shape([[-62,-31],[62,-31],[41,-8],[-41,-8]],light);shape([[-100,24],[-140,110],[140,110],[100,24]],'#24222c');break;
 default:shape([[-102,100],[-64,34],[-87,-30],[-65,-101],[-25,-128],[25,-128],[65,-101],[87,-30],[64,34],[102,100],[0,142]],'#19151e');shape([[-58,-15],[-12,-3],[-39,19]],light);shape([[58,-15],[12,-3],[39,19]],light);shape([[-27,54],[0,39],[27,54],[0,79]],'#08090e');if(card.ref==='warden')shape([[-88,-86],[-112,-160],[-45,-133],[0,-192],[45,-133],[112,-160],[88,-86]],'#8b6947');break;}
 }else if(card.kind==='gear'&&card.options){shape([[-112,-45],[-85,-100],[85,-100],[112,-45],[112,95],[-112,95]],'#57402e');shape([[-112,-45],[112,-45],[112,-12],[-112,-12]],'#b49150');shape([[-22,-45],[22,-45],[22,35],[-22,35]],'#e3bc70');circle(0,-4,10,'#16111b')}else if(card.kind==='gear'){
 const slot=items.find(i=>i.id===card.ref)?.slot;
 if(slot==='weapon'){shape([[-18,50],[-14,-93],[0,-151],[24,-92],[15,50]],'#c5cbd0');shape([[-65,52],[65,52],[55,72],[-55,72]],'#87654d');shape([[-15,72],[15,72],[15,139],[-15,139]],'#30232b')}
 else if(slot==='armor'||slot==='offhand'||slot==='head'||slot==='hands'){shape([[-88,-90],[-38,-119],[0,-76],[38,-119],[88,-90],[121,-26],[80,10],[70,125],[-70,125],[-80,10],[-121,-26]],'#4c424b');shape([[0,-48],[48,12],[0,80],[-48,12]],'#c49b66')}
 else if(slot==='charm'||slot==='necklace'||slot==='mask'||slot==='light'||slot==='spellbook'||slot==='scroll'){circle(0,0,94,'#211e2b');shape([[0,-106],[67,0],[0,106],[-67,0]],'#896b8b');circle(0,0,25,light)}
 else {shape([[-82,-103],[-15,-103],[-15,55],[24,85],[24,123],[-101,123],[-101,70]],'#453441');shape([[22,-103],[87,-103],[87,55],[125,85],[125,123],[15,123],[15,70]],'#624951')}
 }else if(card.kind==='shrine'){shape([[-105,123],[-70,78],[-48,-38],[0,-150],[48,-38],[70,78],[105,123]],'#33554b');shape([[0,-90],[45,-15],[0,60],[-45,-15]],'#b5f7d7');circle(0,-15,18,'#315e64')}else if(card.kind==='curse'){shape([[-92,-115],[92,-115],[76,-35],[25,12],[18,91],[77,117],[-77,117],[-18,91],[-25,12],[-76,-35]],'#57344d');circle(0,-45,35,'#e290e2');shape([[-32,-58],[0,-25],[32,-58],[0,-86]],'#210c30')}else if(card.kind==='heal'){shape([[-35,-123],[35,-123],[35,-58],[87,-8],[87,95],[56,131],[-56,131],[-87,95],[-87,-8],[-35,-58]],'#1c5549');shape([[-65,31],[65,31],[65,87],[45,110],[-45,110],[-65,87]],'#79c6a9');x.fillStyle=light;x.fillRect(-12,36,24,60);x.fillRect(-30,54,60,24)}
 else if(card.kind==='exit'){shape([[-120,135],[-120,-35],[-86,-102],[0,-149],[86,-102],[120,-35],[120,135]],'#1a243c');shape([[-65,135],[-65,-30],[0,-88],[65,-30],[65,135]],'#718fa9');for(let i=0;i<4;i++){x.fillStyle='#202a40';x.fillRect(-60,20+i*29,120,10)}}
 else{for(let i=0;i<8;i++){x.rotate(Math.PI/4);shape([[0,0],[-33,-62],[0,-156],[33,-62]],'#773b37')}circle(0,0,37,light)}
 x.restore();x.fillStyle='#100e16ee';x.fillRect(23,495,466,184);x.strokeStyle=light;x.beginPath();x.moveTo(40,495);x.lineTo(472,495);x.stroke();x.textAlign='center';x.fillStyle=light;x.font='bold 25px system-ui';x.fillText(card.shop?'MERCHANT':card.options?(state&&state.rules>=7&&rewardInfo(state,card).kind==='corpse'?'FREE RELIC':'TREASURE'):card.kind.toUpperCase(),256,77);
 if(card.kind==='enemy'){const base=enemies.find(e=>e.id===card.ref)!;const e=state?creatureStats(state,card):base;x.fillStyle='#271b28';x.fillRect(58,91,396,15);x.fillStyle='#ec7f82';x.fillRect(58,91,396*Math.max(0,(card.hp??0)/e.hp),15);x.strokeStyle='#ffc5bd';x.lineWidth=2;x.strokeRect(58,91,396,15)}
x.fillStyle='#fff3dd';x.font='bold 37px Georgia';x.fillText(card.obscured?'Veiled encounter':label(card),256,553,438);x.font='bold 30px system-ui';const base=card.kind==='enemy'?enemies.find(e=>e.id===card.ref):undefined;const enemy=base&&state?creatureStats(state,card):base;x.fillText(card.obscured?'HIDDEN':enemy?card.hp+' HP  /  '+enemy.attack+' ATK'+(card.poison?'  /  ☠ '+card.poison:''):card.shop?'SPEND SOULS':card.options?(state&&state.rules>=7?(rewardInfo(state,card).opening?rewardInfo(state,card).opening+' SOULS':'FREE · CHOOSE RELIC'):'CHOOSE A RELIC'):card.kind==='gear'?Object.entries(items.find(i=>i.id===card.ref)?.stats??{}).map(([k,v])=>(v!>0?'+':'')+v+' '+(k==='health'?'MAX HEALTH':k.toUpperCase())).join('  '):card.kind==='shrine'?'PERMANENT BOON':card.kind==='curse'?'RISK / REWARD':card.kind==='heal'?'+'+(state?potionFor(state,card):card.potionSize??5)+' HP':card.kind==='exit'?(card.ref==='sanctuary'?'SAFE ROUTE':card.ref==='trial'?'DANGEROUS ROUTE':'DESCEND'):'TRAP',256,618,430);
 if(intent){x.fillStyle='#ffdd92';x.font='bold 26px system-ui';x.fillText(intent,256,660,430)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export const radius=4.25;
export const cameraPosition:[number,number,number]=[0,3.7,10.8];
export const cameraTarget:[number,number,number]=[0,1.05,0];
// Keep the two encounters at the player's gap in fixed foreground slots, even
// as cards are consumed. Other encounters occupy the arc behind them.
export function ringAngle(i:number,gap:number,count:number){
 if(count<=1)return 0;
 const offset=((i-gap)%count+count)%count;
 return .31+offset*(Math.PI*2-.62)/(count-1);
}
export function cameraFov(aspect:number){return Math.max(41,THREE.MathUtils.radToDeg(2*Math.atan(.49/aspect)))}
function TurnRender({turn,theme}:{turn:number;theme:ArenaTheme}){const {invalidate,gl}=useThree();useLayoutEffect(()=>{gl.domElement.dataset.sceneTheme=theme;invalidate()},[turn,theme,gl,invalidate]);return null}
function DrawCallProbe({turn}:{turn:number}){
 const {gl,scene}=useThree();const frames=useRef(0),peakEffects=useRef(0),peakOracle=useRef(0),seenKinds=useRef(new Set<string>()),seenActors=useRef(new Set<string>());
 const enabled=useMemo(()=>new URLSearchParams(window.location.search).has('renderDiagnostics'),[]);
 useFrame(()=>{if(enabled){frames.current++;gl.domElement.dataset.renderedTurn=String(turn);const moving:string[]=[];let count=0,effects=0,oracle=0,actors=0,floor=false,architecture='regional';scene.traverse(o=>{if(o.userData.motionDebug){const d=o.userData.motionDebug();if(d.active.length)moving.push(JSON.stringify(d));}if(o.userData.mordrixArtwork)count++;if(o.userData.mordrixActorMotion){actors++;seenActors.current.add(o.userData.mordrixActorMotion);}if(o.userData.mordrixFloor)floor=true;if(o.userData.mordrixFinaleArchitecture)architecture=o.userData.mordrixFinaleArchitecture;if(o.userData.mordrixEffect){effects++;if(o.userData.mordrixEffectKind)seenKinds.current.add(o.userData.mordrixEffectKind);}if(o.userData.mordrixEffectKind==='oracle')oracle++});gl.domElement.dataset.artworkCount=String(count);gl.domElement.dataset.environmentReady=String(floor&&scene.background instanceof THREE.Texture);gl.domElement.dataset.finaleArchitecture=architecture;gl.domElement.dataset.activeEffects=String(effects);peakEffects.current=Math.max(peakEffects.current,effects);gl.domElement.dataset.peakEffects=String(peakEffects.current);peakOracle.current=Math.max(peakOracle.current,oracle);gl.domElement.dataset.peakOracleEffects=String(peakOracle.current);gl.domElement.dataset.seenEffects=[...seenKinds.current].join(' ');gl.domElement.dataset.movingCards=moving.join('|');gl.domElement.dataset.activeActors=String(actors);gl.domElement.dataset.seenActors=[...seenActors.current].join(' ')}});
 useEffect(()=>{if(!enabled)return;const interval=window.setInterval(()=>{gl.domElement.dataset.drawCalls=String(gl.info.render.calls);gl.domElement.dataset.triangles=String(gl.info.render.triangles);gl.domElement.dataset.textures=String(gl.info.memory.textures);gl.domElement.dataset.geometries=String(gl.info.memory.geometries);gl.domElement.dataset.renderFrames=String(frames.current);gl.domElement.dataset.textureBuilds=String(textureBuilds)},250);return()=>window.clearInterval(interval)},[gl,enabled]);return null
}
// The mobile canvas uses native CSS-pixel resolution instead of 2.25x the
// fragment workload. DOM text remains full-resolution; larger canvases retain the old cap.
function FitCamera(){const {camera,size,invalidate,setDpr}=useThree();useEffect(()=>{if(camera instanceof THREE.PerspectiveCamera){camera.fov=cameraFov(size.width/size.height);camera.lookAt(...cameraTarget);camera.updateProjectionMatrix();setDpr(Math.min(Math.max(window.devicePixelRatio||1,1),Math.min(size.width,size.height)<500?1:1.5));invalidate()}},[camera,size.width,size.height,invalidate,setDpr]);return null}
/** Project the pre-action card position onto the same camera as the ring. */
export function impactScreenPosition(position:[number,number,number],width:number,height:number,arenaHeight:number,stack=0){
 const aspect=Math.max(1,width)/Math.max(1,height),camera=new THREE.PerspectiveCamera(cameraFov(aspect),aspect,.1,60);
 camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
 const point=new THREE.Vector3(position[0],position[1]+.38,position[2]).project(camera);
 const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
 return {left:clamp((point.x+1)*50,10,90),top:clamp((1-point.y)*50*height/Math.max(1,arenaHeight)+stack*7,12,72)};
}
export function rearLift(angle:number){return 1.35*Math.pow(Math.max(0,(Math.cos(.31)-Math.cos(angle))/2),1.2)}
export function cardPosition(i:number,gap:number,count:number,elevated=false):[number,number,number]{const a=ringAngle(i,gap,count);return [Math.sin(a)*radius,1.5+(elevated?rearLift(a):0),Math.cos(a)*radius]}
export type ActorEffect=ActorCue&{sequence:number};
export type ThreatEffect={id:number;delay?:number;kind:BurstKind;from:[number,number,number];to:[number,number,number]};
export type Impact={id:string;action:string;damage:number;hpDelta:number;turn:number;delay?:number;removed?:Card;from:[number,number,number]};
function VanishingCard({impact,onDone,state}:{impact:Impact;onDone:()=>void;state:State}){
 const card=impact.removed!;const image=useAssetImage(artEnabled(state.rules)?cardArtPath(card,state.rules):undefined);const texture=useMemo(()=>art(card,'',state,image),[card,state,image]);useEffect(()=>()=>texture.dispose(),[texture]);
 const modern=state.rules>=20;
 const pickup=state.rules>=30&&!card.obscured&&card.kind!=='enemy'&&['take','equip','reward-choose','stat-choose'].includes(impact.action);
 const frame=(t:number)=>pickup?collectionFrame(t):{...defeatFrame(t),forward:0};
 const spring=useSpring({from:{t:0},to:{t:1},delay:impact.delay??0,config:{duration:pickup?520:modern?650:state.rules>=19?490:300,easing:modern?easings.easeOutCubic:easings.easeInCubic},onRest:result=>{if(result.finished)onDone()}});
 const fade=useRef<THREE.MeshBasicMaterial>(null);useFrame(()=>{if(fade.current)fade.current.opacity=modern?frame(spring.t.get()).opacity:1-spring.t.get()});
 return <animated.group userData={{mordrixEffect:true,mordrixEffectKind:pickup?'pickup':'defeat'}} position-x={impact.from[0]} position-y={spring.t.to(t=>impact.from[1]+(modern?frame(t).lift:1.15*t))} position-z={spring.t.to(t=>impact.from[2]+.06+frame(t).forward)} scale={spring.t.to(t=>modern?frame(t).scale:1-t)} rotation-x={spring.t.to(t=>modern?frame(t).tilt:-.12)} rotation-z={spring.t.to(t=>modern?frame(t).roll:0)}>
 <mesh raycast={()=>{}}><planeGeometry args={[1.95,2.68]}/><meshBasicMaterial ref={fade} map={texture} transparent opacity={1} depthWrite={false} toneMapped={false}/></mesh>
 </animated.group>
}
function ImpactSlash({impact,onDone,modern=false}:{impact:Impact;onDone:()=>void;modern?:boolean}){
 const spring=useSpring({from:{opacity:.85,scale:.48,sweep:0},to:{opacity:0,scale:1.25,sweep:1},config:{duration:modern?400:330,easing:easings.easeOutCubic},onRest:result=>{if(result.finished)onDone()}});
 const materials=useRef<(THREE.MeshBasicMaterial|null)[]>([]);useFrame(()=>{for(const [i,mat] of materials.current.entries())if(mat)mat.opacity=spring.opacity.get()*(modern&&i===1?.45:1)});
 return <animated.group userData={{mordrixEffect:true,mordrixEffectKind:"slash"}} position={impact.from} rotation-z={spring.sweep.to(t=>modern?-.95+t*1.3:-.78)} scale={spring.scale}>
 {modern?<>{[0,1].map(i=><mesh key={i} raycast={()=>{}} position={[0,0,.32+i*.015]} rotation-z={i*.18}><ringGeometry args={[i===0?.98:.84,i===0?1.12:.92,32,1,-.85,2.1]}/><meshBasicMaterial ref={m=>{materials.current[i]=m}} color={i===0?'#fff3d9':'#ffb779'} transparent opacity={.85} depthWrite={false} toneMapped={false} side={THREE.DoubleSide}/></mesh>)}</>:
 [0,.22,-.22].map((x,i)=><mesh key={i} raycast={()=>{}} position={[x,0,.32]}><planeGeometry args={[.10,2.35-i*.35]}/><meshBasicMaterial ref={m=>{materials.current[i]=m}} color="#fff3d9" transparent opacity={.85} depthWrite={false} toneMapped={false}/></mesh>)}
 </animated.group>
}
function ThreatMotion({effect,onDone}:{effect:ThreatEffect;onDone:()=>void}){
 const {kind,from,to:destination}=effect,style=burstStyle[kind],projectile=kind==='ranged';
 const spring=useSpring({from:{t:0},to:{t:1},delay:effect.delay??0,config:{duration:style.duration,easing:projectile?easings.easeInOutCubic:easings.easeOutCubic},onRest:r=>{if(r.finished)onDone()}});
 const arrowDirection=useMemo(()=>new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(destination[0]-from[0],destination[1]-from[1],destination[2]-from[2]).normalize()),[from,destination]);
 const accent=useRef<THREE.MeshBasicMaterial>(null);
 const material=useRef<THREE.MeshBasicMaterial>(null),sparks=useRef<THREE.PointsMaterial>(null),positions=useRef<THREE.BufferAttribute>(null);
 const offsets=useMemo(()=>particleOffsets(kind),[kind]),buffer=useMemo(()=>new Float32Array(offsets.length),[offsets]);
 useFrame(()=>{const t=spring.t.get();const frame=burstFrame(kind,t);if(material.current)material.current.opacity=projectile&&effect.delay!==undefined?Math.min(1,t*12)*Math.min(1,(1-t)*8):frame.opacity;if(sparks.current)sparks.current.opacity=frame.particles;if(accent.current)accent.current.opacity=frame.opacity*.7;
  if(positions.current){for(let i=0;i<buffer.length;i+=3){buffer[i]=offsets[i]*t;buffer[i+1]=offsets[i+1]*t+frame.lift;buffer[i+2]=offsets[i+2]*t}positions.current.needsUpdate=true}
 });
 const position=spring.t.to(t=>projectile?from.map((v,i)=>v+(destination[i]-v)*t+(i===1?.4*Math.sin(Math.PI*t):0)) as [number,number,number]:from);
 return <animated.group userData={{mordrixEffect:true,mordrixEffectKind:kind}} position={position}>
  {projectile&&effect.delay!==undefined?<animated.mesh raycast={()=>{}} quaternion={arrowDirection} scale={spring.t.to(t=>.85+.25*Math.sin(Math.PI*t))}><cylinderGeometry args={[0,.105,.68,8]}/><meshBasicMaterial ref={material} color={style.color} transparent opacity={0} depthWrite={false} toneMapped={false}/></animated.mesh>:  <animated.mesh raycast={()=>{}} scale={spring.t.to(t=>burstFrame(kind,t).scale)} rotation-x={projectile||kind==='guard'||kind==='critical'||kind==='parry'?0:-Math.PI/2} rotation-z={spring.t.to(t=>burstFrame(kind,t).rotation)}>
   <ringGeometry args={projectile?[.035,.15,16]:kind==='guard'?[.76,.84,32]:[.61,.82,40]}/><meshBasicMaterial ref={material} color={style.color} side={THREE.DoubleSide} transparent opacity={.65} depthWrite={false} toneMapped={false}/>
  </animated.mesh>}
  {(kind==='parry'||kind==='critical')&&<animated.mesh raycast={()=>{}} position={[0,0,.12]} scale={spring.t.to(t=>.65+1.1*t)} rotation-z={spring.t.to(t=>kind==='critical'?-Math.PI/4+t*.75:Math.PI/4-t*.4)}><ringGeometry args={kind==='critical'?[.65,.77,4]:[.68,.76,6,1,-.9,2.9]}/><meshBasicMaterial ref={accent} color={kind==='critical'?'#fff0bf':'#e3f9ff'} transparent opacity={0} depthWrite={false} toneMapped={false} side={THREE.DoubleSide}/></animated.mesh>}
  <points raycast={()=>{}} frustumCulled={false}><bufferGeometry><bufferAttribute ref={positions} attach="attributes-position" args={[buffer,3]} usage={THREE.DynamicDrawUsage}/></bufferGeometry><pointsMaterial ref={sparks} color={style.color} size={projectile?.09:.075} transparent depthWrite={false} opacity={0} toneMapped={false}/></points>
 </animated.group>
}
type Placement={position:[number,number,number];rotation:[number,number,number];scale:[number,number,number]};
const placement=(position:Placement['position'],rotation:Placement['rotation']=[0,0,0],scale:Placement['scale']=[1,1,1]):Placement=>({position,rotation,scale});
function StaticBatch({placements,geometry,color,roughness=1}:{placements:Placement[];geometry:React.ReactNode;color:string;roughness?:number}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const mesh=ref.current;if(!mesh)return;const dummy=new THREE.Object3D();for(let i=0;i<placements.length;i++){const p=placements[i];dummy.position.set(...p.position);dummy.rotation.set(...p.rotation);dummy.scale.set(...p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()},[placements]);
 return <instancedMesh ref={ref} args={[undefined,undefined,placements.length]}>{geometry}<meshStandardMaterial color={color} roughness={roughness}/></instancedMesh>
}
// Original finale architecture: static silhouettes behind the ring, with
// two instanced draw batches per theme rather than individual meshes.
// Carved profiles instead of block-and-diamond silhouettes. The complete
// arrangement still costs exactly two instanced draw calls.
const carvedColumn=(dawn:boolean)=> (dawn?
 [[.62,0],[.62,.045],[.46,.065],[.46,.11],[.34,.13],[.29,.22],[.25,.72],[.34,.81],[.43,.85],[.43,.91],[.60,.94],[.60,1]]:
 [[.64,0],[.58,.09],[.42,.13],[.39,.22],[.31,.64],[.35,.72],[.46,.79],[.40,.85],[.27,1]]
).map(([r,y])=>new THREE.Vector2(r,y-.5));
const carvedCrown=(dawn:boolean)=>(dawn?
 [[.52,0],[.52,.08],[.38,.12],[.32,.25],[.46,.34],[.36,.49],[.23,.65],[.13,.84],[0,1]]:
 [[.54,0],[.54,.09],[.42,.16],[.46,.28],[.32,.46],[.19,.65],[.08,.87],[0,1]]
).map(([r,y])=>new THREE.Vector2(r,y-.5));
const FinaleArchitecture=memo(function FinaleArchitecture({theme}:{theme:Exclude<ArenaTheme,'regional'>}){
 const dawn=theme==='dawn';
 const formations=useMemo(()=>{
  const pillars:Placement[]=[],crowns:Placement[]=[];
  for(let i=0;i<9;i++){
   const a=-Math.PI*.44+i*Math.PI*.88/8,x=Math.sin(a)*7.7,z=-Math.cos(a)*7.7;
   const h=1.55+1.8*(1-Math.abs(i-4)/4);
   pillars.push(placement([x,h*.5-.2,z],[0,-a,dawn?0:(i%2?.12:-.12)],[dawn?.82:.94,h,dawn?.82:.94]));
   crowns.push(placement([x,h+.18,z],[0,-a,0],[dawn?.76:.88,dawn?.76:.98,dawn?.76:.88]));
  }
  return {pillars,crowns};
 },[dawn]);
 return <group userData={{mordrixFinaleArchitecture:theme}} raycast={()=>{}}>
  <StaticBatch placements={formations.pillars} geometry={<latheGeometry args={[carvedColumn(dawn),dawn?10:5]}/>} color={dawn?'#524536':'#2e253c'}/>
  <StaticBatch placements={formations.crowns} geometry={<latheGeometry args={[carvedCrown(dawn),dawn?10:5]}/>} color={dawn?'#927248':'#68517f'}/>
 </group>
});
// A softly fading ground replaces the oversized opaque plane in the modern
// arena. The existing painted environment is visible beyond its outer edge.
const groundAtmosphere=(color:string)=>{
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d')!,g=x.createRadialGradient(64,64,21,64,64,64);
 g.addColorStop(0,color);g.addColorStop(.47,color);g.addColorStop(.79,color+'b0');g.addColorStop(1,color+'00');
 x.fillStyle=g;x.fillRect(0,0,128,128);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
};
const Dungeon=memo(function Dungeon({room,regionArt,quiet=false,polished=false,theme='regional',paletteOverride}:{room:number;regionArt?:number;quiet?:boolean;polished?:boolean;theme?:ArenaTheme;paletteOverride?:ReturnType<typeof routePalette>}){
 const floorImage=useAssetImage(regionArt!==undefined?'floors/'+['ashen','silted','veiled','silence'][regionArt]+'.svg':undefined);
 const floorTexture=useMemo(()=>{if(!floorImage)return;const t=new THREE.Texture(floorImage);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t},[floorImage]);
 useEffect(()=>()=>floorTexture?.dispose(),[floorTexture]);
 const colors=['#3c4629','#344b32','#38384b','#542d39'];const tint=paletteOverride??arenaPalette(theme,regionArt!==undefined?regionalPalettes[regionArt]:undefined);const stone=tint?.stone??colors[room]??colors[0];
 const groundColor=tint?.floor??'#0b100c';
 const groundTexture=useMemo(()=>polished?groundAtmosphere(groundColor):undefined,[polished,groundColor]);
 useEffect(()=>()=>groundTexture?.dispose(),[groundTexture]);
 const groups=useMemo(()=>{
  // All stones of one color share a unit circle. Instance scaling preserves
  // their original silhouettes while eliminating radius-specific draw calls.
  const stones=new Map<string,Placement[]>();
  for(let i=0;i<19;i++){const a=i*2.399963,r=1.5+((i*7)%13)/3,radius=.28+(i%5)*.05,color=i%3===0?"#777164":"#282b32";const group=stones.get(color)??[];group.push(placement([Math.sin(a)*r,-.14,Math.cos(a)*r],[-Math.PI/2,0,a],[radius*(.8+(i%4)*.17),radius*(.52+(i%3)*.1),1]));stones.set(color,group)}
  const ticks=Array.from({length:30},(_,i)=>{const a=i*Math.PI/15;return placement([Math.sin(a)*5.3,-.12,Math.cos(a)*5.3],[0,a,0])});
  const columns=[[],[],[]] as Placement[][],caps:Placement[]=[];
  for(let i=0;i<13;i++){const a=Math.PI*.34+i*Math.PI*1.32/12,x=Math.sin(a)*7.2,z=Math.cos(a)*7.2;columns[i%3].push(placement([x,1.35,z],[0,a,0]));const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.15,0,.2)));const rot=new THREE.Euler().setFromQuaternion(q);caps.push(placement([x,2.9,z],[rot.x,rot.y,rot.z]))}
   const glyphs=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return placement([Math.sin(a)*4.4,-.145,Math.cos(a)*4.4],[0,a+(i%2?.55:-.55),0],[1,1,i%3===0?1.8:1])});
  return {stones:[...stones.entries()],ticks,columns,caps,glyphs};
 },[]);
 return <>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.25,0]}>{groundTexture?<><planeGeometry args={[29,29]}/><meshBasicMaterial map={groundTexture} transparent depthWrite={false} toneMapped={false}/></>:<><planeGeometry args={[80,80]}/><meshStandardMaterial color={groundColor} roughness={1}/></>}</mesh>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.19,0]}><circleGeometry args={[6.3,96]}/><meshStandardMaterial color={quiet?(theme==='regional'?'#24232c':theme==='dawn'?'#34302d':'#292437'):stone} roughness={.96}/></mesh>{floorTexture&&<mesh userData={{mordrixFloor:true}} rotation={[-Math.PI/2,0,0]} position={[0,-.17,0]}><planeGeometry args={[10.4,10.4]}/><meshBasicMaterial map={floorTexture} transparent depthWrite={false} opacity={quiet?.48:.8}/></mesh>}
 {groups.stones.map(([color,p])=><StaticBatch key={color} placements={p} geometry={<circleGeometry args={[1,5]}/>} color={color}/>)}
 {[3.45,4.95,5.75].map(r=><mesh key={r} rotation={[-Math.PI/2,0,0]} position={[0,-.16,0]}><ringGeometry args={[r,r+.035,96]}/><meshBasicMaterial color="#69564a" side={THREE.DoubleSide}/></mesh>)}
 {polished&&regionArt!==undefined&&<>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.153,0]}><ringGeometry args={[4.19,4.22,96]}/><meshBasicMaterial color={tint!.lamp} transparent opacity={.32} depthWrite={false}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.152,0]}><ringGeometry args={[4.57,4.60,96]}/><meshBasicMaterial color={tint!.lamp} transparent opacity={.24} depthWrite={false}/></mesh>
  <StaticBatch placements={groups.glyphs} geometry={<boxGeometry args={[.045,.018,.19]}/>} color={tint!.rim}/>
 </>}
 <StaticBatch placements={groups.ticks} geometry={<boxGeometry args={[.08,.06,.32]}/>} color="#79614e"/>
 {theme!=='regional'&&<FinaleArchitecture theme={theme}/>}
 {!quiet&&groups.columns.map((p,i)=><StaticBatch key={i} placements={p} geometry={<cylinderGeometry args={[.45,.66,2.9+i*.3,5]}/>} color={stone}/>)}
 {!quiet&&<StaticBatch placements={groups.caps} geometry={<dodecahedronGeometry args={[.65,0]}/>} color="#282630"/>}
 {[[-5,1.6,-2],[5,1.6,-2],[-3,1.6,-6],[3,1.6,-6]].map(([x,y,z],i)=><group key={i} position={[x,y,z]}><mesh><octahedronGeometry args={[.14]}/><meshBasicMaterial color={regionArt!==undefined?tint!.lamp:room===1?'#80d8c5':'#ffbe79'}/></mesh><pointLight color={regionArt!==undefined?tint!.lamp:room===1?'#58a99a':'#d08045'} intensity={quiet?4:12} distance={5}/></group>)}
 </>;
});
function CardMesh({card,i,state,active,selected,reduced,onHover,onActivate,onPass,impact,actor,blastTarget=false,minimal=false}:{blastTarget?:boolean;minimal?:boolean;card:Card;i:number;state:State;active:boolean;selected:boolean;reduced:boolean;onHover:(id:string)=>void;onActivate:(id:string)=>void;onPass:(id:string)=>void;impact?:Impact;actor?:ActorEffect}){
 const [hover,setHover]=useState(false);const intent=state.rules>=11?nextEnemyIntent(state,card,state.turn+1):undefined;const text=intent?intentText(intent):'';const telegraph=tacticalTelegraph(state,card);const illustration=useAssetImage(artEnabled(state.rules)?cardArtPath(card,state.rules):undefined);const faceKey=JSON.stringify([card,state.config,state.rules,state.region,state.room,minimal,text,telegraph?.title,telegraph?.tone,telegraph?.urgent,telegraph?.mark,oracleMark(state,card),card.kind==='enemy'?creatureStats(state,card):null,card.kind==='enemy'?enemyDefense(state,card):null,card.kind==='enemy'?phaseShielded(state,card):null,card.kind==='heal'?potionFor(state,card):null,card.kind==='gear'&&!card.obscured?rewardInfo(state,card):null,card.kind==='enemy'?stats(state).clarity:null]);const texture=useMemo(()=>art(card,text,state,illustration,minimal),[faceKey,illustration]);useEffect(()=>()=>texture.dispose(),[texture]);
 const a=ringAngle(i,state.gap,state.ring.length);const previousAngle=useRef(a);
 const target=unwrapCardAngle(previousAngle.current,a);previousAngle.current=target;
 const spring=useSpring({angle:target,lift:hover&&active?(state.rules>=20?.26:.18):0,tilt:Math.sin(a)*.12,scale:hover&&active?(state.rules>=19?1.30:1.24):active?1.18:Math.min(state.rules>=19?.90:.83,12/state.ring.length),config:{mass:.6,tension:state.rules>=20?330:290,friction:state.rules>=20?30:28,precision:.0001,restVelocity:.0001},immediate:reduced});
 const [flashing,setFlashing]=useState(false);const [hit,hitApi]=useSpring(()=>({jolt:0,flash:0,roll:0}));
 useEffect(()=>{if(reduced){hitApi.stop();hitApi.set({jolt:0,flash:0,roll:0});setFlashing(false);return}if(impact?.id===card.id&&impact.action==='attack'&&(state.rules<20||impact.damage>0)){setFlashing(true);void hitApi.start({from:{jolt:state.rules>=20?.38:.23,flash:1,roll:state.rules>=20?.095:0},to:{jolt:0,flash:0,roll:0},config:{tension:300,friction:20},onRest:r=>{if(r.finished)setFlashing(false)}})}},[impact,card.id,reduced,hitApi,state.rules]);
 const [acting,setActing]=useState<ActorEffect>();
 const [performance,performanceApi]=useSpring(()=>({t:1}));
 useEffect(()=>{performanceApi.stop();if(reduced||!actor){performanceApi.set({t:1});setActing(undefined);return}
  setActing(actor);void performanceApi.start({from:{t:0},to:{t:1},config:{duration:actorDuration[actor.kind]},onRest:r=>{if(r.finished)setActing(current=>current===actor?undefined:current)}});
 },[actor,reduced,performanceApi]);
 const frame=(t:number)=>acting?actorFrame(acting.kind,t,acting.direction):actorFrame('lunge',1);
 const position=to([spring.angle,spring.lift,hit.jolt,performance.t],(angle,lift,jolt,t)=>{const f=frame(t),r=radius-jolt+f.radial;return [Math.sin(angle)*r,1.5+lift+f.lift+(state.rules>=19?rearLift(angle):0),Math.cos(angle)*r] as [number,number,number]});
 return <animated.group userData={{mordrixActorMotion:acting?.kind,motionDebug:new URLSearchParams(window.location.search).has('renderDiagnostics')?()=>({id:card.id,active:Object.entries({...spring,...hit,performance:performance.t}).filter(([,v])=>!v.idle).map(([k,v])=>[k,v.get(),v.goal])}):undefined}} position={position} rotation-x={performance.t.to(t=>-.12+frame(t).pitch)} rotation-y={spring.tilt} rotation-z={to([hit.roll,performance.t],(r,t)=>r+frame(t).roll)} scale={to([spring.scale,performance.t],(v,t)=>v*frame(t).scale)}
 onPointerOver={e=>{e.stopPropagation();setHover(true);onHover(card.id);document.body.style.cursor=active?'pointer':'help'}}
 onPointerOut={()=>{setHover(false);document.body.style.cursor=''}}
 onClick={e=>{e.stopPropagation();onActivate(card.id)}}
 onContextMenu={e=>{e.stopPropagation();e.nativeEvent.preventDefault();onPass(card.id)}}>
 <mesh><boxGeometry args={[1.95,2.68,.13]}/><animated.meshStandardMaterial color={selected?'#f9dc9f':blastTarget?'#e49151':state.rules>=19?'#283541':active?'#bfa275':'#6e6058'} emissive={selected?'#805323':blastTarget?'#9c4e22':'#201914'} emissiveIntensity={performance.t.to(t=>.7+frame(t).glow)}/></mesh>
 <mesh position={[0,0,.075]} userData={{mordrixArtwork:!!illustration}}><planeGeometry args={[1.85,2.55]}/><meshBasicMaterial map={texture} color={active?"#ffffff":Math.cos(a)<0?"#706979":"#9b8c9b"} toneMapped={false}/></mesh>
 {!reduced&&flashing&&impact?.id===card.id&&impact.action==="attack"&&<animated.mesh position={[0,0,.085]} scale={hit.flash} raycast={()=>{}}><planeGeometry args={[1.85,2.55]}/><meshBasicMaterial color="#ffb27f" transparent opacity={.28} depthWrite={false}/></animated.mesh>}{active&&<mesh position={[0,-1.39,.05]}><boxGeometry args={[1.25,.07,.1]}/><meshBasicMaterial color="#ffe5a5"/></mesh>}
 </animated.group>
}
function RegionalBackdrop({region,fallback,quiet=false,theme='regional'}:{region?:number;fallback:string;quiet?:boolean;theme?:ArenaTheme}){
 const image=useAssetImage(region===undefined?undefined:'scenes/'+['ashen','silted','veiled','silence'][region]+'.webp');
 const texture=useMemo(()=>{if(!image)return;const source=quiet?(()=>{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const x=c.getContext('2d')!;x.drawImage(image,0,0);x.fillStyle=backdropTint(theme);x.fillRect(0,0,c.width,c.height);return c})():image;const t=new THREE.Texture(source);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t},[image,quiet,theme]);
 useEffect(()=>()=>texture?.dispose(),[texture]);
 return texture?<primitive attach="background" object={texture}/>:<color attach="background" args={[fallback]}/>;
}
export const Ring=memo(function Ring({state,selected,onHover,onActivate,onPass,reduced,impact,effects=[],actors=[],collateral=[],minimal=false}:{minimal?:boolean;state:State;selected:string;onHover:(id:string)=>void;onActivate:(id:string)=>void;onPass:(id:string)=>void;reduced:boolean;impact?:Impact;effects?:ThreatEffect[];actors?:ActorEffect[];collateral?:Impact[]}){
 const [finished,setFinished]=useState<number[]>([]);useEffect(()=>setFinished(a=>a.filter(id=>effects.some(e=>e.id===id))),[effects]);
 const completeEffect=useCallback((id:number)=>setFinished(a=>a.includes(id)?a:[...a,id]),[]);
 const [goneDone,setGoneDone]=useState<Impact>();const [collateralDone,setCollateralDone]=useState<Impact[]>([]);useEffect(()=>setCollateralDone(a=>a.filter(c=>collateral.includes(c))),[collateral]);const [slashDone,setSlashDone]=useState<Impact>();
 const regionArt=artEnabled(state.rules)?Math.min(3,Math.floor(state.room/4)):undefined;const theme=arenaTheme(state);const colors=useMemo(()=>routePalette(state,arenaPalette(theme,regionArt!==undefined?regionalPalettes[regionArt]:undefined)),[theme,regionArt,state.rules,state.config?.mode,state.campaign?.visit.type]);const near=useMemo(()=>neighbors(state).map(c=>c.id),[state]);const playable=useMemo(()=>legal(state),[state]);const exposure=blastFootprint(state,state.ring.find(c=>c.id===selected));return <Canvas frameloop="demand" camera={{position:cameraPosition,fov:41,near:.1,far:60}} onCreated={({camera,gl})=>{camera.lookAt(...cameraTarget);gl.domElement.dataset.renderer='three-webgl';}} dpr={[1,1.5]} fallback={<p>3D unavailable. Use the encounter controls.</p>} aria-hidden="true">
 <FitCamera/><TurnRender turn={state.turn} theme={theme}/>{new URLSearchParams(window.location.search).has('renderDiagnostics')&&<DrawCallProbe turn={state.turn}/>}<RegionalBackdrop region={regionArt} theme={theme} quiet={state.rules>=19} fallback={colors?.fog??'#030507'}/><fog attach="fog" args={[colors?.fog??'#030507',10.5,21]}/><ambientLight intensity={1.1}/><directionalLight position={[2,7,7]} intensity={2.3} color={colors?.rim??"#ffd5a3"}/>
 <Dungeon room={state.region==="sanctuary"?1:state.region==="trial"?3:state.room} regionArt={regionArt} quiet={state.rules>=19} polished={state.rules>=20} theme={theme} paletteOverride={colors}/>
 {state.ring.map((c,i)=><CardMesh key={c.id} minimal={minimal} card={c} i={i} state={state} active={near.includes(c.id)&&playable.some(p=>p.id===c.id)} selected={selected===c.id} blastTarget={exposure?.targets.includes(c.id)} reduced={reduced} onHover={onHover} onActivate={onActivate} onPass={onPass} impact={impact} actor={actors.find(a=>a.id===c.id)}/>)}
 {!reduced&&impact?.removed&&goneDone!==impact&&<VanishingCard key={"gone-"+impact.turn} state={state} impact={impact} onDone={()=>setGoneDone(impact)}/>}
 {!reduced&&collateral.filter(c=>!collateralDone.includes(c)).map(c=><VanishingCard key={"collateral-"+c.turn+"-"+c.id} state={state} impact={c} onDone={()=>setCollateralDone(a=>a.includes(c)?a:[...a,c])}/>)}
 {!reduced&&impact?.action==="attack"&&(state.rules<20||impact.damage>0)&&slashDone!==impact&&<ImpactSlash key={"hit-"+impact.turn} modern={state.rules>=20} impact={impact} onDone={()=>setSlashDone(impact)}/>}
 {!reduced&&state.rules>=20&&effects.filter(e=>!finished.includes(e.id)).map(e=><ThreatMotion key={e.id} effect={e} onDone={()=>completeEffect(e.id)}/>)}
 </Canvas>
});
