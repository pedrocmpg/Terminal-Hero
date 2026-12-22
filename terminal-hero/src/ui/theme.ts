import type { EnemyType } from "../core/config";

export interface Glyph {
    char: string;
    color: string;
}

export const TILES = {
    ground: { char: ".", color: "gray" },
    path: { char: " ", color: "white" },
    entrance: { char: ">", color: "green" },
    base: { char: "B", color: "cyan" },
    tower: { char: "T", color: "yellow" },
} satisfies Record<string, Glyph>;

export const ENEMY_GLYPHS: Record<EnemyType, Glyph> = {
    errante: { char: "&", color: "red" },
};
