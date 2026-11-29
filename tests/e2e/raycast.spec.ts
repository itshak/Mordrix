import {test,expect,type Page} from '@playwright/test';
async function openSettings(page:Page){const toggle=page.getByRole('button',{name:'Settings',exact:false}).filter({hasNotText:'Close'});if(await page.locator('#game-settings').count()===0)await toggle.first().click()}

import * as THREE from 'three';
import {items} from '../../packages/content/index.ts';
import {start,transition,neighbors,simulate,policy} from '../../packages/engine/index.ts';
import {cameraFov,cardPosition,cameraPosition,cameraTarget} from '../../packages/presentation/Ring.tsx';
test('actual 3D card raycasts equip, attack and traverse without text action panel',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL raycast gate uses Chromium desktop and touch profiles');
 await page.goto('/?rules=6');await openSettings(page);await page.getByLabel('Reduced motion').check();
 await openSettings(page);await page.getByLabel('Run seed').fill('42');await openSettings(page);await page.getByRole('button',{name:'New run'}).click();
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 let s=start(42);
 async function hit(id:string,button:'left'|'right'='left'){
  const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');
  const camera=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
  const i=s.ring.findIndex(c=>c.id===id);const v=new THREE.Vector3(...cardPosition(i,s.gap,s.ring.length)).project(camera);
  const x=b.x+(v.x+1)*b.width/2,y=b.y+(1-v.y)*b.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(x,y);
  else{await page.mouse.move(b.x+5,b.y+5);await page.mouse.move(x,y);await expect(page.locator('.arena-preview b')).toContainText(s.ring[i].kind==='gear'?'Equip':s.ring[i].kind==='enemy'?'Attack':'Descend');await page.mouse.click(x,y,{button})}
 }
 let id=s.ring[0].id;await hit(id);s=transition(s,{id,action:'equip'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');await expect(page.locator('.event')).toContainText('Equipped');
 id=s.ring[0].id;await hit(id);s=transition(s,{id,action:'attack'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');await expect(page.locator('.event')).toContainText('Struck');await expect(page.locator('[data-outcome="damage"][data-kind="physical"]:not([data-target="player"])').first()).toBeVisible();
 await page.getByRole('button',{name:'Move right'}).click();s=transition(s,{id:neighbors(s).at(-1)!.id,action:'pass'}).state;await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 3');await expect(page.locator('.event')).toContainText('Passed');
 await page.getByRole('button',{name:'Move left'}).click();await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 4');
 if(info.project.name==='chromium'){await openSettings(page);await page.getByRole('button',{name:'New run'}).click();s=start(42);await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 0');await page.waitForTimeout(250);await hit(s.ring[0].id,'right');await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');await expect(page.locator('.event')).toContainText('Passed Grave Knife')}
});

test('full mouse-only victory through actual mesh interactions',async({page},info)=>{
 test.skip(info.project.name!=='chromium','Full 3D campaign on Chromium; separate touch raycast gate');
 test.setTimeout(180000);
 await page.goto('/?rules=6');await openSettings(page);await page.getByLabel('Reduced motion').check();await openSettings(page);await page.getByLabel('Run seed').fill('42');await openSettings(page);await page.getByRole('button',{name:'New run'}).click();
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 let s=start(42);expect(simulate(42).status).toBe('won');
 while(s.status==='playing'&&s.turn<60){
  const cmd=policy(s),near=neighbors(s);
  if(cmd.action==='pass'||cmd.action==='decline'){
   await page.getByRole('button',{name:near[0].id===cmd.id?'Move left':'Move right'}).click();
  }else{
   const b=await canvas.boundingBox();if(!b)throw Error('Missing canvas');
   const camera=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
   const i=s.ring.findIndex(c=>c.id===cmd.id);const v=new THREE.Vector3(...cardPosition(i,s.gap,s.ring.length)).project(camera);
   await page.mouse.move(b.x+5,b.y+5);
   await page.mouse.move(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);
   const verb=s.ring[i].shop?'Trade':s.ring[i].options?'Open cache':{attack:'Attack',equip:'Equip',take:'Collect',exit:'Descend',cast:'Cast',read:'Read',reroll:'Reroll','reward-open':'Open cache','reward-choose':'Equip','reward-reroll':'Reroll','reward-abandon':'Decline','stat-choose':'Choose'}[cmd.action];
   await expect(page.locator('.arena-preview b')).toContainText(verb);
   await page.mouse.click(b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2);
   if(cmd.item)await page.getByRole('button',{name:(s.ring[i].shop?'Buy ':'Choose ')+items.find(i=>i.id===cmd.item)!.name,exact:true}).click();
  }
  s=transition(s,cmd).state;
  await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+s.turn);
 }
 expect(s.status).toBe('won');await expect(page.getByRole('heading',{name:'ESCAPED'})).toBeVisible();
});
