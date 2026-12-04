"""Download only publicly linked IR portfolio assets, with source manifests.

No authentication, URL guessing, hidden media enumeration or access-control bypass.
Original image files remain unchanged; any generated PDFs are explicitly previews.
"""
from __future__ import annotations
import argparse
import csv
import fnmatch
import hashlib
import io
import ipaddress
import json
import re
import socket
import sys
import threading
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit

import httpx
from bs4 import BeautifulSoup

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')
BASE = 'https://innoplan.kr'
WORKSPACE = Path(__file__).resolve().parents[1]
ROOT = WORKSPACE / 'data' / 'downloads' / 'innoplan-ir-2026-12-01'
MAX_FILE = 60 * 1024 * 1024
MAX_HTML = 3 * 1024 * 1024
ASSET = re.compile(r'\.(pdf|pptx?|docx?|xlsx?|zip|jpe?g|png|webp)(?:[?#]|$)', re.I)
ORIGINAL = {'pdf', 'ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx', 'zip'}


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def safe_name(value):
    value = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', value).strip(' .')
    return value[:70] or 'IR'


def canonical(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.hostname != 'innoplan.kr' or u.port or u.username or u.password:
        raise ValueError('URL outside fixed public host allowlist')
    return urlunsplit((u.scheme, u.netloc, u.path, u.query, ''))


class PublicClient:
    def __init__(self):
        for result in socket.getaddrinfo('innoplan.kr', 443, type=socket.SOCK_STREAM):
            if not ipaddress.ip_address(result[4][0]).is_global:
                raise ValueError('Private address refused')
        self.client = httpx.Client(timeout=30, follow_redirects=False,
                                   headers={'User-Agent': 'TrustRadar-InternalResearch/1.0', 'Accept': '*/*'})
        self.lock = threading.Lock()
        self.next_request = 0.0
        self.rules = []
        self.halted = threading.Event()

    def load_robots(self):
        body, _, _ = self.get(BASE + '/robots.txt', 200_000, robots=False)
        text = body.decode('utf-8-sig')
        (ROOT / 'robots.txt').write_text(text, encoding='utf-8')
        # Apply generic rules, conservatively, without impersonating a named bot.
        generic = False
        for line in text.splitlines():
            line = line.split('#', 1)[0].strip()
            if not line or ':' not in line:
                continue
            key, value = [s.strip() for s in line.split(':', 1)]
            if key.lower() == 'user-agent':
                generic = value == '*'
            elif generic and key.lower() in ('allow', 'disallow') and value:
                self.rules.append((key.lower() == 'allow', value))

    def allowed(self, url):
        u = urlsplit(url)
        path = unquote(u.path) + ('?' + u.query if u.query else '')
        matched = []
        for allow, pattern in self.rules:
            exact = pattern.endswith('$')
            pattern = pattern.rstrip('$')
            if fnmatch.fnmatchcase(path, pattern if exact else pattern + '*'):
                matched.append((len(pattern.replace('*', '')), allow))
        return max(matched, default=(0, True))[1]

    def get(self, url, limit, robots=True):
        url = canonical(url)
        if robots and not self.allowed(url):
            raise ValueError('robots disallows this public path')
        for attempt in range(3):
            if self.halted.is_set():
                raise RuntimeError('Host rate limit encountered; further requests stopped')
            with self.lock:
                wait = max(0, self.next_request - time.monotonic())
                if wait:
                    time.sleep(wait)
                self.next_request = time.monotonic() + 0.35
            try:
                with self.client.stream('GET', url) as response:
                    if response.status_code == 429:
                        self.halted.set()
                        raise RuntimeError('HTTP 429: collection stopped without bypass')
                    if response.status_code in (401, 403) or 300 <= response.status_code < 400:
                        raise ValueError(f'HTTP {response.status_code}: no redirect/login bypass')
                    response.raise_for_status()
                    content = bytearray()
                    for chunk in response.iter_bytes():
                        content.extend(chunk)
                        if len(content) > limit:
                            raise ValueError(f'Response exceeds {limit} bytes')
                    return bytes(content), response.headers.get('content-type', ''), dict(response.headers)
            except (httpx.TransportError, httpx.HTTPStatusError):
                if attempt == 2:
                    raise
                time.sleep(2 ** (attempt + 1))
        raise RuntimeError('Request failed')


def discover_pages(html):
    soup = BeautifulSoup(html, 'html.parser')
    pages = {}
    for a in soup.select('a[href]'):
        url = urljoin(BASE, a['href'])
        u = urlsplit(url)
        if u.hostname == 'innoplan.kr' and u.path.startswith('/ir/') and u.path.rstrip('/') != '/ir':
            url = canonical(url)
            pages.setdefault(url, a.get_text(' ', strip=True))
    return [{'url': url, 'title': title} for url, title in pages.items()]


def discover_assets(html, page_url):
    soup = BeautifulSoup(html, 'html.parser')
    content = soup.select_one('#portfolio_content')
    if content is None:
        raise ValueError('Portfolio content container missing; do not download navigation thumbnails')
    heading = content.find('h1')
    title = heading.get_text(' ', strip=True) if heading else ''
    urls = {}
    for element in content.select('img, a[href], iframe[src], object[data], embed[src]'):
        values = []
        if element.name == 'img':
            values += [element.get(a, '') for a in ('src', 'data-src', 'data-lazy-src')]
            for source in element.get('srcset', '').split(','):
                if source.strip():
                    values.append(source.strip().split()[0])
        else:
            values.append(element.get('href', element.get('src', element.get('data', ''))))
        for value in values:
            if not value or value.startswith('data:'):
                continue
            url = urljoin(page_url, value)
            if ASSET.search(url):
                url = canonical(url)
                urls.setdefault(url, {'url': url, 'role': 'public_preview' if element.name == 'img' else 'public_attachment'})
    if not urls:
        raise ValueError('No publicly linked document or preview asset found')
    return title, list(urls.values())


def validate_file(data, url, mime):
    suffix = urlsplit(url).path.rsplit('.', 1)[-1].lower()
    if 'text/html' in mime or data[:40].lstrip().lower().startswith((b'<!doctype', b'<html')):
        raise ValueError('HTML response is not a downloadable IR file')
    if suffix == 'pdf' and not data.startswith(b'%PDF-'):
        raise ValueError('PDF signature mismatch')
    if suffix in ('zip', 'pptx', 'docx', 'xlsx') and not data.startswith(b'PK'):
        raise ValueError('ZIP/OOXML signature mismatch')
    if suffix in ('jpg', 'jpeg') and not data.startswith(b'\xff\xd8\xff'):
        raise ValueError('JPEG signature mismatch')
    if suffix == 'png' and not data.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('PNG signature mismatch')
    if suffix == 'webp' and not (data[:4] == b'RIFF' and data[8:12] == b'WEBP'):
        raise ValueError('WEBP signature mismatch')
    if not data:
        raise ValueError('Empty file')
    return suffix


def download_portfolio(client, number, item):
    folder = ROOT / f'{number:03}_{safe_name(item["title"])}'
    folder.mkdir(exist_ok=True)
    manifest_path = folder / 'source.json'
    previous = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.exists() else {}
    result = {'number': number, 'title': item['title'], 'sourceUrl': item['url'], 'checkedAt': timestamp(),
              'completeOriginalDeckConfirmed': False, 'files': [], 'errors': []}
    try:
        data, _, _ = client.get(item['url'], MAX_HTML)
        title, assets = discover_assets(data.decode('utf-8-sig'), item['url'])
        result['title'] = title or item['title']
        old = {f['url']: f for f in previous.get('files', [])}
        for n, asset in enumerate(assets, 1):
            try:
                cached = old.get(asset['url'])
                if cached:
                    target = folder / Path(cached['localFile']).name
                    if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == cached['sha256']:
                        result['files'].append(cached)
                        continue
                binary, mime, headers = client.get(asset['url'], MAX_FILE)
                extension = validate_file(binary, asset['url'], mime)
                name = f'{n:02}.{extension}'
                (folder / name).write_bytes(binary)
                result['files'].append({**asset, 'localFile': name, 'originalName': unquote(urlsplit(asset['url']).path.split('/')[-1]),
                                        'kind': 'original_attachment' if extension in ORIGINAL else 'public_preview_image',
                                        'bytes': len(binary), 'sha256': hashlib.sha256(binary).hexdigest(),
                                        'contentType': mime, 'downloadedAt': timestamp(), 'lastModified': headers.get('last-modified')})
            except Exception as error:
                result['errors'].append({'url': asset['url'], 'error': str(error)})
    except Exception as error:
        result['errors'].append({'url': item['url'], 'error': str(error)})
    result['status'] = 'downloaded_public_assets' if result['files'] and not result['errors'] else 'partial' if result['files'] else 'failed'
    manifest_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    (folder / '자료 안내.txt').write_text(f"{result['title']}\n원문: {item['url']}\n확인: {result['checkedAt']}\n\n공개된 포트폴리오 첨부/미리보기입니다. 전체 원본 IR 덱 확보를 의미하지 않습니다.\n원문 파일은 변형하지 않았습니다. source.json에 출처·해시·다운로드 결과가 기록되어 있습니다.\n", encoding='utf-8-sig')
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=0)
    args = parser.parse_args()
    if WORKSPACE not in ROOT.resolve().parents:
        raise ValueError('Download root must remain inside the project')
    ROOT.mkdir(parents=True, exist_ok=True)
    client = PublicClient()
    client.load_robots()
    raw, _, _ = client.get(BASE + '/ir/', MAX_HTML)
    pages = discover_pages(raw.decode('utf-8-sig'))
    if not pages or len(pages) > 400:
        raise ValueError('Unexpected public portfolio list size')
    (ROOT / 'discovered-pages.json').write_text(json.dumps(pages, ensure_ascii=False, indent=2), encoding='utf-8')
    if args.limit:
        pages = pages[:args.limit]
    print(f'Discovered {len(pages)} public portfolios; two workers with a shared request limit.', flush=True)
    results = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(download_portfolio, client, n, item) for n, item in enumerate(pages, 1)]
        for future in as_completed(futures):
            result = future.result()
            results.append(result)
            print(f"[{len(results)}/{len(pages)}] {result['title']}: {len(result['files'])} files, {len(result['errors'])} errors", flush=True)
    results.sort(key=lambda r: r['number'])
    report = {'source': BASE + '/ir/', 'completedAt': timestamp(), 'portfolios': len(pages),
              'successfulPortfolios': sum(r['status'] == 'downloaded_public_assets' for r in results),
              'fileCount': sum(len(r['files']) for r in results),
              'originalAttachmentCount': sum(f['kind'] == 'original_attachment' for r in results for f in r['files']),
              'bytes': sum(f['bytes'] for r in results for f in r['files']),
              'errorCount': sum(len(r['errors']) for r in results), 'results': results}
    (ROOT / 'manifest.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    with (ROOT / '다운로드 목록.csv').open('w', encoding='utf-8-sig', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['번호', '자료명', '원문', '상태', '공개파일 수', '원본 첨부 수', '오류 수', '폴더'])
        for r in results:
            writer.writerow([r['number'], r['title'], r['sourceUrl'], r['status'], len(r['files']),
                             sum(f['kind'] == 'original_attachment' for f in r['files']), len(r['errors']),
                             f'{r["number"]:03}_{safe_name(pages[r["number"]-1]["title"])}'])
    (ROOT / '읽어주세요.txt').write_text(f"이노플랜 공개 IR 포트폴리오 자료\n\n출처: {BASE}/ir/\n수집 완료: {report['completedAt']}\n공개 목록: {len(pages)}개\n저장 파일: {report['fileCount']}개\n원본 형식 첨부: {report['originalAttachmentCount']}개\n오류: {report['errorCount']}건\n\nJPG/PNG/WEBP는 공개 미리보기이며 전체 PDF/PPT 원본이 아닙니다. 제공되지 않은 슬라이드나 파일 주소를 추측하지 않았습니다. 로그인·비공개 영역·차단을 우회하지 않았습니다. 기업별 source.json과 전체 manifest.json에서 출처 및 파일 해시를 확인할 수 있습니다.\n", encoding='utf-8-sig')
    print('SUMMARY ' + json.dumps({k: v for k, v in report.items() if k != 'results'}, ensure_ascii=False), flush=True)
    client.client.close()


if __name__ == '__main__':
    main()
