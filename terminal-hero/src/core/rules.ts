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
    /** Lentidão ativa: porcentagem da velocidade normal e ticks restantes (0 = sem efeito). */
    slowPercent: number;
    slowTicks: number;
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

/** Dano após a armadura; todo disparo tira pelo menos 1. */
export function damageAfterArmor(damage: number, armor: number): number {
    return Math.max(1, damage - armor);
}

/** Lentidões não se somam: vale a mais forte, com a duração renovada. */
export function applySlow(
    enemy: Pick<Enemy, "slowPercent" | "slowTicks">,
    slow: { speedPercent: number; ticks: number }
): void {
    const active = enemy.slowTicks > 0;
    enemy.slowPercent = active ? Math.min(enemy.slowPercent, slow.speedPercent) : slow.speedPercent;
    enemy.slowTicks = Math.max(enemy.slowTicks, slow.ticks);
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
