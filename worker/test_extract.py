import io
import unittest
import zipfile
from extract import extract, extract_bounded

class ExtractionTests(unittest.TestCase):
    def make_zip(self, text):
        data = io.BytesIO()
        with zipfile.ZipFile(data, 'w') as archive:
            archive.writestr('word/document.xml', text)
        return data.getvalue()

    def test_docx_text(self):
        data = self.make_zip('<w:document xmlns:w="urn:w"><w:t>Zero trust</w:t></w:document>')
        self.assertEqual(extract(data, 'docx'), 'Zero trust')

    def test_xml_entity_denied(self):
        with self.assertRaises(ValueError):
            extract(self.make_zip('<!DOCTYPE x [<!ENTITY a "bad">]><x/>'), 'docx')

    def test_isolated_parser(self):
        data = self.make_zip('<w:document xmlns:w="urn:w"><w:t>Private local text</w:t></w:document>')
        self.assertEqual(extract_bounded(data, 'docx'), 'Private local text')

    def test_unsupported_hwp(self):
        with self.assertRaises(ValueError):
            extract(b'not executable', 'hwp')

    def test_slide_order_is_numeric(self):
        data=io.BytesIO()
        with zipfile.ZipFile(data,'w') as archive:
            for n in [10,2]:
                archive.writestr(f'ppt/slides/slide{n}.xml',f'<a:p xmlns:a="urn:a"><a:t>slide {n}</a:t></a:p>')
        self.assertEqual(extract(data.getvalue(),'pptx'),'slide 2\n\nslide 10')

    def test_pdf_text_has_page_evidence(self):
        from pypdf import PdfWriter
        from pypdf.generic import NameObject,DictionaryObject,DecodedStreamObject
        writer=PdfWriter()
        page=writer.add_blank_page(width=612,height=792)
        font=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')})
        page[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):writer._add_object(font)})})
        stream=DecodedStreamObject()
        stream.set_data(b'BT /F1 12 Tf 72 720 Td (Zero Trust PDF evidence) Tj ET')
        page[NameObject('/Contents')]=writer._add_object(stream)
        data=io.BytesIO()
        writer.write(data)
        result=extract_bounded(data.getvalue(),'pdf')
        self.assertIn('[page 1]',result)
        self.assertIn('Zero Trust PDF evidence',result)

    def test_blank_pdf_is_not_searchable_text(self):
        from pypdf import PdfWriter
        writer=PdfWriter()
        writer.add_blank_page(width=612,height=792)
        data=io.BytesIO()
        writer.write(data)
        self.assertEqual(extract(data.getvalue(),'pdf'),'')

if __name__ == '__main__':
    unittest.main()
