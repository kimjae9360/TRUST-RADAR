import pptxgen from "pptxgenjs";
import JSZip from 'jszip';
import type { DeckVersion } from "../decks";
export async function exportDeck(version: DeckVersion) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.author = "SYINNOVATION";
  pres.subject = "TRUST RADAR IR draft";
  pres.title = version.title;
  pres.company = "SYINNOVATION";
  pres.theme = {
    headFontFace: "Pretendard",
    bodyFontFace: "Pretendard",
  };
  const accent = version.theme === "teal" ? "0E6E5E" : "202B36";
  for (const layout of ["cover", "content", "split", "statement"])
    pres.defineSlideMaster({
      title: layout,
      background: {
        color: layout === "cover" || layout === "statement" ? accent : "FFFFFF",
      },
      objects: [
        {
          text: {
            text: "SYINNOVATION",
            options: {
              x: 0.6,
              y: 7.08,
              w: 6,
              h: 0.15,
              fontFace: "Inter",
              fontSize: 8,
              color:
                layout === "cover" || layout === "statement"
                  ? "DEE6E3"
                  : "68717F",
              margin: 0,
              isTextBox: true,
            },
          },
        },
      ],
      slideNumber: {
        x: 12,
        y: 7.02,
        w: 0.5,
        h: 0.25,
        fontSize: 9,
        color:
          layout === "cover" || layout === "statement" ? "DEE6E3" : "68717F",
        margin: 0,
      },
    });
  pres.addSection({ title: version.title });
  for (const source of version.slides) {
    const dark = source.layout === "cover" || source.layout === "statement";
    const slide = pres.addSlide({
      masterName: source.layout,
      sectionTitle: version.title,
    });
    slide.addText(source.title, {
      x: 0.65,
      y: dark ? 1.4 : 0.6,
      w: 12,
      h: dark ? 1.6 : 1.05,
      fontFace: "Pretendard",
      fontSize: dark ? 36 : 28,
      bold: true,
      color: dark ? "FFFFFF" : "111111",
      margin: 0,
      breakLine: false,
      isTextBox: true,
      fit: "shrink",
      objectName: "Slide title",
    });
    if (source.layout === "split") {
      const lines = source.body.split("\n");
      const half = Math.ceil(lines.length / 2);
      for (let side = 0; side < 2; side++)
        slide.addText(
          lines.slice(side ? half : 0, side ? lines.length : half).join("\n"),
          {
            x: side ? 6.95 : 0.65,
            y: 2,
            w: 5.7,
            h: 4.15,
            fontFace: "Pretendard",
            fontSize: 21,
            color: "262C32",
            margin: 0,
            fit: "shrink",
            isTextBox: true,
            objectName: side ? "Right content" : "Left content",
          },
        );
    } else
      slide.addText(source.body, {
        x: 0.65,
        y: dark ? 3.25 : 2,
        w: 11.8,
        h: dark ? 2.7 : 4.3,
        fontFace: "Pretendard",
        fontSize: dark ? 24 : 21,
        color: dark ? "E8F0ED" : "262C32",
        margin: 0,
        fit: "shrink",
        isTextBox: true,
        objectName: "Slide content",
      });
    if (source.source)
      slide.addText(source.source, {
        x: 0.65,
        y: 6.58,
        w: 11.8,
        h: 0.28,
        fontFace: "Pretendard",
        fontSize: 9,
        color: dark ? "DEE6E3" : "68717F",
        margin: 0,
        fit: "shrink",
        isTextBox: true,
        objectName: "Evidence reference",
      });
    slide.addNotes(source.notes || "");
  }
  const bytes = await pres.write({
    outputType: "nodebuffer",
    compression: true,
  });
  const zip=await JSZip.loadAsync(bytes as Buffer);
  for(const [name,entry] of Object.entries(zip.files))if(entry.dir)delete zip.files[name];
  return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
}
