# Security Policy

## Reporting a vulnerability

Please do **not** open a public issue for security problems.

Instead, report privately through GitHub: go to the repository's **Security** tab and choose
**Report a vulnerability**. That opens a private advisory only the maintainer can see.

Please include:

- a description of the issue and its impact,
- steps to reproduce it (a minimal snapshot or input file helps a lot),
- the version or commit you tested.

## Scope

Token Launch Radar is a local, offline tool: it reads a snapshot file you give it and writes
a board and a static dashboard. It holds no keys, signs nothing, and makes no network calls.
The most relevant reports are therefore things like:

- snapshot input that escapes the output directory or writes unexpected files,
- dashboard output that injects unescaped snapshot data into the page,
- crashes or hangs on malformed snapshots that should be refused cleanly.

## Response

Reports are reviewed on a best-effort basis by the maintainer. Fixes land on `master` and are
noted in [CHANGELOG.md](CHANGELOG.md).
