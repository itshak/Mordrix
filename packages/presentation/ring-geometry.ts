import type {Card} from '../engine/index.ts';
import type {ActorCue,BurstKind} from './motion-design.ts';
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
export function cameraFov(aspect:number){return Math.max(41,360*Math.atan(.49/aspect)/Math.PI)}
/** Project the pre-action card position onto the same camera as the ring. */
export function impactScreenPosition(position:[number,number,number],width:number,height:number,arenaHeight:number,stack=0){
 const aspect=Math.max(1,width)/Math.max(1,height);
 // Camera is centred on x=0; rotate the world-space point into the
 // camera's right/up/forward basis, then apply perspective projection.
 const dy=cameraPosition[1]-cameraTarget[1],dz=cameraPosition[2]-cameraTarget[2],length=Math.hypot(dy,dz);
 const y=position[1]+.38-cameraPosition[1],z=position[2]-cameraPosition[2];
 const depth=-(y*dy+z*dz)/length,up=(y*dz-z*dy)/length;
 const f=1/Math.tan(cameraFov(aspect)*Math.PI/360);
 const point={x:position[0]*f/(depth*aspect),y:up*f/depth};
 const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
 return {left:clamp((point.x+1)*50,10,90),top:clamp((1-point.y)*50*height/Math.max(1,arenaHeight)+stack*7,12,72)};
}
export function rearLift(angle:number){return 1.35*Math.pow(Math.max(0,(Math.cos(.31)-Math.cos(angle))/2),1.2)}
export function cardPosition(i:number,gap:number,count:number,elevated=false):[number,number,number]{const a=ringAngle(i,gap,count);return [Math.sin(a)*radius,1.5+(elevated?rearLift(a):0),Math.cos(a)*radius]}
export type ActorEffect=ActorCue&{sequence:number};
export type ThreatEffect={id:number;delay?:number;kind:BurstKind;from:[number,number,number];to:[number,number,number]};
export type Impact={id:string;action:string;damage:number;hpDelta:number;turn:number;delay?:number;removed?:Card;from:[number,number,number]};
