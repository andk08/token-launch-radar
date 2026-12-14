# Contributing to Token Launch Radar

Thanks for your interest in improving Token Launch Radar. Issues, bug reports, and pull
requests are all welcome.

## Getting set up

You need Node.js 22.18 or later. There are no dependencies to install.

```sh
git clone https://github.com/andk08/token-launch-radar.git
cd token-launch-radar
npm test        # run the model unit tests
npm run demo    # build the board + dashboard from the example snapshot into out/
```

Then open `out/dashboard/index.html` in a browser to see the result.

## Making changes

- Keep the model honest: every number in the ranking must be computed from the snapshot at
  run time. Do not hand-tune a multiple, a weight, or a value for a specific protocol or
  category.
- Keep output deterministic: the same snapshot must always write the same bytes. Avoid
  `Date.now()`, randomness, locale-dependent formatting, and unordered iteration in anything
  that reaches `board.json` or `data.js`.
- Add or update tests in `test/` for any change to `lib/model.ts`, and make sure `npm test`
  passes before opening a pull request.
- Match the existing style: TypeScript with explicit types, comments that explain *why*, and
  no new runtime dependencies without discussing it in an issue first.

## Reporting bugs

Open an issue with:

- what you ran (the exact command),
- the snapshot shape involved (a trimmed example is ideal — never paste private data),
- what you expected, and what happened instead.

For security issues, please follow [SECURITY.md](SECURITY.md) instead of opening a public
issue.

## Pull requests

- One logical change per pull request, with a short description of why.
- Unit tests and the demo build must pass (`npm test` and `npm run demo`).
- By contributing, you agree that your contributions are licensed under the MIT License, the
  same license as the project.
