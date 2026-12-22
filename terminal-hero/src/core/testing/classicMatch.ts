import type { GameConfig } from "../config";
import { TdEngine } from "../tdEngine";

/**
 * Valores da etapa 2 fixos: uma onda de 8 errantes, sem intervalo nem bônus, que termina em vitória.
 * Isola os testes das regras básicas da calibração do jogo.
 */
export function classicConfig({
    enemyHp = 20,
    waveSize = 8,
    ...overrides
}: Partial<GameConfig> & { enemyHp?: number; waveSize?: number } = {}): GameConfig {
    return {
        tickMs: 500,
        startingMoney: 100,
        baseHp: 5,
        towerCost: 50,
        towerRange: 3,
        towerDamage: 5,
        towerFireInterval: 2,
        enemies: {
            errante: { name: "Errante", cost: 1, minWave: 1, hp: enemyHp, speed: 100, reward: 10 },
        },
        baseBudget: waveSize,
        budgetPerWave: 0,
        hpGrowthPerWave: 0,
        spawnInterval: 3,
        burstMinWave: Infinity,
        burstSize: 4,
        burstGap: 1,
        burstPause: 8,
        firstWaveDelay: 0,
        waveDelay: 0,
        waveBonusBase: 0,
        waveBonusPerWave: 0,
        maxWaves: 1,
        ...overrides,
    };
}

export function classicMatch(overrides: Parameters<typeof classicConfig>[0] = {}, seed = 1): TdEngine {
    return new TdEngine(classicConfig(overrides), seed);
}
