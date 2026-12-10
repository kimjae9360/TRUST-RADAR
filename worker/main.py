"""TRUST RADAR scheduler and private parser worker. Run on a trusted, isolated host."""
import argparse
import json
import logging
import os
import time
import sys
from urllib.parse import urlparse
import httpx
from extract import extract_bounded
from cloud_sync import sync_cloud
from backup import daily_backup

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

def run_cycle(base: str, secret: str):
    with httpx.Client(base_url=base, headers={'Authorization': f'Bearer {secret}'}, timeout=180, follow_redirects=False) as client:
        response = client.get('/api/cron')
        response.raise_for_status()
        logging.info('Collection: %s', json.dumps(response.json(), ensure_ascii=False))
        pending = client.get('/api/worker/documents')
        pending.raise_for_status()
        for doc in pending.json()['documents']:
            try:
                raw = client.get('/api/worker/documents', params={'id': doc['id']})
                raw.raise_for_status()
                slides = extract_bounded(raw.content, 'pptx-slides') if doc['kind'] == 'pptx' else None
                text = '\n\n'.join(s['title'] + '\n' + s['body'] for s in slides) if slides is not None else extract_bounded(raw.content, doc['kind'])
                if not text.strip():
                    raise ValueError('No extractable text; OCR may be required')
                result = client.post('/api/worker/documents', json={'id': doc['id'], 'text': text, **({'slides': slides} if slides is not None else {})})
                result.raise_for_status()
                logging.info('Extracted document %s', doc['id'])
            except Exception as error:
                logging.error('Document %s: %s', doc['id'], error)
                client.post('/api/worker/documents', json={'id': doc['id'], 'error': str(error)[:1000]}).raise_for_status()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--once', action='store_true')
    parser.add_argument('--env-file')
    parser.add_argument('--interval', type=int, default=300)
    args = parser.parse_args()
    if args.env_file:
        with open(args.env_file, encoding='utf-8-sig') as file:
            for line in file:
                if '=' in line and not line.lstrip().startswith('#'):
                    key, value = line.strip().split('=', 1)
                    os.environ.setdefault(key, value.strip('"'))
    base = os.environ.get('RADAR_URL', 'http://127.0.0.1:3000').rstrip('/')
    secret = os.environ.get('CRON_SECRET', '')
    parsed = urlparse(base)
    if parsed.scheme != 'https' and not (parsed.scheme == 'http' and parsed.hostname in ('127.0.0.1', 'localhost')):
        raise SystemExit('HTTPS is required outside loopback')
    if len(secret) < 32:
        raise SystemExit('CRON_SECRET must contain at least 32 characters')
    while True:
        try:
            daily_backup()
        except Exception as error:
            logging.error('Backup failed: %s', error)
        try:
            run_cycle(base, secret)
            sync_cloud()
        except Exception as error:
            logging.error('Scheduler failed: %s', error)
            if args.once:
                raise SystemExit(1)
        if args.once:
            break
        time.sleep(max(300, args.interval))
