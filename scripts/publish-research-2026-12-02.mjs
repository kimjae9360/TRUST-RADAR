import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';

const base='http://127.0.0.1:3000';
const date='2026-12-02';
const file=`data/reports/${date}.md`;
const records=JSON.parse(await fs.readFile(`data/research/${date}-verified-records.json`,'utf8'));
const body=await fs.readFile(file,'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const urlKey=value=>{const u=new URL(value);u.hash='';u.hostname=u.hostname.replace(/^www\./,'');u.pathname=u.pathname.replace(/\/$/,'');u.searchParams.sort();return u.href.replace(/\/$/,'');};
const state=async()=>{
  const r=await fetch(base+'/api/workspace',{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw new Error(`Workspace ${r.status}`);
  const value=await r.json();
  if(!value.actor?.local||value.actor.role!=='admin')throw new Error('Authorized local administrator required');
  return value.state;
};
const live=await state();
const resume=process.argv.includes('--publish-only');
const before=resume?JSON.parse(await fs.readFile('data/research/workspace-2026-12-02-before.json','utf8')).state:live;
const beforeUrls=new Set(before.records.map(r=>urlKey(r.url)));
const beforeIBK=before.records.find(r=>r.url.includes('PBLN_000000000127358'));
const protectedFields=['saved','stage','notes','assignee','participationMode'];
const ibkState=Object.fromEntries(protectedFields.map(k=>[k,beforeIBK?.[k]]));
const outcomes=[];
for(const record of records){
  if(!resume){const r=await fetch(base+'/api/workspace',{
    method:'POST',headers:{Origin:base,'Content-Type':'application/json'},
    body:JSON.stringify({action:'research-register',...record}),signal:AbortSignal.timeout(60000),
  });
  if(!r.ok)throw new Error(`Register ${record.title}: ${r.status} ${await r.text()}`);
  await r.arrayBuffer();}
  outcomes.push({title:record.title,url:record.url,status:'registered',existedBefore:beforeUrls.has(urlKey(record.url))});
}

const pdf=await fs.readFile('data/research/2026-12-02-saesol-product-original.pdf');
if(!pdf.subarray(0,5).equals(Buffer.from('%PDF-')))throw new Error('Original PDF signature missing');
// The document API hashes the base64 representation, not the raw file bytes.
const storedHash=sha(pdf.toString('base64'));
const form=new FormData();
form.set('classification','Product Brochure');form.set('visibility','team');
form.set('publisher','새솔테크 · 확장 검토 후보');form.set('sourceGroup','company');
form.set('originUrl',records.find(r=>r.documents)?.documents[0].url);
form.set('originObservedAt',date);
form.set('file',new Blob([pdf],{type:'application/pdf'}),'새솔테크_S2X_ZeroLink_제품소개서.pdf');
let document=live.documents.find(d=>d.hash===storedHash);
if(document){document={...document,duplicate:true};}
else{
  const upload=await fetch(base+'/api/documents',{method:'POST',headers:{Origin:base},body:form,signal:AbortSignal.timeout(120000)});
  if(!upload.ok)throw new Error(`PDF upload ${upload.status}: ${await upload.text()}`);
  document=await upload.json();
}
if(!document.id)throw new Error('Stored document id missing');

const current=await state();
const found=records.map(r=>current.records.find(x=>urlKey(x.url)===urlKey(r.url)));
if(found.some(r=>!r))throw new Error('One or more research records did not persist');
const afterIBK=current.records.find(r=>r.url.includes('PBLN_000000000127358'));
for(const key of protectedFields){
  if(JSON.stringify(afterIBK?.[key])!==JSON.stringify(ibkState[key]))throw new Error(`IBK user field changed: ${key}`);
}
const recordIds=[...new Set(found.map(r=>r.id))];
const sameReport=current.reports.find(r=>r.date===date&&r.status==='reviewed'&&sha(r.body)===sha(body));
if(!sameReport){const publish=await fetch(base+'/api/workspace',{
  method:'POST',headers:{Origin:base,'Content-Type':'application/json'},
  body:JSON.stringify({action:'report-publish',date,title:'2026.12.02 사업·경쟁 환경 분석 · 금융권 협업 일정과 관리자 접근보안',body,recordIds}),
  signal:AbortSignal.timeout(60000),
});
if(!publish.ok)throw new Error(`Report publish ${publish.status}: ${await publish.text()}`);
await publish.arrayBuffer();}
const after=await state();
const report=after.reports.find(r=>r.date===date);
if(!report||report.status!=='reviewed'||sha(report.body)!==sha(body))throw new Error('Published analysis differs from saved file');
if(!recordIds.every(id=>report.recordIds.includes(id)&&after.records.some(r=>r.id===id)))throw new Error('Report evidence IDs not persisted');
const storedDoc=after.documents.find(d=>d.id===document.id);
if(!storedDoc||storedDoc.hash!==storedHash)throw new Error('Stored document metadata hash does not match API convention');
const originalReadback=await fetch(`${base}/api/documents?id=${document.id}&inline=1`,{signal:AbortSignal.timeout(30000)});
if(!originalReadback.ok||sha(Buffer.from(await originalReadback.arrayBuffer()))!==sha(pdf))throw new Error('Downloaded stored PDF differs from source original');
if(after.companies.length!==before.companies.length)throw new Error('Candidate must not change registered company count');
const log={date,finishedAt:new Date().toISOString(),reportId:report.id,reportVersion:report.version,
  reportStatus:report.status,bodySha256:sha(body),records:outcomes,evidenceRecordIds:recordIds,
  newVerifiedUrls:outcomes.filter(r=>!r.existedBefore).length,existingUrlsRefreshed:outcomes.filter(r=>r.existedBefore).length,
  document:{id:document.id,duplicate:Boolean(document.duplicate),rawFileSha256:sha(pdf),apiMetadataHash:storedHash,size:pdf.length,extractionStatus:storedDoc.extractionStatus,
    localUrl:`${base}/api/documents?id=${document.id}&inline=1`,originUrl:storedDoc.originUrl},
  registeredCompanies:after.companies.length,ibkUserStatePreserved:true,
  service:{lastSchedulerAt:after.lastSchedulerAt,sourceCount:after.sources.length},
  checks:{reportReadback:'passed',evidenceIds:'passed',pdfSignatureAndHash:'passed',companyCandidateSeparation:'passed',ibkUserFields:'passed'}};
await fs.writeFile(`data/research/${date}-publication.json`,JSON.stringify(log,null,2));
console.log(JSON.stringify({report:report.id,version:report.version,newUrls:log.newVerifiedUrls,refreshed:log.existingUrlsRefreshed,
  document:log.document.id,extraction:log.document.extractionStatus,checks:log.checks},null,2));
