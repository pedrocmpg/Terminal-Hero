import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "./config";
import { classicMatch } from "./testing/classicMatch";
import type { TdEngine } from "./tdEngine";

function run(engine: TdEngine, ticks: number): void {
    for (let i = 0; i < ticks; i++) engine.tick();
}

describe("melhorar torre", () => {
    it("cobra o preço de cada nível e troca dano, alcance e cadência", () => {
        const engine = classicMatch({ startingMoney: 500 });
        engine.placeTower(3, 2);
        expect(engine.upgradeTower(3, 2)).toEqual({ ok: true });
        expect(engine.getSnapshot().money).toBe(500 - 50 - 60);
        expect(engine.getSnapshot().towers[0]).toMatchObject({ level: 2, stats: { damage: 8, range: 4, interval: 2 } });
        expect(engine.upgradeTower(3, 2)).toEqual({ ok: true });
        expect(engine.getSnapshot().money).toBe(500 - 50 - 60 - 90);
        expect(engine.getSnapshot().towers[0]).toMatchObject({ level: 3, next: null });
    });

    it("os atributos novos valem no combate", () => {
        const dano = (melhorias: number) => {
            const engine = classicMatch({ startingMoney: 500, enemyHp: 1000, waveSize: 1 });
            engine.placeTower(3, 2);
            for (let i = 0; i < melhorias; i++) engine.upgradeTower(3, 2);
            run(engine, 4);
            return 1000 - engine.getSnapshot().enemies[0].hp;
        };
        expect([dano(0), dano(1), dano(2)]).toEqual([10, 16, 48]); // 2x5, 2x8, 4x12
    });

    it("o alcance maior acerta inimigos antes fora dele", () => {
        const acertou = (melhorar: boolean) => {
            const engine = classicMatch({ startingMoney: 500, enemyHp: 1000, waveSize: 1 });
            engine.placeTower(4, 2);
            if (melhorar) engine.upgradeTower(4, 2);
            engine.tick(); // inimigo na entrada, a 4 casas
            return engine.getSnapshot().enemies[0].hp < 1000;
        };
        expect(acertou(false)).toBe(false);
        expect(acertou(true)).toBe(true);
    });

    it("recusa sem torre, sem dinheiro, no nível máximo e após a derrota, sem cobrar", () => {
        const pobre = classicMatch();
        expect(pobre.upgradeTower(3, 2)).toEqual({ ok: false, reason: "nenhuma torre aqui" });
        pobre.placeTower(3, 2);
        expect(pobre.upgradeTower(3, 2)).toEqual({ ok: false, reason: "sem dinheiro" });
        expect(pobre.getSnapshot().money).toBe(50);
        expect(pobre.getSnapshot().towers[0].level).toBe(1);

        const rico = classicMatch({ startingMoney: 500, baseHp: 1 });
        rico.placeTower(29, 0);
        rico.upgradeTower(29, 0);
        rico.upgradeTower(29, 0);
        expect(rico.upgradeTower(29, 0)).toEqual({ ok: false, reason: "nível máximo" });
        expect(rico.getSnapshot().money).toBe(300);
        run(rico, 60);
        expect(rico.upgradeTower(29, 0)).toEqual({ ok: false, reason: "partida encerrada" });
        expect(rico.sellTower(29, 0)).toEqual({ ok: false, reason: "partida encerrada" });
    });
});

describe("vender torre", () => {
    it("devolve parte do total investido e libera a casa", () => {
        const engine = classicMatch({ startingMoney: 110 });
        engine.placeTower(3, 2);
        engine.upgradeTower(3, 2);
        expect(engine.getSnapshot()).toMatchObject({ money: 0, towers: [{ sellValue: 66 }] }); // 60% de 110
        expect(engine.sellTower(3, 2)).toEqual({ ok: true });
        expect(engine.getSnapshot()).toMatchObject({ money: 66, towers: [] });
        expect(engine.placeTower(3, 2)).toEqual({ ok: true });
        expect(engine.sellTower(0, 0)).toEqual({ ok: false, reason: "nenhuma torre aqui" });
    });

    it("torre vendida para de atirar", () => {
        const engine = classicMatch({ enemyHp: 1000, waveSize: 1 });
        engine.placeTower(3, 2);
        engine.tick();
        engine.sellTower(3, 2);
        run(engine, 5);
        expect(engine.getSnapshot().enemies[0].hp).toBe(995);
    });

    it("melhorar e vender funcionam com o jogo pausado, sem avançar o tempo", () => {
        const engine = classicMatch({ startingMoney: 500 });
        run(engine, 3);
        engine.placeTower(3, 2);
        engine.togglePause();
        expect(engine.upgradeTower(3, 2).ok).toBe(true);
        expect(engine.sellTower(3, 2).ok).toBe(true);
        expect(engine.getSnapshot().tick).toBe(3);
    });
});

describe("configuração do jogo", () => {
    it.each(Object.entries(DEFAULT_CONFIG.towers))("%s tem 3 níveis, com melhoria cada vez mais cara", (_, def) => {
        expect(def.levels).toHaveLength(3);
        expect(def.levels[2].cost).toBeGreaterThan(def.levels[1].cost);
        for (let i = 1; i < 3; i++) {
            expect(def.levels[i].damage).toBeGreaterThan(def.levels[i - 1].damage);
            expect(def.levels[i].range).toBeGreaterThanOrEqual(def.levels[i - 1].range);
            expect(def.levels[i].interval).toBeLessThanOrEqual(def.levels[i - 1].interval);
        }
        expect(def.levels[2].range).toBeGreaterThan(def.levels[0].range);
        expect(def.levels[2].interval).toBeLessThan(def.levels[0].interval);
    });

    it("vender sempre dá prejuízo", () => {
        expect(DEFAULT_CONFIG.sellRatio).toBeLessThan(1);
    });
});
