export const escape = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const note =
  "Found means the destination appears in a PDF link annotation. Possible changes use unique matching labels. Repeated headers and wrapped links can change counts. Websites are never contacted.";
export function table(rows) {
  return (
    "<table><thead><tr><th>Result</th><th>Link &amp; destination</th><th>PDF page</th></tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          '<tr><td><span class="tag ' +
          escape(r.status.split(" ")[0]) +
          '">' +
          escape(r.status) +
          "</span></td><td><b>" +
          escape(r.label) +
          "</b><div>" +
          escape(r.expected || r.actual) +
          "</div>" +
          (r.status === "Possible change"
            ? "<div>PDF → " + escape(r.actual) + "</div>"
            : "") +
          "</td><td>" +
          (r.page || "—") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
export function html(r) {
  return (
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;"><title>LinkProof report</title><style>body{max-width:920px;margin:auto;padding:4%;font:16px/1.6 system-ui;color:#173f37}table{width:100%;text-align:left;border-collapse:collapse}td,th{border-bottom:1px solid #ccdcd6;padding:10px;overflow-wrap:anywhere}td:nth-child(2){width:60%}.Found{color:#076945}.Missing,.Possible{color:#ad3526}div{font-size:14px}</style><h1>LinkProof · ' +
    (r.demo ? "Example " : "") +
    "Link report</h1><p>" +
    r.expected +
    " expected · " +
    r.annotations +
    " PDF annotations · " +
    r.pages +
    " pages</p>" +
    r.warnings.map((w) => "<p>" + escape(w) + "</p>").join("") +
    table(r.rows) +
    "<p>" +
    note +
    "</p>"
  );
}
