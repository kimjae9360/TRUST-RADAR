import { it, expect } from "vitest";
import JSZip from "jszip";
import { extractPptxSlides } from "../src/lib/server/pptx-text";
it("extracts uploaded slide text in presentation order and preserves zeroes", async () => {
  const zip = new JSZip();
  zip.file(
    "ppt/presentation.xml",
    '<p:presentation><p:sldIdLst><p:sldId r:id="second"/><p:sldId r:id="first"/></p:sldIdLst></p:presentation>',
  );
  zip.file(
    "ppt/_rels/presentation.xml.rels",
    '<Relationships><Relationship Id="first" Target="slides/slide1.xml"/><Relationship Id="second" Target="slides/slide2.xml"/></Relationships>',
  );
  zip.file(
    "ppt/slides/slide1.xml",
    "<p:sld><a:p><a:r><a:t>Original title</a:t></a:r></a:p><a:p><a:r><a:t>0</a:t></a:r></a:p></p:sld>",
  );
  zip.file(
    "ppt/slides/slide2.xml",
    "<p:sld><a:p><a:r><a:t>First in presentation</a:t></a:r></a:p></p:sld>",
  );
  const slides = await extractPptxSlides(
    await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
  );
  expect(slides[0].title).toBe("First in presentation");
  expect(slides[1].body).toBe("0");
  zip.file(
    "ppt/slides/slide2.xml",
    '<!DOCTYPE x [<!ENTITY x SYSTEM "file:///secret">]><p:sld/>',
  );
  await expect(
    extractPptxSlides(await zip.generateAsync({ type: "nodebuffer" })),
  ).rejects.toThrow("엔티티");
});
it("rejects invalid packages before extraction", async () => {
  await expect(extractPptxSlides(Buffer.from("PK invalid"))).rejects.toThrow();
});
