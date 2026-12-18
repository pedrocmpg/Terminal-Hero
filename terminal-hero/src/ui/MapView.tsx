import React from "react";
import { Box, Text } from "ink";
import type { TdSnapshot } from "../core/tdEngine";

const TILES = {
    ground: { char: ".", color: "gray" },
    path: { char: " ", color: "white" },
    entrance: { char: ">", color: "green" },
    base: { char: "B", color: "cyan" },
    enemy: { char: "&", color: "red" },
} as const;

export function MapView({ snapshot }: { snapshot: TdSnapshot }) {
    const { width, height, path, enemy } = snapshot;
    const onPath = new Set(path.map((p) => `${p.x},${p.y}`));
    const entrance = path[0];
    const base = path[path.length - 1];

    const tileAt = (x: number, y: number) => {
        if (x === enemy.position.x && y === enemy.position.y) return TILES.enemy;
        if (x === entrance.x && y === entrance.y) return TILES.entrance;
        if (x === base.x && y === base.y) return TILES.base;
        return onPath.has(`${x},${y}`) ? TILES.path : TILES.ground;
    };

    return (
        <Box flexDirection="column" borderStyle="single" borderColor="gray" alignSelf="flex-start">
            {Array.from({ length: height }, (_, y) => (
                <Text key={y}>
                    {Array.from({ length: width }, (_, x) => {
                        const tile = tileAt(x, y);
                        return (
                            <Text key={x} color={tile.color}>
                                {tile.char}
                            </Text>
                        );
                    })}
                </Text>
            ))}
        </Box>
    );
}
