import type { EnemyType, TowerType } from "../core/config";

export interface Glyph {
    char: string;
    color: string;
}

export const TILES = {
    ground: { char: ".", color: "gray" },
    path: { char: " ", color: "white" },
    entrance: { char: ">", color: "green" },
    base: { char: "B", color: "cyan" },
} satisfies Record<string, Glyph>;

export const ENEMY_GLYPHS: Record<EnemyType, Glyph> = {
    errante: { char: "&", color: "red" },
    faisca: { char: "*", color: "magenta" },
    casca: { char: "@", color: "white" },
    bloco: { char: "#", color: "redBright" },
};

/** A ordem define as teclas numéricas. */
export const TOWER_KEYS: readonly TowerType[] = ["pulso", "marreta", "nevoa"];

export const TOWER_GLYPHS: Record<TowerType, Glyph> = {
    pulso: { char: "P", color: "yellow" },
    marreta: { char: "M", color: "green" },
    nevoa: { char: "N", color: "blueBright" },
};
