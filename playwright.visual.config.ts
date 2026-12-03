import {defineConfig,devices} from '@playwright/test';
const args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
export default defineConfig({
 testDir:'tests/visual',timeout:90000,retries:0,workers:1,
 outputDir:'reports/visual-test-results',reporter:[['list'],['json',{outputFile:'reports/visual-results.json'}]],
 use:{baseURL:'http://127.0.0.1:4182',serviceWorkers:'block',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'npm run preview -- --port 4182 --strictPort',url:'http://127.0.0.1:4182',reuseExistingServer:false},
 projects:[
 {name:'desktop',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900},launchOptions:{args}}},
 {name:'phone',use:{...devices['Pixel 7'],launchOptions:{args}}},
 {name:'compact',use:{...devices['Desktop Chrome'],viewport:{width:360,height:640},deviceScaleFactor:1,launchOptions:{args}}}
 ]
});
