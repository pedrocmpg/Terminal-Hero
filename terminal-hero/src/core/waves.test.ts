import { describe, expect, it } from "vitest";
import type { EnemyDef, GameConfig } from "./config";
import { MAX_SEED, nextSeed } from "./rng";
import { classicConfig } from "./testing/classicMatch";
import { enemyHp, generateWave, waveBonus, waveBudget } from "./waves";

const enemy = (cost: number, minWave: number): EnemyDef => ({ name: "x", cost, minWave, hp: 20, speed: 100, armor: 0, reward: 1 });

const config = classicConfig({
    enemies: { errante: enemy(2, 1), medio: enemy(3, 4), caro: enemy(7, 9) } as unknown as GameConfig["enemies"],
    baseBudget: 10,
    budgetPerWave: 3,
    hpGrowthPerWave: 0.1,
    burstMinWave: 2,
});
const costOf = (type: string) => (config.enemies as Record<string, EnemyDef>)[type].cost;
const minWaveOf = (type: string) => (config.enemies as Record<string, EnemyDef>)[type].minWave;
const waveNumbers = Array.from({ length: 30 }, (_, i) => i + 1);
const seeds = [1, 2, 3, 42, 999];

describe("generateWave", () => {
    it("é determinística para a mesma onda e seed", () => {
        for (const n of waveNumbers) expect(generateWave(n, 42, config)).toEqual(generateWave(n, 42, config));
    });

    it("muda com a seed e com o número da onda", () => {
        const partida = (seed: number) => waveNumbers.map((n) => generateWave(n, seed, config).spawns);
        expect(partida(1)).not.toEqual(partida(2));
        expect(generateWave(20, 1, config).spawns).not.toEqual(generateWave(21, 1, config).spawns);
    });

    it("gasta o orçamento até não caber mais nenhum tipo, sem estourar", () => {
        expect(waveBudget(5, config)).toBe(25);
        for (const seed of seeds) {
            for (const n of waveNumbers) {
                const spent = generateWave(n, seed, config).spawns.reduce((sum, s) => sum + costOf(s.type), 0);
                const left = waveBudget(n, config) - spent;
                expect(left).toBeGreaterThanOrEqual(0);
                expect(left).toBeLessThan(2);
            }
        }
    });

    it("respeita a onda mínima e acaba usando todos os tipos", () => {
        const vistos = new Set<string>();
        for (const seed of seeds) {
            for (const n of waveNumbers) {
                for (const { type } of generateWave(n, seed, config).spawns) {
                    expect(minWaveOf(type)).toBeLessThanOrEqual(n);
                    vistos.add(type);
                }
            }
        }
        expect([...vistos].sort()).toEqual(["caro", "errante", "medio"]);
    });

    it("usa fila contínua e rajada, com rajada só a partir da onda mínima", () => {
        const ondas = seeds.flatMap((seed) => waveNumbers.map((n) => generateWave(n, seed, config)));
        const fila = ondas.find((w) => w.pattern === "fila")!;
        const rajada = ondas.find((w) => w.pattern === "rajada")!;
        expect(fila.spawns.slice(0, 5).map((s) => s.at)).toEqual([0, 3, 6, 9, 12]);
        expect(rajada.spawns.slice(0, 5).map((s) => s.at)).toEqual([0, 1, 2, 3, 11]);
        expect(ondas.filter((w) => w.number === 1).every((w) => w.pattern === "fila")).toBe(true);
    });
});

describe("escalas por onda", () => {
    it("aumenta a vida em porcentagem composta", () => {
        expect(enemyHp("errante", 1, config)).toBe(20);
        expect(enemyHp("errante", 2, config)).toBe(22);
        expect(enemyHp("errante", 11, config)).toBe(52); // 20 * 1.1^10
    });

    it("calcula o bônus da onda", () => {
        expect(waveBonus(3, classicConfig({ waveBonusBase: 15, waveBonusPerWave: 5 }))).toBe(30);
    });
});

describe("nextSeed", () => {
    it("é determinística, diferente da atual e dentro do limite", () => {
        for (let seed = 0; seed < 500; seed++) {
            const next = nextSeed(seed);
            expect(next).toBe(nextSeed(seed));
            expect(next).not.toBe(seed);
            expect(Number.isInteger(next) && next >= 0 && next <= MAX_SEED).toBe(true);
        }
    });
});
