import { describe, expect, it } from "vitest";
import type { GameConfig } from "./config";
import { classicMatch } from "./testing/classicMatch";
import type { TdEngine } from "./tdEngine";

/** Partida sem fim com ondas de 1 inimigo e intervalo curto. */
const endless = (overrides: Partial<GameConfig> & { enemyHp?: number; waveSize?: number } = {}) =>
    classicMatch({ maxWaves: Infinity, waveSize: 1, firstWaveDelay: 4, waveDelay: 5, ...overrides });

function run(engine: TdEngine, ticks: number): void {
    for (let i = 0; i < ticks; i++) engine.tick();
}

describe("ondas em sequência", () => {
    it("espera a contagem regressiva antes da onda 1", () => {
        const engine = endless();
        expect(engine.getSnapshot()).toMatchObject({ phase: "intermission", countdown: 4, bestWave: 0 });
        run(engine, 3);
        expect(engine.getSnapshot()).toMatchObject({ phase: "intermission", countdown: 1 });
        engine.tick();
        expect(engine.getSnapshot()).toMatchObject({ phase: "wave", countdown: 0, bestWave: 1, enemies: [] });
        engine.tick();
        expect(engine.getSnapshot().enemies).toHaveLength(1);
    });

    it("paga o bônus ao concluir a onda e abre o intervalo da próxima", () => {
        const engine = endless({ enemyHp: 5, waveBonusBase: 15, waveBonusPerWave: 5 });
        engine.placeTower(3, 2);
        run(engine, 5); // 4 de espera + surgimento, que já morre no primeiro tiro
        const snapshot = engine.getSnapshot();
        expect(snapshot.money).toBe(50 + 10 + 20);
        expect(snapshot.wave.number).toBe(2);
        expect(snapshot).toMatchObject({ phase: "intermission", countdown: 5, outcome: "playing" });
    });

    it("mantém a vida da base entre ondas e as torres no lugar", () => {
        const engine = endless();
        engine.placeTower(29, 0); // longe do caminho: não atira
        run(engine, 4 + 49);
        expect(engine.getSnapshot()).toMatchObject({ baseHp: 4, phase: "intermission" });
        run(engine, 5 + 1);
        expect(engine.getSnapshot()).toMatchObject({ baseHp: 4, phase: "wave" });
        expect(engine.getSnapshot().wave.number).toBe(2);
        expect(engine.getSnapshot().towers).toHaveLength(1);
        run(engine, 48);
        expect(engine.getSnapshot().baseHp).toBe(3);
    });

    it("faz surgir inimigos com a vida da onda", () => {
        const engine = endless({ hpGrowthPerWave: 0.5 });
        run(engine, 4 + 49 + 5 + 1);
        expect(engine.getSnapshot().enemies.map((e) => [e.hp, e.maxHp])).toEqual([[30, 30]]);
    });

    it("não acaba enquanto a base vive; a derrota informa a onda alcançada", () => {
        const engine = endless({ baseHp: 3 });
        for (let i = 0; i < 1000 && engine.getSnapshot().outcome === "playing"; i++) engine.tick();
        expect(engine.getSnapshot().outcome).toBe("defeat");
        expect(engine.getSnapshot().wave.number).toBe(3);
    });

    it("congela a contagem regressiva com o jogo pausado", () => {
        const engine = endless();
        engine.tick();
        engine.togglePause();
        const pausado = engine.getSnapshot();
        run(engine, 20);
        expect(engine.getSnapshot()).toEqual(pausado);
    });

    it("avança por muitas ondas sem repetir ids de inimigos", () => {
        const engine = endless({ baseHp: 1000 });
        const ids: number[] = [];
        for (let i = 0; i < 2000; i++) {
            engine.tick();
            for (const e of engine.getSnapshot().enemies) if (!ids.includes(e.id)) ids.push(e.id);
        }
        expect(engine.getSnapshot().wave.number).toBeGreaterThan(20);
        expect(ids).toEqual(ids.map((_, i) => i + 1));
    });
});

describe("recorde e seed", () => {
    it("reinicia com a seed pedida e mantém o recorde da sessão", () => {
        const engine = endless();
        run(engine, 4 + 49 + 5);
        expect(engine.getSnapshot().bestWave).toBe(2);
        engine.restart(77);
        expect(engine.getSnapshot()).toMatchObject({ seed: 77, bestWave: 2, baseHp: 5, money: 100, tick: 0 });
        expect(engine.getSnapshot().wave.number).toBe(1);
    });

    it("a mesma seed reproduz a mesma partida", () => {
        const jogar = (seed: number) => {
            const engine = classicMatch({ maxWaves: Infinity, budgetPerWave: 2, burstMinWave: 1, baseHp: 1000 }, seed);
            run(engine, 600);
            return engine.getSnapshot();
        };
        expect(jogar(5)).toEqual(jogar(5));
        expect(jogar(5).enemies).not.toEqual(jogar(6).enemies);
    });
});
