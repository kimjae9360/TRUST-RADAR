// Prepared import, not executed during the approval-review usage limit.
// Uses the existing authorized local API; does not fetch or mirror external files.
import fs from 'node:fs/promises';
const file='data/research/innoplan-2026-12-01.json';
const batch=JSON.parse(await fs.readFile(file,'utf8'));
const base='http://127.0.0.1:3000';
const response=await fetch(base+'/api/workspace');
if(!response.ok)throw new Error('Workspace must be running and authorized');
const {state,actor}=await response.json();
if(!actor?.local||actor.role!=='admin')throw new Error('Local administrator required');
async function action(value){const r=await fetch(base+'/api/workspace',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(value)});if(!r.ok)throw new Error(await r.text());}
for(const d of batch.documentLinks){if(!state.companies.some(c=>c.id===d.companyId))throw new Error('Company not registered: '+d.companyId);await action({action:'public-document-link',companyId:d.companyId,title:d.title,url:d.url});}
for(const r of batch.records)await action({action:'research-register',...r});
batch.importStatus='imported';batch.importedAt=new Date().toISOString();
await fs.writeFile(file,JSON.stringify(batch,null,2));
console.log('Imported public links and research summaries:',batch.documentLinks.length,batch.records.length);
