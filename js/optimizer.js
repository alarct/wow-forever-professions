// High-performance Optimal Leveling Route Engine (1–300)
// Zero-allocation inner loop + indexed bitmask + smart counterfactual fast-paths
// + exact fallback retention during pruning + full result memoization.

import {
  PROF_BY_SLUG,
  GATHER_BY_SLUG,
  CRAFT_PAIR_MAP,
  GATHER_COMPANION_META,
  PROF_SPECS,
  HOUSE_LABELS,
  PROF_RANKS,
} from "./constants.js";
import { state, versions, serializeRouteConfig } from "./state.js";
import {
  DATA,
  MADE_BY_RECIPES,
  RECIPES_BY_PROF,
  VENDOR_SOLD_SET,
  getStationsForProf,
  getMapsModule,
} from "./data-loader.js";
import {
  getItemInfo,
  getMarketEntry,
  getAhPrice,
  getAhStock,
  applyBartering,
  maxSkillForCharLevel,
  getReagentCost,
  getItemSoldPerDay,
  getRequiredToolsForRoute,
  getDisenchantEv,
  getRecipeLearnInfo,
  skillProb,
  evalRecipe,
  evalRecipeSafety,
} from "./pricing.js";

const routeCache = new Map();
const MAX_ROUTE_CACHE = 24;

function buildRouteCacheKey() {
  const cfg = serializeRouteConfig();
  return JSON.stringify([
    cfg,
    state.house,
    state.metric,
    state.lang,
    versions.market,
    versions.manual,
    versions.hist,
    [...state.knownRecipes].sort((a, b) => a - b),
    [...state.excludedRecipes].sort((a, b) => a - b),
  ]);
}

export function clearRouteCache() {
  routeCache.clear();
}

export function computeOptimalRoute(opts = {}) {
  const cfg = state.route;
  const cacheKey = !opts.skipCounterfactual ? buildRouteCacheKey() : null;
  if (cacheKey && routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey);
  }

  const start = Math.max(1, Math.min(299, Number(cfg.from) || 1));
  const requestedEnd = Math.max(start + 1, Math.min(300, Number(cfg.to) || 300));
  const charCap = maxSkillForCharLevel(cfg.prof, cfg.charLevel);
  const end = Math.min(requestedEnd, charCap);
  const cappedByCharLevel = requestedEnd > charCap;

  if (end <= start) {
    return {
      feasible: false,
      reason: "char_level",
      failedAt: start,
      start,
      end: requestedEnd,
      charCap,
      cappedByCharLevel: true,
    };
  }

  if (GATHER_BY_SLUG[cfg.prof] && cfg.prof !== "mining") {
    return {
      feasible: true,
      isGatherGuide: true,
      prof: cfg.prof,
      guide: DATA.gatheringGuides?.[cfg.prof] || null,
      start,
      end,
      requestedEnd,
      charCap,
      cappedByCharLevel,
    };
  }

  const profRecipes = RECIPES_BY_PROF.get(cfg.prof) || [];
  const isMinInvest = cfg.algo === "min_invest";
  const isSafeMode = cfg.algo === "safe_margin";
  const isMinCrafts = cfg.algo === "min_crafts";
  const isCheapLevel = cfg.algo === "cheap_level";
  const pairInfo = CRAFT_PAIR_MAP[cfg.prof] || null;
  const isSelfFound = cfg.supplyMode === "self_found" && Boolean(pairInfo);
  const effectiveCompanion = isSelfFound
    ? (pairInfo?.source || "none")
    : ((cfg.gatherCompanion && cfg.gatherCompanion !== "none" && cfg.gatherCompanion !== pairInfo?.source) ? cfg.gatherCompanion : "none");
  const isNaturalPair = Boolean(effectiveCompanion !== "none" && effectiveCompanion === pairInfo?.source);
  const mapsMod = getMapsModule();
  const isDualRoute = Boolean(
    effectiveCompanion !== "none" &&
    (mapsMod?.EXPERT_GATHER_PHASES?.[effectiveCompanion] || GATHER_COMPANION_META[effectiveCompanion])
  );
  const applyBarter = Number(cfg.bartering || 0) > 0;
  const includeDeposit = cfg.sellMode === "ah";
  const userFaction = HOUSE_LABELS[state.house]?.faction || null;
  const timeVal = isCheapLevel ? Math.max(0, Number(cfg.timeValue || 0)) : 0;

  const buyCostMap = new Map();
  const getBuyCached = (itemId) => {
    let v = buyCostMap.get(itemId);
    if (v === undefined) {
      v = getReagentCost(itemId, cfg.vendorMats, state.house, applyBarter);
      buyCostMap.set(itemId, v);
    }
    return v;
  };

  const specAllowed = (r) => {
    if (!r.profSpec || !PROF_SPECS[cfg.prof]) return true;
    if (cfg.profSpec === "all") return true;
    if (cfg.profSpec === "none" || !cfg.profSpec) return false;
    return r.profSpec === cfg.profSpec;
  };

  const buildGatherSchedule = () => {
    if (!isSelfFound || !pairInfo) return [];
    const src = pairInfo.source;
    let rawBrackets = [];
    if (src === "cloth_drops") {
      rawBrackets = [
        { from: 1,   to: 75,  yields: [[2589, 180]] },
        { from: 75,  to: 150, yields: [[2592, 160]] },
        { from: 125, to: 210, yields: [[4306, 220]] },
        { from: 195, to: 260, yields: [[4338, 180]] },
        { from: 245, to: 300, yields: [[14047, 200]] },
      ];
    } else if (src === "disenchant") {
      rawBrackets = [
        { from: 1,   to: 75,  yields: [[247786, 40], [10940, 100], [10938, 28], [10939, 18], [10978, 6]] },
        { from: 75,  to: 150, yields: [[11083, 95], [10998, 22], [11082, 18], [11084, 6]] },
        { from: 150, to: 225, yields: [[11137, 100], [11134, 24], [11135, 20]] },
        { from: 215, to: 265, yields: [[11176, 90], [11174, 22], [11175, 18]] },
        { from: 255, to: 300, yields: [[16204, 65], [16202, 18], [16203, 14]] },
      ];
    } else if (src === "mining" && cfg.prof !== "mining") {
      const gBrackets = DATA.gatheringGuides?.mining?.brackets || [];
      const oreIdSet = new Set([2770, 2771, 2775, 2772, 2776, 3858, 7911, 10620, 249426]);
      const barByBracket = [
        [[2840, 90]],
        [[2841, 90], [3576, 35], [2842, 16]],
        [[3575, 85], [3859, 25], [3577, 20]],
        [[3860, 160], [6037, 25]],
        [[12359, 170]],
      ];
      rawBrackets = gBrackets.map((b, idx) => ({
        from: b.from,
        to: b.to,
        yields: [
          ...(b.yields || []).filter(([id]) => !oreIdSet.has(id)),
          ...(barByBracket[idx] || []),
        ],
      }));
    } else {
      rawBrackets = DATA.gatheringGuides?.[src]?.brackets || [];
    }

    const gMult = Math.max(0.25, Math.min(3, Number(cfg.gatherMult || 1)));
    const out = [];
    for (const b of rawBrackets) {
      if (b.to <= start || b.from >= end) continue;
      const span = Math.max(1, b.to - b.from);
      const ov = Math.max(0, Math.min(end, b.to) - Math.max(start, b.from));
      const ratio = Math.min(1, ov / span);
      if (ratio <= 0) continue;
      out.push({
        unlockAt: Math.max(start, b.from),
        yields: (b.yields || []).map(([id, qty]) => [id, Math.max(1, Math.round(qty * ratio * gMult))]),
      });
    }
    return out.sort((a, b) => a.unlockAt - b.unlockAt);
  };
  const gatherSchedule = buildGatherSchedule();

  const isRecipeFactionAllowed = (r, learn) => {
    if (!cfg.hideOppFaction || !userFaction) return true;
    if (r.s === 1229504 && userFaction === "Alliance") return false;
    if (r.s === 1263425 && userFaction === "Horde") return false;
    if (r.side && r.side !== userFaction) return false;
    if (learn?.oppFactionOnly && !learn.known) {
      if (!cfg.allowedAcq.has("ah_drop") || learn.cost === null) return false;
      if (cfg.minRecipeStock > 0 && (learn.ahStock || 0) < cfg.minRecipeStock) return false;
    }
    return true;
  };

  const isStationAllowed = (r) => {
    if (!cfg.allowedStations) return true;
    return cfg.allowedStations.has(r.focus || "");
  };

  const candidates = [];
  for (let i = 0; i < profRecipes.length; i++) {
    const r = profRecipes[i];
    if (!specAllowed(r)) continue;
    if (state.excludedRecipes.has(r.s)) continue;
    if (cfg.excludeReqInf && r.reqInf) continue;
    if (cfg.excludeCooldowns && (r.cd || 0) >= 3600) continue;
    if (!isStationAllowed(r)) continue;
    if (!cfg.allowedAcq.has(r.acq)) continue;

    const ev = evalRecipe(r, {
      vendorMats: cfg.vendorMats,
      ahCut: true,
      sellMode: cfg.sellMode,
      minSoldForAh: cfg.minSoldForAh,
      applyBarter,
      includeDeposit,
    });
    if (!ev.completeMats) continue;
    if (!isRecipeFactionAllowed(r, ev.learn)) continue;

    if (!ev.learn.known && (r.acq === "ah_drop" || ev.learn.oppFactionOnly)) {
      if (ev.learn.cost === null) continue;
      if (cfg.minRecipeStock > 0 && (ev.learn.ahStock || 0) < cfg.minRecipeStock) continue;
      if (cfg.maxRecipeCost > 0 && ev.effectiveLearnCost > cfg.maxRecipeCost) continue;
    }

    const sf = evalRecipeSafety(ev, cfg.vendorMats, true);
    ev.histMargin = sf.hm;
    ev.isSafeMargin = sf.isSafeMargin;
    ev.safeUnitAhNet = sf.safeUnitAhNet;
    candidates.push(ev);
  }

  if (cfg.prof === "enchanting" && cfg.useDisenchant1to50 && start < 50) {
    let bestGreen = null;
    const deSrc = DATA.deMeta || {};
    for (const [idStr, dm] of Object.entries(deSrc)) {
      if (dm[0] !== 2 || dm[3] > 20 || dm[2] === 19) continue;
      if (dm[1] !== 2 && dm[1] !== 4) continue;
      const id = Number(idStr);
      const ahp = getAhPrice(id);
      if (ahp == null || ahp <= 0) continue;
      const de = getDisenchantEv(id);
      if (!de.canDe) continue;
      if (!bestGreen || ahp < bestGreen.price) bestGreen = { id, price: ahp, de };
    }
    const greenPrice = bestGreen ? bestGreen.price : 1500;
    const greenLabel = bestGreen ? getItemInfo(bestGreen.id).name : "Equipo verde nv. 1–20";
    const dustAh = getAhPrice(10940) ?? 0;
    const mDust = getMarketEntry(10940);
    const dustHist = (mDust && mDust[5] > 0) ? Math.min(dustAh || Infinity, mDust[5]) : dustAh;
    const deMult = cfg.arcaneSalvager ? 1.25 : 1.0;
    const dustNet = Math.round(dustAh * 0.95);
    const dustCapNet = Math.round((dustHist || 0) * 0.95);
    candidates.push({
      r: { s: -2001, n: `Desencantar ${greenLabel} (1–50)`, ic: 132853, req: 1, y: 25, gr: 40, g: 50, prof: "enchanting", acq: "trainer", r: [], make: [10940, +(1.5 * deMult).toFixed(2)], focus: "" },
      isDisenchantStep: true,
      isEstimatedStep: true,
      reagents: [],
      effReagents: [],
      completeMats: true,
      completeOut: true,
      complete: true,
      matCost: greenPrice,
      effMatCost: greenPrice,
      rev: dustCapNet * 1.5 * deMult,
      revSource: "ah",
      craftedInfo: getItemInfo(10940),
      craftedUnitAh: dustAh,
      histUnitAh: mDust?.[5] || dustAh,
      cappedUnitAh: dustHist || dustAh,
      cappedUnitAhNet: dustCapNet,
      isPriceSpike: Boolean(dustAh && mDust?.[5] > 0 && dustAh > mDust[5] * 1.4),
      unitAhNet: dustNet,
      safeUnitAhNet: dustCapNet,
      unitVendorSell: 0,
      outStock: getAhStock(10940),
      soldPerDay: getItemSoldPerDay(10940),
      learn: { label: "Desencantar (nv. 5)", badge: cfg.arcaneSalvager ? "DE 1–50 (+25% Salv.)" : "DE 1–50 · Est.", cost: 0, source: "trainer", known: true },
      effectiveLearnCost: 0,
      histMargin: null,
      isSafeMargin: true,
    });
  }

  // Recursive intermediate resolution ("fabricar vs comprar")
  const interMemo = new Map();
  function resolveMat(itemId, skillAt, visiting = null) {
    const key = itemId * 512 + skillAt;
    const cached = interMemo.get(key);
    if (cached !== undefined) return cached;
    const buy = getBuyCached(itemId);
    let best = {
      unitPrice: buy.price,
      source: buy.source,
      craftRecipe: null,
      outQty: 1,
      subMats: null,
    };

    if (cfg.useIntermediates && (!visiting || !visiting.has(itemId)) && MADE_BY_RECIPES.has(itemId)) {
      const nextVisit = visiting ? new Set(visiting) : new Set();
      nextVisit.add(itemId);
      for (const ir of MADE_BY_RECIPES.get(itemId)) {
        if (ir.prof !== cfg.prof) continue;
        if (!specAllowed(ir)) continue;
        if (ir.req > skillAt) continue;
        if (state.excludedRecipes.has(ir.s)) continue;
        if (cfg.excludeReqInf && ir.reqInf) continue;
        if ((ir.cd || 0) >= 3600) continue;
        if (!isStationAllowed(ir)) continue;
        if (!cfg.allowedAcq.has(ir.acq)) continue;
        const irLearn = getRecipeLearnInfo(ir, applyBarter);
        if (!isRecipeFactionAllowed(ir, irLearn)) continue;
        if (!irLearn.known && ir.acq !== "trainer" && ir.acq !== "vendor") continue;

        let totalSub = 0;
        let okSub = true;
        const subMats = [];
        for (const [subId, subQty] of ir.r) {
          const sm = resolveMat(subId, skillAt, nextVisit);
          if (sm.unitPrice === null) { okSub = false; break; }
          totalSub += sm.unitPrice * subQty;
          subMats.push({ id: subId, qty: subQty, resolved: sm });
        }
        if (!okSub) continue;
        const outQty = Math.max(1, ir.make?.[1] || 1);
        const unitCraft = Math.round(totalSub / outQty);
        if (best.unitPrice === null || unitCraft < best.unitPrice) {
          best = {
            unitPrice: unitCraft,
            source: "craft",
            craftRecipe: ir,
            craftLearn: irLearn,
            outQty,
            subMats,
          };
        }
      }
    }
    interMemo.set(key, best);
    return best;
  }

  // Assign compact dense indices for O(1) Uint8Array allowedMask checks
  for (let i = 0; i < candidates.length; i++) {
    const ev = candidates[i];
    ev._idx = i;
    if (!cfg.useIntermediates) {
      ev.effMatCost = ev.matCost;
      ev.effReagents = ev.reagents.map(rg => ({ ...rg, effUnitPrice: rg.unitPrice, effSource: rg.source, craftRecipe: null }));
    } else {
      let effTotal = 0;
      let usesInter = false;
      const effReagents = ev.reagents.map(rg => {
        const rm = resolveMat(rg.id, ev.r.req);
        const up = rm.unitPrice ?? rg.unitPrice ?? 0;
        effTotal += up * rg.qty;
        if (rm.source === "craft") usesInter = true;
        return {
          ...rg,
          effUnitPrice: up,
          effSource: rm.source,
          craftRecipe: rm.craftRecipe,
          resolved: rm,
        };
      });
      ev.effMatCost = effTotal;
      ev.usesInter = usesInter;
      ev.effReagents = effReagents;
    }

    let staticUnitGross = 0;
    let staticUnitAhOnly = 0;
    let hasCraftableSub = false;
    if (ev.isDisenchantStep) {
      staticUnitGross = ev.effMatCost ?? ev.matCost ?? 0;
      if (isSelfFound) staticUnitAhOnly = staticUnitGross;
    } else {
      const rgs = ev.effReagents;
      for (let j = 0; j < rgs.length; j++) {
        const rg = rgs[j];
        const ep = rg.effUnitPrice ?? rg.unitPrice ?? 0;
        const c = ep * rg.qty;
        staticUnitGross += c;
        if (rg.effSource === "craft") hasCraftableSub = true;
        if (isSelfFound && (rg.effSource || rg.source) !== "vendor" && !VENDOR_SOLD_SET.has(rg.id)) {
          staticUnitAhOnly += c;
        }
      }
    }
    ev._staticUnitGross = staticUnitGross;
    ev._staticUnitAhOnly = staticUnitAhOnly;
    ev._hasCraftableSub = hasCraftableSub;

    // Precompute compact flat reagent tuple lists for zero-alloc pool checks
    const rgCount = ev.effReagents.length;
    ev._rgIds = new Int32Array(rgCount);
    ev._rgQtys = new Float64Array(rgCount);
    ev._rgPrices = new Float64Array(rgCount);
    ev._rgAhOnly = new Uint8Array(rgCount);
    ev._rgResolved = new Array(rgCount);
    for (let j = 0; j < rgCount; j++) {
      const rg = ev.effReagents[j];
      ev._rgIds[j] = rg.id;
      ev._rgQtys[j] = rg.qty;
      ev._rgPrices[j] = rg.effUnitPrice ?? rg.unitPrice ?? 0;
      ev._rgAhOnly[j] = (isSelfFound && (rg.effSource || rg.source) !== "vendor" && !VENDOR_SOLD_SET.has(rg.id)) ? 1 : 0;
      ev._rgResolved[j] = rg.resolved || null;
    }

    const outId = ev.r.make?.[0] || null;
    const outQty = ev.r.make?.[1] || 1;
    const baseAhNet = ev.cappedUnitAhNet ?? ev.unitAhNet ?? 0;
    const safeAhNet = Math.min(baseAhNet, ev.safeUnitAhNet ?? baseAhNet);
    const effUnitAhNet = isSafeMode
      ? safeAhNet
      : (isCheapLevel ? Math.max(ev.unitVendorSell || 0, Math.round(baseAhNet * 0.50)) : baseAhNet);
    const liquidEnough = ev.soldPerDay >= cfg.minSoldForAh;
    const canSellAh = Boolean(
      cfg.sellMode === "ah" &&
      outId &&
      (!isSafeMode || ev.isSafeMargin) &&
      ev.craftedUnitAh &&
      effUnitAhNet > (ev.unitVendorSell || 0) &&
      liquidEnough
    );
    const stockCap = ev.outStock > 0 ? ev.outStock : 0;
    const dayCap = cfg.marketCapDays > 0 ? (ev.soldPerDay * cfg.marketCapDays) : Infinity;
    ev._outId = outId;
    ev._outQty = outQty;
    ev._outIsNonVendor = Boolean(outId && !VENDOR_SOLD_SET.has(outId));
    ev._effUnitAhNet = effUnitAhNet;
    ev._canSellAh = canSellAh;
    ev._capUnits = Math.min(dayCap, stockCap);
    ev._stockCap = stockCap;
    ev._dayCap = dayCap;
    ev._unitVendorSell = ev.unitVendorSell || 0;
    ev._unitCraftVal = (ev.effMatCost ?? ev.matCost ?? 0) / Math.max(1, outQty);
    ev._unsafeFallback = Boolean(
      isSafeMode && !ev.isSafeMargin && cfg.sellMode === "ah" && outId &&
      ev.craftedUnitAh && baseAhNet > (ev.unitVendorSell || 0) && liquidEnough
    );
    ev._avoidedBuy = outId ? getBuyCached(outId).price : null;
  }

  const candCount = candidates.length;
  const candBySpell = new Map(candidates.map(c => [c.r.s, c]));
  const candsBySkill = new Array(end);
  const lowProbBySkill = new Array(end).fill(false);

  for (let x = start; x < end; x++) {
    const list = [];
    for (let i = 0; i < candCount; i++) {
      const ev = candidates[i];
      const p = skillProb(ev.r, x);
      if (p >= cfg.minProb && p > 0) {
        list.push({ ev, p, expCrafts: 1 / p, varCrafts: (1 - p) / (p * p), lowProbFallback: false });
      }
    }
    if (list.length === 0) {
      let fallback = [];
      for (let i = 0; i < candCount; i++) {
        const ev = candidates[i];
        const p = skillProb(ev.r, x);
        if (p >= 0.25 && p > 0) {
          fallback.push({ ev, p, expCrafts: 1 / p, varCrafts: (1 - p) / (p * p), lowProbFallback: true });
        }
      }
      if (fallback.length === 0) {
        for (let i = 0; i < candCount; i++) {
          const ev = candidates[i];
          const p = skillProb(ev.r, x);
          if (p > 0) {
            fallback.push({ ev, p, expCrafts: 1 / p, varCrafts: (1 - p) / (p * p), lowProbFallback: true });
          }
        }
      }
      if (fallback.length > 0) {
        candsBySkill[x] = fallback;
        lowProbBySkill[x] = true;
        continue;
      }
    }
    candsBySkill[x] = list;
  }

  // Reusable revenue computation into scalar fields (zero GC in hot loop)
  let _rRev = 0, _rAh = 0, _rVen = 0, _rCap = false, _rStockCap = false, _rUnsafe = false;
  function calcPointRevenue(ev, expCrafts, ahUsedQty) {
    if (!ev._outId || cfg.sellMode === "none") {
      _rRev = 0; _rAh = 0; _rVen = 0; _rCap = false; _rStockCap = false; _rUnsafe = false;
      return;
    }
    const produced = ev._outQty * expCrafts;
    if (cfg.sellMode === "vendor" || !ev._canSellAh) {
      _rRev = produced * ev._unitVendorSell;
      _rAh = 0; _rVen = produced; _rCap = false; _rStockCap = false; _rUnsafe = ev._unsafeFallback;
      return;
    }
    const used = ahUsedQty.size ? (ahUsedQty.get(ev._outId) || 0) : 0;
    const rem = ev._capUnits > used ? ev._capUnits - used : 0;
    const ahUnits = produced < rem ? produced : rem;
    const vendorUnits = produced - ahUnits;
    _rRev = ahUnits * ev._effUnitAhNet + vendorUnits * ev._unitVendorSell;
    _rAh = ahUnits;
    _rVen = vendorUnits;
    _rCap = vendorUnits > 0.001;
    _rStockCap = ev._stockCap < ev._dayCap && vendorUnits > 0.001;
    _rUnsafe = false;
  }

  const pMeta = PROF_BY_SLUG[cfg.prof];
  const rankMilestones = [];
  let rankTrainCost = 0;
  for (const rk of PROF_RANKS) {
    const prevCap = rk.id === "apprentice" ? 0 : (rk.id === "journeyman" ? 75 : (rk.id === "expert" ? 150 : 225));
    if (rk.id === "apprentice") continue;
    if (start <= prevCap && end > prevCap) {
      const rawC = pMeta?.secondary ? (rk.secCost ?? rk.cost) : rk.cost;
      const cost = applyBartering(rawC, applyBarter) || 0;
      rankTrainCost += cost;
      rankMilestones.push({ ...rk, prevCap, effCost: cost });
    }
  }

  const eligibleInterOutputs = new Set();
  if (cfg.useIntermediates) {
    for (let i = 0; i < profRecipes.length; i++) {
      const r = profRecipes[i];
      if (!r.make?.[0]) continue;
      if (r.g == null || r.g <= start || r.req >= end) continue;
      if (!specAllowed(r) || state.excludedRecipes.has(r.s)) continue;
      if ((cfg.excludeReqInf && r.reqInf) || (r.cd || 0) >= 3600) continue;
      if (!isStationAllowed(r) || !cfg.allowedAcq.has(r.acq)) continue;
      const il = getRecipeLearnInfo(r, applyBarter);
      if (!isRecipeFactionAllowed(r, il)) continue;
      if (!il.known && r.acq !== "trainer" && r.acq !== "vendor") continue;
      eligibleInterOutputs.add(r.make[0]);
    }
  }

  // Reusable scratch buffers for pool delta tracking (zero Map allocs per candidate)
  const _tCSIds = [];
  const _tCSQtys = [];
  const _tCPIds = [];
  const _tCPQtys = [];
  const _tGIds = [];
  const _tGQtys = [];
  const _bCSIds = [];
  const _bCSQtys = [];
  const _bCPIds = [];
  const _bCPQtys = [];
  const _bGIds = [];
  const _bGQtys = [];

  function findTaken(ids, qtys, id) {
    let sum = 0;
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] === id) sum += qtys[i];
    }
    return sum;
  }

  // Pre-allocated mask builder for allowedSet
  const maskBuf = new Uint8Array(candCount);
  function fillMask(allowedSet) {
    if (!allowedSet) return null;
    maskBuf.fill(0);
    for (const sid of allowedSet) {
      const ev = candBySpell.get(sid);
      if (ev) maskBuf[ev._idx] = 1;
    }
    return maskBuf;
  }

  function solveWithAllowed(allowedSet, demandQuota = null, allowPreCraftLookahead = false, collectAlts = false) {
    const mask = fillMask(allowedSet);
    const points = collectAlts ? new Array(end - start) : null;
    const chosenEvs = collectAlts ? null : new Array(end - start);
    const chosenScores = collectAlts ? null : new Float64Array(end - start);

    let totalNetCraft = 0;
    let totalGrossMat = 0;
    let totalRev = 0;
    let totalCrafts = 0;
    let totalVarCrafts = 0;
    let totalScore = 0;
    const usedMask = new Uint8Array(candCount);
    const usedSet = new Set();
    const ahUsedQty = new Map();
    const craftSaved = new Map();
    const craftSold = new Map();
    const craftCredit = new Map();
    const gatherPool = new Map();
    let gPtr = 0;
    let prevSpellId = null;

    let _peGross = 0, _peAhOnly = 0, _peRevAdj = 0, _peOrdPen = 0;

    const evalPointCostScratch = (ev, expCrafts, skillAt) => {
      _tCSIds.length = 0; _tCSQtys.length = 0;
      _tCPIds.length = 0; _tCPQtys.length = 0;
      _tGIds.length = 0; _tGQtys.length = 0;
      _peRevAdj = 0;
      _peOrdPen = 0;

      const hasCS = craftSaved.size > 0;
      const hasCP = craftSold.size > 0;
      const hasG = isSelfFound && gatherPool.size > 0;

      if (!ev._hasCraftableSub && !hasCS && !hasCP && !hasG) {
        _peGross = ev._staticUnitGross * expCrafts;
        _peAhOnly = ev._staticUnitAhOnly * expCrafts;
        return;
      }

      if (ev.isDisenchantStep) {
        _peGross = (ev.effMatCost ?? ev.matCost ?? 0) * expCrafts;
        _peAhOnly = isSelfFound ? _peGross : 0;
        return;
      }

      const ids = ev._rgIds;
      const qtys = ev._rgQtys;
      const prices = ev._rgPrices;
      const ahOnlyFlags = ev._rgAhOnly;
      const resolvedArr = ev._rgResolved;
      const nRg = ids.length;

      let needsSlow = ev._hasCraftableSub;
      if (!needsSlow && (hasCS || hasCP || hasG)) {
        for (let j = 0; j < nRg; j++) {
          const id = ids[j];
          if ((hasCS && craftSaved.has(id)) || (hasCP && craftSold.has(id)) || (hasG && gatherPool.has(id))) {
            needsSlow = true;
            break;
          }
        }
      }
      if (!needsSlow) {
        _peGross = ev._staticUnitGross * expCrafts;
        _peAhOnly = ev._staticUnitAhOnly * expCrafts;
        return;
      }

      let cashMat = 0;
      let ahOnlyMat = 0;

      const takeMat = (itemId, qtyNeeded, effPrice, resolved, isAhOnlyFallback) => {
        if (qtyNeeded <= 0.0001) return;
        let rem = qtyNeeded;
        if (craftSaved.size) {
          const curAvail = craftSaved.get(itemId);
          if (curAvail > 0) {
            const availSaved = curAvail - (_tCSIds.length ? findTaken(_tCSIds, _tCSQtys, itemId) : 0);
            if (availSaved > 0) {
              const uS = availSaved < rem ? availSaved : rem;
              _tCSIds.push(itemId); _tCSQtys.push(uS);
              rem -= uS;
            }
          }
        }
        if (rem > 0.0001 && craftSold.size) {
          const curAvail = craftSold.get(itemId);
          if (curAvail > 0) {
            const availSold = curAvail - (_tCPIds.length ? findTaken(_tCPIds, _tCPQtys, itemId) : 0);
            if (availSold > 0) {
              const uP = availSold < rem ? availSold : rem;
              _tCPIds.push(itemId); _tCPQtys.push(uP);
              _peRevAdj += uP * (craftCredit.get(itemId) || 0);
              rem -= uP;
            }
          }
        }
        if (rem <= 0.0001) return;
        if (isSelfFound && gatherPool.size) {
          const curAvail = gatherPool.get(itemId);
          if (curAvail > 0) {
            const availG = curAvail - (_tGIds.length ? findTaken(_tGIds, _tGQtys, itemId) : 0);
            if (availG > 0) {
              const uG = availG < rem ? availG : rem;
              _tGIds.push(itemId); _tGQtys.push(uG);
              rem -= uG;
            }
          }
        }
        if (rem <= 0.0001) return;

        const ir = resolved?.source === "craft" ? resolved.craftRecipe : null;
        if (!allowPreCraftLookahead && cfg.useIntermediates && ir && skillProb(ir, skillAt) > 0) {
          const buyNow = getBuyCached(itemId);
          if (buyNow.price !== null) {
            const cost = buyNow.price * rem;
            cashMat += cost;
            if (isSelfFound && buyNow.source !== "vendor" && !VENDOR_SOLD_SET.has(itemId)) ahOnlyMat += cost;
          } else {
            const cost = (effPrice || 0) * rem;
            cashMat += cost;
            _peOrdPen += 500 * rem;
            if (isSelfFound && isAhOnlyFallback) ahOnlyMat += cost;
          }
          return;
        }

        if (isSelfFound && resolved && resolved.source === "craft" && resolved.craftRecipe && resolved.subMats) {
          const batches = rem / Math.max(1, resolved.outQty || 1);
          const smList = resolved.subMats;
          for (let k = 0; k < smList.length; k++) {
            const sm = smList[k];
            const smAh = sm.resolved.source !== "vendor" && !VENDOR_SOLD_SET.has(sm.id);
            takeMat(sm.id, sm.qty * batches, sm.resolved.unitPrice || 0, sm.resolved, smAh);
          }
          return;
        }
        const cost = (effPrice || 0) * rem;
        cashMat += cost;
        if (isSelfFound && isAhOnlyFallback) ahOnlyMat += cost;
      };

      for (let j = 0; j < nRg; j++) {
        takeMat(ids[j], qtys[j] * expCrafts, prices[j], resolvedArr[j], ahOnlyFlags[j] === 1);
      }
      _peGross = cashMat;
      _peAhOnly = ahOnlyMat;
    };

    const copyScratchToBest = () => {
      _bCSIds.length = _tCSIds.length; _bCSQtys.length = _tCSQtys.length;
      for (let i = 0; i < _tCSIds.length; i++) { _bCSIds[i] = _tCSIds[i]; _bCSQtys[i] = _tCSQtys[i]; }
      _bCPIds.length = _tCPIds.length; _bCPQtys.length = _tCPQtys.length;
      for (let i = 0; i < _tCPIds.length; i++) { _bCPIds[i] = _tCPIds[i]; _bCPQtys[i] = _tCPQtys[i]; }
      _bGIds.length = _tGIds.length; _bGQtys.length = _tGQtys.length;
      for (let i = 0; i < _tGIds.length; i++) { _bGIds[i] = _tGIds[i]; _bGQtys[i] = _tGQtys[i]; }
    };

    for (let x = start; x < end; x++) {
      while (gPtr < gatherSchedule.length && gatherSchedule[gPtr].unlockAt <= x) {
        const ylds = gatherSchedule[gPtr].yields;
        for (let y = 0; y < ylds.length; y++) {
          const gid = ylds[y][0];
          gatherPool.set(gid, (gatherPool.get(gid) || 0) + ylds[y][1]);
        }
        gPtr++;
      }

      const skList = candsBySkill[x];
      const ranked = collectAlts ? [] : null;

      let hasBest = false;
      let bEv = null, bP = 0, bExp = 0, bVar = 0, bLow = false;
      let bGross = 0, bRev = 0, bRawRev = 0, bAh = 0, bVen = 0, bMarg = 0, bScore = 0, bRank = Infinity;
      let bSaved = 0, bSurp = 0;

      for (let i = 0; i < skList.length; i++) {
        const item = skList[i];
        const ev = item.ev;
        if (mask && !mask[ev._idx]) continue;
        const expCrafts = item.expCrafts;
        evalPointCostScratch(ev, expCrafts, x);
        const grossMat = _peGross;

        const outId = ev._outId;
        const prod = outId ? ev._outQty * expCrafts : 0;
        let savedForFuture = 0;
        let futureCreditUnit = 0;
        if (!allowPreCraftLookahead && demandQuota && outId && prod > 0) {
          const dq = demandQuota.get(outId);
          if (dq && dq.qty > 0 && x < dq.maxConsumerSkill) {
            const avail = (craftSaved.size ? (craftSaved.get(outId) || 0) : 0) + (craftSold.size ? (craftSold.get(outId) || 0) : 0);
            const remDemand = dq.qty - avail;
            if (remDemand > 0.0001) {
              savedForFuture = prod < remDemand ? prod : remDemand;
              calcPointRevenue(ev, expCrafts, ahUsedQty);
              const fullSellUnit = _rRev / prod;
              const minFloor = ev._unitCraftVal > fullSellUnit ? ev._unitCraftVal : fullSellUnit;
              futureCreditUnit = ev._avoidedBuy != null
                ? (ev._avoidedBuy < minFloor ? ev._avoidedBuy : minFloor)
                : minFloor;
            }
          }
        }

        const surplus = prod > savedForFuture ? prod - savedForFuture : 0;
        if (savedForFuture > 0.0001) {
          if (surplus > 0.0001) calcPointRevenue(ev, expCrafts * (surplus / prod), ahUsedQty);
          else { _rRev = 0; _rAh = 0; _rVen = 0; _rCap = false; _rStockCap = false; _rUnsafe = false; }
        } else {
          calcPointRevenue(ev, expCrafts, ahUsedQty);
        }

        const rawRev = _rRev;
        const effRev = rawRev - _peRevAdj;
        const marginalCost = grossMat - effRev;
        const sfMult = (isSelfFound && ev._outIsNonVendor) ? 2.5 : 1.0;
        const shadowCredit = savedForFuture * futureCreditUnit * sfMult;
        const surplusFrac = prod > 0 ? (surplus / prod) : 1;

        let realScore = marginalCost;
        let rankMetric = marginalCost - shadowCredit;
        if (isMinInvest) {
          realScore = grossMat;
          rankMetric = (grossMat > shadowCredit ? grossMat - shadowCredit : 0) + _peRevAdj;
        } else if (isMinCrafts) {
          realScore = expCrafts * 1e6 + marginalCost;
          rankMetric = expCrafts * 1e6 + (marginalCost - shadowCredit);
        } else if (isCheapLevel) {
          realScore = marginalCost + timeVal * expCrafts;
          rankMetric = (marginalCost - shadowCredit) + timeVal * expCrafts * surplusFrac;
        }
        if (isSelfFound && _peAhOnly > 0) {
          const pen = _peAhOnly * 2.0;
          rankMetric += pen;
          if (!isMinCrafts) realScore += pen;
        }
        if (_peOrdPen > 0) rankMetric += _peOrdPen;
        if (prevSpellId === ev.r.s) rankMetric -= (savedForFuture > 0.001 ? 8 : 1.5);

        if (collectAlts) {
          ranked.push({
            ev, p: item.p, expCrafts, varCrafts: item.varCrafts, lowProbFallback: item.lowProbFallback,
            grossMat,
            revObj: { rev: effRev, rawRev, ahUnits: _rAh, vendorUnits: _rVen, capped: _rCap, stockCapped: _rStockCap, unsafeFallback: _rUnsafe, revAdjust: _peRevAdj, savedForFuture, surplus },
            marginalCost, realScore, rankMetric,
          });
        }

        if (!hasBest || rankMetric < bRank || (rankMetric === bRank && (marginalCost < bMarg || (marginalCost === bMarg && grossMat < bGross)))) {
          hasBest = true;
          bEv = ev; bP = item.p; bExp = expCrafts; bVar = item.varCrafts; bLow = item.lowProbFallback;
          bGross = grossMat; bRev = effRev; bRawRev = rawRev; bAh = _rAh; bVen = _rVen;
          bMarg = marginalCost; bScore = realScore; bRank = rankMetric;
          bSaved = savedForFuture; bSurp = surplus;
          copyScratchToBest();
        }
      }

      if (!hasBest) {
        if (cfg.prof === "mining") {
          const br = (DATA.gatheringGuides?.mining?.brackets || []).find(b => x >= b.from && x < b.to)
            || (DATA.gatheringGuides?.mining?.brackets || []).find(b => x >= b.from - 15 && x <= b.to + 20)
            || { nodes: x < 200 ? "Vetas de Hierro / Plata" : "Vetas de Torio Enriquecido / Mitril", zonesA: "Mundo abierto", zonesH: "Mundo abierto" };
          const gEv = {
            r: { s: -1000 - br.from, n: `Picar en campo: ${br.nodes}`, ic: 136248, req: x, y: x, gr: x + 20, g: x + 50, prof: "mining", acq: "trainer", r: [], make: null, focus: "" },
            isGatherNode: true, gatherBracket: br, reagents: [], effReagents: [],
            effMatCost: 0, matCost: 0, effectiveLearnCost: 0,
            learn: { label: "Campo abierto", badge: "Picar veta", cost: 0, source: "trainer", known: true },
            unitAhNet: 0, safeUnitAhNet: 0, unitVendorSell: 0, soldPerDay: 0, isSafeMargin: true,
          };
          totalCrafts += 1.25;
          totalVarCrafts += 0.31;
          if (collectAlts) {
            points[x - start] = {
              x,
              best: {
                ev: gEv, p: 0.8, expCrafts: 1.25, varCrafts: 0.31, lowProbFallback: false,
                grossMat: 0, revObj: { rev: 0, ahUnits: 0, vendorUnits: 0, capped: false, unsafeFallback: false, rawRev: 0, revAdjust: 0, savedForFuture: 0, surplus: 0 },
                marginalCost: 0, realScore: 0, rankMetric: 0,
              },
              alts: [],
            };
          } else {
            chosenEvs[x - start] = gEv;
            chosenScores[x - start] = 0;
          }
          continue;
        }
        return { feasible: false, failedAt: x, points: [] };
      }

      prevSpellId = bEv.r.s;
      usedMask[bEv._idx] = 1;
      usedSet.add(bEv.r.s);

      for (let i = 0; i < _bCSIds.length; i++) {
        const cid = _bCSIds[i];
        const nv = (craftSaved.get(cid) || 0) - _bCSQtys[i];
        if (nv > 0.0001) craftSaved.set(cid, nv);
        else craftSaved.delete(cid);
      }
      for (let i = 0; i < _bCPIds.length; i++) {
        const cid = _bCPIds[i];
        const nv = (craftSold.get(cid) || 0) - _bCPQtys[i];
        if (nv > 0.0001) craftSold.set(cid, nv);
        else craftSold.delete(cid);
      }
      for (let i = 0; i < _bGIds.length; i++) {
        const gid = _bGIds[i];
        const nv = (gatherPool.get(gid) || 0) - _bGQtys[i];
        if (nv > 0.0001) gatherPool.set(gid, nv);
        else gatherPool.delete(gid);
      }
      if (bEv._outId) {
        const outId = bEv._outId;
        if (bSaved > 0) craftSaved.set(outId, (craftSaved.get(outId) || 0) + bSaved);
        if (bSurp > 0.0001) {
          const prevQ = craftSold.get(outId) || 0;
          const unitCred = bRawRev / bSurp;
          const nextQ = prevQ + bSurp;
          craftCredit.set(outId, ((craftCredit.get(outId) || 0) * prevQ + unitCred * bSurp) / nextQ);
          craftSold.set(outId, nextQ);
        }
        if (bAh > 0) ahUsedQty.set(outId, (ahUsedQty.get(outId) || 0) + bAh);
      }

      totalCrafts += bExp;
      totalVarCrafts += bVar;
      totalGrossMat += bGross;
      totalRev += bRev;
      totalNetCraft += bMarg;
      totalScore += bScore;

      if (collectAlts) {
        ranked.sort((a, b) => (a.rankMetric - b.rankMetric) || (a.marginalCost - b.marginalCost) || (a.grossMat - b.grossMat));
        points[x - start] = { x, best: ranked[0], alts: ranked.slice(1, 4) };
      } else {
        chosenEvs[x - start] = bEv;
        chosenScores[x - start] = isMinInvest ? bGross : (isCheapLevel || isMinCrafts ? bScore : bMarg);
      }
    }

    let learnCost = rankTrainCost;
    for (let i = 0; i < candCount; i++) {
      if (usedMask[i]) learnCost += candidates[i].effectiveLearnCost;
    }

    const learnWeight = isMinCrafts ? 0 : 1;
    return {
      feasible: true,
      points,
      chosenEvs,
      chosenScores,
      usedSet,
      totalCrafts,
      totalVarCrafts,
      totalGrossMat,
      totalRev,
      totalNetCraft,
      learnCost,
      totalScore: totalScore + learnCost * learnWeight,
      totalInvest: totalGrossMat + learnCost,
      totalCost: totalNetCraft + learnCost,
    };
  }

  const solObjective = (s) => isMinInvest ? s.totalInvest : (isCheapLevel || isMinCrafts ? s.totalScore : s.totalCost);
  const isStrictlyBetter = (cand, cur) => {
    const oc = solObjective(cand);
    const ob = solObjective(cur);
    if (oc < ob - 1) return true;
    if (Math.abs(oc - ob) <= 1 && cand.totalCost < cur.totalCost - 1) return true;
    return false;
  };
  const isBetterOrEqual = (cand, cur) => {
    const oc = solObjective(cand);
    const ob = solObjective(cur);
    if (oc < ob - 1) return true;
    if (Math.abs(oc - ob) <= 1 && cand.totalCost <= cur.totalCost) return true;
    return false;
  };

  const extractDemandQuota = (baseSol, expandLookahead = false) => {
    const quota = new Map();
    if (!baseSol || !baseSol.feasible || !cfg.useIntermediates || eligibleInterOutputs.size === 0) return quota;
    const addDemand = (itemId, qtyNeeded, skillAt, visiting = null) => {
      if (qtyNeeded <= 0.0001) return;
      if (eligibleInterOutputs.has(itemId)) {
        const cur = quota.get(itemId) || { qty: 0, maxConsumerSkill: start };
        cur.qty += qtyNeeded;
        if (skillAt + 1 > cur.maxConsumerSkill) cur.maxConsumerSkill = skillAt + 1;
        quota.set(itemId, cur);
      }
      const rm = resolveMat(itemId, skillAt);
      if (rm && rm.source === "craft" && rm.craftRecipe && (!visiting || !visiting.has(itemId)) && (expandLookahead || skillProb(rm.craftRecipe, skillAt) === 0)) {
        const batches = qtyNeeded / Math.max(1, rm.outQty || 1);
        const nv = visiting ? new Set(visiting) : new Set();
        nv.add(itemId);
        for (const [subId, subQty] of rm.craftRecipe.r) {
          addDemand(subId, subQty * batches, skillAt, nv);
        }
      }
    };
    const len = end - start;
    if (baseSol.points) {
      for (let i = 0; i < len; i++) {
        const pt = baseSol.points[i];
        const best = pt.best;
        if (!best || best.ev.isGatherNode || best.ev.isDisenchantStep) continue;
        const rgs = best.ev.reagents;
        for (let j = 0; j < rgs.length; j++) addDemand(rgs[j].id, rgs[j].qty * best.expCrafts, pt.x);
      }
    } else if (baseSol.chosenEvs) {
      for (let i = 0; i < len; i++) {
        const ev = baseSol.chosenEvs[i];
        if (!ev || ev.isGatherNode || ev.isDisenchantStep) continue;
        const x = start + i;
        const p = skillProb(ev.r, x);
        if (p <= 0) continue;
        const ec = 1 / p;
        const rgs = ev.reagents;
        for (let j = 0; j < rgs.length; j++) addDemand(rgs[j].id, rgs[j].qty * ec, x);
      }
    }
    return quota;
  };

  const solveCausalWithDemand = (allowedSet, collectAlts = false, fastCounterfactual = false) => {
    const baseNoQuota = solveWithAllowed(allowedSet, null, false, collectAlts && fastCounterfactual);
    if (fastCounterfactual || !cfg.useIntermediates || eligibleInterOutputs.size === 0) {
      if (collectAlts && baseNoQuota.feasible && !baseNoQuota.points) {
        return { sol: solveWithAllowed(allowedSet, null, false, true), demandQuota: null };
      }
      return { sol: baseNoQuota, demandQuota: null };
    }
    const seedLookahead = solveWithAllowed(allowedSet, null, true, false);
    let curQuota = seedLookahead.feasible
      ? extractDemandQuota(seedLookahead, true)
      : (baseNoQuota.feasible ? extractDemandQuota(baseNoQuota, false) : new Map());
    if (curQuota.size === 0) {
      return { sol: collectAlts && baseNoQuota.feasible && !baseNoQuota.points ? solveWithAllowed(allowedSet, null, false, true) : baseNoQuota, demandQuota: null };
    }
    let bestSol = baseNoQuota;
    let bestQuota = baseNoQuota.feasible ? null : curQuota;
    for (let iter = 0; iter < 5; iter++) {
      const candSol = solveWithAllowed(allowedSet, curQuota, false, false);
      if (candSol.feasible && (!bestSol.feasible || isStrictlyBetter(candSol, bestSol) || isBetterOrEqual(candSol, bestSol))) {
        bestSol = candSol;
        bestQuota = curQuota;
      }
      if (!candSol.feasible) break;
      const obs = extractDemandQuota(candSol, false);
      const allKeys = new Set([...curQuota.keys(), ...obs.keys()]);
      const nextQuota = new Map();
      let maxRelDelta = 0;
      for (const k of allKeys) {
        const prev = curQuota.get(k);
        const ob = obs.get(k);
        const pq = prev?.qty || 0;
        const oq = ob?.qty || 0;
        const nq = 0.5 * pq + 0.5 * oq;
        if (nq > 0.01) {
          nextQuota.set(k, {
            qty: nq,
            maxConsumerSkill: Math.max(prev?.maxConsumerSkill || start, ob?.maxConsumerSkill || start),
          });
        }
        const denom = Math.max(1, pq, oq);
        const relDelta = Math.abs(oq - pq) / denom;
        if (relDelta > maxRelDelta) maxRelDelta = relDelta;
      }
      curQuota = nextQuota;
      if (maxRelDelta < 0.08) break;
    }
    if (collectAlts && bestSol.feasible) {
      bestSol = solveWithAllowed(allowedSet, bestQuota, false, true);
    }
    return { sol: bestSol, demandQuota: bestQuota };
  };

  // Pre-check feasibility in O(points * cands) before paying for solveWithAllowed when deleting a recipe
  const canCoverAllWithout = (allowedSet, dropSpell) => {
    if (cfg.prof === "mining") return true;
    for (let x = start; x < end; x++) {
      const skList = candsBySkill[x];
      let ok = false;
      for (let i = 0; i < skList.length; i++) {
        const sid = skList[i].ev.r.s;
        if (sid !== dropSpell && allowedSet.has(sid)) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  };

  const computeMaxSavings = (ev, curSol) => {
    const effAh = isSafeMode ? (ev.isSafeMargin ? (ev.safeUnitAhNet || 0) : 0) : (ev.unitAhNet || 0);
    const bestUnitRev = Math.max(effAh, ev.unitVendorSell || 0) * (ev.r.make?.[1] || 1);
    const effMat = ev.effMatCost ?? ev.matCost;
    const minPossibleCraftCost = isMinInvest
      ? effMat
      : (effMat - (cfg.sellMode === "none" ? 0 : bestUnitRev)) + (isCheapLevel ? timeVal : 0);
    const lbFloor = isSelfFound ? -Math.max(0, effMat) : minPossibleCraftCost;
    let maxSavings = 0;
    const scores = curSol.chosenScores;
    const pts = curSol.points;
    const rxStart = Math.max(start, ev.r.req);
    const rxEnd = Math.min(end, ev.r.g != null ? ev.r.g : end);
    for (let x = rxStart; x < rxEnd; x++) {
      const p = skillProb(ev.r, x);
      if (p < cfg.minProb || p <= 0) continue;
      const mc = isMinCrafts ? (1e6 / p + lbFloor / p) : (lbFloor / p);
      const curMc = scores
        ? scores[x - start]
        : (isMinInvest ? pts[x - start].best.grossMat : (isCheapLevel || isMinCrafts ? pts[x - start].best.realScore : pts[x - start].best.marginalCost));
      if (mc < curMc) maxSavings += (curMc - mc);
    }
    return maxSavings;
  };

  const fastMode = Boolean(opts.fastCounterfactual);
  let sol = null;
  if (cfg.algo === "marginal") {
    sol = solveCausalWithDemand(null, true, fastMode).sol;
  } else {
    const zeroCostSet = new Set(candidates.filter(ev => ev.effectiveLearnCost <= 0).map(ev => ev.r.s));
    let activeSet = new Set(zeroCostSet);
    let { sol: bestSol, demandQuota: curQuota } = solveCausalWithDemand(activeSet, false, fastMode);

    if (!bestSol.feasible) {
      activeSet = new Set(candidates.map(ev => ev.r.s));
      ({ sol: bestSol, demandQuota: curQuota } = solveCausalWithDemand(activeSet, false, fastMode));
      if (bestSol.feasible) {
        // Prune most expensive learned recipes first; full mode does up to 2 passes, fastMode does 1 pass
        const maxPasses = fastMode ? 1 : 2;
        for (let pass = 0; pass < maxPasses; pass++) {
          let changed = false;
          const usedPaid = [];
          for (const s of bestSol.usedSet) {
            if (!zeroCostSet.has(s) && activeSet.has(s)) usedPaid.push(s);
          }
          usedPaid.sort((a, b) => (candBySpell.get(b)?.effectiveLearnCost || 0) - (candBySpell.get(a)?.effectiveLearnCost || 0));
          for (let i = 0; i < usedPaid.length; i++) {
            const s = usedPaid[i];
            if (!bestSol.usedSet.has(s)) continue;
            if (!canCoverAllWithout(activeSet, s)) continue;
            const trial = new Set(activeSet);
            trial.delete(s);
            const tSol = solveWithAllowed(trial, curQuota, false, false);
            if (tSol.feasible && isBetterOrEqual(tSol, bestSol)) {
              activeSet = trial;
              bestSol = tSol;
              changed = true;
            }
          }
          if (!changed) break;
        }
        if (!fastMode) {
          const finalPass = solveCausalWithDemand(activeSet, true, false);
          if (finalPass.sol.feasible && isBetterOrEqual(finalPass.sol, bestSol)) {
            bestSol = finalPass.sol;
          } else {
            bestSol = solveWithAllowed(activeSet, curQuota, false, true);
          }
        }
      }
    } else {
      const worthwhilePaid = [];
      for (let i = 0; i < candCount; i++) {
        const ev = candidates[i];
        if (ev.effectiveLearnCost <= 0) continue;
        const maxSav = computeMaxSavings(ev, bestSol);
        if (maxSav > ev.effectiveLearnCost) {
          worthwhilePaid.push({ ev, estGain: maxSav - ev.effectiveLearnCost });
        }
      }
      worthwhilePaid.sort((a, b) => b.estGain - a.estGain);

      let improved = true;
      let iter = 0;
      const maxIter = fastMode ? 5 : 20;
      const deadSpells = new Set();
      while (improved && iter < maxIter) {
        improved = false;
        iter++;
        let bestTrialSet = null;
        let bestTrialSol = bestSol;
        const baseObj = solObjective(bestSol);
        for (let i = 0; i < worthwhilePaid.length; i++) {
          const ev = worthwhilePaid[i].ev;
          const sid = ev.r.s;
          if (activeSet.has(sid) || deadSpells.has(sid)) continue;
          if (!isSelfFound && !cfg.useIntermediates) {
            const tightSav = computeMaxSavings(ev, bestTrialSol);
            if (tightSav <= ev.effectiveLearnCost) {
              if (bestTrialSol === bestSol) deadSpells.add(sid);
              continue;
            }
          }
          const trial = new Set(activeSet);
          trial.add(sid);
          const tSol = solveWithAllowed(trial, curQuota, false, false);
          if (tSol.feasible && isStrictlyBetter(tSol, bestTrialSol)) {
            bestTrialSol = tSol;
            bestTrialSet = trial;
          } else if (!isSelfFound && !cfg.useIntermediates && solObjective(tSol) > baseObj + ev.effectiveLearnCost * 0.99) {
            deadSpells.add(sid);
          }
        }
        if (bestTrialSet) {
          activeSet = bestTrialSet;
          bestSol = bestTrialSol;
          improved = true;
        }
      }

      const maxPasses = fastMode ? 1 : 2;
      for (let pass = 0; pass < maxPasses; pass++) {
        let pruned = false;
        const usedPaid = [];
        for (const s of bestSol.usedSet) {
          if (!zeroCostSet.has(s) && activeSet.has(s)) usedPaid.push(s);
        }
        usedPaid.sort((a, b) => (candBySpell.get(b)?.effectiveLearnCost || 0) - (candBySpell.get(a)?.effectiveLearnCost || 0));
        for (let i = 0; i < usedPaid.length; i++) {
          const s = usedPaid[i];
          if (!bestSol.usedSet.has(s)) continue;
          if (!canCoverAllWithout(activeSet, s)) continue;
          const trial = new Set(activeSet);
          trial.delete(s);
          const tSol = solveWithAllowed(trial, curQuota, false, false);
          if (tSol.feasible && isBetterOrEqual(tSol, bestSol)) {
            activeSet = trial;
            bestSol = tSol;
            pruned = true;
          }
        }
        if (!pruned) break;
      }
      if (!fastMode) {
        const finalPass = solveCausalWithDemand(activeSet, true, false);
        if (finalPass.sol.feasible && isBetterOrEqual(finalPass.sol, bestSol)) {
          bestSol = finalPass.sol;
        } else {
          bestSol = solveWithAllowed(activeSet, curQuota, false, true);
        }
      }
    }
    sol = bestSol;
  }

  if (!sol || !sol.feasible) {
    return { feasible: false, failedAt: sol?.failedAt ?? start, start, end, charCap, cappedByCharLevel };
  }

  if (fastMode) {
    // Minimal summary for counterfactual hints without coalescing/shopping list overhead
    const lowProbPointsFast = lowProbBySkill.reduce((cnt, v, idx) => (idx >= start && idx < end && v ? cnt + 1 : cnt), 0);
    return {
      feasible: true,
      totalCost: sol.totalCost,
      totalInvest: sol.totalInvest,
      lowProbPoints: lowProbPointsFast,
    };
  }

  // Topological Producer-Before-Consumer Step Coalescer
  (function coalesceAlternatingBlocks() {
    const pts = sol.points;
    const n = pts.length;
    if (n < 3) return;
    let i = 0;
    while (i < n) {
      let bestJ = -1;
      const maxSpan = Math.min(n - 1, i + 80);
      const startS = pts[i].best.ev.r.s;
      for (let j = i + 2; j <= maxSpan; j++) {
        const sub = pts.slice(i, j + 1);
        const spells = new Set(sub.map(p => p.best.ev.r.s));
        if (spells.size > 3) break;
        if (spells.size >= 2) {
          const finished = new Set();
          const repeating = new Set();
          let prevS = sub[0].best.ev.r.s;
          for (let k = 1; k < sub.length; k++) {
            const curS = sub[k].best.ev.r.s;
            if (curS !== prevS) {
              finished.add(prevS);
              if (finished.has(curS)) repeating.add(curS);
              prevS = curS;
            } else if (finished.has(curS)) {
              repeating.add(curS);
            }
          }
          const endS = sub[sub.length - 1].best.ev.r.s;
          if (repeating.has(startS) || (finished.has(startS) && repeating.size > 0)) {
            if (repeating.has(endS) || finished.has(endS)) {
              bestJ = j;
            }
          }
        }
      }
      if (bestJ <= i) { i++; continue; }

      const slice = pts.slice(i, bestJ + 1);
      const uniqueEvs = new Map();
      const firstIdx = new Map();
      slice.forEach((p, idx) => {
        const s = p.best.ev.r.s;
        if (!uniqueEvs.has(s)) { uniqueEvs.set(s, p.best.ev); firstIdx.set(s, idx); }
      });

      const depth = new Map([...uniqueEvs.keys()].map(s => [s, 0]));
      for (let pass = 0; pass < 4; pass++) {
        for (const [s1, ev1] of uniqueEvs) {
          const outId1 = ev1.r.make?.[0];
          if (!outId1) continue;
          for (const [s2, ev2] of uniqueEvs) {
            if (s1 === s2) continue;
            const needsOut = (ev2.r.r || []).some(([rid]) => rid === outId1);
            if (needsOut && depth.get(s2) <= depth.get(s1)) {
              depth.set(s2, depth.get(s1) + 1);
            }
          }
        }
      }

      const reordered = [...slice].sort((a, b) => {
        const sa = a.best.ev.r.s;
        const sb = b.best.ev.r.s;
        const da = depth.get(sa) || 0;
        const db = depth.get(sb) || 0;
        if (da !== db) return da - db;
        const ra = a.best.ev.r.req || 0;
        const rb = b.best.ev.r.req || 0;
        if (ra !== rb) return ra - rb;
        return (firstIdx.get(sa) || 0) - (firstIdx.get(sb) || 0);
      });

      let validSwap = true;
      const nextEntries = [];
      for (let k = 0; k < slice.length; k++) {
        const targetX = slice[k].x;
        const origBest = slice[k].best;
        const srcBest = reordered[k].best;
        const newP = srcBest.ev.isGatherNode ? 0.8 : skillProb(srcBest.ev.r, targetX);
        if (!(newP > 0) || newP < Math.min(cfg.minProb, origBest.p) * 0.99) {
          validSwap = false;
          break;
        }
        const ratio = srcBest.p / newP;
        const newExpCrafts = 1 / newP;
        const newVarCrafts = (1 - newP) / (newP * newP);
        nextEntries.push({
          x: targetX,
          best: {
            ...srcBest,
            p: newP,
            expCrafts: newExpCrafts,
            varCrafts: newVarCrafts,
            grossMat: srcBest.grossMat * ratio,
            marginalCost: srcBest.marginalCost * ratio,
            realScore: srcBest.realScore * ratio,
            revObj: {
              ...srcBest.revObj,
              rev: srcBest.revObj.rev * ratio,
              rawRev: (srcBest.revObj.rawRev || 0) * ratio,
              ahUnits: (srcBest.revObj.ahUnits || 0) * ratio,
              vendorUnits: (srcBest.revObj.vendorUnits || 0) * ratio,
            },
          },
          alts: slice[k].alts,
        });
      }

      if (validSwap) {
        for (let k = 0; k < slice.length; k++) {
          const oldB = slice[k].best;
          const newB = nextEntries[k].best;
          sol.totalCrafts += newB.expCrafts - oldB.expCrafts;
          sol.totalVarCrafts += newB.varCrafts - oldB.varCrafts;
          sol.totalGrossMat += newB.grossMat - oldB.grossMat;
          sol.totalRev += newB.revObj.rev - oldB.revObj.rev;
          sol.totalNetCraft += newB.marginalCost - oldB.marginalCost;
          pts[i + k] = nextEntries[k];
        }
        sol.totalInvest = sol.totalGrossMat + sol.learnCost;
        sol.totalCost = sol.totalNetCraft + sol.learnCost;
        i = bestJ + 1;
      } else {
        i++;
      }
    }
  })();

  const masterChefActive = Boolean(cfg.prof === "cooking" && cfg.masterChef);
  const questPts = Math.max(0, Math.min(30, Number(cfg.questSkillPoints || 0), sol.points.length));
  const dedStudyReq = Math.max(0, Math.min(Number(cfg.dedicatedStudyDays || 0), sol.points.length));
  const dedStudyLowest = cfg.dedicatedStudyIsLowest !== false;
  const dedStudyMode = cfg.dedicatedStudyMode === "best_case" ? "best_case" : "realistic";
  const dedStudyDays = dedStudyLowest ? dedStudyReq : 0;
  const studyPoints = [];
  const questSkippedPts = [];
  let studySavedGold = 0;

  const skipPoint = (pt, reasonTag) => {
    pt.studySkipped = true;
    if (reasonTag === "quest") pt.questSkipped = true;
    const cost = isMinInvest ? pt.best.grossMat : pt.best.marginalCost;
    sol.totalCrafts -= pt.best.expCrafts;
    sol.totalVarCrafts -= pt.best.varCrafts;
    sol.totalGrossMat -= pt.best.grossMat;
    sol.totalRev -= pt.best.revObj.rev;
    sol.totalNetCraft -= pt.best.marginalCost;
    return cost;
  };

  if (questPts > 0) {
    const eligibleQ = sol.points.filter(pt => !pt.studySkipped && !pt.best.ev.isGatherNode).slice(-questPts);
    for (const pt of eligibleQ) {
      const c = skipPoint(pt, "quest");
      questSkippedPts.push({ x: pt.x, recipeName: pt.best.ev.r.n, savedCost: c });
    }
  }

  if (dedStudyDays > 0) {
    const availPts = sol.points
      .map((pt, idx) => ({ idx, pt, cost: isMinInvest ? pt.best.grossMat : pt.best.marginalCost }))
      .filter(o => !o.pt.studySkipped && !o.pt.best.ev.isGatherNode);
    let picked = [];
    if (dedStudyMode === "best_case") {
      picked = availPts.filter(o => o.cost > 0).sort((a, b) => b.cost - a.cost).slice(0, dedStudyDays);
    } else {
      const cnt = Math.min(dedStudyDays, availPts.length);
      if (cnt > 0) {
        const stride = availPts.length / cnt;
        for (let k = 0; k < cnt; k++) {
          const idxPick = Math.min(availPts.length - 1, Math.floor((k + 0.5) * stride));
          picked.push(availPts[idxPick]);
        }
      }
    }
    if (picked.length > 0) {
      for (const { pt } of picked) {
        const cost = skipPoint(pt, "study");
        studySavedGold += cost;
        studyPoints.push({ x: pt.x, recipeName: pt.best.ev.r.n, savedCost: cost });
      }
      studyPoints.sort((a, b) => a.x - b.x);
    }
  }

  if (questPts > 0 || studyPoints.length > 0) {
    const remainSpells = new Set();
    for (const pt of sol.points) {
      if (!pt.studySkipped) remainSpells.add(pt.best.ev.r.s);
    }
    let adjLearnCost = rankTrainCost;
    for (const s of remainSpells) {
      const ev = candBySpell.get(s);
      if (ev) adjLearnCost += ev.effectiveLearnCost;
    }
    studySavedGold += Math.max(0, sol.learnCost - adjLearnCost);
    sol.learnCost = adjLearnCost;
    sol.totalInvest = sol.totalGrossMat + sol.learnCost;
    sol.totalCost = sol.totalNetCraft + sol.learnCost;
  }

  const zConf = cfg.shopConf === "p90" ? 1.2816 : (cfg.shopConf === "p85" ? 1.0364 : 0);
  const totalSigma = Math.sqrt(Math.max(0, sol.totalVarCrafts || 0));
  const confScale = (zConf > 0 && sol.totalCrafts > 0) ? ((sol.totalCrafts + zConf * totalSigma) / sol.totalCrafts) : 1;

  const steps = [];
  let pendingSkippedPts = 0;
  for (const pt of sol.points) {
    if (pt.studySkipped) {
      pendingSkippedPts++;
      continue;
    }
    const last = steps[steps.length - 1];
    if (last && last.ev.r.s === pt.best.ev.r.s) {
      last.to = pt.x + 1;
      last.pts.push(pt);
      last.crafts += pt.best.expCrafts;
      last.varCrafts += pt.best.varCrafts;
      last.grossMat += pt.best.grossMat;
      last.rev += pt.best.revObj.rev;
      last.ahUnits += pt.best.revObj.ahUnits;
      last.vendorUnits += pt.best.revObj.vendorUnits;
      last.netCraft += pt.best.marginalCost;
      last.pEnd = pt.best.p;
      last.studySkippedNear += pendingSkippedPts;
      pendingSkippedPts = 0;
      if (pt.best.lowProbFallback) last.hasLowProbFallback = true;
    } else {
      steps.push({
        from: pt.x,
        to: pt.x + 1,
        ev: pt.best.ev,
        pts: [pt],
        crafts: pt.best.expCrafts,
        varCrafts: pt.best.varCrafts,
        grossMat: pt.best.grossMat,
        rev: pt.best.revObj.rev,
        ahUnits: pt.best.revObj.ahUnits,
        vendorUnits: pt.best.revObj.vendorUnits,
        netCraft: pt.best.marginalCost,
        pStart: pt.best.p,
        pEnd: pt.best.p,
        hasLowProbFallback: Boolean(pt.best.lowProbFallback),
        isGatherNode: Boolean(pt.best.ev.isGatherNode),
        isDisenchantStep: Boolean(pt.best.ev.isDisenchantStep),
        studySkippedNear: pendingSkippedPts,
        usedFromCraftPool: [],
        usedFromGatherPool: [],
        reusedLaterQty: 0,
        rankBefore: null,
        matAlloc: {},
        buyOutOfPocket: 0,
        ownMatValue: 0,
        unitCostEst: pt.best.ev.effMatCost ?? pt.best.ev.matCost ?? 0,
        outItemId: pt.best.ev.r.make?.[0] || null,
        outQtyPerCraft: pt.best.ev.r.make?.[1] || 1,
        unitAhPrice: pt.best.ev.craftedUnitAh || 0,
        unitVendorSell: pt.best.ev.unitVendorSell || 0,
      });
      pendingSkippedPts = 0;
    }
  }
  if (pendingSkippedPts > 0 && steps.length > 0) {
    steps[steps.length - 1].studySkippedNear += pendingSkippedPts;
  }

  for (const rk of rankMilestones) {
    const targetStep = steps.find(st => st.to > rk.prevCap);
    if (targetStep) {
      if (!targetStep.rankBefore) targetStep.rankBefore = [];
      targetStep.rankBefore.push(rk);
    }
  }

  const shoppingMap = new Map();
  const gatheredMap = new Map();
  const interCraftMap = new Map();
  const producedPool = new Map();
  const gatherStash = new Map();
  const learnSeen = new Set();
  const learnList = [];
  let gSchedIdx = 0;
  let craftReuseValue = 0;

  const addRawMaterial = (itemId, addQty, rootItemId = null, curStep = null) => {
    if (addQty <= 0.0001) return;
    const info = getItemInfo(itemId);
    const c = getBuyCached(itemId);
    const unitP = c.price || 0;
    const prev = shoppingMap.get(itemId) || {
      id: itemId,
      info,
      qty: 0,
      unitPrice: unitP,
      source: c.source === "manual" ? "manual" : (c.source === "vendor" ? "vendor" : "ah"),
      group: c.source === "vendor" ? "vendor" : "ah",
      subtotal: 0,
    };
    prev.qty += addQty;
    prev.subtotal += unitP * addQty;
    shoppingMap.set(itemId, prev);
    if (curStep && rootItemId != null) {
      const al = curStep.matAlloc[rootItemId];
      if (al) {
        if (c.source === "vendor") al.fromNpc += addQty;
        else al.fromAh += addQty;
        al.buyCost += unitP * addQty;
        if (c.vendorUnit && al.vendorUnit == null) al.vendorUnit = c.vendorUnit;
      }
      curStep.buyOutOfPocket += unitP * addQty;
    }
  };

  const addGatheredMaterial = (itemId, usedQty) => {
    if (usedQty <= 0.0001) return 0;
    const info = getItemInfo(itemId);
    const c = getReagentCost(itemId, false, state.house, false);
    const unitVal = c.price || 0;
    const prev = gatheredMap.get(itemId) || {
      id: itemId,
      info,
      qty: 0,
      unitPrice: unitVal,
      subtotal: 0,
    };
    prev.qty += usedQty;
    prev.subtotal += unitVal * usedQty;
    gatheredMap.set(itemId, prev);
    return unitVal;
  };

  const consumeOrCraftMat = (itemId, qtyNeeded, skillAt, curStep, visiting = null, rootItemId = null) => {
    if (qtyNeeded <= 0.0001) return;
    const rootId = rootItemId ?? itemId;
    if (rootItemId == null && curStep && !curStep.matAlloc[rootId]) {
      const rc = getBuyCached(rootId);
      curStep.matAlloc[rootId] = {
        totalQty: qtyNeeded,
        fromGather: 0,
        fromCraft: 0,
        fromNpc: 0,
        fromAh: 0,
        fromInter: 0,
        unitPrice: rc.price || 0,
        vendorUnit: rc.vendorUnit ?? null,
        buyCost: 0,
        ownValue: 0,
      };
    } else if (rootItemId == null && curStep && curStep.matAlloc[rootId]) {
      curStep.matAlloc[rootId].totalQty += qtyNeeded;
    }
    let rem = qtyNeeded;

    const poolQueue = producedPool.get(itemId);
    if (poolQueue && poolQueue.length > 0) {
      let totalUsedC = 0;
      for (const entry of poolQueue) {
        if (rem <= 0.0001) break;
        if (entry.avail <= 0.0001) continue;
        const take = Math.min(entry.avail, rem);
        entry.avail -= take;
        rem -= take;
        totalUsedC += take;
        steps[entry.stepIdx].reusedLaterQty += take;
      }
      if (totalUsedC > 0.0001) {
        const c = getBuyCached(itemId);
        const valC = (c.price || 0) * totalUsedC;
        craftReuseValue += valC;
        const ex = curStep.usedFromCraftPool.find(u => u.id === itemId);
        if (ex) ex.qty += totalUsedC;
        else curStep.usedFromCraftPool.push({ id: itemId, name: getItemInfo(itemId).name, qty: totalUsedC });
        if (curStep.matAlloc[rootId]) {
          curStep.matAlloc[rootId].fromCraft += totalUsedC;
          curStep.matAlloc[rootId].ownValue += valC;
        }
        curStep.ownMatValue += valC;
      }
    }
    if (rem <= 0.0001) return;

    if (isSelfFound) {
      const gAvail = gatherStash.get(itemId) || 0;
      if (gAvail > 0.0001) {
        const takeG = Math.min(gAvail, rem);
        gatherStash.set(itemId, gAvail - takeG);
        rem -= takeG;
        const unitG = addGatheredMaterial(itemId, takeG) || 0;
        const valG = unitG * takeG;
        const exG = curStep.usedFromGatherPool.find(u => u.id === itemId);
        if (exG) exG.qty += takeG;
        else curStep.usedFromGatherPool.push({ id: itemId, name: getItemInfo(itemId).name, qty: takeG });
        if (curStep.matAlloc[rootId]) {
          curStep.matAlloc[rootId].fromGather += takeG;
          curStep.matAlloc[rootId].ownValue += valG;
        }
        curStep.ownMatValue += valG;
      }
    }
    if (rem <= 0.0001) return;

    const rm = cfg.useIntermediates ? resolveMat(itemId, skillAt) : null;
    if (rm && rm.source === "craft" && rm.craftRecipe && (!visiting || !visiting.has(itemId)) && skillProb(rm.craftRecipe, skillAt) === 0) {
      const craftBatches = rem / rm.outQty;
      if (curStep.matAlloc[rootId]) curStep.matAlloc[rootId].fromInter += rem;
      const prevInter = interCraftMap.get(itemId) || {
        id: itemId,
        info: getItemInfo(itemId),
        recipe: rm.craftRecipe,
        firstSkillAt: skillAt,
        qty: 0,
        batches: 0,
        unitPrice: rm.unitPrice || 0,
        subtotal: 0,
      };
      prevInter.qty += rem;
      prevInter.batches += craftBatches;
      prevInter.subtotal += (rm.unitPrice || 0) * rem;
      interCraftMap.set(itemId, prevInter);

      const nextVisit = visiting ? new Set(visiting) : new Set();
      nextVisit.add(itemId);
      for (const [subId, subQty] of rm.craftRecipe.r) {
        consumeOrCraftMat(subId, subQty * craftBatches, skillAt, curStep, nextVisit, rootId);
      }
    } else {
      addRawMaterial(itemId, rem, rootId, curStep);
    }
  };

  for (let stepIdx = 0; stepIdx < steps.length; stepIdx++) {
    const st = steps[stepIdx];
    while (gSchedIdx < gatherSchedule.length && gatherSchedule[gSchedIdx].unlockAt < st.to) {
      for (const [gid, gqty] of gatherSchedule[gSchedIdx].yields) {
        gatherStash.set(gid, (gatherStash.get(gid) || 0) + gqty);
      }
      gSchedIdx++;
    }

    if (!st.isGatherNode && !st.isDisenchantStep && !learnSeen.has(st.ev.r.s)) {
      learnSeen.add(st.ev.r.s);
      learnList.push({ ev: st.ev, firstUsedAt: st.from });
    }
    const stSigma = Math.sqrt(Math.max(0, st.varCrafts || 0));
    st.craftsConf = (zConf > 0 && !st.isGatherNode) ? (st.crafts + zConf * stSigma) : st.crafts;
    const craftMult = st.craftsConf;

    if (!st.isGatherNode && !st.isDisenchantStep) {
      for (const rg of (st.ev.effReagents || st.ev.reagents)) {
        consumeOrCraftMat(rg.id, rg.qty * craftMult, st.from, st);
      }
    }

    if (st.ev.r.make && st.ev.r.make[0]) {
      const [outId, outQty] = st.ev.r.make;
      const outMult = (masterChefActive && cfg.prof === "cooking") ? 1.15 : 1;
      if (!producedPool.has(outId)) producedPool.set(outId, []);
      producedPool.get(outId).push({ stepIdx, avail: craftMult * outQty * outMult });
    }
  }

  for (const st of steps) {
    if (st.reusedLaterQty > 0 && st.ev.r.make && st.ev.r.make[0]) {
      const totOut = Math.max(0.0001, (st.craftsConf || st.crafts) * (st.ev.r.make[1] || 1));
      const fracSold = Math.max(0, 1 - st.reusedLaterQty / totOut);
      st.ahUnits = Math.min(st.ahUnits, totOut * fracSold);
      st.vendorUnits = Math.min(st.vendorUnits, Math.max(0, totOut * fracSold - st.ahUnits));
    }
  }

  const shoppingList = [...shoppingMap.values()].sort((a, b) => b.subtotal - a.subtotal);
  const gatheredList = [...gatheredMap.values()].sort((a, b) => b.subtotal - a.subtotal);
  const intermediatesList = [...interCraftMap.values()].sort((a, b) => b.qty - a.qty);
  learnList.sort((a, b) => a.ev.r.req - b.ev.r.req);
  const safePoints = sol.points.filter(pt => !pt.studySkipped && pt.best.ev.isSafeMargin).length;
  const lowProbPoints = sol.points.filter(pt => !pt.studySkipped && pt.best.lowProbFallback).length;
  const ahOnlyCost = shoppingList.filter(it => it.group === "ah").reduce((s, it) => s + it.subtotal, 0);
  const gatheredAhValue = gatheredList.reduce((s, it) => s + it.subtotal, 0);
  const savedTotalValue = gatheredAhValue + craftReuseValue;
  const selfFoundDenom = savedTotalValue + ahOnlyCost;
  const selfFoundPct = selfFoundDenom > 0 ? Math.min(100, Math.round((savedTotalValue / selfFoundDenom) * 100)) : 100;

  // Include Philosopher's Stone only if a transmutation is actually in the route
  const usedRecipeList = learnList.map(l => l.ev.r);
  const requiredTools = getRequiredToolsForRoute(cfg.prof, start, end, applyBarter, usedRecipeList);

  let stationHint = null;
  let minInvestAlt = null;
  if (!opts.skipCounterfactual) {
    if (lowProbPoints > 0) {
      const lowProbSkills = sol.points.filter(pt => !pt.studySkipped && pt.best.lowProbFallback).map(pt => pt.x);
      const usefulSt = new Set();
      for (const r of profRecipes) {
        if (!r.focus || cfg.allowedStations.has(r.focus)) continue;
        if (!specAllowed(r) || state.excludedRecipes.has(r.s)) continue;
        if ((cfg.excludeReqInf && r.reqInf) || (r.cd || 0) >= 3600) continue;
        if (!cfg.allowedAcq.has(r.acq)) continue;
        if (lowProbSkills.some(x => skillProb(r, x) >= cfg.minProb)) usefulSt.add(r.focus);
      }
      const allSt = [...getStationsForProf(cfg.prof).entries()]
        .filter(([sName]) => sName && usefulSt.has(sName))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2);
      const origAllowed = cfg.allowedStations;
      try {
        for (const [stName] of allSt) {
          cfg.allowedStations = new Set([...origAllowed, stName]);
          const altRes = computeOptimalRoute({ skipCounterfactual: true, fastCounterfactual: true });
          if (altRes.feasible && altRes.lowProbPoints < lowProbPoints) {
            const goldSaved = sol.totalCost - altRes.totalCost;
            if (!stationHint || altRes.lowProbPoints < stationHint.altLowPts || (altRes.lowProbPoints === stationHint.altLowPts && goldSaved > stationHint.goldSaved)) {
              stationHint = {
                station: stName,
                eliminatedPts: lowProbPoints - altRes.lowProbPoints,
                altLowPts: altRes.lowProbPoints,
                goldSaved,
                altInvest: altRes.totalInvest,
              };
            }
          }
        }
      } finally {
        cfg.allowedStations = origAllowed;
      }
    }
    if (cfg.algo !== "min_invest" && cfg.algo !== "min_crafts" && sol.totalInvest > 100000) {
      const origAlgo = cfg.algo;
      try {
        cfg.algo = "min_invest";
        const invRes = computeOptimalRoute({ skipCounterfactual: true, fastCounterfactual: true });
        if (invRes.feasible && sol.totalInvest > invRes.totalInvest * 2.2 && (sol.totalInvest - invRes.totalInvest) > 50000) {
          minInvestAlt = { totalInvest: invRes.totalInvest, totalCost: invRes.totalCost };
        }
      } finally {
        cfg.algo = origAlgo;
      }
    }
  }

  const shoppingTotal = shoppingList.reduce((a, b) => a + b.subtotal, 0);
  const result = {
    feasible: true,
    isGatherGuide: false,
    prof: cfg.prof,
    guide: cfg.prof === "mining" ? (DATA.gatheringGuides?.mining || null) : null,
    isSelfFound,
    pairInfo,
    gatherCompanion: effectiveCompanion,
    isNaturalPair,
    isDualRoute,
    companionMeta: GATHER_COMPANION_META[effectiveCompanion] || null,
    supplyMode: cfg.supplyMode,
    profSpec: cfg.profSpec,
    start,
    end,
    requestedEnd,
    charCap,
    cappedByCharLevel,
    steps,
    points: sol.points,
    shoppingList,
    shoppingTotal,
    requiredTools,
    gatheredList,
    gatheredAhValue,
    craftReuseValue,
    ahOnlyCost,
    selfFoundPct,
    stationHint,
    minInvestAlt,
    masterChefActive,
    questSkippedPts,
    studyPlan: {
      days: dedStudyDays,
      requestedDays: dedStudyReq,
      isLowest: dedStudyLowest,
      mode: dedStudyMode,
      skippedCount: studyPoints.length,
      savedGold: studySavedGold,
      points: studyPoints,
    },
    intermediatesList,
    rankMilestones,
    rankTrainCost,
    learnList,
    totalCrafts: sol.totalCrafts,
    totalCraftsConf: sol.totalCrafts + zConf * totalSigma,
    confScale,
    shopConf: cfg.shopConf,
    totalGrossMat: sol.totalGrossMat,
    totalRev: sol.totalRev,
    totalNetCraft: sol.totalNetCraft,
    learnCost: sol.learnCost,
    totalInvest: sol.totalInvest,
    totalCost: sol.totalCost,
    distinctRecipes: learnList.length,
    safePoints,
    lowProbPoints,
  };

  if (cacheKey) {
    if (routeCache.size >= MAX_ROUTE_CACHE) {
      const firstKey = routeCache.keys().next().value;
      routeCache.delete(firstKey);
    }
    routeCache.set(cacheKey, result);
  }
  return result;
}
