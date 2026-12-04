"""Bounded local parsing. Never executes macros, follows links or sends text to AI."""
import io
import zipfile
import xml.etree.ElementTree as ET
import multiprocessing
import time
import re
import posixpath

MAX_TEXT = 200_000

def extract_pptx_slides(data: bytes):
    """Text draft only; original PPTX remains the authority for layout and media."""
    if len(data) > 50 * 1024 * 1024:
        raise ValueError('Input exceeds 50MB')
    def xml(archive, name):
        raw = archive.read(name)
        if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
            raise ValueError('XML entities denied')
        return ET.fromstring(raw)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        entries = archive.infolist()
        if len(entries) > 2000 or sum(e.file_size for e in entries) > 40 * 1024 * 1024:
            raise ValueError('Archive expansion limit')
        presentation = xml(archive, 'ppt/presentation.xml')
        rels = xml(archive, 'ppt/_rels/presentation.xml.rels')
        targets = {r.attrib.get('Id'): r.attrib.get('Target', '') for r in rels if r.attrib.get('TargetMode') != 'External'}
        ns = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
        order = [n.attrib[ns] for n in presentation.iter() if n.tag.rsplit('}', 1)[-1] == 'sldId' and ns in n.attrib]
        if len(order) > 100:
            raise ValueError('Slide limit: 100')
        result = []
        for number, rel in enumerate(order, 1):
            part = posixpath.normpath(posixpath.join('ppt', targets.get(rel, '')))
            if not re.fullmatch(r'ppt/slides/slide\d+\.xml', part):
                raise ValueError('Invalid slide relationship')
            root = xml(archive, part)
            paragraphs = []
            for node in root.iter():
                if node.tag == '{http://schemas.openxmlformats.org/drawingml/2006/main}p':
                    value = ''.join(n.text or '' for n in node.iter() if n.tag == '{http://schemas.openxmlformats.org/drawingml/2006/main}t')
                    if value.strip():
                        paragraphs.append(value.strip())
            result.append({'number': number, 'title': (paragraphs[0] if paragraphs else '')[:180], 'body': '\n'.join(paragraphs[1:])[:3500]})
        return result

def extract(data: bytes, kind: str):
    if len(data) > 50 * 1024 * 1024:
        raise ValueError('Input exceeds 50MB')
    if kind == 'pptx-slides':
        return extract_pptx_slides(data)
    if kind in ('docx', 'pptx', 'hwpx'):
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entries = archive.infolist()
            if len(entries) > 2000 or sum(e.file_size for e in entries) > 40 * 1024 * 1024:
                raise ValueError('Archive expansion limit')
            selected = [e for e in entries if (
                e.filename == 'word/document.xml' or
                e.filename.startswith('ppt/slides/slide') and e.filename.endswith('.xml') or
                e.filename.startswith('Contents/section') and e.filename.endswith('.xml'))]
            text = []
            for item in sorted(selected, key=lambda e: [int(part) if part.isdigit() else part for part in re.split(r'(\d+)',e.filename)]):
                xml = archive.read(item)
                if b'<!DOCTYPE' in xml.upper() or b'<!ENTITY' in xml.upper():
                    raise ValueError('XML entities denied')
                root = ET.fromstring(xml)
                text.append(' '.join(n.text for n in root.iter() if n.tag.rsplit('}', 1)[-1] == 't' and n.text))
            return '\n\n'.join(text)[:MAX_TEXT]
    if kind == 'pdf':
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(data), strict=True)
        if len(reader.pages) > 300:
            raise ValueError('PDF page limit: 300')
        result = ''
        has_text = False
        for i,page in enumerate(reader.pages):
            page_text = page.extract_text() or ''
            has_text = has_text or bool(page_text.strip())
            result += f'\n\n[page {i+1}]\n{page_text}'
            if len(result) >= MAX_TEXT:
                break
        return result[:MAX_TEXT] if has_text else ''
    raise ValueError(f'Parser not connected for {kind}; HWP and scanned PDF need an isolated additional parser')

def _parse_child(data, kind, connection):
    try:
        connection.send((True, extract(data, kind)))
    except Exception as error:
        connection.send((False, str(error)))
    finally:
        connection.close()

def extract_bounded(data: bytes, kind: str, timeout: int = 45) -> str:
    """Terminate parser at 45 seconds or 512MB resident memory (including Windows)."""
    import psutil
    ctx = multiprocessing.get_context('spawn')
    parent, child = ctx.Pipe(False)
    process = ctx.Process(target=_parse_child, args=(data, kind, child), daemon=True)
    process.start()
    child.close()
    started = time.monotonic()
    try:
        while not parent.poll(0.1):
            if time.monotonic() - started > timeout:
                raise ValueError('Parser timeout')
            if not process.is_alive():
                raise ValueError('Parser exited unexpectedly')
            if psutil.Process(process.pid).memory_info().rss > 512 * 1024 * 1024:
                raise ValueError('Parser memory limit')
        ok, result = parent.recv()
        if not ok:
            raise ValueError(result)
        return result
    finally:
        parent.close()
        if process.is_alive():
            process.terminate()
        process.join(5)
        if process.is_alive():
            process.kill()
