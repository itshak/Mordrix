// A committed game state is immutable. Share exact, RNG-free projections
// between HUD, inspection, rewards and accessible controls without retaining old runs.
import {preview,type State,type Command,type Preview} from '../engine/index.ts';
const projections=new WeakMap<State,Map<string,Preview>>();
export function cachedPreview(s:State,c:Command):Preview{
 let cache=projections.get(s);if(!cache){cache=new Map();projections.set(s,cache)}
 const key=JSON.stringify(c);const prior=cache.get(key);if(prior)return prior;
 const next=preview(s,c);cache.set(key,next);return next;
}
