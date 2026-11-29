import {test,expect} from '@playwright/test';
import * as THREE from 'three';
import {cameraFov,cameraPosition,cameraTarget,cardPosition} from '../../packages/presentation/Ring.tsx';
test('game, inventory and health fit viewport; settings stay in view',async({page},info)=>{
 await page.goto('/?rules=6');
 for(const viewport of [{width:1440,height:900},{width:1280,height:720},{width:1024,height:768},{width:390,height:844},{width:844,height:390},{width:360,height:640}]){
  await page.setViewportSize(viewport);
  await expect.poll(()=>page.evaluate(()=>Math.abs(document.querySelector(".game-toolbar")!.getBoundingClientRect().width-innerWidth))).toBeLessThanOrEqual(1);
  const result=await page.evaluate(()=>{const selectors=['.game-toolbar','.arena','.hud','.inventory-bar','.move.left','.move.right','.arena-preview'];return {width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,boxes:selectors.map(selector=>{const b=document.querySelector(selector)!.getBoundingClientRect();return {selector,x:b.x,y:b.y,right:b.right,bottom:b.bottom,height:b.height}})}});
  expect(result.scrollW).toBeLessThanOrEqual(result.width+1);expect(result.scrollH).toBeLessThanOrEqual(result.height+1);
  for(const box of result.boxes){expect(box.x,box.selector).toBeGreaterThanOrEqual(-1);expect(box.y,box.selector).toBeGreaterThanOrEqual(-1);expect(box.right,box.selector).toBeLessThanOrEqual(result.width+1);expect(box.bottom,box.selector).toBeLessThanOrEqual(result.height+1);expect(box.height,box.selector).toBeGreaterThan(0)}
  const canvas=page.locator('canvas[data-renderer="three-webgl"]');
  if(await canvas.count()){
   await expect.poll(()=>page.evaluate(()=>{const a=document.querySelector('.canvas-stage')!.getBoundingClientRect(),b=document.querySelector('.canvas-stage canvas')!.getBoundingClientRect();return Math.max(Math.abs(a.width-b.width),Math.abs(a.height-b.height))})).toBeLessThanOrEqual(1);
   const b=await canvas.boundingBox();if(!b)throw Error('Canvas unavailable');
   const camera=new THREE.PerspectiveCamera(cameraFov(b.width/b.height),b.width/b.height,.1,60);camera.position.set(...cameraPosition);camera.lookAt(...cameraTarget);camera.updateMatrixWorld();
   const cardBounds=[0,6].map(i=>{const origin=cardPosition(i,0,7);const points=[];for(const x of [-1.95*.5*1.24,1.95*.5*1.24])for(const y of [-1.4*1.24,1.4*1.24])for(const z of [-.12,.12]){const v=new THREE.Vector3(x,y,z).applyEuler(new THREE.Euler(-.12,Math.sign(origin[0])*.04,0)).add(new THREE.Vector3(origin[0],origin[1]+.13,origin[2])).project(camera);points.push([b.x+(v.x+1)*b.width/2,b.y+(1-v.y)*b.height/2])}return {left:Math.max(b.x,Math.min(...points.map(x=>x[0]))),right:Math.min(b.x+b.width,Math.max(...points.map(x=>x[0]))),top:Math.max(b.y,Math.min(...points.map(x=>x[1]))),bottom:Math.min(b.y+b.height,Math.max(...points.map(x=>x[1])))}});
   for(const side of ['left','right']){const arrow=await page.getByRole('button',{name:'Move '+side}).boundingBox();if(!arrow)throw Error('Missing arrow');for(const c of cardBounds)expect(arrow.x<c.right&&arrow.x+arrow.width>c.left&&arrow.y<c.bottom&&arrow.y+arrow.height>c.top,'foreground card overlap '+side).toBe(false)}
  }
  await expect(page.getByRole('button',{name:'Spellbook: Empty'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Scroll: Empty'})).toBeVisible();
  await page.getByRole('button',{name:/Settings/}).first().click();await expect(page.getByLabel('Run seed')).toBeVisible();await page.getByRole('button',{name:'Close settings'}).click();await expect(page.locator('#game-settings')).toHaveCount(0);
 }
 if(info.project.name==='chromium'){await page.setViewportSize({width:1280,height:720});await page.getByRole('button',{name:'Fullscreen',exact:true}).click();await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(true);await page.getByRole('button',{name:'Exit fullscreen',exact:true}).click();await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(false)}
});
