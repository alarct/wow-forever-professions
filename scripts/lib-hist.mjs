// Shared historical margin computation & daily-hist rolling window updater
// Used by scripts/build-static-data.mjs and scripts/update-prices.mjs

export const MAX_DAILY_HIST_DAYS = 45;

/**
 * Compute per-recipe historical margin summary [posDays, totalDays, worstProfit]
 * matching the browser logic in js/pricing.js (computeHistMarginMap).
 */
export function computeHistMarginForHouse(recipes, itemsMap, vendorSoldSet, dailyHouse, vendorMats = true, ahCut = true) {
  const out = {};
  if (!dailyHouse || !Array.isArray(dailyHouse.days) || !dailyHouse.days.length) {
    return out;
  }
  const daysLen = dailyHouse.days.length;
  const prices = dailyHouse.p || {};
  const cut = ahCut ? 0.95 : 1;

  for (const r of recipes) {
    if (!r.make || !r.make[0]) continue;
    const outId = r.make[0];
    const outQty = r.make[1] || 1;
    const outArr = prices[String(outId)];
    if (!outArr) continue;

    const outItem = itemsMap[String(outId)];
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
        const it = itemsMap[String(rid)];
        const buy = it && it[4] ? it[4] : 0;
        const bqty = it && it[5] ? it[5] : 1;
        const vendorUnit = (vendorSoldSet.has(rid) && buy > 0)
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
      out[String(r.s)] = [posDays, totalDays, Math.round(worstProfit)];
    }
  }
  return out;
}

/**
 * Append/update one day's P10/min prices into a house's dailyHist structure,
 * keeping a rolling window of at most MAX_DAILY_HIST_DAYS days.
 */
export function upsertDayIntoHouseHist(dailyHouse, dayStr, marketMap, trackedItemIds) {
  const curDays = Array.isArray(dailyHouse?.days) ? dailyHouse.days : [];
  const curP = (dailyHouse?.p && typeof dailyHouse.p === "object") ? dailyHouse.p : {};

  let nextDays = [...new Set([...curDays, dayStr])].sort();
  let dropCount = 0;
  if (nextDays.length > MAX_DAILY_HIST_DAYS) {
    dropCount = nextDays.length - MAX_DAILY_HIST_DAYS;
    nextDays = nextDays.slice(dropCount);
  }
  const keepSet = new Set(nextDays);
  const curIdx = new Map();
  for (let i = 0; i < curDays.length; i++) {
    if (keepSet.has(curDays[i])) curIdx.set(curDays[i], i);
  }
  const nextIdx = new Map(nextDays.map((d, i) => [d, i]));
  const dayCol = nextIdx.get(dayStr);

  const allKeys = new Set(Object.keys(curP));
  for (const id of trackedItemIds) {
    const sid = String(id);
    const m = marketMap[sid];
    if (m && (m[1] ?? m[0]) > 0) allKeys.add(sid);
  }

  const nextP = {};
  for (const sid of allKeys) {
    const oldArr = curP[sid];
    const arr = new Array(nextDays.length).fill(0);
    if (Array.isArray(oldArr)) {
      for (const [d, oi] of curIdx) {
        const ni = nextIdx.get(d);
        if (ni !== undefined) arr[ni] = oldArr[oi] || 0;
      }
    }
    if (trackedItemIds.has(Number(sid)) && dayCol !== undefined) {
      const m = marketMap[sid];
      const p = m ? (m[1] ?? m[0]) : 0;
      if (p > 0) arr[dayCol] = Math.round(p);
    }
    if (arr.some(v => v > 0)) nextP[sid] = arr;
  }

  return { days: nextDays, p: nextP };
}

/**
 * Build the set of item IDs tracked in daily history (crafted items + non-vendor reagents).
 */
export function buildHistTrackedIds(recipes, vendorSoldSet) {
  const ids = new Set();
  for (const r of recipes) {
    if (r.make && r.make[0]) ids.add(r.make[0]);
    for (const [rid] of (r.r || [])) {
      if (!vendorSoldSet.has(rid)) ids.add(rid);
    }
  }
  return ids;
}
