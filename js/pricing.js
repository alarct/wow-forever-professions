// Formatting, pricing, historical safety, Waylaid Crates & Disenchant EV engine
import {
  PROF_BY_SLUG,
  REQUIRED_TOOLS_BY_PROF,
  HOUSE_LABELS,
  DE_GREEN_TABLE,
} from "./constants.js";
import { state, versions, bumpVersion } from "./state.js";
import { DATA, NAMES_ES, VENDOR_SOLD_SET } from "./data-loader.js";

export function iconSrc(ic) {
  const id = Number(ic) || 134400;
  return `./icons/wow/${id}.webp`;
}

export function iconImgHtml(ic, size, extraCls = "wow-icon", extraAttrs = "") {
  const src = iconSrc(ic);
  return `<img src="${src}" width="${size}" height="${size}" class="${extraCls}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='./icons/wow/134400.webp'" alt="" ${extraAttrs} />`;
}

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function fmtNum(n, dec = 0) {
  if (n == null || Number.isNaN(n)) return "—";
  return Number(n).toLocaleString("es-ES", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

export function fmtMoney(copper, forceSign = false) {
  if (copper == null || Number.isNaN(copper)) {
    return '<span class="text-[var(--muted-foreground)]">—</span>';
  }
  const n = Math.round(copper);
  const isNeg = n < 0;
  const isPos = forceSign && n > 0;
  const signHtml = isNeg
    ? '<span class="sign-neg" aria-label="menos">-</span>'
    : (isPos ? '<span class="sign-pos" aria-label="más">+</span>' : "");
  const abs = Math.abs(n);
  const g = Math.floor(abs / 10000);
  const s = Math.floor((abs % 10000) / 100);
  const c = abs % 100;
  const parts = [];
  if (g > 0) parts.push(`<span class="gold-c">${g.toLocaleString("es-ES")}g</span>`);
  if (s > 0 || g > 0) parts.push(`<span class="silver-c">${s}s</span>`);
  parts.push(`<span class="copper-c">${c}c</span>`);
  const wrapCls = forceSign ? (isNeg ? " money-loss" : (isPos ? " money-gain" : "")) : "";
  return `<span class="font-mono tabular whitespace-nowrap${wrapCls}">${signHtml}<span class="money-parts">${parts.join("")}</span></span>`;
}

export function fmtMoneyPlain(copper) {
  if (copper == null || Number.isNaN(copper)) return "—";
  const n = Math.round(copper);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const g = Math.floor(abs / 10000);
  const s = Math.floor((abs % 10000) / 100);
  const c = abs % 100;
  return `${sign}${g > 0 ? g.toLocaleString("es-ES") + "g " : ""}${(s > 0 || g > 0) ? s + "s " : ""}${c}c`;
}

/**
 * Parse human-friendly gold/silver/copper input or raw copper integer.
 * Examples: "2g 50s 10c" -> 25010, "1.5g" -> 15000, "45s" -> 4500, "500c" -> 500, "25000" -> 25000
 */
export function parseMoneyInput(raw) {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase().replace(/,/g, ".");
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) {
    const val = Math.round(Number(s));
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  const hasUnit = /[gsoipc]/.test(s);
  if (!hasUnit) return null;
  let total = 0;
  let matched = false;
  const gMatch = s.match(/(\d+(?:\.\d+)?)\s*g/);
  const sMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:s|p)/); // p = plata
  const cMatch = s.match(/(\d+(?:\.\d+)?)\s*c/);
  if (gMatch) { total += Number(gMatch[1]) * 10000; matched = true; }
  if (sMatch) { total += Number(sMatch[1]) * 100; matched = true; }
  if (cMatch) { total += Number(cMatch[1]); matched = true; }
  if (!matched || !Number.isFinite(total) || total < 0) return null;
  return Math.round(total);
}

export function fmtCooldown(cdSec) {
  if (!cdSec || cdSec <= 0) return "";
  if (cdSec >= 82800) {
    const h = Math.round(cdSec / 3600);
    const d = Math.max(1, Math.round(cdSec / 86400));
    return `${h}h (~${d}d)`;
  }
  if (cdSec >= 3600) {
    const h = cdSec / 3600;
    return `${Number.isInteger(h) ? h : h.toFixed(1)}h`;
  }
  return `${Math.round(cdSec / 60)}m`;
}

export function fmtCooldownLong(cdSec) {
  if (!cdSec || cdSec <= 0) return "";
  if (cdSec >= 82800) {
    const h = Math.round(cdSec / 3600);
    const d = Math.max(1, Math.round(cdSec / 86400));
    return `${h} horas (~${d} ${d === 1 ? "día" : "días"})`;
  }
  if (cdSec >= 3600) {
    const h = Math.round((cdSec / 3600) * 10) / 10;
    return `${h} ${h === 1 ? "hora" : "horas"}`;
  }
  const m = Math.round(cdSec / 60);
  return `${m} min`;
}

export function fmtRealBatchTime(cdSec, qty) {
  if (!cdSec || cdSec <= 0 || qty <= 1) return cdSec > 0 ? "Inmediato (1 uso)" : "";
  const totalSec = cdSec * (qty - 1);
  if (totalSec >= 86400) {
    const days = totalSec / 86400;
    return `~${days >= 10 ? Math.round(days) : days.toFixed(1)} días`;
  }
  if (totalSec >= 3600) {
    const hrs = totalSec / 3600;
    return `~${hrs >= 10 ? Math.round(hrs) : hrs.toFixed(1)} horas`;
  }
  return `~${Math.round(totalSec / 60)} min`;
}

export function cdExplainText(r) {
  if (!r.cd || r.cd <= 0) return "";
  let base = `Cooldown de reutilización: ${fmtCooldownLong(r.cd)} por cada fabricación (${(86400 / r.cd).toFixed(2)}/día máx. con 1 personaje).`;
  if (r.s === 19566) base += " Requiere llevar un Salero (Salt Shaker) en la bolsa.";
  else if (r.s === 21935) base += " Requiere llevar un Señor de las nieves 9000 (Snowmaster 9000) en la bolsa.";
  return r.cdGrp === "transmute"
    ? `${base} Comparte cooldown con el resto de Transmutaciones de Alquimia.`
    : base;
}

export function fmtSyncDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" });
}

export function fmtRelativeAge(iso) {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const mins = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (mins < 2) return "ahora";
  if (mins < 60) return `hace ${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `hace ${hrs}h`;
  return `hace ${Math.floor(hrs / 24)}d`;
}

export function pickNewerIso(curIso, candIso) {
  if (!candIso) return curIso;
  const candMs = Date.parse(candIso);
  if (Number.isNaN(candMs)) return curIso;
  if (!curIso) return candIso;
  const curMs = Date.parse(curIso);
  return (Number.isNaN(curMs) || candMs > curMs) ? candIso : curIso;
}

// Memoized item lookup — avoids allocating objects inside hot loops
let itemCacheLang = "";
let itemCacheLangVer = -1;
const itemInfoCache = new Map();

export function getItemInfo(id) {
  if (itemCacheLang !== state.lang || itemCacheLangVer !== versions.lang) {
    itemInfoCache.clear();
    itemCacheLang = state.lang;
    itemCacheLangVer = versions.lang;
  }
  const numId = Number(id);
  const cached = itemInfoCache.get(numId);
  if (cached) return cached;

  const sid = String(numId);
  const it = DATA.items[sid];
  // Tuple format in core.json: [name, ic, q, sell?, buy?, bqty?]
  const enName = it ? it[0] : `Item #${numId}`;
  const esName = (NAMES_ES?.items && NAMES_ES.items[sid]) || enName;
  const obj = {
    id: numId,
    name: state.lang === "es" ? esName : enName,
    enName,
    esName,
    ic: it ? (it[1] || 0) : 0,
    q: it ? (it[2] ?? 1) : 1,
    sell: it ? (it[3] || 0) : 0,
    buy: it ? (it[4] || 0) : 0,
    bqty: it ? (it[5] || 1) : 1,
    vendorSold: VENDOR_SOLD_SET.has(numId),
  };
  itemInfoCache.set(numId, obj);
  return obj;
}

export function clearItemInfoCache() {
  itemInfoCache.clear();
}

export function getRecipeName(r) {
  if (!r) return "";
  return (state.lang === "es" && NAMES_ES?.spells && NAMES_ES.spells[String(r.s)]) || r.n;
}

export function getRankDisplayName(rk) {
  if (!rk) return "";
  return state.lang === "es" ? (rk.nameEs || rk.name) : rk.name;
}

export function getRecipeVerBadge(r) {
  if (!r || !r.verTag) return "";
  return `<span class="text-[10px] px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)] font-medium">${esc(r.verTag)}</span>`;
}

export function isLocalLiveNewer(hk = state.house) {
  const local = state.liveMarket[hk];
  if (!local || !local.market) return false;
  const localIso = local.houses?.[hk]?.as_of;
  const dataIso = DATA.houses?.[hk]?.as_of;
  const localMs = localIso ? Date.parse(localIso) : NaN;
  const dataMs = dataIso ? Date.parse(dataIso) : NaN;
  if (Number.isNaN(localMs)) return false;
  if (Number.isNaN(dataMs)) return true;
  return localMs > dataMs;
}

export function getActiveHouseMeta(hk = state.house) {
  if (isLocalLiveNewer(hk)) {
    const lh = state.liveMarket[hk].houses[hk];
    return { as_of: lh.as_of, synced_at: lh.synced_at || lh.as_of, source: "browser_live" };
  }
  if (DATA.liveMeta?.[hk]?.as_of) {
    return DATA.liveMeta[hk];
  }
  if (DATA.houses?.[hk]?.as_of) {
    return { as_of: DATA.houses[hk].as_of, synced_at: DATA.houses[hk].synced_at || null, source: "base" };
  }
  return { as_of: null, synced_at: null, source: "none" };
}

export function getMarketEntry(id, hk = state.house) {
  const sid = String(id);
  if (isLocalLiveNewer(hk)) {
    return state.liveMarket[hk].market[sid] || null;
  }
  return DATA.market[hk]?.[sid] || null;
}

export function getAhPrice(id, hk = state.house) {
  const manual = state.manualPrices[hk]?.[String(id)];
  if (manual !== undefined && manual !== null && manual !== "") return Number(manual);
  const m = getMarketEntry(id, hk);
  if (!m) return null;
  const v = m[state.metric] ?? m[0] ?? m[1] ?? m[2];
  return v != null ? v : null;
}

export function getAhStock(id, hk = state.house) {
  const m = getMarketEntry(id, hk);
  return m ? (m[3] || 0) : 0;
}

export function applyBartering(copper, applyBarter = false) {
  if (copper == null || !applyBarter || !state.route.bartering) return copper;
  return Math.round(copper * (1 - Number(state.route.bartering) / 100));
}

export function maxSkillForCharLevel(profSlug, charLvl) {
  const pMeta = PROF_BY_SLUG[profSlug];
  if (pMeta?.secondary) return 300;
  const lvl = Math.max(1, Number(charLvl) || 60);
  if (lvl < 10) return 75;
  if (lvl < 20) return 150;
  if (lvl < 35) return 225;
  return 300;
}

export function getReagentCost(id, useVendorMats, hk = state.house, applyBarter = false) {
  const info = getItemInfo(id);
  const rawVendor = (info.vendorSold && info.buy > 0) ? Math.round(info.buy / Math.max(1, info.bqty || 1)) : null;
  const vendorUnit = applyBartering(rawVendor, applyBarter);
  const manual = state.manualPrices[hk]?.[String(id)];
  if (manual !== undefined && manual !== null && manual !== "") {
    return { price: Number(manual), source: "manual", vendorUnit };
  }
  const ah = getAhPrice(id, hk);

  if (useVendorMats && vendorUnit !== null) {
    if (ah === null || vendorUnit <= ah) {
      return { price: vendorUnit, source: "vendor", vendorUnit };
    }
  }
  if (ah !== null) return { price: ah, source: "ah", vendorUnit };
  if (vendorUnit !== null) return { price: vendorUnit, source: "vendor", vendorUnit };
  return { price: null, source: "missing", vendorUnit: null };
}

export function getRawSoldPerDay(id, hk = state.house) {
  if (!id) return 0;
  const sid = String(id);
  if (isLocalLiveNewer(hk) && state.liveMarket[hk]?.soldByItem?.[sid] !== undefined) {
    return state.liveMarket[hk].soldByItem[sid];
  }
  return DATA.soldByItem?.[sid]?.[hk] ?? 0;
}

export function getItemSoldPerDay(id, hk = state.house) {
  const raw = getRawSoldPerDay(id, hk);
  if (!(raw > 0)) return 0;
  const stock = getAhStock(id, hk);
  if (stock <= 0) return Math.min(raw, 0.5);
  return raw > stock ? Math.max(0.5, Math.min(stock, Math.round(stock * 0.65 * 10) / 10)) : raw;
}

export function getSoldPerDay(r, hk = state.house) {
  return getItemSoldPerDay(r.make?.[0], hk);
}

export function getRequiredToolsForRoute(profSlug, start, end, applyBarter = false, usedRecipeList = null) {
  const defs = REQUIRED_TOOLS_BY_PROF[profSlug] || [];
  const hasTransmute = Array.isArray(usedRecipeList)
    ? usedRecipeList.some(r => r && (r.cdGrp === "transmute" || /\bTransmute\b/i.test(r.n || "")))
    : true;
  return defs
    .filter(t => {
      if (!(end > t.minSkill && start <= (t.maxSkill || 300))) return false;
      if (t.transmuteOnly && !hasTransmute) return false;
      return true;
    })
    .map(t => {
      let price = null;
      let srcLabel = t.src;
      if (t.npcCost != null) {
        price = applyBartering(t.npcCost, applyBarter);
      } else {
        const ahp = getAhPrice(t.id);
        if (ahp != null && ahp > 0) { price = ahp; srcLabel = "Subasta AH / Crafteo propio"; }
        else price = t.fallbackCost ?? 0;
      }
      return { ...t, price, srcLabel };
    });
}

// =========================================================================
// Waylaid Crates -> Merchant's Favor Converter & Disenchant EV Engine
// =========================================================================
const crateRatesCache = new Map();
export function clearCrateRatesCache() {
  crateRatesCache.clear();
}

export function getWaylaidCrateRates(hk = state.house, maxLvl = 60) {
  const cKey = `${hk}|${state.metric}|${maxLvl}|${versions.market}|${versions.manual}`;
  if (crateRatesCache.has(cKey)) return crateRatesCache.get(cKey);
  const list = [];
  for (const cr of (DATA.waylaidCrates || [])) {
    const crPrice = getAhPrice(cr.id, hk);
    const crStock = getAhStock(cr.id, hk);
    if (crPrice === null) continue;
    let bestMatCost = Infinity;
    let bestBundle = null;
    for (const [mid, mq] of cr.bundles) {
      const mc = getReagentCost(mid, true, hk, false);
      if (mc.price === null) continue;
      const sub = mc.price * mq;
      if (sub < bestMatCost) {
        bestMatCost = sub;
        bestBundle = { id: mid, qty: mq, name: getItemInfo(mid).name, matCost: sub };
      }
    }
    if (!bestBundle) continue;
    const totalCost = crPrice + bestMatCost;
    const copperPerFavor = totalCost / Math.max(1, cr.favor);
    list.push({
      ...cr,
      cratePrice: crPrice,
      crateStock: crStock,
      bestBundle,
      totalCost,
      copperPerFavor,
    });
  }
  list.sort((a, b) => a.copperPerFavor - b.copperPerFavor);
  const eligible = list.filter(x => x.rl <= maxLvl && x.crateStock > 0);
  const best = eligible[0] || list.find(x => x.crateStock > 0) || list[0] || null;
  const out = { list, best };
  crateRatesCache.set(cKey, out);
  return out;
}

export function getDisenchantEv(itemId, hk = state.house) {
  const sid = String(itemId);
  // Fast path using compact deMeta embedded in core.json: [q, c, sc, il]
  const dm = DATA.deMeta?.[sid];
  let q, c, sc, il;
  if (dm) {
    [q, c, sc, il] = dm;
  } else {
    const tip = DATA.itemTips?.[sid];
    if (!tip) return { canDe: false, expectedValue: 0, netAfterAh: 0, breakdown: [] };
    q = tip.q;
    c = tip.c;
    sc = tip.sc || 0;
    il = Number(tip.il || 1);
  }
  if (q < 2 || q > 4) return { canDe: false, expectedValue: 0, netAfterAh: 0, breakdown: [] };
  if (sc === 19) return { canDe: false, expectedValue: 0, netAfterAh: 0, breakdown: [] }; // Crafted wands
  if (c !== 2 && c !== 4) return { canDe: false, expectedValue: 0, netAfterAh: 0, breakdown: [] };

  const breakdown = [];
  if (q === 2) {
    const row = DE_GREEN_TABLE.find(b => il <= b[0]) || DE_GREEN_TABLE[DE_GREEN_TABLE.length - 1];
    const isWeapon = c === 2;
    const pDust = isWeapon ? 0.20 : 0.75;
    const pEss = isWeapon ? 0.75 : 0.20;
    const pShard = 0.05;
    const addPart = (id, avgQty) => {
      const up = getAhPrice(id, hk) ?? 0;
      breakdown.push({ id, name: getItemInfo(id).name, avgQty, unitPrice: up, value: avgQty * up });
    };
    addPart(row[1], row[2] * pDust);
    addPart(row[3], row[4] * pEss);
    addPart(row[5], pShard);
  } else if (q === 3) {
    const shardId = il <= 15 ? 10978 : il <= 25 ? 11084 : il <= 35 ? 11138 : il <= 45 ? 11177 : il <= 55 ? 14343 : 14344;
    const qty = il >= 56 ? 1.2 : 1.0;
    const up = getAhPrice(shardId, hk) ?? 0;
    breakdown.push({ id: shardId, name: getItemInfo(shardId).name, avgQty: qty, unitPrice: up, value: qty * up });
  } else if (q === 4) {
    const matId = il >= 56 ? 20725 : 14344;
    const qty = il >= 56 ? 1.2 : 3.0;
    const up = getAhPrice(matId, hk) ?? 0;
    breakdown.push({ id: matId, name: getItemInfo(matId).name, avgQty: qty, unitPrice: up, value: qty * up });
  }
  const rawExpected = breakdown.reduce((s, x) => s + x.value, 0);
  const salvageBoost = state.route?.arcaneSalvager ? 1.25 : 1.0;
  const expectedValue = Math.round(rawExpected * salvageBoost);
  return {
    canDe: breakdown.length > 0,
    expectedValue,
    netAfterAh: Math.round(expectedValue * 0.95),
    breakdown,
    salvageBoost,
  };
}

export function getRecipeLearnInfo(r, applyBarter = false, hk = state.house) {
  const known = state.knownRecipes.has(r.s);
  const itemId = r.srcItems?.[0] || null;
  const itemInfo = itemId ? getItemInfo(itemId) : null;
  const ahPrice = itemId ? getAhPrice(itemId, hk) : null;
  const ahStock = itemId ? getAhStock(itemId, hk) : 0;
  const userFaction = HOUSE_LABELS[hk]?.faction || null;

  if (r.acq === "trainer") {
    if (r.srcType === "auto") {
      return { label: "Inicial / Auto", badge: "Inicial", cost: 0, source: "auto", known, ahStock: 0, oppFactionOnly: false };
    }
    const cost = applyBartering(r.tCost || 0, applyBarter);
    const tNames = (r.tNames && r.tNames.length) ? ` (${r.tNames.slice(0, 2).join(", ")}${r.tNames.length > 2 ? "…" : ""})` : "";
    return { label: `Entrenador${tNames}`, badge: "Entrenador", cost, source: "trainer", known, ahStock: 0, oppFactionOnly: false };
  }

  if (r.acq === "rep") {
    const rawV = r.vCost ?? (itemInfo && itemInfo.buy > 0 ? Math.round(itemInfo.buy / itemInfo.bqty) : null);
    const vCost = applyBartering(rawV, applyBarter);
    const repTxt = r.repFaction ? `${r.repFaction} (${r.repRank || "Rep"})` : "Reputación";
    return {
      label: `Rep: ${repTxt}`,
      badge: `Rep · ${r.repRank || "Facción"}`,
      cost: vCost,
      source: "rep",
      itemId,
      ahStock,
      known,
      oppFactionOnly: false,
    };
  }

  if (r.acq === "currency") {
    const rawVCost = applyBartering(r.vCost ?? null, applyBarter);
    const fKey = userFaction === "Alliance" ? "A" : "H";
    const ownV = r.vBySide?.[fKey]?.[0] || r.vBySide?.N?.[0] || r.vSample?.[0] || "";
    let effCost = rawVCost;
    let favorGoldCost = null;
    let favorCrateName = null;
    if (r.favorCost > 0) {
      const { best } = getWaylaidCrateRates(hk, Number(state.route.charLevel || 60));
      if (best) {
        favorGoldCost = Math.round(r.favorCost * best.copperPerFavor);
        favorCrateName = `${best.name} (${best.bestBundle.qty}× ${best.bestBundle.name})`;
        if (state.route.priceFavorViaCrates && (effCost === null || effCost === 0)) {
          effCost = favorGoldCost;
        }
      }
    }
    const favorTxt = r.favorCost
      ? `${r.favorCost} Merchant's Favor${favorGoldCost != null ? ` (≈${fmtMoneyPlain(favorGoldCost)})` : ""}`
      : (r.hasCurr ? "Moneda especial" : "Receta BoP (ligada al recoger)");
    return {
      label: `${favorTxt}${ownV ? ` · ${ownV}` : ""}`,
      badge: r.favorCost ? `🏷️ ${r.favorCost} Favor` : (r.hasCurr ? "Moneda especial" : "Receta BoP"),
      cost: effCost,
      favorCost: r.favorCost || 0,
      favorGoldCost,
      favorCrateName,
      source: "currency",
      itemId,
      ahStock,
      known,
      oppFactionOnly: false,
    };
  }

  if (r.acq === "vendor") {
    const fKey = userFaction === "Alliance" ? "A" : (userFaction === "Horde" ? "H" : null);
    const ownList = [...(fKey && r.vBySide?.[fKey] ? r.vBySide[fKey] : []), ...(r.vBySide?.N || [])];
    const hasOwnVendor = ownList.length > 0 || (!r.vCountA && !r.vCountH);
    const metaBuy = (itemInfo && itemInfo.buy > 0) ? Math.round(itemInfo.buy / itemInfo.bqty) : null;
    let ownRawCost = null;
    if (fKey === "A") ownRawCost = r.vCostA ?? r.vCostN ?? r.vCost ?? metaBuy;
    else if (fKey === "H") ownRawCost = r.vCostH ?? r.vCostN ?? r.vCost ?? metaBuy;
    else ownRawCost = r.vCost ?? metaBuy;
    const vCost = hasOwnVendor ? applyBartering(ownRawCost, applyBarter) : null;

    if (!hasOwnVendor) {
      return {
        label: `${itemInfo ? itemInfo.name : "Patrón"} (Solo facción contraria · AH${ahStock > 0 ? ` stock ${ahStock}` : " sin stock"})`,
        badge: ahPrice != null ? `Receta AH (${ahStock})` : "Solo facción contraria",
        cost: ahPrice,
        source: "ah_drop",
        itemId,
        ahStock,
        known,
        oppFactionOnly: true,
      };
    }

    let bestCost = null;
    let via = "Vendedor";
    if (vCost !== null && ahPrice !== null && ahStock > 0) {
      if (ahPrice < vCost) { bestCost = ahPrice; via = "AH (< Vendor)"; }
      else { bestCost = vCost; }
    } else {
      bestCost = vCost ?? ahPrice;
    }
    const whereNpc = ownList[0] || r.vSample?.[0] || `${r.vendors || 1} NPC`;
    return {
      label: `${via} · ${whereNpc}`,
      badge: "Receta Vendedor",
      cost: bestCost,
      source: "vendor",
      itemId,
      ahStock,
      known,
      oppFactionOnly: false,
    };
  }

  if (r.acq === "ah_drop") {
    return {
      label: itemInfo ? `${itemInfo.name}${ahStock > 0 ? ` (stock ${ahStock})` : " (sin stock AH)"}` : "Receta Drop/AH",
      badge: ahPrice != null ? `Receta AH (stock ${ahStock})` : "Drop / Sin stock AH",
      cost: ahPrice,
      source: "ah_drop",
      itemId,
      ahStock,
      known,
      oppFactionOnly: false,
    };
  }

  return { label: "Misión / Oculta / Descubrimiento", badge: "Misión/Oculta", cost: 0, source: "quest", itemId, ahStock, known, oppFactionOnly: false };
}

export function skillProb(r, x, applyWo = true) {
  if (x < r.req) return 0;
  if (r.y == null || r.g == null) return 0;
  if (x >= r.g) return 0;
  let baseP = 1;
  if (x >= r.y) {
    const denom = r.g - r.y;
    if (denom <= 0) return 0;
    baseP = Math.max(0, Math.min(1, (r.g - x) / denom));
  }
  if (!applyWo || baseP <= 0 || baseP >= 1 || !state.route.workingOvertime) return baseP;
  const bonus = state.route.workingOvertime * 0.04;
  return state.route.woMode === "mult" ? Math.min(1, baseP * (1 + bonus)) : Math.min(1, baseP + bonus);
}

export function skillColor(r, x) {
  if (x < r.req) return "locked";
  if (r.g != null && x >= r.g) return "grey";
  if (r.gr != null && x >= r.gr) return "green";
  if (r.y != null && x >= r.y) return "yellow";
  return "orange";
}

export function evalRecipe(r, opts = {}) {
  const useVendorMats = opts.vendorMats ?? true;
  const ahCut = opts.ahCut ?? true;
  const sellMode = opts.sellMode ?? "ah";
  const minSoldForAh = opts.minSoldForAh ?? 0;
  const applyBarter = opts.applyBarter ?? false;
  const includeDeposit = opts.includeDeposit ?? false;

  let matCost = 0;
  let completeMats = true;
  const reagents = r.r.map(([id, qty]) => {
    const info = getItemInfo(id);
    const c = getReagentCost(id, useVendorMats, state.house, applyBarter);
    if (c.price === null) completeMats = false;
    const sub = c.price !== null ? c.price * qty : null;
    if (sub !== null) matCost += sub;
    return { id, qty, info, unitPrice: c.price, source: c.source, subtotal: sub };
  });

  let rev = 0;
  let revSource = "none";
  let craftedInfo = null;
  let craftedUnitAh = null;
  let histUnitAh = null;
  let cappedUnitAh = 0;
  let cappedUnitAhNet = 0;
  let isPriceSpike = false;
  let unitAhNet = 0;
  let unitVendorSell = 0;
  let outStock = 0;
  let completeOut = true;
  const rawSoldPerDay = getRawSoldPerDay(r.make?.[0]);
  const soldPerDay = getSoldPerDay(r);
  const outQty = Math.max(1, r.make?.[1] || 1);

  if (r.make && r.make[0]) {
    const outId = r.make[0];
    craftedInfo = getItemInfo(outId);
    craftedUnitAh = getAhPrice(outId);
    const mOut = getMarketEntry(outId);
    histUnitAh = (mOut && mOut[5] > 0) ? mOut[5] : craftedUnitAh;
    outStock = getAhStock(outId);
    unitVendorSell = craftedInfo.sell || 0;
    const vendorOut = unitVendorSell * outQty;
    const sellProb = soldPerDay <= 0 ? 0.15 : Math.min(0.95, Math.max(0.20, soldPerDay / Math.max(1, soldPerDay + outStock * 0.35)));
    const expRelists = Math.min(2.0, (1 - sellProb) / Math.max(0.25, sellProb));
    const depUnit = includeDeposit ? Math.round(unitVendorSell * 0.15 * expRelists) : 0;
    const ahFactor = ahCut ? 0.95 : 1;
    unitAhNet = craftedUnitAh !== null ? Math.max(0, Math.round(craftedUnitAh * ahFactor) - depUnit) : 0;
    cappedUnitAh = (craftedUnitAh != null && histUnitAh != null) ? Math.min(craftedUnitAh, histUnitAh) : (craftedUnitAh ?? 0);
    isPriceSpike = Boolean(craftedUnitAh != null && histUnitAh > 0 && craftedUnitAh > histUnitAh * 1.4);
    cappedUnitAhNet = cappedUnitAh > 0 ? Math.max(0, Math.round(cappedUnitAh * ahFactor) - depUnit) : 0;

    if (sellMode === "ah") {
      const ahNet = craftedUnitAh !== null ? unitAhNet * outQty : null;
      const liquidEnough = soldPerDay >= minSoldForAh;
      if (ahNet !== null && ahNet >= vendorOut && liquidEnough) {
        rev = ahNet;
        revSource = "ah";
      } else if (vendorOut > 0) {
        rev = vendorOut;
        revSource = (ahNet !== null && !liquidEnough) ? "vendor_lowliq" : "vendor";
      } else if (ahNet === null) {
        completeOut = false;
      }
    } else if (sellMode === "vendor") {
      rev = vendorOut;
      revSource = vendorOut > 0 ? "vendor" : "none";
    } else {
      rev = 0;
      revSource = "none";
    }
  } else {
    rev = 0;
    revSource = "enchant";
    if (sellMode === "ah") completeOut = true;
  }

  const netCostPerCraft = completeMats ? (matCost - rev) : null;
  const profit = (completeMats && completeOut) ? (rev - matCost) : null;
  const roi = (profit !== null && matCost > 0) ? (profit / matCost) * 100 : null;
  // Fix outQty bug: soldPerDay is items/day, so crafts/day = soldPerDay / outQty
  const marketCraftsPerDay = soldPerDay / outQty;
  const dailyProfit = (profit !== null && marketCraftsPerDay > 0) ? profit * marketCraftsPerDay : 0;
  const learn = getRecipeLearnInfo(r, applyBarter);
  const effectiveLearnCost = learn.known ? 0 : (learn.cost ?? 0);

  return {
    r,
    reagents,
    completeMats,
    completeOut,
    complete: completeMats && completeOut,
    matCost: completeMats ? matCost : null,
    rev,
    revSource,
    craftedInfo,
    craftedUnitAh,
    histUnitAh,
    cappedUnitAh,
    cappedUnitAhNet,
    isPriceSpike,
    unitAhNet,
    unitVendorSell,
    outStock,
    outQty,
    netCostPerCraft,
    profit,
    roi,
    rawSoldPerDay,
    soldPerDay,
    marketCraftsPerDay,
    dailyProfit,
    learn,
    effectiveLearnCost,
  };
}

export function getReagentHistCost(id, useVendorMats, hk = state.house) {
  const manual = state.manualPrices[hk]?.[String(id)];
  if (manual !== undefined && manual !== null && manual !== "") return Number(manual);
  const info = getItemInfo(id);
  const vendorUnit = (info.vendorSold && info.buy > 0) ? Math.round(info.buy / info.bqty) : null;
  const m = getMarketEntry(id, hk);
  const histAh = (m && m[5] > 0) ? m[5] : getAhPrice(id, hk);
  if (useVendorMats && vendorUnit !== null && (histAh === null || vendorUnit <= histAh)) return vendorUnit;
  return histAh ?? vendorUnit ?? null;
}

const mergedDailyHistCache = new Map();
const histMarginCache = new Map();

export function clearHistCaches() {
  mergedDailyHistCache.clear();
  histMarginCache.clear();
}

export function getMergedDailyHist(hk = state.house) {
  const cKey = `${hk}|${versions.hist}`;
  if (mergedDailyHistCache.has(cKey)) return mergedDailyHistCache.get(cKey);
  const base = DATA.dailyHist?.[hk] || { days: [], p: {} };
  const live = state.liveDailyHist?.[hk] || null;
  if (!live || !Array.isArray(live.days) || live.days.length === 0) {
    const res = {
      days: base.days || [],
      firstDay: base.days?.[0] || null,
      lastDay: base.days?.length ? base.days[base.days.length - 1] : null,
      p: base.p || {},
    };
    mergedDailyHistCache.set(cKey, res);
    return res;
  }
  const baseDays = base.days || [];
  const liveDays = live.days || [];
  const days = [...new Set([...baseDays, ...liveDays])].sort();
  const baseIdx = new Map(baseDays.map((d, i) => [d, i]));
  const liveIdx = new Map(liveDays.map((d, i) => [d, i]));
  const baseP = base.p || {};
  const liveP = live.p || {};
  const mergedP = {};
  const allItemKeys = new Set([...Object.keys(baseP), ...Object.keys(liveP)]);
  for (const sid of allItemKeys) {
    const bArr = baseP[sid];
    const lArr = liveP[sid];
    const arr = new Array(days.length);
    for (let k = 0; k < days.length; k++) {
      const d = days[k];
      const li = liveIdx.get(d);
      const lv = li !== undefined && lArr ? (lArr[li] || 0) : 0;
      if (lv > 0) arr[k] = lv;
      else {
        const bi = baseIdx.get(d);
        arr[k] = bi !== undefined && bArr ? (bArr[bi] || 0) : 0;
      }
    }
    mergedP[sid] = arr;
  }
  const res = {
    days,
    firstDay: days[0] || null,
    lastDay: days.length ? days[days.length - 1] : null,
    p: mergedP,
  };
  mergedDailyHistCache.set(cKey, res);
  return res;
}

export function upsertLiveDailyPoints(hk, dayToPricesByItem) {
  if (!dayToPricesByItem || typeof dayToPricesByItem !== "object") return;
  const incomingDays = Object.keys(dayToPricesByItem).filter(Boolean);
  if (incomingDays.length === 0) return;

  const cur = state.liveDailyHist[hk] || { days: [], p: {} };
  const curDays = Array.isArray(cur.days) ? cur.days : [];
  const curP = (cur.p && typeof cur.p === "object") ? cur.p : {};
  const nextDays = [...new Set([...curDays, ...incomingDays])].sort();
  const nextIdx = new Map(nextDays.map((d, i) => [d, i]));

  const allItemKeys = new Set(Object.keys(curP));
  for (const d of incomingDays) {
    const map = dayToPricesByItem[d];
    if (map) for (const sid of Object.keys(map)) allItemKeys.add(sid);
  }

  const nextP = {};
  for (const sid of allItemKeys) {
    const oldArr = curP[sid];
    const arr = new Array(nextDays.length).fill(0);
    if (oldArr) {
      for (let i = 0; i < curDays.length; i++) {
        const ni = nextIdx.get(curDays[i]);
        if (ni !== undefined) arr[ni] = oldArr[i] || 0;
      }
    }
    for (const d of incomingDays) {
      const val = dayToPricesByItem[d]?.[sid];
      if (val > 0) {
        const ni = nextIdx.get(d);
        if (ni !== undefined) arr[ni] = Math.round(val);
      }
    }
    if (arr.some(v => v > 0)) nextP[sid] = arr;
  }

  state.liveDailyHist[hk] = { days: nextDays, p: nextP };
  bumpVersion("hist");
  clearHistCaches();
}

export function computeHistMarginMap(hk = state.house, vendorMats = true, ahCut = true) {
  const cKey = `${hk}|${vendorMats ? 1 : 0}|${ahCut ? 1 : 0}|${versions.hist}`;
  if (histMarginCache.has(cKey)) return histMarginCache.get(cKey);

  const merged = getMergedDailyHist(hk);
  const map = new Map();
  if (!merged.days.length) {
    // Fallback to precomputed histMargin summary embedded in prices-live.json
    const pre = DATA.histMargin?.[hk];
    if (pre && vendorMats && ahCut) {
      for (const [sid, arr] of Object.entries(pre)) {
        if (Array.isArray(arr) && arr.length >= 3) {
          map.set(Number(sid), { posDays: arr[0], totalDays: arr[1], worstProfit: arr[2], firstDay: null, lastDay: null });
        }
      }
    }
    histMarginCache.set(cKey, map);
    return map;
  }

  const cut = ahCut ? 0.95 : 1;
  const daysLen = merged.days.length;
  const prices = merged.p;

  for (const r of DATA.recipes) {
    if (!r.make || !r.make[0]) continue;
    const outId = r.make[0];
    const outQty = r.make[1] || 1;
    const outArr = prices[String(outId)];
    if (!outArr) continue;

    const outItem = DATA.items[String(outId)];
    const vendorOut = (outItem && outItem[3] ? outItem[3] : 0) * outQty;
    let totalDays = 0;
    let posDays = 0;
    let worstProfit = Infinity;

    for (let dIdx = 0; dIdx < daysLen; dIdx++) {
      const outPrice = outArr[dIdx];
      if (!(outPrice > 0)) continue;
      let dayMatCost = 0;
      let okDay = true;
      for (let j = 0; j < r.r.length; j++) {
        const rid = r.r[j][0];
        const qty = r.r[j][1];
        const it = DATA.items[String(rid)];
        const buy = it && it[4] ? it[4] : 0;
        const bqty = it && it[5] ? it[5] : 1;
        const vendorUnit = (VENDOR_SOLD_SET.has(rid) && buy > 0)
          ? Math.round(buy / Math.max(1, bqty))
          : null;
        const ahUnit = prices[String(rid)]?.[dIdx] || 0;

        let unit = null;
        if (vendorMats && vendorUnit !== null) {
          unit = ahUnit > 0 ? Math.min(vendorUnit, ahUnit) : vendorUnit;
        } else if (ahUnit > 0) {
          unit = ahUnit;
        } else if (vendorUnit !== null) {
          unit = vendorUnit;
        } else {
          okDay = false;
          break;
        }
        dayMatCost += unit * qty;
      }
      if (!okDay) continue;

      const ahNet = Math.round(outPrice * cut) * outQty;
      const rev = Math.max(ahNet, vendorOut);
      const dayProfit = rev - dayMatCost;

      totalDays++;
      if (dayProfit > 0) posDays++;
      if (dayProfit < worstProfit) worstProfit = dayProfit;
    }

    if (totalDays >= 1) {
      map.set(r.s, {
        posDays,
        totalDays,
        worstProfit: Math.round(worstProfit),
        firstDay: merged.firstDay,
        lastDay: merged.lastDay,
      });
    }
  }

  histMarginCache.set(cKey, map);
  return map;
}

export function getRecipeHistMargin(spellId, hk = state.house, vendorMats = true, ahCut = true) {
  if (DATA.dailyHist?.[hk]?.days?.length || state.liveDailyHist?.[hk]?.days?.length) {
    return computeHistMarginMap(hk, vendorMats, ahCut).get(spellId) || null;
  }
  const arr = DATA.histMargin?.[hk]?.[String(spellId)];
  if (!Array.isArray(arr) || arr.length < 3) return null;
  return { posDays: arr[0], totalDays: arr[1], worstProfit: arr[2], firstDay: null, lastDay: null };
}

export function evalRecipeSafety(ev, vendorMats = true, ahCut = true) {
  const hm = getRecipeHistMargin(ev.r.s, state.house, vendorMats, ahCut);
  let matCostHist = 0;
  let completeHistMats = true;
  for (const [id, qty] of ev.r.r) {
    const hp = getReagentHistCost(id, vendorMats);
    if (hp === null) { completeHistMats = false; break; }
    matCostHist += hp * qty;
  }
  if (!completeHistMats) matCostHist = ev.matCost;

  const outId = ev.r.make?.[0] || null;
  const outQty = ev.r.make?.[1] || 1;
  const cut = ahCut ? 0.95 : 1;
  const mOut = outId ? getMarketEntry(outId) : null;
  const histUnitAh = (mOut && mOut[5] > 0) ? mOut[5] : ev.craftedUnitAh;
  const histUnitAhNet = histUnitAh != null ? Math.round(histUnitAh * cut) : 0;
  const vendorOut = (ev.unitVendorSell || 0) * outQty;
  const revHist = outId ? Math.max(vendorOut, histUnitAhNet * outQty) : 0;
  const profitHist = (matCostHist != null && ev.completeOut) ? (revHist - matCostHist) : null;
  const spotBestRev = outId ? Math.max(vendorOut, (ev.unitAhNet || 0) * outQty) : 0;
  const spotBestProfit = (ev.matCost != null && ev.completeOut) ? (spotBestRev - ev.matCost) : null;
  const isSafeMargin = Boolean(
    hm && hm.totalDays >= 14 && hm.posDays === hm.totalDays && hm.worstProfit > 0
    && spotBestProfit != null && spotBestProfit > 0
    && (profitHist == null || profitHist > 0)
  );
  const safeUnitAhNet = (histUnitAhNet > 0 && ev.unitAhNet > 0) ? Math.min(ev.unitAhNet, histUnitAhNet) : (ev.unitAhNet || 0);
  return { hm, matCostHist, revHist, profitHist, histUnitAhNet, safeUnitAhNet, isSafeMargin };
}

/**
 * Shared exact safe_margin count used by both Wizard shortcut bar and Profit tab KPI
 */
export function countSafeMarginRecipes() {
  let count = 0;
  for (const r of DATA.recipes) {
    const ev = evalRecipe(r, { vendorMats: true, ahCut: true, sellMode: "ah" });
    if (!ev.complete) continue;
    const sf = evalRecipeSafety(ev, true, true);
    if (sf.isSafeMargin) count++;
  }
  return count;
}

export function getPriceEvolutionMeta(itemId, hk = state.house) {
  const m = getMarketEntry(itemId, hk);
  const min = m?.[0] ?? null;
  const p10 = m?.[1] ?? null;
  const med = m?.[2] ?? null;
  const qty = m?.[3] || 0;
  const histVal = m?.[5] ?? null;
  const marketVal = m?.[6] ?? null;
  const trendPct = m?.[7] ?? null;
  const minChg24 = m?.[8] ?? null;
  const medChg24 = m?.[9] ?? null;
  const daysSeen = m?.[10] ?? null;
  const curPrice = getAhPrice(itemId, hk);

  const vsHistPct = (curPrice != null && histVal > 0) ? ((curPrice - histVal) / histVal) * 100 : null;
  const spreadPct = (min > 0 && med != null && med >= min) ? ((med - min) / min) * 100 : null;

  let signal = null;
  if (vsHistPct != null && vsHistPct >= 35) {
    signal = { kind: "spike", label: "Pico / Inflado", badgeCls: "badge-orange", note: "Por encima de su valor histórico: posible pico puntual, cuidado si compras caro o esperas vender al mismo precio." };
  } else if (vsHistPct != null && vsHistPct <= -25) {
    signal = { kind: "dip", label: "Por debajo de media", badgeCls: "badge-green", note: "Más barato que su histórico: buen momento para comprar materiales o esperar a que remonte si vendes." };
  } else if (histVal != null) {
    signal = { kind: "stable", label: "En rango habitual", badgeCls: "badge-grey", note: "Precio cercano a su referencia histórica en este servidor." };
  }

  const volScore = Math.max(Math.abs(minChg24 || 0), Math.abs(vsHistPct || 0), (spreadPct || 0) * 0.5);
  const vol = (m == null)
    ? { level: "Sin datos", cls: "badge-grey" }
    : (volScore >= 45
      ? { level: "Alta", cls: "badge-orange" }
      : (volScore >= 20 ? { level: "Media", cls: "badge-yellow" } : { level: "Baja", cls: "badge-green" }));

  return { min, p10, med, qty, histVal, marketVal, trendPct, minChg24, medChg24, daysSeen, curPrice, vsHistPct, spreadPct, signal, vol };
}

export function renderMiniSparklineSvg(itemId, hk = state.house, tone = "auto") {
  if (!itemId) return '<span class="text-[var(--muted-foreground)] text-[11px]">—</span>';
  const merged = getMergedDailyHist(hk);
  const raw = merged.p?.[String(itemId)];
  if (!Array.isArray(raw) || raw.length < 2) {
    return '<span class="text-[var(--muted-foreground)] text-[11px]">—</span>';
  }
  const vals = raw.slice(-30).filter(v => v > 0);
  if (vals.length < 2) return '<span class="text-[var(--muted-foreground)] text-[11px]">—</span>';

  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const W = 68;
  const H = 22;
  const P = 2.5;
  const span = Math.max(1, maxV - minV);
  const pts = vals.map((v, i) => {
    const x = P + (i / (vals.length - 1)) * (W - P * 2);
    const y = maxV === minV ? H / 2 : (P + (1 - (v - minV) / span) * (H - P * 2));
    return [x, y];
  });
  const linePath = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  const lastPt = pts[pts.length - 1];
  const firstPt = pts[0];
  const areaPath = `${linePath} L${lastPt[0].toFixed(1)},${(H - 1).toFixed(1)} L${firstPt[0].toFixed(1)},${(H - 1).toFixed(1)} Z`;

  let color = "var(--muted-foreground, #a59a88)";
  if (tone === "spike") color = "var(--warning, #e09f3e)";
  else if (tone === "down") color = "var(--error, #d96259)";
  else if (tone === "up") color = "var(--success, #4eb87d)";
  else {
    const delta = vals[vals.length - 1] - vals[0];
    color = delta > vals[0] * 0.05 ? "var(--success, #4eb87d)" : (delta < -vals[0] * 0.05 ? "var(--error, #d96259)" : "var(--secondary, #5f9cd4)");
  }

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="inline-block overflow-visible align-middle" aria-hidden="true"><path d="${areaPath}" fill="${color}" fill-opacity="0.14" /><path d="${linePath}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /><circle cx="${lastPt[0].toFixed(1)}" cy="${lastPt[1].toFixed(1)}" r="2" fill="${color}" /></svg>`;
}
