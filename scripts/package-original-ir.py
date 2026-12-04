"""Add the separately observed official Kakao value-up original and verify delivery."""
import hashlib
import importlib.util
import json
import logging
from pathlib import Path

logging.getLogger('pypdf').setLevel(logging.ERROR)
BASE = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('original_ir', BASE / 'scripts/download-original-ir.py')
ir = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ir)

results = json.loads((ir.ROOT / 'partial-results.json').read_text(encoding='utf-8'))
body = (ir.RESEARCH / 'kakao-valueup-6057.pdf').read_bytes()
pages, excerpt = ir.verify(body, '.pdf')
relative = '밸류업_PDF/카카오/2026_카카오_기업가치제고계획.pdf'
target = ir.ROOT / relative
target.parent.mkdir(parents=True, exist_ok=True)
target.write_bytes(body)
results.append({'company': '카카오', 'publishedDate': '2026-08-21',
    'url': 'https://t1.kakaocdn.net/kakaocorp/admin/ir/corporate-value-up/6057.pdf',
    'sourcePage': 'https://www.kakaocorp.com/ir/corporateValueUp',
    'recordId': '6057', 'type': '기업가치 제고계획', 'status': 'downloaded',
    'path': relative, 'bytes': len(body), 'sha256': hashlib.sha256(body).hexdigest(),
    'pages': pages, 'format': 'PDF', 'observedAt': ir.now(), 'firstPagesText': excerpt})

checks = []
for r in results:
    if r['status'] != 'downloaded':
        continue
    p = ir.ROOT / r['path']
    data = p.read_bytes()
    assert data.startswith(b'%PDF-')
    assert hashlib.sha256(data).hexdigest() == r['sha256']
    checks.append(r['sha256'])
assert len(checks) == len(set(checks))
ir.dump(ir.ROOT / 'verification.json', {
    'checkedAt': ir.now(), 'files': len(checks), 'fileSignaturesAndSha256': 'passed',
    'deduplication': 'passed', 'pdfPageCount': 'checked by pypdf',
    'visualReviewOfEveryPage': False, 'galleryImageConversionsIncluded': False,
    'unavailableNotes': [{'company': '프라이빗테크놀로지',
        'url': 'https://www.pribit.com/html/_skin/files/PacketGo_%ED%91%9C%EC%A4%80%EC%84%9C%EB%B9%84%EC%8A%A4%EC%86%8C%EA%B0%9C%EC%84%9C.pdf',
        'status': '현재 302 응답·위치 / · PDF 원본 미확보. 제품소개서 링크이며 IR덱으로 계산하지 않음'}]})
ir.package(json.loads(ir.CASES.read_text(encoding='utf-8')), results,
           json.loads((ir.RESEARCH / 'kind-ir-all-rows.json').read_text(encoding='utf-8')))
print(json.dumps({'pdf': len(checks), 'pptx': 0,
    'companies': len({r['company'] for r in results if r['status'] == 'downloaded'}),
    'duplicatesExcluded': sum(r['status'] == 'duplicate' for r in results),
    'failed': sum(r['status'] == 'failed' for r in results)}, ensure_ascii=False))
