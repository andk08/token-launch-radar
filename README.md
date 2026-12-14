# Token Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/andk08/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/andk08/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Which protocol launches next — and what would its token be worth? Token Launch Radar reads a
snapshot of DeFi protocols, prices every pre-token protocol the way the market already prices
live tokens, ranks them by that implied value, and gives a step-by-step farm plan for each one.

![Token Launch Radar board](screenshots/1-board.jpg)

## Features

- **Implied-value model (radar-2)** — every multiple is computed from the snapshot at run
  time. No protocol, category, or number is ever hand-tuned.
- **Ranked board** — every rankable pre-token protocol, strongest first, with the full value
  breakdown behind each row.
- **Farm plans** — six concrete steps per protocol, derived from its own category, TVL tier,
  and age. Every step states what it costs and how long it takes.
- **Static dashboard** — search, filter by category or chain, sort, and open a protocol's
  detail view. No build step, no network calls, no dependencies.
- **Deterministic output** — the same snapshot always writes the same bytes.
- **Zero dependencies** — Node.js standard library only.

## Quick start

Requires Node.js 22.18 or later. Nothing to install.

```sh
git clone https://github.com/andk08/token-launch-radar.git
cd token-launch-radar

# Run it on the bundled synthetic example snapshot
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input examples/snapshot.json

# Open the dashboard
open out/dashboard/index.html   # or just double-click the file
```

`main.ts` writes `board.json`, `data.js`, `dashboard/`, `screenshots/`, and `dossier.json`
into the output directory. The dashboard loads `../data.js`, so keep the output folder
together as generated.

To score your own data, pass any snapshot in the same shape as
[`examples/snapshot.json`](examples/snapshot.json) (see [Snapshot format](#snapshot-format)),
either as a file or as a directory containing `snapshot.json`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json|directory>
```

## The model (radar-2)

```
implied value = TVL × category multiple × growth × maturity
```

- **Category multiple** — the median market-cap-to-TVL ratio of the live-token protocols in
  the same category (at least three of them), or the median across every live token when the
  category has too few to price against. It is computed from the snapshot at run time: no
  name, category, or protocol is ever given a number by hand.
- **Growth** — the protocol's seven-day TVL change, clamped to −50%…+100% and weighted 0.6.
- **Maturity** — how long the protocol has run with no token, with diminishing returns
  (square root over four years; an unknown listing date counts as one year).

The board ranks every pre-token protocol that is not a wrapped, staked, or bridged product of
a token that already trades, not an exchange, and not a versioned pool. The watchlist in the
snapshot is the floor, never the ceiling: the board adds every other rankable pre-token
protocol below it. Live-token protocols are set aside and shown with the market's own
capitalisation, never mixed into the ranking.

A protocol is shown as pre-token when its DefiLlama record carries no token. That record is
not proof it has none. An implied value is this radar's estimate, and it says nothing about
whether or when a token will be issued. Nothing here is financial advice.

## Farm plans

Each row carries six steps, built from the protocol's own record: its category picks the
action, its TVL tier picks the capital, its age picks the holding time. Every step states
what it costs and how long it takes. Never pay to claim an airdrop.

## Snapshot format

```jsonc
{
  "as_of": "2026-12-15",          // snapshot date, YYYY-MM-DD
  "source": "DefiLlama",          // where the data came from
  "floor_usd": 1000000,           // minimum TVL the snapshot covers
  "watchlist": ["protocol-slug"], // slugs that must appear on the board
  "protocols": [
    {
      "slug": "protocol-slug",
      "name": "Protocol Name",
      "category": "Lending",      // or null
      "chains": ["Ethereum"],
      "tvl_usd": 123456789,
      "change_7d": 4.2,           // percent, or null
      "mcap_usd": null,           // null + no gecko_id/symbol = pre-token
      "listed_at": "2024-01-01",  // or null
      "gecko_id": null,
      "symbol": null
    }
  ]
}
```

The bundled [`examples/snapshot.json`](examples/snapshot.json) is synthetic demo data,
generated deterministically by
[`examples/make-example-snapshot.ts`](examples/make-example-snapshot.ts). It is not market data.

## Development

```sh
npm test        # model unit tests (node:test, no dependencies)
npm run demo    # build the board + dashboard from the example snapshot into out/
```

## Layout

```
main.ts                  the entrypoint: snapshot in, board + dashboard + dossier out
lib/model.ts             the radar-2 model, the farm plans, and the board checks
vendor/makefun-board.ts  make.fun's dossier library (vendored, as the kit ships it)
dashboard/               index.html, app.css, app.js — a static page, no network
screenshots/             board, detail view, and filtered view
examples/                synthetic example snapshot + its generator
test/                    unit tests for the model
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to get
set up, and [SECURITY.md](SECURITY.md) for reporting vulnerabilities privately.

## Maintainer

Maintained by [@andk08](https://github.com/andk08). Originally built for the
[make.fun](https://make.fun/bounty/token-radar-01) bounty **Build the best token launch
radar** (`token-radar-01`), and kept maintained as an open-source tool since.

## License

MIT. See [LICENSE](LICENSE).
