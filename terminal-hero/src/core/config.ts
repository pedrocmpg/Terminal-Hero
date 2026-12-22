export type TowerType = "pulso";

export interface TowerLevel {
    /** Preço para chegar a este nível: no nível 1, o de construir; nos demais, o da melhoria. */
    cost: number;
    damage: number;
    /** Alcance em distância de Chebyshev: max(|dx|, |dy|), ou seja, um quadrado ao redor da torre. */
    range: number;
    /** Ticks entre um disparo e outro. */
    interval: number;
}

export interface TowerDef {
    name: string;
    /** Índice 0 = nível 1. */
    levels: readonly TowerLevel[];
}

export type EnemyType = "errante";

export interface EnemyDef {
    name: string;
    /** Quanto o tipo consome do orçamento de ameaça da onda. */
    cost: number;
    /** Primeira onda em que o tipo pode aparecer. */
    minWave: number;
    /** Vida na onda 1; cresce com `hpGrowthPerWave`. */
    hp: number;
    /** Centésimos de casa por tick (100 = uma casa por tick). */
    speed: number;
    /** Dinheiro ao morrer. */
    reward: number;
}

/** Todos os valores de balanceamento do jogo. */
export interface GameConfig {
    tickMs: number;
    startingMoney: number;
    baseHp: number;

    towers: Record<TowerType, TowerDef>;
    /** Parte do total investido na torre que volta ao vender. */
    sellRatio: number;

    enemies: Record<EnemyType, EnemyDef>;

    /** Orçamento de ameaça da onda n = baseBudget + n * budgetPerWave. */
    baseBudget: number;
    budgetPerWave: number;
    /** Crescimento composto da vida: vida na onda n = hp * (1 + hpGrowthPerWave)^(n - 1). */
    hpGrowthPerWave: number;
    /** Fila contínua: ticks entre um inimigo e o próximo. */
    spawnInterval: number;
    /** Rajada: grupos de `burstSize`, com `burstGap` ticks dentro do grupo e `burstPause` entre grupos. */
    burstMinWave: number;
    burstSize: number;
    burstGap: number;
    burstPause: number;

    /** Ticks de preparação antes da onda 1 e entre as ondas seguintes. */
    firstWaveDelay: number;
    waveDelay: number;
    /** Dinheiro ao concluir a onda n = waveBonusBase + n * waveBonusPerWave. */
    waveBonusBase: number;
    waveBonusPerWave: number;
    /** Ondas até a vitória; Infinity = partida sem fim. */
    maxWaves: number;
}

export const DEFAULT_CONFIG: Readonly<GameConfig> = Object.freeze({
    tickMs: 500,
    startingMoney: 100,
    baseHp: 5,

    towers: {
        pulso: {
            name: "Pulso",
            levels: [
                { cost: 50, damage: 5, range: 3, interval: 2 },
                { cost: 60, damage: 9, range: 3, interval: 2 },
                { cost: 100, damage: 12, range: 4, interval: 1 },
            ],
        },
    },
    sellRatio: 0.6,

    enemies: {
        errante: { name: "Errante", cost: 1, minWave: 1, hp: 20, speed: 100, reward: 10 },
    },

    baseBudget: 6,
    budgetPerWave: 2,
    hpGrowthPerWave: 0.12,
    spawnInterval: 3,
    burstMinWave: 2,
    burstSize: 4,
    burstGap: 1,
    burstPause: 8,

    firstWaveDelay: 20,
    waveDelay: 16,
    waveBonusBase: 15,
    waveBonusPerWave: 5,
    maxWaves: Infinity,
});
