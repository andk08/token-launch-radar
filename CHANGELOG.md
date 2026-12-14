# Changelog

All notable changes to Token Launch Radar are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-15

### Added

- Unit tests for the radar-2 model (`test/model.test.ts`), run with `npm test`.
- Synthetic example snapshot (`examples/snapshot.json`) and its deterministic generator, so
  the tool can be tried without a sealed snapshot.
- `package.json` with `test` and `demo` scripts (still zero dependencies).
- `CONTRIBUTING.md`, `SECURITY.md`, issue templates, and a pull request template.
- README: screenshot, features, quick start, snapshot format, and development sections.

### Changed

- LICENSE copyright holder is now the maintainer (`andk08`).

## [0.1.0] - 2026-11-19

### Added

- Initial release: radar-2 implied-value model, ranked board, six-step farm plans, and the
  static dashboard, built for the make.fun `token-radar-01` bounty.
