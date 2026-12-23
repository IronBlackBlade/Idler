/*
 * Odtwarzalna symulacja czasu profesji zbierackich do poziomu 100.
 * Stawki EXP/h pochodzą z audytu 0.5.135: oczekiwany EXP z dropów,
 * bez bonusów narzędzi, mikstur, umiejętności i towarzyszy.
 * Model przełącza na najlepszy odblokowany obszar natychmiast po osiągnięciu poziomu.
 */
const AREAS = {
  mining: {
    requirements: [1, 10, 20, 35, 50, 65, 85],
    expPerHour: [1282.68, 1397.66, 1557.60, 2226.03, 2648.40, 3309.93, 4340.24],
    maxScale: 5.65,
    baseExp: level => Math.floor(100 + (level - 1) * 8 + Math.pow(level - 1, 1.7) * 4.8),
  },
  herbalism: {
    requirements: [1, 10, 20, 35, 50, 65, 85],
    expPerHour: [1305.54, 1481.47, 1675.80, 2248.46, 2540.40, 3309.93, 4340.24],
    maxScale: 5.63,
    baseExp: level => Math.floor(100 + (level - 1) * 8 + Math.pow(level - 1, 1.7) * 4.8),
  },
  fishing: {
    requirements: [1, 15, 35, 55, 80],
    expPerHour: [2261.52, 4759.10, 7533.24, 10218.02, 14382.90],
    maxScale: 7.18,
    baseExp: level => Math.floor(175 + (level - 1) * 19 + Math.pow(level - 1, 1.72) * 12.3),
  },
};

function simulateGatheringHours(profession) {
  const config = AREAS[profession];
  if (!config) throw new Error(`Unknown profession: ${profession}`);
  let totalHours = 0;
  for (let level = 1; level < 100; level += 1) {
    const progress = (level - 1) / 99;
    const scale = 1 + (config.maxScale - 1) * progress * progress;
    const requiredExp = Math.floor(config.baseExp(level) * scale);
    let areaIndex = 0;
    for (let i = 1; i < config.requirements.length; i += 1) {
      if (config.requirements[i] <= level) areaIndex = i;
    }
    totalHours += requiredExp / config.expPerHour[areaIndex];
  }
  return totalHours;
}

if (require.main === module) {
  for (const profession of Object.keys(AREAS)) {
    process.stdout.write(`${profession}: ${simulateGatheringHours(profession).toFixed(2)} h\n`);
  }
}

module.exports = { simulateGatheringHours };
