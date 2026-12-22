import { formatTable, SIM_SEEDS, simulate, WAVE_CAP } from "./simulate";

const results = simulate();
console.log(`Onda alcançada em ${SIM_SEEDS.length} partidas por estratégia (seeds ${SIM_SEEDS[0]} a ${SIM_SEEDS.at(-1)}, limite ${WAVE_CAP}):\n`);
console.log(formatTable(results));
