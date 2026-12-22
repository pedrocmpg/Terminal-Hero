import type { EnemyType, TowerDef, TowerType } from "./config";
import { MAP_HEIGHT, MAP_WIDTH, PATH, type Point } from "./map";

export interface Enemy {
    id: number;
    type: EnemyType;
    /** Centésimos de casa percorridos desde a entrada. */
    progress: number;
    /** Casa atual do caminho: floor(progress / 100). */
    pathIndex: number;
    hp: number;
    maxHp: number;
}

export interface Tower {
    x: number;
    y: number;
    type: TowerType;
    /** De 1 até a quantidade de níveis do tipo. */
    level: number;
    /** Ticks que faltam para poder disparar de novo (0 = pronta). */
    cooldown: number;
}

export type PlacementError = "fora do mapa" | "caminho" | "ocupada" | "sem dinheiro" | "partida encerrada";
export type UpgradeError = "nenhuma torre aqui" | "nível máximo" | "sem dinheiro" | "partida encerrada";
export type SellError = "nenhuma torre aqui" | "partida encerrada";

/** Valor de venda: parte de tudo o que foi pago na torre, arredondada para baixo. */
export function sellValue(def: TowerDef, level: number, ratio: number): number {
    const invested = def.levels.slice(0, level).reduce((sum, l) => sum + l.cost, 0);
    return Math.floor(invested * ratio);
}

export function distance(a: Point, b: Point): number {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** Inimigo vivo mais avançado no caminho dentro do alcance; empate fica com o que surgiu primeiro. */
export function pickTarget<T extends Pick<Enemy, "pathIndex" | "hp">>(
    tower: Point,
    enemies: readonly T[],
    range: number
): T | undefined {
    let target: T | undefined;
    for (const enemy of enemies) {
        if (enemy.hp <= 0 || distance(tower, PATH[enemy.pathIndex]) > range) continue;
        if (!target || enemy.pathIndex > target.pathIndex) target = enemy;
    }
    return target;
}

/** Verifica só a casa; dinheiro e estado da partida são responsabilidade do engine. */
export function checkTile({ x, y }: Point, towers: readonly Point[]): PlacementError | null {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) {
        return "fora do mapa";
    }
    // O caminho inclui a entrada e a base.
    if (PATH.some((p) => p.x === x && p.y === y)) return "caminho";
    if (towers.some((t) => t.x === x && t.y === y)) return "ocupada";
    return null;
}
