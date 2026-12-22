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
        towers: {
            pulso: {
                name: "Pulso",
                role: "",
                area: false,
                levels: [
                    { cost: 50, damage: 5, range: 3, interval: 2 },
                    { cost: 60, damage: 8, range: 4, interval: 2 },
                    { cost: 90, damage: 12, range: 5, interval: 1 },
                ],
            },
            marreta: {
                name: "Marreta",
                role: "",
                area: false,
                levels: [
                    { cost: 90, damage: 30, range: 6, interval: 6 },
                    { cost: 100, damage: 50, range: 7, interval: 6 },
                    { cost: 150, damage: 80, range: 8, interval: 5 },
                ],
            },
            nevoa: {
                name: "Névoa",
                role: "",
                area: true,
                levels: [
                    { cost: 70, damage: 1, range: 3, interval: 4, slow: { speedPercent: 50, ticks: 3 } },
                    { cost: 80, damage: 2, range: 3, interval: 4, slow: { speedPercent: 40, ticks: 4 } },
                    { cost: 120, damage: 3, range: 4, interval: 3, slow: { speedPercent: 25, ticks: 4 } },
                ],
            },
        },
        sellRatio: 0.6,
        enemies: {
            errante: { name: "Errante", cost: 1, minWave: 1, hp: enemyHp, speed: 100, armor: 0, reward: 10 },
            // Fora das ondas clássicas; os testes de tipos baixam o minWave.
            faisca: { name: "Faísca", cost: 1, minWave: Infinity, hp: 20, speed: 200, armor: 0, reward: 10 },
            casca: { name: "Casca", cost: 1, minWave: Infinity, hp: 100, speed: 100, armor: 4, reward: 10 },
            bloco: { name: "Bloco", cost: 1, minWave: Infinity, hp: 100, speed: 50, armor: 0, reward: 10 },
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
