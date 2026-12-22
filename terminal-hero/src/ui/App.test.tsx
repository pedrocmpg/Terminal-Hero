import React from "react";
import { cleanup, render } from "ink-testing-library";
import { afterEach, describe, expect, it } from "vitest";
import type { GameConfig } from "../core/config";
import { nextSeed } from "../core/rng";
import { classicConfig, classicMatch } from "../core/testing/classicMatch";
import { App } from "./App";

const KEYS = { up: "\x1b[A", down: "\x1b[B", right: "\x1b[C", left: "\x1b[D", enter: "\r" };

/** Monta a UI com o relógio parado: quem avança o jogo é o teste. */
async function open(overrides: Partial<GameConfig> & { enemyHp?: number; waveSize?: number } = {}) {
    const engine = classicMatch({ maxWaves: Infinity, tickMs: 1_000_000, ...overrides }, 42);
    const app = render(<App engine={engine} />);
    const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
    await settle();
    return {
        engine,
        // eslint-disable-next-line no-control-regex
        screen: () => app.lastFrame()!.replace(/\x1b\[[0-9;]*m/g, ""),
        press: async (...keys: string[]) => {
            for (const key of keys) {
                app.stdin.write(key);
                await settle();
            }
        },
        tick: async (times: number) => {
            for (let i = 0; i < times; i++) engine.tick();
            await settle();
        },
    };
}

/** Linhas do mapa, sem a borda. */
const mapRows = (screen: string) =>
    screen
        .split("\n")
        .filter((line) => line.startsWith("│"))
        .map((line) => line.slice(1, 31));

afterEach(cleanup);

describe("mapa e cursor", () => {
    it("desenha a grade 30x12 com entrada, base e inimigo", async () => {
        const ui = await open();
        const rows = mapRows(ui.screen());
        expect(rows).toHaveLength(12);
        expect(rows.every((row) => row.length === 30)).toBe(true);
        expect(rows[1].startsWith(">       .")).toBe(true);
        expect(rows[10].endsWith("B")).toBe(true);
        await ui.tick(3);
        expect(mapRows(ui.screen())[1].startsWith("> &")).toBe(true);
    });

    it("move o cursor com as setas, sem sair do mapa, e coloca a torre nele", async () => {
        const ui = await open();
        await ui.press(KEYS.right, KEYS.down);
        expect(ui.screen()).toContain("Cursor: coluna 4, linha 3");
        await ui.press(KEYS.enter);
        expect(mapRows(ui.screen())[3][4]).toBe("P");
        expect(ui.screen()).toContain("Torre colocada.");
        expect(ui.screen()).toContain("$50");
        await ui.press(KEYS.enter);
        expect(ui.screen()).toContain("Não dá para colocar: ocupada.");
        await ui.press(...Array<string>(6).fill(KEYS.up), ...Array<string>(6).fill(KEYS.left));
        expect(ui.screen()).toContain("Cursor: coluna 0, linha 0");
    });
});

describe("tipos de torre", () => {
    it("escolhe o tipo pelas teclas numéricas e coloca o tipo escolhido", async () => {
        const ui = await open({ startingMoney: 1000 });
        expect(ui.screen()).toContain("▸ [1] P Pulso $50");
        await ui.press("2");
        expect(ui.screen()).toContain("▸ [2] M Marreta $90");
        expect(ui.screen()).not.toContain("▸ [1]");
        await ui.press(KEYS.enter, KEYS.right, "3", KEYS.enter);
        expect(mapRows(ui.screen())[2].slice(3, 5)).toBe("MN");
        expect(ui.screen()).toContain("Névoa nível 1/3");
        expect(ui.screen()).toContain("Velocidade do alvo: 50 → 40%");
        await ui.press("9");
        expect(ui.screen()).toContain("▸ [3] N Névoa $70");
    });

    it("mostra cada tipo de inimigo com seu símbolo", async () => {
        const base = classicConfig().enemies;
        const simbolos = { faisca: "*", casca: "@", bloco: "#" } as const;
        for (const type of ["faisca", "casca", "bloco"] as const) {
            const ui = await open({
                enemies: { ...base, errante: { ...base.errante, minWave: 99 }, [type]: { ...base[type], minWave: 1 } },
            });
            await ui.tick(1);
            expect(mapRows(ui.screen())[1][0]).toBe(simbolos[type]);
            expect(ui.screen()).toContain(`${simbolos[type]} ${base[type].name} x8`);
        }
    });
});

describe("painel da torre selecionada", () => {
    it("mostra nível, atributos, ganho da melhoria e valor de venda", async () => {
        const ui = await open({ startingMoney: 1000 });
        expect(ui.screen()).toContain("Nenhuma torre sob o cursor");
        await ui.press(KEYS.enter);
        expect(ui.screen()).toContain("Pulso nível 1/3");
        expect(ui.screen()).toContain("Dano: 5 → 8");
        expect(ui.screen()).toContain("Alcance: 3 → 4");
        expect(ui.screen()).toContain("Dispara a cada: 2 ticks");
        expect(ui.screen()).toContain("[u] melhorar: $60");
        expect(ui.screen()).toContain("[v] vender: $30");
        await ui.press(KEYS.right);
        expect(ui.screen()).toContain("Nenhuma torre sob o cursor");
    });

    it("melhora até o máximo e vende pelas teclas", async () => {
        const ui = await open({ startingMoney: 1000 });
        await ui.press(KEYS.enter, "u");
        expect(ui.screen()).toContain("Pulso nível 2/3");
        expect(ui.screen()).toContain("Dispara a cada: 2 → 1 ticks");
        await ui.press("u");
        expect(ui.screen()).toContain("Pulso nível 3/3");
        expect(ui.screen()).toContain("nível máximo");
        await ui.press("u");
        expect(ui.screen()).toContain("Não dá para melhorar: nível máximo.");
        await ui.press("v");
        expect(ui.screen()).toContain("Torre vendida.");
        expect(ui.screen()).toContain("$920");
        expect(mapRows(ui.screen())[2][3]).toBe(".");
        await ui.press("v");
        expect(ui.screen()).toContain("Não dá para vender: nenhuma torre aqui.");
    });
});

describe("ondas", () => {
    it("mostra o intervalo com contagem regressiva, seed e próxima onda", async () => {
        const ui = await open({ firstWaveDelay: 7, tickMs: 500 * 1000 });
        expect(ui.screen()).toContain("seed 42");
        expect(ui.screen()).toContain("Onda 1 (fila contínua) · Inimigos restantes: 8/8");
        expect(ui.screen()).toContain("& Errante x8");
        expect(ui.screen()).toContain("Próxima onda em 3500s");
        await ui.tick(1);
        expect(ui.screen()).toContain("Próxima onda em 3000s");
        await ui.press(" ");
        expect(ui.screen()).toContain("PAUSADO · Próxima onda em");
        await ui.press(" ");
        await ui.tick(6);
        expect(ui.screen()).toContain("Onda em andamento");
    });

    it("mostra a derrota com a onda alcançada; r troca a seed e mantém o recorde", async () => {
        const ui = await open({ waveSize: 1, baseHp: 2 });
        await ui.tick(200);
        expect(ui.screen()).toContain("DERROTA! Onda alcançada: 2");
        expect(ui.screen()).toContain("0/2");
        await ui.press("r");
        expect(ui.screen()).not.toContain("DERROTA");
        expect(ui.screen()).toContain(`seed ${nextSeed(42)}`);
        expect(ui.screen()).toContain("recorde da sessão: onda 2");
        expect(ui.screen()).toContain("Onda 1 ");
    });
});
