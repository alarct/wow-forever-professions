// Persistent application state split across 3 isolated localStorage keys
import {
  PROFS,
  PROF_BY_SLUG,
  CRAFT_PAIR_MAP,
  HOUSE_LABELS,
  BASIC_STATIONS,
  VALID_COMPANIONS,
} from "./constants.js";

const PREFS_KEY = "wow_forever_prefs_v3";
const MARKET_KEY = "wow_forever_market_v3";
const ROUTE_STORAGE_KEY = "wow_forever_route_v2";
const LEGACY_STORAGE_KEY = "wow_forever_prof_v2";
const LEGACY_LANG_KEY = "wow_forever_lang_v1";

function safeReadJson(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function loadPrefsAndMigrate() {
  const existing = safeReadJson(PREFS_KEY, null);
  if (existing) return existing;
  // One-time migration from legacy v2 monolithic key
  const legacy = safeReadJson(LEGACY_STORAGE_KEY, {});
  const legacyLang = (() => {
    try {
      const l = localStorage.getItem(LEGACY_LANG_KEY);
      return l === "en" || l === "es" ? l : "es";
    } catch { return "es"; }
  })();
  return {
    house: legacy.house,
    metric: legacy.metric,
    lang: legacyLang,
    knownRecipes: legacy.knownRecipes || [],
    excludedRecipes: legacy.excludedRecipes || [],
    watchlist: legacy.watchlist || [],
    manualPrices: legacy.manualPrices || {},
    checkedShopByProf: {},
    checkedToolByProf: {},
    _legacyLiveMarket: legacy.liveMarket || null,
    _legacyLiveDailyHist: legacy.liveDailyHist || null,
  };
}

function loadMarketCache(migratedLegacy) {
  const existing = safeReadJson(MARKET_KEY, null);
  if (existing) return existing;
  return {
    liveMarket: migratedLegacy?._legacyLiveMarket || {},
    liveDailyHist: migratedLegacy?._legacyLiveDailyHist || {},
  };
}

export function loadRouteConfig() {
  try {
    if (typeof location !== "undefined" && location.hash && location.hash.startsWith("#route=")) {
      const decoded = JSON.parse(decodeURIComponent(location.hash.slice(7)));
      if (decoded && typeof decoded === "object") return decoded;
    }
  } catch {}
  return safeReadJson(ROUTE_STORAGE_KEY, {});
}

const prefs = loadPrefsAndMigrate();
const marketCache = loadMarketCache(prefs);
for (const mapObj of [marketCache.liveMarket, marketCache.liveDailyHist]) {
  if (mapObj && typeof mapObj === "object") {
    for (const hk of Object.keys(mapObj)) {
      if (!HOUSE_LABELS[hk]) delete mapObj[hk];
    }
  }
}

const persistedRoute = loadRouteConfig();
export const hasSharedRouteHash = Boolean(typeof location !== "undefined" && location.hash && location.hash.startsWith("#route="));
export const hasSavedRouteConfig = Boolean(persistedRoute && persistedRoute.prof);

const initProf = PROF_BY_SLUG[persistedRoute.prof] ? persistedRoute.prof : "tailoring";
const initSupply = persistedRoute.supplyMode === "self_found" ? "self_found" : "ah";
const initCompanion = VALID_COMPANIONS.has(persistedRoute.gatherCompanion)
  ? persistedRoute.gatherCompanion
  : (initSupply === "self_found" ? (CRAFT_PAIR_MAP[initProf]?.source || "none") : "none");

function hydrateSetMap(obj) {
  const out = {};
  if (obj && typeof obj === "object") {
    for (const [k, arr] of Object.entries(obj)) {
      if (Array.isArray(arr)) out[k] = new Set(arr.map(Number));
    }
  }
  return out;
}

function serializeSetMap(mapObj) {
  const out = {};
  for (const [k, s] of Object.entries(mapObj || {})) {
    if (s && s.size > 0) out[k] = [...s];
  }
  return out;
}

export const versions = {
  market: 0,
  hist: 0,
  manual: 0,
  lang: 0,
};

export function bumpVersion(kind) {
  if (kind in versions) versions[kind]++;
}

export const state = {
  house: HOUSE_LABELS[prefs.house] ? prefs.house : "22",
  metric: prefs.metric ?? 1,
  lang: prefs.lang === "en" ? "en" : "es",
  tab: "route",
  route: {
    wizardOpen: !hasSharedRouteHash,
    wizardStep: 1,
    quickControlsOpen: false,
    prof: initProf,
    from: persistedRoute.from ?? 1,
    to: persistedRoute.to ?? 300,
    charLevel: persistedRoute.charLevel ?? 60,
    algo: persistedRoute.algo || "cheap_level",
    sellMode: persistedRoute.sellMode || "ah",
    minProb: persistedRoute.minProb ?? 0.50,
    timeValue: persistedRoute.timeValue ?? 200,
    workingOvertime: persistedRoute.workingOvertime ?? 0,
    woMode: persistedRoute.woMode || "add",
    bartering: persistedRoute.bartering ?? 0,
    useIntermediates: persistedRoute.useIntermediates ?? true,
    shopConf: persistedRoute.shopConf || "p85",
    excludeReqInf: persistedRoute.excludeReqInf ?? true,
    excludeCooldowns: persistedRoute.excludeCooldowns ?? true,
    supplyMode: initSupply,
    gatherCompanion: initCompanion,
    dualViewMode: persistedRoute.dualViewMode === "classic" ? "classic" : "dual",
    selectedPhaseZone: {},
    profSpec: persistedRoute.profSpec || "none",
    dedicatedStudyDays: persistedRoute.dedicatedStudyDays ?? 0,
    dedicatedStudyIsLowest: persistedRoute.dedicatedStudyIsLowest ?? true,
    dedicatedStudyMode: persistedRoute.dedicatedStudyMode === "best_case" ? "best_case" : "realistic",
    useDisenchant1to50: persistedRoute.useDisenchant1to50 ?? false,
    masterChef: persistedRoute.masterChef ?? false,
    arcaneSalvager: persistedRoute.arcaneSalvager ?? false,
    questSkillPoints: persistedRoute.questSkillPoints ?? 0,
    gatherMult: persistedRoute.gatherMult ?? 1,
    priceFavorViaCrates: persistedRoute.priceFavorViaCrates ?? true,
    minRecipeStock: persistedRoute.minRecipeStock ?? 3,
    allowedAcq: new Set(Array.isArray(persistedRoute.allowedAcq) ? persistedRoute.allowedAcq : ["trainer", "vendor", "ah_drop"]),
    allowedStations: new Set(Array.isArray(persistedRoute.allowedStations) ? persistedRoute.allowedStations : [...BASIC_STATIONS]),
    maxRecipeCost: persistedRoute.maxRecipeCost ?? 0,
    minSoldForAh: persistedRoute.minSoldForAh ?? 2,
    marketCapDays: persistedRoute.marketCapDays ?? 2,
    vendorMats: persistedRoute.vendorMats ?? true,
    hideOppFaction: persistedRoute.hideOppFaction ?? true,
    showPointTable: false,
  },
  profit: {
    profs: new Set(PROFS.map(p => p.slug)),
    q: "",
    preset: "all",
    valMode: "spot",
    minSkill: 1,
    maxSkill: 300,
    skillMode: "req",
    acq: "",
    minSold: 0,
    quality: "",
    forever: "",
    spec: "",
    hideRepBop: false,
    onlyProfit: false,
    onlyPriced: true,
    ahCut: true,
    vendorMats: true,
    hideCd: false,
    sort: "profit",
    order: "desc",
    sortNote: "",
    page: 1,
    pageSize: 50,
    selectedSpellId: null,
    batchQty: 10,
  },
  prices: {
    q: "",
    filter: "all",
    onlyActive: false,
    page: 1,
    pageSize: 50,
  },
  routeSideTab: "shop",
  mobileRoutePanel: "steps", // "steps" | "shop" | "learn"
  checkedShopByProf: hydrateSetMap(prefs.checkedShopByProf),
  checkedToolByProf: hydrateSetMap(prefs.checkedToolByProf),
  staleDismissed: false,
  liveMarket: marketCache.liveMarket || {},
  liveDailyHist: marketCache.liveDailyHist || {},
  manualPrices: prefs.manualPrices || {},
  knownRecipes: new Set(prefs.knownRecipes || []),
  excludedRecipes: new Set(prefs.excludedRecipes || []),
  watchlist: new Set(prefs.watchlist || []),
  expandedSteps: new Set(),
  lastRouteResult: null,
};

export function getCheckedShopSet(prof = state.route.prof) {
  if (!state.checkedShopByProf[prof]) state.checkedShopByProf[prof] = new Set();
  return state.checkedShopByProf[prof];
}

export function getCheckedToolSet(prof = state.route.prof) {
  if (!state.checkedToolByProf[prof]) state.checkedToolByProf[prof] = new Set();
  return state.checkedToolByProf[prof];
}

export function serializeRouteConfig() {
  const r = state.route;
  return {
    prof: r.prof,
    from: r.from,
    to: r.to,
    charLevel: r.charLevel,
    algo: r.algo,
    sellMode: r.sellMode,
    minProb: r.minProb,
    timeValue: r.timeValue,
    workingOvertime: r.workingOvertime,
    woMode: r.woMode,
    bartering: r.bartering,
    useIntermediates: r.useIntermediates,
    shopConf: r.shopConf,
    excludeReqInf: r.excludeReqInf,
    excludeCooldowns: r.excludeCooldowns,
    supplyMode: r.supplyMode,
    gatherCompanion: r.gatherCompanion,
    dualViewMode: r.dualViewMode,
    profSpec: r.profSpec,
    dedicatedStudyDays: r.dedicatedStudyDays,
    dedicatedStudyIsLowest: r.dedicatedStudyIsLowest,
    dedicatedStudyMode: r.dedicatedStudyMode,
    useDisenchant1to50: r.useDisenchant1to50,
    masterChef: r.masterChef,
    arcaneSalvager: r.arcaneSalvager,
    questSkillPoints: r.questSkillPoints,
    gatherMult: r.gatherMult,
    priceFavorViaCrates: r.priceFavorViaCrates,
    minRecipeStock: r.minRecipeStock,
    allowedAcq: [...r.allowedAcq],
    allowedStations: [...r.allowedStations],
    maxRecipeCost: r.maxRecipeCost,
    minSoldForAh: r.minSoldForAh,
    marketCapDays: r.marketCapDays,
    vendorMats: r.vendorMats,
    hideOppFaction: r.hideOppFaction,
  };
}

export function saveRouteConfig() {
  try { localStorage.setItem(ROUTE_STORAGE_KEY, JSON.stringify(serializeRouteConfig())); } catch {}
}

export function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      house: state.house,
      metric: state.metric,
      lang: state.lang,
      manualPrices: state.manualPrices,
      knownRecipes: [...state.knownRecipes],
      excludedRecipes: [...state.excludedRecipes],
      watchlist: [...state.watchlist],
      checkedShopByProf: serializeSetMap(state.checkedShopByProf),
      checkedToolByProf: serializeSetMap(state.checkedToolByProf),
    }));
  } catch {}
}

export function saveMarketCache() {
  try {
    localStorage.setItem(MARKET_KEY, JSON.stringify({
      liveMarket: state.liveMarket,
      liveDailyHist: state.liveDailyHist,
    }));
  } catch {
    // Quota failures must never break user preferences
  }
}

export function savePersisted() {
  savePrefs();
  saveMarketCache();
}
