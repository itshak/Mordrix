import {test,expect} from '@playwright/test';
import {start,enemyIntents,policy,transition,legal,label} from '../../packages/engine/index.ts';
import {intentText} from '../../packages/engine/encounters.ts';
test('v11 autonomous intent is accessible and updates only on committed turns',async({page},info)=>{
 const initial=start(42,11);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?rules=11');
 await expect(page.getByText('V0.15 PREVIEW',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();
 await page.getByRole('button',{name:'Close settings'}).click();
 const intent=enemyIntents(initial)[0];
 expect(intent).toBeDefined();
 const card=initial.ring.find(c=>c.id===intent.source)!;
 const encounter=page.locator('.ringlist button').filter({hasText:label(card)});
 await expect(encounter).toContainText(intentText(intent));
 await encounter.click();
 await expect(page.locator('[data-intent="'+card.id+'"]')).toContainText(intentText(intent));
 const opening=policy(initial),opened=transition(initial,opening).state;
 const source=initial.ring.find(c=>c.id===opening.id)!;
 await page.getByRole('button',{name:new RegExp('^[←→] '+label(source)+'$')}).first().click();
 await page.getByRole('button',{name:/^Open reward/}).click();
 const dialog=page.getByRole('dialog',{name:'Stray Relic'});
 await expect(dialog).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v11')!))).toEqual(JSON.parse(JSON.stringify(opened)));
 const choice=legal(opened).find(c=>c.action==='reward-choose')!,expected=transition(opened,choice).state;
 const offer=dialog.locator('[data-offer]');
 if(info.project.name==='mobile'||info.project.name==='mobile-webkit')await offer.tap();else await offer.click();
 await expect(dialog).toHaveCount(0);
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v11')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 for(const i of enemyIntents(expected)){
  const c=expected.ring.find(x=>x.id===i.source)!;
  await expect(page.locator('.ringlist button').filter({hasText:label(c)})).toContainText(intentText(i));
 }
});

import * as THREE from 'three';
import {cameraFov,cardPosition,cameraPosition,cameraTarget} from '../../packages/presentation/Ring.tsx';
test('v12 actual mesh interactions remain aligned after a summoned encounter',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Actual WebGL raycast desktop and touch');
 let state=start(3668339987,12);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v12'))localStorage.setItem('mordrix-save-v12',raw)},JSON.stringify(state));
 await page.goto('/?rules=12&renderDiagnostics=1');
 await expect(page.getByText('V0.16 PREVIEW',{exact:true})).toBeVisible();
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 const hit=async(id:string)=>{
  await expect(canvas).toHaveAttribute('data-rendered-turn',String(state.turn));
  const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');
  const camera=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
  const index=state.ring.findIndex(c=>c.id===id),p=new THREE.Vector3(...cardPosition(index,state.gap,state.ring.length)).project(camera);
  const x=b.x+(p.x+1)*b.width/2,y=b.y+(1-p.y)*b.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
 };
 const open=policy(state);await hit(open.id);state=transition(state,open).state;
 const reward=page.getByRole('dialog',{name:'Stray Relic'});await expect(reward).toBeVisible();
 const choice=legal(state).find(c=>c.action==='reward-choose')!;
 await reward.locator('[data-offer]').click();const result=transition(state,choice);
 expect(result.outcomes.some(e=>e.type==='spawn')).toBe(true);state=result.state;
 await expect(reward).toHaveCount(0);await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');await expect(page.locator('.event')).toContainText('spawns Grave Husk');
 const altar=legal(state).find(c=>c.action==='stat-choose'&&c.item==='attack')!;
 await hit(altar.id);const dialog=page.getByRole('dialog',{name:'Altar of Growth'});await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:/^Choose attack/}).click();state=transition(state,altar).state;
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v12')!))).toEqual(JSON.parse(JSON.stringify(state)));
 await page.reload();await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');
});
