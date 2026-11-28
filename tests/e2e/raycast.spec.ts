import {test,expect} from '@playwright/test';
import * as THREE from 'three';
import {start,transition,neighbors} from '../../packages/engine/index.ts';
import {cameraFov,cardPosition} from '../../packages/presentation/Ring.tsx';
test('actual 3D card raycasts equip, attack and traverse without text action panel',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL raycast gate uses Chromium desktop and touch profiles');
 await page.goto('/');await page.getByLabel('Reduced motion').check();
 await page.getByLabel('Run seed').fill('42');await page.getByRole('button',{name:'New run'}).click();
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 let s=start(42);
 async function hit(id:string,button:'left'|'right'='left'){
  const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');
  const camera=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);camera.position.set(0,12,12);camera.lookAt(0,1,0);camera.updateMatrixWorld();
  const i=s.ring.findIndex(c=>c.id===id);const v=new THREE.Vector3(...cardPosition(i,s.gap,s.ring.length)).project(camera);
  const x=b.x+(v.x+1)*b.width/2,y=b.y+(1-v.y)*b.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(x,y);
  else{await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(x,y);await expect(page.locator('.arena-preview b')).toContainText(s.ring[i].kind==='gear'?'Equip':s.ring[i].kind==='enemy'?'Attack':'Descend');await page.mouse.click(x,y,{button})}
 }
 let id=s.ring[0].id;await hit(id);s=transition(s,{id,action:'equip'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');await expect(page.locator('.event')).toContainText('Equipped');
 id=s.ring[0].id;await hit(id);s=transition(s,{id,action:'attack'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');await expect(page.locator('.event')).toContainText('Struck');
 await page.getByRole('button',{name:'Move right'}).click();s=transition(s,{id:neighbors(s).at(-1)!.id,action:'pass'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 3');await expect(page.locator('.event')).toContainText('Passed');
 await page.getByRole('button',{name:'Move left'}).click();await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 4');
 if(info.project.name==='chromium'){await page.getByRole('button',{name:'New run'}).click();s=start(42);await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 0');await page.waitForTimeout(250);await hit(s.ring[0].id,'right');await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');await expect(page.locator('.event')).toContainText('Passed Grave Knife')}
});
