"""Bounded public-source checks; no redirects, credentials, or forms submitted."""
import asyncio
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1] / 'data' / 'research'
SOURCES = {
    'fintech-list': 'https://fintech.or.kr/web/board/boardContentsList.do?board_id=3&menu_id=6300',
    'fintech-cube': 'https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=786951d6786c420a924a18c7bd317c96',
    'fintech-security': 'https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=1ad641c6ba8d47c7bf15851e75ef3934&menu_id=6501',
    'sfl-list': 'https://seoulfintechlab.kr/sub/project03.html',
    'sfl-vc': 'https://seoulfintechlab.kr/sub/project03.html?bsNo=766&type=view',
    'sfl-shinhan': 'https://seoulfintechlab.kr/sub/project03.html?bsNo=767&type=view',
    'ibk': 'https://ibkchanggong.com/scr/appl/applRecrtVw001.do',
    'ibk-mapobizinfo': 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000127358',
    'kisa': 'https://www.kisa.or.kr/401',
    'kfe-tender': 'https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01866753&bidPbancOrd=000&fileSeq=3&fileType=&prcmBsneSeCd=01',
    'opsnow': 'https://www.opsnow.com/ko/privacy-notice',
    'amanda': 'https://amanda.co.kr/notice/breach-20261201.html',
    'nexg': 'https://www.nexg.net/',
    'estsecurity': 'https://www.estsecurity.com/',
    'okta-results': 'https://investor.okta.com/news-and-events/news-releases/news-details/2026/Okta-Announces-Third-Quarter-Fiscal-Year-2027-Financial-Results/default.aspx',
    'ssenstone-report': 'https://www.ssenstone.com/hubfs/Surrey_university.pdf?hsLang=ko',
}
ALLOWED = {urlparse(url).hostname for url in SOURCES.values()}

async def main():
    sem = asyncio.Semaphore(4)
    locks = {host: asyncio.Lock() for host in ALLOWED}
    async with httpx.AsyncClient(timeout=18, follow_redirects=False, headers={'User-Agent':'TrustRadar-InternalResearch/1.0'}) as client:
        async def check(name, url):
            host = urlparse(url).hostname
            assert host in ALLOWED and urlparse(url).scheme == 'https'
            result = {'name': name, 'url': url, 'observedAt': datetime.now(timezone.utc).isoformat()}
            async with locks[host]:
                async with sem:
                    try:
                        async with client.stream('GET', url) as response:
                            result.update(status=response.status_code, location=response.headers.get('location'))
                            if response.status_code == 200:
                                chunks=[]; size=0
                                async for chunk in response.aiter_bytes():
                                    size += len(chunk)
                                    if size > 8_000_000:
                                        raise ValueError('Public research size limit exceeded')
                                    chunks.append(chunk)
                                content=b''.join(chunks)
                                result.update(bytes=size, sha256=hashlib.sha256(content).hexdigest())
                                if content.startswith(b'%PDF-'):
                                    path=ROOT/f'2026-12-04-{name}.pdf';path.write_bytes(content)
                                    result['file']=str(path.relative_to(ROOT.parent.parent))
                                else:
                                    text=content.decode(response.encoding or 'utf-8',errors='replace')
                                    soup=BeautifulSoup(text,'html.parser')
                                    for tag in soup(['script','style','nav','header','footer']):tag.decompose()
                                    plain=soup.get_text(' ',strip=True)
                                    (ROOT/f'2026-12-04-{name}.html').write_text(text,encoding='utf-8')
                                    (ROOT/f'2026-12-04-{name}.txt').write_text(plain,encoding='utf-8')
                                    links=[{'text':a.get_text(' ',strip=True)[:160],'href':a.get('href')} for a in soup.find_all('a',href=True) if a.get_text(' ',strip=True)]
                                    (ROOT/f'2026-12-04-{name}-links.json').write_text(json.dumps(links,ensure_ascii=False,indent=2),encoding='utf-8')
                                    result['textLength']=len(plain)
                    except Exception as exc:
                        result['error']=f'{type(exc).__name__}: {str(exc)[:180]}'
                await asyncio.sleep(0.8)
            return result
        results=await asyncio.gather(*(check(name,url) for name,url in SOURCES.items()))
    (ROOT/'2026-12-04-source-checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps([{k:r[k] for k in ['name','status','bytes','error'] if k in r} for r in results],ensure_ascii=False))

asyncio.run(main())
