import io
import unittest
import zipfile
from extract import extract_pptx_slides, extract_bounded


class SlideDraftTests(unittest.TestCase):
    def fixture(self, target='slides/slide2.xml', entity=False):
        data = io.BytesIO()
        with zipfile.ZipFile(data, 'w') as z:
            z.writestr('ppt/presentation.xml', '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="257" r:id="second"/><p:sldId id="256" r:id="first"/></p:sldIdLst></p:presentation>')
            z.writestr('ppt/_rels/presentation.xml.rels', f'<Relationships><Relationship Id="second" Target="{target}"/><Relationship Id="first" Target="slides/slide1.xml"/></Relationships>')
            for number in (1, 2):
                xml = f'<a:root xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:p><a:r><a:t>TEST ONLY title {number}</a:t></a:r></a:p><a:p><a:r><a:t>TEST ONLY body {number}</a:t></a:r></a:p></a:root>'
                z.writestr(f'ppt/slides/slide{number}.xml', ('<!DOCTYPE x [<!ENTITY x "bad">]>' if entity else '') + xml)
        return data.getvalue()

    def test_presentation_order_wins_over_file_number(self):
        slides = extract_pptx_slides(self.fixture())
        self.assertEqual(slides[0]['title'], 'TEST ONLY title 2')
        self.assertEqual(slides[1]['body'], 'TEST ONLY body 1')
        self.assertEqual(slides[1]['number'], 2)

    def test_relationship_cannot_escape_slide_parts(self):
        with self.assertRaises(ValueError):
            extract_pptx_slides(self.fixture('../../private.xml'))

    def test_entities_are_never_expanded(self):
        with self.assertRaises(ValueError):
            extract_pptx_slides(self.fixture(entity=True))

    def test_isolated_worker_returns_structured_slides(self):
        self.assertEqual(extract_bounded(self.fixture(), 'pptx-slides')[0]['title'], 'TEST ONLY title 2')


if __name__ == '__main__':
    unittest.main()
