// Data loading, normalization, O(1) indexes, and deduplicated lazy loaders
import { state, bumpVersion, saveMarketCache } from "./state.js";

export let DATA = {
  recipes: [],
  items: {},
  deMeta: {},
  syncItemIds: [],
  syncPriorityCount: 0,
  houses: {},
  liveMeta: {},
  market: {},
  soldByItem: {},
  histMargin: {},
  dailyHist: {},
  itemTips: null,
  spellTips: null,
  vendorSoldIds: [],
  waylaidCrates: [],
  gatheringGuides: {},
  stats: {},
  ratings: {},
  subclasses: {},
};

export let NAMES_ES = { items: {}, spells: {} };
export const REAGENT_IDS = new Set();
export const CRAFTED_IDS = new Set();
export const RECIPE_ITEM_IDS = new Set();
export const MADE_BY_RECIPES = new Map();
export const USED_IN_RECIPES = new Map();
export const RECIPE_BY_SPELL = new Map();
export const RECIPES_BY_PROF = new Map();
export let VENDOR_SOLD_SET = new Set();
export let CRAFT_HIST_IDS = new Set();
export const STATIONS_BY_PROF = new Map();

let tooltipsPromise = null;
let dailyHistPromise = null;
let mapsPromise = null;
let namesEsPromise = null;
let mapsModule = null;

export function getMapsModule() {
  return mapsModule;
}

export function normalizeRecipes(recipes) {
  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    if (r.r === undefined) r.r = [];
    if (r.srcItems === undefined) r.srcItems = [];
    if (r.tNames === undefined) r.tNames = [];
    if (r.chg === undefined) r.chg = [];
    if (r.focus === undefined) r.focus = "";
    if (r.cd === undefined) r.cd = 0;
    if (r.isNew === undefined) r.isNew = false;
    if (r.reqInf === undefined) r.reqInf = false;
    if (r.bop === undefined) r.bop = false;
    if (r.vendors === undefined) r.vendors = 0;
    if (r.favorCost === undefined) r.favorCost = 0;
  }
}

export function rebuildIndexes() {
  REAGENT_IDS.clear();
  CRAFTED_IDS.clear();
  RECIPE_ITEM_IDS.clear();
  MADE_BY_RECIPES.clear();
  USED_IN_RECIPES.clear();
  RECIPE_BY_SPELL.clear();
  RECIPES_BY_PROF.clear();
  STATIONS_BY_PROF.clear();

  VENDOR_SOLD_SET = new Set(DATA.vendorSoldIds || []);

  for (const r of DATA.recipes) {
    RECIPE_BY_SPELL.set(r.s, r);
    if (!RECIPES_BY_PROF.has(r.prof)) RECIPES_BY_PROF.set(r.prof, []);
    RECIPES_BY_PROF.get(r.prof).push(r);

    if (!STATIONS_BY_PROF.has(r.prof)) STATIONS_BY_PROF.set(r.prof, new Map());
    const stMap = STATIONS_BY_PROF.get(r.prof);
    const stName = r.focus || "";
    stMap.set(stName, (stMap.get(stName) || 0) + 1);

    if (r.make && r.make[0]) {
      CRAFTED_IDS.add(r.make[0]);
      if (!MADE_BY_RECIPES.has(r.make[0])) MADE_BY_RECIPES.set(r.make[0], []);
      MADE_BY_RECIPES.get(r.make[0]).push(r);
    }
    for (const [rid] of r.r) {
      REAGENT_IDS.add(rid);
      if (!USED_IN_RECIPES.has(rid)) USED_IN_RECIPES.set(rid, []);
      USED_IN_RECIPES.get(rid).push(r);
    }
    for (const si of r.srcItems) RECIPE_ITEM_IDS.add(si);
  }

  CRAFT_HIST_IDS = new Set([
    ...CRAFTED_IDS,
    ...[...REAGENT_IDS].filter(id => !VENDOR_SOLD_SET.has(id)),
  ]);
}

export function mergeLiveSnapshot(live) {
  if (!live || !live.houses || !live.market) return;
  let clearedOldLocal = false;
  for (const hk of Object.keys(live.houses)) {
    const liveIso = live.houses[hk]?.as_of;
    const liveMs = liveIso ? Date.parse(liveIso) : NaN;
    const baseIso = DATA.houses?.[hk]?.as_of;
    const baseMs = baseIso ? Date.parse(baseIso) : NaN;
    if (!Number.isNaN(liveMs) && (Number.isNaN(baseMs) || liveMs >= baseMs)) {
      DATA.houses[hk] = { ...(DATA.houses[hk] || {}), ...live.houses[hk] };
      DATA.liveMeta[hk] = {
        as_of: liveIso,
        synced_at: live.houses[hk]?.synced_at || live.generated_at || liveIso,
        source: "snapshot",
      };
      // Replace market map cleanly (never spread-merge over stale snapshot entries)
      if (live.market[hk]) DATA.market[hk] = live.market[hk];
    }

    // Drop stale browser localStorage liveMarket if prices-live.json is equal or newer
    const localIso = state.liveMarket[hk]?.houses?.[hk]?.as_of;
    const localMs = localIso ? Date.parse(localIso) : NaN;
    if (!Number.isNaN(liveMs) && (Number.isNaN(localMs) || liveMs >= localMs) && state.liveMarket[hk]) {
      delete state.liveMarket[hk];
      clearedOldLocal = true;
    }
  }
  if (live.soldByItem) {
    DATA.soldByItem = live.soldByItem;
  }
  if (live.histMargin) {
    DATA.histMargin = { ...(DATA.histMargin || {}), ...live.histMargin };
  }
  if (clearedOldLocal) saveMarketCache();
  bumpVersion("market");
  bumpVersion("hist");
}

export function setDataAndNames(core, live = null, namesEs = null) {
  normalizeRecipes(core.recipes || []);
  DATA = {
    ...DATA,
    ...core,
    houses: { ...(core.houses || {}) },
    liveMeta: {},
    market: {},
    soldByItem: {},
    histMargin: {},
    dailyHist: {},
    itemTips: null,
    spellTips: null,
  };
  if (namesEs) {
    NAMES_ES = namesEs;
    bumpVersion("lang");
  }
  rebuildIndexes();
  if (live) mergeLiveSnapshot(live);
}

export async function loadInitialData() {
  const wantEsNow = state.lang === "es";
  const fetches = [
    fetch("./data/core.json"),
    fetch("./data/prices-live.json", { cache: "no-cache" }).catch(() => null),
    wantEsNow ? fetch("./data/names_es.json").catch(() => null) : Promise.resolve(null),
  ];
  const [cRes, liveRes, nRes] = await Promise.all(fetches);
  if (!cRes.ok) throw new Error(`Error cargando core.json (${cRes.status})`);
  const core = await cRes.json();
  const live = (liveRes && liveRes.ok) ? await liveRes.json().catch(() => null) : null;
  const namesEs = (nRes && nRes.ok) ? await nRes.json().catch(() => null) : null;
  setDataAndNames(core, live, namesEs || { items: {}, spells: {} });
  if (!wantEsNow) ensureNamesEsLoaded();
}

export function ensureNamesEsLoaded() {
  if (NAMES_ES && Object.keys(NAMES_ES.items || {}).length > 0) return Promise.resolve(NAMES_ES);
  if (namesEsPromise) return namesEsPromise;
  namesEsPromise = fetch("./data/names_es.json")
    .then(r => (r.ok ? r.json() : { items: {}, spells: {} }))
    .then(json => {
      NAMES_ES = json;
      bumpVersion("lang");
      return json;
    })
    .catch(() => ({ items: {}, spells: {} }));
  return namesEsPromise;
}

export function ensureTooltipsLoaded() {
  if (DATA.itemTips && DATA.spellTips) return Promise.resolve(true);
  if (tooltipsPromise) return tooltipsPromise;
  tooltipsPromise = fetch("./data/tooltips.json")
    .then(r => (r.ok ? r.json() : null))
    .then(json => {
      if (json) {
        DATA.itemTips = json.itemTips || {};
        DATA.spellTips = json.spellTips || {};
        return true;
      }
      return false;
    })
    .catch(() => {
      tooltipsPromise = null;
      return false;
    });
  return tooltipsPromise;
}

export function ensureDailyHistLoaded() {
  if (DATA.dailyHist && Object.keys(DATA.dailyHist).length > 0) return Promise.resolve(true);
  if (dailyHistPromise) return dailyHistPromise;
  dailyHistPromise = fetch("./data/daily-hist.json")
    .then(r => (r.ok ? r.json() : null))
    .then(json => {
      if (json && json.houses) {
        DATA.dailyHist = json.houses;
        if (json.histMargin) DATA.histMargin = { ...(DATA.histMargin || {}), ...json.histMargin };
        bumpVersion("hist");
        return true;
      }
      return false;
    })
    .catch(() => {
      dailyHistPromise = null;
      return false;
    });
  return dailyHistPromise;
}

export function ensureMapsLoaded() {
  if (mapsModule) return Promise.resolve(mapsModule);
  if (mapsPromise) return mapsPromise;
  mapsPromise = import("./maps-data.js")
    .then(mod => {
      mapsModule = mod;
      return mod;
    })
    .catch(err => {
      mapsPromise = null;
      console.error("Failed to load maps-data.js:", err);
      return null;
    });
  return mapsPromise;
}

export function getStationsForProf(profSlug) {
  return STATIONS_BY_PROF.get(profSlug) || new Map();
}
