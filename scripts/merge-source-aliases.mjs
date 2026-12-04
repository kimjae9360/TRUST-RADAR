// One-time source alias consolidation. Original snapshots and workflow are retained.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs/promises';
const db=new DatabaseSync('data/radar.sqlite');
db.exec('PRAGMA busy_timeout=5000; BEGIN IMMEDIATE');
try{
 const row=db.prepare('SELECT payload,revision FROM workspace WHERE id=1').get();
 const state=JSON.parse(row.payload);const groups=new Map();const remap=new Map();
 for(const r of state.records){const u=new URL(r.url);if(!['www.seoulfintechlab.kr','seoulfintechlab.kr'].includes(u.hostname))continue;u.hostname='seoulfintechlab.kr';u.searchParams.sort();const key=u.toString();const group=groups.get(key)??[];group.push(r);groups.set(key,group);}
 let merged=0;
 for(const[url,group]of groups){group.sort((a,b)=>Number(b.sourceId==='manual-research')-Number(a.sourceId==='manual-research')||Number(b.saved)-Number(a.saved));const primary=group[0];primary.url=url;for(const other of group.slice(1)){primary.sourceIds=[...new Set([...(primary.sourceIds??[primary.sourceId]),...(other.sourceIds??[other.sourceId])])];primary.versions=[...new Map([...primary.versions,...other.versions].map(v=>[v.hash,v])).values()].sort((a,b)=>a.observedAt.localeCompare(b.observedAt));primary.saved||=other.saved;if(primary.stage==='inbox'&&other.stage!=='inbox')primary.stage=other.stage;if(other.notes&&!primary.notes)primary.notes=other.notes;remap.set(other.id,primary.id);merged++;}}
 if(merged){await fs.mkdir('data/backups',{recursive:true});await fs.writeFile('data/backups/before-source-alias-merge-'+Date.now()+'.json',row.payload);state.records=state.records.filter(r=>!remap.has(r.id));for(const r of state.reports)r.recordIds=[...new Set(r.recordIds.map(id=>remap.get(id)??id))];for(const n of state.notifications)if(n.recordId)n.recordId=remap.get(n.recordId)??n.recordId;state.audit.unshift({id:crypto.randomUUID(),action:'source-alias-consolidation',actor:'local-admin',at:new Date().toISOString(),detail:`${merged} duplicate source records consolidated; source snapshots preserved`});db.prepare('UPDATE workspace SET payload=?,revision=? WHERE id=1 AND revision=?').run(JSON.stringify(state),row.revision+1,row.revision);}
 db.exec('COMMIT');console.log('Consolidated duplicate source aliases:',merged);
}catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
