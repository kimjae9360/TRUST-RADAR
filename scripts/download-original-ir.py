"""Retrieve actual publicly linked IR documents; never turn gallery images into decks."""
from __future__ import annotations
import csv
import hashlib
import html
import io
import ipaddress
import json
import re
import socket
import sys
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

import httpx
from bs4 import BeautifulSoup
from pypdf import PdfReader

sys.stdout.reconfigure(encoding='utf-8')
BASE = Path(__file__).resolve().parents[1]
ROOT = BASE / 'data/downloads/ir-originals-2026-12-01'
RESEARCH = BASE / 'data/research'
CASES = BASE / 'data/downloads/innoplan-ir-2026-12-01/discovered-pages.json'
ENDPOINT = 'https://kind.krx.co.kr/corpgeneral/irschedule.do'
ALLOWED = {'kind.krx.co.kr', 'www.pribit.com', 'innoplan.kr'}
MAX = 60 * 1024 * 1024

def now():
    return datetime.now(timezone.utc).isoformat()

def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def clean(s):
    return re.sub(r'[^가-힣a-zA-Z0-9]', '', s).lower()

def name_for(case):
    s = re.sub(r' (IR|IPO|밸류업 보고서|기술평가자료|기술성평가자료|IM)$', '', case['title'])
    return s.replace('(주)', '').replace('한화생명보험', '한화생명')

def safe(s):
    return re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', s).strip(' .')[:110]

def validate_url(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.hostname not in ALLOWED or u.port or u.username or u.password:
        raise ValueError('Non-allowlisted URL')
    if u.hostname == 'kind.krx.co.kr' and not u.path.startswith('/external/dst/irReference/'):
        raise ValueError('Only public IR attachments allowed')
    for entry in socket.getaddrinfo(u.hostname, 443, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(entry[4][0]).is_global:
            raise ValueError('Private network address')

def parse_rows(text):
    rows = []
    for tr in BeautifulSoup(text, 'html.parser').select('tbody tr'):
        a = tr.select('a')
        links = [x.get('href') for x in a if '/external/dst/irReference/' in x.get('href', '')]
        if links:
            text = tr.get_text(' ', strip=True)
            date = re.search(r'\b20\d{2}-\d{2}-\d{2}\b', text)
            rows.append({'company': a[0].get_text(strip=True), 'publishedDate': date.group() if date else None,
                         'text': text, 'links': links})
    return rows

def gather(client):
    all_rows = []
    # Public page's own export offers 3000 rows; follow ordinary pagination.
    for page in (1, 2, 3):
        cache = RESEARCH / f'kind-ir-page-{page}.json'
        if cache.exists():
            rows = json.loads(cache.read_text(encoding='utf-8'))
        elif page == 1 and (RESEARCH / 'kind-ir-3000.raw').exists():
            rows = parse_rows((RESEARCH / 'kind-ir-3000.raw').read_bytes().decode('cp949', errors='replace'))
            dump(cache, rows)
        else:
            time.sleep(1)
            r = client.post(ENDPOINT, data={'method': 'searchIRMaterialsSub', 'forward': 'searchirmaterials_sub',
                'fromDate': '2020-01-01', 'toDate': '2026-12-01', 'currentPageSize': '3000', 'pageIndex': str(page)})
            r.raise_for_status()
            rows = parse_rows(r.content.decode('cp949', errors='replace'))
            if not rows:
                raise ValueError('Public IR search returned no rows; inspect before proceeding')
            dump(cache, rows)
        all_rows.extend(rows)
        print(f'Public list page {page}: {len(rows)} rows', flush=True)
    dump(RESEARCH / 'kind-ir-all-rows.json', all_rows)
    return all_rows

def verify(body, extension):
    if extension == '.pdf':
        if not body.startswith(b'%PDF-'):
            raise ValueError('Response is not an original PDF')
        pdf = PdfReader(io.BytesIO(body))
        if pdf.is_encrypted:
            raise ValueError('Encrypted PDF; no unlocking attempted')
        pages = len(pdf.pages)
        if not pages:
            raise ValueError('PDF has no pages')
        excerpt = '\n'.join((p.extract_text() or '') for p in pdf.pages[:2])[:5000]
        return pages, excerpt
    if extension == '.pptx':
        with zipfile.ZipFile(io.BytesIO(body)) as z:
            if 'ppt/presentation.xml' not in z.namelist() or z.testzip():
                raise ValueError('Invalid PPTX')
            return len([n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml', n)]), ''
    raise ValueError('Only original PDF/PPTX accepted')

def download(client, candidate):
    url = candidate['url']
    validate_url(url)
    suffix = Path(unquote(urlsplit(url).path)).suffix.lower()
    filename = safe(Path(unquote(urlsplit(url).path)).stem) + suffix
    folder = ROOT / 'IR_PDF' / safe(candidate['company'])
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / (str(candidate['recordId']) + '_' + filename)
    if target.exists():
        body = target.read_bytes()
    else:
        time.sleep(.4)
        body = bytearray()
        with client.stream('GET', url) as r:
            if r.status_code == 429:
                raise RuntimeError('Rate limit: stop the run')
            r.raise_for_status()
            if int(r.headers.get('content-length', '0')) > MAX:
                raise ValueError('File exceeds 60MB')
            for chunk in r.iter_bytes():
                body.extend(chunk)
                if len(body) > MAX:
                    raise ValueError('File exceeds 60MB')
        body = bytes(body)
    pages, excerpt = verify(body, suffix)
    sha = hashlib.sha256(body).hexdigest()
    if not target.exists():
        target.write_bytes(body)
    return {**candidate, 'status': 'downloaded', 'path': target.relative_to(ROOT).as_posix(),
            'bytes': len(body), 'sha256': sha, 'pages': pages, 'format': suffix[1:].upper(),
            'observedAt': now(), 'firstPagesText': excerpt}

def package(cases, results, rows):
    ok = [r for r in results if r['status'] == 'downloaded']
    available = {clean(r['company']) for r in ok}
    coverage = []
    for c in cases:
        name = name_for(c)
        count = len({r['sha256'] for r in ok if clean(r['company']) == clean(name)})
        coverage.append({**c, 'company': name, 'originalFileCount': count,
            'status': '공개 IR 원본 확보·전시 디자인 버전 동일 여부 미확인' if count else '해당 공개 IR 목록에서 원본 미확보·비공개 여부 미확인'})
    dump(ROOT / 'manifest.json', {'generatedAt': now(), 'scope': '이노플랜 사례 기업과 일치하는 한국거래소 및 기업 공식 자료실의 공개 IR·밸류업 원본. 전시된 디자인 작업물과 동일 버전이라는 뜻은 아님.',
         'listingRange': '2020-01-01 ~ 2026-12-01', 'files': results, 'cases': coverage})
    with (ROOT / '기업별_확보현황.csv').open('w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, fieldnames=['title', 'company', 'originalFileCount', 'status', 'url'])
        w.writeheader()
        w.writerows(coverage)
    lines = ['# 실제 IR PDF·PPTX 원본', '', f'검증된 원본 파일 {len(ok)}개 / SHA-256 기준 고유 파일 {len({r["sha256"] for r in ok})}개 / 기업 {len(available)}곳.', '',
        '이노플랜 사례 페이지의 이미지를 변환한 파일은 포함하지 않았습니다. 한국거래소 및 기업 공식 자료실에서 공개한 IR·밸류업 원본이며, 이노플랜에 전시된 작업물과 같은 버전인지는 확인되지 않았습니다.', '',
        'PPTX는 공개 첨부파일에서 확인된 경우에만 포함합니다. 원본 미확보는 비공개라는 확정 판정이 아닙니다. 기술평가자료·밸류업 보고서 사례가 있는 기업도 별도 IR 자료가 확보되었다는 의미입니다.', '',
        '출처·발행일·수집일·파일 해시는 manifest.json, 기업별 현황은 기업별_확보현황.csv에서 확인할 수 있습니다.', '', '## 다운로드 파일', '']
    for r in ok:
        lines.append(f'- {r["company"]} · {r.get("publishedDate") or "발행일 미확인"} · {r["pages"]}쪽 · [{r["path"]}]({r["url"]})')
    errors = [r for r in results if r['status'] == 'failed']
    lines.extend(['', '## 미확보/오류', ''] + [f'- {r["company"]}: {r["error"]}' for r in errors])
    (ROOT / 'README.md').write_text('\n'.join(lines), encoding='utf-8')
    table = ''.join(f'<tr><td>{html.escape(r["company"])}</td><td>{r.get("publishedDate", "")}</td><td><a href="{html.escape(r["path"],quote=True)}">{html.escape(Path(r["path"]).name)}</a></td><td>{r["pages"]}</td><td><a href="{html.escape(r["url"],quote=True)}">원본 출처</a></td></tr>' for r in ok)
    (ROOT / '원본자료_목록.html').write_text('<!doctype html><meta charset="utf-8"><title>실제 IR 원본 목록</title><style>body{font:14px system-ui;margin:40px;color:#202825}table{border-collapse:collapse;width:100%}td,th{padding:12px;border-bottom:1px solid #ddd;text-align:left}a{color:#23614b}</style><h1>실제 IR 원본</h1><p>이미지 변환본 없음 · 한국거래소·기업 공식 자료실 · 이노플랜 전시 버전과 동일 여부 미확인</p><table><thead><tr><th>기업</th><th>발행일</th><th>파일</th><th>쪽</th><th>출처</th></tr></thead><tbody>'+table+'</tbody></table>', encoding='utf-8')
    archive = ROOT.parent / '이노플랜_사례기업_실제_IR원본_2026-12-01.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=1) as z:
        for p in ROOT.rglob('*'):
            if p.is_file():
                z.write(p, p.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
    print(json.dumps({'downloaded': len(ok), 'uniqueFiles': len({r['sha256'] for r in ok}), 'companies': len(available),
          'errors': len(errors), 'zip': str(archive), 'bytes': archive.stat().st_size}, ensure_ascii=False), flush=True)

def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    client = httpx.Client(timeout=60, follow_redirects=False, headers={'User-Agent': 'TrustRadar-InternalResearch/1.0'})
    rows = gather(client)
    cases = json.loads(CASES.read_text(encoding='utf-8'))
    targets = {clean(name_for(c)) for c in cases}
    candidates = {}
    for r in rows:
        if clean(r['company']) not in targets:
            continue
        for link in r['links']:
            if Path(unquote(urlsplit(link).path)).suffix.lower() not in {'.pdf', '.pptx'}:
                continue
            url = urljoin(ENDPOINT, link)
            candidates[url] = {'company': r['company'], 'publishedDate': r['publishedDate'], 'url': url,
                 'recordId': re.search(r'/irReference/(\d+)/', link).group(1), 'type': 'IR', 'sourcePage': ENDPOINT + '?method=searchIRScheduleMain&gubun=iRMaterials'}
    dump(ROOT / 'candidates.json', list(candidates.values()))
    print(f'Confirmed public original links: {len(candidates)}', flush=True)
    results = []
    hashes = set()
    for i, candidate in enumerate(candidates.values(), 1):
        try:
            result = download(client, candidate)
            if result['sha256'] in hashes:
                (ROOT / result['path']).unlink()
                result['status'] = 'duplicate'
                result['error'] = 'SHA-256가 같은 중복 파일 제외'
            else:
                hashes.add(result['sha256'])
            results.append(result)
        except RuntimeError:
            dump(ROOT / 'partial-results.json', results)
            raise
        except Exception as e:
            results.append({**candidate, 'status': 'failed', 'error': str(e), 'observedAt': now()})
        if i % 10 == 0 or i == len(candidates):
            print(f'{i}/{len(candidates)} checked; {sum(r["status"] == "downloaded" for r in results)} originals saved', flush=True)
            dump(ROOT / 'partial-results.json', results)
    package(cases, results, rows)

if __name__ == '__main__':
    main()
