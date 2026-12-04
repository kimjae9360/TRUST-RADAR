import unittest
from cloud_sync import chunks,cloud_snapshot
class CloudSyncTests(unittest.TestCase):
 def test_chunks_obey_server_row_and_byte_limits(self):
  rows=[{'id':str(i),'title':'금융 보안'} for i in range(1001)]
  batches=list(chunks(rows))
  self.assertEqual([len(b) for b in batches],[400,400,201])
  self.assertEqual(sum(map(len,batches)),len(rows))
 def test_snapshot_preserves_local_original(self):
  original={'records':[{'id':'r','versions':[{'snapshot':{'text':'long'},'summary':'source'}]}],'documents':[{'id':'d','hash':'h','kind':'pdf','storagePath':'local.pdf','text':'x'*30000+'\x00'}]}
  cloud=cloud_snapshot(original)
  self.assertEqual(len(cloud['documents'][0]['text']),20000)
  self.assertEqual(original['documents'][0]['storagePath'],'local.pdf')
  self.assertNotIn('snapshot',cloud['records'][0]['versions'][0])
  self.assertNotIn('\x00',str(cloud))
