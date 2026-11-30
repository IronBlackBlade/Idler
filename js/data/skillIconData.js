/*
 * Ikony węzłów drzewek umiejętności. Kolejność wyboru (js/ui/skillsUI.js,
 * getSkillNodeIcon): ikona w danych umiejętności (sygnatury) -> SKILL_ICON_BY_ID
 * (wyjątki) -> SKILL_ICON_BY_EFFECT (po rodzaju efektu, z wariantami klas)
 * -> reguły po nazwie -> ikona drzewka.
 */
const SKILL_ICON_BY_ID = {
    // czary (kategorie magii)
    fireball: "🔥", frost_bolt: "❄️", arcane_missiles: "🔮", ignite: "🕯️", meteor: "☄️",
    healing: "💚", arcane_barrier: "🔰", mana_shield: "🛡️", regeneration: "🌱", mirror_image: "🪞",
    // zwiadowca / ogólne
    skilled_hands: "🖐️", unyielding_explorer: "🧭",
    // bronie
    evasive_archery: "💨", rapid_draw: "⚡", blade_rhythm: "⚡", mana_weaving: "🌀",
    mana_resonance: "🔮", deep_reserves: "💧", blunt_capstone: "💪", steady_mechanism: "🎯",
    crossbow_capstone: "🎯", wand_capstone: "🪄", arcane_conduit: "🪄", magic_weapon_mastery: "🪄",
    // drzewka klas
    hunter_training: "🏹", hunter_reflexes: "💨", mage_training: "🧙", guardian_training: "🛡️",
    rogue_training: "🗡️", warrior_training: "⚔️", quality_control: "🔍", trade_orders_capstone: "📜",
    // ofensywne i defensywne umiejętności aktywne
    war_rend: "🩸", war_battle_cry: "📣", war_blood_frenzy: "😡",
    ber_bloodthirst: "🧛", ber_reckless_fury: "💢", ber_rampage: "🐗",
    sl_armor_breaker: "🔨", sl_executioner_blow: "🪓", sl_iron_bulwark: "🛡️",
    hun_quick_shot: "🏹", hun_hunters_mark: "🎯", hun_evasive_roll: "🤸",
    arc_arrow_rain: "🌧️", arc_piercing_shot: "🪡", arc_eagle_eye: "🦅",
    cro_heavy_bolt: "🔩", cro_finishing_bolt: "💀", cro_precision: "🎯",
    mag_energy_surge: "⚡", mag_elemental_power: "🌪️", mag_mana_surge: "💧",
    wlk_shadow_curse: "🌑", wlk_soul_drain: "👻", wlk_dark_mastery: "🕳️",
    dru_regrowth: "🌱", dru_barkskin: "🌳", dru_thorn_lash: "🌵", dru_vitality: "🍃",
    grd_shield_bash: "🛡️", grd_stand_firm: "🧱", grd_second_wind: "🌬️",
    bas_fortress: "🏰", bas_crushing_shield: "🔨", bas_bulwark: "🧱",
    lgt_holy_light: "🌟", lgt_radiant_strike: "☀️", lgt_blessing: "🙏",
    rog_backstab: "🗡️", rog_shadow_veil: "🌫️", rog_adrenaline: "💉",
    poi_venom_strike: "🐍", poi_toxic_cloud: "☁️", poi_toxicology: "⚗️",
    ass_assassinate: "🔪", ass_deadly_strike: "💀"
};

/* Klucz efektu -> ikona; { default, <classId>: wariant } gdy klasa zmienia wygląd. */
const SKILL_ICON_BY_EFFECT = {
    meleeDamagePercentPerLevel: { default: "⚔️", rogue: "🗡️", guardian: "🔨" },
    rangedDamagePercentPerLevel: "🏹",
    magicDamagePercentPerLevel: "🪄",
    offensiveSpellDamagePercentPerLevel: "💥",
    defensiveSpellPowerPercentPerLevel: "🔰",
    critChancePercentPerLevel: "🎯",
    critDamagePercentPerLevel: "💥",
    rangedCritChancePercentPerLevel: "🎯",
    rangedCritDamagePercentPerLevel: "💥",
    rangedAttackSpeedPercentPerLevel: "⚡",
    rogueAttackSpeedPercentPerLevel: "⚡",
    maxHpPercentPerLevel: "❤️",
    maxManaPercentPerLevel: "💧",
    spellManaCostReductionPercentPerLevel: "💎",
    armorPercentPerLevel: "🛡️",
    receivedDamageReductionPercentPerLevel: "🧱",
    guardianDamageReductionPercentPerLevel: "🧱",
    dodgeChancePercentPerLevel: "💨"
};

function getSkillIconFromData(skill) {
    if (!skill) return null;

    if (skill.icon) return skill.icon;

    if (SKILL_ICON_BY_ID[skill.id]) return SKILL_ICON_BY_ID[skill.id];

    const effectKey = Object.keys(skill.effect || {})[0];
    const entry = SKILL_ICON_BY_EFFECT[effectKey];

    if (!entry) return null;

    if (typeof entry === "string") return entry;

    return entry[skill.requiredClass] || entry.default;
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { SKILL_ICON_BY_ID, SKILL_ICON_BY_EFFECT, getSkillIconFromData };
}
