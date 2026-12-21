// Application bootstrap, event wiring, idle prefetch & service worker registration
import { PROFS, CRAFT_PAIR_MAP, BASIC_STATIONS } from "./constants.js";
import {
  state,
  bumpVersion,
  savePrefs,
  saveRouteConfig,
  saveMarketCache,
  serializeRouteConfig,
} from "./state.js";
import {
  DATA,
  getStationsForProf,
  loadInitialData,
  ensureNamesEsLoaded,
  ensureTooltipsLoaded,
  ensureDailyHistLoaded,
  getMapsModule,
} from "./data-loader.js";
import { clearRouteCache, computeOptimalRoute } from "./optimizer.js";
import {
  fmtMoneyPlain,
  getItemInfo,
  getRecipeName,
  getRequiredToolsForRoute,
  getWaylaidCrateRates,
  getDisenchantEv,
  getRecipeHistMargin,
  evalRecipe,
  evalRecipeSafety,
  getMarketEntry,
  getAhStock,
  getItemSoldPerDay,
  skillProb,
  clearItemInfoCache,
} from "./pricing.js";
import { renderHeader, syncLivePrices } from "./ui-header.js";
import { initHoverTooltips, closeModal, openItemModal, openRecipeModal } from "./ui-modals.js";
import {
  renderRoute,
  applyGatherCompanion,
  renderRouteContextBar,
  renderRouteSideTabs,
  togglePointTableView,
} from "./ui-route.js";
import { renderProfit } from "./ui-profit.js";
import { renderPrices } from "./ui-prices.js";

const $ = (id) => document.getElementById(id);

function debounce(fn, ms = 120) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function requestSync() {
  return syncLivePrices(renderAll);
}

function goToProfit() {
  state.tab = "profit";
  renderAll();
  if (typeof window !== "undefined" && window.scrollTo) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function renderAll() {
  renderHeader(requestSync);
  if (state.tab === "route") {
    renderRoute(goToProfit);
  } else if (state.tab === "profit") {
    renderProfit();
  } else if (state.tab === "prices") {
    renderPrices(() => {
      renderHeader(requestSync);
    });
  }
}

function initWebTheme() {
  const saved = (() => {
    try { return localStorage.getItem("wow_forever_theme"); } catch { return null; }
  })();
  if (saved === "light") document.documentElement.classList.add("light");
  const btn = $("btn-theme-toggle");
  if (!btn) return;
  const upd = () => {
    const isLight = document.documentElement.classList.contains("light");
    btn.innerHTML = isLight
      ? `🌙 <span class="hdr-label-desktop">Oscuro</span>`
      : `☀️ <span class="hdr-label-desktop">Claro</span>`;
    btn.setAttribute("aria-label", isLight ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
  };
  upd();
  btn.onclick = () => {
    document.documentElement.classList.toggle("light");
    const isLight = document.documentElement.classList.contains("light");
    try { localStorage.setItem("wow_forever_theme", isLight ? "light" : "dark"); } catch {}
    upd();
  };
}

function wireEvents() {
  // Header controls
  const selHouse = $("sel-house");
  if (selHouse) selHouse.onchange = (e) => { state.house = e.target.value; savePrefs(); renderAll(); };

  const selMetric = $("sel-metric");
  if (selMetric) selMetric.onchange = (e) => { state.metric = Number(e.target.value); savePrefs(); renderAll(); };

  const selLang = $("sel-lang");
  if (selLang) {
    selLang.onchange = async (e) => {
      state.lang = e.target.value === "en" ? "en" : "es";
      clearItemInfoCache();
      bumpVersion("lang");
      savePrefs();
      if (state.lang === "es") {
        await ensureNamesEsLoaded();
        clearItemInfoCache();
        bumpVersion("lang");
      }
      renderAll();
    };
  }

  const btnSync = $("btn-sync-api");
  if (btnSync) btnSync.onclick = requestSync;

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      state.tab = btn.dataset.tab;
      renderAll();
    };
  });

  const btnProfitToRoute = $("btn-profit-to-route");
  if (btnProfitToRoute) {
    btnProfitToRoute.onclick = () => {
      state.tab = "route";
      renderAll();
      if (typeof window !== "undefined" && window.scrollTo) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
  }

  document.addEventListener("wf:header-sync", () => renderHeader(requestSync));

  // Route controls
  const updateRoute = (fn) => {
    fn();
    saveRouteConfig();
    renderRoute(goToProfit);
  };

  const rFrom = $("r-from");
  if (rFrom) {
    rFrom.onchange = (e) => updateRoute(() => {
      const f = Math.max(1, Math.min(299, Number(e.target.value) || 1));
      state.route.from = f;
      if ((Number(state.route.to) || 300) <= f) {
        state.route.to = Math.min(300, f + 1);
      }
    });
  }

  const rTo = $("r-to");
  if (rTo) {
    rTo.onchange = (e) => updateRoute(() => {
      const t = Math.max(2, Math.min(300, Number(e.target.value) || 300));
      state.route.to = t;
      if ((Number(state.route.from) || 1) >= t) {
        state.route.from = Math.max(1, t - 1);
      }
    });
  }

  document.querySelectorAll(".preset-range").forEach((b) => {
    b.onclick = () => updateRoute(() => {
      const [f, t] = b.dataset.range.split(",").map(Number);
      state.route.from = f;
      state.route.to = t;
    });
  });

  const rCharLvl = $("r-char-level");
  if (rCharLvl) rCharLvl.onchange = (e) => updateRoute(() => { state.route.charLevel = Math.max(1, Math.min(60, Number(e.target.value) || 60)); });

  const rWoRank = $("r-wo-rank");
  if (rWoRank) rWoRank.onchange = (e) => updateRoute(() => { state.route.workingOvertime = Number(e.target.value) || 0; });

  const rWoMode = $("r-wo-mode");
  if (rWoMode) rWoMode.onchange = (e) => updateRoute(() => { state.route.woMode = e.target.value; });

  const rBarter = $("r-bartering");
  if (rBarter) rBarter.onchange = (e) => updateRoute(() => { state.route.bartering = Number(e.target.value) || 0; });

  const btnOpenWiz = $("btn-open-wizard");
  if (btnOpenWiz) {
    btnOpenWiz.onclick = () => {
      state.route.wizardOpen = true;
      state.route.wizardStep = 1;
      renderRoute(goToProfit);
      if (typeof window !== "undefined" && window.scrollTo) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
  }

  const btnQuick = $("btn-toggle-quick-controls");
  if (btnQuick) {
    btnQuick.onclick = () => {
      state.route.quickControlsOpen = !state.route.quickControlsOpen;
      renderRouteContextBar();
    };
  }

  const btnShare = $("btn-share-route");
  if (btnShare) {
    btnShare.onclick = () => {
      const hash = "#route=" + encodeURIComponent(JSON.stringify(serializeRouteConfig()));
      try { history.replaceState(null, "", hash); } catch {}
      const url = typeof location !== "undefined" ? (location.href.split("#")[0] + hash) : hash;
      navigator.clipboard?.writeText(url).catch(() => {});
      btnShare.textContent = "¡Enlace copiado!";
      setTimeout(() => { btnShare.textContent = "🔗 Compartir"; }, 1800);
    };
  }

  const rAlgo = $("r-algo");
  if (rAlgo) rAlgo.onchange = (e) => updateRoute(() => { state.route.algo = e.target.value; });

  const rSupply = $("r-supply-mode");
  if (rSupply) {
    rSupply.onchange = (e) => updateRoute(() => {
      state.route.supplyMode = e.target.value === "self_found" ? "self_found" : "ah";
      state.route.gatherCompanion = state.route.supplyMode === "self_found" ? (CRAFT_PAIR_MAP[state.route.prof]?.source || "none") : "none";
      if (state.route.gatherCompanion !== "none") state.route.dualViewMode = "dual";
    });
  }

  const rComp = $("r-gather-companion");
  if (rComp) {
    rComp.onchange = (e) => updateRoute(() => {
      applyGatherCompanion(e.target.value);
      if (state.route.gatherCompanion !== "none") state.route.dualViewMode = "dual";
    });
  }

  const btnDual = $("btn-view-dual");
  if (btnDual) btnDual.onclick = () => updateRoute(() => { state.route.dualViewMode = "dual"; });

  const btnClassic = $("btn-view-classic");
  if (btnClassic) btnClassic.onclick = () => updateRoute(() => { state.route.dualViewMode = "classic"; });

  const rSpec = $("r-prof-spec");
  if (rSpec) rSpec.onchange = (e) => updateRoute(() => { state.route.profSpec = e.target.value || "none"; });

  const rDed = $("r-ded-study");
  if (rDed) rDed.onchange = (e) => updateRoute(() => { state.route.dedicatedStudyDays = Math.max(0, Number(e.target.value) || 0); });

  const rDedLow = $("r-ded-study-lowest");
  if (rDedLow) rDedLow.onchange = (e) => updateRoute(() => { state.route.dedicatedStudyIsLowest = e.target.checked; });

  const rDedMode = $("r-ded-study-mode");
  if (rDedMode) rDedMode.onchange = (e) => updateRoute(() => { state.route.dedicatedStudyMode = e.target.value === "best_case" ? "best_case" : "realistic"; });

  const rQuest = $("r-quest-pts");
  if (rQuest) rQuest.onchange = (e) => updateRoute(() => { state.route.questSkillPoints = Math.max(0, Math.min(30, Number(e.target.value) || 0)); });

  const rChef = $("r-master-chef");
  if (rChef) rChef.onchange = (e) => updateRoute(() => { state.route.masterChef = e.target.checked; });

  const rSalv = $("r-arcane-salvager");
  if (rSalv) rSalv.onchange = (e) => updateRoute(() => { state.route.arcaneSalvager = e.target.checked; });

  const rFavor = $("r-favor-gold");
  if (rFavor) rFavor.onchange = (e) => updateRoute(() => { state.route.priceFavorViaCrates = e.target.checked; });

  const rDeLvl = $("r-de-level");
  if (rDeLvl) rDeLvl.onchange = (e) => updateRoute(() => { state.route.useDisenchant1to50 = e.target.checked; });

  const rSell = $("r-sell");
  if (rSell) rSell.onchange = (e) => updateRoute(() => { state.route.sellMode = e.target.value; });

  const rInter = $("r-use-inter");
  if (rInter) rInter.onchange = (e) => updateRoute(() => { state.route.useIntermediates = e.target.checked; });

  const rVendorMats = $("r-vendor-mats");
  if (rVendorMats) rVendorMats.onchange = (e) => updateRoute(() => { state.route.vendorMats = e.target.checked; });

  const rOppFac = $("r-hide-opp-faction");
  if (rOppFac) rOppFac.onchange = (e) => updateRoute(() => { state.route.hideOppFaction = e.target.checked; });

  const rReqInf = $("r-exclude-reqinf");
  if (rReqInf) rReqInf.onchange = (e) => updateRoute(() => { state.route.excludeReqInf = e.target.checked; });

  const rExCd = $("r-exclude-cd");
  if (rExCd) rExCd.onchange = (e) => updateRoute(() => { state.route.excludeCooldowns = e.target.checked; });

  const btnStAll = $("btn-stations-all");
  if (btnStAll) {
    btnStAll.onclick = () => updateRoute(() => {
      for (const stName of getStationsForProf(state.route.prof).keys()) {
        state.route.allowedStations.add(stName);
      }
    });
  }

  const btnStBasic = $("btn-stations-basic");
  if (btnStBasic) {
    btnStBasic.onclick = () => updateRoute(() => {
      state.route.allowedStations = new Set([...BASIC_STATIONS]);
    });
  }

  const rMinProb = $("r-minprob");
  if (rMinProb) rMinProb.onchange = (e) => updateRoute(() => { state.route.minProb = Number(e.target.value); });

  const rTimeVal = $("r-time-val");
  if (rTimeVal) rTimeVal.onchange = (e) => updateRoute(() => { state.route.timeValue = Number(e.target.value) || 0; });

  const rShopConf = $("r-shop-conf");
  if (rShopConf) rShopConf.onchange = (e) => updateRoute(() => { state.route.shopConf = e.target.value; });

  const rMinRecStock = $("r-min-rec-stock");
  if (rMinRecStock) rMinRecStock.onchange = (e) => updateRoute(() => { state.route.minRecipeStock = Number(e.target.value) || 0; });

  const rMaxRecCost = $("r-max-rec-cost");
  if (rMaxRecCost) rMaxRecCost.onchange = (e) => updateRoute(() => { state.route.maxRecipeCost = Number(e.target.value); });

  const rMinSold = $("r-min-sold");
  if (rMinSold) rMinSold.onchange = (e) => updateRoute(() => { state.route.minSoldForAh = Number(e.target.value); });

  const rMktCap = $("r-market-cap");
  if (rMktCap) rMktCap.onchange = (e) => updateRoute(() => { state.route.marketCapDays = Number(e.target.value); });

  const btnResetOv = $("r-reset-overrides");
  if (btnResetOv) {
    btnResetOv.onclick = () => {
      state.knownRecipes.clear();
      state.excludedRecipes.clear();
      savePrefs();
      renderRoute(goToProfit);
    };
  }

  const btnPt = $("btn-toggle-point-table");
  if (btnPt) btnPt.onclick = () => togglePointTableView();

  const sideShop = $("side-tab-shop");
  if (sideShop) sideShop.onclick = () => { state.routeSideTab = "shop"; renderRouteSideTabs(); };

  const sideLearn = $("side-tab-learn");
  if (sideLearn) sideLearn.onclick = () => { state.routeSideTab = "learn"; renderRouteSideTabs(); };

  const btnCopyShop = $("btn-copy-shopping");
  if (btnCopyShop) {
    btnCopyShop.onclick = () => {
      const res = state.lastRouteResult;
      if (!res?.shoppingList) return;
      const lines = [];
      if (res.intermediatesList?.length) {
        lines.push("=== INTERMEDIOS A FABRICAR ===");
        for (const im of res.intermediatesList) lines.push(`${Math.ceil(im.qty)}x ${im.info.name}`);
      }
      const ahList = res.shoppingList.filter((m) => m.group !== "vendor");
      const npcList = res.shoppingList.filter((m) => m.group === "vendor");
      if (ahList.length) {
        lines.push("=== SUBASTA (AH) ===");
        for (const m of ahList) lines.push(`${Math.ceil(m.qty)}x ${m.info.name} (${fmtMoneyPlain(m.subtotal)})`);
      }
      if (npcList.length) {
        lines.push("=== VENDEDOR NPC ===");
        for (const m of npcList) lines.push(`${Math.ceil(m.qty)}x ${m.info.name} (${fmtMoneyPlain(m.subtotal)})`);
      }
      navigator.clipboard?.writeText(lines.join("\n")).catch(() => {});
      btnCopyShop.textContent = "¡Copiado!";
      setTimeout(() => { btnCopyShop.textContent = "Copiar"; }, 1500);
    };
  }

  // Profit explorer controls
  const pSearch = $("p-search");
  if (pSearch) {
    const onPSearch = debounce((val) => {
      state.profit.q = val;
      state.profit.page = 1;
      renderProfit();
    }, 120);
    pSearch.oninput = (e) => onPSearch(e.target.value);
  }

  const pValMode = $("p-val-mode");
  if (pValMode) pValMode.onchange = (e) => { state.profit.valMode = e.target.value; state.profit.page = 1; renderProfit(); };

  document.querySelectorAll(".p-preset").forEach((btn) => {
    btn.onclick = () => {
      const p = btn.dataset.ppreset;
      state.profit.preset = p;
      state.profit.page = 1;
      if (["safe_margin", "cheap_mats", "shortage", "healthy_up"].includes(p)) {
        state.profit.sort = "daily";
        state.profit.order = "desc";
        state.profit.sortNote = "Ordenado por Oro/día ↓";
      } else if (p === "cooldown") {
        state.profit.sort = "daily";
        state.profit.order = "desc";
        state.profit.sortNote = "Ordenado por Oro/día (CD) ↓";
      } else if (p === "de_shuffle") {
        state.profit.sort = "profit";
        state.profit.order = "desc";
        state.profit.sortNote = "Ordenado por Beneficio DE ↓";
      } else if (p === "mirage") {
        state.profit.sort = "profit";
        state.profit.order = "desc";
        state.profit.sortNote = "";
      } else {
        state.profit.sortNote = "";
      }
      renderProfit();
    };
  });

  const pMinSkill = $("p-min-skill");
  if (pMinSkill) pMinSkill.onchange = (e) => { state.profit.minSkill = Math.max(1, Math.min(300, Number(e.target.value) || 1)); state.profit.page = 1; renderProfit(); };

  const pMaxSkill = $("p-max-skill");
  if (pMaxSkill) pMaxSkill.onchange = (e) => { state.profit.maxSkill = Math.max(1, Math.min(300, Number(e.target.value) || 300)); state.profit.page = 1; renderProfit(); };

  const pSkillMode = $("p-skill-mode");
  if (pSkillMode) pSkillMode.onchange = (e) => { state.profit.skillMode = e.target.value; state.profit.page = 1; renderProfit(); };

  document.querySelectorAll(".p-preset-range").forEach((b) => {
    b.onclick = () => {
      const [lo, hi] = b.dataset.prange.split(",").map(Number);
      state.profit.minSkill = lo;
      state.profit.maxSkill = hi;
      if ($("p-min-skill")) $("p-min-skill").value = lo;
      if ($("p-max-skill")) $("p-max-skill").value = hi;
      state.profit.page = 1;
      renderProfit();
    };
  });

  const pAcq = $("p-acq");
  if (pAcq) pAcq.onchange = (e) => { state.profit.acq = e.target.value; state.profit.page = 1; renderProfit(); };

  const pMinSold = $("p-min-sold");
  if (pMinSold) pMinSold.onchange = (e) => { state.profit.minSold = Number(e.target.value) || 0; state.profit.page = 1; renderProfit(); };

  const pQual = $("p-quality");
  if (pQual) pQual.onchange = (e) => { state.profit.quality = e.target.value; state.profit.page = 1; renderProfit(); };

  const pForever = $("p-forever");
  if (pForever) pForever.onchange = (e) => { state.profit.forever = e.target.value; state.profit.page = 1; renderProfit(); };

  const pSpec = $("p-spec");
  if (pSpec) pSpec.onchange = (e) => { state.profit.spec = e.target.value; state.profit.page = 1; renderProfit(); };

  const pHideRep = $("p-hide-rep-bop");
  if (pHideRep) pHideRep.onchange = (e) => { state.profit.hideRepBop = e.target.checked; state.profit.page = 1; renderProfit(); };

  const pOnlyProf = $("p-only-profit");
  if (pOnlyProf) pOnlyProf.onchange = (e) => { state.profit.onlyProfit = e.target.checked; state.profit.page = 1; renderProfit(); };

  const pOnlyPriced = $("p-only-priced");
  if (pOnlyPriced) pOnlyPriced.onchange = (e) => { state.profit.onlyPriced = e.target.checked; state.profit.page = 1; renderProfit(); };

  const pAhCut = $("p-ah-cut");
  if (pAhCut) pAhCut.onchange = (e) => { state.profit.ahCut = e.target.checked; renderProfit(); };

  const pVendorMats = $("p-vendor-mats");
  if (pVendorMats) pVendorMats.onchange = (e) => { state.profit.vendorMats = e.target.checked; renderProfit(); };

  const pHideCd = $("p-hide-cd");
  if (pHideCd) pHideCd.onchange = (e) => { state.profit.hideCd = e.target.checked; state.profit.page = 1; renderProfit(); };

  document.querySelectorAll("th.p-sort").forEach((th) => {
    th.onclick = () => {
      const s = th.dataset.psort;
      if (state.profit.sort === s) state.profit.order = state.profit.order === "desc" ? "asc" : "desc";
      else {
        state.profit.sort = s;
        state.profit.order = (s === "name" || s === "req") ? "asc" : "desc";
      }
      state.profit.sortNote = "";
      renderProfit();
    };
  });

  // Prices editor controls
  const mSearch = $("m-search");
  if (mSearch) {
    const onMSearch = debounce((val) => {
      state.prices.q = val;
      state.prices.page = 1;
      renderPrices(() => renderHeader(requestSync));
    }, 120);
    mSearch.oninput = (e) => onMSearch(e.target.value);
  }

  const mFilter = $("m-filter");
  if (mFilter) mFilter.onchange = (e) => { state.prices.filter = e.target.value; state.prices.page = 1; renderPrices(() => renderHeader(requestSync)); };

  const mOnlyActive = $("m-only-active");
  if (mOnlyActive) mOnlyActive.onchange = (e) => { state.prices.onlyActive = e.target.checked; state.prices.page = 1; renderPrices(() => renderHeader(requestSync)); };

  const mClear = $("m-clear-edits");
  if (mClear) {
    mClear.onclick = () => {
      delete state.manualPrices[state.house];
      bumpVersion("manual");
      clearRouteCache();
      savePrefs();
      renderHeader(requestSync);
      renderPrices(() => renderHeader(requestSync));
    };
  }

  const mExport = $("m-export");
  if (mExport) {
    mExport.onclick = () => {
      const payload = {
        house: state.house,
        manualPrices: state.manualPrices[state.house] || {},
        liveMarket: state.liveMarket[state.house] || null,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `wow-forever-prices-house-${state.house}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
  }

  const mImport = $("m-import");
  if (mImport) {
    mImport.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const banner = $("api-banner");
        try {
          const obj = JSON.parse(reader.result);
          if (!obj || typeof obj !== "object" || (!obj.manualPrices && !obj.liveMarket)) {
            throw new Error("El archivo no contiene campos válidos (manualPrices o liveMarket).");
          }
          if (obj.manualPrices && typeof obj.manualPrices === "object") {
            state.manualPrices[state.house] = obj.manualPrices;
            bumpVersion("manual");
          }
          if (obj.liveMarket && typeof obj.liveMarket === "object") {
            state.liveMarket[state.house] = obj.liveMarket;
            bumpVersion("market");
          }
          clearRouteCache();
          savePrefs();
          saveMarketCache();
          renderAll();
          if (banner) {
            banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--success)]/10 border-[var(--success)]/40 text-[var(--success)]";
            banner.classList.remove("hidden");
            banner.textContent = `Precios importados correctamente desde ${file.name}.`;
          }
        } catch (err) {
          if (banner) {
            banner.className = "text-xs rounded-lg p-2.5 border bg-[var(--error)]/10 border-[var(--error)]/40 text-[var(--error)]";
            banner.classList.remove("hidden");
            banner.textContent = `Error al importar JSON: ${err.message || "formato inválido"}`;
          }
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    };
  }

  // Modal & global keyboard/outside-click handlers
  const modalClose = $("modal-close");
  if (modalClose) modalClose.onclick = closeModal;

  const modal = $("recipe-modal");
  if (modal) {
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };
  }

  document.addEventListener("click", (e) => {
    const hdrMenu = $("hdr-settings-menu");
    if (hdrMenu && hdrMenu.open && !hdrMenu.contains(e.target)) hdrMenu.open = false;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const m = $("recipe-modal");
    if (m && !m.classList.contains("hidden")) {
      closeModal();
      return;
    }
    const hdrMenu = $("hdr-settings-menu");
    if (hdrMenu && hdrMenu.open) {
      hdrMenu.open = false;
    }
  });
}

function registerAppApi() {
  if (typeof window === "undefined") return;
  window.__APP_API__ = {
    state,
    PROFS,
    DATA,
    get ZONE_MAPS() { return getMapsModule()?.ZONE_MAPS || null; },
    get EXPERT_GATHER_PHASES() { return getMapsModule()?.EXPERT_GATHER_PHASES || null; },
    renderZoneMapSvg: (...args) => getMapsModule()?.renderZoneMapSvg?.(...args) || "",
    openZoneMapModal: (...args) => getMapsModule()?.openZoneMapModal?.(...args),
    skillProb,
    evalRecipe,
    computeOptimalRoute,
    getWaylaidCrateRates,
    getDisenchantEv,
    getItemInfo,
    getRecipeName,
    getRequiredToolsForRoute,
    renderHeader: () => renderHeader(requestSync),
    renderRoute: () => renderRoute(goToProfit),
    renderProfit,
    renderPrices: () => renderPrices(() => renderHeader(requestSync)),
    applyGatherCompanion,
    getRecipeHistMargin,
    evalRecipeSafety,
    getMarketEntry,
    getAhStock,
    getItemSoldPerDay,
    openItemModal,
    openRecipeModal,
  };
}

function scheduleIdlePrefetch() {
  const run = () => {
    ensureTooltipsLoaded().catch(() => {});
    ensureDailyHistLoaded().catch(() => {});
  };
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 1200);
  }
}

async function boot() {
  initWebTheme();
  const loader = $("app-boot-loader");
  if (loader) loader.classList.remove("hidden");
  try {
    await loadInitialData();
    wireEvents();
    registerAppApi();
    initHoverTooltips();
    if (loader) loader.classList.add("hidden");
    renderAll();
    scheduleIdlePrefetch();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  } catch (err) {
    if (loader) {
      loader.textContent = "";
      const box = document.createElement("div");
      box.className = "px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--error)] text-[var(--error)] text-xs font-semibold";
      box.textContent = `Error cargando datos: ${err?.message || err}`;
      loader.appendChild(box);
    }
  }
}

boot();
