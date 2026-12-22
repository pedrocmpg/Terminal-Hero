import type { TowerType } from "../core/config";
import type { Point } from "../core/map";
import { checkTile, distance } from "../core/rules";
import type { TdEngine, TdSnapshot } from "../core/tdEngine";

/** Faz uma compra pela API pública do engine. Devolve false quando não há mais o que fazer agora. */
export type Strategy = (engine: TdEngine, snapshot: TdSnapshot) => boolean;

const tilesByRange = new Map<number, Point[]>();

/** Casas ordenadas por quantas casas do caminho a torre alcança; empate: linha e coluna menores. */
function rankTiles({ width, height, path }: TdSnapshot, range: number): Point[] {
    let tiles = tilesByRange.get(range);
    if (!tiles) {
        tiles = Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width) }))
            .map((tile) => ({ tile, coverage: path.filter((p) => distance(p, tile) <= range).length }))
            .filter(({ coverage }) => coverage > 0)
            .sort((a, b) => b.coverage - a.coverage)
            .map(({ tile }) => tile);
        tilesByRange.set(range, tiles);
    }
    return tiles;
}

function bestTile(snapshot: TdSnapshot, range: number): Point | undefined {
    return rankTiles(snapshot, range).find((tile) => checkTile(tile, snapshot.towers) === null);
}

/** Primeira casa livre encostada no caminho, seguindo da entrada para a base. */
function firstTileByPath({ path, towers }: TdSnapshot): Point | undefined {
    for (const { x, y } of path) {
        for (const tile of [{ x, y: y - 1 }, { x, y: y + 1 }, { x: x - 1, y }, { x: x + 1, y }]) {
            if (checkTile(tile, towers) === null) return tile;
        }
    }
    return undefined;
}

function build(engine: TdEngine, snapshot: TdSnapshot, type: TowerType, tile?: Point): boolean {
    const { cost, range } = snapshot.shop[type].levels[0];
    if (snapshot.money < cost) return false;
    const target = tile ?? bestTile(snapshot, range);
    return target !== undefined && engine.placeTower(target.x, target.y, type).ok;
}

/** Torre de menor nível que ainda pode melhorar; empate: a mais antiga. */
function lowestUpgradable({ towers }: TdSnapshot) {
    return towers.filter((t) => t.next).sort((a, b) => a.level - b.level)[0];
}

const MIX: readonly TowerType[] = ["pulso", "marreta", "nevoa", "marreta"];

export const STRATEGIES = {
    /** Gasta tudo na torre mais barata, encostada no caminho a partir da entrada. Nunca melhora. */
    ingenua: (engine, snapshot) => {
        const types = Object.keys(snapshot.shop) as TowerType[];
        const cheapest = types.reduce((a, b) => (snapshot.shop[b].levels[0].cost < snapshot.shop[a].levels[0].cost ? b : a));
        const tile = firstTileByPath(snapshot);
        return tile !== undefined && build(engine, snapshot, cheapest, tile);
    },
    /** Só Marretas, nas casas de maior cobertura. Nunca melhora. */
    pesada: (engine, snapshot) => build(engine, snapshot, "marreta"),
    /** Só Pulsos, bem posicionados; junta dinheiro para levar cada um ao máximo antes de construir outro. */
    melhorias: (engine, snapshot) => {
        const tower = snapshot.towers.find((t) => t.next);
        return tower ? engine.upgradeTower(tower.x, tower.y).ok : build(engine, snapshot, "pulso");
    },
    /** Alterna os tipos bem posicionados; a partir da 4ª torre, melhora todas antes de construir outra. */
    mista: (engine, snapshot) => {
        const tower = snapshot.towers.length >= MIX.length ? lowestUpgradable(snapshot) : undefined;
        if (tower) return engine.upgradeTower(tower.x, tower.y).ok;
        return build(engine, snapshot, MIX[snapshot.towers.length % MIX.length]);
    },
} satisfies Record<string, Strategy>;

export type StrategyName = keyof typeof STRATEGIES;
