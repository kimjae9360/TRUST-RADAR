"""Drain the local private parser queue; does not transmit documents to external AI."""
import sys,json,os
from pathlib import Path
import httpx
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'worker'))
from extract import extract_bounded
def main():
 sys.stdout.reconfigure(encoding='utf-8')
 env={}
 for line in (ROOT/'.env.local').read_text(encoding='utf-8-sig').splitlines():
  if '=' in line and not line.lstrip().startswith('#'):
   k,v=line.split('=',1);env[k]=v.strip().strip('"')
 secret=env.get('CRON_SECRET','')
 if len(secret)<32:raise SystemExit('Local worker credential is missing')
 done=0;failed=0
 with httpx.Client(base_url='http://127.0.0.1:3000',headers={'Authorization':'Bearer '+secret},timeout=120) as client:
  for _ in range(25):
   q=client.get('/api/worker/documents');q.raise_for_status();jobs=q.json()['documents']
   if not jobs:break
   for doc in jobs:
    try:
     raw=client.get('/api/worker/documents',params={'id':doc['id']});raw.raise_for_status()
     text=extract_bounded(raw.content,doc['kind'])
     # Page markers alone are not searchable PDF content.
     import re
     if len(re.sub(r'\[page \d+\]|\s','',text))<20:raise ValueError('No searchable text; scanned document needs OCR')
     result=client.post('/api/worker/documents',json={'id':doc['id'],'text':text});result.raise_for_status();done+=1
     print('EXTRACTED',doc['name'],len(text),flush=True)
    except Exception as error:
     failed+=1;client.post('/api/worker/documents',json={'id':doc['id'],'error':str(error)[:1000]}).raise_for_status();print('EXTRACTION FAILED',doc['name'],str(error)[:100],flush=True)
 (ROOT/'data/library-extraction-report.json').write_text(json.dumps({'completed':done,'failed':failed}),encoding='utf-8')
 print('RESULT',done,failed)
if __name__=='__main__':main()
