// Authentic WoW Tooltips, Recipe/Item Profile Modals & Resilient Price History Charts
import {
  PROFS,
  PROF_BY_SLUG,
  HOUSE_LABELS,
  INV_SLOTS,
  BIND_TYPES,
  DMG_SCHOOLS,
  TRIGGERS,
  PRIMARY_STATS,
  RES_STATS,
  RATING_TEXTS,
  CLASS_NAMES,
  CLASS_COLORS,
  REP_RANKS,
} from "./constants.js";
import { state } from "./state.js";
import {
  DATA,
  MADE_BY_RECIPES,
  USED_IN_RECIPES,
  RECIPE_BY_SPELL,
  ensureTooltipsLoaded,
  ensureDailyHistLoaded,
} from "./data-loader.js";
import {
  iconImgHtml,
  esc,
  fmtMoney,
  fmtMoneyPlain,
  fmtCooldown,
  fmtRealBatchTime,
  cdExplainText,
  getItemInfo,
  getRecipeName,
  getRecipeVerBadge,
  getMarketEntry,
  getItemSoldPerDay,
  evalRecipe,
  getRecipeHistMargin,
  skillProb,
  skillColor,
  getPriceEvolutionMeta,
  getMergedDailyHist,
} from "./pricing.js";

const $ = (id) => document.getElementById(id);

function fmtTipStat(statId, val) {
  const name = DATA.stats?.[String(statId)] || `Stat ${statId}`;
  const sign = val < 0 ? `−${Math.abs(val)}` : `+${val}`;
  if (PRIMARY_STATS.has(statId)) return { primary: true, text: `${sign} ${name}` };
  if (RES_STATS[statId]) return { primary: true, text: `${sign} ${RES_STATS[statId]}` };
  const rInfo = DATA.ratings?.[String(statId)];
  if (rInfo && RATING_TEXTS[statId]) {
    const pct = (Math.abs(val) / rInfo.per).toFixed(2).replace(/\.?0+$/, "");
    const txt = val < 0 ? RATING_TEXTS[statId].replace(/^(Improves|Increases)/, "Decreases") : RATING_TEXTS[statId];
    return { primary: false, text: `Equip: ${txt} ${pct}%.`, note: `${sign} rating`, neg: val < 0 };
  }
  if (statId === 12) return { primary: false, text: `Equip: Increased Defense ${sign}.` };
  if (statId === 43) return { primary: false, text: `Equip: Restores ${val} mana per 5 sec.` };
  if (statId === 46) return { primary: false, text: `Equip: Restores ${val} health per 5 sec.` };
  return { primary: false, text: `Equip: ${sign} ${name}.` };
}

function fmtTipMoney(copper) {
  if (!copper) return "";
  const g = Math.floor(copper / 10000);
  const s = Math.floor((copper % 10000) / 100);
  const c = copper % 100;
  return [
    g ? `${g.toLocaleString("es-ES")}<span style="color:#ffd100">g</span>` : "",
    s ? `${s}<span style="color:#cbd5e1">s</span>` : "",
    c ? `${c}<span style="color:#fdba74">c</span>` : "",
  ].filter(Boolean).join(" ");
}

export function renderWowItemTooltip(itemId) {
  const e = DATA.itemTips?.[String(itemId)];
  const info = getItemInfo(itemId);
  const showEnSub = state.lang === "es" && info.enName && info.enName !== info.name;
  if (!e) {
    const loadingHint = !DATA.itemTips ? '<div class="wt-muted" style="font-size:11px;margin-top:2px;">Cargando detalles completos…</div>' : "";
    return `<div class="wow-tip"><div class="wt-name wt-q${info.q}">${esc(info.name)}</div>${showEnSub ? `<div class="wt-muted" style="font-size:11px;">${esc(info.enName)}</div>` : ""}<div class="wt-muted">Item #${itemId}</div>${info.sell ? `<div>Venta NPC: ${fmtTipMoney(info.sell)}</div>` : ""}${loadingHint}</div>`;
  }
  const sub = DATA.subclasses?.[`${e.c}.${e.sc}`] || "";
  const lines = [`<div class="wt-name wt-q${e.q ?? 1}">${esc(info.name)}</div>`];
  if (showEnSub) lines.push(`<div class="wt-muted" style="font-size:11px;margin-bottom:2px;">${esc(e.n || info.enName)}</div>`);
  if (e.il > 1 && (e.inv || e.slots)) lines.push(`<div class="wt-gold">Item Level ${e.il}</div>`);
  if (e.b && BIND_TYPES[e.b]) lines.push(`<div>${BIND_TYPES[e.b]}</div>`);
  if (e.u) lines.push(`<div>Unique</div>`);
  else if (e.un) lines.push(`<div>Unique (${e.un})</div>`);
  if (e.ue) lines.push(`<div>Unique-Equipped</div>`);

  if (e.inv && INV_SLOTS[e.inv] && e.inv !== 18) {
    const right = (e.c === 2 || (e.c === 4 && e.sc > 0 && e.inv !== 16)) ? esc(sub) : "";
    lines.push(`<div class="wt-row"><span>${INV_SLOTS[e.inv]}</span><span>${right}</span></div>`);
  }
  if (e.slots) lines.push(`<div>${e.slots} Slot ${esc(sub || "Bag")}</div>`);

  if (e.dmg && e.spd) {
    const [lo, hi, sch] = e.dmg;
    const schTxt = DMG_SCHOOLS[sch || 0] || "";
    const spdSec = (e.spd / 1000).toFixed(2);
    const dps = (((lo + hi) / 2) / (e.spd / 1000)).toFixed(1);
    lines.push(`<div class="wt-row"><span>${lo} - ${hi} ${schTxt}Damage</span><span>Speed ${spdSec}</span></div>`);
    lines.push(`<div>(${dps} damage per second)</div>`);
  }
  if (e.ammo) lines.push(`<div>Adds ${e.ammo} damage per second</div>`);

  const baseArmor = (e.ar || 0) - (e.bar || 0);
  if (baseArmor > 0) lines.push(`<div>${baseArmor} Armor</div>`);

  const greenEffects = [];
  for (const [sid, sval] of (e.st || [])) {
    const st = fmtTipStat(sid, sval);
    if (st.primary) lines.push(`<div>${esc(st.text)}</div>`);
    else greenEffects.push(`<div class="${st.neg ? "wt-red" : "wt-green"}">${esc(st.text)}${st.note ? ` <span class="wt-muted">(${esc(st.note)})</span>` : ""}</div>`);
  }
  if (e.bar) lines.push(`<div class="wt-green">+${e.bar} Armor</div>`);

  if (e.cls) {
    const clsList = Object.entries(CLASS_NAMES)
      .filter(([cid]) => e.cls & (1 << (Number(cid) - 1)))
      .map(([cid, cname]) => `<span style="color:${CLASS_COLORS[cid]}">${cname}</span>`);
    if (clsList.length) lines.push(`<div>Classes: ${clsList.join(", ")}</div>`);
  }
  if (e.races?.length) lines.push(`<div>Races: ${e.races.map(esc).join(", ")}</div>`);
  if (e.side) lines.push(`<div>${e.side === "a" ? "Alliance Only" : "Horde Only"}</div>`);
  if (e.rl > 1) lines.push(`<div>Requires Level ${e.rl}</div>`);
  if (e.rs && e.rs.length >= 2) {
    const pName = PROFS.find(p => p.id === e.rs[0])?.name || `Profession #${e.rs[0]}`;
    lines.push(`<div>Requires ${pName} (${e.rs[1]})</div>`);
  }
  if (e.rep && e.rep.length >= 3) {
    lines.push(`<div>Requires ${esc(e.rep[2])} - ${REP_RANKS[e.rep[1]] || ""}</div>`);
  }

  lines.push(...greenEffects);
  for (const [trig, , txt] of (e.sp || [])) {
    if (!txt) continue;
    lines.push(`<div class="wt-green">${TRIGGERS[trig] || "Use"}: ${esc(txt)}</div>`);
  }
  if (e.d) lines.push(`<div class="wt-desc">"${esc(e.d)}"</div>`);
  if (e.sell) lines.push(`<div>Sell Price: ${fmtTipMoney(e.sell)}</div>`);
  if (e.new) lines.push(`<div class="wt-new">★ New in WoW Forever</div>`);

  return `<div class="wow-tip">${lines.join("")}</div>`;
}

export function renderWowSpellTooltip(r) {
  const sp = DATA.spellTips?.[String(r.s)];
  const dispName = getRecipeName(r);
  const showEnSub = state.lang === "es" && r.n && r.n !== dispName;
  const castTxt = sp?.ct > 0 ? `${(sp.ct / 1000).toFixed(sp.ct % 1000 ? 1 : 0)} sec cast` : "Instant";
  const mats = (r.r || []).map(([id, q]) => `${getItemInfo(id).name}${q > 1 ? ` (${q})` : ""}`).join(", ");
  return `
    <div class="wow-tip">
      <div class="wt-name wt-q1">${esc(dispName)}</div>
      ${showEnSub ? `<div class="wt-muted" style="font-size:11px;margin-bottom:2px;">${esc(sp?.n || r.n)}</div>` : ""}
      <div class="wt-row wt-muted"><span>${PROF_BY_SLUG[r.prof]?.es || PROF_BY_SLUG[r.prof]?.name || ""}</span><span>${castTxt}</span></div>
      ${sp?.rq ? `<div>${esc(sp.rq)}</div>` : ""}
      ${sp?.d ? `<div class="wt-desc" style="margin-top:6px;">${esc(sp.d)}</div>` : ""}
      <div class="wt-muted" style="margin-top:6px;">Requires: <span style="color:#f8fafc">${esc(mats)}</span></div>
      ${r.isNew ? `<div class="wt-new">★ New in WoW Forever</div>` : ""}
    </div>
  `;
}

// =========================================================================
// Hover Floating Tooltip (Fine pointer desktop only, clamped below header)
// =========================================================================
let hoverTipKey = "";
let hoverTipEl = null;

export function hideHoverTip() {
  hoverTipKey = "";
  if (hoverTipEl) hoverTipEl.classList.add("hidden");
}

function positionHoverTip(ev) {
  if (!hoverTipEl) return;
  const pad = 14;
  const w = hoverTipEl.offsetWidth || 320;
  const h = hoverTipEl.offsetHeight || 160;
  const hdr = document.querySelector(".app-header");
  const minTop = hdr ? Math.max(8, hdr.getBoundingClientRect().bottom + 8) : 8;
  let left = ev.clientX + pad;
  let top = ev.clientY + pad;
  if (left + w > window.innerWidth - 8) left = Math.max(8, ev.clientX - w - pad);
  if (top + h > window.innerHeight - 8) top = Math.max(minTop, ev.clientY - h - pad);
  if (top < minTop) top = minTop;
  hoverTipEl.style.left = left + "px";
  hoverTipEl.style.top = top + "px";
}

export function initHoverTooltips() {
  hoverTipEl = $("hover-wow-tip");
  if (!hoverTipEl) return;
  const isFinePointer = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!isFinePointer) return;

  document.addEventListener("mouseover", ev => {
    const target = ev.target?.closest?.("[data-tip-item], [data-tip-spell]");
    if (!target) { hideHoverTip(); return; }
    const itemId = target.dataset.tipItem ? Number(target.dataset.tipItem) : null;
    const spellId = target.dataset.tipSpell ? Number(target.dataset.tipSpell) : null;
    const key = itemId ? `i:${itemId}` : `s:${spellId}`;
    if (key !== hoverTipKey) {
      hoverTipKey = key;
      const renderTip = () => {
        if (hoverTipKey !== key) return;
        if (itemId) hoverTipEl.innerHTML = renderWowItemTooltip(itemId);
        else {
          const rec = RECIPE_BY_SPELL.get(spellId);
          hoverTipEl.innerHTML = rec ? renderWowSpellTooltip(rec) : "";
        }
      };
      renderTip();
      if (!DATA.itemTips) {
        ensureTooltipsLoaded().then(ok => {
          if (ok && hoverTipKey === key) {
            renderTip();
            positionHoverTip(ev);
          }
        });
      }
    }
    hoverTipEl.classList.remove("hidden");
    positionHoverTip(ev);
  });

  document.addEventListener("mousemove", ev => {
    if (hoverTipEl && !hoverTipEl.classList.contains("hidden")) positionHoverTip(ev);
  });
  document.addEventListener("mouseout", ev => {
    if (!ev.relatedTarget || !ev.relatedTarget.closest?.("[data-tip-item], [data-tip-spell]")) hideHoverTip();
  });
  window.addEventListener("scroll", hideHoverTip, { passive: true });
  document.addEventListener("click", hideHoverTip, true);
}

// =========================================================================
// Price History Engine (Instant local fallback + 8s timeout live fetch)
// =========================================================================
const historyCache = new Map();
const historyRenderSeqMap = new Map();
let selectedHistoryRange = "7d";

function buildLocalDailyPoints(itemId, hk = state.house) {
  const merged = getMergedDailyHist(hk);
  const arr = merged.p?.[String(itemId)];
  if (!Array.isArray(arr) || !Array.isArray(merged.days) || arr.length < 2) return [];
  const pts = [];
  for (let i = 0; i < merged.days.length && i < arr.length; i++) {
    const val = arr[i];
    if (val > 0) {
      pts.push({
        ts: `${merged.days[i]}T12:00:00Z`,
        min: val,
        p10: val,
        med: val,
        qty: null,
      });
    }
  }
  return pts;
}

async function fetchItemHistory(itemId, range = "7d") {
  const hk = state.house;
  const key = `${hk}:${itemId}:${range}`;
  if (historyCache.has(key)) return historyCache.get(key);

  const url = range === "30d"
    ? `https://forever-ah.com/v1/houses/${hk}/items/${itemId}/history?from=2025-01-01T00:00:00Z&resolution=day`
    : `https://forever-ah.com/v1/houses/${hk}/items/${itemId}/history`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const json = await r.json();
  const data = {
    houseKey: hk,
    itemId: Number(itemId),
    range,
    resolution: json.resolution || (range === "30d" ? "day" : "hour"),
    points: (json.points || []).map(p => ({
      ts: p.ts,
      min: p.min_unit ?? null,
      p10: p.p10_unit ?? null,
      med: p.median_unit ?? null,
      qty: p.quantity ?? 0,
    })),
  };
  if (!Array.isArray(data.points)) throw new Error("Sin serie histórica");
  historyCache.set(key, data);
  return data;
}

function fmtHistTs(ts, range) {
  try {
    const d = new Date(ts);
    return range === "30d"
      ? d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" })
      : d.toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch { return ts || ""; }
}

function renderHistorySvg(chartWrap, points, histVal, range, noteBanner = "", compact = false) {
  if (!chartWrap) return null;
  const valid = (points || []).filter(p => p.min != null || p.p10 != null || p.med != null);
  if (valid.length < 2) {
    chartWrap.innerHTML = `<div class="text-xs text-[var(--muted-foreground)] py-3 text-center">No hay suficientes puntos históricos registrados para dibujar la gráfica en este tramo (${valid.length} ptos).</div>`;
    return null;
  }

  const minSeries = valid.map(p => p.min ?? p.p10 ?? p.med).filter(v => v != null);
  const periodMin = Math.min(...minSeries);
  const periodMax = Math.max(...minSeries);
  const sortedMins = [...minSeries].sort((a, b) => a - b);
  const q25 = sortedMins[Math.floor(sortedMins.length * 0.25)];
  const med7d = sortedMins[Math.floor(sortedMins.length * 0.5)];
  const q75 = sortedMins[Math.floor(sortedMins.length * 0.75)];
  const iqrPct = med7d > 0 ? ((q75 - q25) / med7d) * 100 : 0;
  const spikeCount = med7d > 0 ? minSeries.filter(v => v > med7d * 1.4).length : 0;

  let eveVsMornPct = null;
  if (range === "7d") {
    const eve = valid.filter(p => { const h = (new Date(p.ts).getUTCHours() + 1) % 24; return h >= 19 && h <= 23; }).map(p => p.min ?? p.p10).filter(v => v > 0).sort((a, b) => a - b);
    const morn = valid.filter(p => { const h = (new Date(p.ts).getUTCHours() + 1) % 24; return h >= 4 && h <= 11; }).map(p => p.min ?? p.p10).filter(v => v > 0).sort((a, b) => a - b);
    if (eve.length >= 4 && morn.length >= 4) {
      const eMed = eve[Math.floor(eve.length / 2)];
      const mMed = morn[Math.floor(morn.length / 2)];
      if (mMed > 0) eveVsMornPct = Math.round(((eMed - mMed) / mMed) * 100);
    }
  }

  const p90Min = sortedMins[Math.min(sortedMins.length - 1, Math.floor(sortedMins.length * 0.9))] || 1;
  const sortedMeds = [...valid.map(p => p.med).filter(v => v != null)].sort((a, b) => a - b);
  const p90Med = sortedMeds.length ? sortedMeds[Math.min(sortedMeds.length - 1, Math.floor(sortedMeds.length * 0.9))] : p90Min;
  const medCap = Math.max(p90Med * 1.35, p90Min * 3, (histVal && histVal > 0 ? histVal * 2.5 : 0), 1);

  const clippedMeds = valid.map(p => p.med != null ? Math.min(p.med, medCap) : null).filter(v => v != null);
  const allLow = [...minSeries, ...(histVal > 0 && histVal <= medCap * 1.2 ? [histVal] : [])];
  const allHigh = [...minSeries, ...clippedMeds, ...(histVal > 0 && histVal <= medCap * 1.2 ? [histVal] : [])];
  let yMin = Math.min(...allLow) * 0.9;
  let yMax = Math.max(...allHigh) * 1.08;
  if (yMax <= yMin) { yMax = yMin + 10; yMin = Math.max(0, yMin - 5); }

  const W = 560, H = 152, PL = 62, PR = 12, PT = 12, PB = 22;
  const PW = W - PL - PR, PH = H - PT - PB;
  const xOf = (i) => PL + (i / (valid.length - 1)) * PW;
  const yOf = (v) => PT + PH - ((v - yMin) / (yMax - yMin)) * PH;

  const buildLine = (getter) => {
    let d = "";
    let open = false;
    valid.forEach((p, i) => {
      const val = getter(p);
      if (val == null) { open = false; return; }
      const x = xOf(i).toFixed(1), y = yOf(val).toFixed(1);
      d += open ? ` L${x},${y}` : ` M${x},${y}`;
      open = true;
    });
    return d.trim();
  };

  const minPath = buildLine(p => p.min ?? p.p10);
  const medPath = buildLine(p => p.med != null ? Math.min(p.med, medCap) : null);
  const firstMinIdx = valid.findIndex(p => (p.min ?? p.p10) != null);
  let lastMinIdx = -1;
  for (let i = valid.length - 1; i >= 0; i--) { if ((valid[i].min ?? valid[i].p10) != null) { lastMinIdx = i; break; } }
  const areaPath = (minPath && firstMinIdx >= 0 && lastMinIdx > firstMinIdx)
    ? `${minPath} L${xOf(lastMinIdx).toFixed(1)},${(PT + PH).toFixed(1)} L${xOf(firstMinIdx).toFixed(1)},${(PT + PH).toFixed(1)} Z`
    : "";

  const clampY = (v) => Math.max(yMin, Math.min(yMax, v));
  const yTopBand = yOf(clampY(q75));
  const yBotBand = yOf(clampY(q25));
  const bandRect = (yBotBand > yTopBand)
    ? `<rect x="${PL}" y="${yTopBand.toFixed(1)}" width="${PW}" height="${(yBotBand - yTopBand).toFixed(1)}" fill="var(--success, #4eb87d)" fill-opacity="0.11" />`
    : "";

  const yTicks = [yMin, (yMin + yMax) / 2, yMax];
  const gridSvg = yTicks.map(v => {
    const y = yOf(v).toFixed(1);
    return `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" />` +
      `<text x="${PL - 6}" y="${Number(y) + 3}" text-anchor="end" fill="currentColor" fill-opacity="0.6" font-size="9.5" font-family="monospace">${esc(fmtMoneyPlain(Math.round(v)))}</text>`;
  }).join("");

  let histLineSvg = "";
  if (histVal > 0 && histVal >= yMin * 0.9 && histVal <= yMax * 1.05) {
    const hy = yOf(histVal).toFixed(1);
    histLineSvg = `<line x1="${PL}" y1="${hy}" x2="${W - PR}" y2="${hy}" stroke="var(--success, #4eb87d)" stroke-opacity="0.7" stroke-dasharray="4 3" />` +
      `<text x="${W - PR - 2}" y="${Number(hy) - 3}" text-anchor="end" fill="var(--success, #4eb87d)" font-size="9" font-weight="600">Hist. ${esc(fmtMoneyPlain(histVal))}</text>`;
  }

  const xIdxs = [0, Math.floor((valid.length - 1) / 2), valid.length - 1];
  const xLabelsSvg = xIdxs.map((idx, k) => {
    const anchor = k === 0 ? "start" : (k === 2 ? "end" : "middle");
    return `<text x="${xOf(idx).toFixed(1)}" y="${H - 5}" text-anchor="${anchor}" fill="currentColor" fill-opacity="0.55" font-size="9.5">${esc(fmtHistTs(valid[idx].ts, range))}</text>`;
  }).join("");

  const latest = valid[valid.length - 1];
  const formatReadout = (pt) =>
    `<span><b>${esc(fmtHistTs(pt.ts, range))}</b></span> · ` +
    `<span style="color:var(--secondary, #FFD787)">${pt.qty == null ? "P10" : "Mín"}: <b>${pt.min != null ? esc(fmtMoneyPlain(pt.min)) : "—"}</b></span>` +
    (pt.qty != null ? ` · <span>P10: <b>${pt.p10 != null ? esc(fmtMoneyPlain(pt.p10)) : "—"}</b></span> · <span style="color:var(--primary, #FF6928)">Med: <b>${pt.med != null ? esc(fmtMoneyPlain(pt.med)) : "—"}</b></span> · <span>Stock: <b>${(pt.qty || 0).toLocaleString("es-ES")}</b></span>` : "");

  const legendHtml = compact ? "" : `
      <div class="flex items-center gap-3 text-[var(--muted-foreground)] shrink-0 flex-wrap">
        <span class="flex items-center gap-1"><span class="inline-block w-3 h-2 rounded-sm bg-[var(--success)]/25 border border-[var(--success)]/50"></span>P25–P75</span>
        <span class="flex items-center gap-1"><span class="inline-block w-3 h-0.5 bg-[var(--secondary)]"></span>${latest.qty == null ? "P10" : "Mín"}</span>
        ${histVal > 0 ? '<span class="flex items-center gap-1"><span class="inline-block w-3 h-0.5 border-t border-dashed border-[var(--success)]"></span>Hist.</span>' : ""}
      </div>`;
  chartWrap.innerHTML = `
    ${noteBanner ? `<div class="mb-2 px-2 py-1 rounded bg-[var(--warning)]/10 border border-[var(--warning)]/30 text-[11px] text-[var(--muted-foreground)]">${esc(noteBanner)}</div>` : ""}
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1">
      <div data-hist-readout class="text-[var(--foreground)]">${formatReadout(latest)}</div>
      ${legendHtml}
    </div>
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-36 select-none overflow-visible text-[var(--foreground)] cursor-crosshair">
      ${gridSvg}
      ${bandRect}
      ${areaPath ? `<path d="${areaPath}" fill="var(--secondary, #FFD787)" fill-opacity="0.11" />` : ""}
      ${histLineSvg}
      ${latest.qty != null && medPath ? `<path d="${medPath}" fill="none" stroke="var(--primary, #FF6928)" stroke-width="1.4" stroke-dasharray="3 3" stroke-opacity="0.88" />` : ""}
      ${minPath ? `<path d="${minPath}" fill="none" stroke="var(--secondary, #FFD787)" stroke-width="2" stroke-linejoin="round" />` : ""}
      ${xLabelsSvg}
      <line data-hover-line x1="0" y1="${PT}" x2="0" y2="${PT + PH}" stroke="currentColor" stroke-opacity="0.4" stroke-dasharray="2 2" class="hidden" />
      <circle data-hover-dot cx="0" cy="0" r="3.5" fill="var(--primary, #FF6928)" stroke="#FDF5EB" stroke-width="1.2" class="hidden" />
      <rect data-hover-pad x="${PL}" y="${PT}" width="${PW}" height="${PH}" fill="transparent" />
    </svg>
  `;

  const svg = chartWrap.querySelector("svg");
  const padRect = chartWrap.querySelector("[data-hover-pad]");
  const hLine = chartWrap.querySelector("[data-hover-line]");
  const hDot = chartWrap.querySelector("[data-hover-dot]");
  const readout = chartWrap.querySelector("[data-hist-readout]");

  const handlePoint = (clientX) => {
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((clientX - rect.left) / rect.width) * W;
    const frac = Math.max(0, Math.min(1, (svgX - PL) / PW));
    const idx = Math.round(frac * (valid.length - 1));
    const pt = valid[idx];
    if (!pt) return;
    const cx = xOf(idx).toFixed(1);
    const yVal = pt.min ?? pt.p10 ?? pt.med;
    hLine?.setAttribute("x1", cx);
    hLine?.setAttribute("x2", cx);
    hLine?.classList.remove("hidden");
    if (yVal != null && hDot) {
      hDot.setAttribute("cx", cx);
      hDot.setAttribute("cy", yOf(Math.min(yVal, medCap)).toFixed(1));
      hDot.classList.remove("hidden");
    }
    if (readout) readout.innerHTML = formatReadout(pt);
  };

  padRect?.addEventListener("mousemove", e => handlePoint(e.clientX));
  padRect?.addEventListener("touchmove", e => { if (e.touches[0]) handlePoint(e.touches[0].clientX); }, { passive: true });
  padRect?.addEventListener("mouseleave", () => {
    hLine?.classList.add("hidden");
    hDot?.classList.add("hidden");
    if (readout) readout.innerHTML = formatReadout(latest);
  });

  return { med7d, q25, q75, iqrPct, spikeCount, periodMin, periodMax, pointCount: valid.length, eveVsMornPct };
}

export function mountPriceHistory(containerId, itemId, opts = {}) {
  const compact = Boolean(opts?.compact);
  const slot = $(containerId);
  if (!slot || !itemId) return;
  const reqToken = (historyRenderSeqMap.get(containerId) || 0) + 1;
  historyRenderSeqMap.set(containerId, reqToken);
  const evo = getPriceEvolutionMeta(itemId);
  const info = getItemInfo(itemId);

  const fmtPctBadge = (v, invertGood = false) => {
    if (v == null || Number.isNaN(v)) return '<span class="text-[var(--muted-foreground)]">—</span>';
    const r = Math.round(v * 10) / 10;
    const cls = r === 0 ? "text-[var(--muted-foreground)]"
      : (r > 0 ? (invertGood ? "text-[var(--success)]" : "text-[var(--warning)]") : (invertGood ? "text-[var(--error)]" : "text-[var(--link)]"));
    return `<span class="font-mono tabular font-semibold ${cls}">${r > 0 ? "+" : ""}${r}%</span>`;
  };

  const statsGridHtml = compact
    ? `
      <div class="grid grid-cols-2 gap-2">
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[10.5px] text-[var(--muted-foreground)]">Histórico vs Actual</div>
          <div class="font-bold mt-0.5">${evo.histVal > 0 ? fmtMoney(evo.histVal) : "—"} <span class="text-[11px] font-normal">${fmtPctBadge(evo.vsHistPct)}</span></div>
        </div>
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[10.5px] text-[var(--muted-foreground)]">Volatilidad</div>
          <div data-hist-vol class="mt-0.5"><span class="px-1.5 py-0.5 rounded ${evo.vol.cls} font-semibold whitespace-nowrap">${evo.vol.level}</span></div>
          <div data-hist-spread class="text-[10.5px] text-[var(--muted-foreground)] mt-0.5 hidden"></div>
        </div>
      </div>`
    : `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[11px] text-[var(--muted-foreground)]">Histórico vs Actual</div>
          <div class="font-bold mt-0.5">${evo.histVal > 0 ? fmtMoney(evo.histVal) : "—"}</div>
          <div class="text-[11px] mt-0.5">Actual: ${fmtPctBadge(evo.vsHistPct)}</div>
        </div>
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[11px] text-[var(--muted-foreground)]">Cambio 24h</div>
          <div class="font-bold mt-0.5">Mín ${fmtPctBadge(evo.minChg24)}</div>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Med ${fmtPctBadge(evo.medChg24)}</div>
        </div>
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[11px] text-[var(--muted-foreground)]">Tendencia (${evo.daysSeen != null ? `${evo.daysSeen}d` : "—"})</div>
          <div class="font-bold mt-0.5">${fmtPctBadge(evo.trendPct)}</div>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Market: ${evo.marketVal > 0 ? fmtMoneyPlain(evo.marketVal) : "—"}</div>
        </div>
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
          <div class="text-[11px] text-[var(--muted-foreground)]">Volatilidad</div>
          <div data-hist-vol class="mt-0.5"><span class="px-1.5 py-0.5 rounded ${evo.vol.cls} font-semibold whitespace-nowrap">${evo.vol.level}</span></div>
          <div data-hist-spread class="text-[11px] text-[var(--muted-foreground)] mt-0.5">${evo.spreadPct != null ? `Spread med: +${Math.round(evo.spreadPct)}%` : "Snapshot AH"}</div>
        </div>
      </div>`;

  slot.innerHTML = `
    <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-bold text-[var(--foreground)]">${compact ? "Evolución AH" : "Evolución de precio en subasta"}</span>
          ${compact ? "" : `<span class="text-[11px] text-[var(--muted-foreground)]">${esc(info.name)}</span>`}
          ${!compact && evo.signal ? `<span class="text-[11px] px-1.5 py-0.5 rounded ${evo.signal.badgeCls} font-semibold">${evo.signal.label}</span>` : ""}
        </div>
        <div class="flex items-center gap-1 text-[11px]">
          <button data-hrange="7d" class="px-2 py-0.5 rounded border cursor-pointer ${selectedHistoryRange === "7d" ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]"}">7d</button>
          <button data-hrange="30d" class="px-2 py-0.5 rounded border cursor-pointer ${selectedHistoryRange === "30d" ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]"}">30d+</button>
        </div>
      </div>

      ${statsGridHtml}

      <div data-hist-chart class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2">
        <div class="text-xs text-[var(--muted-foreground)] py-3 text-center">Cargando gráfica histórica…</div>
      </div>

      <div data-hist-footer class="text-[11px] text-[var(--muted-foreground)] flex flex-wrap justify-between gap-2">
        <span>${evo.signal ? esc(evo.signal.note) : "Sin suficientes datos históricos en la casa de subastas actual."}</span>
      </div>
    </div>
  `;

  slot.querySelectorAll("button[data-hrange]").forEach(btn => {
    btn.onclick = () => {
      selectedHistoryRange = btn.dataset.hrange;
      mountPriceHistory(containerId, itemId, opts);
    };
  });

  const chartEl = slot.querySelector("[data-hist-chart]");
  const volEl = slot.querySelector("[data-hist-vol]");
  const spreadEl = slot.querySelector("[data-hist-spread]");
  const footerEl = slot.querySelector("[data-hist-footer]");
  if (!chartEl) return;

  const applyStats = (stats) => {
    if (!stats || !volEl || !spreadEl || !footerEl) return;
    const vCls = stats.iqrPct >= 35 ? "badge-orange" : (stats.iqrPct >= 15 ? "badge-yellow" : "badge-green");
    const vLbl = stats.iqrPct >= 35 ? "Alta" : (stats.iqrPct >= 15 ? "Media" : "Estable");
    volEl.innerHTML = compact
      ? `<span class="px-1.5 py-0.5 rounded ${vCls} font-semibold whitespace-nowrap">${vLbl} (${stats.iqrPct.toFixed(0)}%)</span>`
      : `<span class="px-1.5 py-0.5 rounded ${vCls} font-semibold whitespace-nowrap">${vLbl} (IQR ${stats.iqrPct.toFixed(0)}%)</span>` +
        ` <span class="text-[11px] text-[var(--muted-foreground)]">· Picos: ${stats.spikeCount}/${stats.pointCount}${selectedHistoryRange === "30d" ? "d" : "h"}</span>`;
    spreadEl.textContent = `Banda normal: ${fmtMoneyPlain(stats.q25)} – ${fmtMoneyPlain(stats.q75)}`;
    footerEl.innerHTML = compact
      ? `<span class="font-mono tabular">Med: ${fmtMoneyPlain(stats.med7d)} · Rango: ${fmtMoneyPlain(stats.periodMin)}–${fmtMoneyPlain(stats.periodMax)}</span>`
      : `<span>${evo.signal ? esc(evo.signal.note) : ""}</span><span class="font-mono tabular">Mediana: ${fmtMoneyPlain(stats.med7d)} · Rango: ${fmtMoneyPlain(stats.periodMin)}–${fmtMoneyPlain(stats.periodMax)}${stats.eveVsMornPct != null ? ` · Noche vs Mañana: ${stats.eveVsMornPct > 0 ? "+" : ""}${stats.eveVsMornPct}%` : ""}</span>`;
  };

  // Show local daily history immediately (never leave the user staring at a spinner!)
  const renderLocalFallback = (noteMsg = "") => {
    if (historyRenderSeqMap.get(containerId) !== reqToken) return false;
    const localPts = buildLocalDailyPoints(itemId, state.house);
    if (localPts.length >= 2) {
      applyStats(renderHistorySvg(chartEl, localPts, evo.histVal, "30d", noteMsg, compact));
      return true;
    }
    return false;
  };

  const hadImmediateLocal = renderLocalFallback("");
  if (!hadImmediateLocal) {
    ensureDailyHistLoaded().then(ok => {
      if (ok && historyRenderSeqMap.get(containerId) === reqToken) {
        renderLocalFallback("");
      }
    });
  }

  const cacheKey = `${state.house}:${itemId}:${selectedHistoryRange}`;
  if (historyCache.has(cacheKey)) {
    applyStats(renderHistorySvg(chartEl, historyCache.get(cacheKey).points, evo.histVal, selectedHistoryRange, "", compact));
    return;
  }

  if (selectedHistoryRange === "30d" && hadImmediateLocal) {
    // Still attempt live 30d silently to enrich, but never show error banner if unavailable
    fetchItemHistory(itemId, "30d").then(data => {
      if (historyRenderSeqMap.get(containerId) !== reqToken) return;
      if (data.points.length >= 2) applyStats(renderHistorySvg(chartEl, data.points, evo.histVal, "30d", "", compact));
    }).catch(() => {});
    return;
  }

  fetchItemHistory(itemId, selectedHistoryRange).then(data => {
    if (historyRenderSeqMap.get(containerId) !== reqToken) return;
    if (data.points.length >= 2) {
      applyStats(renderHistorySvg(chartEl, data.points, evo.histVal, selectedHistoryRange, "", compact));
    } else if (!renderLocalFallback("Sin puntos horarios suficientes · Mostrando histórico diario local.")) {
      chartEl.innerHTML = `<div class="text-[11px] text-[var(--muted-foreground)] py-3 text-center">Sin suficientes datos históricos en la API de Forever AH para este ítem.</div>`;
    }
  }).catch(() => {
    if (historyRenderSeqMap.get(containerId) !== reqToken) return;
    ensureDailyHistLoaded().then(() => {
      if (historyRenderSeqMap.get(containerId) !== reqToken) return;
      const shown = renderLocalFallback("Histórico horario 7d no disponible ahora en Forever AH · Mostrando histórico diario local.");
      if (!shown) {
        chartEl.innerHTML = `<div class="text-[11px] text-[var(--muted-foreground)] py-3 text-center">Histórico no disponible en este momento (error de red o límite en forever-ah.com). Mostrando datos del último snapshot.</div>`;
      }
    });
  });
}

// =========================================================================
// ITEM & RECIPE PROFILE MODALS
// =========================================================================
export function closeModal() {
  $("recipe-modal")?.classList.add("hidden");
}

export function openItemModal(itemId) {
  hideHoverTip();
  const info = getItemInfo(itemId);
  const m = getMarketEntry(itemId);
  const sold = getItemSoldPerDay(itemId);
  const vBuy = (info.vendorSold && info.buy > 0) ? Math.round(info.buy / info.bqty) : null;
  const madeBy = MADE_BY_RECIPES.get(itemId) || [];
  const usedIn = USED_IN_RECIPES.get(itemId) || [];
  const showEnSub = state.lang === "es" && info.enName && info.enName !== info.name;

  $("modal-header").innerHTML = `
    ${iconImgHtml(info.ic, 44)}
    <div>
      <h3 id="modal-title" class="text-base font-bold q-${info.q}">${esc(info.name)}</h3>
      <p class="text-xs text-[var(--muted-foreground)]">${showEnSub ? `${esc(info.enName)} · ` : ""}Perfil del ítem #${itemId} · ${esc(HOUSE_LABELS[state.house]?.label || "")}</p>
    </div>
  `;

  $("modal-body").innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 flex justify-center md:justify-start" id="item-tip-slot">
        ${renderWowItemTooltip(itemId)}
      </div>
      <div class="md:col-span-7 space-y-2.5">
        <div class="grid grid-cols-2 gap-2">
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">AH Mínimo / P10</div>
            <div class="text-sm font-bold mt-0.5">${m ? fmtMoney(m[0]) : "—"} <span class="text-xs font-normal text-[var(--muted-foreground)]">/ ${m ? fmtMoney(m[1]) : "—"}</span></div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">AH Mediana</div>
            <div class="text-sm font-bold mt-0.5">${m ? fmtMoney(m[2]) : "—"}</div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">Stock y Rotación est.</div>
            <div class="text-sm font-bold mt-0.5 font-mono tabular">${m ? (m[3] || 0).toLocaleString("es-ES") : 0} uds · ${sold.toFixed(1)}/d</div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">Vendedor NPC</div>
            <div class="text-sm font-bold mt-0.5">${vBuy !== null ? `Compra ${fmtMoney(vBuy)}` : "—"} ${info.sell ? `· Venta ${fmtMoney(info.sell)}` : ""}</div>
          </div>
        </div>

        <div id="item-history-slot"></div>

        ${madeBy.length ? `
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5 space-y-1.5">
            <div class="font-bold">Se fabrica con (${madeBy.length}):</div>
            <div class="flex flex-wrap gap-1.5">
              ${madeBy.map(r => `<button data-jump-recipe="${r.s}" class="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer">${iconImgHtml(r.ic, 16)}<span>${esc(getRecipeName(r))} (${esc(PROF_BY_SLUG[r.prof]?.es || PROF_BY_SLUG[r.prof]?.name || "")}, Req ${r.req})</span></button>`).join("")}
            </div>
          </div>
        ` : ""}

        ${usedIn.length ? `
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5 space-y-1.5">
            <div class="font-bold">Usado como material en (${usedIn.length} recetas 1–300):</div>
            <div class="max-h-40 overflow-y-auto flex flex-wrap gap-1.5">
              ${usedIn.slice(0, 30).map(r => `<button data-jump-recipe="${r.s}" class="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer">${iconImgHtml(r.ic, 16)}<span>${esc(getRecipeName(r))} (${r.req})</span></button>`).join("")}
              ${usedIn.length > 30 ? `<span class="text-[var(--muted-foreground)] self-center">+${usedIn.length - 30} más…</span>` : ""}
            </div>
          </div>
        ` : ""}
      </div>
    </div>
  `;

  $("modal-body").querySelectorAll("button[data-jump-recipe]").forEach(b => {
    b.onclick = () => openRecipeModal(Number(b.dataset.jumpRecipe));
  });
  $("recipe-modal").classList.remove("hidden");
  mountPriceHistory("item-history-slot", itemId);
  if (!DATA.itemTips) {
    ensureTooltipsLoaded().then(ok => {
      const slot = $("item-tip-slot");
      if (ok && slot && !$("recipe-modal").classList.contains("hidden")) {
        slot.innerHTML = renderWowItemTooltip(itemId);
      }
    });
  }
}

export function openRecipeModal(spellId, ctx = {}) {
  hideHoverTip();
  const r = RECIPE_BY_SPELL.get(spellId);
  if (!r) return;
  const useTab = ctx.sourceTab || state.tab;
  const vendorMats = ctx.vendorMats ?? (useTab === "profit" ? state.profit.vendorMats : state.route.vendorMats);
  const ahCut = ctx.ahCut ?? (useTab === "profit" ? state.profit.ahCut : true);
  const fromCheapLevel = Boolean(ctx.fromCheapLevel ?? (useTab === "route" && state.route.algo === "cheap_level"));

  const ev = evalRecipe(r, { vendorMats, ahCut, sellMode: "ah" });
  const pMeta = PROF_BY_SLUG[r.prof];
  const dispName = getRecipeName(r);
  const showEnSub = state.lang === "es" && r.n && r.n !== dispName;

  $("modal-header").innerHTML = `
    ${iconImgHtml(r.ic, 44)}
    <div>
      <h3 id="modal-title" class="text-base font-bold q-${r.q}">${esc(dispName)} ${getRecipeVerBadge(r)}</h3>
      <p class="text-xs text-[var(--muted-foreground)]">${showEnSub ? `${esc(r.n)} · ` : ""}${esc(pMeta?.es || pMeta?.name || "")} · Spell #${r.s} · Req ${r.req}${r.reqInf ? " (inferido)" : ""}</p>
    </div>
  `;

  const learn = ev.learn;
  const hm = getRecipeHistMargin(r.s, state.house, vendorMats, ahCut);
  const isModalSafeMargin = Boolean(hm && hm.totalDays >= 14 && hm.posDays === hm.totalDays && hm.worstProfit > 0);
  const breakEven = (learn.cost && ev.profit && ev.profit > 0) ? Math.ceil(learn.cost / ev.profit) : null;
  const supplyDays = (ev.soldPerDay > 0 && ev.outStock > 0) ? (ev.outStock / ev.soldPerDay).toFixed(1) : null;

  const maxS = Math.min(315, (r.g || r.req) - 1);
  const probCells = [];
  for (let x = r.req; x <= maxS; x++) {
    const p = skillProb(r, x);
    const col = skillColor(r, x);
    probCells.push(`<span class="px-1.5 py-0.5 rounded badge-${col} font-mono tabular">${x}: <b>${Math.round(p * 100)}%</b></span>`);
  }

  const patternTipId = learn.itemId || null;
  const initialHistId = (r.make && r.make[0]) ? r.make[0] : patternTipId;
  const getMainTipHtml = () => (r.make && r.make[0]) ? renderWowItemTooltip(r.make[0]) : renderWowSpellTooltip(r);

  $("modal-body").innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-[var(--foreground)]">Perfil tal como sale en el juego</span>
          ${patternTipId ? `
            <div class="flex gap-1">
              <button id="tip-tab-out" class="px-2 py-0.5 rounded preset-chip-active cursor-pointer">Objeto</button>
              <button id="tip-tab-pat" class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] cursor-pointer">Receta</button>
            </div>
          ` : ""}
        </div>
        <div id="modal-wow-tip-slot">${getMainTipHtml()}</div>
      </div>

      <div class="md:col-span-7 space-y-2.5">
        <div class="grid grid-cols-2 gap-2">
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">Coste Materiales</div>
            <div class="text-sm font-bold mt-0.5">${fmtMoney(ev.matCost)}</div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">Venta Neta (${esc(ev.revSource)}${ahCut ? " · -5%" : " · 0%"})</div>
            <div class="text-sm font-bold mt-0.5">${ev.completeOut ? fmtMoney(ev.rev) : "—"}</div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">${ev.profit !== null && ev.profit < 0 ? "Pérdida / Crafteo" : "Beneficio / Crafteo"}</div>
            <div class="text-sm font-bold mt-0.5">${fmtMoney(ev.profit, true)}</div>
          </div>
          <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2.5">
            <div class="text-[var(--muted-foreground)]">Liquidez AH</div>
            <div class="text-sm font-bold mt-0.5 font-mono tabular">${ev.soldPerDay > 0 ? `${ev.soldPerDay.toFixed(1)}/día` : "0/día"}</div>
            <div class="text-xs text-[var(--muted-foreground)]">Stock: ${ev.outStock.toLocaleString("es-ES")}${supplyDays ? ` (${supplyDays}d)` : ""}</div>
          </div>
        </div>

        ${fromCheapLevel && ev.revSource === "ah" ? `
          <div class="px-3 py-2 rounded-lg bg-[var(--content)] border border-[var(--border)] text-[11px] text-[var(--muted-foreground)]">
            ℹ️ En la <b>Guía de Subida (Menor coste)</b> la recuperación en Subasta se valora al <b>50% conservador</b> (mínimo NPC) para no inflar ahorros. Aquí ves el precio completo actual de AH.
          </div>
        ` : ""}

        <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 space-y-1.5">
          <div class="font-bold">Cómo se aprende y coste</div>
          <div>Origen: <b>${esc(learn.label)}</b> · Coste receta: ${learn.cost ? fmtMoney(learn.cost) : "Gratis / Sin stock AH"}
            ${breakEven ? ` · <span class="text-[var(--success)]">Amortizas la receta en <b>${breakEven}</b> crafteos</span>` : ""}
          </div>
          ${r.cd > 0 ? `<div><span class="px-1.5 py-0.5 rounded badge-cd font-semibold mr-1">⏳ Cooldown ${fmtCooldown(r.cd)}</span>${esc(cdExplainText(r))}</div>` : ""}
          ${hm ? `<div>${isModalSafeMargin ? '<span class="px-1.5 py-0.5 rounded badge-safe font-medium mr-1">🔒 Margen seguro</span>' : "Histórico diario de margen: "}<b>${hm.posDays}/${hm.totalDays} días</b> &gt; 0 · Peor día: ${fmtMoney(hm.worstProfit, true)} <span class="text-[var(--muted-foreground)]">${hm.firstDay ? `(${hm.firstDay} → ${hm.lastDay}, P10)` : "(P10, 5% AH)"}</span></div>` : ""}
          <div class="text-[var(--muted-foreground)]">
            Rangos: <span class="diff-orange font-semibold">Naranja ${r.req}–${(r.y || r.req) - 1} (100%)</span> ·
            <span class="diff-yellow font-semibold">Amarillo ${r.y}–${(r.gr || r.y) - 1}</span> ·
            <span class="diff-green font-semibold">Verde ${r.gr}–${(r.g || r.gr) - 1}</span> ·
            <span class="diff-grey font-semibold">Gris ${r.g}+ (0%)</span>
          </div>
        </div>
      </div>
    </div>

    ${initialHistId ? '<div id="recipe-history-slot"></div>' : ""}

    <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 space-y-2">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <span class="font-bold">Simulador de Lote (clic en cualquier material para ver su perfil)</span>
        <label class="flex items-center gap-1.5">
          <span>Cantidad:</span>
          <input id="modal-qty" type="number" min="1" max="500" value="10" class="w-16 px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono tabular" />
        </label>
      </div>
      <div id="modal-batch-mats" class="divide-y divide-[var(--border)]"></div>
      <div id="modal-batch-summary" class="pt-2 border-t border-[var(--border)] flex flex-wrap justify-between gap-2 font-bold"></div>
    </div>

    <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 space-y-2">
      <div class="font-bold">Probabilidad exacta de skill-up por punto</div>
      <div class="flex flex-wrap gap-1">${probCells.join("") || '<span class="text-[var(--muted-foreground)]">Sin rango activo.</span>'}</div>
    </div>
  `;

  let showingPattern = false;
  if (patternTipId) {
    $("tip-tab-out").onclick = () => {
      showingPattern = false;
      $("modal-wow-tip-slot").innerHTML = getMainTipHtml();
      $("tip-tab-out").className = "px-2 py-0.5 rounded preset-chip-active cursor-pointer";
      $("tip-tab-pat").className = "px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] cursor-pointer";
      if (r.make?.[0]) mountPriceHistory("recipe-history-slot", r.make[0]);
    };
    $("tip-tab-pat").onclick = () => {
      showingPattern = true;
      $("modal-wow-tip-slot").innerHTML = renderWowItemTooltip(patternTipId);
      $("tip-tab-pat").className = "px-2 py-0.5 rounded preset-chip-active cursor-pointer";
      $("tip-tab-out").className = "px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] cursor-pointer";
      mountPriceHistory("recipe-history-slot", patternTipId);
    };
  }
  if (initialHistId) mountPriceHistory("recipe-history-slot", initialHistId);

  if (!DATA.itemTips) {
    ensureTooltipsLoaded().then(ok => {
      const slot = $("modal-wow-tip-slot");
      if (ok && slot && !$("recipe-modal").classList.contains("hidden")) {
        slot.innerHTML = showingPattern && patternTipId ? renderWowItemTooltip(patternTipId) : getMainTipHtml();
      }
    });
  }

  const renderBatch = () => {
    const q = Math.max(1, Number($("modal-qty").value) || 1);
    const outUnits = q * (r.make ? (r.make[1] || 1) : 1);
    const marketImpact = ev.soldPerDay > 0 ? ` · Impacto mercado: ${(outUnits / ev.soldPerDay).toFixed(2)}d ventas` : "";
    const cdBatchNote = r.cd > 0 ? ` · ⏳ Tiempo real (1 PJ): ${fmtRealBatchTime(r.cd, q)}` : "";
    $("modal-batch-mats").innerHTML = ev.reagents.map(rg => `
      <div class="py-1 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          ${iconImgHtml(rg.info.ic, 20, "wow-icon cursor-pointer", `data-open-item="${rg.id}" data-tip-item="${rg.id}"`)}
          <button data-open-item="${rg.id}" data-tip-item="${rg.id}" class="hover:underline text-left cursor-pointer truncate"><b>${rg.qty * q}×</b> ${esc(rg.info.name)}</button>
          <span class="text-[var(--muted-foreground)] shrink-0">(${rg.source})</span>
        </div>
        <div class="shrink-0">${fmtMoney(rg.subtotal !== null ? rg.subtotal * q : null)}</div>
      </div>
    `).join("");
    $("modal-batch-mats").querySelectorAll("[data-open-item]").forEach(el => {
      el.onclick = () => openItemModal(Number(el.dataset.openItem));
    });
    const totCost = ev.matCost !== null ? ev.matCost * q : null;
    const totRev = ev.completeOut ? ev.rev * q : null;
    const totProf = (totCost !== null && totRev !== null) ? (totRev - totCost) : null;
    $("modal-batch-summary").innerHTML = `
      <span>Coste: ${fmtMoney(totCost)} · Venta: ${fmtMoney(totRev)}</span>
      <span>Neto: ${fmtMoney(totProf, true)}<span class="font-normal text-[var(--muted-foreground)]">${marketImpact}${cdBatchNote}</span></span>
    `;
  };
  $("modal-qty").oninput = renderBatch;
  renderBatch();

  $("recipe-modal").classList.remove("hidden");
}
