import {test,expect} from '@playwright/test';
import {start,dungeonPolicy,simulate,transition} from '../../packages/engine/index.ts';
import {summarizeRun} from '../../packages/engine/run-summary.ts';
import {lethalReward} from '../fixtures/lethal-reward.ts';
test('victory summary shows final characteristics, all collected equipment, stats and new run',async({page})=>{
 const s=simulate(0,16),summary=summarizeRun(s);expect(s.status).toBe('won');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',raw)},JSON.stringify(s));
 await page.goto('/?rules=16');await expect(page.getByRole('heading',{name:'DAWN VICTORY'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Final characteristics'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Run statistics'})).toBeVisible();
 await expect(page.locator('.summary-equipment .summary-slot')).toHaveCount(15);
 await expect(page.locator('[data-collected-item]')).toHaveCount(summary.acquired.length);
 for(const a of summary.acquired)await expect(page.locator('[data-collected-item="'+a.id+'"]')).toHaveCount(1);
 await expect(page.locator('.summary-overview')).toContainText(String(summary.score));
 await expect(page.locator('.summary-collection')).toContainText('No longer equipped');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 await page.reload();await expect(page.locator('[data-collected-item]')).toHaveCount(summary.acquired.length);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-player-v1')!).records.length)).toBe(1);
 await page.getByRole('button',{name:'Retry seed',exact:true}).click();
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 0');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!).seed)).toBe(s.seed);
});
test('defeat summary identifies lethal relic and opens settings without losing results',async({page})=>{
 const f=lethalReward(),s=transition(f.state,f.command).state;
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',raw)},JSON.stringify(s));
 await page.goto('/?rules=16');await expect(page.getByRole('heading',{name:'YOU FELL'})).toBeVisible();
 await expect(page.locator('.summary-header')).toContainText('Equipment: Bloodsteel');
 await expect(page.locator('.health-stat strong')).toContainText('0 / 13');
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByRole('button',{name:'Close settings'}).click();
 await expect(page.getByRole('heading',{name:'YOU FELL'})).toBeVisible();
 await page.getByRole('button',{name:'New run',exact:true}).click();
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 0');
});

for(const reduced of [false,true])test('current defeat ceremony saves immediately and offers statistics or retry: reduced='+reduced,async({page},info)=>{
 let s=start(2,30);for(let i=0;i<358;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),expected=transition(s,cmd).state;
 expect(expected.status).toBe('lost');
 await page.addInitScript(({raw,reduced})=>{if(!localStorage.getItem('mordrix-save-v30'))localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced}))},{raw:JSON.stringify(s),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await page.goto('/');
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^attack/i}).first().click();
 const ceremony=page.locator('.defeat-moment');await expect(ceremony).toBeVisible();
 await expect(ceremony.getByRole('heading',{name:'YOU FELL'})).toBeFocused();
 await expect(page.locator('.run-summary')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 if(reduced)expect(await ceremony.locator('.defeat-content').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await page.screenshot({path:info.outputPath('defeat-ceremony.png'),animations:'disabled'});
 if(reduced){await ceremony.getByRole('button',{name:'Retry seed'}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!).turn)).toBe(0)}
 else{await ceremony.getByRole('button',{name:'View statistics'}).click();await expect(page.locator('.run-summary')).toBeVisible();await expect(page.locator('.summary-header')).toContainText('Colossal Fuse Moth');await page.reload();await expect(page.locator('.run-summary')).toBeVisible();await expect(page.locator('.defeat-moment')).toHaveCount(0)}
});

for(const ending of ['dawn','dusk'] as const)test('current '+ending+' victory ceremony preserves terminal save and statistics',async({page},info)=>{
 const reduced=ending==='dawn';
 let s=start(3,30);
 for(let i=0;i<800;i++){const r=transition(s,dungeonPolicy(s,false,ending));if(r.state.status==='won')break;s=r.state;}
 const cmd=dungeonPolicy(s,false,ending),expected=transition(s,cmd).state;
 expect(expected.status).toBe('won');expect(expected.campaign?.ending).toBe(ending);
 await page.addInitScript(({raw,reduced})=>{if(!localStorage.getItem('mordrix-save-v30'))localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced}))},{raw:JSON.stringify(s),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/');
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^exit/i}).first().click();
 const scene=page.locator('.victory-moment');
 await expect(scene.getByRole('heading',{name:ending.toUpperCase()+' VICTORY'})).toBeFocused();
 await expect(scene.getByRole('button',{name:'View statistics'})).toBeEnabled();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 if(reduced)expect(await scene.locator('.defeat-content').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await page.screenshot({path:info.outputPath(ending+'-victory-ceremony.png'),animations:'disabled'});
 await scene.getByRole('button',{name:'View statistics'}).click();
 await expect(page.locator('.run-summary')).toBeVisible();await page.reload();await expect(page.locator('.run-summary')).toBeVisible();
});
