Thanks to @09b2 for the accessible filtered count in #5.

Search labels, original destinations and PDF destinations together with any status filter. The count tracks visible rows. JSON and HTML downloads still include the whole report.

Install the command in a project with Node 22.14+ and npm. This downloads the versioned package directly from GitHub Releases.

~~~sh
npm install --save-dev https://github.com/ontaraai1207/linkproof/releases/download/v1.0.2/linkproof-1.0.2.tgz
npx --no-install linkproof --help
~~~

Compare a Word document or a list of URLs with a PDF. Download **LinkProof.html** and open it locally, or choose **Try an example** in the browser. This release handles split Word hyperlink instructions, reports missing and extra destinations, and exports JSON and HTML. It never contacts the linked sites.

[Try the app](https://ontaraai1207.github.io/linkproof/) · [Benchmark methods and results](https://github.com/ontaraai1207/linkproof/blob/v1.0.2/BENCHMARKS.md)
