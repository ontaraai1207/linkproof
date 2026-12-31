import JSZip from "jszip";
import { DOMParser } from "@xmldom/xmldom";
import { getDocument } from "pdfjs-dist/build/pdf.mjs";
import "pdfjs-dist/build/pdf.worker.mjs";

function canonical(s) {
  if (!/^(https?:\/\/|mailto:|tel:)\S+/i.test(s.trim())) return "";
  try {
    return new URL(s.trim()).href;
  } catch {
    return "";
  }
}
export function checklist(s) {
  const links = [];
  s.split(/\r?\n/).forEach((line, i) => {
    const url = line.trim();
    if (!url) return;
    if (!canonical(url) || /\s/.test(url))
      throw Error(
        "Check line " +
          (i + 1) +
          ". Use one complete http, https, mailto or tel address per line.",
      );
    links.push({ url, label: "Line " + (i + 1) });
  });
  return { links, warnings: [] };
}
function elements(root, tag) {
  return Array.from(root.getElementsByTagNameNS("*", tag));
}
async function xml(entry, budget) {
  const chunks = [];
  await new Promise((resolve, reject) => {
    const stream = entry.internalStream("uint8array");
    stream
      .on("data", (part) => {
        budget.left -= part.length;
        if (budget.left < 0) {
          stream.pause();
          reject(Error("Word XML exceeds 16 MiB. Try a smaller document."));
        } else chunks.push(part);
      })
      .on("error", reject)
      .on("end", resolve)
      .resume();
  });
  const data = new Uint8Array(chunks.reduce((n, x) => n + x.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.length;
  }
  const text = new TextDecoder(
    data[0] === 255 ? "utf-16le" : data[0] === 254 ? "utf-16be" : "utf-8",
  ).decode(data);
  if (/<!DOCTYPE/i.test(text)) throw Error("Unsupported XML declaration.");
  return new DOMParser({
    onError() {
      throw Error("Invalid Word XML.");
    },
  }).parseFromString(text, "application/xml");
}
export async function word(bytes) {
  const zip = await JSZip.loadAsync(bytes).catch(() => {
    throw Error("Cannot read DOCX. Use an unencrypted Word document.");
  });
  if (!zip.file("word/document.xml"))
    throw Error("This file is not a standard DOCX document.");
  const links = [],
    warnings = new Set(),
    budget = { left: 16 * 1024 * 1024 };
  for (const file of Object.keys(zip.files).filter((x) =>
    /^word\/(document|header\d+|footer\d+|footnotes|endnotes)\.xml$/.test(x),
  )) {
    const rel = zip.file(file.replace("word/", "word/_rels/") + ".rels");
    const targets = new Map();
    if (rel)
      for (const x of elements(await xml(rel, budget), "Relationship")) {
        if (x.getAttribute("Type")?.endsWith("/hyperlink"))
          targets.set(x.getAttribute("Id"), x.getAttribute("Target"));
      }
    const doc = await xml(zip.file(file), budget);
    function add(url, label) {
      if (canonical(url || ""))
        links.push({
          url,
          label: label.trim() || "Unlabelled link",
          part: file,
        });
      else warnings.add("Some Word targets were unresolved or unsupported.");
    }
    for (const node of elements(doc, "hyperlink")) {
      const id = Array.from(node.attributes).find(
        (a) => a.localName === "id",
      )?.value;
      if (!id) continue;
      const target = targets.get(id),
        anchor = Array.from(node.attributes).find(
          (a) => a.localName === "anchor",
        )?.value;
      add(
        anchor && target && !target.includes("#")
          ? target + "#" + anchor
          : target,
        elements(node, "t")
          .map((n) => n.textContent)
          .join(""),
      );
    }
    for (const node of elements(doc, "hlinkClick")) {
      const id = Array.from(node.attributes).find(
        (a) => a.localName === "id",
      )?.value;
      if (id) add(targets.get(id), "Image");
    }
    // Word can split a field instruction across multiple formatting runs.
    const stack=[]
    function readField(field){
      if(!/^\s*HYPERLINK\b/i.test(field))return
      const match=field.match(/^\s*HYPERLINK\s+(?:"([^"]+)"|([^\s"]+))/i)
      if(match && !match[2]?.startsWith("\\")) add(match[1]||match[2],"Word field")
      else warnings.add("Check a complex Word field manually.")
    }
    for(const node of elements(doc,"*")){
      const attr=k=>Array.from(node.attributes).find(a=>a.localName===k)?.value
      if(node.localName==="fldSimple")readField(attr("instr")||"")
      if(node.localName==="fldChar"){
        const kind=attr("fldCharType")
        if(kind==="begin")stack.push("")
        if(kind==="separate"&&stack.length){readField(stack.at(-1));stack[stack.length-1]=""}
        if(kind==="end"&&stack.length)readField(stack.pop())
      }
      if(node.localName==="instrText"){
        if(stack.length)stack[stack.length-1]+=node.textContent
        else readField(node.textContent)
      }
    }
    if(stack.length)warnings.add("A Word field was incomplete.")

  }
  return { links, warnings: [...warnings] };
}

export async function pdf(bytes) {
  const job = getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    useWorkerFetch: false,
    disableFontFace: true,
    verbosity: 0,
  });
  try {
    const doc = await job.promise;
    if (doc.numPages > 500) throw Error("PDF exceeds 500 pages.");
    const links = [],
      warnings = new Set();
    for (let page = 1; page <= doc.numPages; page++) {
      const p = await doc.getPage(page);
      const annotations = (
        await p.getAnnotations({ intent: "display" })
      ).filter((a) => a.subtype === "Link");
      let items = [];
      if (annotations.length)
        try {
          items = (await p.getTextContent()).items.filter((t) => t.str?.trim());
        } catch {
          warnings.add("Some PDF labels could not be read.");
        }
      for (const a of annotations) {
        const url = a.unsafeUrl || a.url;
        if (!url || !canonical(url)) {
          if (!a.dest) warnings.add("Some PDF actions were unsupported.");
          continue;
        }
        const [x, y, X, Y] = a.rect;
        if (X <= x || Y <= y) {
          warnings.add("A link with no visible area was skipped.");
          continue;
        }
        const label = items
          .filter((t) => {
            const cx = t.transform[4] + t.width / 2,
              cy = t.transform[5] + t.height * 0.35;
            return cx >= x - 1 && cx <= X + 1 && cy >= y - 1 && cy <= Y + 1;
          })
          .map((t) => t.str)
          .join(" ")
          .trim();
        links.push({ url, label, page });
      }
      p.cleanup();
    }
    return { links, warnings: [...warnings], pages: doc.numPages };
  } catch (e) {
    throw Error(
      e.name === "PasswordException"
        ? "Unlock the PDF before checking."
        : e.message.includes("500 pages")
          ? e.message
          : "Cannot read this PDF. Try exporting it again.",
    );
  } finally {
    await job.destroy();
  }
}

const clean = (s) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();
function grouped(list, key) {
  const map = new Map();
  for (const item of list) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  return map;
}
export function compare(source, output, manual = false) {
  const expected = source.links,
    actual = output.links;
  if (!expected.length)
    throw Error("No supported source links found. Try a URL list instead.");
  const rows = [],
    used = new Set(),
    matched = new Map();
  const left = grouped(expected, (l) => clean(l.label)),
    right = grouped(actual, (l) => clean(l.label));
  // Only pair changed targets when both documents have a single matching label.
  if (!manual)
    for (const [key, group] of left) {
      const found = right.get(key);
      if (
        key &&
        group.length === 1 &&
        found?.length === 1 &&
        !["image", "word field", "unlabelled link"].includes(key)
      ) {
        matched.set(group[0], found[0]);
        used.add(found[0]);
      }
    }
  const available = grouped(
    actual.filter((a) => !used.has(a)),
    (l) => canonical(l.url),
  );
  for (const a of available.values()) a.reverse();
  for (const e of expected) {
    const a = matched.get(e) || available.get(canonical(e.url))?.pop();
    if (a) used.add(a);
    rows.push({
      status: !a
        ? "Missing"
        : canonical(a.url) === canonical(e.url)
          ? "Found"
          : "Possible change",
      label: e.label,
      expected: e.url,
      actual: a?.url || "",
      page: a?.page || null,
      part: e.part || "",
    });
  }
  for (const a of actual)
    if (!used.has(a))
      rows.push({
        status: "Extra",
        label: a.label || "PDF link",
        expected: "",
        actual: a.url,
        page: a.page,
      });
  return {
    expected: expected.length,
    annotations: actual.length,
    pages: output.pages,
    warnings: [...source.warnings, ...output.warnings],
    rows,
  };
}
export async function inspect(source, output) {
  const manual = typeof source === "string";
  if (
    (manual ? new TextEncoder().encode(source).length : source.byteLength) > 32 * 1024 * 1024 ||
    output.byteLength > 32 * 1024 * 1024
  )
    throw Error("Use files up to 32 MiB each.");
  return compare(
    manual ? checklist(source) : await word(source),
    await pdf(output),
    manual,
  );
}
