# Checking exported links

I sampled up to 60 distinct HTTP(S) strings per installed package README in lockfile versions. For each set, python-docx created a Word document and ReportLab independently drew a matching PDF. I left the first link as plain text and replaced the second destination while keeping its label. All four comparisons returned the expected status for every row.

| Source | Expected | Pages | Found | Missing | Possible change | CLI ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| pdf-lib | 60 | 3 | 58 | 1 | 1 | 808 |
| playwright | 33 | 2 | 31 | 1 | 1 | 778 |
| jsdom | 40 | 2 | 38 | 1 | 1 | 728 |
| pako | 20 | 1 | 18 | 1 | 1 | 746 |

Run `npm ci`, then `python benchmark.py` in an environment with python-docx and reportlab. Each timing includes one cold CLI process on Linux with Node 24. The source addresses are real documentation samples. The layouts and errors are controlled examples. This does not measure error rates in Microsoft Word or Canva exports.

The Chromium test uses a different DOCX and PDF pair and checks the exported JSON and HTML, the manual list, offline behavior and a 375 px layout. It runs with `npm run browser` after `npx playwright install chromium`.
