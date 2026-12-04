"""Register a locally converted, unmodified brochure PDF as its preview."""
from pathlib import Path
import sqlite3,json,hashlib,uuid,shutil,datetime
root=Path(__file__).resolve().parent.parent
file=root/'data/previews/Trust_Gateway_브로슈어_v7_261117.pdf'
content=file.read_bytes()
assert content.startswith(b'%PDF-')
digest=hashlib.sha256(content).hexdigest()
with sqlite3.connect(root/'data/radar.sqlite') as db:
 db.execute('BEGIN IMMEDIATE')
 payload,revision=db.execute('select payload,revision from workspace where id=1').fetchone()
 state=json.loads(payload)
 source=next(d for d in state['documents'] if d['name']=='Trust_Gateway_브로슈어_v7_261117.pptx')
 preview=next((d for d in state['documents'] if d['hash']==digest),None)
 if preview is None:
  identifier=str(uuid.uuid4());filename=identifier+'.pdf'
  shutil.copyfile(file,root/'data/uploads'/filename)
  preview={'id':identifier,'name':file.name,'kind':'pdf','hash':digest,'size':len(content),'storagePath':filename,'classification':'PDF Preview','visibility':source['visibility'],'ownerId':source['ownerId'],'companyId':'syinnovation','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'version':1,'text':'','extractionStatus':'pending'}
  state['documents'].append(preview)
 source['previewDocumentId']=preview['id']
 state['revision']=revision+1
 db.execute('update workspace set payload=?,revision=? where id=1',(json.dumps(state,ensure_ascii=False),revision+1))
 print('Registered actual PDF preview:',len(content),'bytes')
