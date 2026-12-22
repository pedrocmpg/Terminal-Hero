import { DEFAULT_CONFIG, type EnemyType, type GameConfig } from "./config";
import { createRng, mixSeed } from "./rng";

export type SpawnPattern = "fila" | "rajada";

export interface Spawn {
    type: EnemyType;
    /** Ticks desde o início da onda. */
    at: number;
}

export interface Wave {
    number: number;
    pattern: SpawnPattern;
    spawns: Spawn[];
}

export function waveBudget(waveNumber: number, config: GameConfig = DEFAULT_CONFIG): number {
    return config.baseBudget + waveNumber * config.budgetPerWave;
}

export function enemyHp(type: EnemyType, waveNumber: number, config: GameConfig = DEFAULT_CONFIG): number {
    return Math.round(config.enemies[type].hp * (1 + config.hpGrowthPerWave) ** (waveNumber - 1));
}

export function waveBonus(waveNumber: number, config: GameConfig = DEFAULT_CONFIG): number {
    return config.waveBonusBase + waveNumber * config.waveBonusPerWave;
}

function spawnTick(index: number, pattern: SpawnPattern, config: GameConfig): number {
    if (pattern === "fila") return index * config.spawnInterval;
    const group = Math.floor(index / config.burstSize);
    const groupLength = (config.burstSize - 1) * config.burstGap + config.burstPause;
    return group * groupLength + (index % config.burstSize) * config.burstGap;
}

/** Monta a onda sorteando inimigos até o orçamento não comprar mais nenhum tipo liberado. */
export function generateWave(waveNumber: number, seed: number, config: GameConfig = DEFAULT_CONFIG): Wave {
    const rng = createRng(mixSeed(seed, waveNumber));
    const pattern: SpawnPattern = waveNumber >= config.burstMinWave && rng() < 0.5 ? "rajada" : "fila";
    const unlocked = (Object.keys(config.enemies) as EnemyType[]).filter(
        (type) => config.enemies[type].minWave <= waveNumber
    );

    const spawns: Spawn[] = [];
    let budget = waveBudget(waveNumber, config);
    for (;;) {
        const affordable = unlocked.filter((type) => config.enemies[type].cost <= budget);
        if (affordable.length === 0) break;
        const type = affordable[Math.floor(rng() * affordable.length)];
        budget -= config.enemies[type].cost;
        spawns.push({ type, at: spawnTick(spawns.length, pattern, config) });
    }
    return { number: waveNumber, pattern, spawns };
}
