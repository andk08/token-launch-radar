// Generates examples/snapshot.json: synthetic demo data, NOT market data.
//
// Deterministic (seeded LCG), so re-running it always writes the same file:
//
//   node examples/make-example-snapshot.ts > examples/snapshot.json
//
// The shape matches what lib/model.ts scores: live-token protocols carry an mcap, a gecko_id
// and a symbol; pre-token protocols carry none of the three. There are enough rankable
// pre-token rows for the board gate in main.ts (100 to 4000 rows) to accept the demo board.

const CATEGORIES = ['Lending', 'Dexes', 'Yield', 'Derivatives', 'Prediction Market', 'RWA', 'Insurance', 'Payments', 'Indexes'];
const CHAINS = ['Ethereum', 'Arbitrum', 'Base', 'Solana', 'Optimism', 'Polygon'];
const PREFIX = ['Amber', 'Basalt', 'Cinder', 'Delta', 'Ember', 'Fable', 'Garnet', 'Harbor', 'Indigo', 'Juniper', 'Kite', 'Lumen', 'Mesa', 'North', 'Onyx', 'Prairie', 'Quartz', 'Ridge', 'Sable', 'Tide'];
const SUFFIX = ['Vault', 'Swap', 'Lend', 'Yield', 'Perps', 'Markets', 'Cover', 'Pay', 'Index', 'Pool'];

// Small deterministic PRNG (mulberry32) so the example never changes between runs.
let state = 0x2f6e2b1;
function rand(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(list: T[]): T => list[Math.floor(rand() * list.length)]!;
const between = (lo: number, hi: number): number => lo + rand() * (hi - lo);

interface ExampleProtocol {
  slug: string;
  name: string;
  category: string;
  chains: string[];
  tvl_usd: number;
  change_7d: number;
  mcap_usd: number | null;
  listed_at: string;
  gecko_id: string | null;
  symbol: string | null;
}

const used = new Set<string>();
function freshName(): { name: string; slug: string } {
  for (;;) {
    const name = `${pick(PREFIX)} ${pick(SUFFIX)}`;
    if (!used.has(name)) {
      used.add(name);
      return { name, slug: name.toLowerCase().replace(/\s+/g, '-') };
    }
  }
}

function listedAt(): string {
  const year = 2022 + Math.floor(rand() * 4); // 2022..2025
  const month = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
  const day = String(1 + Math.floor(rand() * 28)).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const protocols: ExampleProtocol[] = [];

// Live-token protocols: four per category, so every category clears the model's
// minimum of three samples and gets its own median multiple.
for (const category of CATEGORIES) {
  for (let i = 0; i < 4; i++) {
    const { name, slug } = freshName();
    const tvl = Math.round(between(20_000_000, 2_000_000_000));
    protocols.push({
      slug,
      name,
      category,
      chains: [pick(CHAINS)],
      tvl_usd: tvl,
      change_7d: Math.round(between(-15, 25) * 10) / 10,
      mcap_usd: Math.round(tvl * between(0.2, 3.5)),
      listed_at: listedAt(),
      gecko_id: slug,
      symbol: name.replace(/[^A-Z]/g, '').slice(0, 4) || 'EX',
    });
  }
}

// Pre-token protocols: the rows the board actually ranks.
const watchlist: string[] = [];
for (let i = 0; i < 120; i++) {
  const { name, slug } = freshName();
  if (i < 10) watchlist.push(slug);
  protocols.push({
    slug,
    name,
    category: pick(CATEGORIES),
    chains: [pick(CHAINS)],
    tvl_usd: Math.round(between(1_000_000, 900_000_000)),
    change_7d: Math.round(between(-30, 60) * 10) / 10,
    mcap_usd: null,
    listed_at: listedAt(),
    gecko_id: null,
    symbol: null,
  });
}

const snapshot = {
  as_of: '2026-12-15',
  source: 'Synthetic example data (not market data)',
  floor_usd: 1_000_000,
  protocols,
  watchlist,
};

process.stdout.write(`${JSON.stringify(snapshot, null, 2)}\n`);
