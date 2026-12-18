/** Todos os valores de balanceamento do jogo. */
export interface GameConfig {
    tickMs: number;
    startingMoney: number;
    killReward: number;
    towerCost: number;
    /** Alcance em distância de Chebyshev: max(|dx|, |dy|), ou seja, um quadrado ao redor da torre. */
    towerRange: number;
    towerDamage: number;
    /** Ticks entre um disparo e outro. */
    towerFireInterval: number;
    enemyHp: number;
    waveSize: number;
    /** Ticks entre o surgimento de um inimigo e o próximo. */
    spawnInterval: number;
    baseHp: number;
}

export const DEFAULT_CONFIG: Readonly<GameConfig> = Object.freeze({
    tickMs: 500,
    startingMoney: 100,
    killReward: 10,
    towerCost: 50,
    towerRange: 3,
    towerDamage: 5,
    towerFireInterval: 2,
    enemyHp: 20,
    waveSize: 8,
    spawnInterval: 3,
    baseHp: 5,
});
