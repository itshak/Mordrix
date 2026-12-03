import {test,expect} from '@playwright/test';
import {start,legal,policy,transition,neighbors,rewardInfo,restore,type State,type Command} from '../../packages/engine/index.ts';

function reachable(kind:'poor'|'rich'|'pass'){
 for(let seed=0;seed<60;seed++){
  let s=start(seed,16);
  for(let i=0;i<200&&s.status==='playing';i++){
   const options=legal(s);
   if(kind==='pass'){
    const cmd=options.find(c=>c.action==='pass'&&s.ring.some(x=>x.id===c.id&&x.kind==='enemy'));
    if(cmd&&transition(s,cmd).rolls?.some(r=>r.kind==='stealth'&&r.chance>0&&r.chance<100))return {s,id:cmd.id,cmd};
   }else{
    const c=neighbors(s).find(c=>c.options&&rewardInfo(s,c).kind==='treasure'&&(kind==='poor'?s.souls<rewardInfo(s,c).opening:s.souls>=rewardInfo(s,c).opening));
    if(c)return {s,id:c.id,cmd:options.find(x=>x.id===c.id&&x.action==='reward-open')};
   }
   let cmd=policy(s);
   if(kind==='poor'&&i<8&&!s.reward){const pass=options.find(c=>c.action==='pass'&&c.id===s.ring[s.gap]?.id);if(pass)cmd=pass}
   s=transition(s,cmd).state;
  }
 }
 throw Error('No reachable fixture: '+kind);
}
async function setup(page:any,s:State){
 await page.addInitScript((raw:string)=>{if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',raw)},JSON.stringify(restore(JSON.stringify(s))));
 await page.goto('/?rules=16');
}
async function flat(page:any){
 await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
}
test('equipped light tooltip supports hover, focus, touch and viewport bounds without committing a turn',async({page},info)=>{
 await setup(page,start(42,16));
 const light=page.getByRole('button',{name:/^Light: Ember Lantern/}),tip=page.locator('[data-artifact-tooltip="emberlight"]');
 await expect(light).toBeVisible();
 if(info.project.name==='mobile')await light.tap();else await light.hover();
 await expect(tip).toBeVisible();await expect(tip).toContainText('Ember Lantern');await expect(tip).toContainText('Equipped');
 const box=await tip.boundingBox(),viewport=page.viewportSize()!;expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(viewport.width+1);expect(box!.y+box!.height).toBeLessThanOrEqual(viewport.height+1);
 await light.press('Escape');await expect(tip).toHaveCount(0);
 await page.getByRole('button',{name:/Settings/}).first().focus();await light.focus();await expect(tip).toBeVisible();
 await expect(light).toHaveAccessibleDescription(/common/i);
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 0');
});
test('adjacent locked treasure explains price and affordable chest opens exact offers',async({page})=>{
 const poor=reachable('poor');await setup(page,poor.s);await flat(page);
 await page.getByRole('button',{name:/^[←→] Relic Cache$/}).first().click();
 const c=poor.s.ring.find(c=>c.id===poor.id)!;const opening=rewardInfo(poor.s,c).opening;
 await expect(page.locator('.reward-inspection')).toContainText(opening+' souls to open');
 await expect(page.locator('.reward-reason')).toContainText('need '+(opening-poor.s.souls)+' more');
 await expect(page.getByRole('button',{name:/^Open reward/})).toHaveCount(0);
 const rich=reachable('rich');
 await page.evaluate(raw=>localStorage.setItem('mordrix-save-v16',raw),JSON.stringify(rich.s));
 await page.reload();
 await page.getByRole('button',{name:/^[←→] Relic Cache$/}).first().click();
 await page.getByRole('button',{name:/^Open reward/}).click();
 await expect(page.getByRole('dialog',{name:'Relic Treasure'}).locator('[data-offer]')).toHaveCount(2);
 const actual=await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!));
 expect(actual).toEqual(JSON.parse(JSON.stringify(transition(rich.s,rich.cmd!).state)));
});
test('committed stealth displays actual chance and roll result',async({page})=>{
 const {s,id,cmd}=reachable('pass');await setup(page,s);await flat(page);
 const i=neighbors(s).findIndex(c=>c.id===id);
 await page.locator('.neighbors button').nth(i).click();
 await page.getByRole('button',{name:/^pass /i}).click();
 const result=transition(s,cmd as Command),roll=result.rolls!.find(r=>r.kind==='stealth')!;
 const trace=page.locator('[data-roll-kind="stealth"]');await expect(trace).toContainText(roll.chance+'%');
 await expect(trace).toHaveAttribute('data-roll-success',String(roll.success));await expect(trace).toContainText('rolled '+roll.value.toFixed(1));
});
