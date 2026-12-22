import type { GameConfig } from "../core/config";
import { TdEngine } from "../core/tdEngine";
import { STRATEGIES, type Strategy, type StrategyName } from "./strategies";

export const SIM_SEEDS: readonly number[] = Array.from({ length: 20 }, (_, i) => i + 1);
/** Quem passa desta onda é considerado imbatível. */
export const WAVE_CAP = 60;

export interface SimResult {
    strategy: StrategyName;
    waves: number[];
    mean: number;
    min: number;
    max: number;
}

/** Joga uma partida e devolve a onda alcançada (a onda em que a base caiu, ou WAVE_CAP). */
export function playMatch(strategy: Strategy, seed: number, config: Partial<GameConfig> = {}): number {
    const engine = new TdEngine(config, seed);
    for (;;) {
        let snapshot = engine.getSnapshot();
        if (snapshot.outcome !== "playing" || snapshot.wave.number >= WAVE_CAP) return snapshot.wave.number;
        while (strategy(engine, snapshot)) snapshot = engine.getSnapshot();
        engine.tick();
    }
}

export function simulate(seeds: readonly number[] = SIM_SEEDS, config: Partial<GameConfig> = {}): SimResult[] {
    return (Object.keys(STRATEGIES) as StrategyName[]).map((strategy) => {
        const waves = seeds.map((seed) => playMatch(STRATEGIES[strategy], seed, config));
        return {
            strategy,
            waves,
            mean: waves.reduce((a, b) => a + b, 0) / waves.length,
            min: Math.min(...waves),
            max: Math.max(...waves),
        };
    });
}

export function formatTable(results: readonly SimResult[]): string {
    const rows = results.map((r) => `| ${r.strategy.padEnd(10)} | ${r.mean.toFixed(1).padStart(5)} | ${String(r.min).padStart(3)} | ${String(r.max).padStart(3)} |`);
    return ["| estratégia | média | mín | máx |", "|------------|-------|-----|-----|", ...rows].join("\n");
}
