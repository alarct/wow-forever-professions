// Header rendering, freshness indicator, theme toggle & live Forever AH sync
import { HOUSE_LABELS } from "./constants.js";
import { state, bumpVersion, saveMarketCache } from "./state.js";
import { DATA, CRAFT_HIST_IDS } from "./data-loader.js";
import {
  iconSrc,
  esc,
  fmtSyncDateTime,
  fmtRelativeAge,
  pickNewerIso,
  getActiveHouseMeta,
  clearCrateRatesCache,
  upsertLiveDailyPoints,
  getMergedDailyHist,
  computeHistMarginMap,
} from "./pricing.js";

const $ = (id) => document.getElementById(id);

export function renderHeader(onSyncRequested) {
  clearCrateRatesCache();
  const hFaction = HOUSE_LABELS[state.house]?.faction === "Alliance" ? "alliance" : "horde";
  document.documentElement?.setAttribute?.("data-faction", hFaction);

  const logoEl = $("header-logo");
  if (logoEl && !logoEl.querySelector("img")) {
    logoEl.innerHTML = `<img src="${iconSrc(136249)}" width="32" height="32" class="w-full h-full object-cover" alt="WoW Forever" />`;
  }
  const selHouse = $("sel-house");
  if (selHouse) selHouse.value = state.house;
  const selMetric = $("sel-metric");
  if (selMetric) selMetric.value = String(state.metric);
  const selLang = $("sel-lang");
  if (selLang) selLang.value = state.lang;

  const meta = getActiveHouseMeta(state.house);
  const refIso = meta.as_of || meta.synced_at || null;
  const refMs = refIso ? Date.parse(refIso) : NaN;
  const ageHours = Number.isNaN(refMs) ? 999 : Math.max(0, (Date.now() - refMs) / 3600000);
  const relAge = fmtRelativeAge(refIso);
  const snapEl = $("snapshot-info");
  if (snapEl) {
    if (refIso) {
      const ahStr = fmtSyncDateTime(refIso);
      const syncStr = meta.synced_at ? fmtSyncDateTime(meta.synced_at) : null;
      const dotCls = ageHours < 3 ? "bg-[var(--success)]" : (ageHours < 24 ? "bg-[var(--warning)]" : "bg-[var(--error)]");
      const srcLabel = ageHours < 3 ? "En vivo" : (ageHours < 24 ? "AH" : "Antiguo");
      snapEl.innerHTML = `<span class="w-2 h-2 rounded-full ${dotCls} shrink-0"></span><span class="font-semibold text-[var(--foreground)]">${srcLabel}</span><span>· ${esc(relAge || ahStr)}</span>`;
      snapEl.title = `Último escaneo AH en Forever AH: ${ahStr}${syncStr ? ` · Sincronizado: ${syncStr}` : ""}`;
    } else {
      snapEl.textContent = "AH: —";
      snapEl.title = "";
    }
  }

  const staleBar = $("stale-snapshot-bar");
  if (ageHours > 24 && staleBar && !state.staleDismissed) {
    const ageDays = Math.floor(ageHours / 24);
    staleBar.innerHTML = `
      <span>⏱️ <b>Precios con ${ageDays >= 1 ? `${ageDays} día(s)` : `${Math.round(ageHours)}h`} de antigüedad</b> (${esc(fmtSyncDateTime(refIso))}). Sincroniza para ver precios actuales de subasta.</span>
      <div class="flex items-center gap-1.5">
        <button id="btn-stale-sync" class="btn-accent">Actualizar ahora</button>
        <button id="btn-stale-dismiss" title="Ocultar aviso" aria-label="Ocultar aviso de precios antiguos" class="px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">✕</button>
      </div>
    `;
    staleBar.classList.remove("hidden");
    const bSync = $("btn-stale-sync");
    if (bSync && onSyncRequested) bSync.onclick = onSyncRequested;
    const bDis = $("btn-stale-dismiss");
    if (bDis) bDis.onclick = () => { state.staleDismissed = true; staleBar.classList.add("hidden"); };
  } else if (staleBar) {
    staleBar.classList.add("hidden");
  }

  const manualCount = Object.keys(state.manualPrices[state.house] || {}).length;
  const badge = $("manual-overrides-badge");
  const dot = $("hdr-settings-dot");
  if (manualCount > 0) {
    if (badge) { badge.textContent = `${manualCount} precio(s) manual(es) activos`; badge.classList.remove("hidden"); }
    if (dot) dot.classList.remove("hidden");
  } else {
    if (badge) badge.classList.add("hidden");
    if (dot) dot.classList.add("hidden");
  }

  document.querySelectorAll(".tab-btn").forEach(btn => {
    const active = btn.dataset.tab === state.tab;
    const isUtil = btn.dataset.tab === "prices";
    btn.setAttribute("aria-selected", active ? "true" : "false");
    btn.className = `tab-btn nav-mode-btn ${isUtil ? "nav-mode-util text-xs" : "nav-mode-primary text-xs sm:text-[13px]"} whitespace-nowrap cursor-pointer ${active ? "nav-mode-active" : ""}`;
  });

  $("view-route")?.classList.toggle("hidden", state.tab !== "route");
  $("view-profit")?.classList.toggle("hidden", state.tab !== "profit");
  $("view-prices")?.classList.toggle("hidden", state.tab !== "prices");
}

async function fetchAhJsonWithRetry(url, tries = 5, timeoutMs = 22000) {
  let lastErr;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt < tries - 1) {
        const waitMs = Math.round(900 * Math.pow(1.5, attempt) + Math.random() * 250);
        await new Promise(r => setTimeout(r, waitMs));
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr || new Error("Error de conexión con Forever AH");
}

async function backfillMissingDailyHistory(hk, prevLastDay, todayDay, activeMarket, bannerEl, onUpdated) {
  if (!prevLastDay || !todayDay) return;
  const prevMs = Date.parse(prevLastDay + "T00:00:00Z");
  const todayMs = Date.parse(todayDay + "T00:00:00Z");
  if (Number.isNaN(prevMs) || Number.isNaN(todayMs) || (todayMs - prevMs) <= 86400000 * 1.5) return;

  const fromIso = new Date(prevMs + 86400000).toISOString();
  const curMarginMap = computeHistMarginMap(hk, true, true);
  const candIds = new Set();
  for (const r of DATA.recipes) {
    if (!r.make || !r.make[0]) continue;
    const outId = r.make[0];
    const mOut = activeMarket?.[String(outId)];
    if (!mOut) continue;
    const hm = curMarginMap.get(r.s);
    if (hm && !(hm.posDays === hm.totalDays && hm.worstProfit > 0)) continue;
    let matCost = 0, okMats = true;
    for (const [rid, qty] of r.r) {
      const it = DATA.items?.[String(rid)];
      const buy = it?.[4] || 0;
      const bqty = it?.[5] || 1;
      const vUnit = buy > 0 ? Math.round(buy / Math.max(1, bqty)) : null;
      const mr = activeMarket?.[String(rid)];
      const pAh = mr ? (mr[1] ?? mr[0] ?? 0) : 0;
      const u = vUnit !== null ? (pAh > 0 ? Math.min(vUnit, pAh) : vUnit) : (pAh > 0 ? pAh : null);
      if (u === null) { okMats = false; break; }
      matCost += u * qty;
    }
    if (!okMats) continue;
    const outQty = r.make[1] || 1;
    const outP = mOut[1] ?? mOut[0] ?? 0;
    const outItem = DATA.items?.[String(outId)];
    const rev = Math.max(Math.round(outP * 0.95) * outQty, (outItem?.[3] || 0) * outQty);
    if (rev <= matCost) continue;
    candIds.add(outId);
    for (const [rid] of r.r) candIds.add(rid);
  }
  const targetIds = [...candIds].filter(id => activeMarket?.[String(id)]);
  if (!targetIds.length) return;

  const dayMap = {};
  let cursor = 0;
  let done = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (cursor < targetIds.length) {
      const iid = targetIds[cursor++];
      try {
        const json = await fetchAhJsonWithRetry(
          `https://forever-ah.com/v1/houses/${hk}/items/${iid}/history?from=${encodeURIComponent(fromIso)}&resolution=day`,
          3,
          15000
        );
        for (const p of (json.points || [])) {
          const d = typeof p.ts === "string" ? p.ts.slice(0, 10) : null;
          const u = p.p10_unit ?? p.min_unit ?? null;
          if (d && d > prevLastDay && u > 0) {
            if (!dayMap[d]) dayMap[d] = {};
            dayMap[d][String(iid)] = Math.round(u);
          }
        }
      } catch {}
      done++;
      if (bannerEl && (done % 100 === 0 || done === targetIds.length)) {
        bannerEl.textContent = `Completando histórico diario (${done}/${targetIds.length} ítems)…`;
      }
    }
  });
  await Promise.all(workers);

  const filledDays = Object.keys(dayMap).sort();
  if (filledDays.length) {
    upsertLiveDailyPoints(hk, dayMap);
    saveMarketCache();
    if (onUpdated) onUpdated();
    if (bannerEl) {
      bannerEl.className = "text-xs rounded-lg p-2.5 border bg-[var(--success)]/10 border-[var(--success)]/40 text-[var(--success)]";
      bannerEl.textContent = `¡Precios e histórico actualizados (${filledDays.length} día(s) nuevo(s) hasta ${filledDays[filledDays.length - 1]})!`;
    }
  }
}

let activeSyncCancelled = false;

export async function syncLivePrices(onUpdated) {
  const hk = state.house;
  const banner = $("api-banner");
  const btn = $("btn-sync-api");
  const spin = $("sync-spinner");
  if (!btn || !banner || !spin) return;
  btn.disabled = true;
  spin.classList.remove("hidden");
  activeSyncCancelled = false;
  const syncStartMs = Date.now();
  banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--content)] border-[var(--border)] text-[var(--foreground)]";
  banner.classList.remove("hidden");

  const renderSyncProgress = (done, total, itemCount) => {
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    const elapsedS = (Date.now() - syncStartMs) / 1000;
    const etaS = (done > 1 && total > done) ? Math.round((elapsedS / done) * (total - done)) : null;
    const etaTxt = etaS !== null ? ` · ~${etaS}s restantes` : "";
    banner.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span>Sincronizando mercado #${hk}… <b>${done}/${total}</b> lotes (${itemCount} ítems)${etaTxt}</span>
        <button id="btn-cancel-sync" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] hover:border-[var(--error)] hover:text-[var(--error)] cursor-pointer font-semibold">Cancelar</button>
      </div>
      <div class="w-full h-1.5 rounded-full bg-[var(--card)] overflow-hidden border border-[var(--border)]">
        <div class="h-full bg-[var(--primary)] transition-all" style="width:${pct}%"></div>
      </div>
    `;
    const cancelBtn = $("btn-cancel-sync");
    if (cancelBtn) cancelBtn.onclick = () => { activeSyncCancelled = true; };
  };
  renderSyncProgress(0, 1, 0);

  try {
    const allIds = (DATA.syncItemIds && DATA.syncItemIds.length) ? DATA.syncItemIds : Object.keys(DATA.items).map(Number);
    const batchSize = 100;
    const priCount = (DATA.syncPriorityCount > 0 && DATA.syncPriorityCount <= allIds.length) ? DATA.syncPriorityCount : allIds.length;
    const priorityIds = allIds.slice(0, priCount);
    const tailIds = allIds.slice(priCount);
    const prevMarket = DATA.market[hk] || state.liveMarket[hk]?.market || {};
    const prevSold = state.liveMarket[hk]?.soldByItem || {};
    const newMarket = {};
    const newSold = {};
    let latestAsOf = null;
    let okBatches = 0;
    let failedBatches = 0;
    let lastErr = null;

    const runBatches = async (batchList, poolSize, onProgress, delayMs = 0) => {
      if (!batchList.length) return { count: 0, failedList: [] };
      let batchCursor = 0;
      let doneBatches = 0;
      const failedList = [];
      const workers = Array.from({ length: Math.min(poolSize, batchList.length) }, async () => {
        while (batchCursor < batchList.length && !activeSyncCancelled) {
          const batchIds = batchList[batchCursor++];
          if (delayMs > 0) await new Promise(r => setTimeout(r, delayMs));
          if (activeSyncCancelled) break;
          try {
            const json = await fetchAhJsonWithRetry(`https://forever-ah.com/v1/houses/${hk}/market?ids=${batchIds.join(",")}&limit=100`);
            okBatches++;
            latestAsOf = pickNewerIso(latestAsOf, json.as_of);
            latestAsOf = pickNewerIso(latestAsOf, json.house?.last_snapshot);
            for (const row of (json.rows || [])) {
              const cur = row.current || row;
              const sid = String(row.item.item_id);
              newMarket[sid] = [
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
                newSold[sid] = Math.round(row.stats.sold_per_day * 100) / 100;
              }
            }
          } catch (err) {
            failedList.push(batchIds);
            lastErr = err;
            for (const id of batchIds) {
              const sid = String(id);
              if (prevMarket[sid] && !newMarket[sid]) newMarket[sid] = prevMarket[sid];
              if (prevSold[sid] !== undefined && newSold[sid] === undefined) newSold[sid] = prevSold[sid];
            }
          } finally {
            doneBatches++;
            if (onProgress) onProgress(doneBatches, batchList.length);
          }
        }
      });
      await Promise.all(workers);
      return { count: batchList.length, failedList };
    };

    const chunkIds = (idList) => {
      const out = [];
      for (let i = 0; i < idList.length; i += batchSize) out.push(idList.slice(i, i + batchSize));
      return out;
    };

    const priInfo = await runBatches(chunkIds(priorityIds), 5, (done, total) => {
      if (!activeSyncCancelled) renderSyncProgress(done, total, Object.keys(newMarket).length);
    });
    failedBatches = priInfo.failedList.length;

    if (activeSyncCancelled && okBatches === 0) {
      banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)]";
      banner.textContent = "Sincronización cancelada por el usuario.";
      return;
    }
    if (okBatches === 0) {
      throw lastErr || new Error("No se pudo conectar con Forever AH");
    }

    const syncedAt = new Date().toISOString();
    const finalAsOf = latestAsOf || syncedAt;
    const prevLastDay = getMergedDailyHist(hk).lastDay;
    const todayDay = finalAsOf.slice(0, 10);
    const updateTodayHist = () => {
      const todayPrices = {};
      for (const id of CRAFT_HIST_IDS) {
        const sid = String(id);
        const m = newMarket[sid];
        if (m) {
          const p = m[1] ?? m[0];
          if (p > 0) todayPrices[sid] = Math.round(p);
        }
      }
      upsertLiveDailyPoints(hk, { [todayDay]: todayPrices });
    };
    updateTodayHist();

    state.liveMarket[hk] = {
      market: newMarket,
      soldByItem: newSold,
      houses: { [hk]: { as_of: finalAsOf, synced_at: syncedAt } },
    };
    bumpVersion("market");
    saveMarketCache();

    if (activeSyncCancelled) {
      banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--warning)]/10 border-[var(--warning)]/40 text-[var(--foreground)]";
      banner.textContent = `Sincronización cancelada (${okBatches} lotes guardados, ${Object.keys(newMarket).length} ítems).`;
    } else if (failedBatches === 0) {
      banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--success)]/10 border-[var(--success)]/40 text-[var(--success)]";
      banner.textContent = `¡Precios actualizados en vivo (${Object.keys(newMarket).length} ítems · AH: ${fmtSyncDateTime(finalAsOf)})${tailIds.length ? " · Completando secundarios…" : "!"}`;
    } else {
      banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--warning)]/10 border-[var(--warning)]/40 text-[var(--foreground)]";
      banner.textContent = `Actualización parcial (${okBatches}/${priInfo.count} lotes · recuperando ${failedBatches} en segundo plano).`;
    }
    if (onUpdated) onUpdated();

    if (!activeSyncCancelled) {
      (async () => {
        let changedInBg = false;
        if (priInfo.failedList.length > 0 && !activeSyncCancelled) {
          const recInfo = await runBatches(priInfo.failedList, 2, null, 600);
          failedBatches = recInfo.failedList.length;
          changedInBg = true;
        }
        if (tailIds.length && !activeSyncCancelled) {
          const beforeCount = Object.keys(newMarket).length;
          const tailInfo = await runBatches(chunkIds(tailIds), 3, null);
          failedBatches += tailInfo.failedList.length;
          if (Object.keys(newMarket).length !== beforeCount) changedInBg = true;
        }
        if (changedInBg || priInfo.failedList.length > 0) {
          const finalSyncAt = new Date().toISOString();
          const tailAsOf = latestAsOf || finalAsOf;
          updateTodayHist();
          state.liveMarket[hk] = {
            market: newMarket,
            soldByItem: newSold,
            houses: { [hk]: { as_of: tailAsOf, synced_at: finalSyncAt } },
          };
          bumpVersion("market");
          saveMarketCache();
          if (changedInBg && onUpdated) onUpdated();
          if (failedBatches === 0 && !activeSyncCancelled) {
            banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--success)]/10 border-[var(--success)]/40 text-[var(--success)]";
            banner.textContent = `¡Precios actualizados en vivo (${Object.keys(newMarket).length} ítems · AH: ${fmtSyncDateTime(tailAsOf)})!`;
          }
        }
        if (!activeSyncCancelled) {
          await backfillMissingDailyHistory(hk, prevLastDay, todayDay, newMarket, banner, onUpdated);
        }
      })();
    }
  } catch (err) {
    banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--warning)]/10 border-[var(--warning)]/40 text-[var(--foreground)]";
    banner.innerHTML = `<b>Aviso de conexión API (${esc(err.message)}):</b> No se pudo conectar con <code>forever-ah.com</code>. Los precios mostrados corresponden al último snapshot guardado.`;
  } finally {
    btn.disabled = false;
    spin.classList.add("hidden");
  }
}
