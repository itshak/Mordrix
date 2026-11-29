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
