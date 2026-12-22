import React from "react";
import { Box, Text } from "ink";
import type { GameConfig, TowerType } from "../core/config";
import { TOWER_GLYPHS, TOWER_KEYS } from "./theme";

export function Shop({ shop, selected, money }: { shop: GameConfig["towers"]; selected: TowerType; money: number }) {
    return (
        <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1}>
            {TOWER_KEYS.map((type, index) => {
                const { name, levels } = shop[type];
                const { char, color } = TOWER_GLYPHS[type];
                return (
                    <Text key={type} bold={type === selected} dimColor={money < levels[0].cost}>
                        {type === selected ? "▸" : " "} [{index + 1}] <Text color={color}>{char}</Text> {name} $
                        {levels[0].cost}
                    </Text>
                );
            })}
            <Text dimColor>{shop[selected].role}</Text>
        </Box>
    );
}
