import fs from "node:fs";
import path from "node:path";
import {
  buildHistTrackedIds,
  computeHistMarginForHouse,
  upsertDayIntoHouseHist,
} from "./lib-hist.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const BUNDLE_PATH = path.join(DATA_DIR, "bundle.json");
const ICONS_JSON_PATH = path.join(DATA_DIR, "icons.json");
const PRICES_LIVE_PATH = path.join(DATA_DIR, "prices-live.json");
const CORE_PATH = path.join(DATA_DIR, "core.json");
const TOOLTIPS_PATH = path.join(DATA_DIR, "tooltips.json");
const DAILY_HIST_PATH = path.join(DATA_DIR, "daily-hist.json");
const ICONS_OUT_DIR = path.join(ROOT, "icons", "wow");

if (!fs.existsSync(BUNDLE_PATH)) {
  throw new Error(`Missing source file: ${BUNDLE_PATH}`);
}

const bundle = JSON.parse(fs.readFileSync(BUNDLE_PATH, "utf8"));
const pricesLive = fs.existsSync(PRICES_LIVE_PATH)
  ? JSON.parse(fs.readFileSync(PRICES_LIVE_PATH, "utf8"))
  : null;

// 1. Extract data/icons.json -> icons/wow/<id>.webp
if (fs.existsSync(ICONS_JSON_PATH)) {
  fs.mkdirSync(ICONS_OUT_DIR, { recursive: true });
  const icons = JSON.parse(fs.readFileSync(ICONS_JSON_PATH, "utf8"));
  let written = 0;
  for (const [id, dataUrl] of Object.entries(icons)) {
    const comma = dataUrl.indexOf(",");
    if (comma === -1) continue;
    const buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
    fs.writeFileSync(path.join(ICONS_OUT_DIR, `${id}.webp`), buf);
    written++;
  }
  for (const reqId of ["134400", "136249"]) {
    const p = path.join(ICONS_OUT_DIR, `${reqId}.webp`);
    if (!fs.existsSync(p) || fs.statSync(p).size === 0) {
      throw new Error(`Required fallback icon missing: ${p}`);
    }
  }
  console.log(`Extracted ${written} WebP icons to icons/wow/`);
}

// 2. Compact recipes by stripping default falsy/null/empty properties
const compactRecipes = (bundle.recipes || []).map((r) => {
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    if (v === null || v === undefined || v === false || v === "" || v === 0) {
      if (k === "q" || k === "req" || k === "y" || k === "gr" || k === "g" || k === "ic") {
        if (v !== null && v !== undefined) out[k] = v;
      }
      continue;
    }
    if (Array.isArray(v) && v.length === 0) {
      if (k === "r") out[k] = v;
      continue;
    }
    out[k] = v;
  }
  return out;
});

// 3. Merge items + itemMeta into compact tuple [name, ic, q, sell, buy, bqty] (trailing defaults trimmed)
const compactItems = {};
const itemMeta = bundle.itemMeta || {};
for (const [id, arr] of Object.entries(bundle.items || {})) {
  const meta = itemMeta[id] || {};
  const name = meta.name || arr[0] || `Item #${id}`;
  const ic = arr[1] || 0;
  const q = arr[2] ?? 1;
  const sell = meta.sell || 0;
  const buy = meta.buy || 0;
  const bqty = meta.bqty || 1;
  const tuple = [name, ic, q];
  if (bqty !== 1) {
    tuple.push(sell, buy, bqty);
  } else if (buy !== 0) {
    tuple.push(sell, buy);
  } else if (sell !== 0) {
    tuple.push(sell);
  }
  compactItems[id] = tuple;
}

// 4. Extract compact deMeta { [id]: [q, c, sc, il] } for getDisenchantEv without tooltips.json
const deMeta = {};
for (const [id, tip] of Object.entries(bundle.itemTips || {})) {
  if (!tip) continue;
  if (tip.q < 2 || tip.q > 4) continue;
  if (tip.sc === 19) continue;
  if (tip.c !== 2 && tip.c !== 4) continue;
  deMeta[id] = [tip.q, tip.c, tip.sc || 0, Number(tip.il || 1)];
}

// 5. Write data/core.json (no stale market/soldByItem, no tooltips, no dailyHist)
const core = {
  recipes: compactRecipes,
  items: compactItems,
  deMeta,
  syncItemIds: bundle.syncItemIds || [],
  syncPriorityCount: bundle.syncPriorityCount || 0,
  houses: bundle.houses || {},
  vendorSoldIds: bundle.vendorSoldIds || [],
  waylaidCrates: bundle.waylaidCrates || [],
  gatheringGuides: bundle.gatheringGuides || {},
  stats: bundle.stats || {},
  ratings: bundle.ratings || {},
  subclasses: bundle.subclasses || {},
};
fs.writeFileSync(CORE_PATH, JSON.stringify(core), "utf8");
console.log(`Wrote data/core.json (${(fs.statSync(CORE_PATH).size / 1024).toFixed(1)} KB)`);

// 6. Write data/tooltips.json (lazy-loaded)
const tooltips = {
  itemTips: bundle.itemTips || {},
  spellTips: bundle.spellTips || {},
};
fs.writeFileSync(TOOLTIPS_PATH, JSON.stringify(tooltips), "utf8");
console.log(`Wrote data/tooltips.json (${(fs.statSync(TOOLTIPS_PATH).size / 1024).toFixed(1)} KB)`);

// 7. Build data/daily-hist.json seeded from bundle.dailyHist and enriched with prices-live.json
const vendorSoldSet = new Set(core.vendorSoldIds);
const trackedIds = buildHistTrackedIds(core.recipes, vendorSoldSet);
const dailyHouses = {};
const histMargin = {};

for (const hk of Object.keys(core.houses)) {
  let houseHist = bundle.dailyHist?.[hk] || { days: [], p: {} };
  const liveAsOf = pricesLive?.houses?.[hk]?.as_of;
  const liveDay = typeof liveAsOf === "string" ? liveAsOf.slice(0, 10) : null;
  const lastDay = houseHist.days?.length ? houseHist.days[houseHist.days.length - 1] : null;
  if (liveDay && pricesLive?.market?.[hk] && (!lastDay || liveDay >= lastDay)) {
    houseHist = upsertDayIntoHouseHist(houseHist, liveDay, pricesLive.market[hk], trackedIds);
  }
  dailyHouses[hk] = houseHist;
  histMargin[hk] = computeHistMarginForHouse(core.recipes, compactItems, vendorSoldSet, houseHist, true, true);
}

const dailyHistOut = {
  updated_at: new Date().toISOString(),
  houses: dailyHouses,
  histMargin,
};
fs.writeFileSync(DAILY_HIST_PATH, JSON.stringify(dailyHistOut), "utf8");
console.log(`Wrote data/daily-hist.json (${(fs.statSync(DAILY_HIST_PATH).size / 1024).toFixed(1)} KB)`);

// 8. Embed up-to-date histMargin in prices-live.json so safe_margin counts work immediately on boot
if (pricesLive) {
  pricesLive.histMargin = histMargin;
  fs.writeFileSync(PRICES_LIVE_PATH, JSON.stringify(pricesLive), "utf8");
  console.log(`Updated data/prices-live.json with histMargin (${(fs.statSync(PRICES_LIVE_PATH).size / 1024).toFixed(1)} KB)`);
}

// 9. Remove obsolete large files only after all outputs succeeded
if (fs.existsSync(CORE_PATH) && fs.existsSync(TOOLTIPS_PATH) && fs.existsSync(DAILY_HIST_PATH)) {
  if (fs.existsSync(ICONS_JSON_PATH)) {
    fs.unlinkSync(ICONS_JSON_PATH);
    console.log("Removed obsolete data/icons.json");
  }
  if (fs.existsSync(BUNDLE_PATH)) {
    fs.unlinkSync(BUNDLE_PATH);
    console.log("Removed obsolete data/bundle.json");
  }
}

console.log(`Summary: ${core.recipes.length} recipes, ${Object.keys(core.items).length} items, ${Object.keys(core.deMeta).length} DE-eligible items.`);
for (const hk of Object.keys(dailyHouses)) {
  const d = dailyHouses[hk].days;
  const safeCount = Object.values(histMargin[hk] || {}).filter(([p, t, w]) => t >= 14 && p === t && w > 0).length;
  console.log(`  House ${hk}: ${d.length} hist days (${d[0]}..${d[d.length - 1]}), ${Object.keys(histMargin[hk]).length} recipes, ${safeCount} safe_margin hist`);
}
