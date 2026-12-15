import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const BUNDLE_PATH = path.join(ROOT, "data", "bundle.json");
const OUT_PATH = path.join(ROOT, "data", "prices-live.json");

const bundle = JSON.parse(fs.readFileSync(BUNDLE_PATH, "utf8"));
const allIds = Array.isArray(bundle.syncItemIds) && bundle.syncItemIds.length
  ? bundle.syncItemIds
  : Object.keys(bundle.items || {}).map(Number);

const CHUNK = 100;
const HOUSES = ["22", "18"];

async function fetchJsonWithRetry(url, retries = 5) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "wow-forever-professions-hourly-updater/1.0" },
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

function pickNewerIso(a, b) {
  if (!b) return a;
  const bm = Date.parse(b);
  if (Number.isNaN(bm)) return a;
  if (!a) return b;
  const am = Date.parse(a);
  return Number.isNaN(am) || bm > am ? b : a;
}

const out = {
  generated_at: new Date().toISOString(),
  houses: {},
  market: {},
  soldByItem: {},
};

for (const hk of HOUSES) {
  const hMarket = {};
  let latestAsOf = bundle.houses?.[hk]?.as_of || null;
  let okBatches = 0;

  const chunks = [];
  for (let i = 0; i < allIds.length; i += CHUNK) chunks.push(allIds.slice(i, i + CHUNK));

  let cursor = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (cursor < chunks.length) {
      const batch = chunks[cursor++];
      try {
        const json = await fetchJsonWithRetry(`https://forever-ah.com/v1/houses/${hk}/market?ids=${batch.join(",")}&limit=100`);
        okBatches++;
        latestAsOf = pickNewerIso(latestAsOf, json.as_of);
        latestAsOf = pickNewerIso(latestAsOf, json.house?.last_snapshot);
        for (const row of (json.rows || [])) {
          const cur = row.current || row;
          const sid = String(row.item.item_id);
          hMarket[sid] = [
            cur.min_unit ?? null,
            cur.p10_unit ?? null,
            cur.median_unit ?? null,
            cur.quantity ?? 0,
            cur.listings ?? 0,
            row.stats?.historical_value ?? null,
            row.stats?.market_value ?? null,
            row.stats?.trend_pct != null ? Math.round(row.stats.trend_pct * 10) / 10 : null,
            row.min_change_pct != null ? Math.round(row.min_change_pct * 10) / 10 : null,
            row.median_change_pct != null ? Math.round(row.median_change_pct * 10) / 10 : null,
            row.stats?.days_seen ?? null,
          ];
          if (row.stats?.sold_per_day != null) {
            if (!out.soldByItem[sid]) out.soldByItem[sid] = {};
            out.soldByItem[sid][hk] = Math.round(row.stats.sold_per_day * 100) / 100;
          }
        }
      } catch (err) {
        console.warn(`[house ${hk}] batch failed: ${err.message}`);
      }
    }
  });
  await Promise.all(workers);

  if (okBatches === 0) {
    throw new Error(`No batches succeeded for house ${hk}`);
  }
  out.houses[hk] = {
    as_of: latestAsOf || new Date().toISOString(),
    synced_at: out.generated_at,
  };
  out.market[hk] = hMarket;
  console.log(`House #${hk}: ${Object.keys(hMarket).length} items, as_of=${out.houses[hk].as_of}`);
}

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(out), "utf8");
console.log(`Saved ${OUT_PATH} (${(Buffer.byteLength(JSON.stringify(out)) / 1024).toFixed(1)} KB)`);
