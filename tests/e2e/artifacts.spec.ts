import {test,expect} from '@playwright/test';
import * as THREE from 'three';
import {cameraFov,cameraPosition,cameraTarget,cardPosition} from '../../packages/presentation/Ring.tsx';
import {start,neighbors,transition,artifactActions} from '../../packages/engine/index.ts';
test('relic cache chooses spellbook and casts from inventory',async({page},info)=>{
 test.skip(info.project.name!=='chromium','3D artifact workflow on desktop');
 await page.goto('/?rules=6');await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Reduced motion').check();await page.getByLabel('Run seed').fill('0');await page.getByRole('button',{name:'New run'}).click();
 let s=start(0);const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 async function hit(id:string){const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');const cam=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);cam.position.set(...cameraPosition);cam.lookAt(...cameraTarget);cam.updateMatrixWorld();const v=new THREE.Vector3(...cardPosition(s.ring.findIndex(c=>c.id===id),s.gap,s.ring.length)).project(cam);await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);await page.mouse.click(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2)}
 const exit=neighbors(s)[0];await hit(exit.id);s=transition(s,{id:exit.id,action:'exit'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
 await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;
 const cache=neighbors(s).find(c=>c.options)!;await hit(cache.id);await expect(page.getByRole('dialog',{name:'Relic Cache'})).toBeVisible();await expect(page.getByRole('button',{name:'Reroll · 4 souls'})).toBeDisabled();
 await page.getByRole('button',{name:'Choose Tome of Embers'}).click();s=transition(s,{id:cache.id,action:'equip',item:'tome'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 3');
 for(let i=0;i<8&&!artifactActions(s).some(c=>c.action==='cast');i++){await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;}
 await page.getByRole('button',{name:'Spellbook: Tome of Embers · Cast'}).click();await expect(page.locator('.event')).toContainText('Embers hit');await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+(s.turn+1));await expect(page.getByRole('button',{name:'Spellbook: Tome of Embers',exact:true})).toContainText('Recharge 3');
 await page.reload();await expect(page.getByRole('button',{name:'Spellbook: Tome of Embers',exact:true})).toContainText('Recharge 3');
});

test('merchant opens even without souls; prices and disabled purchases visible',async({page},info)=>{
 test.skip(info.project.name!=='chromium','3D merchant workflow on desktop');
 await page.goto('/?rules=6');await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Reduced motion').check();await page.getByLabel('Run seed').fill('42');await page.getByRole('button',{name:'New run'}).click();
 let s=start(42);const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 async function hit(id:string){const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');const cam=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);cam.position.set(...cameraPosition);cam.lookAt(...cameraTarget);cam.updateMatrixWorld();const v=new THREE.Vector3(...cardPosition(s.ring.findIndex(c=>c.id===id),s.gap,s.ring.length)).project(cam);await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);await page.mouse.click(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2)}
 for(let room=0;room<2;room++){const exit=neighbors(s)[0];await hit(exit.id);s=transition(s,{id:exit.id,action:'exit'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn)}
 for(let i=0;i<6&&!neighbors(s).some(c=>c.shop);i++){await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn)}
 const shop=neighbors(s).find(c=>c.shop)!;await hit(shop.id);
 const dialog=page.getByRole('dialog',{name:'Wandering Merchant'});await expect(dialog).toBeVisible();
 const buys=dialog.getByRole('button',{name:/^Buy /});await expect(buys).toHaveCount(3);for(const button of await buys.all()){await expect(button).toBeDisabled();await expect(button).toContainText('souls')}
 await dialog.getByRole('button',{name:'Return to ring'}).click();await expect(dialog).not.toBeVisible();await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn);
});

test('mouse-only sanctuary blessing and trial entry persist after reload',async({page},info)=>{
 test.skip(info.project.name!=='chromium','3D branch workflow on desktop');
 await page.goto('/?rules=6');await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Reduced motion').check();await page.getByLabel('Run seed').fill('42');await page.getByRole('button',{name:'New run'}).click();
 let s=start(42);const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 async function hit(id:string,action:'take'|'exit'){const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');const cam=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);cam.position.set(...cameraPosition);cam.lookAt(...cameraTarget);cam.updateMatrixWorld();const v=new THREE.Vector3(...cardPosition(s.ring.findIndex(c=>c.id===id),s.gap,s.ring.length)).project(cam);await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);await page.mouse.click(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);s=transition(s,{id,action}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn)}
 async function left(){await page.getByRole('button',{name:'Move left'}).click();s=transition(s,{id:neighbors(s)[0].id,action:'pass'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn)}
 await left();await hit(neighbors(s).find(c=>c.ref==='sanctuary')!.id,'exit');
 await expect(page.locator('.arena-hint')).toContainText('The Silent Sanctuary');
 await hit(neighbors(s).at(-1)!.id,'take');await hit(neighbors(s).find(c=>c.kind==='shrine')!.id,'take');
 await expect(page.locator('.event')).toContainText('Permanent blessing');await expect(page.locator('.stat-0 strong')).toHaveText('5');
 await left();await hit(neighbors(s).find(c=>c.ref==='trial')!.id,'exit');
 await expect(page.locator('.arena-hint')).toContainText('The Thorn Crucible');
 await page.reload();await expect(page.locator('.arena-hint')).toContainText('The Thorn Crucible');await expect(page.locator('.stat-0 strong')).toHaveText('5');
});
