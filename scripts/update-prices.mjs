import fs from "node:fs";
import path from "node:path";
import {
  buildHistTrackedIds,
  computeHistMarginForHouse,
  upsertDayIntoHouseHist,
} from "./lib-hist.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const CORE_PATH = path.join(ROOT, "data", "core.json");
const OUT_PATH = path.join(ROOT, "data", "prices-live.json");
const DAILY_HIST_PATH = path.join(ROOT, "data", "daily-hist.json");

const core = JSON.parse(fs.readFileSync(CORE_PATH, "utf8"));
const allIds = Array.isArray(core.syncItemIds) && core.syncItemIds.length
  ? core.syncItemIds
  : Object.keys(core.items || {}).map(Number);

const prevLive = fs.existsSync(OUT_PATH)
  ? JSON.parse(fs.readFileSync(OUT_PATH, "utf8"))
  : { houses: {}, market: {}, soldByItem: {} };

const prevDaily = fs.existsSync(DAILY_HIST_PATH)
  ? JSON.parse(fs.readFileSync(DAILY_HIST_PATH, "utf8"))
  : { houses: {}, histMargin: {} };

const CHUNK = 100;
const HOUSES = Object.keys(core.houses || {}).length ? Object.keys(core.houses) : ["22", "18"];
const vendorSoldSet = new Set(core.vendorSoldIds || []);
const trackedHistIds = buildHistTrackedIds(core.recipes || [], vendorSoldSet);

async function fetchJsonWithRetry(url, retries = 5) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "wow-forever-professions-hourly-updater/2.0" },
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

function mapRows(rows, hMarket, soldByItem, hk) {
  for (const row of (rows || [])) {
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
      if (!soldByItem[sid]) soldByItem[sid] = {};
      soldByItem[sid][hk] = Math.round(row.stats.sold_per_day * 100) / 100;
    }
  }
}

export function applyFallbackForFailedBatch(batch, hk, hMarket, soldByItem, prev) {
  const prevM = prev?.market?.[hk] || {};
  const prevS = prev?.soldByItem || {};
  let restored = 0;
  for (const id of batch) {
    const sid = String(id);
    if (hMarket[sid] === undefined && prevM[sid]) {
      hMarket[sid] = prevM[sid];
      restored++;
    }
    if (soldByItem[sid]?.[hk] === undefined && prevS[sid]?.[hk] !== undefined) {
      if (!soldByItem[sid]) soldByItem[sid] = {};
      soldByItem[sid][hk] = prevS[sid][hk];
    }
  }
  return restored;
}

async function runUpdate() {
  const out = {
    generated_at: new Date().toISOString(),
    houses: {},
    market: {},
    soldByItem: {},
    histMargin: {},
  };

  const nextDailyHouses = { ...(prevDaily.houses || {}) };

  for (const hk of HOUSES) {
    const hMarket = {};
    let latestAsOf = prevLive.houses?.[hk]?.as_of || core.houses?.[hk]?.as_of || null;
    let okBatches = 0;
    const failedChunks = [];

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
          mapRows(json.rows, hMarket, out.soldByItem, hk);
        } catch (err) {
          console.warn(`[house ${hk}] batch failed (will retry): ${err.message}`);
          failedChunks.push(batch);
        }
      }
    });
    await Promise.all(workers);

    // Recovery pass for any transiently failed batches (concurrency 2, 800ms pause)
    let restoredItems = 0;
    if (failedChunks.length > 0) {
      let rCursor = 0;
      const rWorkers = Array.from({ length: Math.min(2, failedChunks.length) }, async () => {
        while (rCursor < failedChunks.length) {
          const batch = failedChunks[rCursor++];
          await new Promise(r => setTimeout(r, 800));
          try {
            const json = await fetchJsonWithRetry(`https://forever-ah.com/v1/houses/${hk}/market?ids=${batch.join(",")}&limit=100`, 4);
            okBatches++;
            latestAsOf = pickNewerIso(latestAsOf, json.as_of);
            latestAsOf = pickNewerIso(latestAsOf, json.house?.last_snapshot);
            mapRows(json.rows, hMarket, out.soldByItem, hk);
          } catch (err) {
            console.warn(`[house ${hk}] batch recovery failed, preserving previous values: ${err.message}`);
            restoredItems += applyFallbackForFailedBatch(batch, hk, hMarket, out.soldByItem, prevLive);
          }
        }
      });
      await Promise.all(rWorkers);
    }

    if (okBatches === 0) {
      throw new Error(`No batches succeeded for house ${hk}`);
    }

    const finalAsOf = latestAsOf || out.generated_at;
    out.houses[hk] = {
      as_of: finalAsOf,
      synced_at: out.generated_at,
    };
    out.market[hk] = hMarket;

    // Update rolling 45-day daily history and recompute histMargin
    const dayStr = finalAsOf.slice(0, 10);
    const updatedHist = upsertDayIntoHouseHist(nextDailyHouses[hk], dayStr, hMarket, trackedHistIds);
    nextDailyHouses[hk] = updatedHist;
    out.histMargin[hk] = computeHistMarginForHouse(core.recipes || [], core.items || {}, vendorSoldSet, updatedHist, true, true);

    console.log(`House #${hk}: ${Object.keys(hMarket).length} items, restored=${restoredItems}, as_of=${finalAsOf}, histDays=${updatedHist.days.length}`);
  }

  const dailyOut = {
    updated_at: out.generated_at,
    houses: nextDailyHouses,
    histMargin: out.histMargin,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const outJson = JSON.stringify(out);
  const dailyJson = JSON.stringify(dailyOut);
  fs.writeFileSync(OUT_PATH, outJson, "utf8");
  fs.writeFileSync(DAILY_HIST_PATH, dailyJson, "utf8");
  console.log(`Saved ${OUT_PATH} (${(Buffer.byteLength(outJson) / 1024).toFixed(1)} KB)`);
  console.log(`Saved ${DAILY_HIST_PATH} (${(Buffer.byteLength(dailyJson) / 1024).toFixed(1)} KB)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  await runUpdate();
}
