import {test,expect} from '@playwright/test';
import {dungeonPolicy,start,policy,transition,artifactActions,bookCharge} from '../../packages/engine/index.ts';
test('new healing book displays its own effect, uses free action and shows correct charge',async({page})=>{
 let s=start(12,19);
 for(let i=0;i<60&&!artifactActions(s).some(c=>c.action==='cast'&&s.gear.spellbook==='mending-pages');i++)s=transition(s,policy(s)).state;
 expect(s.gear.spellbook).toBe('mending-pages');
 const cmd=artifactActions(s).find(c=>c.action==='cast')!,expected=transition(s,cmd).state;
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=19');
 await expect(page.getByText('ARSENAL RULES 19',{exact:true})).toBeVisible();
 const book=page.getByRole('button',{name:/^Spellbook: Mending Pages/});await expect(book).toBeVisible();await book.focus();
 await expect(page.locator('[data-artifact-tooltip="mending-pages"]')).toContainText('Heal 4 HP and cleanse poison');
 await expect(page.locator('[data-artifact-tooltip="mending-pages"]')).toContainText('4 attacks');
 await book.click();
 const dialog=page.getByRole('dialog',{name:'Choose spell target'});await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:/Cast Mending Pages/}).click();
 await expect(dialog).toHaveCount(0);
 await expect(book).toContainText('Charge 0/'+bookCharge(expected));
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});

test('rules 29 spell readiness and blast warning agree with the resolved free action',async({page},info)=>{
 let s=start(2,29);for(let i=0;i<23;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=artifactActions(s).find(c=>c.action==='cast'&&c.target==='v2-0')!,expected=transition(s,cmd).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v29',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=29');
 const book=page.getByRole('button',{name:/^Spellbook: Tome of Embers/});await expect(book).toHaveClass(/artifact-ready/);
 await expect(book.locator('[data-filled=true]')).toHaveCount(3);
 await book.click();
 const dialog=page.getByRole('dialog',{name:'Choose spell target'});
 const target=dialog.locator('button').filter({has:page.locator('[data-self-damage="5"]')});
 await expect(target).toBeVisible();await page.screenshot({path:info.outputPath('spell-blast-warning.png')});
 await target.click();await expect(book.locator('[data-filled=true]')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v29')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});
