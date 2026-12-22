import React from "react";
import { Box, Text } from "ink";
import { DEFAULT_CONFIG, type EnemyType } from "../core/config";
import type { TdSnapshot } from "../core/tdEngine";
import { Bar } from "./Bar";
import { ENEMY_GLYPHS } from "./theme";

const PATTERN_NAMES = { fila: "fila contínua", rajada: "rajada" } as const;

export function Hud({ snapshot }: { snapshot: TdSnapshot }) {
    const { wave } = snapshot;
    return (
        <Box flexDirection="column">
            <Text>
                <Text bold color="cyan">
                    TERMINAL HERO
                </Text>
                <Text dimColor>
                    {" "}
                    · seed {snapshot.seed} · recorde da sessão: onda {snapshot.bestWave}
                </Text>
            </Text>
            <Box>
                <Text>
                    Dinheiro: <Text color="yellow">${snapshot.money}</Text> · Base:{" "}
                </Text>
                <Bar current={snapshot.baseHp} max={snapshot.maxBaseHp} width={10} color="green" />
            </Box>
            <Text>
                Onda {wave.number} ({PATTERN_NAMES[wave.pattern]}) · Inimigos restantes: {wave.remaining}/{wave.total}
            </Text>
            <Text>
                {(Object.entries(wave.composition) as [EnemyType, number][]).map(([type, count]) => (
                    <Text key={type}>
                        <Text color={ENEMY_GLYPHS[type].color}>{ENEMY_GLYPHS[type].char}</Text>{" "}
                        {DEFAULT_CONFIG.enemies[type].name} x{count}
                        {"  "}
                    </Text>
                ))}
            </Text>
        </Box>
    );
}
