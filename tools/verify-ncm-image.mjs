import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'..'),animated=readFileSync(resolve(root,'assets/profile.svg')),still=readFileSync(resolve(root,'assets/profile-static.svg'));
const server=createServer((req,res)=>{if(req.url==='/hero.svg'||req.url==='/still.svg'){res.setHeader('Content-Type','image/svg+xml');res.end(req.url==='/hero.svg'?animated:still);}else{res.setHeader('Content-Type','text/html');res.end('<picture><source media="(prefers-reduced-motion: reduce)" srcset="/still.svg"><img width="800" src="/hero.svg"></picture>');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{for(const mode of ['no-preference','reduce']){const page=await browser.newPage({viewport:{width:900,height:500},reducedMotion:mode});await page.goto('http://127.0.0.1:'+server.address().port);const img=page.locator('img');await img.evaluate(i=>i.decode());if(await img.evaluate(i=>i.naturalWidth)!==1100)throw Error('Unexpected image dimensions');const a=await img.screenshot();await page.waitForTimeout(1700);const b=await img.screenshot();if(a.equals(b)!==(mode==='reduce'))throw Error('Image playback failed: '+mode);await page.close();}console.log('Native SVG animation and reduced-motion fallback verified in Chromium image context.');}
finally{await browser.close();await new Promise(r=>server.close(r));}
