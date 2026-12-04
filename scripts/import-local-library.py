"""Import existing public research archives and two current SY product documents locally.
No external AI or remote upload; original PDFs are retained unchanged.
"""
import sys,os,re,json,hashlib,time
from pathlib import Path
import httpx
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(__file__).resolve().parents[1]
ARCHIVE=Path('D:/SYINNOVATION/Trust Gateway/수집 자료')
base='http://127.0.0.1:3000'
lookup=[]
for manifest in ARCHIVE.rglob('*.md'):
 for line in manifest.read_text(encoding='utf-8-sig').splitlines():
  if not line.startswith('|'):continue
  cols=[c.strip() for c in line.strip('|').split('|')]
  urls=re.findall(r'https://[^\s<>|]+',line)
  if urls:lookup.append((cols,urls[0].rstrip('>;'),line))
aliases={'지니언스':'genians','Genians':'genians','엠엘소프트':'엠엘소프트','안랩':'안랩','Zscaler':'zscaler','Cloudflare':'cloudflare','Netskope':'netskope','Okta':'okta','PaloAlto':'palo-alto-networks','Cisco':'cisco','Cisco_Duo':'cisco','Microsoft':'microsoft-entra','Fortinet':'fortinet'}
def classification(name,notes=''):
 s=(name+' '+notes).lower()
 if '회사소개' in s or 'company profile' in s:return 'Company Profile'
 if 'datasheet' in s or '데이터시트' in s or 'data-sheet' in s:return 'Datasheet'
 if 'white' in s or '백서' in s or 'nist' in s or 'guideline' in s or '가이드' in s:return 'White Paper'
 if '신청서' in s or '공고서' in s or '공모안내' in s:return 'Application'
 return 'Product Brochure'
report={'imported':[],'duplicates':[],'failed':[],'unmapped':[],'ownDocuments':[]}
with httpx.Client(base_url=base,headers={'Origin':base},timeout=120) as client:
 files=sorted([p for p in ARCHIVE.rglob('*') if p.suffix.lower() in ('.pdf','.hwpx')])
 own=[Path('D:/SYINNOVATION/사내문서/기술서/Trust_Gateway_제품기술서(AccessControl)_v1.0_KO.pdf'),Path('D:/SYINNOVATION/사내문서/브로슈어/Trust_Gateway_브로슈어_v7_261117.pptx')]
 for file in files+own:
  rel=file.relative_to(ARCHIVE) if file in files else None
  publisher=rel.parts[1] if rel and len(rel.parts)>2 else 'SYINNOVATION'
  matches=[(cols,url,line) for cols,url,line in lookup if any(c==file.name or c.endswith('/'+file.name) for c in cols)]
  match=matches[0] if matches else None
  fields={'classification':classification(file.name,match[2] if match else ''),'visibility':'team','publisher':publisher}
  company=aliases.get(publisher)
  if company:fields['companyId']=company
  if rel:
   fields['sourceGroup']='institution' if rel.parts[0]=='정부·표준' else 'company'
   if match:fields['originUrl']=match[1];fields['originObservedAt']='2026-11-16'
   else:report['unmapped'].append(str(rel))
  else:fields['companyId']='syinnovation';fields['classification']='White Paper' if '기술서' in str(file) else 'Product Brochure'
  try:
   with file.open('rb') as f:response=client.post('/api/documents',data=fields,files={'file':(file.name,f,'application/octet-stream')})
   response.raise_for_status();result=response.json();key='duplicates' if result.get('duplicate') else 'imported';report[key].append({'file':str(rel or file.name),'id':result.get('id'),'company':fields.get('companyId'),'source':fields.get('originUrl')})
   if not rel:report['ownDocuments'].append({'file':file.name,'id':result.get('id')})
   print(key,file.name,flush=True)
  except Exception as error:report['failed'].append({'file':str(rel or file.name),'error':str(error)});print('FAILED',file.name,str(error),flush=True)
ROOT.joinpath('data/library-import-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:len(v) for k,v in report.items()},ensure_ascii=False))
