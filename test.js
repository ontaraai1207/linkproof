import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import JSZip from "jszip";
import { JSDOM } from "jsdom";
import { inspect, compare, checklist, word } from "./core.js";
import { html } from "./report.js";
import {root, labels, original, exported, docx, pdf} from "./fixtures.js";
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
      assert.equal($("visible-count").getAttribute("role"), "status");
      assert.equal($("visible-count").textContent, "Showing 5 of 5 links");
      const summary = $("summary").textContent;
      $("filter").value = "Needs review";
      $("filter").dispatchEvent(new w.Event("change"));
      assert.equal(w.document.querySelectorAll("tbody tr").length, 3);
      assert.equal($("visible-count").textContent, "Showing 3 of 5 links");
      assert.equal($("summary").textContent, summary);
      $("search").value = "BLOG";
      $("search").dispatchEvent(new w.Event("input"));
      let matched = w.document.querySelectorAll("tbody tr");
      assert.equal(matched.length, 1);
      assert.equal($("visible-count").textContent, "Showing 1 of 5 links");
      const changedRow = matched[0].textContent;
      assert.match(changedRow, /https:\/\/example\.org\/blog/);
      assert.match(changedRow, /https:\/\/example\.org\/old/);
      $("search").value = "/old";
      $("search").dispatchEvent(new w.Event("input"));
      matched = w.document.querySelectorAll("tbody tr");
      assert.equal(matched.length, 1);
      assert.equal($("visible-count").textContent, "Showing 1 of 5 links");
      assert.equal(matched[0].textContent, changedRow);
      $("search").value = "";
      $("search").dispatchEvent(new w.Event("input"));
      assert.equal($("filter").value, "Needs review");
      assert.equal(w.document.querySelectorAll("tbody tr").length, 3);
      assert.equal($("visible-count").textContent, "Showing 3 of 5 links");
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
      assert.ok($("clear-list").hidden);
      $("list").click();
      assert.equal($("clear-list").hidden, false);
      $("urls").value = root + "/Portfolio";
      await $("run").onclick();
      assert.equal(w.document.querySelectorAll(".Found").length, 1);
      const total = w.document.querySelectorAll("tbody tr").length;
      $("filter").value = "Missing";
      $("filter").dispatchEvent(new w.Event("change"));
      assert.equal(w.document.querySelectorAll("tbody tr").length, 0);
      assert.equal($("visible-count").textContent, `Showing 0 of ${total} links`);
      $("back").click();
      $("urls").value = "invalid";
      await $("run").onclick();
      assert.ok($("error").textContent);
      $("clear-list").click();
      assert.equal($("urls").value, "");
      assert.equal($("error").textContent, "");
      assert.equal(w.document.activeElement, $("urls"));
      $("urls").value = root + "/Portfolio\n" + root + "/missing";
      await $("run").onclick();
      assert.equal($("error").textContent, "");
      assert.equal(w.document.querySelectorAll(".Found").length, 1);
      assert.equal(w.document.querySelectorAll(".Missing").length, 1);
      $("back").click();
      $("reset").click();
      assert.equal($("urls").value, "");
    } finally {
      w.close();
    }
  },
);

test("Word field codes split across styled runs keep their full target",async()=>{
 const zip=new JSZip()
 zip.file("word/document.xml",'<w:document xmlns:w="urn:word"><w:body><w:fldChar w:fldCharType="begin"/><w:instrText>HYPER</w:instrText><w:instrText>LINK "https://example.org/spl</w:instrText><w:instrText>it"</w:instrText><w:fldChar w:fldCharType="separate"/><w:t>Site</w:t><w:fldChar w:fldCharType="end"/></w:body></w:document>')
 const r=await word(await zip.generateAsync({type:'uint8array'}))
 assert.deepEqual(r.links.map(x=>x.url),['https://example.org/split'])
})
