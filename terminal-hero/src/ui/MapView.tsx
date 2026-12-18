import React from "react";
import { Box, Text } from "ink";
import type { Point } from "../core/map";
import { distance } from "../core/rules";
import type { TdSnapshot } from "../core/tdEngine";

const TILES = {
    ground: { char: ".", color: "gray" },
    path: { char: " ", color: "white" },
    entrance: { char: ">", color: "green" },
    base: { char: "B", color: "cyan" },
    enemy: { char: "&", color: "red" },
    tower: { char: "T", color: "yellow" },
} as const;

export function MapView({ snapshot, cursor }: { snapshot: TdSnapshot; cursor: Point }) {
    const { width, height, path, enemies, towers, towerRange } = snapshot;
    const key = (p: Point) => `${p.x},${p.y}`;
    const onPath = new Set(path.map(key));
    const onEnemy = new Set(enemies.map((e) => key(e.position)));
    const onTower = new Set(towers.map(key));
    const hovered = towers.find((t) => t.x === cursor.x && t.y === cursor.y);
    const entrance = key(path[0]);
    const base = key(path[path.length - 1]);

    const tileAt = (id: string) => {
        if (onEnemy.has(id)) return TILES.enemy;
        if (onTower.has(id)) return TILES.tower;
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
                        const inRange = hovered !== undefined && distance(hovered, { x, y }) <= towerRange;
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
