import fs from 'node:fs/promises';
import { load } from 'cheerio';
import { companies } from '../src/lib/catalog.ts';
const results=[];
for(let i=0;i<companies.length;i+=4){
 await Promise.all(companies.slice(i,i+4).map(async c=>{
  try{
   const r=await fetch(c.url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('HTTP '+r.status);
   const $=load(await r.text());
   const description=($('meta[name="description"]').attr('content')||$('meta[property="og:description"]').attr('content')||'').replace(/\s+/g,' ').trim().slice(0,600);
   const products=[...new Map($('a[href]').map((_,a)=>{const title=$(a).text().replace(/\s+/g,' ').trim();try{const url=new URL($(a).attr('href'),r.url).toString();return title.length<65&&/ZTNA|Zero Trust|제로트러스트|Private Access|Genian NAC|Genian Insights|Device Trust|Passwordless|FortiSASE|Identity Security|Secure Access|SASE|Entra ID/i.test(title)&&new URL(url).hostname===new URL(c.url).hostname?{title,url}:null;}catch{return null}}).get().map(x=>[x.url,x])).values()].slice(0,6);
   results.push({companyId:c.id,url:r.url,checkedAt:new Date().toISOString(),description,products});
  }catch(e){results.push({companyId:c.id,url:c.url,checkedAt:new Date().toISOString(),description:'',products:[],error:e.message});}
 }));
}
await fs.writeFile('src/lib/company-references.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results.map(r=>({company:r.companyId,description:!!r.description,products:r.products.length,error:r.error})),null,2));
