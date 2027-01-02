# Help improve LinkProof

## Try it without writing code

[Open the sample](https://ontaraai1207.github.io/linkproof/). Choose Try an example, then filter by Needs review. Can you tell which link vanished and which destination changed? [Tell me where you got stuck](https://github.com/ontaraai1207/linkproof/issues/new?template=feedback.yml). A single sentence is useful. Please use fictional data.

## Your first pull request

1. [Share an export result](https://github.com/ontaraai1207/linkproof/issues/4) or start with a reproducible difference between the PDF and the report. A tiny fictional example with your editor, export method and expected link count is enough. [Check existing issues](https://github.com/ontaraai1207/linkproof/issues) before coding.
2. Fork the repository and create a branch. Use Node 24 and run `npm ci` followed by `npm test`.
3. Make one focused change and add a regression test. Keep processing local. Run `npm run build`, then copy `dist/index.html` to `docs/index.html`.
4. For UI changes, run `npx playwright install chromium` and `npm run browser`. Check keyboard navigation and narrow screens. Review screenshot changes before committing.
5. Open a PR with the issue number, the failing example and what you tested. Small documentation corrections are welcome too.

## Reporting problems

[Report a bug](https://github.com/ontaraai1207/linkproof/issues/new?template=bug.yml) with the smallest example that shows it. Public issues and PRs should never contain real private data. Use GitHub private reporting if available for sensitive findings.
