"""Build an offline index and a ZIP of downloaded public files, without altering them."""
import hashlib
import html
import json
import sys
import zipfile
from pathlib import Path
from urllib.parse import quote

sys.stdout.reconfigure(encoding='utf-8')
workspace = Path(__file__).resolve().parents[1]
root = workspace / 'data/downloads/innoplan-ir-2026-12-01'
manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))
folders = {int(p.name.split('_', 1)[0]): p for p in root.iterdir() if p.is_dir() and p.name.split('_', 1)[0].isdigit()}
escape = html.escape
cards = []
verified = 0
for record in manifest['results']:
    folder = folders[record['number']]
    links = []
    previews = []
    for asset in record['files']:
        local = folder / asset['localFile']
        if not local.is_file() or hashlib.sha256(local.read_bytes()).hexdigest() != asset['sha256']:
            raise ValueError(f'File integrity failed: {local}')
        verified += 1
        href = quote(asset['localFile'])
        links.append(f'<li><a href="{href}">{escape(asset["localFile"])} · {asset["bytes"]:,} bytes</a></li>')
        if asset['kind'] == 'public_preview_image':
            previews.append(f'<a href="{href}"><img src="{href}" alt="{escape(record["title"])} 공개 미리보기"></a>')
    detail = f'<!doctype html><html lang="ko"><meta charset="utf-8"><title>{escape(record["title"])}</title><style>body{{max-width:1000px;margin:40px auto;padding:0 24px;font:15px/1.7 system-ui;color:#20332a}}a{{color:#256747}}.gallery{{display:flex;flex-wrap:wrap;gap:18px}}img{{max-width:100%;height:auto;border:1px solid #ddd}}h1{{font-size:25px}}small{{color:#68766e}}</style><a href="../자료목록.html">전체 목록</a><h1>{escape(record["title"])}</h1><p><a href="{escape(record["sourceUrl"], quote=True)}">출처 페이지</a></p><p>공개 포트폴리오 자료입니다. 이미지 미리보기는 전체 원본 IR PDF/PPT와 구분합니다.</p><div class="gallery">{"".join(previews)}</div><ul>{"".join(links)}</ul><small>출처·다운로드 시각·SHA256: source.json</small></html>'
    (folder / '열람.html').write_text(detail, encoding='utf-8')
    href = quote(folder.name) + '/' + quote('열람.html')
    cards.append(f'<tr><td>{record["number"]}</td><td><a href="{href}">{escape(record["title"])}</a></td><td>{len(record["files"])}</td><td>{len(record["errors"])}</td><td><a href="{escape(record["sourceUrl"], quote=True)}">원문</a></td></tr>')
index = f'<!doctype html><html lang="ko"><meta charset="utf-8"><title>이노플랜 공개 IR 자료 목록</title><style>body{{max-width:1100px;margin:44px auto;padding:0 24px;font:15px/1.7 system-ui;color:#20332a}}a{{color:#256747}}table{{width:100%;border-collapse:collapse}}td,th{{padding:12px;text-align:left;border-bottom:1px solid #e1e7e2}}th{{background:#f2f5f0}}h1{{font-size:28px}}</style><h1>이노플랜 공개 IR 포트폴리오</h1><p>확인한 목록 {manifest["portfolios"]}개 · 저장 파일 {manifest["fileCount"]}개 · 오류 {manifest["errorCount"]}건</p><p>원본 형식 첨부 {manifest["originalAttachmentCount"]}개. JPG·WEBP 등은 공개 미리보기이며 전체 원본 IR 덱으로 표시하지 않습니다. 자료명을 누르면 내려받은 파일을 오프라인으로 볼 수 있습니다.</p><table><thead><tr><th>번호</th><th>자료</th><th>파일</th><th>오류</th><th>출처</th></tr></thead><tbody>{"".join(cards)}</tbody></table></html>'
(root / '자료목록.html').write_text(index, encoding='utf-8')
archive = root.parent / '이노플랜_IR_공개자료_2026-12-01.zip'
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as output:
    for file in sorted(root.rglob('*')):
        if file.is_file():
            output.write(file, Path(root.name) / file.relative_to(root))
with zipfile.ZipFile(archive) as output:
    bad = output.testzip()
    if bad:
        raise ValueError('ZIP verification failed: ' + bad)
print(json.dumps({'verifiedFiles': verified, 'archive': str(archive), 'archiveBytes': archive.stat().st_size, 'portfolios': manifest['portfolios'], 'errors': manifest['errorCount']}, ensure_ascii=False, indent=2))
