/** Pixel-space packing keeps large outcome labels close to their source.
 * Coordinates are normalized to the arena; boxes use the same dimensions as CSS.
 * No engine state, RNG, DOM reads or animation clocks enter this function.
 */
export type FeedbackAnchor={id:number;left:number;top:number;priority:number};
export type FeedbackPosition={left:number;top:number};
export function feedbackMetrics(width:number,height:number){
 const font=Math.max(24,Math.min(46,width*.047,height*.085));
 return {font,boxWidth:Math.max(54,font*2.15),boxHeight:font*1.72};
}
export function packFeedback(entries:readonly FeedbackAnchor[],width:number,height:number):Map<number,FeedbackPosition>{
 const positions=new Map<number,FeedbackPosition>();
 if(width<=0||height<=0)return positions;
 const {boxWidth,boxHeight}=feedbackMetrics(width,height);
 const half=boxWidth/2+4,margin=5,top=Math.max(margin,height*.09),bottom=Math.max(top,height*.84-boxHeight);
 const placed:{x:number;y:number}[]=[];
 const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
 for(const e of [...entries].sort((a,b)=>b.priority-a.priority||a.id-b.id)){
  const ax=clamp(e.left/100*width,half,Math.max(half,width-half)),ay=clamp(e.top/100*height,top,bottom);
  let best:{x:number;y:number;score:number}|undefined;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
   const x=clamp(ax+dx*(boxWidth+7),half,Math.max(half,width-half)),y=clamp(ay+dy*(boxHeight+8),top,bottom);
   const overlaps=placed.reduce((sum,p)=>sum+Math.max(0,boxWidth+6-Math.abs(x-p.x))*Math.max(0,boxHeight+5-Math.abs(y-p.y)),0);
   const score=overlaps*1000+(x-ax)**2+(y-ay)**2*1.3;
   if(!best||score<best.score)best={x,y,score};
  }
  if(best){placed.push(best);positions.set(e.id,{left:best.x/width*100,top:best.y/height*100})}
 }
 return positions;
}
export function playerHitLevel(loss:number,maxHp:number):'none'|'hit'|'heavy'{
 return loss<=0?'none':loss>=Math.max(4,maxHp*.25)?'heavy':'hit';
}
