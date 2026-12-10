/** Minimal Word (.docx) writer: headings, paragraphs and external links. Uses the bundled JSZip. */
import JSZip from "jszip";

export type Block =
  | { type: "title" | "heading1" | "heading2" | "text" | "note"; text: string }
  | { type: "link"; label: string; url: string };

const xml = (s: string) =>
  s
    // XML 1.0 forbids control characters that collected text can contain.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const run = (text: string, props = "") =>
  `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>`;

const styles: Record<string, [string, string]> = {
  title: ['<w:spacing w:after="160"/>', '<w:b/><w:color w:val="1F4E79"/><w:sz w:val="40"/>'],
  heading1: [
    '<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="2E75B6"/></w:pBdr><w:shd w:val="clear" w:fill="EBF3FB"/><w:spacing w:before="320" w:after="160"/>',
    '<w:b/><w:color w:val="1F4E79"/><w:sz w:val="28"/>',
  ],
  heading2: ['<w:spacing w:before="160" w:after="60"/>', '<w:b/><w:color w:val="2E75B6"/><w:sz w:val="22"/>'],
  text: ['<w:spacing w:after="60" w:line="300" w:lineRule="auto"/>', '<w:sz w:val="20"/>'],
  note: ['<w:spacing w:before="240"/>', '<w:color w:val="667085"/><w:sz w:val="17"/>'],
};

export async function buildDocx(blocks: Block[]) {
  const links: string[] = [];
  const body = blocks
    .map((b) => {
      if (b.type === "link") {
        links.push(b.url);
        return `<w:p><w:hyperlink r:id="rId${links.length}">${run(b.label, '<w:color w:val="2450D8"/><w:u w:val="single"/><w:sz w:val="18"/>')}</w:hyperlink></w:p>`;
      }
      const [p, r] = styles[b.type];
      return `<w:p><w:pPr>${p}</w:pPr>${run(b.text, r)}</w:p>`;
    })
    .join("");
  const zip = new JSZip();
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  zip.file(
    "[Content_Types].xml",
    `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
  );
  zip.file(
    "_rels/.rels",
    `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
  );
  zip.file(
    "word/styles.xml",
    `${head}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Malgun Gothic" w:hAnsi="Malgun Gothic" w:eastAsia="맑은 고딕" w:cs="Malgun Gothic"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`,
  );
  zip.file(
    "word/_rels/document.xml.rels",
    `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${links
      .map(
        (url, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(url)}" TargetMode="External"/>`,
      )
      .join("")}</Relationships>`,
  );
  zip.file(
    "word/document.xml",
    `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1000" w:bottom="1200" w:left="1000" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  );
  return zip.generateAsync({ type: "uint8array" });
}
