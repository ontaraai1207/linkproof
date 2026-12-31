# LinkProof

**[Try a one-minute task](https://ontaraai1207.github.io/linkproof/)** · [Share feedback](https://github.com/ontaraai1207/linkproof/issues/new?template=feedback.yml) · [Contribute](https://github.com/ontaraai1207/linkproof/blob/main/CONTRIBUTING.md)

Try **Needs review**, then search for `/old` to see the changed destination. Search is case-insensitive and includes both versions of a URL. The count updates as you type. Exports always include every row.

Choose Try an example, then filter by Needs review. Can you tell which link vanished and which destination changed?

[Open LinkProof](https://ontaraai1207.github.io/linkproof/) · [Benchmarks](BENCHMARKS.md) · [Releases](https://github.com/ontaraai1207/linkproof/releases)

![Desktop preview](docs/preview.jpg)

**Did your links survive the PDF export?** Check a Word document or a list of URLs against the clickable destinations embedded in a PDF. Works offline, including when you open the app directly from disk.

[Download the standalone app](https://github.com/ontaraai1207/linkproof/raw/refs/heads/main/dist/index.html) · [Report a problem](https://github.com/ontaraai1207/linkproof/issues)

## Why I built this

I'm [Monika](https://github.com/ontaraai1207). The part of a PDF export I find easy to miss is a link that still looks like a link. The text is blue, the underline is there, and the destination is gone. A checker that starts with the PDF alone has no way to know what was meant to be there.

I built LinkProof to compare the two sides of that export. You can check a résumé, a proposal or a reading list without giving someone else a copy of it.

## Try it

1. Save [dist/index.html](dist/index.html) using GitHub's **Download raw file** button. Open the saved HTML file in a recent desktop browser. No installation or account required.
2. Choose **Try an example** to explore a simulated report, or drop your original DOCX and exported PDF into the two boxes. For Canva or another editor, choose **URL list** and paste one full destination per line.
3. Select **Check links**. Filter by **Needs review** and check the page numbers. Download the full report as HTML for reading or JSON for automation. **New check** keeps the inputs for another export. **Clear** removes them.

| Result | What to do |
| --- | --- |
| Found | The destination appears in a PDF annotation. Check placement if it matters. |
| Missing | Look for a dropped link or one that became plain text. Try exporting instead of printing to PDF. |
| Possible change | The same unique label pointed somewhere else. Compare both URLs before editing. |
| Extra | Check a destination that appears only in the PDF or occurs more often than expected. |

## What the comparison means

LinkProof reads ordinary external Word hyperlinks, including common header, footer, note, drawing and simple field cases. It inspects PDF link annotations and estimates their labels from text positions. A label that occurs once on each side gets priority. Remaining URLs are paired one occurrence at a time using the JavaScript URL parser. Paths, queries and fragments matter. Manual lists match by destination only.

The app never visits the URLs, tests server responses or edits your files. Reports contain destinations and labels. Review them before sharing. The app uses inline scripts and styles, with network connections blocked by its content policy.

- Supports HTTP, HTTPS, mailto and tel. Internal bookmarks, plain text, complex fields, unusual encodings, encrypted files and interactive forms are outside the main scope.
- A wrapped link can create several annotations. A recurring Word header may appear on many PDF pages. Labels are approximate, especially with rotated or overlapping text. Manually check important links in the destination viewer.
- Maximum 32 MiB per file, 500 PDF pages and 16 MiB of selected Word XML. Use trusted documents. Large files can pause the interface during parsing.

## Install the CLI from GitHub

Install the command in a project with Node 22.14+ and npm. This downloads the versioned package directly from GitHub Releases.

~~~sh
npm install --save-dev https://github.com/ontaraai1207/linkproof/releases/download/v1.0.2/linkproof-1.0.2.tgz
npx --no-install linkproof --help
~~~

[Contributor guide](CONTRIBUTING.md) · [Report a bug](https://github.com/ontaraai1207/linkproof/issues/new?template=bug.yml)

## Build and test

Use Node.js 22.14+ (tested on Node 24). Installing dependencies needs an internet connection. Running the built app does not.

~~~sh
npm ci
npm test
npm run build
~~~

The build generates a self-contained HTML file, including PDF.js, JSZip, xmldom and license notices. Tests generate synthetic files locally and exercise the bundled interface in jsdom.

## Command line

~~~sh
node cli.js original.docx export.pdf > report.json
node cli.js links.txt export.pdf --html > report.html
~~~

Exit code 0 means all expected destinations were found with no extras or warnings, 1 means review the report, and 2 indicates invalid input or a processing error. Diagnostics go to stderr.

## Contributing

If you find a mismatch, please share a minimal example made with fake links and mention the editor and export method. Keep personal documents out of public issues. Run the tests and rebuild the standalone app after changing the source.

MIT licensed. Third-party code retains its own licenses.
