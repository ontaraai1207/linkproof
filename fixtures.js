import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import JSZip from "jszip";
const root = "https://example.org",
  labels = ["Portfolio", "Contact", "Journal"];
async function docx() {
  const z = new JSZip();
  z.file(
    "word/document.xml",
    '<w:document xmlns:w="urn:word" xmlns:r="urn:rels"><w:body>' +
      labels
        .map(
          (l, i) =>
            '<w:hyperlink r:id="r' +
            i +
            '"><w:r><w:t>' +
            l +
            "</w:t></w:r></w:hyperlink>",
        )
        .join("") +
      "</w:body></w:document>",
  );
  z.file(
    "word/_rels/document.xml.rels",
    "<Relationships>" +
      [...labels, "Unused"]
        .map(
          (l, i) =>
            '<Relationship Id="r' +
            i +
            '" Type="urn:rels/hyperlink" Target="' +
            root +
            "/" +
            l +
            '"/>',
        )
        .join("") +
      "</Relationships>",
  );
  return z.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
async function pdf(entries) {
  const d = await PDFDocument.create();
  for (const [label, url] of entries) {
    const p = d.addPage();
    p.drawText(label, { x: 30, y: 500, size: 15 });
    if (!url) continue;
    const a = d.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [29, 495, 180, 520],
      A: { S: "URI", Type: "Action", URI: PDFString.of(url) },
    });
    p.node.set(PDFName.of("Annots"), d.context.obj([d.context.register(a)]));
  }
  return d.save();
}
const original = await docx(),
  exported = await pdf([
    ["Portfolio", root + "/Portfolio"],
    ["Contact", root + "/Old"],
    ["Journal", null],
    ["Help", root + "/Help"],
  ]);
export {root, labels, original, exported, docx, pdf};
