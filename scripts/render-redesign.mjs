import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
await fs.mkdir('docs/screenshots/redesign',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1512,height:982}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const route of ['','competitors','opportunities','documents','news']){await page.goto('http://127.0.0.1:3000/'+route,{waitUntil:'networkidle',timeout:60000});await page.screenshot({path:`docs/screenshots/redesign/${route||'dashboard'}.png`,fullPage:true});console.log(route||'dashboard',(await page.locator('h1').innerText()),'cards',await page.locator('.document-card,.program-card,.intelligence-card').count());}
await page.goto('http://127.0.0.1:3000/competitors?company=genians',{waitUntil:'networkidle'});await page.getByRole('tab',{name:/^문서 /}).click();await page.screenshot({path:'docs/screenshots/redesign/company-documents.png',fullPage:true});
await page.setViewportSize({width:390,height:844});for(const route of ['','competitors','opportunities','documents']){await page.goto('http://127.0.0.1:3000/'+route,{waitUntil:'networkidle'});console.log('mobile',route,'overflow',await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await page.screenshot({path:`docs/screenshots/redesign/mobile-${route||'dashboard'}.png`,fullPage:true});}
console.log('ERRORS',errors);await browser.close();if(errors.length)process.exitCode=1;
