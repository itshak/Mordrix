import {start,policy,legal,neighbors,rewardInfo,transition,type State,type Command} from '../../packages/engine/index.ts';
export function reachableReward(kind:'treasure'|'shop',rules:7|8=7):{state:State;command:Command}{
 let state=start(0,rules);
 for(let i=0;i<80&&state.status==='playing';i++){
  const opts=legal(state);
  const command=opts.find(c=>c.action==='reward-open'&&rewardInfo(state,state.ring.find(x=>x.id===c.id)!).kind===kind);
  if(command)return {state,command};
  let next=policy(state);
  if(kind==='treasure'&&state.room===1&&next.action==='exit')next=opts.find(x=>x.action==='pass'&&x.id===neighbors(state).at(-1)?.id)??next;
  state=transition(state,next).state;
 }
 throw Error('Reward fixture not reachable');
}
