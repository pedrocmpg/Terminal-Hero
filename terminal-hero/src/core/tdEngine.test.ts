import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_HEIGHT, MAP_WIDTH, PATH } from "./map";
import { distance, pickTarget } from "./rules";
import type { TdEngine } from "./tdEngine";
import { classicMatch } from "./testing/classicMatch";

function run(engine: TdEngine, ticks: number): void {
    for (let i = 0; i < ticks; i++) engine.tick();
}

const hps = (engine: TdEngine) => engine.getSnapshot().enemies.map((e) => e.hp);

afterEach(() => {
    vi.useRealTimers();
});

describe("caminho", () => {
    it("é contínuo, fica dentro do mapa, não se repete e começa/termina nas bordas", () => {
        for (let i = 0; i < PATH.length; i++) {
            const { x, y } = PATH[i];
            expect(x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT).toBe(true);
            if (i > 0) {
                expect(Math.abs(x - PATH[i - 1].x) + Math.abs(y - PATH[i - 1].y)).toBe(1);
            }
        }
        expect(new Set(PATH.map((p) => `${p.x},${p.y}`)).size).toBe(PATH.length);
        expect(PATH[0].x).toBe(0);
        expect(PATH[PATH.length - 1].x).toBe(MAP_WIDTH - 1);
    });
});

describe("colocar torre", () => {
    it("desconta o dinheiro", () => {
        const engine = classicMatch();
        expect(engine.placeTower(3, 2)).toEqual({ ok: true });
        expect(engine.getSnapshot().money).toBe(50);
        expect(engine.getSnapshot().towers).toHaveLength(1);
    });

    it.each([
        ["fora do mapa", -1, 0],
        ["fora do mapa", MAP_WIDTH, 0],
        ["caminho", 3, 1],
        ["caminho", PATH[0].x, PATH[0].y],
        ["caminho", PATH[PATH.length - 1].x, PATH[PATH.length - 1].y],
    ])("rejeita %s em (%i, %i) sem cobrar", (reason, x, y) => {
        const engine = classicMatch();
        expect(engine.placeTower(x, y)).toEqual({ ok: false, reason });
        expect(engine.getSnapshot().money).toBe(100);
        expect(engine.getSnapshot().towers).toHaveLength(0);
    });

    it("rejeita casa ocupada e saldo insuficiente", () => {
        const engine = classicMatch();
        engine.placeTower(3, 2);
        expect(engine.placeTower(3, 2)).toEqual({ ok: false, reason: "ocupada" });
        expect(engine.getSnapshot().money).toBe(50);
        engine.placeTower(4, 2);
        expect(engine.placeTower(5, 2)).toEqual({ ok: false, reason: "sem dinheiro" });
        expect(engine.getSnapshot().money).toBe(0);
        expect(engine.getSnapshot().towers).toHaveLength(2);
    });
});

describe("torres", () => {
    it("medem o alcance por Chebyshev", () => {
        expect(distance({ x: 0, y: 0 }, { x: 3, y: 3 })).toBe(3);
        expect(distance({ x: 0, y: 0 }, { x: 4, y: 1 })).toBe(4);
    });

    it("escolhem o mais avançado no alcance, mesmo que outro esteja mais perto", () => {
        const tower = { x: 1, y: 2 };
        const perto = { id: 1, pathIndex: 1, hp: 20 };
        const avancado = { id: 2, pathIndex: 4, hp: 20 };
        const foraDoAlcance = { id: 3, pathIndex: 30, hp: 20 };
        expect(pickTarget(tower, [perto, avancado, foraDoAlcance], 3)).toBe(avancado);
    });

    it("atiram no mais avançado durante o jogo", () => {
        const engine = classicMatch({ enemyHp: 1000 });
        engine.placeTower(3, 2);
        run(engine, 5); // o segundo inimigo surge no tick 4
        expect(hps(engine)).toEqual([985, 1000]);
    });

    it("trocam de alvo quando o mais avançado sai do alcance", () => {
        const engine = classicMatch({ enemyHp: 1000 });
        engine.placeTower(0, 2); // alcança x de 0 a 3 na primeira reta
        run(engine, 5);
        expect(hps(engine)).toEqual([990, 995]);
    });

    it("respeitam a cadência de 2 ticks", () => {
        const engine = classicMatch({ enemyHp: 1000, waveSize: 1 });
        engine.placeTower(3, 2);
        const vida = Array.from({ length: 5 }, () => {
            engine.tick();
            return hps(engine)[0];
        });
        expect(vida).toEqual([995, 995, 990, 990, 985]);
    });

    it("dão dinheiro uma única vez por inimigo morto", () => {
        const engine = classicMatch({ enemyHp: 5, waveSize: 1 });
        engine.placeTower(3, 2);
        engine.placeTower(4, 2);
        engine.tick();
        expect(engine.getSnapshot().enemies).toHaveLength(0);
        expect(engine.getSnapshot().money).toBe(10);
    });
});

describe("onda e base", () => {
    it("cria um inimigo a cada 3 ticks, até 8", () => {
        const engine = classicMatch();
        const alive = () => engine.getSnapshot().enemies.length;
        run(engine, 1);
        expect(alive()).toBe(1);
        run(engine, 2);
        expect(alive()).toBe(1);
        run(engine, 1);
        expect(alive()).toBe(2);
        run(engine, 30);
        expect(alive()).toBe(8);
        expect(engine.getSnapshot().wave.remaining).toBe(8);
    });

    it("tira 1 de vida quando um inimigo chega, 48 ticks depois de surgir", () => {
        const engine = classicMatch();
        run(engine, 48);
        expect(engine.getSnapshot().baseHp).toBe(5);
        engine.tick();
        expect(engine.getSnapshot().baseHp).toBe(4);
        expect(engine.getSnapshot().wave.remaining).toBe(7);
    });

    it("marca derrota quando a vida da base zera e congela a partida", () => {
        const engine = classicMatch({ baseHp: 1 });
        run(engine, 49);
        const final = engine.getSnapshot();
        expect(final.outcome).toBe("defeat");
        expect(final.baseHp).toBe(0);
        run(engine, 10);
        expect(engine.getSnapshot()).toEqual(final);
        expect(engine.placeTower(3, 2)).toEqual({ ok: false, reason: "partida encerrada" });
    });

    it("termina em derrota sem nenhuma torre", () => {
        const engine = classicMatch();
        run(engine, 60);
        expect(engine.getSnapshot().outcome).toBe("playing");
        engine.tick(); // o 5º surge no tick 13 e chega no tick 61
        expect(engine.getSnapshot().outcome).toBe("defeat");
        expect(engine.getSnapshot().baseHp).toBe(0);
    });

    it("marca vitória quando a onda acaba com a base viva", () => {
        const engine = classicMatch({ baseHp: 10 }); // aguenta os 8 inimigos sem torres
        run(engine, 69);
        expect(engine.getSnapshot().outcome).toBe("playing");
        engine.tick(); // o 8º surge no tick 22 e chega no tick 70
        expect(engine.getSnapshot().outcome).toBe("victory");
        expect(engine.getSnapshot().baseHp).toBe(2);
    });

    it("marca vitória quando as torres matam toda a onda", () => {
        const engine = classicMatch();
        engine.placeTower(4, 0);
        engine.placeTower(4, 3);
        for (let i = 0; i < 100 && engine.getSnapshot().outcome === "playing"; i++) engine.tick();
        const final = engine.getSnapshot();
        expect(final.outcome).toBe("victory");
        expect(final.baseHp).toBe(5);
        expect(final.money).toBe(80);
    });

    it("reinicia do zero", () => {
        const engine = classicMatch();
        const inicial = engine.getSnapshot();
        engine.placeTower(3, 2);
        run(engine, 20);
        engine.togglePause();
        engine.restart();
        expect(engine.getSnapshot()).toEqual(inicial);
    });
});

describe("tempo", () => {
    it("não avança enquanto pausado e continua de onde parou", () => {
        const engine = classicMatch();
        engine.placeTower(3, 2);
        run(engine, 5);
        engine.togglePause();
        const pausado = engine.getSnapshot();
        run(engine, 10);
        expect(engine.getSnapshot()).toEqual(pausado);

        engine.togglePause();
        engine.tick();
        expect(engine.getSnapshot().tick).toBe(6);
    });

    it("usa 500ms por tick por padrão, aceita outro valor e para com stop()", () => {
        vi.useFakeTimers();
        const padrao = classicMatch();
        const rapido = classicMatch({ tickMs: 100 });
        padrao.start();
        rapido.start();

        vi.advanceTimersByTime(1000);
        expect(padrao.getSnapshot().tick).toBe(2);
        expect(rapido.getSnapshot().tick).toBe(10);

        padrao.stop();
        rapido.stop();
        vi.advanceTimersByTime(1000);
        expect(padrao.getSnapshot().tick).toBe(2);
    });
});
