import {test,expect} from '@playwright/test';
test('game, inventory and health fit viewport; settings stay in view',async({page},info)=>{
 await page.goto('/');
 for(const viewport of [{width:1440,height:900},{width:1280,height:720},{width:390,height:844},{width:844,height:390},{width:360,height:640}]){
  await page.setViewportSize(viewport);
  await expect.poll(()=>page.evaluate(()=>Math.abs(document.querySelector(".game-toolbar")!.getBoundingClientRect().width-innerWidth))).toBeLessThanOrEqual(1);
  const result=await page.evaluate(()=>{const selectors=['.game-toolbar','.arena','.hud','.inventory-bar','.move.left','.move.right','.arena-preview'];return {width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,boxes:selectors.map(selector=>{const b=document.querySelector(selector)!.getBoundingClientRect();return {selector,x:b.x,y:b.y,right:b.right,bottom:b.bottom,height:b.height}})}});
  expect(result.scrollW).toBeLessThanOrEqual(result.width+1);expect(result.scrollH).toBeLessThanOrEqual(result.height+1);
  for(const box of result.boxes){expect(box.x,box.selector).toBeGreaterThanOrEqual(-1);expect(box.y,box.selector).toBeGreaterThanOrEqual(-1);expect(box.right,box.selector).toBeLessThanOrEqual(result.width+1);expect(box.bottom,box.selector).toBeLessThanOrEqual(result.height+1);expect(box.height,box.selector).toBeGreaterThan(0)}
  await expect.poll(()=>page.evaluate(()=>{const c=document.querySelector('.arena canvas');if(!c)return false;const b=c.getBoundingClientRect();return ['.move.left','.move.right'].some(q=>{const a=document.querySelector(q)!.getBoundingClientRect();return a.top<b.bottom-1&&a.bottom>b.top&&a.left<b.right&&a.right>b.left})})).toBe(false);
  await page.getByRole('button',{name:/Settings/}).first().click();await expect(page.getByLabel('Run seed')).toBeVisible();await page.getByRole('button',{name:'Close settings'}).click();await expect(page.locator('#game-settings')).toHaveCount(0);
 }
 if(info.project.name==='chromium'){await page.setViewportSize({width:1280,height:720});await page.getByRole('button',{name:'Fullscreen',exact:true}).click();await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(true);await page.getByRole('button',{name:'Exit fullscreen',exact:true}).click();await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(false)}
});
