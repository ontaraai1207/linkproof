#!/usr/bin/env node
import { readFile, stat } from "node:fs/promises";
import { html } from "./report.js";
async function run() {
  const [a, b, format = "--json", ...rest] = process.argv.slice(2);
  if (a==="--help" || a==="-h") { console.log("Usage: linkproof source.docx|urls.txt export.pdf [--json|--html]"); return; }
  if (
    !a ||
    !b ||
    !["--html", "--json"].includes(format) ||
    rest.length ||
    !/\.(docx|txt)$/i.test(a) ||
    !b.toLowerCase().endsWith(".pdf")
  )
    throw Error(
      "Usage: node cli.js source.docx|urls.txt export.pdf [--json|--html]",
    );
  for (const file of [a, b])
    if ((await stat(file)).size > 32 * 1024 ** 2)
      throw Error("Maximum 32 MiB per file.");
  console.log = console.error;
  const { inspect } = await import("./core.js");
  const r = await inspect(
    await readFile(a, /.txt$/i.test(a) ? "utf8" : null),
    await readFile(b),
  );
  process.stdout.write(
    (format === "--html" ? html(r) : JSON.stringify(r, null, 2)) + "\n",
  );
  if (r.warnings.length || r.rows.some((x) => x.status !== "Found"))
    process.exitCode = 1;
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 2;
});
