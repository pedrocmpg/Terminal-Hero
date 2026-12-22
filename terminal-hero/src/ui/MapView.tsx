import React from "react";
import { Box, Text } from "ink";
import type { Point } from "../core/map";
import { distance } from "../core/rules";
import type { TdSnapshot } from "../core/tdEngine";
import { ENEMY_GLYPHS, TILES, TOWER_GLYPHS, type Glyph } from "./theme";

export function MapView({ snapshot, cursor }: { snapshot: TdSnapshot; cursor: Point }) {
    const { width, height, path, enemies, towers } = snapshot;
    const key = (p: Point) => `${p.x},${p.y}`;
    const onPath = new Set(path.map(key));
    const enemyAt = new Map(enemies.map((e) => [key(e.position), e]));
    const towerAt = new Map(towers.map((t) => [key(t), t]));
    const hovered = towers.find((t) => t.x === cursor.x && t.y === cursor.y);
    const entrance = key(path[0]);
    const base = key(path[path.length - 1]);

    const tileAt = (id: string): Glyph => {
        const enemy = enemyAt.get(id);
        if (enemy) return ENEMY_GLYPHS[enemy.type];
        const tower = towerAt.get(id);
        if (tower) return TOWER_GLYPHS[tower.type];
        if (id === entrance) return TILES.entrance;
        if (id === base) return TILES.base;
        return onPath.has(id) ? TILES.path : TILES.ground;
    };

    return (
        <Box flexDirection="column" borderStyle="single" borderColor="gray" alignSelf="flex-start">
            {Array.from({ length: height }, (_, y) => (
                <Text key={y}>
                    {Array.from({ length: width }, (_, x) => {
                        const tile = tileAt(key({ x, y }));
                        const isCursor = x === cursor.x && y === cursor.y;
                        const inRange = hovered !== undefined && distance(hovered, { x, y }) <= hovered.stats.range;
                        return (
                            <Text
                                key={x}
                                color={tile.color}
                                inverse={isCursor}
                                backgroundColor={inRange && !isCursor ? "blue" : undefined}
                            >
                                {tile.char}
                            </Text>
                        );
                    })}
                </Text>
            ))}
        </Box>
    );
}
