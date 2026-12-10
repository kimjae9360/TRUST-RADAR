"""Mirror owner-authorized local material to the connected Supabase through a signed server endpoint."""
import copy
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
    state['logs']=state.get('logs',[])[:300]
    state['notifications']=state.get('notifications',[])[:200]
    for record in state['records']:
        record['versions']=[{k:v for k,v in version.items() if k!='snapshot'} for version in record.get('versions',[])[-20:]]
        for version in record['versions']:version['summary']=version.get('summary','')[:1000]
    for doc in state['documents']:
        doc['text']=doc.get('text','')[:20000]
        doc['storagePath']=f"sync/{doc['id']}/{doc['hash']}.{doc['kind']}"
    return state

def sync_cloud():
    remote=os.environ.get('RADAR_SYNC_URL','').rstrip('/')
    if not remote:return
    if remote!='https://trust-radar-i4lb.vercel.app':raise ValueError('Unapproved sync destination')
    root=Path(__file__).resolve().parent.parent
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
    tracker=root/'data/cloud-sync.json'
    previous=json.loads(tracker.read_text(encoding='utf-8')) if tracker.exists() else {}
    with httpx.Client(base_url=remote,headers={'Authorization':'Bearer '+os.environ['CRON_SECRET']},timeout=120,follow_redirects=False) as client:
        client.headers['Origin']=remote
        def send(body):
            # The hosted database sometimes times out on one write; the merge is safe to repeat.
            for attempt in range(3):
                response=client.post('/api/worker/sync',json=body)
                if response.status_code!=503 or attempt==2:break
                time.sleep(10*(attempt+1))
            if response.status_code>=400:logging.error('Cloud sync %s: HTTP %s %s',body['part'],response.status_code,response.text[:200])
            response.raise_for_status();return response.json()
        base={k:v for k,v in state.items() if k not in ['records','documents','revision','audit','irAiRuns']}
        send({'part':'base','state':base})
        for key in ['records','documents']:
            for batch in chunks(state[key]):send({'part':key,'rows':batch})
        uploaded=set(previous.get('files',[]))
        for doc in original['documents']:
            if doc.get('originUrl') or doc['hash'] in uploaded:continue
            path=(root/'data/uploads'/doc['storagePath']).resolve()
            if not path.is_relative_to((root/'data/uploads').resolve()):raise ValueError('Invalid document path')
            if not path.exists() or path.stat().st_size>3_800_000:
                logging.warning('Cloud file skipped (missing or >3.8MB): %s',doc['id']);continue
            with path.open('rb') as file:
                response=client.post('/api/worker/sync',data={'id':doc['id']},files={'file':(doc['name'],file,'application/octet-stream')})
                response.raise_for_status()
            uploaded.add(doc['hash'])
        result=send({'part':'complete','localRevision':revision})
    tracker.write_text(json.dumps({'revision':revision,'files':sorted(uploaded),'publishedAt':result['publishedAt']}),encoding='utf-8')
    logging.info('Cloud data sync complete: %s records, %s documents',len(state['records']),len(state['documents']))
