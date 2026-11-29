import {test,expect} from '@playwright/test';
import {start,branchPolicy,transition,legal,label} from '../../packages/engine/index.ts';
test('campaign detour and return retain core depth and saved identities',async({page})=>{
 let s=start(42,13);
 for(let i=0;i<80;i++){
  const cmd=branchPolicy(s);if(cmd.action==='exit'&&s.ring.find(c=>c.id===cmd.id)?.ref==='rest')break;
  s=transition(s,cmd).state;
 }
 const enter=branchPolicy(s);expect(enter.action).toBe('exit');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v13'))localStorage.setItem('mordrix-save-v13',raw)},JSON.stringify(s));
 await page.goto('/?rules=13');await expect(page.getByText('V0.17 CAMPAIGN',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 const select=async(id:string)=>{const c=s.ring.find(x=>x.id===id)!;await page.getByRole('button',{name:new RegExp('^[←→] '+label(c)+'$')}).first().click()};
 await select(enter.id);
 await page.getByRole('button',{name:/^exit Safe/}).click();
 s=transition(s,enter).state;
 await expect(page.locator('.campaign-location')).toContainText('Depth 1 of 16 · Visit 2 · Quiet Hearth');
 await page.reload();
 await expect(page.locator('.campaign-location')).toContainText('Depth 1 of 16 · Visit 2 · Quiet Hearth');
 await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 const leave=legal(s).find(c=>c.action==='exit')!;
 await select(leave.id);await page.getByRole('button',{name:/^exit Continue campaign/}).click();
 s=transition(s,leave).state;
 await expect(page.locator('.campaign-location')).toContainText('Depth 1 of 16 · Visit 3 · Ashen Threshold');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v13')!))).toEqual(JSON.parse(JSON.stringify(s)));
});
