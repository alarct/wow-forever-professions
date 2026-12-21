// Tab 2: Profitability Explorer (cached rows, intuitive filters, desktop table + mobile cards)
import { PROFS, PROF_BY_SLUG, SPEC_BADGE_MAP } from "./constants.js";
import { state, versions, savePrefs } from "./state.js";
import { DATA, RECIPE_BY_SPELL, ensureDailyHistLoaded } from "./data-loader.js";
import {
  iconImgHtml,
  esc,
  fmtNum,
  fmtMoney,
  fmtMoneyPlain,
  fmtCooldown,
  fmtCooldownLong,
  fmtRealBatchTime,
  cdExplainText,
  getRecipeName,
  getRecipeVerBadge,
  evalRecipe,
  evalRecipeSafety,
  getDisenchantEv,
  getPriceEvolutionMeta,
  getWaylaidCrateRates,
  renderMiniSparklineSvg,
} from "./pricing.js";
import { openItemModal, openRecipeModal, mountPriceHistory } from "./ui-modals.js";

const $ = (id) => document.getElementById(id);

let evalCacheKey = "";
let evalCacheRows = [];

function getEvaluatedProfitRows(pf) {
  const key = [
    state.house,
    state.metric,
    state.lang,
    pf.vendorMats ? 1 : 0,
    pf.ahCut ? 1 : 0,
    pf.valMode,
    pf.preset === "de_shuffle" ? 1 : 0,
    versions.market,
    versions.manual,
    versions.hist,
    versions.lang,
  ].join("|");
  if (key === evalCacheKey && evalCacheRows.length) return evalCacheRows;
  evalCacheKey = key;

  const isDeMode = pf.preset === "de_shuffle";
  const rows = new Array(DATA.recipes.length);
  for (let i = 0; i < DATA.recipes.length; i++) {
    const r = DATA.recipes[i];
    const baseEv = evalRecipe(r, { vendorMats: pf.vendorMats, ahCut: pf.ahCut, sellMode: "ah" });
    const sf = evalRecipeSafety(baseEv, pf.vendorMats, pf.ahCut);
    const { hm, matCostHist, revHist, profitHist, isSafeMargin } = sf;
    const matDiscountPct = (baseEv.matCost != null && matCostHist > 0)
      ? ((baseEv.matCost - matCostHist) / matCostHist) * 100
      : null;

    const outId = r.make?.[0] || null;
    const evo = outId ? getPriceEvolutionMeta(outId) : null;
    const deEv = outId ? getDisenchantEv(outId) : { canDe: false, expectedValue: 0, netAfterAh: 0, breakdown: [] };

    const dispMatCost = pf.valMode === "historical" ? matCostHist : baseEv.matCost;
    const deRev = pf.ahCut ? deEv.netAfterAh : deEv.expectedValue;
    const deProfit = (deEv.canDe && dispMatCost != null) ? (deRev - dispMatCost) : null;
    const deRoi = (deProfit != null && dispMatCost > 0) ? (deProfit / dispMatCost) * 100 : null;

    let dispRev = baseEv.rev;
    if (isDeMode && deEv.canDe) {
      dispRev = deRev;
    } else if (pf.valMode === "conservative") {
      dispRev = (baseEv.revSource === "ah" && revHist > 0) ? Math.min(baseEv.rev, revHist) : baseEv.rev;
    } else if (pf.valMode === "historical") {
      dispRev = revHist;
    }

    const dispProfit = (dispMatCost != null && (isDeMode ? deEv.canDe : baseEv.completeOut)) ? (dispRev - dispMatCost) : null;
    const dispRoi = (dispProfit != null && dispMatCost > 0) ? (dispProfit / dispMatCost) * 100 : null;
    const cdSec = r.cd || 0;
    const outQty = Math.max(1, r.make?.[1] || 1);
    const cdCraftsPerDay = cdSec >= 300 ? (86400 / cdSec) : null;
    // Fix outQty bug: soldPerDay is items/day, so crafts/day = soldPerDay / outQty
    const marketCraftsPerDay = baseEv.soldPerDay / outQty;
    const cdCapped = Boolean(cdCraftsPerDay !== null && marketCraftsPerDay > cdCraftsPerDay + 0.001);
    const effDailyCrafts = cdCraftsPerDay !== null ? Math.min(marketCraftsPerDay, cdCraftsPerDay) : marketCraftsPerDay;
    const dispDaily = (dispProfit != null && effDailyCrafts > 0) ? dispProfit * effDailyCrafts : 0;
    const safeProfit = (baseEv.profit != null && profitHist != null) ? Math.min(baseEv.profit, profitHist) : dispProfit;
    const breakEvenDropPct = (dispProfit > 0 && dispRev > 0) ? Math.round((dispProfit / dispRev) * 100) : null;
    const supplyDays = (baseEv.soldPerDay > 0 && baseEv.outStock > 0) ? (baseEv.outStock / baseEv.soldPerDay) : null;

    const isMirage = Boolean(!isDeMode && !isSafeMargin && baseEv.profit > 0 && ((profitHist != null && profitHist <= 0) || (evo?.vsHistPct != null && evo.vsHistPct >= 35)));
    const isCheapMats = Boolean(!isMirage && baseEv.profit > 0 && (profitHist == null || profitHist > 0) && matDiscountPct != null && matDiscountPct <= -10 && baseEv.soldPerDay >= 2);
    const isShortage = Boolean(!isMirage && baseEv.profit > 0 && (profitHist == null || profitHist > 0) && supplyDays != null && supplyDays < 0.75 && baseEv.soldPerDay >= 5);
    const isDecaying = Boolean(evo?.trendPct != null && evo.trendPct <= -20);

    let rel = { key: "normal", label: "Normal", cls: "badge-grey", tip: "Comportamiento de precio estándar sin señales destacadas." };
    const extraBadges = [];
    if (isDeMode && deEv.canDe) {
      rel = { key: "de_shuffle", label: "✨ Shuffle DE", cls: "badge-green", tip: `Valor esperado al desencantar: ${fmtMoneyPlain(deRev)} (frente a coste mats ${fmtMoneyPlain(dispMatCost)}).` };
    } else if (isMirage) {
      rel = { key: "mirage", label: "⚠️ Espejismo", cls: "badge-orange", tip: "Rentable hoy por un pico temporal o falta puntual de stock; a precio histórico pierde dinero o está muy inflado." };
    } else if (isSafeMargin) {
      rel = {
        key: "safe_margin",
        label: `🔒 Seguro ${hm.posDays}/${hm.totalDays}d`,
        cls: "badge-safe",
        tip: `Margen neto > 0 en el 100% del histórico (${hm.posDays}/${hm.totalDays} días${hm.firstDay ? `: ${hm.firstDay} → ${hm.lastDay}` : ""}, peor día: +${fmtMoneyPlain(hm.worstProfit)}, P10 diario).`,
      };
      if (isCheapMats) extraBadges.push({ label: `💎 ${Math.round(matDiscountPct)}%`, cls: "badge-green", tip: "Materiales hoy más baratos que su histórico." });
      if (isShortage) extraBadges.push({ label: "⚡", cls: "badge-yellow", tip: "Escasez de stock actual (<0.75 días)." });
    } else if (isCheapMats) {
      rel = { key: "cheap_mats", label: `💎 Mats ${Math.round(matDiscountPct)}%`, cls: "badge-green", tip: "Rentable con materiales hoy más baratos que su histórico." };
    } else if (isShortage) {
      rel = { key: "shortage", label: "⚡ Escasez", cls: "badge-yellow", tip: "Menos de 0.75 días de stock actual en AH: oportunidad rápida para vender pocas unidades." };
    } else if (isDecaying) {
      rel = { key: "decaying", label: "📉 En caída", cls: "badge-grey", tip: "Precio en tendencia bajista prolongada; conviene no sobreproducir." };
    }
    if (!isDeMode && deProfit > 0) {
      extraBadges.push({ label: `✨ DE +${fmtMoneyPlain(deProfit)}`, cls: "badge-green", tip: `Desencantar este ítem da beneficio esperado (+${fmtMoneyPlain(deProfit)}).` });
    }
    if (hm && !isSafeMargin && !isDeMode) {
      rel.tip += ` (Histórico: ${hm.posDays}/${hm.totalDays} días > 0, peor día: ${fmtMoneyPlain(hm.worstProfit)}).`;
    }

    const rName = getRecipeName(r);
    const searchParts = [r.n, rName];
    if (baseEv.craftedInfo) {
      searchParts.push(baseEv.craftedInfo.name, baseEv.craftedInfo.enName, baseEv.craftedInfo.esName);
    }
    for (const rg of baseEv.reagents) {
      searchParts.push(rg.info.name, rg.info.enName, rg.info.esName);
    }

    rows[i] = {
      ...baseEv,
      evo, deEv, deProfit, deRoi, isDeMode,
      matCostHist, matDiscountPct, revHist, profitHist,
      dispMatCost, dispRev, dispProfit, dispRoi, dispDaily,
      cdSec, cdCraftsPerDay, cdCapped, marketCraftsPerDay, effDailyCrafts,
      safeProfit, breakEvenDropPct, supplyDays,
      histMargin: hm, isSafeMargin, extraBadges,
      isMirage, isCheapMats, isShortage, isDecaying,
      rel,
      watchId: outId || r.s,
      searchBlob: searchParts.join(" ").toLowerCase(),
    };
  }
  evalCacheRows = rows;
  return rows;
}

function renderProfitProfChips() {
  const allOn = state.profit.profs.size === PROFS.length;
  $("profit-prof-chips").innerHTML =
    `<button id="p-prof-all" class="text-[11px] px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${allOn ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)]"}">Todas (${PROFS.length})</button>` +
    PROFS.map(p => {
      const on = state.profit.profs.has(p.slug);
      return `
        <button data-pprof="${p.slug}" class="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition ${on && !allOn ? "bg-[var(--card)] border-[var(--primary)] font-semibold text-[var(--foreground)]" : (on ? "bg-[var(--card)] border-[var(--border-accent)] text-[var(--foreground)] hover:border-[var(--primary)]" : "bg-[var(--content)] border-[var(--border)] opacity-55 hover:opacity-90")}">
          ${iconImgHtml(p.ic, 14, "rounded-sm shrink-0")}
          <span>${p.es}</span>
        </button>
      `;
    }).join("") +
    `<span class="hidden sm:inline text-[10.5px] text-[var(--muted-foreground)] ml-1">Clic: filtrar · Pulsa varias para combinar</span>`;

  $("p-prof-all").onclick = () => {
    PROFS.forEach(p => state.profit.profs.add(p.slug));
    state.profit.page = 1;
    renderProfit();
  };

  // Intuitive filter behavior: clicking one profession while ALL are active isolates that profession!
  $("profit-prof-chips").querySelectorAll("button[data-pprof]").forEach(b => {
    b.onclick = () => {
      const slug = b.dataset.pprof;
      if (state.profit.profs.size === PROFS.length) {
        state.profit.profs = new Set([slug]);
      } else if (state.profit.profs.has(slug)) {
        state.profit.profs.delete(slug);
        if (state.profit.profs.size === 0) {
          PROFS.forEach(p => state.profit.profs.add(p.slug));
        }
      } else {
        state.profit.profs.add(slug);
      }
      state.profit.page = 1;
      renderProfit();
    };
  });
}

function renderProfitInspector(ev) {
  const slot = $("profit-inspector");
  if (!slot) return;
  if (!ev) {
    slot.innerHTML = `<div class="panel-card p-6 text-center text-xs text-[var(--muted-foreground)]">Selecciona una receta de la tabla para ver su gráfico de mercado, consistencia histórica y simulador de lote.</div>`;
    return;
  }
  const r = ev.r;
  const pMeta = PROF_BY_SLUG[r.prof];
  const outId = r.make?.[0] || ev.learn.itemId || null;
  const watched = state.watchlist.has(ev.watchId);
  const qty = Math.max(1, Number(state.profit.batchQty) || 10);
  const outUnits = qty * (r.make?.[1] || 1);
  const batchCost = ev.dispMatCost != null ? ev.dispMatCost * qty : null;
  const batchProfit = ev.dispProfit != null ? ev.dispProfit * qty : null;
  const supplyDaysBatch = ev.soldPerDay > 0 ? (outUnits / ev.soldPerDay).toFixed(2) : null;
  const breakEvenCrafts = (ev.learn.cost && ev.dispProfit > 0) ? Math.ceil(ev.learn.cost / ev.dispProfit) : null;
  const specBadge = (r.profSpec && SPEC_BADGE_MAP[r.profSpec]) ? `<span class="px-1.5 py-0.5 rounded ${SPEC_BADGE_MAP[r.profSpec].cls} font-medium">${SPEC_BADGE_MAP[r.profSpec].label}</span>` : "";

  slot.innerHTML = `
    <div class="panel-card p-4 space-y-3.5 text-xs">
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          ${iconImgHtml(r.ic, 38, "wow-icon cursor-pointer", `${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} data-insp-modal="${r.s}"`)}
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <button data-insp-modal="${r.s}" class="font-bold text-sm q-${r.q} hover:underline text-left cursor-pointer truncate">${esc(getRecipeName(r))}</button>${getRecipeVerBadge(r)}
              <button data-insp-watch="${ev.watchId}" aria-label="${watched ? "Quitar de favoritas" : "Guardar en favoritas"}" class="text-sm leading-none cursor-pointer ${watched ? "text-[var(--warning)]" : "text-[var(--muted-foreground)] opacity-50 hover:opacity-100"}">${watched ? "★" : "☆"}</button>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap text-[11px] text-[var(--muted-foreground)] mt-0.5">
              <span>${pMeta.es} · Skill ${r.req}</span>
              ${specBadge}
              <span class="px-1.5 py-0.5 rounded ${ev.rel.cls} font-medium whitespace-nowrap">${ev.rel.label}</span>
              ${ev.cdSec > 0 ? `<span class="px-1.5 py-0.5 rounded badge-cd font-semibold">⏳ CD ${fmtCooldown(ev.cdSec)}</span>` : ""}
            </div>
          </div>
        </div>
        <button data-insp-modal="${r.s}" title="Abrir ficha completa estilo WoW" class="px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer text-[11px] font-semibold shrink-0">Ficha ⤢</button>
      </div>

      ${ev.cdSec > 0 ? `
        <div class="px-3 py-2 rounded-xl badge-cd text-[11px] leading-snug">
          <b>⏳ Receta con cooldown:</b> ${esc(fmtCooldownLong(ev.cdSec))} por crafteo (máx. <b>${ev.cdCraftsPerDay ? ev.cdCraftsPerDay.toFixed(2) : (86400 / ev.cdSec).toFixed(2)}/día</b> por personaje${ev.cdCapped ? " — oro/día ajustado al límite del CD" : ""}).${r.cdGrp === "transmute" ? " Comparte CD con las demás transmutaciones de Alquimia." : ""}
        </div>
      ` : ""}

      ${ev.deEv?.canDe ? `
        <div class="px-3 py-2 rounded-xl bg-[var(--content)] border border-[var(--border)] text-[11px] space-y-1">
          <div class="flex items-center justify-between font-semibold">
            <span>✨ Desencantar (Shuffle DE)</span>
            <span class="${ev.deProfit >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}">${ev.deProfit != null ? `${fmtMoney(ev.deProfit, true)} (${ev.deRoi >= 0 ? "+" : ""}${Math.round(ev.deRoi || 0)}% ROI)` : fmtMoneyPlain(ev.deEv.expectedValue)}</span>
          </div>
          <div class="text-[var(--muted-foreground)]">${ev.deEv.breakdown.map(b => `${b.avgQty.toFixed(2)}× ${esc(b.name)} (${fmtMoneyPlain(b.value)})`).join(" + ")}</div>
        </div>
      ` : ""}

      <div class="grid grid-cols-2 gap-2">
        <div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
          <div class="text-[11px] text-[var(--muted-foreground)]">${ev.isDeMode ? "Beneficio DE / craft" : "Beneficio / craft"}</div>
          <div class="text-sm font-bold mt-0.5">${fmtMoney(ev.dispProfit, true)}</div>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">ROI: <b class="${ev.dispRoi >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}">${ev.dispRoi != null ? `${ev.dispRoi >= 0 ? "+" : "-"}${Math.abs(ev.dispRoi).toFixed(0)}%` : "—"}</b>${ev.breakEvenDropPct > 0 ? ` · Colchón -${ev.breakEvenDropPct}%` : ""}</div>
        </div>
        <div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
          <div class="text-[11px] text-[var(--muted-foreground)]">${ev.cdCapped ? "Potencial / día (1 PJ)" : "Oro est. / día"}</div>
          <div class="text-sm font-bold mt-0.5">${ev.dispDaily !== 0 ? fmtMoney(ev.dispDaily, true) : "—"}</div>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5 font-mono tabular">${ev.cdCapped ? `Tope CD ${ev.cdCraftsPerDay.toFixed(2)}/d` : `${fmtNum(ev.effDailyCrafts, ev.effDailyCrafts >= 10 ? 0 : 1)} cr/d`}${ev.outQty > 1 ? ` (×${ev.outQty}/cr)` : ""} · Stk ${fmtNum(ev.outStock)}</div>
        </div>
      </div>

      ${outId ? `<div id="inspector-history-slot"></div>` : `<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3 text-center text-[var(--muted-foreground)]">Servicio / Encantamiento sin ítem comerciable en AH.</div>`}

      <div class="bg-[var(--content)]/65 border border-[var(--border)] rounded-xl p-3 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-[var(--foreground)]">Simulador rápido de lote</span>
          <div class="flex items-center gap-1">
            ${[1, 5, 10, 25].map(q => `<button data-insp-q="${q}" class="px-2 py-0.5 rounded-md border text-[11px] font-mono tabular cursor-pointer ${qty === q ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]"}">×${q}</button>`).join("")}
            <input id="insp-qty-input" type="number" min="1" max="500" value="${qty}" aria-label="Cantidad del lote" class="w-12 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)] text-center font-mono tabular text-[11px]" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[var(--border)]">
          <div><span class="text-[var(--muted-foreground)]">Capital lote:</span> <b>${fmtMoney(batchCost)}</b></div>
          <div class="text-right"><span class="text-[var(--muted-foreground)]">Neto lote:</span> <b>${fmtMoney(batchProfit, true)}</b></div>
        </div>
        ${supplyDaysBatch ? `<div class="text-[11px] text-[var(--muted-foreground)]">Impacto mercado: <b>${fmtNum(outUnits)} uds = ${supplyDaysBatch} días</b> de demanda AH.</div>` : ""}
        ${ev.cdSec > 0 ? `<div class="text-[11px] font-medium text-cd">⏳ Tiempo real con CD (1 PJ): <b>${esc(fmtRealBatchTime(ev.cdSec, qty))}</b></div>` : ""}
        <div class="divide-y divide-[var(--border)] max-h-40 overflow-y-auto pt-1 border-t border-[var(--border)]">
          ${ev.reagents.map(rg => `
            <div class="py-1 flex items-center justify-between gap-2 text-[11px]">
              <div class="flex items-center gap-1.5 min-w-0">
                ${iconImgHtml(rg.info.ic, 16, "wow-icon cursor-pointer", `data-insp-item="${rg.id}" data-tip-item="${rg.id}"`)}
                <button data-insp-item="${rg.id}" data-tip-item="${rg.id}" class="hover:underline text-left truncate cursor-pointer"><b>${rg.qty * qty}×</b> ${esc(rg.info.name)}</button>
              </div>
              <span class="shrink-0 font-mono tabular">${fmtMoney(rg.subtotal != null ? rg.subtotal * qty : null)}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="text-[11px] text-[var(--muted-foreground)] flex flex-wrap items-center justify-between gap-2">
        <span>Origen: <b class="text-[var(--foreground)]">${esc(ev.learn.label)}</b>${ev.learn.cost ? ` (${fmtMoneyPlain(ev.learn.cost)})` : ""}${ev.learn.favorCrateName ? ` · vía ${esc(ev.learn.favorCrateName)}` : ""}</span>
        ${breakEvenCrafts ? `<span class="text-[var(--success)] font-medium">Amortizas receta en ${breakEvenCrafts} cr.</span>` : ""}
      </div>
    </div>
  `;

  const openModalCtx = (sid) => openRecipeModal(sid, { sourceTab: "profit", vendorMats: state.profit.vendorMats, ahCut: state.profit.ahCut, fromCheapLevel: false });
  slot.querySelectorAll("[data-insp-modal]").forEach(b => { b.onclick = () => openModalCtx(Number(b.dataset.inspModal)); });
  slot.querySelectorAll("[data-insp-item]").forEach(b => { b.onclick = () => openItemModal(Number(b.dataset.inspItem)); });
  slot.querySelectorAll("button[data-insp-watch]").forEach(btn => {
    btn.onclick = () => {
      const wid = Number(btn.dataset.inspWatch);
      if (state.watchlist.has(wid)) state.watchlist.delete(wid);
      else state.watchlist.add(wid);
      savePrefs();
      renderProfit();
    };
  });
  slot.querySelectorAll("button[data-insp-q]").forEach(b => {
    b.onclick = () => {
      state.profit.batchQty = Number(b.dataset.inspQ) || 10;
      renderProfitInspector(ev);
    };
  });
  const qInp = $("insp-qty-input");
  if (qInp) {
    qInp.onchange = () => {
      state.profit.batchQty = Math.max(1, Math.min(500, Number(qInp.value) || 1));
      renderProfitInspector(ev);
    };
  }
  if (outId) mountPriceHistory("inspector-history-slot", outId);
}

export function renderProfit() {
  if (!Object.keys(DATA.dailyHist || {}).length) {
    ensureDailyHistLoaded().then(ok => {
      if (ok && state.tab === "profit") renderProfit();
    });
  }

  renderProfitProfChips();
  const pf = state.profit;
  const qLower = pf.q.trim().toLowerCase();

  const waylaidSlot = $("profit-waylaid-bar");
  if (waylaidSlot) {
    const { list: crateList, best: bestCrate } = getWaylaidCrateRates(state.house, 60);
    if (bestCrate && crateList.length) {
      waylaidSlot.innerHTML = `
        <details class="panel-card px-4 py-2.5 text-xs">
          <summary class="cursor-pointer font-semibold text-[var(--foreground)] select-none flex flex-wrap items-center justify-between gap-2">
            <span>🏷️ Conversor Waylaid Crates → Merchant's Favor · Mejor tasa: <b class="text-[var(--success)]">${fmtMoneyPlain(Math.round(bestCrate.copperPerFavor))}/Favor</b> <span class="font-normal text-[var(--muted-foreground)]">(${esc(bestCrate.name)} + ${bestCrate.bestBundle.qty}× ${esc(bestCrate.bestBundle.name)})</span></span>
            <span class="text-[11px] text-[var(--primary)] font-normal">Ver top ${Math.min(8, crateList.length)} cajas ▼</span>
          </summary>
          <div class="mt-2.5 overflow-x-auto">
            <table class="w-full text-[11px] border-collapse">
              <thead class="text-left text-[var(--muted-foreground)] border-b border-[var(--border)]">
                <tr>
                  <th class="py-1.5 pr-2">Caja</th>
                  <th class="py-1.5 pr-2">Nv.</th>
                  <th class="py-1.5 pr-2 text-right">Favor</th>
                  <th class="py-1.5 pr-2 text-right">Caja AH (stock)</th>
                  <th class="py-1.5 pr-2">Lote óptimo</th>
                  <th class="py-1.5 pr-2 text-right">Coste total</th>
                  <th class="py-1.5 text-right font-bold">Coste / Favor</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border)]">
                ${crateList.slice(0, 8).map(c => `
                  <tr>
                    <td class="py-1.5 pr-2 font-medium">${esc(c.name)}</td>
                    <td class="py-1.5 pr-2 font-mono tabular">${c.rl}</td>
                    <td class="py-1.5 pr-2 text-right font-mono tabular font-bold">${c.favor}</td>
                    <td class="py-1.5 pr-2 text-right whitespace-nowrap">${fmtMoneyPlain(c.cratePrice)} <span class="text-[var(--muted-foreground)]">(${c.crateStock})</span></td>
                    <td class="py-1.5 pr-2 text-[var(--muted-foreground)]">${c.bestBundle.qty}× ${esc(c.bestBundle.name)} (${fmtMoneyPlain(c.bestBundle.matCost)})</td>
                    <td class="py-1.5 pr-2 text-right whitespace-nowrap">${fmtMoneyPlain(c.totalCost)}</td>
                    <td class="py-1.5 text-right font-bold text-[var(--success)] whitespace-nowrap">${fmtMoneyPlain(Math.round(c.copperPerFavor))}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </details>
      `;
    } else {
      waylaidSlot.innerHTML = "";
    }
  }

  $("p-watchlist-preset").textContent = `⭐ Favoritas (${state.watchlist.size})`;
  document.querySelectorAll(".p-preset").forEach(btn => {
    const active = pf.preset === btn.dataset.ppreset;
    btn.className = `p-preset px-2.5 py-1 rounded-full border cursor-pointer transition ${active ? "preset-chip-active" : "preset-chip-idle"}`;
  });
  $("p-val-mode").value = pf.valMode;
  if ($("p-spec")) $("p-spec").value = pf.spec || "";

  const advActive = [];
  if (pf.acq) advActive.push("origen");
  if (pf.spec) advActive.push("espec.");
  if (pf.minSold > 0) advActive.push(`≥${pf.minSold}/d`);
  if (pf.quality) advActive.push("calidad");
  if (pf.forever) advActive.push("Forever");
  if (pf.minSkill !== 1 || pf.maxSkill !== 300) advActive.push(`${pf.minSkill}-${pf.maxSkill}`);
  if (pf.hideRepBop) advActive.push("sin Rep/BoP");
  if (!pf.ahCut) advActive.push("0% AH");
  if (pf.hideCd) advActive.push("sin CD");
  const advFilterBadge = $("p-adv-filter-badge");
  if (advFilterBadge) {
    if (advActive.length) {
      advFilterBadge.textContent = advActive.join(" · ");
      advFilterBadge.classList.remove("hidden");
    } else {
      advFilterBadge.classList.add("hidden");
    }
  }

  const allEvaluated = getEvaluatedProfitRows(pf);
  const minSk = Math.max(1, Math.min(300, Number(pf.minSkill) || 1));
  const maxSk = Math.max(minSk, Math.min(300, Number(pf.maxSkill) || 300));
  const rows = [];
  for (let i = 0; i < allEvaluated.length; i++) {
    const ev = allEvaluated[i];
    const r = ev.r;
    if (!pf.profs.has(r.prof)) continue;
    if (pf.skillMode === "active") {
      if (r.req > maxSk || (r.g != null && r.g <= minSk)) continue;
    } else {
      if (r.req < minSk || r.req > maxSk) continue;
    }
    if (pf.hideRepBop && (r.acq === "rep" || r.acq === "currency")) continue;
    if (pf.hideCd && (r.cd || 0) >= 3600) continue;
    if (pf.acq && r.acq !== pf.acq) continue;
    if (pf.quality && String(r.q) !== pf.quality) continue;
    if (pf.forever === "new" && !r.isNew) continue;
    if (pf.forever === "chg" && (!r.chg || r.chg.length === 0)) continue;
    if (pf.spec === "none" && r.profSpec) continue;
    if (pf.spec && pf.spec !== "none" && r.profSpec !== pf.spec) continue;
    if (pf.onlyPriced && !(pf.preset === "de_shuffle" ? ev.completeMats : ev.complete)) continue;
    if (pf.minSold > 0 && pf.preset !== "de_shuffle" && ev.soldPerDay < pf.minSold) continue;
    if (qLower && !ev.searchBlob.includes(qLower)) continue;
    if (pf.onlyProfit && (ev.dispProfit === null || ev.dispProfit <= 0)) continue;

    if (pf.preset === "safe_margin" && !ev.isSafeMargin) continue;
    else if (pf.preset === "cheap_mats" && !ev.isCheapMats) continue;
    else if (pf.preset === "shortage" && !ev.isShortage) continue;
    else if (pf.preset === "healthy_up" && !(ev.dispProfit > 0 && !ev.isMirage && !ev.isDecaying && ev.soldPerDay >= 2)) continue;
    else if (pf.preset === "mirage" && !ev.isMirage) continue;
    else if (pf.preset === "cooldown" && !(ev.cdSec > 0)) continue;
    else if (pf.preset === "de_shuffle" && !(ev.deEv?.canDe && ev.deProfit !== null && ev.deProfit > 0)) continue;
    else if (pf.preset === "watchlist" && !state.watchlist.has(ev.watchId)) continue;

    rows.push(ev);
  }

  const dir = pf.order === "asc" ? 1 : -1;
  rows.sort((a, b) => {
    const val = (ev) => {
      switch (pf.sort) {
        case "name": return getRecipeName(ev.r);
        case "req": return ev.r.req;
        case "cost": return ev.dispMatCost ?? -1e12;
        case "rev": return ev.dispRev ?? -1e12;
        case "profit": return ev.dispProfit ?? -1e12;
        case "roi": return ev.dispRoi ?? -1e12;
        case "safe": return ev.safeProfit ?? -1e12;
        case "sold": return ev.soldPerDay ?? 0;
        case "daily": return ev.dispDaily ?? -1e12;
        default: return ev.dispProfit ?? -1e12;
      }
    };
    const va = val(a);
    const vb = val(b);
    if (typeof va === "string") return va.localeCompare(vb) * dir;
    return (va > vb ? 1 : va < vb ? -1 : 0) * dir;
  });

  const safeMarginCount = rows.filter(e => e.isSafeMargin).length;
  const mirageRows = rows.filter(e => e.isMirage);
  const cheapMatsCount = rows.filter(e => e.isCheapMats).length;
  const shortageCount = rows.filter(e => e.isShortage).length;
  const nonMirageProfitable = rows.filter(e => e.dispProfit !== null && e.dispProfit > 0 && !e.isMirage && e.outStock >= 3);
  const bestSolidCraft = nonMirageProfitable.length ? [...nonMirageProfitable].sort((a, b) => b.dispProfit - a.dispProfit)[0] : null;
  const bestSolidDaily = nonMirageProfitable.length ? [...nonMirageProfitable].sort((a, b) => b.dispDaily - a.dispDaily)[0] : null;

  $("profit-kpis").innerHTML = `
    <button data-kpi-preset="safe_margin" class="hover:bg-[var(--content)]/60 p-3 sm:p-4 text-left transition cursor-pointer">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)] flex items-center justify-between gap-1"><span>🔒 Margen Seguro</span><span class="text-[var(--primary)] whitespace-nowrap shrink-0">Filtrar →</span></div>
      <div class="text-base sm:text-lg font-bold font-mono tabular mt-1 text-[var(--success)]">${safeMarginCount} <span class="text-xs font-normal text-[var(--muted-foreground)]">/ ${rows.length}</span></div>
      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">100% días &gt; 0 (mín. 14d)</div>
    </button>
    <button ${bestSolidCraft ? `data-open-pkpi="${bestSolidCraft.r.s}"` : ""} class="${bestSolidCraft ? "hover:bg-[var(--content)]/60 cursor-pointer" : ""} p-3 sm:p-4 text-left transition">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">🏆 Top Beneficio sólido</div>
      <div class="text-base sm:text-lg font-bold mt-1">${bestSolidCraft ? fmtMoney(bestSolidCraft.dispProfit, true) : "—"}</div>
      <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${bestSolidCraft ? `${esc(getRecipeName(bestSolidCraft.r))} · sin espej., stk ≥3` : "Sin datos sólidos"}</div>
    </button>
    <button ${bestSolidDaily ? `data-open-pkpi="${bestSolidDaily.r.s}"` : ""} class="${bestSolidDaily ? "hover:bg-[var(--content)]/60 cursor-pointer" : ""} p-3 sm:p-4 text-left transition">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">📈 Top Oro est./d sólido</div>
      <div class="text-base sm:text-lg font-bold mt-1">${bestSolidDaily && bestSolidDaily.dispDaily > 0 ? fmtMoney(bestSolidDaily.dispDaily, true) : "—"}</div>
      <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${bestSolidDaily && bestSolidDaily.dispDaily > 0 ? `${esc(getRecipeName(bestSolidDaily.r))} (${fmtNum(bestSolidDaily.effDailyCrafts, 1)} cr/d)` : "Sin datos líquidos"}</div>
    </button>
    <div class="p-3 sm:p-4 space-y-1.5">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">⚡ Señales</div>
      <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
        <button data-kpi-preset="cheap_mats" class="px-2 py-0.5 rounded-full badge-green font-semibold cursor-pointer">💎 ${cheapMatsCount} oferta</button>
        <button data-kpi-preset="shortage" class="px-2 py-0.5 rounded-full badge-yellow font-semibold cursor-pointer">⚡ ${shortageCount} escasez</button>
        <button data-kpi-preset="mirage" class="px-2 py-0.5 rounded-full badge-orange font-semibold cursor-pointer">⚠️ ${mirageRows.length} espej.</button>
      </div>
      <div class="text-[11px] text-[var(--muted-foreground)]">${pf.ahCut ? "Comisión 5% AH" : "Sin comisión"} · ${pf.valMode === "conservative" ? "Conservador" : (pf.valMode === "historical" ? "Histórico" : "Actual")}</div>
    </div>
  `;

  const sortLabels = { name: "Nombre", req: "Skill", cost: "Coste", profit: "Beneficio", roi: "ROI %", safe: "Señal", daily: "Oro est./d" };
  const curSortTxt = `${sortLabels[pf.sort] || pf.sort} ${pf.order === "desc" ? "↓" : "↑"}`;
  $("p-count").innerHTML = `${rows.length.toLocaleString("es-ES")} recetas${pf.sortNote ? ` <span class="sort-hint-pill">${esc(pf.sortNote)}</span>` : ` <span class="text-[11px] font-normal text-[var(--muted-foreground)]">· Orden: ${esc(curSortTxt)}</span>`}`;

  const selectedEv = rows.find(e => e.r.s === pf.selectedSpellId) || rows[0] || null;
  if (selectedEv) pf.selectedSpellId = selectedEv.r.s;

  const totalPages = Math.max(1, Math.ceil(rows.length / pf.pageSize));
  if (pf.page > totalPages) pf.page = totalPages;
  const slice = rows.slice((pf.page - 1) * pf.pageSize, pf.page * pf.pageSize);

  // Desktop Table
  $("profit-tbody").innerHTML = slice.length ? slice.map(ev => {
    const r = ev.r;
    const pMeta = PROF_BY_SLUG[r.prof];
    const watched = state.watchlist.has(ev.watchId);
    const profColor = ev.dispProfit === null ? "" : (ev.dispProfit >= 0 ? "text-[var(--success)]" : "text-[var(--error)]");
    const supplyDays = ev.supplyDays;
    const supCls = supplyDays == null ? "" : (supplyDays < 0.75 ? "text-[var(--success)] font-semibold" : (supplyDays > 3 ? "text-[var(--warning)]" : ""));
    const sparkTone = ev.isMirage ? "spike" : (ev.isDecaying ? "down" : (ev.isSafeMargin || (ev.dispProfit > 0 && !ev.isMirage) ? "up" : "auto"));
    const outItemId = r.make?.[0] || ev.learn.itemId || null;
    const sparkSvg = renderMiniSparklineSvg(outItemId, state.house, sparkTone);
    const evoDelta = (ev.evo?.vsHistPct != null && Math.abs(ev.evo.vsHistPct) >= 12 && ev.revSource === "ah")
      ? `<div class="text-[10px] font-mono tabular ${ev.evo.vsHistPct >= 35 ? "text-[var(--warning)] font-semibold" : (ev.evo.vsHistPct <= -15 ? "text-[var(--link)]" : "text-[var(--muted-foreground)]")}">${ev.evo.vsHistPct > 0 ? "+" : ""}${Math.round(ev.evo.vsHistPct)}% hist</div>`
      : "";
    const isSel = selectedEv && selectedEv.r.s === r.s;
    const safetyPct = ev.histMargin && ev.histMargin.totalDays > 0
      ? Math.round((ev.histMargin.posDays / ev.histMargin.totalDays) * 100)
      : null;
    const safetyBarColor = ev.isSafeMargin ? "bg-[var(--success)]" : (safetyPct != null && safetyPct >= 65 ? "bg-[var(--warning)]" : "bg-[var(--muted-foreground)]");

    return `
      <tr data-open-recipe="${r.s}" ${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} class="trading-row ${isSel ? "trading-row-active" : ""} cursor-pointer">
        <td class="py-2.5 px-3">
          <div class="flex items-center gap-2">
            <button data-pwatch="${ev.watchId}" aria-label="${watched ? "Quitar de favoritas" : "Guardar en favoritas"}" class="text-sm leading-none px-0.5 rounded hover:bg-[var(--content)] cursor-pointer ${watched ? "text-[var(--warning)]" : "text-[var(--muted-foreground)] opacity-45 hover:opacity-100"}">${watched ? "★" : "☆"}</button>
            ${iconImgHtml(r.ic, 28)}
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-semibold q-${r.q}">${esc(getRecipeName(r))}</span>${getRecipeVerBadge(r)}
                ${r.isNew ? '<span class="text-[10px] px-1 rounded bg-[var(--primary)]/15 text-[var(--primary)] font-semibold">Nueva</span>' : ""}
                ${r.profSpec && SPEC_BADGE_MAP[r.profSpec] ? `<span class="text-[10px] px-1.5 py-0.5 rounded ${SPEC_BADGE_MAP[r.profSpec].cls} font-medium">${SPEC_BADGE_MAP[r.profSpec].label}</span>` : ""}
                ${ev.cdSec > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded badge-cd font-semibold whitespace-nowrap" title="${esc(cdExplainText(r))}">⏳ CD ${fmtCooldown(ev.cdSec)}</span>` : ""}
                ${r.make && r.make[1] > 1 ? `<span class="text-[11px] text-[var(--muted-foreground)] font-mono">×${r.make[1]}</span>` : ""}
              </div>
              <div class="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] whitespace-nowrap">
                ${iconImgHtml(pMeta.ic, 12, "rounded-sm shrink-0")}
                <span>${pMeta.es} · Req ${r.req}</span>
                <span>· ${esc(ev.learn.badge)}</span>
              </div>
            </div>
          </div>
        </td>
        <td class="py-2.5 px-2 text-center whitespace-nowrap">
          <div>${sparkSvg}</div>
          ${evoDelta}
        </td>
        <td class="py-2.5 px-3 text-right whitespace-nowrap">
          <div>${ev.completeOut ? (ev.revSource === "enchant" ? '<span class="text-[var(--muted-foreground)]">Servicio</span>' : fmtMoney(ev.dispRev)) : "—"}</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">Mats: ${fmtMoneyPlain(ev.dispMatCost)}${ev.matDiscountPct != null && Math.abs(ev.matDiscountPct) >= 10 ? ` <span class="${ev.matDiscountPct < 0 ? "text-[var(--success)]" : "text-[var(--warning)]"}">(${ev.matDiscountPct > 0 ? "+" : ""}${Math.round(ev.matDiscountPct)}%)</span>` : ""}</div>
        </td>
        <td class="py-2.5 px-3 text-right whitespace-nowrap">
          <div class="font-bold">${fmtMoney(ev.dispProfit, true)}</div>
          ${ev.profitHist != null && ev.revSource === "ah" ? `<div class="text-[11px] text-[var(--muted-foreground)]">Hist: ${fmtMoneyPlain(ev.profitHist)}</div>` : ""}
        </td>
        <td class="py-2.5 px-2.5 text-right whitespace-nowrap">
          <div class="font-mono tabular font-semibold ${profColor}">${ev.dispRoi !== null ? `${ev.dispRoi >= 0 ? "+" : "-"}${Math.abs(ev.dispRoi).toFixed(0)}%` : "—"}</div>
          ${ev.breakEvenDropPct > 0 ? `<div class="text-[10px] text-[var(--muted-foreground)]">Colchón -${ev.breakEvenDropPct}%</div>` : ""}
        </td>
        <td class="py-2.5 px-3 text-right" title="${esc(ev.rel.tip)}">
          <div class="inline-flex items-center justify-end gap-1 flex-wrap"><span class="px-1.5 py-0.5 rounded ${ev.rel.cls} font-medium whitespace-nowrap">${ev.rel.label}</span>${ev.extraBadges.map(b => `<span class="px-1.5 py-0.5 rounded ${b.cls} font-medium whitespace-nowrap" title="${esc(b.tip)}">${b.label}</span>`).join("")}</div>
          ${safetyPct !== null ? `<div class="meter-track mt-1 w-20 ml-auto"><div class="meter-fill ${safetyBarColor}" style="width:${safetyPct}%"></div></div>` : ""}
        </td>
        <td class="py-2.5 px-3 text-right font-mono tabular whitespace-nowrap">
          <div class="font-semibold">${ev.dispDaily !== 0 ? fmtMoney(ev.dispDaily, true) : "—"}</div>
          ${ev.cdCapped ? `<div class="text-[10px] font-medium text-cd" title="Limitado por cooldown (${ev.cdCraftsPerDay.toFixed(2)} cr/d vs ${fmtNum(ev.marketCraftsPerDay, 1)} cr/d AH)">⏳ CD (${ev.cdCraftsPerDay.toFixed(2)}/d)</div>` : ""}
          <div class="text-[11px] text-[var(--muted-foreground)] ${supCls}">${ev.effDailyCrafts > 0 ? `${fmtNum(ev.effDailyCrafts, ev.effDailyCrafts >= 10 ? 0 : 1)} cr/d` : "0/d"}${r.make ? ` · ${fmtNum(ev.outStock)} stk` : ""}${supplyDays !== null ? ` (${supplyDays.toFixed(1)}d)` : ""}</div>
        </td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="7" class="p-8 text-center text-[var(--muted-foreground)]">No hay recetas que coincidan con estos filtros.</td></tr>`;

  // Mobile Card List (<768px) — zero horizontal overflow
  const mobileSlot = $("profit-mobile-cards");
  if (mobileSlot) {
    mobileSlot.innerHTML = slice.length ? slice.map(ev => {
      const r = ev.r;
      const pMeta = PROF_BY_SLUG[r.prof];
      const watched = state.watchlist.has(ev.watchId);
      const profColor = ev.dispProfit === null ? "" : (ev.dispProfit >= 0 ? "text-[var(--success)]" : "text-[var(--error)]");
      return `
        <div data-open-recipe="${r.s}" class="mobile-item-card cursor-pointer">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <button data-pwatch="${ev.watchId}" aria-label="${watched ? "Quitar de favoritas" : "Guardar en favoritas"}" class="text-sm leading-none shrink-0 cursor-pointer ${watched ? "text-[var(--warning)]" : "text-[var(--muted-foreground)] opacity-50"}">${watched ? "★" : "☆"}</button>
              ${iconImgHtml(r.ic, 28)}
              <div class="min-w-0">
                <div class="font-bold text-xs q-${r.q} truncate">${esc(getRecipeName(r))}${r.make && r.make[1] > 1 ? ` ×${r.make[1]}` : ""}</div>
                <div class="text-[11px] text-[var(--muted-foreground)] truncate">${pMeta.es} · Req ${r.req} · ${esc(ev.learn.badge)}</div>
              </div>
            </div>
            <span class="px-1.5 py-0.5 rounded text-[10.5px] ${ev.rel.cls} font-semibold shrink-0 whitespace-nowrap">${ev.rel.label}</span>
          </div>
          <div class="mobile-card-grid">
            <div>
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">Beneficio</div>
              <div class="font-bold">${fmtMoney(ev.dispProfit, true)}</div>
              <div class="text-[10px] font-mono ${profColor}">${ev.dispRoi != null ? `${ev.dispRoi >= 0 ? "+" : "-"}${Math.abs(ev.dispRoi).toFixed(0)}% ROI` : "—"}</div>
            </div>
            <div>
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">Coste / Venta</div>
              <div class="text-[10.5px]">${fmtMoneyPlain(ev.dispMatCost)}</div>
              <div class="text-[10px] text-[var(--muted-foreground)]">→ ${ev.completeOut ? fmtMoneyPlain(ev.dispRev) : "—"}</div>
            </div>
            <div class="text-right">
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">Oro est./d</div>
              <div class="font-bold">${ev.dispDaily !== 0 ? fmtMoney(ev.dispDaily, true) : "—"}</div>
              <div class="text-[10px] text-[var(--muted-foreground)] font-mono">${fmtNum(ev.effDailyCrafts, ev.effDailyCrafts >= 10 ? 0 : 1)} cr/d</div>
            </div>
          </div>
        </div>
      `;
    }).join("") : `<div class="p-8 text-center text-xs text-[var(--muted-foreground)]">No hay recetas que coincidan con estos filtros.</div>`;
  }

  const openModalCtx = (sid) => openRecipeModal(sid, { sourceTab: "profit", vendorMats: state.profit.vendorMats, ahCut: state.profit.ahCut, fromCheapLevel: false });

  $("profit-kpis").querySelectorAll("button[data-open-pkpi]").forEach(btn => {
    btn.onclick = () => {
      const sid = Number(btn.dataset.openPkpi);
      state.profit.selectedSpellId = sid;
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1280;
      if (isDesktop) renderProfit();
      else openModalCtx(sid);
    };
  });
  $("profit-kpis").querySelectorAll("button[data-kpi-preset]").forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.kpiPreset;
      state.profit.preset = p;
      state.profit.page = 1;
      if (["safe_margin", "cheap_mats", "shortage", "healthy_up"].includes(p)) {
        state.profit.sort = "daily";
        state.profit.order = "desc";
        state.profit.sortNote = "Ordenado por Oro/día ↓";
      } else {
        state.profit.sortNote = "";
      }
      renderProfit();
    };
  });

  const wireList = (container) => {
    if (!container) return;
    container.querySelectorAll("button[data-pwatch]").forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const wid = Number(btn.dataset.pwatch);
        if (state.watchlist.has(wid)) state.watchlist.delete(wid);
        else state.watchlist.add(wid);
        savePrefs();
        renderProfit();
      };
    });
    container.querySelectorAll("[data-open-recipe]").forEach(el => {
      el.onclick = () => {
        const sid = Number(el.dataset.openRecipe);
        const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1280;
        if (isDesktop) {
          state.profit.selectedSpellId = sid;
          $("profit-tbody")?.querySelectorAll("tr.trading-row").forEach(tr => {
            tr.classList.toggle("trading-row-active", Number(tr.dataset.openRecipe) === sid);
          });
          const found = rows.find(e => e.r.s === sid);
          if (found) renderProfitInspector(found);
        } else {
          openModalCtx(sid);
        }
      };
      el.ondblclick = () => openModalCtx(Number(el.dataset.openRecipe));
    });
  };
  wireList($("profit-tbody"));
  wireList(mobileSlot);

  renderProfitInspector(selectedEv);

  $("profit-pagination").innerHTML = `
    <span class="text-[var(--muted-foreground)]">Página ${pf.page} de ${totalPages}</span>
    <div class="flex items-center gap-1.5">
      <button id="p-prev" ${pf.page <= 1 ? "disabled" : ""} class="px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] disabled:opacity-40 cursor-pointer">Anterior</button>
      <button id="p-next" ${pf.page >= totalPages ? "disabled" : ""} class="px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] disabled:opacity-40 cursor-pointer">Siguiente</button>
    </div>
  `;
  $("p-prev").onclick = () => { if (pf.page > 1) { pf.page--; renderProfit(); } };
  $("p-next").onclick = () => { if (pf.page < totalPages) { pf.page++; renderProfit(); } };

  document.querySelectorAll("th.p-sort").forEach(th => {
    if (!th.dataset.baseLabel) th.dataset.baseLabel = th.textContent.trim();
    const isCurrent = pf.sort === th.dataset.psort;
    th.textContent = th.dataset.baseLabel + (isCurrent ? (pf.order === "desc" ? " ↓" : " ↑") : "");
    th.classList.toggle("text-[var(--foreground)]", isCurrent);
  });
}

export function getProfitRowBySpell(spellId) {
  return evalCacheRows.find(e => e.r.s === spellId) || RECIPE_BY_SPELL.get(spellId);
}
