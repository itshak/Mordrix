import {start,policy,transition,legal,artifactActions,type State} from '../../packages/engine/index.ts';
export function reachableBuild(kind:'altar'|'spell'):State{
 let state=start(0,9);
 for(let i=0;i<80&&state.status==='playing';i++){
  if(kind==='altar'&&legal(state).some(c=>c.action==='stat-choose'))return state;
  if(kind==='spell'&&artifactActions(state).some(c=>c.action==='cast'))return state;
  state=transition(state,policy(state)).state;
 }
 throw Error('Build fixture not reachable: '+kind);
}
