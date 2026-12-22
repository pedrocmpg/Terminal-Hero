import { describe, expect, it } from "vitest";
import { SIM_SEEDS, simulate, WAVE_CAP } from "./simulate";

const results = simulate();
const waves = (strategy: string) => results.find((r) => r.strategy === strategy)!;

describe("simulação de balanceamento", () => {
    it("é determinística", () => {
        const seeds = SIM_SEEDS.slice(0, 3);
        expect(simulate(seeds)).toEqual(simulate(seeds));
        expect(simulate(seeds).map((r) => r.waves)).toEqual(results.map((r) => r.waves.slice(0, 3)));
    });

    it("a estratégia ingênua cai entre as ondas 6 e 10 em todas as partidas", () => {
        expect(waves("ingenua").min).toBeGreaterThanOrEqual(6);
        expect(waves("ingenua").max).toBeLessThanOrEqual(10);
    });

    it("a melhor estratégia cai entre as ondas 15 e 25 em todas as partidas", () => {
        const best = results.reduce((a, b) => (b.mean > a.mean ? b : a));
        expect(best.min).toBeGreaterThanOrEqual(15);
        expect(best.max).toBeLessThanOrEqual(25);
    });

    it("nenhuma estratégia é imbatível nem cai antes da onda 3", () => {
        for (const result of results) {
            expect(result.max).toBeLessThan(WAVE_CAP);
            expect(result.min).toBeGreaterThanOrEqual(3);
        }
    });
});
