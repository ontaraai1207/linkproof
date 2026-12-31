Thanks to @GudavalliAchyuth for adding **Clear list** while keeping the PDF selected.

LinkProof now includes an installable CLI package, a short example task and direct links to share feedback or pick up a first contribution. The feedback link opens a public GitHub form. It sends no report data automatically.

Install the command in a project with Node 22.14+ and npm. This downloads the versioned package directly from GitHub Releases.

~~~sh
npm install --save-dev https://github.com/ontaraai1207/linkproof/releases/download/v1.0.1/linkproof-1.0.1.tgz
npx --no-install linkproof --help
~~~

Compare a Word document or a list of URLs with a PDF. Download **LinkProof.html** and open it locally, or choose **Try an example** in the browser. This release handles split Word hyperlink instructions, reports missing and extra destinations, and exports JSON and HTML. It never contacts the linked sites.

[Try the app](https://ontaraai1207.github.io/linkproof/) · [Benchmark methods and results](https://github.com/ontaraai1207/linkproof/blob/v1.0.1/BENCHMARKS.md)
