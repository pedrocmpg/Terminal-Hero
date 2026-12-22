import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type EnemyType, type GameConfig } from "./config";
import { applySlow, damageAfterArmor } from "./rules";
import { classicConfig, classicMatch } from "./testing/classicMatch";
import type { TdEngine } from "./tdEngine";
import { generateWave } from "./waves";

function run(engine: TdEngine, ticks: number): void {
    for (let i = 0; i < ticks; i++) engine.tick();
}

/** Partida em que só o tipo pedido aparece. */
function only(type: EnemyType, overrides: Partial<GameConfig> & { waveSize?: number } = {}): TdEngine {
    const enemies = structuredClone(classicConfig().enemies);
    for (const key of Object.keys(enemies) as EnemyType[]) enemies[key].minWave = key === type ? 1 : Infinity;
    return classicMatch({ enemies, startingMoney: 1000, waveSize: 1, ...overrides });
}

const enemy = (engine: TdEngine) => engine.getSnapshot().enemies[0];

describe("tipos de inimigo", () => {
    it("Faísca anda duas casas por tick; Bloco anda uma a cada dois", () => {
        const andou = (type: EnemyType) => {
            const engine = only(type);
            run(engine, 1 + 10);
            return enemy(engine).pathIndex;
        };
        expect([andou("errante"), andou("faisca"), andou("bloco")]).toEqual([10, 20, 5]);
    });

    it("a armadura da Casca desconta de cada disparo, com mínimo de 1", () => {
        expect(damageAfterArmor(5, 4)).toBe(1);
        expect(damageAfterArmor(30, 4)).toBe(26);
        expect(damageAfterArmor(2, 4)).toBe(1);
        const perdeu = (tower: "pulso" | "marreta") => {
            const engine = only("casca");
            engine.placeTower(3, 2, tower);
            engine.tick();
            return 100 - enemy(engine).hp;
        };
        expect([perdeu("pulso"), perdeu("marreta")]).toEqual([1, 26]);
    });

    it("cada tipo paga a própria recompensa", () => {
        const enemies = structuredClone(classicConfig().enemies);
        Object.assign(enemies.errante, { minWave: Infinity });
        Object.assign(enemies.bloco, { minWave: 1, hp: 5, reward: 33 });
        const engine = classicMatch({ enemies, waveSize: 1 });
        engine.placeTower(3, 2);
        engine.tick();
        expect(engine.getSnapshot().money).toBe(50 + 33);
    });

    it("no jogo, cada tipo só aparece a partir da sua onda mínima", () => {
        const primeira: Partial<Record<EnemyType, number>> = {};
        for (let seed = 1; seed <= 50; seed++) {
            for (let n = 1; n <= 15; n++) {
                for (const { type } of generateWave(n, seed).spawns) {
                    primeira[type] = Math.min(primeira[type] ?? Infinity, n);
                }
            }
        }
        for (const type of Object.keys(DEFAULT_CONFIG.enemies) as EnemyType[]) {
            expect(primeira[type]).toBe(DEFAULT_CONFIG.enemies[type].minWave);
        }
    });
});

describe("Marreta", () => {
    it("alcança mais longe que o Pulso, com golpe maior e mais lento", () => {
        const engine = only("bloco");
        engine.placeTower(6, 2, "marreta"); // entrada a 6 casas
        engine.placeTower(6, 3, "pulso");
        const vida = Array.from({ length: 7 }, () => {
            engine.tick();
            return enemy(engine).hp;
        });
        expect(vida).toEqual([70, 70, 70, 70, 70, 70, 35]); // tick 7: Marreta (30) e Pulso (5)
    });
});

describe("Névoa", () => {
    it("atinge todos no alcance e os deixa lentos", () => {
        const engine = only("errante", { waveSize: 2, spawnInterval: 1 });
        run(engine, 2);
        engine.placeTower(3, 2, "nevoa");
        engine.tick();
        expect(engine.getSnapshot().enemies.map((e) => [e.hp, e.slowTicks])).toEqual([
            [19, 3],
            [19, 3],
        ]);
    });

    it("reduz a velocidade só enquanto o efeito dura", () => {
        const engine = only("errante");
        engine.placeTower(3, 2, "nevoa");
        engine.tick(); // atingido na entrada: 3 ticks a 50%
        engine.sellTower(3, 2);
        const progresso = Array.from({ length: 5 }, () => {
            engine.tick();
            return enemy(engine).progress;
        });
        expect(progresso).toEqual([50, 100, 150, 250, 350]);
    });

    it("não acumula: vale a lentidão mais forte, com duração renovada", () => {
        const alvo = { slowPercent: 100, slowTicks: 0 };
        applySlow(alvo, { speedPercent: 50, ticks: 3 });
        applySlow(alvo, { speedPercent: 60, ticks: 4 });
        expect(alvo).toEqual({ slowPercent: 50, slowTicks: 4 });
        const vencido = { slowPercent: 25, slowTicks: 0 };
        applySlow(vencido, { speedPercent: 60, ticks: 4 });
        expect(vencido).toEqual({ slowPercent: 60, slowTicks: 4 });
    });

    it("a pausa também congela a lentidão", () => {
        const engine = only("errante");
        engine.placeTower(3, 2, "nevoa");
        engine.tick();
        engine.togglePause();
        const pausado = engine.getSnapshot();
        run(engine, 10);
        expect(engine.getSnapshot()).toEqual(pausado);
    });
});
