import {test,expect} from '@playwright/test';
import * as THREE from 'three';
import {cameraFov,cameraPosition,cameraTarget,cardPosition} from '../../packages/presentation/Ring.tsx';
import {start,neighbors,transition} from '../../packages/engine/index.ts';
test('relic cache chooses spellbook and casts from inventory',async({page},info)=>{
 test.skip(info.project.name!=='chromium','3D artifact workflow on desktop');
 await page.goto('/');await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Reduced motion').check();await page.getByLabel('Run seed').fill('0');await page.getByRole('button',{name:'New run'}).click();
 let s=start(0);const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 async function hit(id:string){const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');const cam=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);cam.position.set(...cameraPosition);cam.lookAt(...cameraTarget);cam.updateMatrixWorld();const v=new THREE.Vector3(...cardPosition(s.ring.findIndex(c=>c.id===id),s.gap,s.ring.length)).project(cam);await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);await page.mouse.click(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2)}
 const exit=neighbors(s)[0];await hit(exit.id);s=transition(s,{id:exit.id,action:'exit'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
 await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;
 const cache=neighbors(s).find(c=>c.options)!;await hit(cache.id);await expect(page.getByRole('dialog',{name:'Relic Cache'})).toBeVisible();await expect(page.getByRole('button',{name:'Reroll · 4 souls'})).toBeDisabled();
 await page.getByRole('button',{name:'Choose Tome of Embers'}).click();s=transition(s,{id:cache.id,action:'equip',item:'tome'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 3');
 await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;
 await page.getByRole('button',{name:'Spellbook: Tome of Embers · Cast'}).click();await expect(page.locator('.event')).toContainText('Embers hit');await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 5');await expect(page.getByRole('button',{name:'Spellbook: Tome of Embers',exact:true})).toContainText('Recharge 3');
 await page.reload();await expect(page.getByRole('button',{name:'Spellbook: Tome of Embers',exact:true})).toContainText('Recharge 3');
});
