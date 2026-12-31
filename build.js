import { build } from "esbuild";
import { readFileSync as read, writeFileSync, mkdirSync } from "node:fs";
import { escape } from "./report.js";

const bundle = await build({
  entryPoints: ["app.js"],
  bundle: true,
  write: false,
  format: "iife",
  minify: true,
  target: "es2023",
  legalComments: "inline",
});
const licenses = [
  "LICENSE",
  "node_modules/pdfjs-dist/LICENSE",
  "node_modules/@xmldom/xmldom/LICENSE",
  "node_modules/jszip/LICENSE.markdown",
  "node_modules/pako/LICENSE",
  "node_modules/setimmediate/LICENSE.txt",
]
  .map((file) => file + "\n" + read(file, "utf8").split("The GPL License")[0])
  .join("\n\n");
const page = read("template.html", "utf8")
  .replace("/*STYLE*/", () => read("style.css", "utf8"))
  .replace(
    "</dialog>",
    () =>
      '<details><summary>Open-source licenses</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
      escape(licenses) +
      "</pre></details></dialog>",
  )
  .replace("/*APP*/", () =>
    bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
  );
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", page);

mkdirSync("docs",{recursive:true});
writeFileSync("docs/index.html",page);
