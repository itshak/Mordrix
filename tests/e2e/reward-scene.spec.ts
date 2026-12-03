import {test,expect} from '@playwright/test';
import {dungeonPolicy,start,policy,transition,legal,stats} from '../../packages/engine/index.ts';
import {items} from '../../packages/content/index.ts';
const opened=transition(start(1,19),policy(start(1,19))).state;
test('illustrated choice scene: two large offers, corner stats, nonmutating replacement preview and commit',async({page},info)=>{
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(opened));
 await page.goto('/?rules=19');
 const dialog=page.getByRole('dialog',{name:'Free Relic Reward'}),offers=dialog.locator('[data-offer]');
 await expect(dialog).toBeVisible();await expect(offers).toHaveCount(2);
 await expect(dialog.locator('.scene-slot')).toHaveCount(15);
 await expect(dialog.locator('.current-relic')).toHaveCount(2);
 await expect(dialog.locator('.offer-illustration img')).toHaveCount(2);
 const first=offers.nth(0),second=offers.nth(1);
 await first.focus();await expect(dialog.locator('[data-preview-health]')).toContainText('17 / 17');
 await expect(dialog.locator('.replacement-slot')).toHaveCount(1);
 await second.focus();await expect(dialog.locator('[data-preview-health]')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(opened)));
 const boxes=await page.evaluate(()=>Array.from(document.querySelectorAll('.offer-card')).map(el=>{const r=el.getBoundingClientRect(),a=el.querySelector('.offer-illustration')!.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,artHeight:a.height,cardHeight:r.height}}));
 for(const b of boxes){expect(b.left).toBeGreaterThanOrEqual(0);expect(b.right).toBeLessThanOrEqual((page.viewportSize()?.width??1280)+1);expect(b.artHeight).toBeGreaterThanOrEqual(115);expect(b.artHeight/b.cardHeight).toBeGreaterThan(.35)}
 expect(await page.evaluate(()=>{const d=document.querySelector('.reward-scene')!;return d.scrollWidth<=d.clientWidth+1})).toBe(true);
 if((page.viewportSize()?.width??0)>=760){const footer=await dialog.locator('.scene-inventory').boundingBox();expect(footer!.y+footer!.height).toBeLessThanOrEqual(page.viewportSize()!.height+1)}
 await page.screenshot({path:info.outputPath('illustrated-reward.png')});
 await dialog.getByRole('button',{name:'Return to ring'}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole('button',{name:'Resume reward'}).click();await expect(offers).toHaveCount(2);
 const cmd=legal(opened).find(c=>c.action==='reward-choose'&&c.offer===opened.reward!.offers[1].id)!;
 await offers.nth(1).click();await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,cmd).state)));
});
test('illustrated reroll stays free of combat turns and redraws the exact new offers',async({page})=>{
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(opened));
 await page.goto('/?rules=19');const dialog=page.getByRole('dialog',{name:'Free Relic Reward'});
 const cmd=legal(opened).find(c=>c.action==='reward-reroll')!,expected=transition(opened,cmd).state;
 await dialog.getByRole('button',{name:/Reroll/}).click();
 for(const offer of expected.reward!.offers)await expect(dialog.locator('[data-offer="'+offer.id+'"]')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 await dialog.getByRole('button',{name:'Abandon reward'}).click();await expect(dialog).toHaveCount(0);
});
test('illustrated 3D ring uses artwork and retains accessible controls',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL on supported Chromium profiles');
 const s=start(1,19);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=19&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 await expect.poll(async()=>Number(await canvas.getAttribute('data-artwork-count')),{timeout:30000}).toBeGreaterThanOrEqual(s.ring.length);
 await page.screenshot({path:info.outputPath('illustrated-ring.png')});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();await expect(page.getByRole('heading',{name:'Choose your fate'})).toBeVisible();
});
test('stat upgrades use enlarged visual options from accessible controls',async({page})=>{
 let s=start(1,19);
 for(let n=0;n<300&&s.status==='playing'&&!legal(s).some(c=>c.action==='stat-choose');n++)s=transition(s,policy(s)).state;
 const choices=legal(s).filter(c=>c.action==='stat-choose'),cmd=choices[0];expect(choices.length).toBeGreaterThan(1);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=19');
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:/Choose blessing/}).click();
 const dialog=page.locator('.stat-choice-scene');await expect(dialog).toBeVisible();
 await expect(dialog.locator('.stat-choice-card')).toHaveCount(choices.filter(c=>c.id===cmd.id).length);
 await dialog.getByRole('button',{name:'Choose '+cmd.item,exact:true}).click();
 await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(transition(s,cmd).state)));
});
test('default opens current beta and enlarged inspection does not mutate a run',async({page})=>{
 const s=start(1,19),old=start(42,16);
 await page.addInitScript(({current,old})=>{if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',current);if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',old);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},{current:JSON.stringify(s),old:JSON.stringify(old)});
 await page.goto('/?rules=19');
 await expect(page.getByText('ARSENAL RULES 19',{exact:true})).toBeVisible();
 const idx=s.ring.findIndex(c=>c.kind==='enemy'),foe=s.ring[idx];
 await page.locator('.ringlist button').nth(idx).click();
 await page.getByRole('button',{name:'Inspect card',exact:true}).click();
 const dialog=page.locator('.inspect-scene');await expect(dialog).toBeVisible();
 await expect(dialog.locator('.inspect-health')).toContainText(String(foe.hp));
 await expect(dialog.locator('.inspect-corner .corner-stat')).toHaveCount(3);
 await expect(dialog.locator('.inspect-portrait img')).toBeVisible();
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(s)));
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!))).toEqual(JSON.parse(JSON.stringify(old)));
});


test('rules 29 shrine displays the real diminishing gain and commits the same upgrade',async({page},info)=>{
 let s=start(1,29);for(let i=0;i<173;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),expected=transition(s,cmd).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v29',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=29');
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:/Choose blessing/}).click();
 const dialog=page.locator('.stat-choice-scene'),attack=dialog.getByRole('button',{name:'Choose attack',exact:true});
 await expect(attack.locator('[aria-label="Attack +2"]')).toBeVisible();
 await expect(attack).toContainText('Diminishing gain');
 await page.screenshot({path:info.outputPath('diminishing-gain.png')});
 await attack.click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v29')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});


test('rules 30 legendary reward shows its unique effect and equips without changing the forecast',async({page},info)=>{
 let s=start(1,30);for(let i=0;i<328;i++)s=transition(s,dungeonPolicy(s)).state;
 const offer=s.reward?.offers.find(o=>o.item==='last-oath');expect(offer).toBeDefined();
 const cmd=legal(s).find(c=>c.action==='reward-choose'&&c.offer===offer!.id)!;
 const expected=transition(s,cmd).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/');
 const dialog=page.locator('.reward-scene'),card=dialog.locator('[data-offer="'+offer!.id+'"]');
 await expect(card.locator('.legendary-effect')).toBeVisible();
 await expect(card.locator('.legendary-effect')).toHaveAttribute('aria-label',/35% health.*3 additional soul damage/);
 await dialog.getByRole('button',{name:'Inspect Last Oath',exact:true}).click();
 const detail=page.locator('.relic-info-dialog');await expect(detail).toContainText('35% health');
 await detail.getByRole('button',{name:'Close relic details'}).click();
 await expect(card.locator('.offer-illustration img')).toBeVisible();
 await page.screenshot({path:info.outputPath('legendary-identity.png')});
 await card.click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});
