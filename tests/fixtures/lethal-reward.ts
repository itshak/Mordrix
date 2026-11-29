import {start,legal,policy,transition,equipmentHealth,type State,type Command} from '../../packages/engine/index.ts';
import {items} from '../../packages/content/index.ts';
// A real reachable state, not a mutated save. Stable random policy seed.
export function lethalReward():{state:State;command:Command}{
 const seed=63;let s=start(seed,16,{difficulty:'harsh',light:'emberlight',mode:'campaign'});
 let rng=seed>>>0;const random=()=>((rng=(Math.imul(rng,1103515245)+12345)>>>0)/4294967296);
 for(let n=0;n<40&&s.status==='playing';n++){
  const opts=legal(s);
  const command=opts.find(c=>c.action==='reward-choose'&&equipmentHealth(s,items.find(i=>i.id===c.item)!).lethal);
  if(command)return {state:s,command};
  const filtered=opts.filter(c=>c.action!=='reward-abandon'&&c.action!=='decline');
  const cmd=random()<.6?policy(s):filtered[Math.floor(random()*filtered.length)]??policy(s);
  s=transition(s,cmd).state;
 }
 throw Error('Expected reachable lethal reward');
}
