export interface Point {
    readonly x: number;
    readonly y: number;
}

export const MAP_WIDTH = 30;
export const MAP_HEIGHT = 12;

/** Cantos do caminho: o primeiro é a entrada, o último é a base. */
const WAYPOINTS: readonly Point[] = [
    { x: 0, y: 1 },
    { x: 7, y: 1 },
    { x: 7, y: 8 },
    { x: 15, y: 8 },
    { x: 15, y: 3 },
    { x: 23, y: 3 },
    { x: 23, y: 10 },
    { x: 29, y: 10 },
];

/** Expande os cantos (ligados por retas horizontais ou verticais) em células vizinhas. */
function expand(waypoints: readonly Point[]): readonly Point[] {
    const cells: Point[] = [waypoints[0]];
    for (const target of waypoints.slice(1)) {
        let { x, y } = cells[cells.length - 1];
        while (x !== target.x || y !== target.y) {
            x += Math.sign(target.x - x);
            y += Math.sign(target.y - y);
            cells.push(Object.freeze({ x, y }));
        }
    }
    return Object.freeze(cells);
}

export const PATH: readonly Point[] = expand(WAYPOINTS);
