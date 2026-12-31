import { inspect, compare } from "./core.js";
import { html, table, note } from "./report.js";
const $ = (id) => document.getElementById(id);
let manual = false,
  report,
  revision = 0;
const files = {};
function theme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("theme").setAttribute(
    "aria-label",
    dark ? "Switch to light theme" : "Switch to dark theme",
  );
  $("theme").innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
    (dark
      ? '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
      : '<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>') +
    "</svg>";
}
theme(globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches || false);
$("theme").onclick = () =>
  theme(!document.documentElement.classList.contains("dark"));
$("help").onclick = () => document.querySelector("dialog").showModal();
$("close").onclick = () => document.querySelector("dialog").close();
function invalidate() {
  revision++;
  $("error").textContent = "";
  $("run").disabled = false;
  $("run").innerHTML = "Check links <span>→</span>";
}
function mode(list) {
  invalidate();
  manual = list;
  $("wordzone").hidden = list;
  $("urls").hidden = !list;
  $("clear-list").hidden = !list;
  $("doc").setAttribute("aria-pressed", !list);
  $("list").setAttribute("aria-pressed", list);
}
$("doc").onclick = () => mode(false);
$("list").onclick = () => mode(true);
$("urls").oninput = invalidate;
$("clear-list").onclick = () => {
  invalidate();
  $("urls").value = "";
  $("urls").focus();
};
const clear = [];
for (const [key, ext] of [
  ["wordzone", "docx"],
  ["pdfzone", "pdf"],
]) {
  const zone = $(key),
    picker = zone.querySelector("input"),
    title = zone.querySelector("b"),
    link = zone.querySelector("u");
  const initial = title.textContent;
  function set(file) {
    invalidate();
    if (
      file &&
      (!file.name.toLowerCase().endsWith("." + ext) ||
        file.size > 32 * 1024 ** 2 ||
        !file.size)
    ) {
      $("error").textContent =
        "Choose a nonempty ." + ext + " file up to 32 MiB.";
      file = null;
    }
    files[key] = file;
    zone.classList.toggle("ready", !!file);
    title.textContent = file ? file.name : initial;
    link.textContent = file
      ? "Replace file · " + Math.ceil(file.size / 1024) + " KiB"
      : "Choose " + ext.toUpperCase();
    picker.value = "";
  }
  clear.push(() => set(null));
  picker.onchange = () => set(picker.files[0]);
  zone.ondragover = (e) => {
    e.preventDefault();
    zone.classList.add("over");
  };
  zone.ondragleave = () => zone.classList.remove("over");
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove("over");
    set(e.dataTransfer.files[0]);
  };
}
document.ondragover = document.ondrop = (e) => e.preventDefault();
$("reset").onclick = () => {
  clear.forEach((fn) => fn());
  $("urls").value = "";
};
$("back").onclick = () => {
  invalidate();
  $("inputs").hidden = false;
  $("report").hidden = true;
  $("results").replaceChildren();
  report = null;
  $("run").focus();
};
function show(r) {
  report = r;
  $("inputs").hidden = true;
  $("report").hidden = false;
  $("title").textContent = r.demo ? "Example report" : "Link report";
  $("summary").innerHTML = ["Found", "Missing", "Possible change", "Extra"]
    .map(
      (k) =>
        "<div><b>" +
        r.rows.filter((x) => x.status === k).length +
        "</b>" +
        k +
        "</div>",
    )
    .join("");
  $("warnings").textContent = r.warnings.join(" ");
  $("note").textContent = note;
  $("filter").selectedIndex = 0;
  $("search").value = "";
  render();
  $("title").focus();
}
function render() {
  const value = $("filter").value;
  const query = $("search").value.trim().toLowerCase();
  const rows = report.rows.filter(
    (r) =>
      (value === "All links" ||
      (value === "Needs review" ? r.status !== "Found" : r.status === value)) &&
      (!query || [r.label, r.expected, r.actual].some(
        (field) => field?.toLowerCase().includes(query),
      )),
  );
  const total = report.rows.length;
  $("visible-count").textContent =
    `Showing ${rows.length} of ${total} ${total === 1 ? "link" : "links"}`;
  $("results").innerHTML = rows.length
    ? table(rows)
    : query ? "<p>No matching links. Clear the search or change the filter.</p>"
    : "<p>No links in this category.</p>";
}
$("filter").onchange = render;
$("search").oninput = render;
$("demo").onclick = () => {
  invalidate();
  const portfolio = { label: "Portfolio", url: "https://example.org/work" },
    email = { label: "Email", url: "mailto:hello@example.org" },
    blog = { label: "Blog", url: "https://example.org/blog" };
  show({
    ...compare(
      {
        links: [
          portfolio,
          email,
          blog,
          { label: "Case study", url: "https://example.org/case" },
        ],
        warnings: [],
      },
      {
        pages: 2,
        warnings: [],
        links: [
          { ...portfolio, page: 1 },
          { ...email, page: 1 },
          { ...blog, url: "https://example.org/old", page: 2 },
          { label: "Archive", url: "https://example.org/archive", page: 2 },
        ],
      },
    ),
    demo: true,
  });
};
$("run").onclick = async () => {
  invalidate();
  const id = revision;
  try {
    if (manual ? !$("urls").value.trim() : !files.wordzone)
      throw Error(
        manual
          ? "Paste your expected links first."
          : "Choose your original Word document first.",
      );
    if (!files.pdfzone) throw Error("Choose the exported PDF to compare.");
    $("run").disabled = true;
    $("run").textContent = "Checking…";
    const [a, b] = await Promise.all([
      manual ? $("urls").value : files.wordzone.arrayBuffer(),
      files.pdfzone.arrayBuffer(),
    ]);
    const result = await inspect(a, b);
    if (id === revision) {
      invalidate();
      show(result);
    }
  } catch (e) {
    if (id === revision) {
      invalidate();
      $("error").textContent = e.message;
    }
  }
};
for (const format of ["json", "html"])
  $(format).onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [format === "html" ? html(report) : JSON.stringify(report, null, 2)],
        { type: format === "html" ? "text/html" : "application/json" },
      ),
    );
    a.download = "LinkProof" + (report.demo ? "-example" : "") + "." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
