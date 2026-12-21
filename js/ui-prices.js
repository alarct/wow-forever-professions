// Tab 3: Materials & Price Editor with indexed cache, human money input & mobile cards
import { state, versions, bumpVersion, savePrefs } from "./state.js";
import { DATA, REAGENT_IDS, CRAFTED_IDS, RECIPE_ITEM_IDS, ensureDailyHistLoaded } from "./data-loader.js";
import {
  iconImgHtml,
  esc,
  fmtMoney,
  fmtMoneyPlain,
  parseMoneyInput,
  getItemInfo,
  getMarketEntry,
  renderMiniSparklineSvg,
} from "./pricing.js";
import { openItemModal } from "./ui-modals.js";

const $ = (id) => document.getElementById(id);

let baseIndexKey = "";
let baseIndexedItems = [];

function getIndexedItems() {
  const key = `${state.house}|${state.lang}|${versions.lang}|${versions.market}`;
  if (key === baseIndexKey && baseIndexedItems.length) return baseIndexedItems;
  baseIndexKey = key;
  baseIndexedItems = Object.keys(DATA.items).map(k => {
    const id = Number(k);
    const info = getItemInfo(id);
    const m = getMarketEntry(id);
    const roles = [];
    if (REAGENT_IDS.has(id)) roles.push("Material");
    if (CRAFTED_IDS.has(id)) roles.push("Crafteado");
    if (RECIPE_ITEM_IDS.has(id)) roles.push("Receta");
    return {
      id,
      info,
      m,
      roles,
      searchBlob: `${info.name} ${info.enName} ${info.esName} ${id}`.toLowerCase(),
    };
  });
  return baseIndexedItems;
}

export function renderPrices(onManualChange) {
  // Ensure daily history loads lazily for sparklines
  if (!Object.keys(DATA.dailyHist || {}).length) {
    ensureDailyHistLoaded().then(ok => {
      if (ok && state.tab === "prices") renderPrices(onManualChange);
    });
  }

  const pr = state.prices;
  const qLower = pr.q.trim().toLowerCase();
  const flt = pr.filter;
  const manuals = state.manualPrices[state.house] || {};

  let items = getIndexedItems().filter(it => {
    const hasManual = manuals[String(it.id)] !== undefined;
    if (flt === "reagent" && !REAGENT_IDS.has(it.id)) return false;
    if (flt === "crafted" && !CRAFTED_IDS.has(it.id)) return false;
    if (flt === "recipe" && !RECIPE_ITEM_IDS.has(it.id)) return false;
    if (flt === "vendor" && !it.info.vendorSold) return false;
    if (flt === "edited" && !hasManual) return false;
    if (pr.onlyActive && (!it.m || !(it.m[0] > 0))) return false;
    if (qLower && !it.searchBlob.includes(qLower)) return false;
    return true;
  });

  items = [...items].sort((a, b) => {
    const ae = manuals[String(a.id)] !== undefined ? 0 : 1;
    const be = manuals[String(b.id)] !== undefined ? 0 : 1;
    if (ae !== be) return ae - be;
    return a.info.name.localeCompare(b.info.name);
  });

  $("m-count").textContent = `${items.length.toLocaleString("es-ES")} ítems`;
  const totalPages = Math.max(1, Math.ceil(items.length / pr.pageSize));
  if (pr.page > totalPages) pr.page = totalPages;
  const shown = items.slice((pr.page - 1) * pr.pageSize, pr.page * pr.pageSize);

  const applyManualPrice = (id, rawVal) => {
    if (!state.manualPrices[state.house]) state.manualPrices[state.house] = {};
    const trimmed = String(rawVal ?? "").trim();
    if (!trimmed) {
      delete state.manualPrices[state.house][id];
    } else {
      const parsed = parseMoneyInput(trimmed);
      if (parsed === null) {
        const banner = $("api-banner");
        if (banner) {
          banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--warning)]/10 border-[var(--warning)]/40 text-[var(--foreground)]";
          banner.classList.remove("hidden");
          banner.textContent = `Formato no reconocido ("${trimmed}"). Usa por ejemplo: 2g 50s, 45s, 1.5g o cobres (25000).`;
        }
        return false;
      }
      state.manualPrices[state.house][id] = parsed;
    }
    bumpVersion("manual");
    savePrefs();
    if (onManualChange) onManualChange();
    renderPrices(onManualChange);
    return true;
  };

  // Desktop table
  $("prices-tbody").innerHTML = shown.length ? shown.map(it => {
    const m = it.m;
    const manual = manuals[String(it.id)];
    const vBuy = (it.info.vendorSold && it.info.buy > 0) ? Math.round(it.info.buy / it.info.bqty) : null;
    const manualDisplay = manual !== undefined ? fmtMoneyPlain(manual) : "";
    return `
      <tr class="trading-row">
        <td class="py-1.5 px-3">
          <div class="flex items-center gap-2">
            ${iconImgHtml(it.info.ic, 24, "wow-icon cursor-pointer", `data-tip-item="${it.id}" data-open-item="${it.id}"`)}
            <div class="min-w-0">
              <button data-open-item="${it.id}" data-tip-item="${it.id}" class="font-medium q-${it.info.q} hover:underline text-left cursor-pointer">${esc(it.info.name)}</button>
              <div class="text-[11px] text-[var(--muted-foreground)]">ID ${it.id}</div>
            </div>
          </div>
        </td>
        <td class="py-1.5 px-3 text-[var(--muted-foreground)]">${it.roles.join(", ") || "—"}</td>
        <td class="py-1.5 px-2 text-center whitespace-nowrap">${renderMiniSparklineSvg(it.id, state.house, "auto")}</td>
        <td class="py-1.5 px-3 text-right whitespace-nowrap">
          ${vBuy !== null ? `<span class="text-[var(--success)] font-medium">Compra ${fmtMoney(vBuy)}</span>` : "—"}
          ${it.info.sell > 0 ? `<div class="text-[var(--muted-foreground)]">Venta ${fmtMoney(it.info.sell)}</div>` : ""}
        </td>
        <td class="py-1.5 px-3 text-right whitespace-nowrap">
          <div>${m ? fmtMoney(m[0]) : "—"}</div>
          ${m && m[5] > 0 ? `<div class="text-[11px] text-[var(--muted-foreground)]">Hist: ${fmtMoneyPlain(m[5])}${m[8] != null && Math.abs(m[8]) >= 10 ? ` <span class="${m[8] > 0 ? "text-[var(--warning)]" : "text-[var(--link)]"}">(${m[8] > 0 ? "+" : ""}${Math.round(m[8])}% 24h)</span>` : ""}</div>` : ""}
        </td>
        <td class="py-1.5 px-3 text-right whitespace-nowrap">${m ? fmtMoney(m[1]) : "—"}</td>
        <td class="py-1.5 px-3 text-right font-mono tabular">${m ? (m[3] || 0).toLocaleString("es-ES") : "0"}</td>
        <td class="py-1.5 px-3 text-right">
          <div class="inline-flex items-center gap-1.5">
            <button data-open-item="${it.id}" title="Ver evolución de precio y perfil del ítem" aria-label="Ver gráfica de ${esc(it.info.name)}" class="prices-chart-btn">📈</button>
            <input data-edit-price="${it.id}" type="text" inputmode="text" placeholder="Ej: 2g 50s" title="Acepta formato 2g 50s 10c, 1.5g, 45s o cobres puros" value="${esc(manualDisplay)}"
              class="price-manual-input px-2 py-1 rounded-lg bg-[var(--content)] border ${manual !== undefined ? "border-[var(--warning)]" : "border-[var(--border)]"} text-right font-mono tabular text-xs focus:outline-none focus:border-[var(--primary)]" />
            ${manual !== undefined ? `<button data-clear-one="${it.id}" aria-label="Quitar precio manual de ${esc(it.info.name)}" class="text-xs px-1.5 py-1 rounded bg-[var(--content)] border border-[var(--border)] hover:border-[var(--error)] cursor-pointer">✕</button>` : ""}
          </div>
        </td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="8" class="p-6 text-center text-[var(--muted-foreground)]">No hay ítems que coincidan con este filtro.</td></tr>`;

  // Mobile cards (<768px) — zero horizontal overflow
  const mobileSlot = $("prices-mobile-cards");
  if (mobileSlot) {
    mobileSlot.innerHTML = shown.length ? shown.map(it => {
      const m = it.m;
      const manual = manuals[String(it.id)];
      const manualDisplay = manual !== undefined ? fmtMoneyPlain(manual) : "";
      const vBuy = (it.info.vendorSold && it.info.buy > 0) ? Math.round(it.info.buy / it.info.bqty) : null;
      return `
        <div class="mobile-item-card">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              ${iconImgHtml(it.info.ic, 28, "wow-icon cursor-pointer", `data-open-item="${it.id}"`)}
              <div class="min-w-0">
                <button data-open-item="${it.id}" class="font-bold text-xs q-${it.info.q} text-left cursor-pointer truncate block max-w-full">${esc(it.info.name)}</button>
                <div class="text-[11px] text-[var(--muted-foreground)]">${it.roles.join(" · ") || `ID ${it.id}`}${vBuy !== null ? ` · NPC ${fmtMoneyPlain(vBuy)}` : ""}</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${renderMiniSparklineSvg(it.id, state.house, "auto")}
              <button data-open-item="${it.id}" aria-label="Ver gráfica de ${esc(it.info.name)}" class="prices-chart-btn">📈</button>
            </div>
          </div>
          <div class="mobile-card-grid">
            <div>
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">AH Mín</div>
              <div class="font-bold">${m ? fmtMoney(m[0]) : "—"}</div>
            </div>
            <div>
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">AH P10</div>
              <div class="font-bold">${m ? fmtMoney(m[1]) : "—"}</div>
            </div>
            <div class="text-right">
              <div class="text-[10px] text-[var(--muted-foreground)] uppercase">Stock</div>
              <div class="font-mono tabular font-bold">${m ? (m[3] || 0).toLocaleString("es-ES") : "0"}</div>
            </div>
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-[11px]">
            <span class="text-[var(--muted-foreground)]">Manual:</span>
            <div class="flex items-center gap-1.5">
              <input data-edit-price="${it.id}" type="text" inputmode="text" placeholder="Ej: 2g 50s o cobres" value="${esc(manualDisplay)}"
                class="price-manual-input-mobile px-2 py-1 rounded-lg bg-[var(--content)] border ${manual !== undefined ? "border-[var(--warning)]" : "border-[var(--border)]"} text-right font-mono tabular text-xs" />
              ${manual !== undefined ? `<button data-clear-one="${it.id}" aria-label="Quitar precio manual" class="px-2 py-1 rounded bg-[var(--content)] border border-[var(--border)] cursor-pointer">✕</button>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("") : `<div class="p-6 text-center text-xs text-[var(--muted-foreground)]">No hay ítems que coincidan con este filtro.</div>`;
  }

  $("prices-pagination").innerHTML = `
    <span class="text-[var(--muted-foreground)]">Página ${pr.page} de ${totalPages} (${items.length.toLocaleString("es-ES")} ítems)</span>
    <div class="flex items-center gap-1.5">
      <button id="m-prev" ${pr.page <= 1 ? "disabled" : ""} class="px-2.5 py-1 rounded bg-[var(--content)] border border-[var(--border)] disabled:opacity-40 cursor-pointer">Anterior</button>
      <button id="m-next" ${pr.page >= totalPages ? "disabled" : ""} class="px-2.5 py-1 rounded bg-[var(--content)] border border-[var(--border)] disabled:opacity-40 cursor-pointer">Siguiente</button>
    </div>
  `;
  $("m-prev").onclick = () => { if (pr.page > 1) { pr.page--; renderPrices(onManualChange); } };
  $("m-next").onclick = () => { if (pr.page < totalPages) { pr.page++; renderPrices(onManualChange); } };

  const wireContainer = (container) => {
    if (!container) return;
    container.querySelectorAll("input[data-edit-price]").forEach(inp => {
      inp.onchange = () => applyManualPrice(inp.dataset.editPrice, inp.value);
    });
    container.querySelectorAll("[data-open-item]").forEach(el => {
      el.onclick = () => openItemModal(Number(el.dataset.openItem));
    });
    container.querySelectorAll("button[data-clear-one]").forEach(btn => {
      btn.onclick = () => applyManualPrice(btn.dataset.clearOne, "");
    });
  };
  wireContainer($("prices-tbody"));
  wireContainer(mobileSlot);
}
