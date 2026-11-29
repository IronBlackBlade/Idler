/*
 * Czyste wzory postępu postaci: EXP do następnego poziomu, punkty za poziom,
 * nagrody za potwora. Bez dostępu do `player` i DOM – testowane samym Node
 * (tests/progressionCore.test.js); w przeglądarce zwykły skrypt globalny.
 */
(function (root) {
    /*
     * Punkty umiejętności: 1 pkt co 2 poziomy (parzyste poziomy)
     * oraz dodatkowy 1 pkt co 10 poziomów.
     */
    const SKILL_POINT_EVERY_LEVELS = 2;
    const SKILL_POINT_BONUS_EVERY_LEVELS = 10;

    function getSkillPointsForLevel(level) {
        let points = 0;

        if (level % SKILL_POINT_EVERY_LEVELS === 0) {
            points += 1;
        }

        if (level % SKILL_POINT_BONUS_EVERY_LEVELS === 0) {
            points += 1;
        }

        return points;
    }

    /* Punkty atrybutów: 5 za każdy poziom, +5 co 5 poziomów. */
    function getAttributePointsForLevel(level) {
        return 5 + (level % 5 === 0 ? 5 : 0);
    }

    function calculateExpToNextLevel(level) {
        const normalizedLevel = Math.max(1, Math.floor(Number(level) || 1));
        const levelIndex = normalizedLevel - 1;
        const lateGameIndex = Math.max(0, levelIndex - 20);

        const baseRequirement =
            120 + levelIndex * 80 + Math.pow(levelIndex, 1.55) * 35 + Math.pow(lateGameIndex, 2) * 15;

        const progressionMultiplier = 1 + Math.max(0, normalizedLevel - 10) * 0.25;

        // Dodatkowe wydłużenie ścieżki 1-100: ok. 1.0x na początku,
        // ok. 6.5x na 99. poziomie (cel: ok. 60 godzin ciągłej gry).
        const progressionPacingMultiplier = 1 + 5.5 * Math.pow(Math.min(1, levelIndex / 99), 1.5);

        return Math.floor(baseRequirement * progressionMultiplier * progressionPacingMultiplier);
    }

    /*
     * Nagroda za potwora: wartość bazowa × bonus procentowy zestawów ×
     * mnożnik lokacji × mnożnik bestiariusza, zaokrąglona w dół.
     */
    function calculateKillReward(baseValue, setBonusPercent, locationMultiplier, bestiaryMultiplier) {
        return Math.floor(baseValue * (1 + setBonusPercent / 100) * locationMultiplier * bestiaryMultiplier);
    }

    /*
     * Dolicza EXP do stanu {level, exp, attributePoints, skillPoints} i awansuje
     * tak długo, jak starcza EXP. Zwraca listę zdobytych poziomów
     * [{level, attributePoints, skillPoints}]. Nie robi nic poza liczeniem.
     */
    function applyExperience(state, expToNextLevel) {
        const gained = [];

        while (state.exp >= expToNextLevel(state.level)) {
            state.exp -= expToNextLevel(state.level);
            state.level++;

            const attributePoints = getAttributePointsForLevel(state.level);
            const skillPoints = getSkillPointsForLevel(state.level);

            state.attributePoints += attributePoints;
            state.skillPoints += skillPoints;
            gained.push({ level: state.level, attributePoints, skillPoints });
        }

        return gained;
    }

    const api = {
        SKILL_POINT_EVERY_LEVELS,
        SKILL_POINT_BONUS_EVERY_LEVELS,
        getSkillPointsForLevel,
        getAttributePointsForLevel,
        calculateExpToNextLevel,
        calculateKillReward,
        applyExperience
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
