// Static domain constants & Spanish/English localization tables

export const PROFS = [
  { slug: "tailoring",      id: 197, name: "Tailoring",      es: "Sastrería",         ic: 136249 },
  { slug: "enchanting",     id: 333, name: "Enchanting",     es: "Encantamiento",     ic: 136244 },
  { slug: "leatherworking", id: 165, name: "Leatherworking", es: "Peletería",         ic: 136247 },
  { slug: "blacksmithing",  id: 164, name: "Blacksmithing",  es: "Herrería",          ic: 136241 },
  { slug: "alchemy",        id: 171, name: "Alchemy",        es: "Alquimia",          ic: 136240 },
  { slug: "engineering",    id: 202, name: "Engineering",    es: "Ingeniería",        ic: 136243 },
  { slug: "cooking",        id: 185, name: "Cooking",        es: "Cocina",            ic: 133971, secondary: true },
  { slug: "first-aid",      id: 129, name: "First Aid",      es: "Primeros Auxilios", ic: 135966, secondary: true },
  { slug: "mining",         id: 186, name: "Mining",         es: "Minería",           ic: 136248, gathering: true },
];

export const GATHER_PROFS = [
  { slug: "herbalism", id: 182, name: "Herbalism", es: "Herboristería", ic: 136246, pairCraft: "alchemy" },
  { slug: "skinning",  id: 393, name: "Skinning",  es: "Desuello",      ic: 134366, pairCraft: "leatherworking" },
  { slug: "fishing",   id: 356, name: "Fishing",   es: "Pesca",         ic: 136245, pairCraft: "cooking", secondary: true },
];

export const ALL_ROUTE_PROFS = [...PROFS, ...GATHER_PROFS];
export const PROF_BY_SLUG = Object.fromEntries(ALL_ROUTE_PROFS.map(p => [p.slug, p]));
export const GATHER_BY_SLUG = Object.fromEntries(GATHER_PROFS.map(p => [p.slug, p]));

export const CRAFT_PAIR_MAP = {
  blacksmithing:  { source: "mining",      label: "⛏️ Con Minería (menas/piedras)",   short: "Minería" },
  engineering:    { source: "mining",      label: "⛏️ Con Minería (menas/piedras)",   short: "Minería" },
  alchemy:        { source: "herbalism",   label: "🌿 Con Herboristería (plantas)",   short: "Herboristería" },
  leatherworking: { source: "skinning",    label: "🐾 Con Desuello (cueros/pellejos)", short: "Desuello" },
  cooking:        { source: "fishing",     label: "🎣 Con Pesca (peces)",             short: "Pesca" },
  tailoring:      { source: "cloth_drops", label: "🧵 Con Botín de Telas (1–60)",     short: "Botín de telas" },
  enchanting:     { source: "disenchant",  label: "✨ Con Desencantar (verdes)",      short: "Desencantar" },
  "first-aid":    { source: "cloth_drops", label: "🧵 Con Botín de Telas (1–60)",     short: "Botín de telas" },
  mining:         { source: "mining",      label: "⛏️ Con Picar Vetas propias",       short: "Vetas propias" },
};

export const GATHER_COMPANION_META = {
  mining:      { id: "mining",      label: "⛏️ Minería",        short: "Minería",       ic: 136248 },
  herbalism:   { id: "herbalism",   label: "🌿 Herboristería",  short: "Herboristería", ic: 136246 },
  skinning:    { id: "skinning",    label: "🐾 Desuello",       short: "Desuello",      ic: 134366 },
  fishing:     { id: "fishing",     label: "🎣 Pesca",          short: "Pesca",         ic: 136245 },
  cloth_drops: { id: "cloth_drops", label: "🧵 Botín de Telas", short: "Telas",         ic: 132889 },
  disenchant:  { id: "disenchant",  label: "✨ Desencantar",    short: "Desencantar",   ic: 132853 },
};

export const VALID_COMPANIONS = new Set(["none", "mining", "herbalism", "skinning", "fishing", "cloth_drops", "disenchant"]);

export const REQUIRED_TOOLS_BY_PROF = {
  enchanting: [
    { id: 6218, name: "Runed Copper Rod", minSkill: 1, maxSkill: 300, ic: 135225, src: "Craft Encant. / AH", fallbackCost: 800 },
    { id: 6339, name: "Runed Silver Rod", minSkill: 100, maxSkill: 300, ic: 135138, src: "Craft Encant. 100 / AH", fallbackCost: 6500 },
    { id: 11130, name: "Runed Golden Rod", minSkill: 150, maxSkill: 300, ic: 135147, src: "Craft Encant. 150 / AH", fallbackCost: 22000 },
    { id: 11145, name: "Runed Truesilver Rod", minSkill: 200, maxSkill: 300, ic: 135148, src: "Craft Encant. 200 / AH", fallbackCost: 55000 },
    { id: 16207, name: "Runed Arcanite Rod", minSkill: 290, maxSkill: 300, ic: 135471, src: "Craft Encant. 290 (Fórmula NPC)", fallbackCost: 250000 },
  ],
  blacksmithing: [
    { id: 5956, name: "Blacksmith Hammer", minSkill: 1, maxSkill: 300, ic: 133057, src: "Vendedor NPC (Herrería)", npcCost: 18 },
  ],
  engineering: [
    { id: 5956, name: "Blacksmith Hammer", minSkill: 1, maxSkill: 300, ic: 133057, src: "Vendedor NPC (Suministros)", npcCost: 18 },
    { id: 6219, name: "Arclight Spanner", minSkill: 50, maxSkill: 300, ic: 134520, src: "Craft Ing. 50 / AH", fallbackCost: 2500 },
    { id: 10498, name: "Gyromatic Micro-Adjustor", minSkill: 175, maxSkill: 300, ic: 134429, src: "Craft Ing. 175 / AH", fallbackCost: 12000 },
  ],
  alchemy: [
    { id: 9149, name: "Philosopher's Stone", minSkill: 225, maxSkill: 300, ic: 134333, src: "Craft Alquimia 225", fallbackCost: 35000, optionalNote: "Solo para transmutaciones", transmuteOnly: true },
  ],
  cooking: [
    { id: 4471, name: "Flint and Tinder", minSkill: 1, maxSkill: 300, ic: 7808148, src: "Vendedor NPC (General)", npcCost: 138 },
    { id: 4470, name: "Simple Wood", minSkill: 1, maxSkill: 300, ic: 135435, src: "Vendedor NPC (hoguera básica)", npcCost: 38 },
  ],
  mining: [
    { id: 2901, name: "Mining Pick", minSkill: 1, maxSkill: 300, ic: 136248, src: "Vendedor NPC (Minería)", npcCost: 81 },
  ],
  skinning: [
    { id: 7005, name: "Skinning Knife", minSkill: 1, maxSkill: 300, ic: 135641, src: "Vendedor NPC (Comercio)", npcCost: 82 },
  ],
  fishing: [
    { id: 6256, name: "Fishing Pole", minSkill: 1, maxSkill: 300, ic: 136245, src: "Vendedor NPC (Pesca)", npcCost: 23 },
  ],
};

export const ROUTE_STYLE_META = {
  mining:      { label: "Minería",       color: "#f59e0b", pillCls: "text-amber-400 border-amber-500/40 bg-amber-500/10" },
  herbalism:   { label: "Herboristería", color: "#34c784", pillCls: "text-emerald-400 border-emerald-500/40 bg-emerald-500/10" },
  skinning:    { label: "Desuello",      color: "#fb923c", pillCls: "text-orange-400 border-orange-500/40 bg-orange-500/10" },
  fishing:     { label: "Pesca",         color: "#38bdf8", pillCls: "text-sky-400 border-sky-500/40 bg-sky-500/10" },
  cloth_drops: { label: "Telas",         color: "#a78bfa", pillCls: "text-violet-400 border-violet-500/40 bg-violet-500/10" },
  disenchant:  { label: "Desencantar",   color: "#e879f9", pillCls: "text-fuchsia-400 border-fuchsia-500/40 bg-fuchsia-500/10" },
  default:     { label: "Ruta general",  color: "#f4f4f5", pillCls: "text-[var(--foreground)] border-[var(--border)] bg-[var(--card)]" },
};

export const PROF_SPECS = {
  blacksmithing: [
    { id: "armorsmith", label: "🛡️ Armorsmith (Armaduras)" },
    { id: "weaponsmith", label: "⚔️ Weaponsmith (Armas)" },
  ],
  engineering: [
    { id: "goblin", label: "💣 Ingeniería Goblin" },
    { id: "gnomish", label: "⚙️ Ingeniería Gnómica" },
  ],
  leatherworking: [
    { id: "dragonscale", label: "🐉 Dragonscale" },
    { id: "elemental", label: "🌿 Elemental" },
    { id: "tribal", label: "🪶 Tribal" },
  ],
};

export const SPEC_BADGE_MAP = {
  armorsmith:  { label: "🛡️ Armorsmith", cls: "badge-grey" },
  weaponsmith: { label: "⚔️ Weaponsmith", cls: "badge-grey" },
  goblin:      { label: "💣 Goblin", cls: "badge-orange" },
  gnomish:     { label: "⚙️ Gnómica", cls: "badge-green" },
  dragonscale: { label: "🐉 Dragonscale", cls: "badge-green" },
  elemental:   { label: "🌿 Elemental", cls: "badge-yellow" },
  tribal:      { label: "🪶 Tribal", cls: "badge-orange" },
};

export const HOUSE_LABELS = {
  "22": { label: "EU Normal · Horda (#114)", faction: "Horde" },
  "18": { label: "EU PvP · Alianza (#110)", faction: "Alliance" },
};

export const ACQ_TYPES = [
  { id: "trainer",  label: "Entrenador / Inicial", desc: "Fáciles: iniciales o enseñadas por instructor" },
  { id: "vendor",   label: "Vendedor (oro)",       desc: "Vendidas por NPC con oro/plata" },
  { id: "ah_drop",  label: "Subasta / Drop (BoE)", desc: "Patrones/esquemas comerciables en AH" },
  { id: "rep",      label: "Reputación",           desc: "Requieren rango de reputación con facción" },
  { id: "currency", label: "Moneda / BoP",         desc: "Merchant's Favor, fichas o ligadas al recoger" },
  { id: "quest",    label: "Misión / Ocultas",     desc: "Recompensas de misión o descubrimiento" },
];

export const PROF_RANKS = [
  { id: "apprentice", name: "Apprentice", nameEs: "Aprendiz", reqSkill: 1,   reqLvl: 1,  cap: 75,  cost: 10 },
  { id: "journeyman", name: "Journeyman", nameEs: "Oficial",  reqSkill: 50,  reqLvl: 10, cap: 150, cost: 500,  secCost: 500 },
  { id: "expert",     name: "Expert",     nameEs: "Experto",  reqSkill: 125, reqLvl: 20, cap: 225, cost: 5000, secCost: 10000, note: "Libro / Entrenador Experto" },
  { id: "artisan",    name: "Artisan",    nameEs: "Artesano", reqSkill: 200, reqLvl: 35, cap: 300, cost: 50000, secCost: 0, note: "Entrenador especial / Misión" },
];

export const BASIC_STATIONS = new Set(["", "Anvil", "Cooking Fire", "Forge"]);

// Concise descriptions so none truncate with ellipses on 1440px desktop cards
export const PROF_WIZ_DESC = {
  blacksmithing:  "Armaduras y armas · +Minería",
  alchemy:        "Pociones y elixires · +Herbor.",
  engineering:    "Explosivos y gafas · +Minería",
  leatherworking: "Cuero y malla · +Desuello",
  tailoring:      "Tela y bolsas · +Botín telas",
  enchanting:     "Encantamientos y varas · +DE",
  cooking:        "Comida y buffs · +Pesca",
  "first-aid":    "Vendas y antídotos · +Telas",
  mining:         "Fundición y vetas 1–300",
  herbalism:      "Rutas de plantas 1–300",
  skinning:       "Zonas de cueros 1–300",
  fishing:        "Caladeros y peces 1–300",
};

export const WIZ_ALGO_CARDS = [
  { id: "cheap_level", title: "Subir al menor coste", rec: true, desc: "Equilibra ahorro de oro y un número razonable de crafteos." },
  { id: "min_invest",  title: "Menor capital inicial", rec: false, desc: "Minimiza el oro que necesitas por adelantado sin depender de ventas." },
  { id: "safe_margin", title: "Ganar oro seguro",      rec: false, desc: "Prioriza recetas con beneficio positivo en el 100% del histórico." },
  { id: "min_crafts",  title: "Menos crafteos (Rápido)", rec: false, desc: "Sube en el menor tiempo posible reduciendo crafteos repetidos." },
];

export const ALGO_SHORT_LABELS = {
  cheap_level: "Menor coste",
  min_crafts:  "Menos crafteos",
  min_invest:  "Menor capital",
  safe_margin: "Margen seguro 🔒",
  dp:          "Máximo oro neto",
  marginal:    "Recetas ya sabidas",
};

export const DE_GREEN_TABLE = [
  [10, 10940, 2.0, 10938, 1.5, 10978],
  [15, 10940, 4.0, 10939, 1.5, 10978],
  [20, 10940, 4.0, 10998, 1.5, 10978],
  [25, 11083, 1.5, 11082, 1.5, 11084],
  [30, 11083, 4.0, 11134, 1.5, 11138],
  [35, 11137, 1.5, 11135, 1.5, 11139],
  [40, 11137, 4.0, 11174, 1.5, 11177],
  [45, 11176, 1.5, 11175, 1.5, 11178],
  [50, 11176, 4.0, 16202, 1.5, 14343],
  [55, 16204, 1.5, 16203, 1.5, 14344],
  [99, 16204, 3.5, 16203, 3.0, 14344],
];

// Tooltip lookup tables
export const INV_SLOTS = {
  0:"", 1:"Head", 2:"Neck", 3:"Shoulder", 4:"Shirt", 5:"Chest", 6:"Waist", 7:"Legs", 8:"Feet",
  9:"Wrist", 10:"Hands", 11:"Finger", 12:"Trinket", 13:"One-Hand", 14:"Off Hand", 15:"Ranged",
  16:"Back", 17:"Two-Hand", 18:"Bag", 19:"Tabard", 20:"Chest", 21:"Main Hand", 22:"Off Hand",
  23:"Held In Off-hand", 24:"Ammo", 25:"Thrown", 26:"Ranged", 27:"Quiver", 28:"Relic"
};
export const BIND_TYPES = { 1:"Binds when picked up", 2:"Binds when equipped", 3:"Binds when used", 4:"Quest Item" };
export const DMG_SCHOOLS = { 0:"", 1:"Holy ", 2:"Fire ", 3:"Nature ", 4:"Frost ", 5:"Shadow ", 6:"Arcane " };
export const TRIGGERS = { 0:"Use", 1:"Equip", 2:"Chance on hit", 4:"Use", 5:"Use", 6:"Use" };
export const PRIMARY_STATS = new Set([3, 4, 5, 6, 7]);
export const RES_STATS = { 51:"Fire Resistance", 52:"Frost Resistance", 53:"Holy Resistance", 54:"Shadow Resistance", 55:"Nature Resistance", 56:"Arcane Resistance" };
export const RATING_TEXTS = {
  16:"Improves your chance to hit by", 31:"Improves your chance to hit by",
  17:"Improves your chance to hit with ranged weapons by", 18:"Improves your chance to hit with spells by",
  19:"Improves your chance to get a critical strike by", 32:"Improves your chance to get a critical strike by",
  20:"Improves your chance to get a critical strike with ranged weapons by",
  21:"Improves your chance to get a critical strike with spells by",
  13:"Increases your chance to dodge an attack by", 14:"Increases your chance to parry an attack by",
  15:"Increases your chance to block attacks with a shield by",
  28:"Increases your melee attack speed by", 29:"Increases your ranged attack speed by",
  30:"Increases your casting speed by", 36:"Increases your attack and casting speed by",
  44:"Your attacks ignore armor equal to"
};
export const CLASS_NAMES = { 1:"Warrior", 2:"Paladin", 3:"Hunter", 4:"Rogue", 5:"Priest", 7:"Shaman", 8:"Mage", 9:"Warlock", 11:"Druid" };
export const CLASS_COLORS = { 1:"#C69B6D", 2:"#F48CBA", 3:"#AAD372", 4:"#FFF468", 5:"#FFFFFF", 7:"#0070DD", 8:"#3FC7EB", 9:"#8788EE", 11:"#FF7C0A" };
export const REP_RANKS = ["Hated", "Hostile", "Unfriendly", "Neutral", "Friendly", "Honored", "Revered", "Exalted"];
