"""Mirror owner-authorized local material to the connected Supabase through a signed server endpoint."""
import copy
import gzip
import json
import os
from pathlib import Path
import sqlite3
import logging
import hashlib
import time
import httpx

def chunks(rows, limit=2_400_000):
    batch=[]
    size=0
    for row in rows:
        n=len(json.dumps(row,ensure_ascii=False).encode('utf-8'))
        if n>limit: raise ValueError('A sync record exceeds the request limit')
        if batch and (size+n>limit or len(batch)>=400):
            yield batch;batch=[];size=0
        batch.append(row);size+=n
    if batch: yield batch

def cloud_snapshot(state):
    # PostgreSQL jsonb rejects NUL characters sometimes returned by PDF parsers.
    def clean(value):
        if isinstance(value,str):return value.replace('\x00','').encode('utf-8',errors='replace').decode('utf-8')
        if isinstance(value,list):return [clean(item) for item in value]
        if isinstance(value,dict):return {key:clean(item) for key,item in value.items()}
        return value
    state=clean(copy.deepcopy(state))
    state['audit']=[];state['irAiRuns']=[]
    state['logs']=state.get('logs',[])[:100]
    state['notifications']=state.get('notifications',[])[:200]
    for record in state['records']:
        # The first version (when it was found) and the latest four are what the web copy shows.
        versions=record.get('versions',[]);versions=versions[:1]+versions[1:][-4:]
        record['versions']=[{k:v for k,v in version.items() if k!='snapshot'} for version in versions]
        for version in record['versions']:version['summary']=version.get('summary','')[:300]
    for doc in state['documents']:
        doc['text']=doc.get('text','')[:3000]  # The page shows 500; the rest only serves search.
        doc['storagePath']=f"sync/{doc['id']}/{doc['hash']}.{doc['kind']}"
    return state

SYNC_EVERY=10800  # Hosting and database both meter traffic; three hours is fresh enough for the web copy.
FULL_EVERY=86400  # A daily full copy repairs anything the digests missed.

LIMIT_DAY=60_000_000      # Normal use is a few MB a day. The host allows 10 GB in 30 days,
LIMIT_MONTH=1_000_000_000 # shared with people reading the site, so uploads stop far below it.
# The database allows 5 GB out in 30 days. The server reads its copy about once per sync.
DB_DAY=150_000_000
DB_MONTH=2_000_000_000

class Budget:
    """Bytes used in the last 30 days, as [time, bytes] pairs kept in the tracker file."""
    def __init__(self,log,now,day=LIMIT_DAY,month=LIMIT_MONTH,name='Upload'):
        self.now=now;self.log=[[at,n] for at,n in log if now-at<30*86400]
        self.day=day;self.month=month;self.name=name
    def total(self,days=30):
        return sum(n for at,n in self.log if self.now-at<days*86400)
    def spend(self,size):
        if self.total(1)+size>self.day or self.total()+size>self.month:
            raise RuntimeError(f'{self.name} budget reached ({self.total(1)/1e6:.0f} MB today, {self.total()/1e6:.0f} MB in 30 days); the web copy is not updated until it frees up')
        self.log.append([self.now,size])

def digest(row):
    # lastSeenAt moves on every collection and alone is not worth re-sending a row.
    body={k:v for k,v in row.items() if k!='lastSeenAt'}
    return hashlib.sha1(json.dumps(body,ensure_ascii=False,sort_keys=True).encode('utf-8')).hexdigest()

def changed_rows(rows,seen):
    return [row for row in rows if seen.get(row['id'])!=digest(row)]

def sync_cloud():
    remote=os.environ.get('RADAR_SYNC_URL','').rstrip('/')
    if not remote:return
    if remote!='https://trust-radar-gamma.vercel.app':raise ValueError('Unapproved sync destination')
    root=Path(__file__).resolve().parent.parent
    tracker=root/'data/cloud-sync.json'
    previous=json.loads(tracker.read_text(encoding='utf-8')) if tracker.exists() else {}
    now=time.time()
    if now-previous.get('sentAt',0)<SYNC_EVERY:return
    # Recorded before sending, so a failing host is not retried every five minutes.
    tracker.write_text(json.dumps({**previous,'sentAt':now}),encoding='utf-8')
    with sqlite3.connect(root/'data/radar.sqlite') as db:
        payload,revision=db.execute('select payload,revision from workspace where id=1').fetchone()
    original=json.loads(payload)
    # Older local uploads hashed base64 text. Cloud file verification uses raw bytes.
    for doc in original['documents']:
        if doc.get('originUrl'):continue
        file=(root/'data/uploads'/doc['storagePath']).resolve()
        if file.is_relative_to((root/'data/uploads').resolve()) and file.is_file():
            doc['hash']=hashlib.sha256(file.read_bytes()).hexdigest()
    state=cloud_snapshot(original)
    full=now-previous.get('fullAt',0)>=FULL_EVERY
    seen={} if full else previous.get('rows',{})
    sent={}
    budget=Budget(previous.get('usage',[]),now)
    reads=Budget(previous.get('dbReads',[]),now,DB_DAY,DB_MONTH,'Database read')
    reads.spend(len(json.dumps(state,ensure_ascii=False).encode('utf-8')))
    def record_usage():
        current=json.loads(tracker.read_text(encoding='utf-8'))
        tracker.write_text(json.dumps({**current,'usage':budget.log,'dbReads':reads.log}),encoding='utf-8')
    record_usage()
    with httpx.Client(base_url=remote,headers={'Authorization':'Bearer '+os.environ['CRON_SECRET']},timeout=120,follow_redirects=False) as client:
        client.headers['Origin']=remote
        def send(body):
            # The hosted database sometimes times out on one write; the merge is safe to repeat.
            packed=gzip.compress(json.dumps(body,ensure_ascii=False).encode('utf-8'))
            for attempt in range(3):
                budget.spend(len(packed));record_usage()
                response=client.post('/api/worker/sync',content=packed,headers={'Content-Type':'application/gzip'})
                if response.status_code!=503 or attempt==2:break
                time.sleep(10*(attempt+1))
            if response.status_code>=400:logging.error('Cloud sync %s: HTTP %s %s',body['part'],response.status_code,response.text[:200])
            response.raise_for_status();return response.json()
        base={k:v for k,v in state.items() if k not in ['records','documents','revision','audit','irAiRuns']}
        send({'part':'base','state':base})
        for key in ['records','documents']:
            changed=changed_rows(state[key],seen.get(key,{}))
            sent[key]=len(changed)
            for batch in chunks(changed):send({'part':key,'rows':batch})
        uploaded=set(previous.get('files',[]))
        for doc in original['documents']:
            if doc.get('originUrl') or doc['hash'] in uploaded:continue
            path=(root/'data/uploads'/doc['storagePath']).resolve()
            if not path.is_relative_to((root/'data/uploads').resolve()):raise ValueError('Invalid document path')
            if not path.exists() or path.stat().st_size>3_800_000:
                logging.warning('Cloud file skipped (missing or >3.8MB): %s',doc['id']);continue
            budget.spend(path.stat().st_size);record_usage()
            with path.open('rb') as file:
                response=client.post('/api/worker/sync',data={'id':doc['id']},files={'file':(doc['name'],file,'application/octet-stream')})
                response.raise_for_status()
            uploaded.add(doc['hash'])
        result=send({'part':'complete','localRevision':revision})
    rows={key:{row['id']:digest(row) for row in state[key]} for key in ['records','documents']}
    tracker.write_text(json.dumps({'revision':revision,'files':sorted(uploaded),'publishedAt':result['publishedAt'],'sentAt':now,'fullAt':now if full else previous.get('fullAt',0),'rows':rows,'usage':budget.log,'dbReads':reads.log}),encoding='utf-8')
    logging.info('Cloud data sync complete: sent %s of %s records, %s of %s documents; uploaded %.1f MB, database about %.0f MB in 30 days',sent['records'],len(state['records']),sent['documents'],len(state['documents']),budget.total()/1e6,reads.total()/1e6)
