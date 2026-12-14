// Unit tests for the radar-2 model. Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MODEL,
  ageDays,
  boardIssue,
  buildBoard,
  buildRadar,
  categoryMultiples,
  farmSteps,
  impliedValue,
  isPreToken,
  isRankable,
  joinStep,
  parseSnapshot,
  SnapshotError,
  type Snapshot,
  type SnapshotProtocol,
} from '../lib/model.ts';

function protocol(overrides: Partial<SnapshotProtocol> = {}): SnapshotProtocol {
  return {
    slug: 'example-protocol',
    name: 'Example Protocol',
    category: 'Lending',
    chains: ['Ethereum'],
    tvl_usd: 100_000_000,
    change_7d: 10,
    mcap_usd: null,
    listed_at: '2024-01-01',
    gecko_id: null,
    symbol: null,
    ...overrides,
  };
}

function live(slug: string, category: string, tvl: number, mcap: number): SnapshotProtocol {
  return protocol({ slug, name: slug, category, tvl_usd: tvl, mcap_usd: mcap, gecko_id: slug, symbol: 'EX' });
}

function snapshot(protocols: SnapshotProtocol[], watchlist: string[] = []): Snapshot {
  return { as_of: '2026-12-15', source: 'test', floor_usd: 1_000_000, protocols, watchlist };
}

test('ageDays counts whole days and refuses bad dates', () => {
  assert.equal(ageDays('2026-12-15', '2026-12-15'), 0);
  assert.equal(ageDays('2026-12-15', '2025-12-15'), 365);
  assert.equal(ageDays('2026-12-15', null), null);
  assert.equal(ageDays('2026-12-15', 'not-a-date'), null);
  assert.equal(ageDays('2026-12-15', '2027-01-01'), 0); // never negative
});

test('isPreToken needs no mcap, no gecko id, and no symbol', () => {
  assert.equal(isPreToken(protocol()), true);
  assert.equal(isPreToken(protocol({ mcap_usd: 1 })), false);
  assert.equal(isPreToken(protocol({ gecko_id: 'example' })), false);
  assert.equal(isPreToken(protocol({ symbol: 'EX' })), false);
});

test('isRankable excludes exchanges, bridges, staked and versioned products', () => {
  assert.equal(isRankable(protocol()), true);
  assert.equal(isRankable(protocol({ category: 'CEX' })), false);
  assert.equal(isRankable(protocol({ category: 'Bridge' })), false);
  assert.equal(isRankable(protocol({ category: 'Liquid Staking' })), false);
  assert.equal(isRankable(protocol({ name: 'Wrapped Example' })), false);
  assert.equal(isRankable(protocol({ name: 'Example V2' })), false);
  assert.equal(isRankable(protocol({ name: 'Binance Example' })), false);
  assert.equal(isRankable(protocol({ mcap_usd: 5 })), false); // already has a token
});

test('categoryMultiples takes the median ratio and needs three samples', () => {
  const snap = snapshot([
    live('a', 'Lending', 100, 100), // ratio 1
    live('b', 'Lending', 100, 200), // ratio 2
    live('c', 'Lending', 100, 900), // ratio 9 -> median 2
    live('d', 'Dexes', 100, 500), // only one Dexes sample
    protocol({ slug: 'pre' }), // pre-token rows never price the market
  ]);
  const { byCategory, global } = categoryMultiples(snap, MODEL.min_live_samples);
  assert.equal(byCategory.get('Lending'), 2);
  assert.equal(byCategory.has('Dexes'), false); // below the sample floor
  assert.equal(global, 3.5); // median of 1, 2, 5, 9
});

test('impliedValue clamps growth and prices TVL x multiple x growth x maturity', () => {
  const multiples = { byCategory: new Map([['Lending', 2]]), global: 1 };
  const hot = impliedValue(protocol({ change_7d: 500 }), '2026-12-15', MODEL, multiples);
  assert.equal(hot.growthPct, MODEL.growth_cap); // clamped to +100%
  assert.equal(hot.multiple, 2);
  assert.match(hot.multipleSource, /live Lending tokens/);

  const cold = impliedValue(protocol({ change_7d: -500 }), '2026-12-15', MODEL, multiples);
  assert.equal(cold.growthPct, MODEL.growth_floor); // clamped to -50%
  assert.ok(cold.implied < hot.implied);
  assert.ok(cold.implied >= 1);

  const unknownCategory = impliedValue(protocol({ category: 'RWA' }), '2026-12-15', MODEL, multiples);
  assert.equal(unknownCategory.multiple, 1); // falls back to the global median
});

test('buildBoard ranks by implied value and gives every row six farm steps', () => {
  const snap = snapshot([
    live('a', 'Lending', 100, 100),
    live('b', 'Lending', 100, 200),
    live('c', 'Lending', 100, 300),
    protocol({ slug: 'small', name: 'Small', tvl_usd: 10_000_000 }),
    protocol({ slug: 'big', name: 'Big', tvl_usd: 500_000_000 }),
    protocol({ slug: 'wrapped', name: 'Wrapped Thing', tvl_usd: 900_000_000 }),
  ]);
  const board = buildBoard(snap);
  assert.deepEqual(board.map((r) => r.slug), ['big', 'small']);
  assert.deepEqual(board.map((r) => r.rank), [1, 2]);
  for (const row of board) {
    assert.equal(row.token_status, 'pre-token');
    assert.equal(row.farm_steps.length, 6);
    for (const step of row.farm_steps) {
      assert.match(step, /Cost: .+\. Time: .+\./);
    }
  }
});

test('farmSteps scale capital with TVL tier and hold time with age', () => {
  const whale = farmSteps(protocol({ tvl_usd: 2_000_000_000 }), 800);
  assert.match(whale[1]!.text, /\$250/);
  assert.match(whale[3]!.text, /30 days/);

  const minnow = farmSteps(protocol({ tvl_usd: 2_000_000 }), null);
  assert.match(minnow[1]!.text, /\$50/);
  assert.match(minnow[3]!.text, /45 days/); // unknown age
});

test('joinStep always states cost and time within the length caps', () => {
  const step = joinStep({ text: 'Do the thing.', cost: '$5', time: '10 minutes' });
  assert.equal(step, 'Do the thing. Cost: $5. Time: 10 minutes.');
  const long = joinStep({ text: 'x'.repeat(1000), cost: '$5', time: '10 minutes' });
  assert.ok(long.length <= 600);
});

test('parseSnapshot accepts a valid snapshot and refuses malformed ones', () => {
  const good = parseSnapshot(JSON.stringify(snapshot([protocol()], ['example-protocol'])));
  assert.equal(good.protocols.length, 1);
  assert.equal(good.watchlist[0], 'example-protocol');

  assert.throws(() => parseSnapshot('not json'), SnapshotError);
  assert.throws(() => parseSnapshot('[]'), SnapshotError);
  assert.throws(() => parseSnapshot(JSON.stringify({ as_of: '15/12/2026' })), SnapshotError);
  assert.throws(
    () => parseSnapshot(JSON.stringify({ ...snapshot([]), protocols: [{ slug: 'x' }] })),
    SnapshotError,
  );
});

test('boardIssue flags a missing watchlist slug and an undersized board', () => {
  const snap = snapshot([protocol({ slug: 'only' })], ['only', 'missing-one']);
  const board = buildBoard(snap);
  assert.match(boardIssue(board, snap) ?? '', /misses 1 watchlist slug: missing-one/);

  const noWatchlist = snapshot([protocol({ slug: 'only' })]);
  assert.match(boardIssue(buildBoard(noWatchlist), noWatchlist) ?? '', /outside 100 to 4000/);
});

test('buildRadar is deterministic for the same snapshot', () => {
  const protocols: SnapshotProtocol[] = [
    live('a', 'Lending', 100, 100),
    live('b', 'Lending', 100, 200),
    live('c', 'Lending', 100, 300),
  ];
  for (let i = 0; i < 120; i++) {
    protocols.push(protocol({ slug: `pre-${i}`, name: `Pre ${i}`, tvl_usd: 1_000_000 + i * 1_000_000 }));
  }
  const snap = snapshot(protocols, ['pre-0', 'pre-119']);
  const first = buildRadar(snap);
  const second = buildRadar(snap);
  assert.equal(JSON.stringify(first.radar), JSON.stringify(second.radar));
  assert.equal(boardIssue(first.board, snap), null);
  assert.equal(first.radar.board_size, 120);
  assert.equal(first.radar.live_size, 3);
});
