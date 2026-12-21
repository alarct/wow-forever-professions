// Tab 1: Guided Leveling Companion, Compact Wizard, Dual Roadmap & Gathering Guides
// Zero-lag surgical DOM updates for shopping checkboxes, step details, and point table!
import {
  PROFS,
  GATHER_PROFS,
  PROF_BY_SLUG,
  GATHER_BY_SLUG,
  CRAFT_PAIR_MAP,
  GATHER_COMPANION_META,
  VALID_COMPANIONS,
  PROF_SPECS,
  SPEC_BADGE_MAP,
  HOUSE_LABELS,
  ACQ_TYPES,
  PROF_RANKS,
  BASIC_STATIONS,
  PROF_WIZ_DESC,
  WIZ_ALGO_CARDS,
  ALGO_SHORT_LABELS,
} from "./constants.js";
import {
  state,
  hasSavedRouteConfig,
  getCheckedShopSet,
  getCheckedToolSet,
  saveRouteConfig,
  savePrefs,
} from "./state.js";
import {
  DATA,
  RECIPES_BY_PROF,
  getStationsForProf,
  ensureMapsLoaded,
  getMapsModule,
} from "./data-loader.js";
import {
  iconImgHtml,
  esc,
  fmtMoney,
  fmtMoneyPlain,
  fmtCooldown,
  fmtCooldownLong,
  fmtRealBatchTime,
  cdExplainText,
  getItemInfo,
  getRecipeName,
  getRankDisplayName,
  getRecipeVerBadge,
  getAhPrice,
  maxSkillForCharLevel,
  skillColor,
  countSafeMarginRecipes,
} from "./pricing.js";
import { computeOptimalRoute } from "./optimizer.js";
import { openItemModal, openRecipeModal } from "./ui-modals.js";

const $ = (id) => document.getElementById(id);

export function applyGatherCompanion(compId) {
  const cfg = state.route;
  const clean = VALID_COMPANIONS.has(compId) ? compId : "none";
  const natural = CRAFT_PAIR_MAP[cfg.prof]?.source || "none";
  cfg.gatherCompanion = clean;
  if (clean === "none") cfg.supplyMode = "ah";
  else if (clean === natural) cfg.supplyMode = "self_found";
  else cfg.supplyMode = "ah";
}

function openRouteRecipeModal(spellId) {
  openRecipeModal(spellId, {
    sourceTab: "route",
    vendorMats: state.route.vendorMats,
    ahCut: true,
    fromCheapLevel: state.route.algo === "cheap_level",
  });
}

function formatLearnPriceShort(learn) {
  if (learn.known) return "Ya la tienes";
  const label = learn.badge || "Receta";
  if (!learn.cost) return label;
  return `${label}: ${fmtMoneyPlain(learn.cost)}`;
}

function describeStepAction(st) {
  const r = st.ev.r;
  if (st.isGatherNode) {
    const uf = HOUSE_LABELS[state.house]?.faction;
    const zTxt = uf === "Alliance" ? st.ev.gatherBracket?.zonesA : (uf === "Horde" ? st.ev.gatherBracket?.zonesH : "");
    return { text: `Pica vetas en campo abierto${zTxt ? ` (${zTxt})` : ""} hasta desbloquear la siguiente fundición`, icon: "⛏️", tone: "text-[var(--success)] font-medium" };
  }
  if (st.isDisenchantStep) {
    return { text: "Desencanta equipo verde nv. 1–20 y guarda el Strange Dust para 50+", icon: "✨", tone: "text-[var(--primary)] font-medium" };
  }
  if (!r.make || !r.make[0]) {
    return { text: "Aplica los encantamientos y continúa al siguiente paso", icon: "✨", tone: "text-[var(--muted-foreground)]" };
  }
  if (st.reusedLaterQty > 0.5) {
    return { text: `Guárdalos: ya suben skill aquí y reutilizas ~${Math.ceil(st.reusedLaterQty)} u. en pasos posteriores`, icon: "📦", tone: "text-[var(--primary)] font-medium" };
  }
  if (state.route.sellMode === "none") {
    return { text: "Guárdalos o consúmelos (modo sin venta)", icon: "🎒", tone: "text-[var(--muted-foreground)]" };
  }
  if (st.ahUnits > 0.1 && st.vendorUnits > 0.1) {
    return { text: `Vende ~${Math.round(st.ahUnits)} en Subasta y el resto en NPC (recuperas ${fmtMoneyPlain(st.rev)})`, icon: "💰", tone: "text-[var(--success)] font-medium" };
  }
  if (st.ahUnits > 0.1) {
    return { text: `Vende en Subasta AH (recuperas ~${fmtMoneyPlain(st.rev)} · ${st.ev.soldPerDay.toFixed(1)}/d)`, icon: "💰", tone: "text-[var(--success)] font-medium" };
  }
  if (st.rev > 0) {
    return { text: `Vende al NPC al terminar (recuperas ${fmtMoneyPlain(st.rev)})`, icon: "🪙", tone: "text-[var(--muted-foreground)]" };
  }
  return { text: "Consumo propio / objeto ligado", icon: "🎒", tone: "text-[var(--muted-foreground)]" };
}

function syncRouteControls() {
  const cfg = state.route;
  $("r-from").value = cfg.from;
  $("r-to").value = cfg.to;
  $("r-char-level").value = cfg.charLevel;
  const cap = maxSkillForCharLevel(cfg.prof, cfg.charLevel);
  const pMeta = PROF_BY_SLUG[cfg.prof];
  const isPureGather = Boolean(GATHER_BY_SLUG[cfg.prof] && cfg.prof !== "mining");

  $("r-rank-cap-pill").textContent = pMeta?.secondary ? "Sec. (300)" : `Tope ${cap}`;
  $("r-rank-cap-pill").className = cap < cfg.to ? "text-[11px] text-[var(--warning)] font-semibold" : "text-[11px] text-[var(--muted-foreground)]";

  // Hide crafting-only controls when viewing pure gathering guides (Herbalism / Skinning / Fishing)
  const craftCtrlWrap = $("r-craft-only-controls");
  if (craftCtrlWrap) craftCtrlWrap.classList.toggle("hidden", isPureGather);
  const advBox = $("r-advanced-box");
  if (advBox) advBox.classList.toggle("hidden", isPureGather);
  const progBar = $("r-progress-bar");
  if (progBar) progBar.classList.toggle("hidden", isPureGather);

  const pairInfo = CRAFT_PAIR_MAP[cfg.prof];
  const supplyWrap = $("r-supply-wrap");
  const supplySel = $("r-supply-mode");
  if (supplyWrap && supplySel) {
    supplyWrap.classList.toggle("hidden", isPureGather || !pairInfo);
    const sfOpt = supplySel.querySelector('option[value="self_found"]');
    if (sfOpt && pairInfo) sfOpt.textContent = pairInfo.label;
    supplySel.value = cfg.supplyMode === "self_found" ? "self_found" : "ah";
  }

  const compWrap = $("r-companion-wrap");
  const compSel = $("r-gather-companion");
  if (compWrap && compSel) {
    compWrap.classList.toggle("hidden", isPureGather);
    const natSrc = pairInfo?.source || "none";
    compSel.querySelectorAll("option").forEach(opt => {
      if (opt.value === "cloth_drops" || opt.value === "disenchant") {
        opt.hidden = opt.value !== natSrc;
      }
    });
    const effComp = cfg.supplyMode === "self_found"
      ? natSrc
      : ((cfg.gatherCompanion && cfg.gatherCompanion !== "none" && cfg.gatherCompanion !== natSrc) ? cfg.gatherCompanion : "none");
    compSel.value = effComp;
  }

  const specList = PROF_SPECS[cfg.prof] || [];
  const specWrap = $("r-spec-wrap");
  const specSel = $("r-prof-spec");
  if (specWrap && specSel) {
    if (!isPureGather && specList.length > 0) {
      specWrap.classList.remove("hidden");
      const validIds = new Set(["none", "all", ...specList.map(sp => sp.id)]);
      if (!validIds.has(cfg.profSpec)) cfg.profSpec = "none";
      specSel.innerHTML =
        `<option value="none">Sin espec. (general)</option>` +
        specList.map(sp => `<option value="${sp.id}">${esc(sp.label)}</option>`).join("") +
        `<option value="all">Todas las espec.</option>`;
      specSel.value = cfg.profSpec || "none";
    } else {
      specWrap.classList.add("hidden");
      if (!specList.length) cfg.profSpec = "none";
    }
  }

  $("r-wo-rank").value = String(cfg.workingOvertime);
  $("r-wo-mode").value = cfg.woMode;
  $("r-bartering").value = String(cfg.bartering);
  if ($("r-ded-study")) $("r-ded-study").value = String(cfg.dedicatedStudyDays || 0);
  if ($("r-ded-study-lowest")) $("r-ded-study-lowest").checked = cfg.dedicatedStudyIsLowest !== false;
  if ($("r-ded-study-mode")) $("r-ded-study-mode").value = cfg.dedicatedStudyMode === "best_case" ? "best_case" : "realistic";
  if ($("r-quest-pts")) $("r-quest-pts").value = String(cfg.questSkillPoints || 0);
  if ($("r-master-chef-wrap") && $("r-master-chef")) {
    $("r-master-chef-wrap").classList.toggle("hidden", cfg.prof !== "cooking");
    $("r-master-chef").checked = Boolean(cfg.masterChef);
  }
  if ($("r-arcane-salvager-wrap") && $("r-arcane-salvager")) {
    $("r-arcane-salvager-wrap").classList.toggle("hidden", cfg.prof !== "enchanting");
    $("r-arcane-salvager").checked = Boolean(cfg.arcaneSalvager);
  }
  $("r-algo").value = cfg.algo;
  $("r-sell").value = cfg.sellMode;
  $("r-use-inter").checked = cfg.useIntermediates;
  $("r-vendor-mats").checked = cfg.vendorMats;
  $("r-hide-opp-faction").checked = cfg.hideOppFaction;
  $("r-exclude-reqinf").checked = cfg.excludeReqInf;
  $("r-exclude-cd").checked = cfg.excludeCooldowns;
  if ($("r-favor-gold")) $("r-favor-gold").checked = Boolean(cfg.priceFavorViaCrates);
  if ($("r-de-level-wrap") && $("r-de-level")) {
    $("r-de-level-wrap").classList.toggle("hidden", cfg.prof !== "enchanting");
    $("r-de-level").checked = Boolean(cfg.useDisenchant1to50);
  }
  $("r-minprob").value = String(cfg.minProb);
  $("r-time-val").value = String(cfg.timeValue);
  $("r-shop-conf").value = cfg.shopConf;
  $("r-min-rec-stock").value = String(cfg.minRecipeStock);
  $("r-max-rec-cost").value = String(cfg.maxRecipeCost);
  $("r-min-sold").value = String(cfg.minSoldForAh);
  $("r-market-cap").value = String(cfg.marketCapDays);

  document.querySelectorAll(".preset-range").forEach(b => {
    const [f, t] = b.dataset.range.split(",").map(Number);
    const match = cfg.from === f && cfg.to === t;
    b.className = `preset-range px-2 py-1 rounded-lg border cursor-pointer transition ${match ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}`;
  });

  const sStart = Math.max(1, Math.min(299, Number(cfg.from) || 1));
  const sEnd = Math.min(Math.max(sStart + 1, Number(cfg.to) || 300), cap);
  const donePct = ((sStart - 1) / 299) * 100;
  const spanPct = Math.max(1.5, ((sEnd - sStart) / 299) * 100);
  $("r-progress-bar").innerHTML = `
    <div class="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
      <span>Tramo planificado: <b class="text-[var(--foreground)]">${sStart} → ${sEnd}</b> (${sEnd - sStart} puntos)</span>
      <span class="hidden sm:inline font-mono tabular">Rangos: 75 Aprendiz · 150 Oficial · 225 Experto · 300 Artesano</span>
    </div>
    <div class="relative h-2 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
      <div class="absolute top-0 bottom-0 left-0 bg-[var(--success)]/30" style="width:${donePct.toFixed(1)}%"></div>
      <div class="absolute top-0 bottom-0 bg-[var(--primary)] rounded-full" style="left:${donePct.toFixed(1)}%;width:${spanPct.toFixed(1)}%"></div>
      <span class="absolute top-0 bottom-0 w-px bg-[var(--border)]" style="left:25%"></span>
      <span class="absolute top-0 bottom-0 w-px bg-[var(--border)]" style="left:50%"></span>
      <span class="absolute top-0 bottom-0 w-px bg-[var(--border)]" style="left:75%"></span>
    </div>
  `;

  const advNotes = [];
  if (cfg.supplyMode === "self_found" && !isPureGather) advNotes.push("Autoabastecido");
  if (cfg.profSpec && cfg.profSpec !== "none" && SPEC_BADGE_MAP[cfg.profSpec]) advNotes.push(SPEC_BADGE_MAP[cfg.profSpec].label);
  if (Number(cfg.dedicatedStudyDays || 0) > 0) advNotes.push(`Study ${cfg.dedicatedStudyDays}d`);
  if (cfg.prof === "enchanting" && cfg.useDisenchant1to50) advNotes.push("DE 1–50");
  if (cfg.workingOvertime > 0) advNotes.push(`WO ${cfg.workingOvertime}/5`);
  if (cfg.bartering > 0) advNotes.push(`Barter -${cfg.bartering}%`);
  if (cfg.sellMode !== "ah") advNotes.push(cfg.sellMode === "vendor" ? "Solo NPC" : "Sin venta");
  if (!cfg.useIntermediates) advNotes.push("Sin intermedios");
  if (!cfg.excludeCooldowns) advNotes.push("Incluye CDs");
  if (!cfg.priceFavorViaCrates) advNotes.push("Favor 0g");
  if (cfg.shopConf !== "p85") advNotes.push(cfg.shopConf === "p90" ? "P90" : "Media");
  const extraStations = [...cfg.allowedStations].filter(s => !BASIC_STATIONS.has(s)).length;
  if (extraStations > 0) advNotes.push(`+${extraStations} est.`);
  const ovCnt = state.knownRecipes.size + state.excludedRecipes.size;
  if (ovCnt > 0) advNotes.push(`${ovCnt} overrides`);
  const advBadge = $("r-adv-badge");
  if (advBadge) {
    if (advNotes.length) { advBadge.textContent = advNotes.join(" · "); advBadge.classList.remove("hidden"); }
    else advBadge.classList.add("hidden");
  }
}

export function renderRouteContextBar() {
  const sumEl = $("route-context-summary");
  const qcEl = $("route-quick-controls");
  const toggleBtn = $("btn-toggle-quick-controls");
  if (!sumEl) return;

  const cfg = state.route;
  const pMeta = PROF_BY_SLUG[cfg.prof] || PROFS[0];
  const isPureGather = Boolean(GATHER_BY_SLUG[cfg.prof] && cfg.prof !== "mining");
  const cap = maxSkillForCharLevel(cfg.prof, cfg.charLevel);
  const sStart = Math.max(1, Math.min(299, Number(cfg.from) || 1));
  const sEnd = Math.min(Math.max(sStart + 1, Number(cfg.to) || 300), cap);
  const hInfo = HOUSE_LABELS[state.house];

  const pills = [];
  if (hInfo) pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)]">${esc(hInfo.label)}</span>`);
  if (isPureGather) {
    pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--primary)]/12 border border-[var(--primary)]/35 text-[var(--primary)] font-semibold">Guía de recolección</span>`);
  } else {
    pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--primary)]/12 border border-[var(--primary)]/35 text-[var(--primary)] font-semibold">${esc(ALGO_SHORT_LABELS[cfg.algo] || cfg.algo)}</span>`);
    const natSrc = CRAFT_PAIR_MAP[cfg.prof]?.source || "none";
    const effComp = cfg.supplyMode === "self_found"
      ? natSrc
      : ((cfg.gatherCompanion && cfg.gatherCompanion !== "none" && cfg.gatherCompanion !== natSrc) ? cfg.gatherCompanion : "none");
    if (effComp !== "none" && GATHER_COMPANION_META[effComp]) {
      const isNat = effComp === natSrc;
      pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--success)]/12 border border-[var(--success)]/35 text-[var(--success)] font-semibold">${esc(GATHER_COMPANION_META[effComp].label)}${isNat ? " · Autoabastecido" : " · Financiación"}</span>`);
    } else {
      pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)]">🏪 Subasta (AH)</span>`);
    }
    if (cfg.profSpec && cfg.profSpec !== "none") {
      pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)]">${esc(SPEC_BADGE_MAP[cfg.profSpec]?.label || cfg.profSpec)}</span>`);
    }
    if (Number(cfg.dedicatedStudyDays || 0) > 0) {
      pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)]">📚 Study ${cfg.dedicatedStudyDays}d</span>`);
    }
    if (cfg.workingOvertime > 0) {
      pills.push(`<span class="px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)]">WO ${cfg.workingOvertime}/5</span>`);
    }
  }

  sumEl.innerHTML = `
    ${iconImgHtml(pMeta.ic, 36)}
    <div class="min-w-0 space-y-1">
      <div class="flex flex-wrap items-baseline gap-2">
        <h2 class="font-display text-base sm:text-lg font-bold leading-tight">${esc(pMeta.es)}</h2>
        <span class="text-xs font-mono tabular px-2 py-0.5 rounded-full bg-[var(--content)] border border-[var(--border)] font-semibold">${isPureGather ? "1 → 300" : `${sStart} → ${sEnd}`}</span>
        ${!isPureGather ? (cfg.charLevel < 60
          ? `<span class="text-[11px] text-[var(--muted-foreground)]">PJ nv.${cfg.charLevel}</span>`
          : `<span class="text-[11px] px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]" title="Ajusta tu nivel en Ajustes rápidos si aún no eres 60">PJ nv.60</span>`) : ""}
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">${pills.join("")}</div>
    </div>
  `;

  if (qcEl) qcEl.classList.toggle("hidden", !cfg.quickControlsOpen);
  if (toggleBtn) {
    toggleBtn.className = `px-3 py-1.5 rounded-lg border cursor-pointer font-semibold transition ${cfg.quickControlsOpen ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}`;
  }
}

function renderStationFilters() {
  const counts = getStationsForProf(state.route.prof);
  const list = [...counts.entries()].sort((a, b) => (a[0] === "" ? -1 : b[0] === "" ? 1 : b[1] - a[1]));
  const stationLabel = (s) => {
    if (!s) return "Sin estación";
    if (s === "Anvil") return "Yunque (Anvil)";
    if (s === "Forge") return "Forja (Forge)";
    if (s === "Cooking Fire") return "Hoguera";
    if (s === "Alchemy Lab") return "Lab. Alquimia";
    if (s === "Moonwell") return "Pozo Lunar (Moonwell)";
    return s;
  };
  $("r-station-filters").innerHTML = list.map(([stName, cnt]) => {
    const on = state.route.allowedStations.has(stName);
    return `
      <label class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer transition ${on ? "bg-[var(--card)] border-[var(--primary)] font-semibold text-[var(--foreground)]" : "bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)] opacity-70"}">
        <input data-station="${esc(stName)}" type="checkbox" ${on ? "checked" : ""} class="accent-[var(--primary)] cursor-pointer" />
        <span>${esc(stationLabel(stName))}</span>
        <span class="font-mono tabular text-[var(--muted-foreground)]">(${cnt})</span>
      </label>
    `;
  }).join("");

  $("r-station-filters").querySelectorAll("input[data-station]").forEach(cb => {
    cb.onchange = () => {
      const stName = cb.dataset.station;
      if (cb.checked) state.route.allowedStations.add(stName);
      else state.route.allowedStations.delete(stName);
      saveRouteConfig();
      renderRoute();
    };
  });
}

function renderRouteProfBar() {
  const prim = PROFS.filter(p => !p.secondary && !p.gathering);
  const sec = PROFS.filter(p => p.secondary);
  const gather = [PROFS.find(p => p.slug === "mining"), ...GATHER_PROFS].filter(Boolean);
  const btnHtml = (p, isGather = false) => {
    const active = state.route.prof === p.slug;
    return `
      <button data-rprof="${p.slug}" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition cursor-pointer ${active ? "bg-[var(--primary)]/15 border-[var(--primary)] text-[var(--foreground)] font-bold" : "bg-[var(--card)] border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]"}">
        ${iconImgHtml(p.ic, 18)}
        <span>${p.es}</span>
        ${isGather ? '<span class="text-[10px] opacity-75">Guía</span>' : ""}
      </button>
    `;
  };
  $("route-prof-bar").innerHTML =
    prim.map(p => btnHtml(p, false)).join("") +
    `<span class="hidden sm:inline-block h-5 w-px bg-[var(--border)] mx-0.5"></span>` +
    sec.map(p => btnHtml(p, false)).join("") +
    `<span class="hidden sm:inline-block h-5 w-px bg-[var(--border)] mx-0.5"></span>` +
    gather.map(p => btnHtml(p, p.slug !== "mining")).join("");

  $("route-prof-bar").querySelectorAll("button[data-rprof]").forEach(btn => {
    btn.onclick = () => {
      state.route.prof = btn.dataset.rprof;
      if (!PROF_SPECS[state.route.prof]) state.route.profSpec = "none";
      const nat = CRAFT_PAIR_MAP[state.route.prof]?.source || "none";
      if (state.route.supplyMode === "self_found") state.route.gatherCompanion = nat;
      else if ((state.route.gatherCompanion === "cloth_drops" || state.route.gatherCompanion === "disenchant") && state.route.gatherCompanion !== nat) {
        state.route.gatherCompanion = "none";
      }
      state.expandedSteps.clear();
      saveRouteConfig();
      renderRoute();
    };
  });
}

function renderAcqFilters() {
  const profCounts = {};
  for (const r of (RECIPES_BY_PROF.get(state.route.prof) || [])) {
    profCounts[r.acq] = (profCounts[r.acq] || 0) + 1;
  }
  $("r-acq-filters").innerHTML = ACQ_TYPES.map(t => {
    const on = state.route.allowedAcq.has(t.id);
    const cnt = profCounts[t.id] || 0;
    return `
      <label title="${esc(t.desc)}" class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer transition ${on ? "bg-[var(--card)] border-[var(--primary)] font-semibold text-[var(--foreground)]" : "bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)] opacity-75"}">
        <input data-acq="${t.id}" type="checkbox" ${on ? "checked" : ""} class="accent-[var(--primary)] cursor-pointer" />
        <span>${t.label}</span>
        <span class="font-mono tabular text-[var(--muted-foreground)]">(${cnt})</span>
      </label>
    `;
  }).join("");

  $("r-acq-filters").querySelectorAll("input[data-acq]").forEach(cb => {
    cb.onchange = () => {
      const id = cb.dataset.acq;
      if (cb.checked) state.route.allowedAcq.add(id);
      else state.route.allowedAcq.delete(id);
      saveRouteConfig();
      renderRoute();
    };
  });
}

export function renderRouteSideTabs() {
  const isShop = state.routeSideTab !== "learn";
  const tabShop = $("side-tab-shop");
  const tabLearn = $("side-tab-learn");
  if (tabShop && tabLearn) {
    tabShop.className = `side-tab-btn ${isShop ? "side-tab-active" : ""}`;
    tabLearn.className = `side-tab-btn ${!isShop ? "side-tab-active" : ""}`;
  }
  $("side-panel-shop")?.classList.toggle("hidden", !isShop);
  $("side-panel-learn")?.classList.toggle("hidden", isShop);
}

function renderMobileRouteBar(res) {
  const bar = $("mobile-route-bar");
  if (!bar) return;
  const shopSet = getCheckedShopSet(res.prof);
  const doneCnt = res.shoppingList.filter(m => shopSet.has(m.id)).length;
  const active = state.mobileRoutePanel || "steps";
  bar.innerHTML = `
    <button data-mrp="steps" class="mobile-route-btn ${active === "steps" ? "mobile-route-btn-active" : ""}">📋 Ruta (${res.steps.length})</button>
    <button data-mrp="shop" class="mobile-route-btn ${active === "shop" ? "mobile-route-btn-active" : ""}">🛒 Compra (${doneCnt}/${res.shoppingList.length})</button>
    <button data-mrp="learn" class="mobile-route-btn ${active === "learn" ? "mobile-route-btn-active" : ""}">📘 Recetas (${res.distinctRecipes})</button>
  `;
  bar.querySelectorAll("button[data-mrp]").forEach(btn => {
    btn.onclick = () => {
      const mode = btn.dataset.mrp;
      state.mobileRoutePanel = mode;
      if (mode === "shop") { state.routeSideTab = "shop"; renderRouteSideTabs(); }
      else if (mode === "learn") { state.routeSideTab = "learn"; renderRouteSideTabs(); }
      const targetId = mode === "steps" ? (res.isDualRoute && state.route.dualViewMode !== "classic" ? "route-dual-roadmap" : "route-steps-card") : "route-aside";
      bar.querySelectorAll("button[data-mrp]").forEach(b => b.classList.toggle("mobile-route-btn-active", b.dataset.mrp === mode));
      $(targetId)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    };
  });
}

// =========================================================================
// Compact Guided 3-Step Wizard (fits above the fold at 1440×900!)
// =========================================================================
let savedOnGoToProfit = null;

export function renderRouteWizard(onGoToProfit) {
  if (onGoToProfit) savedOnGoToProfit = onGoToProfit;
  else onGoToProfit = savedOnGoToProfit;
  const slot = $("guide-wizard");
  if (!slot) return;
  const cfg = state.route;
  const pMeta = PROF_BY_SLUG[cfg.prof] || PROFS[0];
  const isPureGather = Boolean(GATHER_BY_SLUG[cfg.prof] && cfg.prof !== "mining");
  if (isPureGather && cfg.wizardStep > 2) cfg.wizardStep = 2;
  const step = Math.max(1, Math.min(isPureGather ? 2 : 3, cfg.wizardStep || 1));
  cfg.wizardStep = step;

  const cap = maxSkillForCharLevel(cfg.prof, cfg.charLevel);
  const sStart = Math.max(1, Math.min(299, Number(cfg.from) || 1));
  const sEnd = Math.min(Math.max(sStart + 1, Number(cfg.to) || 300), cap);
  const donePct = ((sStart - 1) / 299) * 100;
  const spanPct = Math.max(2, ((sEnd - sStart) / 299) * 100);
  const rankInfo = [...PROF_RANKS].reverse().find(rk => cfg.charLevel >= rk.reqLvl) || PROF_RANKS[0];

  const stepPill = (n, title, disabled = false) => {
    const active = step === n;
    const done = step > n;
    return `
      <button data-wiz-step="${n}" ${disabled ? "disabled" : ""} class="text-left px-3 py-2 rounded-lg border transition ${active ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--foreground)]" : (done ? "border-[var(--border-accent)] bg-[var(--card)] text-[var(--foreground)]" : "border-[var(--border)] bg-[var(--card)]/60 text-[var(--muted-foreground)]")} ${disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer hover:border-[var(--primary)]"}">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="font-mono text-[10.5px] font-bold ${active ? "text-[var(--primary)]" : (done ? "text-[var(--success)]" : "")}">${done ? "✓ 0" + n : "0" + n}</span>
          <span class="h-1 flex-1 rounded-full ${active ? "bg-[var(--primary)]" : (done ? "bg-[var(--success)]" : "bg-[var(--border)]")}"></span>
        </div>
        <div class="text-xs font-semibold truncate">${esc(title)}</div>
      </button>
    `;
  };

  const renderProfCards = (list) => list.map(p => {
    const active = cfg.prof === p.slug;
    return `
      <button data-wiz-prof="${p.slug}" class="wiz-card ${active ? "wiz-card-active" : ""} p-2.5 text-left flex items-center gap-2.5 cursor-pointer">
        ${iconImgHtml(p.ic, 34)}
        <div class="min-w-0">
          <div class="font-bold text-xs sm:text-sm flex items-center gap-1.5">
            <span>${esc(p.es)}</span>
            ${active ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-[var(--primary)]/20 text-[var(--primary)]">Activa</span>' : ""}
          </div>
          <div class="text-[11px] text-[var(--muted-foreground)]">${esc(PROF_WIZ_DESC[p.slug] || p.name)}</div>
        </div>
      </button>
    `;
  }).join("");

  let bodyHtml = "";
  if (step === 1) {
    const primCraft = PROFS.filter(p => !p.secondary && !p.gathering);
    const secProfs = PROFS.filter(p => p.secondary);
    const gatherAll = [PROFS.find(p => p.slug === "mining"), ...GATHER_PROFS].filter(Boolean);
    bodyHtml = `
      <div class="panel-card p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 class="font-display text-base sm:text-lg font-bold">Paso 1 · ¿Qué profesión quieres subir?</h3>
            <p class="text-xs text-[var(--muted-foreground)]">12 guías: 6 de crafteo · 2 secundarias · 4 de recolección y fundición.</p>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Profesiones de crafteo</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">${renderProfCards(primCraft)}</div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div class="lg:col-span-5 space-y-1.5">
            <div class="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Secundarias</div>
            <div class="wiz-sec-grid">${renderProfCards(secProfs)}</div>
          </div>
          <div class="lg:col-span-7 space-y-1.5">
            <div class="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Recolección y Fundición</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${renderProfCards(gatherAll)}</div>
          </div>
        </div>

        <div class="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <button id="wiz-direct-go" class="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline cursor-pointer">Saltar intro e ir directo a la ruta</button>
          <button id="wiz-next-2" class="wiz-cta-primary">
            ${isPureGather ? "Siguiente: Reino y guía →" : "Siguiente: Tu nivel y tramo →"}
          </button>
        </div>
      </div>
    `;
  } else if (step === 2) {
    const rangePresets = [
      { f: 1, t: 300, title: "1–300 completo" },
      { f: 1, t: 75, title: "1–75 Aprendiz" },
      { f: 75, t: 150, title: "75–150 Oficial" },
      { f: 150, t: 225, title: "150–225 Experto" },
      { f: 225, t: 300, title: "225–300 Artesano" },
    ];
    const rankName = getRankDisplayName(rankInfo);
    const charNote = pMeta?.secondary
      ? `Secundaria: permite subir hasta <b>300</b> sin tope estricto.`
      : (cap < Number(cfg.to || 300)
        ? `<span class="text-[var(--warning)] font-semibold">Nv.${cfg.charLevel} limita a <b>${esc(rankName)} (${cap})</b>.</span>`
        : `Nv.${cfg.charLevel} → hasta <b>${esc(rankName)} (${cap})</b>.`);

    bodyHtml = `
      <div class="panel-card p-4 sm:p-5 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-display text-base sm:text-lg font-bold">Paso 2 · ¿Desde qué nivel empiezas?</h3>
            <p class="text-xs text-[var(--muted-foreground)]">Ajusta el tramo, el tope por nivel de personaje y tu reino (también editable arriba).</p>
          </div>
          <div class="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--content)] border border-[var(--border)] text-xs font-semibold shrink-0">
            ${iconImgHtml(pMeta.ic, 20)}
            <span>${esc(pMeta.es)}</span>
          </div>
        </div>

        ${isPureGather ? `
          <div class="p-3.5 rounded-xl bg-[var(--content)]/70 border border-[var(--border)] text-xs">
            <b>${esc(pMeta.es)}</b> es una guía de recolección por zonas de <b>1 a 300</b> con mapas interactivos por facción. Elige tu reino y ábrela directamente.
          </div>
        ` : `
          <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div class="md:col-span-8 p-4 rounded-xl bg-[var(--content)]/55 border border-[var(--border)] space-y-3">
              <div class="text-xs font-bold">Habilidad de la profesión (1–300)</div>
              <div class="flex flex-wrap items-center gap-3">
                <label class="flex items-center gap-2 text-xs">
                  <span class="text-[var(--muted-foreground)]">Desde</span>
                  <input id="wiz-from" type="number" min="1" max="299" value="${sStart}" class="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono tabular text-sm font-bold text-center" />
                </label>
                <span class="text-[var(--muted-foreground)] font-bold">→</span>
                <label class="flex items-center gap-2 text-xs">
                  <span class="text-[var(--muted-foreground)]">Hasta</span>
                  <input id="wiz-to" type="number" min="2" max="300" value="${Math.max(sStart + 1, Number(cfg.to) || 300)}" class="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono tabular text-sm font-bold text-center" />
                </label>
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${rangePresets.map(rp => {
                  const on = Number(cfg.from) === rp.f && Number(cfg.to) === rp.t;
                  return `<button data-wiz-range="${rp.f},${rp.t}" class="px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition ${on ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]"}">${rp.title}</button>`;
                }).join("")}
              </div>
              <div class="space-y-1">
                <div class="flex justify-between text-[11px] text-[var(--muted-foreground)]">
                  <span>Tramo: <b class="text-[var(--foreground)]">${sStart} → ${sEnd}</b> (${sEnd - sStart} puntos)</span>
                  <span class="font-mono tabular">75 · 150 · 225 · 300</span>
                </div>
                <div class="relative h-2 rounded-full bg-[var(--card)] border border-[var(--border)] overflow-hidden">
                  <div class="absolute top-0 bottom-0 left-0 bg-[var(--success)]/30" style="width:${donePct.toFixed(1)}%"></div>
                  <div class="absolute top-0 bottom-0 bg-[var(--primary)] rounded-full" style="left:${donePct.toFixed(1)}%;width:${spanPct.toFixed(1)}%"></div>
                </div>
              </div>
            </div>

            <div class="md:col-span-4 p-4 rounded-xl bg-[var(--content)]/55 border border-[var(--border)] space-y-2">
              <div class="text-xs font-bold">Nivel de personaje (1–60)</div>
              <label class="flex items-center gap-2">
                <input id="wiz-char-level" type="number" min="1" max="60" value="${cfg.charLevel}" class="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono tabular text-sm font-bold text-center" />
                <span class="text-xs text-[var(--muted-foreground)]">tope rango</span>
              </label>
              <div class="flex flex-wrap gap-1">
                ${[15, 25, 35, 60].map(lv => {
                  const on = Number(cfg.charLevel) === lv;
                  return `<button data-wiz-clvl="${lv}" class="px-2 py-0.5 rounded border text-[11px] font-mono tabular cursor-pointer transition ${on ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]"}">Nv.${lv}</button>`;
                }).join("")}
              </div>
              <p class="text-[11px] text-[var(--muted-foreground)] leading-snug">${charNote}</p>
            </div>
          </div>
        `}

        <div class="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span class="font-semibold text-[var(--muted-foreground)]">Reino / Facción:</span>
          ${Object.entries(HOUSE_LABELS).map(([hk, info]) => {
            const active = state.house === hk;
            const icon = info.faction === "Horde" ? "⚔️" : "🛡️";
            return `<button data-wiz-house="${hk}" class="px-3 py-1.5 rounded-lg border cursor-pointer font-semibold transition ${active ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}">${icon} ${esc(info.label)}</button>`;
          }).join("")}
        </div>

        <div class="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <button id="wiz-back-1" class="px-3.5 py-2 rounded-xl bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-xs font-semibold cursor-pointer">← Cambiar profesión</button>
          ${isPureGather
            ? `<button id="wiz-generate-btn" class="wiz-cta-primary">Ver guía de recolección →</button>`
            : `<button id="wiz-next-3" class="wiz-cta-primary">Siguiente: Estrategia y ruta →</button>`}
        </div>
      </div>
    `;
  } else {
    const pairInfo = CRAFT_PAIR_MAP[cfg.prof];
    const natSrc = pairInfo?.source || "none";
    const effComp = cfg.supplyMode === "self_found"
      ? natSrc
      : ((cfg.gatherCompanion && cfg.gatherCompanion !== "none" && cfg.gatherCompanion !== natSrc) ? cfg.gatherCompanion : "none");
    const crossCompanions = ["mining", "herbalism", "skinning", "fishing"].filter(c => c !== natSrc && cfg.prof !== c);
    const specs = PROF_SPECS[cfg.prof] || [];
    const hLabel = HOUSE_LABELS[state.house]?.label || state.house;
    const supplySummary = effComp !== "none" && GATHER_COMPANION_META[effComp]
      ? `${GATHER_COMPANION_META[effComp].short}${effComp === natSrc ? " (Hoja doble autoabastecida)" : " (Hoja doble + financiación)"}`
      : "Solo crafteo (Subasta AH)";

    bodyHtml = `
      <div class="panel-card p-4 sm:p-5 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-display text-base sm:text-lg font-bold">Paso 3 · ¿Cómo prefieres subir ${esc(pMeta.es)}?</h3>
            <p class="text-xs text-[var(--muted-foreground)]">Combina crafteo y recolección con mapas por zona o optimiza comprando en Subasta.</p>
          </div>
          <div class="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--content)] border border-[var(--border)] text-xs font-semibold shrink-0">
            ${iconImgHtml(pMeta.ic, 20)}
            <span>${esc(pMeta.es)} · ${sStart}→${sEnd}</span>
          </div>
        </div>

        <div class="space-y-2">
          <div class="text-xs font-bold">A · Materiales y hoja de ruta doble</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button data-wiz-companion="none" class="wiz-card ${effComp === "none" ? "wiz-card-active" : ""} p-3 text-left space-y-0.5 cursor-pointer">
              <div class="text-xs font-bold">🏪 Solo Crafteo (Subasta AH)</div>
              <div class="text-[11px] text-[var(--muted-foreground)]">Compra materiales al mejor precio actual o en NPC.</div>
            </button>
            ${pairInfo ? `
              <button data-wiz-companion="${esc(natSrc)}" class="wiz-card ${effComp === natSrc ? "wiz-card-active" : ""} p-3 text-left space-y-0.5 cursor-pointer">
                <div class="text-xs font-bold flex items-center justify-between gap-2">
                  <span>🗺️ Doble · ${esc(pMeta.es)} + ${esc(pairInfo.short)}</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[var(--success)]/18 text-[var(--success)] font-semibold">Sinergia</span>
                </div>
                <div class="text-[11px] text-[var(--muted-foreground)]">Zonas con mapas + pasos de crafteo autoabastecidos.</div>
              </button>
            ` : ""}
          </div>
          ${crossCompanions.length ? `
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span class="text-[11px] text-[var(--muted-foreground)]">Financiar con otra recolección:</span>
              ${crossCompanions.map(cid => {
                const cm = GATHER_COMPANION_META[cid];
                const on = effComp === cid;
                return `<button data-wiz-companion="${cid}" class="px-2.5 py-1 rounded-lg border cursor-pointer transition ${on ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}">${esc(cm.label)}</button>`;
              }).join("")}
            </div>
          ` : ""}
        </div>

        <div class="space-y-2">
          <div class="text-xs font-bold">B · Objetivo de la ruta</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${WIZ_ALGO_CARDS.map(ac => {
              const active = cfg.algo === ac.id;
              return `
                <button data-wiz-algo="${ac.id}" class="wiz-card ${active ? "wiz-card-active" : ""} p-3 text-left space-y-0.5 cursor-pointer">
                  <div class="text-xs font-bold flex items-center justify-between gap-2">
                    <span>${esc(ac.title)}</span>
                    ${ac.rec ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-[var(--primary)]/18 text-[var(--primary)] font-semibold">Recomendado</span>' : ""}
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)]">${esc(ac.desc)}</div>
                </button>
              `;
            }).join("")}
          </div>
          <details class="pt-0.5 text-xs" ${(cfg.algo === "dp" || cfg.algo === "marginal") ? "open" : ""}>
            <summary class="cursor-pointer text-[11px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] select-none">Ver otros objetivos avanzados ▾</summary>
            <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button data-wiz-algo="dp" class="wiz-card ${cfg.algo === "dp" ? "wiz-card-active" : ""} p-2.5 text-left space-y-0.5 cursor-pointer">
                <div class="font-bold">Ganar oro máximo (óptimo neto)</div>
                <div class="text-[11px] text-[var(--muted-foreground)]">Prioriza el mayor retorno vendiendo en AH sin penalizar tiempo.</div>
              </button>
              <button data-wiz-algo="marginal" class="wiz-card ${cfg.algo === "marginal" ? "wiz-card-active" : ""} p-2.5 text-left space-y-0.5 cursor-pointer">
                <div class="font-bold">Sin coste de recetas (ya las tengo)</div>
                <div class="text-[11px] text-[var(--muted-foreground)]">Ignora el precio de compra de patrones porque ya las conoces.</div>
              </button>
            </div>
          </details>
        </div>

        <details class="p-3 rounded-xl bg-[var(--content)]/55 border border-[var(--border)] text-xs" ${(specs.length && cfg.profSpec !== "none") || cfg.dedicatedStudyDays > 0 || cfg.workingOvertime > 0 || cfg.bartering > 0 || cfg.useDisenchant1to50 || cfg.masterChef || cfg.arcaneSalvager ? "open" : ""}>
          <summary class="cursor-pointer font-semibold flex items-center justify-between gap-2 select-none">
            <span>⚙️ Opciones de WoW Forever (especialización, Dedicated Study, talentos)</span>
            <span class="text-[11px] font-normal text-[var(--muted-foreground)]">Opcional ▾</span>
          </summary>
          <div class="pt-3 space-y-2.5">
            ${specs.length ? `
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[var(--muted-foreground)] font-medium mr-1">Especialización:</span>
                <button data-wiz-spec="none" class="px-2.5 py-1 rounded-lg border cursor-pointer ${cfg.profSpec === "none" ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)]"}">Ninguna</button>
                ${specs.map(sp => `<button data-wiz-spec="${sp.id}" class="px-2.5 py-1 rounded-lg border cursor-pointer ${cfg.profSpec === sp.id ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)]"}">${esc(sp.label)}</button>`).join("")}
                <button data-wiz-spec="all" class="px-2.5 py-1 rounded-lg border cursor-pointer ${cfg.profSpec === "all" ? "preset-chip-active" : "bg-[var(--card)] border-[var(--border)]"}">Todas</button>
              </div>
            ` : ""}
            ${cfg.prof === "enchanting" ? `
              <label class="flex items-center gap-2 cursor-pointer">
                <input id="wiz-de-level" type="checkbox" ${cfg.useDisenchant1to50 ? "checked" : ""} class="accent-[var(--primary)]" />
                <span>Subir 1–50 desencantando equipo verde barato (reutiliza polvo en 50+).</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input id="wiz-arcane-salvager" type="checkbox" ${cfg.arcaneSalvager ? "checked" : ""} class="accent-[var(--primary)]" />
                <span>Talento Arcane Salvager (+25% valor esperado DE).</span>
              </label>
            ` : ""}
            ${cfg.prof === "cooking" ? `
              <label class="flex items-center gap-2 cursor-pointer">
                <input id="wiz-master-chef" type="checkbox" ${cfg.masterChef ? "checked" : ""} class="accent-[var(--primary)]" />
                <span>Talento Master Chef (+15% producción).</span>
              </label>
            ` : ""}
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label class="flex items-center justify-between gap-2 bg-[var(--card)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
                <span class="text-[var(--muted-foreground)]">Study (+1/d):</span>
                <select id="wiz-study-sel" class="bg-[var(--card)] font-semibold focus:outline-none cursor-pointer">
                  ${[0,3,7,14,30].map(d => `<option value="${d}" ${Number(cfg.dedicatedStudyDays || 0) === d ? "selected" : ""}>${d === 0 ? "0 días" : `${d} días`}</option>`).join("")}
                </select>
              </label>
              <label class="flex items-center justify-between gap-2 bg-[var(--card)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
                <span class="text-[var(--muted-foreground)]">Working OT:</span>
                <select id="wiz-wo" class="bg-[var(--card)] font-semibold focus:outline-none cursor-pointer">
                  ${[0,1,2,3,4,5].map(v => `<option value="${v}" ${Number(cfg.workingOvertime) === v ? "selected" : ""}>${v}/5 (+${v * 4}%)</option>`).join("")}
                </select>
              </label>
              <label class="flex items-center justify-between gap-2 bg-[var(--card)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
                <span class="text-[var(--muted-foreground)]">Bartering:</span>
                <select id="wiz-barter" class="bg-[var(--card)] font-semibold focus:outline-none cursor-pointer">
                  ${[0,5,10].map(v => `<option value="${v}" ${Number(cfg.bartering) === v ? "selected" : ""}>-${v}% NPC</option>`).join("")}
                </select>
              </label>
            </div>
          </div>
        </details>

        <div class="spotlight-card p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-0.5 text-xs min-w-0">
            <div class="font-bold text-[var(--foreground)]">${esc(pMeta.es)} · Skill ${sStart} → ${sEnd}</div>
            <div class="text-[var(--muted-foreground)] truncate">${esc(supplySummary)} · ${esc(ALGO_SHORT_LABELS[cfg.algo] || cfg.algo)} · ${esc(hLabel)}</div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button id="wiz-back-2" class="px-3.5 py-2 rounded-xl bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-xs font-semibold cursor-pointer">← Volver</button>
            <button id="wiz-generate-btn" class="wiz-cta-primary">${effComp !== "none" ? "Ver hoja de ruta doble →" : "Ver mi hoja de ruta →"}</button>
          </div>
        </div>
      </div>
    `;
  }

  // Unified exact safe_margin count matching the Profitability tab!
  const safeProfitCount = countSafeMarginRecipes();
  const resumeBtnHtml = hasSavedRouteConfig
    ? `<button id="wiz-quick-resume" class="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] text-xs font-semibold cursor-pointer transition shrink-0">Continuar ${esc(pMeta.es)} ${sStart}→${sEnd} →</button>`
    : "";

  slot.innerHTML = `
    <div class="wiz-shortcut-bar">
      <div class="flex flex-wrap items-center gap-2 text-xs min-w-0">
        <span class="font-bold text-[var(--foreground)]">📈 ¿Buscas ganar oro hoy en AH?</span>
        ${safeProfitCount > 0 ? `<span class="px-2 py-0.5 rounded-full badge-safe text-[11px] font-semibold">🔒 ${safeProfitCount} seguras</span>` : ""}
        <button id="wiz-goto-profit" type="button" class="text-[var(--primary)] font-bold hover:underline cursor-pointer">Abrir Rentabilidad →</button>
      </div>
      ${resumeBtnHtml}
    </div>

    <div class="grid grid-cols-3 gap-2">
      ${stepPill(1, "Profesión", false)}
      ${stepPill(2, "Nivel y reino", false)}
      ${stepPill(3, isPureGather ? "Guía directa" : "Estrategia y ruta", isPureGather)}
    </div>

    ${bodyHtml}
  `;

  const closeWizardAndShow = () => {
    cfg.wizardOpen = false;
    saveRouteConfig();
    renderRoute();
    window.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  slot.querySelectorAll("button[data-wiz-step]").forEach(b => {
    b.onclick = () => {
      const target = Number(b.dataset.wizStep) || 1;
      if (isPureGather && target > 2) return;
      cfg.wizardStep = target;
      renderRouteWizard(onGoToProfit);
    };
  });
  if ($("wiz-quick-resume")) $("wiz-quick-resume").onclick = closeWizardAndShow;
  if ($("wiz-goto-profit")) {
    $("wiz-goto-profit").onclick = () => {
      if (onGoToProfit) onGoToProfit();
    };
  }
  if ($("wiz-direct-go")) $("wiz-direct-go").onclick = closeWizardAndShow;
  if ($("wiz-next-2")) $("wiz-next-2").onclick = () => { cfg.wizardStep = 2; renderRouteWizard(onGoToProfit); };
  if ($("wiz-back-1")) $("wiz-back-1").onclick = () => { cfg.wizardStep = 1; renderRouteWizard(onGoToProfit); };
  if ($("wiz-next-3")) $("wiz-next-3").onclick = () => { cfg.wizardStep = 3; renderRouteWizard(onGoToProfit); };
  if ($("wiz-back-2")) $("wiz-back-2").onclick = () => { cfg.wizardStep = 2; renderRouteWizard(onGoToProfit); };
  if ($("wiz-generate-btn")) $("wiz-generate-btn").onclick = closeWizardAndShow;

  slot.querySelectorAll("button[data-wiz-prof]").forEach(b => {
    b.onclick = () => {
      cfg.prof = b.dataset.wizProf;
      if (!PROF_SPECS[cfg.prof]) cfg.profSpec = "none";
      const nat = CRAFT_PAIR_MAP[cfg.prof]?.source || "none";
      if (cfg.supplyMode === "self_found") cfg.gatherCompanion = nat;
      else if ((cfg.gatherCompanion === "cloth_drops" || cfg.gatherCompanion === "disenchant") && cfg.gatherCompanion !== nat) {
        cfg.gatherCompanion = "none";
      }
      state.expandedSteps.clear();
      saveRouteConfig();
      renderRouteWizard(onGoToProfit);
    };
  });

  if ($("wiz-from")) $("wiz-from").onchange = e => {
    cfg.from = Math.max(1, Math.min(299, Number(e.target.value) || 1));
    if (cfg.to <= cfg.from) cfg.to = Math.min(300, cfg.from + 1);
    saveRouteConfig(); renderRouteWizard(onGoToProfit);
  };
  if ($("wiz-to")) $("wiz-to").onchange = e => {
    cfg.to = Math.max(Math.min(300, (Number(cfg.from) || 1) + 1), Math.min(300, Number(e.target.value) || 300));
    saveRouteConfig(); renderRouteWizard(onGoToProfit);
  };
  if ($("wiz-char-level")) $("wiz-char-level").onchange = e => {
    cfg.charLevel = Math.max(1, Math.min(60, Number(e.target.value) || 60));
    saveRouteConfig(); renderRouteWizard(onGoToProfit);
  };
  slot.querySelectorAll("button[data-wiz-clvl]").forEach(b => {
    b.onclick = () => { cfg.charLevel = Number(b.dataset.wizClvl) || 60; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  });
  slot.querySelectorAll("button[data-wiz-range]").forEach(b => {
    b.onclick = () => {
      const [f, t] = b.dataset.wizRange.split(",").map(Number);
      cfg.from = f; cfg.to = t;
      saveRouteConfig(); renderRouteWizard(onGoToProfit);
    };
  });
  slot.querySelectorAll("button[data-wiz-house]").forEach(b => {
    b.onclick = () => {
      state.house = b.dataset.wizHouse;
      savePrefs();
      document.dispatchEvent(new CustomEvent("wf:header-sync"));
      renderRouteWizard(onGoToProfit);
    };
  });
  slot.querySelectorAll("button[data-wiz-companion]").forEach(b => {
    b.onclick = () => {
      applyGatherCompanion(b.dataset.wizCompanion);
      if (cfg.gatherCompanion !== "none") cfg.dualViewMode = "dual";
      saveRouteConfig(); renderRouteWizard(onGoToProfit);
    };
  });
  slot.querySelectorAll("button[data-wiz-algo]").forEach(b => {
    b.onclick = () => { cfg.algo = b.dataset.wizAlgo; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  });
  slot.querySelectorAll("button[data-wiz-spec]").forEach(b => {
    b.onclick = () => { cfg.profSpec = b.dataset.wizSpec || "none"; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  });
  if ($("wiz-study-sel")) $("wiz-study-sel").onchange = e => { cfg.dedicatedStudyDays = Number(e.target.value) || 0; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  if ($("wiz-de-level")) $("wiz-de-level").onchange = e => { cfg.useDisenchant1to50 = Boolean(e.target.checked); saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  if ($("wiz-master-chef")) $("wiz-master-chef").onchange = e => { cfg.masterChef = Boolean(e.target.checked); saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  if ($("wiz-arcane-salvager")) $("wiz-arcane-salvager").onchange = e => { cfg.arcaneSalvager = Boolean(e.target.checked); saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  if ($("wiz-wo")) $("wiz-wo").onchange = e => { cfg.workingOvertime = Number(e.target.value) || 0; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
  if ($("wiz-barter")) $("wiz-barter").onchange = e => { cfg.bartering = Number(e.target.value) || 0; saveRouteConfig(); renderRouteWizard(onGoToProfit); };
}

// =========================================================================
// Gathering Guide (Lazy-loads maps-data.js)
// =========================================================================
function renderGatherGuide(res) {
  const slot = $("view-route-gather");
  if (!slot) return;
  const pMeta = PROF_BY_SLUG[res.prof];
  const g = res.guide;
  const pairSlug = pMeta?.pairCraft || g?.pairCraft;
  const pairMeta = pairSlug ? PROF_BY_SLUG[pairSlug] : null;
  const userFaction = HOUSE_LABELS[state.house]?.faction || "Horde";

  if (!g || !(g.brackets || []).length) {
    slot.innerHTML = `<div class="panel-card p-6 text-center text-xs text-[var(--muted-foreground)]">Sin datos de guía de recolección para ${esc(pMeta?.es || res.prof)}.</div>`;
    return;
  }

  const mapsMod = getMapsModule();
  if (!mapsMod) {
    slot.innerHTML = `<div class="panel-card p-6 text-center text-xs text-[var(--muted-foreground)]">Cargando mapas tácticos de ${esc(pMeta?.es || res.prof)}…</div>`;
    ensureMapsLoaded().then(mod => {
      if (mod && state.tab === "route" && state.lastRouteResult?.prof === res.prof) {
        renderGatherGuide(res);
      }
    });
    return;
  }

  const expertPhases = mapsMod.EXPERT_GATHER_PHASES[res.prof] || [];
  let totalEstValue = 0;
  const bracketCards = g.brackets.map((b, idx) => {
    let bVal = 0;
    const yieldChips = (b.yields || []).map(([id, qty]) => {
      const info = getItemInfo(id);
      const ahp = getAhPrice(id) || 0;
      bVal += ahp * qty;
      return `
        <button data-open-item="${id}" data-tip-item="${id}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer transition">
          ${iconImgHtml(info.ic, 16)}
          <span class="font-mono tabular font-bold">~${qty}×</span>
          <span class="q-${info.q}">${esc(info.name)}</span>
          ${ahp > 0 ? `<span class="text-[11px] text-[var(--muted-foreground)]">(${fmtMoneyPlain(ahp * qty)})</span>` : ""}
        </button>
      `;
    }).join("");
    totalEstValue += bVal;
    const tip = b.smeltTip || b.lureTip || "";
    const ph = expertPhases[idx] || expertPhases.find(ep => ep.gatherFrom < b.to && ep.gatherTo > b.from) || null;
    const facZones = ph ? (userFaction === "Alliance" ? ph.zonesA : ph.zonesH) : [];
    const pKey = `gather:${res.prof}:${idx}`;
    const activeZId = (facZones.some(z => z.id === state.route.selectedPhaseZone[pKey]) ? state.route.selectedPhaseZone[pKey] : facZones[0]?.id) || null;
    const activeZMeta = facZones.find(z => z.id === activeZId);

    return `
      <div class="panel-card p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] font-mono tabular text-xs font-bold">${b.from} → ${b.to}</span>
            ${ph?.charLvl ? `<span class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[11px] font-mono tabular">${esc(ph.charLvl)}</span>` : ""}
            <h3 class="font-bold text-sm">${esc(b.nodes)}</h3>
          </div>
          <span class="text-xs font-semibold text-[var(--success)]">Valor AH est.: ${fmtMoneyPlain(bVal)}</span>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          <div class="${activeZId ? "lg:col-span-6" : "lg:col-span-12"} space-y-2 text-xs">
            <div class="p-2.5 rounded-xl border ${userFaction === "Alliance" ? "bg-[var(--primary)]/5 border-[var(--primary)]/40 faction-stripe" : "bg-[var(--content)]/50 border-[var(--border)]"}">
              <span class="font-bold">🛡️ Alianza:</span> <span class="text-[var(--muted-foreground)]">${esc(b.zonesA)}</span>
            </div>
            <div class="p-2.5 rounded-xl border ${userFaction === "Horde" ? "bg-[var(--primary)]/5 border-[var(--primary)]/40 faction-stripe" : "bg-[var(--content)]/50 border-[var(--border)]"}">
              <span class="font-bold">⚔️ Horda:</span> <span class="text-[var(--muted-foreground)]">${esc(b.zonesH)}</span>
            </div>
            ${tip ? `<div class="text-xs text-[var(--muted-foreground)]">💡 <b>Consejo Forever:</b> ${esc(tip)}</div>` : ""}
            ${ph?.expertTip ? `<div class="text-xs text-[var(--muted-foreground)]">🎯 <b>Táctica experta:</b> ${esc(ph.expertTip)}</div>` : ""}
            ${yieldChips ? `<div class="flex flex-wrap items-center gap-1.5 pt-1"><span class="text-[11px] text-[var(--muted-foreground)] mr-1">Cosecha típica:</span>${yieldChips}</div>` : ""}
          </div>
          ${activeZId ? `
            <div class="lg:col-span-6 space-y-2">
              <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span class="text-[var(--muted-foreground)] font-semibold mr-0.5">Mapa (${userFaction === "Alliance" ? "Alianza" : "Horda"}):</span>
                ${facZones.map(z => `
                  <button data-gzone-key="${esc(pKey)}" data-gzone-id="${esc(z.id)}" class="px-2 py-1 rounded-lg border cursor-pointer transition ${z.id === activeZId ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}">
                    ${esc(mapsMod.ZONE_MAPS[z.id]?.name || z.id)}
                  </button>
                `).join("")}
              </div>
              ${activeZMeta?.note ? `<div class="text-[11px] text-[var(--muted-foreground)] faction-stripe pl-2">${esc(activeZMeta.note)}</div>` : ""}
              ${mapsMod.renderZoneMapSvg(activeZId, res.prof)}
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }).join("");

  const campHtml = (g.campRecipes || []).length ? `
    <div class="panel-card p-4 space-y-2">
      <h3 class="font-bold text-sm">🏕️ Recetas de campamento / utilidad WoW Forever (${g.campRecipes.length})</h3>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        ${g.campRecipes.map(cr => `
          <div class="p-2.5 rounded-xl bg-[var(--content)] border border-[var(--border)] space-y-1">
            <div class="font-bold">${esc(cr.n)} <span class="text-[11px] text-[var(--muted-foreground)] font-mono">(req ${cr.req})</span></div>
            <div class="text-[11px] text-[var(--muted-foreground)]">${(cr.r || []).map(([id, q]) => `${q}× ${esc(getItemInfo(id).name)}`).join(" + ")}</div>
          </div>
        `).join("")}
      </div>
    </div>
  ` : "";

  slot.innerHTML = `
    <div class="panel-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        ${iconImgHtml(pMeta?.ic, 44)}
        <div>
          <h2 class="font-bold text-base">Guía de Recolección 1–300 · ${esc(pMeta?.es || res.prof)}</h2>
          <div class="text-xs text-[var(--muted-foreground)] mt-0.5">
            Rutas por zona (1→300) · Cosecha estimada valorada en <b class="text-[var(--success)]">${fmtMoneyPlain(totalEstValue)}</b> en AH
          </div>
        </div>
      </div>
      ${pairMeta ? `<button id="btn-pair-self-found" class="wiz-cta-primary">⚡ Levear ${esc(pairMeta.es)} con ${esc(pMeta.es)}</button>` : ""}
    </div>
    <div class="space-y-3">${bracketCards}</div>
    ${campHtml}
  `;

  slot.querySelectorAll("[data-open-item]").forEach(el => { el.onclick = () => openItemModal(Number(el.dataset.openItem)); });
  slot.querySelectorAll("button[data-gzone-key]").forEach(b => {
    b.onclick = () => { state.route.selectedPhaseZone[b.dataset.gzoneKey] = b.dataset.gzoneId; renderGatherGuide(res); };
  });
  mapsMod.wireZoneMapCopyButtons(slot);
  const pairBtn = $("btn-pair-self-found");
  if (pairBtn && pairMeta) {
    pairBtn.onclick = () => {
      state.route.prof = pairMeta.slug;
      applyGatherCompanion(CRAFT_PAIR_MAP[pairMeta.slug]?.source || res.prof);
      state.route.dualViewMode = "dual";
      if (!PROF_SPECS[pairMeta.slug]) state.route.profSpec = "none";
      state.expandedSteps.clear();
      saveRouteConfig();
      renderRoute();
    };
  }
}

// =========================================================================
// Dual Roadmap (Lazy-loads maps-data.js)
// =========================================================================
function renderDualRoadmap(res) {
  const dualSlot = $("route-dual-roadmap");
  if (!dualSlot) return;
  if (!res || !res.feasible || !res.isDualRoute) {
    dualSlot.innerHTML = "";
    dualSlot.classList.add("hidden");
    return;
  }

  const mapsMod = getMapsModule();
  if (!mapsMod) {
    dualSlot.innerHTML = `<div class="panel-card p-6 text-center text-xs text-[var(--muted-foreground)]">Cargando mapas tácticos de la hoja de ruta doble…</div>`;
    ensureMapsLoaded().then(mod => {
      if (mod && state.lastRouteResult === res && state.route.dualViewMode !== "classic") {
        renderDualRoadmap(res);
      }
    });
    return;
  }

  const compId = res.gatherCompanion;
  const allPhases = mapsMod.EXPERT_GATHER_PHASES[compId] || [];
  const activePhases = allPhases.filter(p => p.craftTo > res.start && p.craftFrom < res.end);
  const phases = activePhases.length ? activePhases : allPhases.slice(0, 1);
  if (!phases.length) {
    dualSlot.innerHTML = "";
    dualSlot.classList.add("hidden");
    return;
  }

  const phaseStepsMap = new Map(phases.map(p => [p.id, []]));
  for (let idx = 0; idx < res.steps.length; idx++) {
    const st = res.steps[idx];
    let bestPhase = phases[0];
    let bestScore = -1e9;
    for (const p of phases) {
      const ov = Math.min(st.to, p.craftTo) - Math.max(st.from, p.craftFrom);
      if (ov > 0) {
        if (ov > bestScore) { bestScore = ov; bestPhase = p; }
      } else if (bestScore <= 0) {
        const dist = -Math.min(Math.abs(st.from - p.craftFrom), Math.abs(st.to - p.craftTo));
        if (dist - 1000 > bestScore) { bestScore = dist - 1000; bestPhase = p; }
      }
    }
    phaseStepsMap.get(bestPhase.id).push({ st, idx });
  }

  const userFaction = HOUSE_LABELS[state.house]?.faction || "Horde";
  const compMeta = GATHER_COMPANION_META[compId] || { label: compId, short: compId };

  dualSlot.innerHTML = phases.map((ph, pIdx) => {
    const entries = phaseStepsMap.get(ph.id) || [];
    const facZones = userFaction === "Alliance" ? ph.zonesA : ph.zonesH;
    const pKey = `dual:${res.prof}:${compId}:${ph.id}`;
    const activeZId = (facZones.some(z => z.id === state.route.selectedPhaseZone[pKey]) ? state.route.selectedPhaseZone[pKey] : facZones[0]?.id) || null;
    const activeZMeta = facZones.find(z => z.id === activeZId);
    const trainerTip = userFaction === "Alliance" ? ph.trainerTipA : ph.trainerTipH;

    const phaseMatDemand = new Map();
    const phaseRanks = [];
    for (const { st } of entries) {
      for (const rk of (st.rankBefore || [])) phaseRanks.push(rk);
      if (!st.isGatherNode && !st.isDisenchantStep) {
        const mult = st.craftsConf || st.crafts;
        for (const rg of (st.ev.effReagents || st.ev.reagents || [])) {
          phaseMatDemand.set(rg.id, (phaseMatDemand.get(rg.id) || 0) + rg.qty * mult);
        }
      }
    }

    let phaseHarvestVal = 0;
    const yieldChips = (ph.yields || []).map(([id, qty]) => {
      const info = getItemInfo(id);
      const ahp = getAhPrice(id) || 0;
      phaseHarvestVal += ahp * qty;
      const usedQty = Math.ceil(phaseMatDemand.get(id) || 0);
      return `
        <button data-open-item="${id}" data-tip-item="${id}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-[11px] cursor-pointer transition">
          ${iconImgHtml(info.ic, 15)}
          <span class="font-mono tabular font-bold">~${qty}×</span>
          <span class="q-${info.q}">${esc(info.name)}</span>
          ${(res.isNaturalPair && usedQty > 0) ? `<span class="text-[10px] text-[var(--success)] font-semibold">(usa ${usedQty})</span>` : ""}
        </button>
      `;
    }).join("");

    const stepsHtml = entries.length ? entries.map(({ st, idx }) => {
      const r = st.ev.r;
      const cStart = skillColor(r, st.from);
      const badgeCls = `badge-${cStart}`;
      const pTxt = st.pStart === st.pEnd ? `${Math.round(st.pStart * 100)}%` : `${Math.round(st.pStart * 100)}%→${Math.round(st.pEnd * 100)}%`;
      const actionInfo = describeStepAction(st);
      const rankRow = (st.rankBefore && st.rankBefore.length) ? st.rankBefore.map(rk => `
        <div class="rank-row-sep px-2.5 py-1.5 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/30 text-[11px] flex flex-wrap items-center justify-between gap-2">
          <span><b class="text-[var(--primary)]">SUBIR RANGO:</b> ${esc(getRankDisplayName(rk))} (tope ${rk.cap} · PJ nv.${rk.reqLvl})</span>
          <span class="font-mono font-bold">${rk.effCost > 0 ? fmtMoneyPlain(rk.effCost) : "Gratis"}</span>
        </div>
      `).join("") : "";

      const ownSavings = st.ownMatValue || 0;
      const outOfPocket = st.buyOutOfPocket || 0;
      const unitCostEst = st.unitCostEst || 0;
      let sellMainHtml = `<span class="font-mono text-[var(--muted-foreground)]">—</span>`;
      let sellSubTxt = "Sin venta";
      if (st.rev > 0) {
        sellMainHtml = `<span class="font-mono font-bold text-[var(--success)]">${fmtMoneyPlain(st.rev)}</span>`;
        sellSubTxt = st.ahUnits > 0.1 ? `AH (${Math.round(st.ahUnits)} uds)` : "Vendedor NPC";
      } else if (st.unitAhPrice > 0 || st.unitVendorSell > 0) {
        sellMainHtml = `<span class="font-mono text-[var(--muted-foreground)]">0c</span>`;
        sellSubTxt = st.unitAhPrice > 0 ? `Ref AH ${fmtMoneyPlain(st.unitAhPrice)}/u` : `NPC ${fmtMoneyPlain(st.unitVendorSell)}/u`;
      }
      const netProfit = -st.netCraft;
      const netLabel = netProfit > 0.5 ? (st.ahUnits > 0.1 ? "Si vendes AH" : "Si vendes") : "Coste neto";
      const netValHtml = fmtMoney(netProfit, true);
      const cashReal = st.rev - outOfPocket;

      const matsLine = (st.isGatherNode || st.isDisenchantStep)
        ? ""
        : `<div class="flex flex-wrap gap-1 mt-1 text-[10.5px] text-[var(--muted-foreground)]">${(st.ev.effReagents || st.ev.reagents || []).map(rg => `<span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]">${Math.ceil(rg.qty * (st.craftsConf || st.crafts))}× ${esc(rg.info.name)}</span>`).join("")}</div>`;

      return `${rankRow}
        <div class="py-3 border-b border-[var(--border)]/70 last:border-b-0 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10.5px] font-mono tabular px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] font-bold">#${idx + 1} · ${st.from}→${st.to}</span>
                <button data-open-recipe="${r.s}" ${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} class="font-bold text-xs sm:text-sm q-${r.q} hover:underline text-left cursor-pointer">${esc(getRecipeName(r))}</button>
                <span class="text-[10.5px] px-1.5 py-0.5 rounded ${badgeCls} font-medium">${pTxt}</span>
                ${r.verTag ? getRecipeVerBadge(r) : ""}
                ${r.focus ? `<span class="text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">🛠️ ${esc(r.focus)}</span>` : ""}
              </div>
              ${matsLine}
            </div>
            <div class="font-mono tabular font-bold text-xs px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] shrink-0">×${Math.ceil(st.crafts)}</div>
          </div>
          <div class="grid grid-cols-3 gap-2 rounded-lg bg-[var(--content)]/65 border border-[var(--border)] px-2.5 py-1.5 text-[11px]">
            <div class="min-w-0">
              <div class="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] font-semibold">Coste est.</div>
              <div class="font-mono font-bold text-[var(--foreground)]">${fmtMoneyPlain(st.grossMat)}</div>
              <div class="text-[10px] ${ownSavings > 0 ? "text-[var(--success)]" : "text-[var(--muted-foreground)]"}">${ownSavings > 0 ? `Compras: ${fmtMoneyPlain(outOfPocket)}` : `${fmtMoneyPlain(unitCostEst)}/cr`}</div>
            </div>
            <div class="min-w-0 border-l border-[var(--border)]/70 pl-2">
              <div class="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] font-semibold">Venta</div>
              <div>${sellMainHtml}</div>
              <div class="text-[10px] text-[var(--muted-foreground)] truncate">${esc(sellSubTxt)}</div>
            </div>
            <div class="min-w-0 border-l border-[var(--border)]/70 pl-2">
              <div class="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] font-semibold">${netLabel}</div>
              <div>${netValHtml}</div>
              ${ownSavings > 0 ? `<div class="text-[10px] text-[var(--muted-foreground)]">Caja: ${fmtMoneyPlain(cashReal)}</div>` : ""}
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span class="${actionInfo.tone}">${actionInfo.icon} ${actionInfo.text}</span>
            ${st.to < res.end ? `<button data-step-done="${st.to}" class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] hover:border-[var(--success)] hover:text-[var(--success)] cursor-pointer font-semibold">✓ Ya en ${st.to}</button>` : `<span class="px-2 py-0.5 rounded badge-safe font-semibold">🏆 Meta ${res.end}</span>`}
          </div>
        </div>
      `;
    }).join("") : `<div class="py-3 text-xs text-[var(--muted-foreground)]">Sin crafteos pendientes en este tramo.</div>`;

    return `
      <div class="panel-card overflow-hidden">
        <div class="px-4 py-3 bg-[var(--content)]/50 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-sm font-extrabold text-[var(--primary)]">0${pIdx + 1}</span>
            <span class="font-display text-sm font-bold">${esc(ph.tierName)}</span>
            <span class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[11px] font-mono tabular">${esc(ph.charLvl)}</span>
            <span class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[11px] font-mono tabular">${esc(compMeta.short)} ${ph.gatherFrom}→${ph.gatherTo}</span>
            <span class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[11px] font-mono tabular">Craft ${ph.craftFrom}→${ph.craftTo}</span>
            ${phaseRanks.map(rk => `<span class="px-2 py-0.5 rounded bg-[var(--warning)]/15 border border-[var(--warning)]/40 text-[var(--warning)] text-[11px] font-semibold">📘 ${esc(getRankDisplayName(rk))} (nv.${rk.reqLvl})</span>`).join("")}
          </div>
          ${phaseHarvestVal > 0 ? `<span class="text-xs font-semibold text-[var(--success)]">Cosecha fase: ~${fmtMoneyPlain(phaseHarvestVal)} AH</span>` : ""}
        </div>

        <div class="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-6 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">Recolección (${userFaction === "Alliance" ? "Alianza" : "Horda"})</div>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="text-[var(--muted-foreground)]">${esc(ph.targets)}</span>
              <div class="inline-flex items-center gap-1 bg-[var(--content)] border border-[var(--border)] rounded-lg px-1.5 py-0.5">
                <span class="text-[10px] text-[var(--muted-foreground)]">Cosecha:</span>
                ${[0.5, 1, 1.5, 2].map(m => `<button data-gather-mult="${m}" class="px-1 rounded cursor-pointer font-mono ${Number(state.route.gatherMult || 1) === m ? "preset-chip-active" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">×${m}</button>`).join("")}
              </div>
            </div>
            ${facZones.length ? `
              <div class="flex flex-wrap gap-1.5 text-[11px]">
                ${facZones.map(z => {
                  const zm = mapsMod.ZONE_MAPS[z.id];
                  const on = z.id === activeZId;
                  return `<button data-dzone-key="${esc(pKey)}" data-dzone-id="${esc(z.id)}" class="px-2.5 py-1 rounded-lg border cursor-pointer transition ${on ? "preset-chip-active" : "bg-[var(--content)] border-[var(--border)] hover:border-[var(--primary)]"}">${esc(zm?.name || z.id)}${zm?.lvl ? ` (${zm.lvl})` : ""}</button>`;
                }).join("")}
              </div>
            ` : ""}
            ${activeZMeta?.note ? `<div class="text-xs text-[var(--muted-foreground)] faction-stripe pl-2.5 py-0.5">${esc(activeZMeta.note)}</div>` : ""}
            ${activeZId ? mapsMod.renderZoneMapSvg(activeZId, compId) : ""}
            ${yieldChips ? `<div class="space-y-1 pt-0.5"><div class="text-[11px] font-semibold text-[var(--muted-foreground)]">Botín típico de esta fase:</div><div class="flex flex-wrap gap-1.5">${yieldChips}</div></div>` : ""}
            <div class="pt-2 border-t border-[var(--border)] text-[11px] space-y-1 text-[var(--muted-foreground)]">
              <div><b class="text-[var(--foreground)]">Táctica:</b> ${esc(ph.expertTip)}</div>
              <div><b class="text-[var(--foreground)]">Instructores:</b> ${esc(trainerTip)}</div>
            </div>
          </div>

          <div class="lg:col-span-6 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--foreground)]">Crafteos emparejados</span>
              <span class="text-[11px] text-[var(--muted-foreground)] font-mono tabular">${entries.length} paso(s)</span>
            </div>
            <div class="phase-timeline-list">${stepsHtml}</div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  dualSlot.querySelectorAll("button[data-dzone-key]").forEach(b => {
    b.onclick = () => { state.route.selectedPhaseZone[b.dataset.dzoneKey] = b.dataset.dzoneId; renderDualRoadmap(res); };
  });
  dualSlot.querySelectorAll("[data-open-recipe]").forEach(b => { b.onclick = () => openRouteRecipeModal(Number(b.dataset.openRecipe)); });
  dualSlot.querySelectorAll("[data-open-item]").forEach(b => { b.onclick = () => openItemModal(Number(b.dataset.openItem)); });
  dualSlot.querySelectorAll("button[data-step-done]").forEach(b => {
    b.onclick = () => { state.route.from = Math.max(1, Math.min(299, Number(b.dataset.stepDone))); saveRouteConfig(); renderRoute(); };
  });
  dualSlot.querySelectorAll("button[data-gather-mult]").forEach(b => {
    b.onclick = () => { state.route.gatherMult = Number(b.dataset.gatherMult) || 1; saveRouteConfig(); renderRoute(); };
  });
  mapsMod.wireZoneMapCopyButtons(dualSlot);
}

// =========================================================================
// Spotlight Card & Step Details (Surgical update — ZERO route recomputation!)
// =========================================================================
function renderRouteSpotlight(res) {
  const slot = $("route-spotlight");
  if (!slot) return;
  if (!res || !res.feasible || !res.steps.length) { slot.innerHTML = ""; return; }
  const st = res.steps[0];
  const r = st.ev.r;
  const cStart = skillColor(r, st.from);
  const actionInfo = describeStepAction(st);
  const meanQty = Math.ceil(st.crafts);
  const safeQty = Math.ceil(st.craftsConf || st.crafts);
  const qtyLabel = (res.shopConf !== "mean" && safeQty > meanQty)
    ? `~${meanQty} veces <span class="text-[var(--muted-foreground)] font-normal">(lleva mats para ${safeQty} por seguridad)</span>`
    : `~${meanQty} veces`;

  const miniTasks = [];
  if (st.rankBefore && st.rankBefore.length) {
    for (const rk of st.rankBefore) {
      miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-bold shrink-0 mt-0.5">RANGO</span><span>Aprende <b>${esc(getRankDisplayName(rk))}</b> (límite ${rk.cap} · PJ nv.${rk.reqLvl}${rk.effCost > 0 ? ` · ${fmtMoneyPlain(rk.effCost)}` : ""}).</span></li>`);
    }
  }
  if (!st.ev.learn.known && st.ev.learn.source !== "auto") {
    miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[10px] font-bold shrink-0 mt-0.5">RECETA</span><span>Aprende <b>${esc(getRecipeName(r))}</b> (${esc(st.ev.learn.label)}${st.ev.learn.cost ? ` · ${fmtMoneyPlain(st.ev.learn.cost)}` : " · Gratis"}).</span></li>`);
  }
  if (r.focus) {
    miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[10px] font-bold shrink-0 mt-0.5">LUGAR</span><span>Acércate a <b>${esc(r.focus)}</b>.</span></li>`);
  }
  if (r.cd > 0) {
    miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded badge-cd text-[10px] font-bold shrink-0 mt-0.5">⏳ CD</span><span>Cooldown de <b>${esc(fmtCooldownLong(r.cd))}</b>${meanQty > 1 ? ` (espera: <b>${esc(fmtRealBatchTime(r.cd, meanQty))}</b>)` : ""}.</span></li>`);
  }
  miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded badge-${cStart} text-[10px] font-bold shrink-0 mt-0.5">CRAFTEAR</span><span>Fabrica <b class="q-${r.q}">${esc(getRecipeName(r))}</b> <b>${qtyLabel}</b> (${st.from} → ${st.to}).</span></li>`);
  miniTasks.push(`<li class="flex items-start gap-2"><span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[10px] font-bold shrink-0 mt-0.5">DESPUÉS</span><span class="${actionInfo.tone}">${actionInfo.icon} ${actionInfo.text}.</span></li>`);

  const stepMats = st.isGatherNode
    ? `<span class="text-xs text-[var(--success)]">Sin compra de materiales: pica vetas en campo abierto</span>`
    : (st.isDisenchantStep
      ? `<span class="text-xs text-[var(--muted-foreground)]">Equipo verde nv. 1–20 (~${fmtMoneyPlain(st.ev.matCost)}/u)</span>`
      : (st.ev.effReagents || st.ev.reagents || []).map(rg => {
          const needed = Math.ceil(rg.qty * (st.craftsConf || st.crafts));
          return `<button data-open-item="${rg.id}" data-tip-item="${rg.id}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer transition">${iconImgHtml(rg.info.ic, 16)}<span class="font-bold font-mono tabular">${needed}×</span><span class="q-${rg.info.q}">${esc(rg.info.name)}</span></button>`;
        }).join(""));

  slot.innerHTML = `
    <div class="spotlight-card p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${iconImgHtml(r.ic, 42, "wow-icon cursor-pointer", `${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} data-open-recipe="${r.s}"`)}
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">🎯 Qué hacer ahora · Paso 1 de ${res.steps.length}</span>
              <span class="text-[11px] font-mono tabular px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] font-semibold">Skill ${st.from} → ${st.to}</span>
            </div>
            <button data-open-recipe="${r.s}" class="font-bold text-base q-${r.q} hover:underline text-left cursor-pointer mt-0.5">${esc(getRecipeName(r))}</button> ${getRecipeVerBadge(r)}
          </div>
        </div>
        <div class="text-right shrink-0 text-xs">
          <div class="text-[var(--muted-foreground)]">${st.netCraft < 0 ? "Saldo si vendes" : "Coste estimado"}</div>
          <div class="text-sm font-bold">${fmtMoney(-st.netCraft, true)}</div>
        </div>
      </div>
      <ol class="space-y-1.5 text-xs leading-relaxed">${miniTasks.join("")}</ol>
      <div class="pt-2 border-t border-[var(--border)]/70 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] text-[var(--muted-foreground)] font-medium mr-1">Materiales:</span>
          ${stepMats}
        </div>
        ${st.to < res.end ? `<button data-step-done="${st.to}" class="ml-auto wiz-cta-primary">✓ Ya en skill ${st.to} · Siguiente paso</button>` : `<span class="ml-auto px-3 py-1.5 rounded-lg badge-safe text-xs font-bold">🏆 Meta ${res.end}</span>`}
      </div>
    </div>
  `;
  slot.querySelectorAll("[data-open-recipe]").forEach(el => { el.onclick = () => openRouteRecipeModal(Number(el.dataset.openRecipe)); });
  slot.querySelectorAll("[data-open-item]").forEach(el => { el.onclick = () => openItemModal(Number(el.dataset.openItem)); });
  slot.querySelectorAll("button[data-step-done]").forEach(b => {
    b.onclick = () => { state.route.from = Math.max(1, Math.min(299, Number(b.dataset.stepDone))); saveRouteConfig(); renderRoute(); };
  });
}

function renderStepDetailsHtml(st) {
  const r = st.ev.r;
  const matsList = st.ev.effReagents || st.ev.reagents;
  const avgProb = (st.pts.length / st.crafts) * 100;
  const stepMult = st.craftsConf || st.crafts;
  const matsHtml = matsList.map(rg => {
    const unitP = rg.effUnitPrice ?? rg.unitPrice;
    const al = st.matAlloc?.[rg.id];
    let srcTxt = rg.effSource === "craft" ? "intermedio" : (rg.source === "vendor" ? "🏪 NPC" : (rg.source === "ah" ? "AH" : rg.source));
    if (al) {
      if (al.fromGather > 0.05 && al.fromAh + al.fromNpc < 0.05) srcTxt = "🎒 Propio";
      else if (al.fromCraft > 0.05 && al.fromAh + al.fromNpc < 0.05) srcTxt = "♻️ Reusado";
      else if (al.fromGather + al.fromCraft > 0.05) srcTxt = "Mixto";
      else if (al.fromNpc > 0.05) srcTxt = "🏪 NPC";
      else if (al.fromAh > 0.05) srcTxt = "AH";
    }
    return `
      <div class="flex items-center justify-between gap-2 py-1">
        <div class="flex items-center gap-1.5 min-w-0">
          ${iconImgHtml(rg.info.ic, 18, "wow-icon cursor-pointer", `data-tip-item="${rg.id}" data-open-item="${rg.id}"`)}
          <button data-open-item="${rg.id}" data-tip-item="${rg.id}" class="hover:underline text-left cursor-pointer truncate"><b>${rg.qty}×</b> ${esc(rg.info.name)}</button>
          <span class="text-[11px] text-[var(--muted-foreground)] shrink-0">(${srcTxt} · ~${Math.ceil(rg.qty * stepMult)})</span>
        </div>
        <div class="shrink-0">${fmtMoney(unitP != null ? unitP * rg.qty : null)}</div>
      </div>
    `;
  }).join("");

  const ptsHtml = st.pts.map(pt => {
    const col = skillColor(st.ev.r, pt.x);
    const alt = pt.alts[0];
    const diff = alt ? Math.round(alt.rankMetric - pt.best.rankMetric) : 0;
    return `
      <div class="flex items-center justify-between gap-2 py-0.5 text-xs">
        <span class="font-mono tabular">Skill ${pt.x}→${pt.x + 1}: <b class="diff-${col}">${(pt.best.p * 100).toFixed(1)}%</b> (${pt.best.expCrafts.toFixed(2)} cr.)</span>
        <span class="text-[var(--muted-foreground)] truncate">${alt ? `Alt: ${esc(getRecipeName(alt.ev.r))} <span class="alt-cost-more">(+${fmtMoneyPlain(diff)} más caro)</span>` : "Sin alternativa"}</span>
      </div>
    `;
  }).join("");

  const confCushion = Math.max(0, Math.ceil(stepMult) - Math.ceil(st.crafts));
  const liqNote = (r.make && r.make[0])
    ? (st.ev.soldPerDay > 0
      ? `Rotación est. AH: <b>${st.ev.soldPerDay.toFixed(1)}/d</b> · Stock: <b>${st.ev.outStock}</b>${confCushion > 0 ? ` · Colchón: <b>+${confCushion}</b> cr.` : ""}`
      : `Sin ventas activas en AH (valorado a NPC)${confCushion > 0 ? ` · Colchón: <b>+${confCushion}</b> cr.` : ""}`)
    : `Servicio / Encantamiento${confCushion > 0 ? ` · Colchón: <b>+${confCushion}</b> cr.` : ""}`;

  return `
    <div class="mt-3 pt-3 border-t border-[var(--border)] space-y-2.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)]">
        <span>Prob. media: <b class="text-[var(--foreground)]">${avgProb.toFixed(0)}%</b> · Rangos: <span class="diff-orange font-semibold">${r.req}</span>/<span class="diff-yellow font-semibold">${r.y}</span>/<span class="diff-green font-semibold">${r.gr}</span>/<span class="diff-grey font-semibold">${r.g}</span></span>
        <span>${liqNote}</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div class="bg-[var(--content)] rounded-xl p-3 border border-[var(--border)]">
          <div class="font-semibold mb-1.5">Materiales/cr.: ${fmtMoney(st.ev.effMatCost ?? st.ev.matCost)} · Retorno medio step: ${fmtMoney(st.rev / st.crafts)}</div>
          <div class="divide-y divide-[var(--border)]">${matsHtml}</div>
        </div>
        <div class="bg-[var(--content)] rounded-xl p-3 border border-[var(--border)] max-h-48 overflow-y-auto">
          <div class="font-semibold mb-1.5">Probabilidad por punto y alternativa</div>
          ${ptsHtml}
        </div>
      </div>
    </div>
  `;
}

function updateShoppingProgress(res) {
  const shopSet = getCheckedShopSet(res.prof);
  const checkedCount = res.shoppingList.filter(m => shopSet.has(m.id)).length;
  const shopTot = res.shoppingTotal ?? res.shoppingList.reduce((a, b) => a + b.subtotal, 0);
  const rngDiff = Math.max(0, shopTot - res.totalGrossMat);
  const progEl = $("shopping-progress");
  if (progEl) {
    progEl.innerHTML = res.shoppingList.length
      ? `${checkedCount}/${res.shoppingList.length} comprados · ${fmtMoneyPlain(shopTot)}${res.shopConf !== "mean" && rngDiff > 100 ? ` <span class="font-normal text-[11px] text-[var(--muted-foreground)]">(+${fmtMoneyPlain(rngDiff)} colchón)</span>` : ""}`
      : "";
  }
  const clearBtn = $("btn-clear-shopping");
  if (clearBtn) clearBtn.classList.toggle("hidden", checkedCount === 0);
  renderMobileRouteBar(res);
}

function renderPointTable(res) {
  const wrap = $("point-table-wrap");
  const tbody = $("point-table-body");
  const btn = $("btn-toggle-point-table");
  if (!wrap || !tbody || !btn) return;
  wrap.classList.toggle("hidden", !state.route.showPointTable);
  btn.textContent = state.route.showPointTable ? "Ocultar desglose punto a punto" : "Ver desglose punto a punto (1–300)";
  if (!state.route.showPointTable || !res?.feasible) return;

  tbody.innerHTML = res.points.map(pt => {
    const b = pt.best;
    const col = skillColor(b.ev.r, pt.x);
    return `
      <tr class="hover:bg-[var(--content)]/40">
        <td class="py-1.5 px-3 font-mono tabular font-bold whitespace-nowrap">${pt.x} → ${pt.x + 1}</td>
        <td class="py-1.5 px-3">
          <div class="flex items-center gap-2">
            ${iconImgHtml(b.ev.r.ic, 20)}
            <button data-open-recipe="${b.ev.r.s}" class="font-medium q-${b.ev.r.q} hover:underline cursor-pointer text-left">${esc(getRecipeName(b.ev.r))}</button>
          </div>
        </td>
        <td class="py-1.5 px-3"><span class="px-1.5 py-0.5 rounded badge-${col} font-mono tabular">${(b.p * 100).toFixed(1)}%</span></td>
        <td class="py-1.5 px-3 text-right font-mono tabular">${b.expCrafts.toFixed(2)}</td>
        <td class="py-1.5 px-3 text-right">${fmtMoney(-b.marginalCost, true)}</td>
        <td class="py-1.5 px-3 text-[var(--muted-foreground)]">
          ${pt.alts.length ? pt.alts.map(a => {
            const diff = Math.round(a.rankMetric - b.rankMetric);
            return `<span class="inline-block mr-2">${esc(getRecipeName(a.ev.r))} (${(a.p * 100).toFixed(0)}%, <span class="alt-cost-more">+${fmtMoneyPlain(diff)} más caro</span>)</span>`;
          }).join("· ") : "—"}
        </td>
      </tr>
    `;
  }).join("");
  tbody.querySelectorAll("button[data-open-recipe]").forEach(b => {
    b.onclick = () => openRouteRecipeModal(Number(b.dataset.openRecipe));
  });
}

export function togglePointTableView() {
  state.route.showPointTable = !state.route.showPointTable;
  renderPointTable(state.lastRouteResult);
}

export function renderRoute(onGoToProfit) {
  if (onGoToProfit) savedOnGoToProfit = onGoToProfit;
  else onGoToProfit = savedOnGoToProfit;
  syncRouteControls();
  const wizEl = $("guide-wizard");
  const resEl = $("guide-results");
  if (wizEl && resEl) {
    wizEl.classList.toggle("hidden", !state.route.wizardOpen);
    resEl.classList.toggle("hidden", state.route.wizardOpen);
    if (state.route.wizardOpen) {
      renderRouteWizard(onGoToProfit);
      return;
    }
  }

  renderRouteContextBar();
  renderRouteProfBar();
  renderStationFilters();
  renderAcqFilters();
  renderRouteSideTabs();

  const hasOverrides = state.knownRecipes.size > 0 || state.excludedRecipes.size > 0;
  $("r-reset-overrides").classList.toggle("hidden", !hasOverrides);
  if (hasOverrides) {
    $("r-reset-overrides").textContent = `Restablecer overrides (${state.knownRecipes.size} conocidas, ${state.excludedRecipes.size} excluidas)`;
  }

  let res = null;
  try {
    res = computeOptimalRoute();
  } catch (err) {
    console.error("computeOptimalRoute failed:", err);
    $("route-kpis").innerHTML = "";
    $("route-spotlight").innerHTML = "";
    $("route-steps").innerHTML = `
      <div class="p-6 text-center space-y-3">
        <p class="font-semibold text-[var(--error)]">⚠️ Error al calcular la ruta</p>
        <p class="text-xs text-[var(--muted-foreground)]">${esc(err?.message || String(err))}</p>
        <button id="btn-recover-route" class="btn-accent">Restablecer opciones por defecto</button>
      </div>`;
    const recBtn = $("btn-recover-route");
    if (recBtn) recBtn.onclick = () => {
      state.route.useDisenchant1to50 = false;
      state.route.algo = "cheap_level";
      saveRouteConfig();
      renderRoute(onGoToProfit);
    };
    return;
  }
  state.lastRouteResult = res;

  const gatherEl = $("view-route-gather");
  const craftEl = $("view-route-craft");
  if (res.isGatherGuide) {
    gatherEl?.classList.remove("hidden");
    craftEl?.classList.add("hidden");
    renderGatherGuide(res);
    return;
  }
  gatherEl?.classList.add("hidden");
  craftEl?.classList.remove("hidden");

  if (!res.feasible) {
    $("route-kpis").innerHTML = "";
    $("route-spotlight").innerHTML = "";
    if ($("mobile-route-bar")) $("mobile-route-bar").innerHTML = "";
    if ($("route-gather-sync-box")) $("route-gather-sync-box").innerHTML = "";
    if ($("route-funding-banner")) $("route-funding-banner").innerHTML = "";
    if ($("route-ded-study-banner")) $("route-ded-study-banner").innerHTML = "";
    if ($("route-view-switcher")) $("route-view-switcher").classList.add("hidden");
    if ($("route-dual-roadmap")) { $("route-dual-roadmap").innerHTML = ""; $("route-dual-roadmap").classList.add("hidden"); }
    if ($("route-steps-card")) $("route-steps-card").classList.remove("hidden");
    $("route-status-pill").textContent = res.reason === "char_level" ? `Nivel de PJ tope ${res.charCap}` : `Sin ruta en skill ${res.failedAt}`;
    const helpMsg = res.reason === "char_level"
      ? `Tu nivel de personaje (${state.route.charLevel}) solo permite subir hasta skill <b>${res.charCap}</b>.`
      : `Prueba activando más estaciones en Ajustes rápidos, reduciendo el stock mínimo de receta AH o relajando la probabilidad mínima.`;
    $("route-steps").innerHTML = `<div class="p-6 text-center space-y-2"><p class="font-semibold text-[var(--error)]">${res.reason === "char_level" ? "Límite de nivel de personaje alcanzado" : `Sin receta elegible en skill ${res.failedAt}.`}</p><p class="text-xs text-[var(--muted-foreground)]">${helpMsg}</p></div>`;
    $("shopping-list").innerHTML = "";
    $("shopping-progress").textContent = "";
    $("learn-list").innerHTML = "";
    $("learn-total-badge").textContent = "";
    $("point-table-body").innerHTML = "";
    return;
  }

  renderMobileRouteBar(res);

  const gatherSyncBox = $("route-gather-sync-box");
  if (gatherSyncBox) {
    const parts = [];
    if (res.isSelfFound && res.pairInfo) {
      parts.push(`
        <div class="panel-card p-3.5 border-[var(--success)]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-2.5">
            <span class="px-2 py-0.5 rounded-full bg-[var(--success)]/15 text-[var(--success)] font-bold">Autoabastecido</span>
            <span>Con <b>${esc(res.pairInfo.short)}</b>: cubres ~<b>${res.selfFoundPct}%</b> de materiales (ahorras <b>${fmtMoneyPlain(res.gatheredAhValue + res.craftReuseValue)}</b>).</span>
          </div>
          <div class="font-semibold">Restante en AH: <span class="text-[var(--primary)]">${fmtMoneyPlain(res.ahOnlyCost)}</span></div>
        </div>
      `);
    }
    if (res.prof === "mining" && res.guide?.brackets?.length) {
      const uf = HOUSE_LABELS[state.house]?.faction || "Horde";
      parts.push(`
        <details class="panel-card px-4 py-2.5 text-xs">
          <summary class="cursor-pointer font-semibold text-[var(--foreground)] select-none flex items-center justify-between gap-2">
            <span>⛏️ Mapa de vetas 1–300 para Minería (${uf === "Alliance" ? "Alianza" : "Horda"})</span>
            <span class="text-[11px] text-[var(--muted-foreground)] font-normal">${res.guide.brackets.length} tramos</span>
          </summary>
          <div class="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2">
            ${res.guide.brackets.map(b => `
              <div class="p-2 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                <div class="font-bold">${b.from}→${b.to}: ${esc(b.nodes)}</div>
                <div class="text-[var(--muted-foreground)] mt-0.5">${esc(uf === "Alliance" ? b.zonesA : b.zonesH)}</div>
                ${b.smeltTip ? `<div class="text-[11px] text-[var(--primary)] mt-0.5">${esc(b.smeltTip)}</div>` : ""}
              </div>
            `).join("")}
          </div>
        </details>
      `);
    }
    gatherSyncBox.innerHTML = parts.join("");
  }

  const studyBanner = $("route-ded-study-banner");
  if (studyBanner) {
    const sp = res.studyPlan;
    const notes = [];
    if (sp?.requestedDays > 0 && !sp.isLowest) {
      notes.push(`<div class="panel-card p-3 border-[var(--warning)]/40 text-xs">⚠️ <b>Dedicated Study (${sp.requestedDays}d):</b> no se ha descontado porque marcaste que no es tu profesión más baja.</div>`);
    } else if (sp?.skippedCount > 0) {
      notes.push(`<div class="panel-card p-3 border-[var(--primary)]/35 flex flex-wrap items-center justify-between gap-2 text-xs"><div><b>📚 Dedicated Study (${sp.days}d):</b> saltas <b>${sp.skippedCount}</b> pts (+1/d).</div><div class="font-bold text-[var(--success)]">Ahorras ~${fmtMoneyPlain(sp.savedGold)}</div></div>`);
    }
    if (res.questSkippedPts?.length > 0) {
      notes.push(`<div class="panel-card p-2.5 text-xs text-[var(--muted-foreground)]">📜 <b>Misiones aplicadas:</b> descontados ${res.questSkippedPts.length} puntos.</div>`);
    }
    if (res.masterChefActive) {
      notes.push(`<div class="panel-card p-2.5 text-xs text-[var(--success)]">🍳 <b>Master Chef activo:</b> ~15% extra de producción al cocinar.</div>`);
    }
    studyBanner.innerHTML = notes.join('<div class="h-1.5"></div>');
  }

  const stHintBanner = $("route-station-hint-banner");
  if (stHintBanner) {
    if (res.stationHint) {
      const sh = res.stationHint;
      stHintBanner.innerHTML = `
        <div class="panel-card p-3.5 border-[var(--warning)]/45 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>💡 Activar estación <b>«${esc(sh.station)}»</b> evita <b>${sh.eliminatedPts}</b> punto(s) de baja prob.${sh.goldSaved > 0 ? ` y ahorra ~${fmtMoneyPlain(sh.goldSaved)}` : ""}.</span>
          <button id="btn-enable-hint-station" class="btn-accent">Activar ${esc(sh.station)}</button>
        </div>`;
      $("btn-enable-hint-station").onclick = () => { state.route.allowedStations.add(sh.station); saveRouteConfig(); renderRoute(onGoToProfit); };
    } else {
      stHintBanner.innerHTML = "";
    }
  }

  const ahWarnBanner = $("route-ah-warning-banner");
  if (ahWarnBanner) {
    const totalAhSalesVal = res.steps.filter(s => s.ahUnits > 0.1).reduce((s, x) => s + x.rev, 0);
    const depRatio = res.totalGrossMat > 0 ? (totalAhSalesVal / res.totalGrossMat) : 0;
    const msgs = [];
    if (depRatio >= 0.45 && res.algo !== "min_invest") {
      msgs.push(`⚠️ <b>Dependencia AH (${Math.round(depRatio * 100)}% del gasto):</b> cuenta con recuperar <b>${fmtMoneyPlain(totalAhSalesVal)}</b> vendiendo en subasta.`);
    }
    if (res.minInvestAlt) {
      msgs.push(`💰 <b>Menor capital inicial</b> solo pide <b>${fmtMoneyPlain(res.minInvestAlt.totalInvest)}</b> de entrada.`);
    }
    ahWarnBanner.innerHTML = msgs.length
      ? `<div class="panel-card p-3 bg-[var(--content)]/60 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]"><span>${msgs.join(" ")}</span>${res.minInvestAlt ? `<button id="btn-switch-min-invest" class="px-2.5 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold text-[var(--foreground)] cursor-pointer shrink-0">Cambiar a Menor capital</button>` : ""}</div>`
      : "";
    if ($("btn-switch-min-invest")) $("btn-switch-min-invest").onclick = () => { state.route.algo = "min_invest"; saveRouteConfig(); renderRoute(onGoToProfit); };
  }

  // Reconciled KPI strip (explicitly explains Mean vs P85/P90 Shopping List buffer!)
  const netBalance = -res.totalCost;
  const ahRevShare = res.totalGrossMat > 0 ? Math.round((res.totalRev / res.totalGrossMat) * 100) : 0;
  const confShort = res.shopConf === "p90" ? "P90" : (res.shopConf === "p85" ? "P85" : "Media");
  const shopTot = res.shoppingTotal ?? res.shoppingList.reduce((a, b) => a + b.subtotal, 0);
  const rngDiff = Math.max(0, shopTot - res.totalGrossMat);

  $("route-kpis").innerHTML = `
    <div class="p-3.5 sm:p-4">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Capital inicial (media)</div>
      <div class="text-base sm:text-lg font-bold mt-1">${fmtMoney(res.totalInvest)}</div>
      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Mats ${fmtMoneyPlain(res.totalGrossMat)} + Aprender ${fmtMoneyPlain(res.learnCost)}${res.shopConf !== "mean" && rngDiff > 100 ? ` · Compra ${confShort}: ${fmtMoneyPlain(shopTot)}` : ""}</div>
    </div>
    <div class="p-3.5 sm:p-4">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Saldo al final</div>
      <div class="text-base sm:text-lg font-bold mt-1">${fmtMoney(netBalance, true)}</div>
      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Recuperas ~${fmtMoneyPlain(res.totalRev)} (${ahRevShare}% del gasto)${res.algo === "cheap_level" ? " · 50% AH" : ""}</div>
    </div>
    <div class="p-3.5 sm:p-4">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Crafteos y pasos</div>
      <div class="text-base sm:text-lg font-bold mt-1 font-mono tabular">${Math.ceil(res.totalCrafts).toLocaleString("es-ES")} <span class="text-xs font-normal text-[var(--muted-foreground)]">· ${res.steps.length} pasos</span></div>
      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Tramo ${res.start} → ${res.end}${res.cappedByCharLevel ? ` (tope nv.${state.route.charLevel})` : ""}</div>
    </div>
    <div class="p-3.5 sm:p-4">
      <div class="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Preparación</div>
      <div class="text-base sm:text-lg font-bold mt-1">${res.shoppingList.length} ítems · ${res.distinctRecipes} rec.</div>
      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Margen ${confShort}${res.rankMilestones.length ? ` · ${res.rankMilestones.length} rango(s)` : ""}${res.intermediatesList.length ? ` · ${res.intermediatesList.length} inter.` : ""}</div>
    </div>
  `;

  const fundingBanner = $("route-funding-banner");
  if (fundingBanner) {
    if (res.isDualRoute && !res.isNaturalPair) {
      const mapsMod = getMapsModule();
      const allPh = mapsMod?.EXPERT_GATHER_PHASES?.[res.gatherCompanion] || [];
      const actPh = allPh.filter(p => p.craftTo > res.start && p.craftFrom < res.end);
      let totalHarv = 0;
      for (const ph of actPh) {
        for (const [id, qty] of (ph.yields || [])) totalHarv += (getAhPrice(id) || 0) * qty;
      }
      fundingBanner.innerHTML = actPh.length ? `
        <div class="panel-card p-3.5 border-[var(--primary)]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span><b>Hoja Doble · Financiación:</b> Cosecha est. de <b>${esc(res.companionMeta?.short || res.gatherCompanion)}</b>: <b class="text-[var(--success)]">+${fmtMoneyPlain(totalHarv)}</b> AH.</span>
          <span class="font-semibold">Balance combinado: ${fmtMoney(totalHarv - res.totalCost, true)}</span>
        </div>` : "";
    } else {
      fundingBanner.innerHTML = "";
    }
  }

  const viewSwitcher = $("route-view-switcher");
  const showDual = Boolean(res.isDualRoute && state.route.dualViewMode !== "classic");
  if (viewSwitcher) {
    viewSwitcher.classList.toggle("hidden", !res.isDualRoute);
    if (res.isDualRoute) {
      $("btn-view-dual").className = `px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${showDual ? "preset-chip-active" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`;
      $("btn-view-classic").className = `px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${!showDual ? "preset-chip-active" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`;
    }
  }
  if ($("route-dual-roadmap")) {
    $("route-dual-roadmap").classList.toggle("hidden", !showDual);
    if (showDual) renderDualRoadmap(res);
  }
  $("route-steps-card")?.classList.toggle("hidden", showDual);

  $("route-status-pill").textContent = state.route.algo === "safe_margin"
    ? `${res.steps.length} pasos · 🔒 ${res.safePoints}/${res.points.length} pts seguros`
    : `${res.steps.length} pasos · ${Math.ceil(res.totalCrafts)} crafteos${res.lowProbPoints ? ` · ⚠️ ${res.lowProbPoints} pt(s) baja prob.` : ""}`;

  renderRouteSpotlight(res);

  $("route-steps").innerHTML = res.steps.map((st, idx) => {
    const r = st.ev.r;
    const cStart = skillColor(r, st.from);
    const badgeCls = `badge-${cStart}`;
    const pTxt = st.pStart === st.pEnd ? `${Math.round(st.pStart * 100)}%` : `${Math.round(st.pStart * 100)}%→${Math.round(st.pEnd * 100)}%`;
    const isOpen = state.expandedSteps.has(idx);
    const actionInfo = describeStepAction(st);

    const rankHtml = (st.rankBefore && st.rankBefore.length) ? st.rankBefore.map(rk => `
      <div class="px-4 py-2.5 bg-[var(--primary)]/10 border-b border-[var(--primary)]/25 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-bold">SUBIR RANGO</span>
          <span class="font-semibold">Aprende <b>${esc(getRankDisplayName(rk))}</b> (límite ${rk.cap}) antes de seguir</span>
          <span class="text-[var(--muted-foreground)]">· Req: skill ${rk.reqSkill}, PJ nv.${rk.reqLvl}</span>
        </div>
        <span class="font-mono font-bold">${rk.effCost > 0 ? fmtMoney(rk.effCost) : "Misión / Gratis"}</span>
      </div>
    `).join("") : "";

    return `${rankHtml}
      <div class="p-3.5 sm:px-4 hover:bg-[var(--content)]/35 transition ${idx === 0 ? "bg-[var(--primary)]/[0.04]" : ""}">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <div class="timeline-node node-${cStart} mt-0.5">${idx + 1}</div>
            ${iconImgHtml(r.ic, 34, "wow-icon cursor-pointer mt-0.5", `${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} data-open-recipe="${r.s}"`)}
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[11px] font-mono tabular px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] font-bold">${st.from}→${st.to}</span>
                <button data-open-recipe="${r.s}" ${r.make?.[0] ? `data-tip-item="${r.make[0]}"` : `data-tip-spell="${r.s}"`} class="font-bold text-sm q-${r.q} hover:underline text-left cursor-pointer">${esc(getRecipeName(r))}</button>
                <span class="text-[11px] px-1.5 py-0.5 rounded ${badgeCls} font-medium">${pTxt}</span>
                ${r.verTag ? getRecipeVerBadge(r) : ""}
                ${r.profSpec && SPEC_BADGE_MAP[r.profSpec] ? `<span class="text-[11px] px-1.5 py-0.5 rounded ${SPEC_BADGE_MAP[r.profSpec].cls} font-medium">${SPEC_BADGE_MAP[r.profSpec].label}</span>` : ""}
                ${r.focus ? `<span class="text-[11px] px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">🛠️ ${esc(r.focus)}</span>` : ""}
                ${r.cd > 0 ? `<span class="text-[11px] px-1.5 py-0.5 rounded badge-cd font-medium" title="${esc(cdExplainText(r))}">⏳ CD ${fmtCooldown(r.cd)}</span>` : ""}
                ${!st.isGatherNode && st.ev.isSafeMargin && st.ev.histMargin ? `<span class="text-[11px] px-1.5 py-0.5 rounded badge-safe font-medium">🔒 Seguro ${st.ev.histMargin.posDays}/${st.ev.histMargin.totalDays}d</span>` : ""}
                ${st.hasLowProbFallback ? `<span class="text-[11px] px-1.5 py-0.5 rounded badge-orange">⚠️ Prob. &lt; mín</span>` : ""}
                ${!st.isGatherNode && st.ev.isPriceSpike ? `<span class="text-[11px] px-1.5 py-0.5 rounded badge-yellow font-medium">⚡ Pico AH</span>` : ""}
                ${st.reusedLaterQty > 0.5 ? `<span class="text-[11px] px-1.5 py-0.5 rounded bg-[var(--primary)]/15 text-[var(--primary)] font-medium">📦 Guardas ~${Math.ceil(st.reusedLaterQty)}</span>` : ""}
              </div>
              <div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs mt-1">
                <span class="${actionInfo.tone}">${actionInfo.icon} ${actionInfo.text}</span>
                <span class="text-[var(--muted-foreground)]">· ${esc(formatLearnPriceShort(st.ev.learn))}</span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 ml-auto shrink-0">
            <div class="text-right">
              <div class="font-bold font-mono tabular text-xs">×${Math.ceil(st.crafts)} <span class="text-[var(--muted-foreground)] font-normal">cr.</span>${res.shopConf !== "mean" && Math.ceil(st.craftsConf) > Math.ceil(st.crafts) ? ` <span class="text-[11px] font-normal text-[var(--muted-foreground)]">(≤${Math.ceil(st.craftsConf)})</span>` : ""}</div>
              <div class="text-xs mt-0.5">${fmtMoney(-st.netCraft, true)}</div>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1 w-full sm:w-auto pt-1 sm:pt-0">
              ${st.to < res.end
                ? `<button data-step-done="${st.to}" title="Avanzar hasta ${st.to}" class="text-xs px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--success)] hover:text-[var(--success)] cursor-pointer font-medium">✓ Hecho</button>`
                : `<span class="text-[11px] px-2 py-1 rounded-lg badge-safe font-semibold">🏆 Meta ${res.end}</span>`}
              <button data-known="${r.s}" title="Marcar como ya aprendida" class="text-xs px-2 py-1 rounded-lg border cursor-pointer ${state.knownRecipes.has(r.s) ? "bg-[var(--success)]/15 border-[var(--success)] text-[var(--success)]" : "bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">✓ Sé</button>
              <button data-exclude="${r.s}" title="Omitir esta receta y recalcular ruta" class="text-xs px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--error)] hover:text-[var(--error)] cursor-pointer">✕ Omitir</button>
              <button data-expand="${idx}" class="text-xs px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer">${isOpen ? "Ocultar ▲" : "Detalles ▼"}</button>
            </div>
          </div>
        </div>
        <div id="step-detail-slot-${idx}">${isOpen ? renderStepDetailsHtml(st) : ""}</div>
      </div>
    `;
  }).join("");

  $("route-steps").querySelectorAll("[data-open-recipe]").forEach(b => { b.onclick = () => openRouteRecipeModal(Number(b.dataset.openRecipe)); });
  $("route-steps").querySelectorAll("[data-open-item]").forEach(b => { b.onclick = () => openItemModal(Number(b.dataset.openItem)); });
  $("route-steps").querySelectorAll("button[data-step-done]").forEach(b => {
    b.onclick = () => { state.route.from = Math.max(1, Math.min(299, Number(b.dataset.stepDone))); saveRouteConfig(); renderRoute(onGoToProfit); };
  });
  $("route-steps").querySelectorAll("button[data-known]").forEach(b => {
    b.onclick = () => {
      const id = Number(b.dataset.known);
      if (state.knownRecipes.has(id)) state.knownRecipes.delete(id);
      else state.knownRecipes.add(id);
      savePrefs(); renderRoute(onGoToProfit);
    };
  });
  $("route-steps").querySelectorAll("button[data-exclude]").forEach(b => {
    b.onclick = () => { state.excludedRecipes.add(Number(b.dataset.exclude)); savePrefs(); renderRoute(onGoToProfit); };
  });
  // Surgical 0 ms details toggle — NO route recomputation!
  $("route-steps").querySelectorAll("button[data-expand]").forEach(b => {
    b.onclick = () => {
      const idx = Number(b.dataset.expand);
      const slot = $(`step-detail-slot-${idx}`);
      if (!slot) return;
      if (state.expandedSteps.has(idx)) {
        state.expandedSteps.delete(idx);
        slot.innerHTML = "";
        b.textContent = "Detalles ▼";
      } else {
        state.expandedSteps.add(idx);
        slot.innerHTML = renderStepDetailsHtml(res.steps[idx]);
        slot.querySelectorAll("[data-open-item]").forEach(el => { el.onclick = () => openItemModal(Number(el.dataset.openItem)); });
        b.textContent = "Ocultar ▲";
      }
    };
  });

  renderPointTable(res);

  // Shopping List (persisted per profession, 0 ms surgical checkbox toggle!)
  const confTxt = res.shopConf === "p90" ? "Margen P90 (muy seguro)" : (res.shopConf === "p85" ? "Margen P85 (seguro)" : "Media esperada");
  $("shopping-subtitle").textContent = `${confTxt}${res.intermediatesList.length ? ` · ${res.intermediatesList.length} intermedios` : ""}`;
  const shopSet = getCheckedShopSet(res.prof);
  const toolSet = getCheckedToolSet(res.prof);
  updateShoppingProgress(res);

  const renderShopRow = (m) => {
    const isDone = shopSet.has(m.id);
    return `
      <div data-shop-row="${m.id}" class="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[var(--content)]/40 transition ${isDone ? "opacity-50" : ""}">
        <div class="flex items-center gap-2 min-w-0">
          <input type="checkbox" data-shop-check="${m.id}" ${isDone ? "checked" : ""} class="accent-[var(--success)] cursor-pointer shrink-0" aria-label="Marcar ${esc(m.info.name)} como comprado" />
          ${iconImgHtml(m.info.ic, 22, "wow-icon cursor-pointer", `data-tip-item="${m.id}" data-open-item="${m.id}"`)}
          <div class="min-w-0">
            <button data-open-item="${m.id}" data-tip-item="${m.id}" class="font-medium truncate q-${m.info.q} hover:underline text-left block max-w-full cursor-pointer ${isDone ? "line-through" : ""}">${esc(m.info.name)}</button>
            <div class="text-[11px] text-[var(--muted-foreground)]">${m.source === "vendor" ? "NPC" : m.source === "manual" ? "Manual" : "AH"} · ${fmtMoneyPlain(m.unitPrice)}/u</div>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="font-bold font-mono tabular text-xs">×${Math.ceil(m.qty)}</div>
          <div class="text-[11px]">${fmtMoney(m.subtotal)}</div>
        </div>
      </div>
    `;
  };
  const ahItems = res.shoppingList.filter(m => m.group !== "vendor");
  const npcItems = res.shoppingList.filter(m => m.group === "vendor");
  const ahSum = ahItems.reduce((a, b) => a + b.subtotal, 0);
  const npcSum = npcItems.reduce((a, b) => a + b.subtotal, 0);
  let shopHtml = "";
  if (res.requiredTools?.length) {
    shopHtml += `<div class="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide bg-[var(--warning)]/12 text-[var(--warning)] flex justify-between"><span>🛠️ Herramientas necesarias (${res.requiredTools.length})</span><span>Equipo</span></div>`;
    shopHtml += res.requiredTools.map(tl => {
      const isT = toolSet.has(tl.id);
      return `
        <div data-tool-row="${tl.id}" class="px-3.5 py-1.5 flex items-center justify-between gap-2 hover:bg-[var(--content)]/40 transition ${isT ? "opacity-50" : ""}">
          <div class="flex items-center gap-2 min-w-0">
            <input type="checkbox" data-tool-check="${tl.id}" ${isT ? "checked" : ""} class="accent-[var(--success)] cursor-pointer shrink-0" aria-label="Ya tengo ${esc(tl.name)}" />
            ${iconImgHtml(tl.ic, 20)}
            <div class="min-w-0">
              <div class="font-medium truncate text-xs ${isT ? "line-through" : ""}">${esc(tl.name)} <span class="text-[10px] font-mono text-[var(--muted-foreground)]">(nv.${tl.minSkill}+)</span></div>
              <div class="text-[10px] text-[var(--muted-foreground)] truncate">${esc(tl.srcLabel)}</div>
            </div>
          </div>
          <div class="text-right shrink-0 text-[11px] font-mono">${tl.price != null && tl.price > 0 ? fmtMoneyPlain(tl.price) : "—"}</div>
        </div>
      `;
    }).join("");
  }
  if (res.gatheredList?.length) {
    shopHtml += `<div class="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide bg-[var(--success)]/10 text-[var(--success)] flex justify-between"><span>⛏️ Recolectado por ti (${res.gatheredList.length})</span><span>~${fmtMoneyPlain(res.gatheredAhValue)}</span></div>`;
    shopHtml += res.gatheredList.map(gm => `
      <div class="px-3.5 py-1.5 flex items-center justify-between gap-2 hover:bg-[var(--content)]/40 transition">
        <div class="flex items-center gap-2 min-w-0">
          ${iconImgHtml(gm.info.ic, 20, "wow-icon cursor-pointer", `data-tip-item="${gm.id}" data-open-item="${gm.id}"`)}
          <div class="min-w-0">
            <button data-open-item="${gm.id}" data-tip-item="${gm.id}" class="font-medium truncate q-${gm.info.q} hover:underline text-left block max-w-full cursor-pointer text-xs">${esc(gm.info.name)}</button>
            <div class="text-[10px] text-[var(--muted-foreground)]">Autoabastecido · 0g AH</div>
          </div>
        </div>
        <div class="text-right shrink-0 font-bold font-mono tabular text-xs text-[var(--success)]">×${Math.ceil(gm.qty)}</div>
      </div>
    `).join("");
  }
  if (res.intermediatesList.length) {
    shopHtml += `<div class="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide bg-[var(--content)] text-[var(--primary)]">Intermedios extra a fabricar (grises)</div>`;
    shopHtml += res.intermediatesList.map(im => `
      <div class="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[var(--content)]/40 transition">
        <div class="flex items-center gap-2 min-w-0">
          ${iconImgHtml(im.info.ic, 22, "wow-icon cursor-pointer", `data-tip-item="${im.id}" data-open-item="${im.id}"`)}
          <div class="min-w-0">
            <button data-open-item="${im.id}" data-tip-item="${im.id}" class="font-medium truncate q-${im.info.q} hover:underline text-left block max-w-full cursor-pointer">${esc(im.info.name)}</button>
            <div class="text-[11px] text-[var(--muted-foreground)]">Fabricar (${esc(getRecipeName(im.recipe))})</div>
          </div>
        </div>
        <div class="text-right shrink-0 font-bold font-mono tabular">×${Math.ceil(im.qty)}</div>
      </div>
    `).join("");
  }
  if (ahItems.length) {
    shopHtml += `<div class="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide bg-[var(--content)] text-[var(--muted-foreground)] flex justify-between"><span>Subasta AH (${ahItems.length})</span><span>${fmtMoneyPlain(ahSum)}</span></div>`;
    shopHtml += ahItems.map(renderShopRow).join("");
  }
  if (npcItems.length) {
    shopHtml += `<div class="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide bg-[var(--content)] text-[var(--muted-foreground)] flex justify-between"><span>Vendedor NPC (${npcItems.length})</span><span>${fmtMoneyPlain(npcSum)}</span></div>`;
    shopHtml += npcItems.map(renderShopRow).join("");
  }
  $("shopping-list").innerHTML = shopHtml || '<div class="p-4 text-xs text-[var(--muted-foreground)]">Sin materiales.</div>';

  // 0 ms surgical checkbox toggles (NO scroll jump, NO route recomputation!)
  $("shopping-list").querySelectorAll("input[data-tool-check]").forEach(cb => {
    cb.onchange = () => {
      const id = Number(cb.dataset.toolCheck);
      if (cb.checked) toolSet.add(id); else toolSet.delete(id);
      savePrefs();
      const row = cb.closest("[data-tool-row]");
      row?.classList.toggle("opacity-50", cb.checked);
      row?.querySelector(".font-medium")?.classList.toggle("line-through", cb.checked);
    };
  });
  $("shopping-list").querySelectorAll("input[data-shop-check]").forEach(cb => {
    cb.onchange = () => {
      const id = Number(cb.dataset.shopCheck);
      if (cb.checked) shopSet.add(id); else shopSet.delete(id);
      savePrefs();
      const row = cb.closest("[data-shop-row]");
      row?.classList.toggle("opacity-50", cb.checked);
      row?.querySelector("button[data-open-item]")?.classList.toggle("line-through", cb.checked);
      updateShoppingProgress(res);
    };
  });
  $("shopping-list").querySelectorAll("[data-open-item]").forEach(el => {
    el.onclick = () => openItemModal(Number(el.dataset.openItem));
  });
  if ($("btn-clear-shopping")) {
    $("btn-clear-shopping").onclick = () => {
      shopSet.clear();
      savePrefs();
      $("shopping-list").querySelectorAll("input[data-shop-check]").forEach(cb => {
        cb.checked = false;
        const row = cb.closest("[data-shop-row]");
        row?.classList.remove("opacity-50");
        row?.querySelector("button[data-open-item]")?.classList.remove("line-through");
      });
      updateShoppingProgress(res);
    };
  }

  // Recipes & Ranks Checklist
  $("learn-total-badge").innerHTML = `Total: ${fmtMoney(res.learnCost)}`;
  const rankListHtml = res.rankMilestones.map(rk => `
    <div class="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[var(--primary)]/5 hover:bg-[var(--content)]/40 transition">
      <div class="min-w-0">
        <div class="font-semibold text-[var(--primary)]">Rango ${esc(getRankDisplayName(rk))} (hasta ${rk.cap}) <span class="text-[10px] font-normal text-[var(--muted-foreground)]">· Ref. Classic</span></div>
        <div class="text-[11px] text-[var(--muted-foreground)] truncate">Req skill ${rk.reqSkill} · PJ nv.${rk.reqLvl}${rk.note ? ` · ${esc(rk.note)}` : ""}</div>
      </div>
      <div class="text-right shrink-0 font-medium">${rk.effCost > 0 ? fmtMoney(rk.effCost) : '<span class="text-[var(--muted-foreground)]">Gratis</span>'}</div>
    </div>
  `).join("");
  $("learn-list").innerHTML = rankListHtml + res.learnList.map(l => {
    const tipAttr = l.ev.learn.itemId ? `data-tip-item="${l.ev.learn.itemId}"` : `data-tip-spell="${l.ev.r.s}"`;
    const clickAttr = l.ev.learn.itemId ? `data-open-item="${l.ev.learn.itemId}"` : `data-open-recipe="${l.ev.r.s}"`;
    const known = state.knownRecipes.has(l.ev.r.s);
    return `
      <div class="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[var(--content)]/40 transition">
        <div class="flex items-center gap-2 min-w-0">
          <button data-known-side="${l.ev.r.s}" title="Marcar como ya aprendida" class="text-[11px] px-1.5 py-0.5 rounded border cursor-pointer shrink-0 ${known ? "bg-[var(--success)]/15 border-[var(--success)] text-[var(--success)]" : "bg-[var(--content)] border-[var(--border)] text-[var(--muted-foreground)]"}">✓</button>
          ${iconImgHtml(l.ev.r.ic, 22, "wow-icon cursor-pointer", `${tipAttr} ${clickAttr}`)}
          <div class="min-w-0">
            <button ${clickAttr} ${tipAttr} class="font-medium truncate hover:underline text-left block max-w-full cursor-pointer">${esc(getRecipeName(l.ev.r))}</button>
            <div class="text-[11px] text-[var(--muted-foreground)] truncate">Req ${l.ev.r.req} (paso ${l.firstUsedAt}) · ${esc(l.ev.learn.label)}</div>
          </div>
        </div>
        <div class="text-right shrink-0 font-medium text-xs">
          ${l.ev.learn.known ? '<span class="text-[var(--success)]">Conocida</span>' : (l.ev.learn.cost ? fmtMoney(l.ev.learn.cost) : '<span class="text-[var(--muted-foreground)]">Gratis</span>')}
        </div>
      </div>
    `;
  }).join("");
  $("learn-list").querySelectorAll("button[data-known-side]").forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.knownSide);
      if (state.knownRecipes.has(id)) state.knownRecipes.delete(id);
      else state.knownRecipes.add(id);
      savePrefs(); renderRoute(onGoToProfit);
    };
  });
  $("learn-list").querySelectorAll("[data-open-item]").forEach(el => { el.onclick = () => openItemModal(Number(el.dataset.openItem)); });
  $("learn-list").querySelectorAll("[data-open-recipe]").forEach(el => { el.onclick = () => openRouteRecipeModal(Number(el.dataset.openRecipe)); });
}
