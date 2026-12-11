import unittest
from cloud_sync import chunks,cloud_snapshot,changed_rows,digest,Budget,LIMIT_DAY,LIMIT_MONTH,SYNC_EVERY,DB_DAY,DB_MONTH
class CloudSyncTests(unittest.TestCase):
 def test_budget_stops_uploads_before_the_host_limit(self):
  now=100*86400
  today=Budget([[now-10,LIMIT_DAY-5]],now);today.spend(5)
  self.assertRaises(RuntimeError,today.spend,1)
  month=Budget([[now-86400*d,LIMIT_MONTH//20] for d in range(2,22)],now)
  self.assertRaises(RuntimeError,month.spend,1)
  self.assertEqual(Budget([[now-31*86400,LIMIT_MONTH]],now).total(),0)
 def test_the_settings_stay_inside_the_database_quota(self):
  # A 6 MB copy read once per sync must stay under half of the free 5 GB.
  self.assertLessEqual(30*86400/SYNC_EVERY*6_000_000,2_500_000_000)
  self.assertLess(DB_MONTH,5_000_000_000)
  reads=Budget([],0,DB_DAY,DB_MONTH,'Database read');reads.spend(DB_DAY)
  self.assertRaisesRegex(RuntimeError,'Database read',reads.spend,1)
 def test_long_histories_are_trimmed_for_the_web_copy(self):
  versions=[{'hash':str(i),'summary':'x'*900} for i in range(12)]
  cut=cloud_snapshot({'records':[{'id':'r','versions':versions}],'documents':[]})['records'][0]['versions']
  self.assertEqual([v['hash'] for v in cut],['0','8','9','10','11'])
  self.assertEqual(len(cut[0]['summary']),300)
 def test_only_new_or_edited_rows_are_sent(self):
  old={'id':'a','title':'x','lastSeenAt':'1'};seen={'a':digest(old)}
  self.assertEqual(changed_rows([{**old,'lastSeenAt':'2'}],seen),[])
  edited={**old,'title':'y'};new={'id':'b'}
  self.assertEqual(changed_rows([edited,new],seen),[edited,new])
 def test_chunks_obey_server_row_and_byte_limits(self):
  rows=[{'id':str(i),'title':'금융 보안'} for i in range(1001)]
  batches=list(chunks(rows))
  self.assertEqual([len(b) for b in batches],[400,400,201])
  self.assertEqual(sum(map(len,batches)),len(rows))
 def test_snapshot_preserves_local_original(self):
  original={'records':[{'id':'r','versions':[{'snapshot':{'text':'long'},'summary':'source'}]}],'documents':[{'id':'d','hash':'h','kind':'pdf','storagePath':'local.pdf','text':'x'*30000+'\x00'}]}
  cloud=cloud_snapshot(original)
  self.assertEqual(len(cloud['documents'][0]['text']),3000)
  self.assertEqual(original['documents'][0]['storagePath'],'local.pdf')
  self.assertNotIn('snapshot',cloud['records'][0]['versions'][0])
  self.assertNotIn('\x00',str(cloud))
