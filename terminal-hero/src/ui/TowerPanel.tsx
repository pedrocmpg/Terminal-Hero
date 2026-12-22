import React from "react";
import { Box, Text } from "ink";
import type { TowerView } from "../core/tdEngine";

const MAX_LEVEL_TEXT = "nível máximo";

function change(current: number, next: number | undefined): string {
    return next === undefined || next === current ? `${current}` : `${current} → ${next}`;
}

export function TowerPanel({ tower, money }: { tower: TowerView | undefined; money: number }) {
    return (
        <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1} marginLeft={1} width={36}>
            {tower ? (
                <>
                    <Text bold color="yellow">
                        {tower.name} nível {tower.level}/{tower.maxLevel}
                    </Text>
                    <Text>Dano: {change(tower.stats.damage, tower.next?.damage)}</Text>
                    <Text>Alcance: {change(tower.stats.range, tower.next?.range)}</Text>
                    <Text>Dispara a cada: {change(tower.stats.interval, tower.next?.interval)} ticks</Text>
                    <Text color={tower.next && money >= tower.next.cost ? "green" : "gray"}>
                        [u] melhorar: {tower.next ? `$${tower.next.cost}` : MAX_LEVEL_TEXT}
                    </Text>
                    <Text>[v] vender: ${tower.sellValue}</Text>
                </>
            ) : (
                <Text dimColor>Nenhuma torre sob o cursor</Text>
            )}
        </Box>
    );
}
