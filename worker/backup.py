"""One compact copy of the local database per day; the newest 14 are kept."""
import sqlite3
from contextlib import closing
from datetime import date
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'

def daily_backup(data: Path = DATA, today: date | None = None, keep: int = 14):
    source = data / 'radar.sqlite'
    target = data / 'backups' / f'daily-{(today or date.today()):%Y-%m-%d}.sqlite'
    if not source.exists() or target.exists():
        return None
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_suffix('.tmp')
    temp.unlink(missing_ok=True)
    with closing(sqlite3.connect(source)) as db:
        db.execute('VACUUM INTO ?', (str(temp),))
    temp.replace(target)
    for old in sorted(target.parent.glob('daily-*.sqlite'))[:-keep]:
        old.unlink()
    return target
