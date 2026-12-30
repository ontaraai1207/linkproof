import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import JSZip from "jszip";
import { JSDOM } from "jsdom";
import { inspect, compare, checklist, word } from "./core.js";
import { html } from "./report.js";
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
test("uses referenced Word links only", async () =>
  assert.equal((await word(original)).links.length, 3));
test("PDF annotations, changed labels, plain text and pages", async () => {
  const r = await inspect(original, exported);
  assert.deepEqual(
    r.rows.map((x) => x.status),
    ["Found", "Possible change", "Missing", "Extra"],
  );
  assert.deepEqual(
    r.rows.map((x) => x.page),
    [1, 2, null, 4],
  );
});
test("all preserved", async () =>
  assert.ok(
    (
      await inspect(original, await pdf(labels.map((l) => [l, root + "/" + l])))
    ).rows.every((x) => x.status === "Found"),
  ));
test("repeated links require separate annotations", async () =>
  assert.deepEqual(
    (
      await inspect(root + "\n" + root + "/", await pdf([["site", root]]))
    ).rows.map((r) => r.status),
    ["Found", "Missing"],
  ));
test("ambiguous repeated labels are never paired as changes", () => {
  const l = { label: "Read more", url: root };
  assert.deepEqual(
    compare(
      { links: [l, l], warnings: [] },
      { links: [{ ...l, url: root + "/other" }], warnings: [] },
    ).rows.map((x) => x.status),
    ["Missing", "Missing", "Extra"],
  );
});
test("query and fragment remain significant", async () =>
  assert.equal(
    (await inspect(root + "/?a=1#b", await pdf([["site", root + "/?a=1"]])))
      .rows[0].status,
    "Missing",
  ));
test("mail and phone", () =>
  assert.equal(checklist("mailto:a@example.org\ntel:+1234").links.length, 2));
test("bad checklist", () =>
  assert.throws(() => checklist("example.org"), /line 1/));
test("empty source", async () =>
  assert.rejects(inspect("", exported), /No supported/));
test("corrupt files", async () => {
  await assert.rejects(inspect(original, new Uint8Array([2])), /PDF/);
  await assert.rejects(inspect(exported, exported), /DOCX/);
});
test("HTML escapes labels", async () => {
  const r = await inspect(original, exported);
  r.rows[0].label = "<img src=x>";
  assert.ok(html(r).includes("&lt;img src=x&gt;"));
});
test(
  "offline app, example, theme, filter and both input modes",
  { timeout: 7000 },
  async () => {
    const [markup, js] = read("dist/index.html", "utf8").split("<script>");
    const dom = new JSDOM(markup, {
      runScripts: "outside-only",
      beforeParse(w) {
        for (const k of [
          "TextEncoder",
          "TextDecoder",
          "structuredClone",
          "ReadableStream",
          "TransformStream",
          "setImmediate",
          "clearImmediate",
          "Response",
          "Request",
          "Headers",
          "fetch",
          "URL",
          "Uint8Array",
          "ArrayBuffer",
          "DataView",
          "TextDecoderStream",
          "WritableStream",
        ])
          w[k] = globalThis[k];
      },
    });
    const w = dom.window,
      $ = (id) => w.document.getElementById(id);
    try {
      w.eval(js.split("</script>")[0]);
      $("theme").click();
      assert.ok(w.document.documentElement.classList.contains("dark"));
      $("demo").click();
      assert.equal(w.document.querySelectorAll("tbody tr").length, 5);
      $("filter").value = "Missing";
      $("filter").dispatchEvent(new w.Event("change"));
      assert.equal(w.document.querySelectorAll("tbody tr").length, 1);
      $("back").click();
      $("run").click();
      assert.match($("error").textContent, /Word/);
      function drop(id, name, data) {
        $(id).ondrop({
          preventDefault() {},
          dataTransfer: {
            files: [
              {
                name,
                size: data.length,
                arrayBuffer: async () => data.slice().buffer,
              },
            ],
          },
        });
      }
      drop("pdfzone", "x.pdf", exported);
      drop("wordzone", "x.docx", original);
      await $("run").onclick();
      assert.equal($("error").textContent, "");
      assert.equal(w.document.querySelectorAll("tbody tr").length, 4);
      $("back").click();
      $("list").click();
      $("urls").value = root + "/Portfolio";
      await $("run").onclick();
      assert.equal(w.document.querySelectorAll(".Found").length, 1);
      $("back").click();
      $("reset").click();
      assert.equal($("urls").value, "");
    } finally {
      w.close();
    }
  },
);
