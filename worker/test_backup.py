import sqlite3, tempfile, unittest
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path
from backup import daily_backup

class BackupTest(unittest.TestCase):
    def test_one_a_day_and_only_the_newest_are_kept(self):
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            with closing(sqlite3.connect(data / 'radar.sqlite')) as db:
                db.execute('create table t(x)')
                db.execute('insert into t values (1)')
                db.commit()
            (data / 'backups').mkdir()
            (data / 'backups' / 'before-merge.json').write_text('keep me')
            days = [date(2026, 12, 1) + timedelta(days=i) for i in range(16)]
            for day in days:
                copy = daily_backup(data, day)
            self.assertIsNone(daily_backup(data, days[-1]))
            with closing(sqlite3.connect(copy)) as db:
                self.assertEqual(db.execute('select x from t').fetchone(), (1,))
            self.assertEqual(len(list((data / 'backups').glob('daily-*.sqlite'))), 14)
            self.assertTrue((data / 'backups' / 'before-merge.json').exists())

if __name__ == '__main__':
    unittest.main()
