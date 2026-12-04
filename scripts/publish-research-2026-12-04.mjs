import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';

const base='http://127.0.0.1:3000';
const date='2026-12-04';
const root=`data/research/${date}`;
const sha=value=>createHash('sha256').update(value).digest('hex');
const canonical=value=>{
  const u=new URL(value);
  if(u.hostname==='www.seoulfintechlab.kr')u.hostname='seoulfintechlab.kr';
  u.hash='';
  for(const key of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(key))u.searchParams.delete(key);
  u.searchParams.sort();
  if(u.pathname!=='/')u.pathname=u.pathname.replace(/\/+$/,'');
  return u.href;
};
const state=async()=>{
  const r=await fetch(`${base}/api/workspace`,{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw new Error(`Workspace HTTP ${r.status}`);
  const value=await r.json();
  if(!value.actor?.local||value.actor.role!=='admin')throw new Error('Authorized loopback administrator required');
  return value.state;
};
const post=async payload=>{
  const r=await fetch(`${base}/api/workspace`,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw new Error(`Workspace mutation HTTP ${r.status}: ${(await r.text()).slice(0,500)}`);
  await r.arrayBuffer();
};
const records=JSON.parse(await fs.readFile(`${root}-verified-records.json`,'utf8'));
const body=await fs.readFile(`data/reports/${date}.md`,'utf8');
const before=JSON.parse(await fs.readFile(`data/research/workspace-${date}-before.json`,'utf8')).state;
const beforeUrls=new Set(before.records.map(r=>canonical(r.url)));
const keys=records.map(r=>canonical(r.url));
if(new Set(keys).size!==keys.length)throw new Error('Duplicate evidence URL in publication batch');
if(records.some(r=>(r.category==='news'||r.category==='opportunity')&&r.country!=='KR'))throw new Error('Domestic scope violated');
if(body.length<6000||body.includes('{{')||!body.includes('인증서 12시간'))throw new Error('Analysis content validation failed');

const documents=[
  {file:`${root}-kfe-tender.pdf`,name:'KFE2026-129-1_제로트러스트_입찰공고_20261130.pdf',classification:'Application',publisher:'한국핵융합에너지연구원 / 나라장터',sourceGroup:'institution',url:records[0].url,expectedPages:29,rawSha256:'2ad58fa55df2964f43b876fcda34c7320a7ad43e4cc1e2b3230348310d41bb28'},
  {file:`${root}-ssenstone-report.pdf`,name:'SSenStone_OTAC_Surrey_Technical_Report_20210715.pdf',classification:'White Paper',publisher:'University of Surrey / 센스톤 공개 자료',sourceGroup:'company',url:'https://www.ssenstone.com/hubfs/Surrey_university.pdf?hsLang=ko',expectedPages:42},
];
const outcomes=[];
for(const record of records){
  if(!process.argv.includes('--publish-only'))await post({action:'research-register',...record});
  outcomes.push({title:record.title,url:record.url,existedBefore:beforeUrls.has(canonical(record.url))});
}
await fs.writeFile(`${root}-publication-checkpoint.json`,JSON.stringify({date,registeredAt:new Date().toISOString(),records:outcomes},null,2));

const live=await state();
const uploaded=[];
for(const doc of documents){
  const bytes=await fs.readFile(doc.file);
  if(!bytes.subarray(0,5).equals(Buffer.from('%PDF-'))||bytes.length>50_000_000)throw new Error('PDF signature or size rejected');
  const rawSha256=sha(bytes);
  if(doc.rawSha256&&doc.rawSha256!==rawSha256)throw new Error('Previously verified KFE original changed');
  // The existing document API stores a SHA-256 of the base64 representation.
  const apiMetadataHash=sha(bytes.toString('base64'));
  let stored=live.documents.find(d=>d.hash===apiMetadataHash);
  const duplicate=Boolean(stored);
  if(!stored){
    const form=new FormData();
    for(const key of ['classification','publisher','sourceGroup'])form.set(key,doc[key]);
    form.set('visibility','team');form.set('originUrl',doc.url);form.set('originObservedAt',date);
    form.set('file',new Blob([bytes],{type:'application/pdf'}),doc.name);
    const r=await fetch(`${base}/api/documents`,{method:'POST',headers:{Origin:base},body:form,signal:AbortSignal.timeout(120000)});
    if(!r.ok)throw new Error(`Original PDF upload HTTP ${r.status}: ${(await r.text()).slice(0,500)}`);
    stored=await r.json();
  }
  if(!stored.id)throw new Error('Stored document ID missing');
  const readback=await fetch(`${base}/api/documents?id=${stored.id}&inline=1`,{signal:AbortSignal.timeout(30000)});
  if(!readback.ok||sha(Buffer.from(await readback.arrayBuffer()))!==rawSha256)throw new Error('Stored PDF bytes differ from verified original');
  uploaded.push({id:stored.id,name:doc.name,originUrl:doc.url,rawSha256,apiMetadataHash,bytes:bytes.length,expectedPages:doc.expectedPages,duplicate});
}

const current=await state();
const found=records.map(r=>current.records.filter(x=>canonical(x.url)===canonical(r.url)));
if(found.some(r=>r.length!==1))throw new Error('Evidence persistence or canonical deduplication failed');
const recordIds=[...new Set(found.map(r=>r[0].id))];
const protectedFields=['saved','stage','owner','notes','participation'];
for(const record of before.records){
  const now=current.records.find(r=>r.id===record.id);
  if(!now)throw new Error('Existing research disappeared');
  for(const key of protectedFields)if(JSON.stringify(record[key])!==JSON.stringify(now[key]))throw new Error(`User workflow field changed: ${key}`);
}
const identical=current.reports.find(r=>r.date===date&&r.status==='reviewed'&&sha(r.body)===sha(body)&&recordIds.every(id=>r.recordIds.includes(id)));
if(!identical)await post({action:'report-publish',date,title:'2026.12.04 사업·경쟁 환경 분석 · KDB 모집·KFE 입찰·공고 마감 정정',body,recordIds});

const after=await state();
const report=after.reports.find(r=>r.date===date);
if(!report||report.status!=='reviewed'||sha(report.body)!==sha(body))throw new Error('Report readback does not match analysis file');
if(!recordIds.every(id=>report.recordIds.includes(id)&&after.records.some(r=>r.id===id)))throw new Error('Actual evidence record IDs not persisted');
if(after.companies.length!==before.companies.length)throw new Error('Unregistered candidates changed company totals');
for(const doc of uploaded){
  const stored=after.documents.find(d=>d.id===doc.id);
  if(stored?.hash!==doc.apiMetadataHash)throw new Error('Document metadata mismatch');
  doc.extractionStatus=stored.extractionStatus;
  doc.localUrl=`${base}/api/documents?id=${doc.id}&inline=1`;
}
const result={date,finishedAt:new Date().toISOString(),reportId:report.id,reportVersion:report.version,reportStatus:report.status,
  bodySha256:sha(body),evidenceRecordIds:recordIds,records:outcomes,
  newVerifiedUrls:outcomes.filter(r=>!r.existedBefore).length,existingUrlsRefreshed:outcomes.filter(r=>r.existedBefore).length,
  documents:uploaded,newDocumentCount:uploaded.filter(d=>!before.documents.some(old=>old.id===d.id)).length,registeredCompanies:after.companies.length,allPriorWorkflowFieldsPreserved:true,
  totals:{records:after.records.length,documents:after.documents.length,complete:after.documents.filter(d=>d.extractionStatus==='complete').length,failed:after.documents.filter(d=>d.extractionStatus==='failed').length},
  service:{lastSchedulerAt:after.lastSchedulerAt,sourceCount:after.sources.length},
  checks:{reportReadback:'passed',evidenceIds:'passed',scope:'passed',canonicalDeduplication:'passed',originalPdfHashes:'passed',userWorkflowFields:'passed',companyCandidateSeparation:'passed'}};
await fs.writeFile(`${root}-publication.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify({date,version:report.version,newUrls:result.newVerifiedUrls,refreshed:result.existingUrlsRefreshed,documents:uploaded.map(d=>({id:d.id,extraction:d.extractionStatus})),checks:result.checks},null,2));
