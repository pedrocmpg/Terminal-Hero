import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_HEIGHT, MAP_WIDTH, PATH } from "./map";
import { TdEngine } from "./tdEngine";

const TICKS_TO_BASE = 48;

function run(engine: TdEngine, ticks: number): void {
    for (let i = 0; i < ticks; i++) engine.tick();
}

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

describe("TdEngine", () => {
    it(`leva o inimigo da entrada à base em exatamente ${TICKS_TO_BASE} ticks`, () => {
        expect(PATH.length - 1).toBe(TICKS_TO_BASE);
        const engine = new TdEngine();

        run(engine, TICKS_TO_BASE - 1);
        expect(engine.getSnapshot().reachedBase).toBe(false);

        engine.tick();
        expect(engine.getSnapshot().reachedBase).toBe(true);
        expect(engine.getSnapshot().enemy.position).toEqual(PATH[TICKS_TO_BASE]);
    });

    it("para na base mesmo com ticks extras", () => {
        const engine = new TdEngine();
        run(engine, TICKS_TO_BASE + 10);
        expect(engine.getSnapshot().enemy.pathIndex).toBe(TICKS_TO_BASE);
        expect(engine.getSnapshot().tick).toBe(TICKS_TO_BASE);
    });

    it("não avança enquanto pausado e continua de onde parou", () => {
        const engine = new TdEngine();
        run(engine, 3);
        engine.togglePause();
        run(engine, 5);
        expect(engine.getSnapshot().enemy.pathIndex).toBe(3);
        expect(engine.getSnapshot().tick).toBe(3);

        engine.togglePause();
        engine.tick();
        expect(engine.getSnapshot().enemy.pathIndex).toBe(4);
    });

    it("usa 500ms por tick por padrão, aceita outro valor e para com stop()", () => {
        vi.useFakeTimers();
        const padrao = new TdEngine();
        const rapido = new TdEngine({ tickMs: 100 });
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
