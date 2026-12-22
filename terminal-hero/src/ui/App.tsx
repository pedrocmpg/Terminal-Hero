import React, { useState } from "react";
import { Box, Text, useApp, useInput, useStdin } from "ink";
import { nextSeed } from "../core/rng";
import type { TdEngine, TdSnapshot } from "../core/tdEngine";
import { Hud } from "./Hud";
import { MapView } from "./MapView";
import { Shop } from "./Shop";
import { TOWER_KEYS } from "./theme";
import { TowerPanel } from "./TowerPanel";
import { useTdEngine } from "./useTdEngine";

const clamp = (value: number, max: number) => Math.max(0, Math.min(max - 1, value));

function statusText({ outcome, paused, phase, countdown, tickMs, wave }: TdSnapshot): string {
    if (outcome === "defeat") return `DERROTA! Onda alcançada: ${wave.number} · [r] nova partida`;
    if (outcome === "victory") return "VITÓRIA! A base resistiu · [r] nova partida";
    const activity =
        phase === "intermission"
            ? `Próxima onda em ${Math.ceil((countdown * tickMs) / 1000)}s`
            : `Onda em andamento · bônus ao concluir: $${wave.bonus}`;
    return paused ? `PAUSADO · ${activity}` : activity;
}

export function App({ engine }: { engine: TdEngine }) {
    const { exit } = useApp();
    const { isRawModeSupported } = useStdin();
    const snapshot = useTdEngine(engine);
    const [cursor, setCursor] = useState({ x: 3, y: 2 });
    const [towerType, setTowerType] = useState(TOWER_KEYS[0]);
    const [message, setMessage] = useState("");

    const move = (dx: number, dy: number) => {
        setMessage("");
        setCursor((c) => ({ x: clamp(c.x + dx, snapshot.width), y: clamp(c.y + dy, snapshot.height) }));
    };

    useInput(
        (input, key) => {
            if (input === "q") exit();
            else if (input === " ") engine.togglePause();
            else if (input === "r") {
                engine.restart(nextSeed(snapshot.seed));
                setMessage("");
            } else if (key.upArrow) move(0, -1);
            else if (key.downArrow) move(0, 1);
            else if (key.leftArrow) move(-1, 0);
            else if (key.rightArrow) move(1, 0);
            else if (key.return) {
                const result = engine.placeTower(cursor.x, cursor.y, towerType);
                setMessage(result.ok ? "Torre colocada." : `Não dá para colocar: ${result.reason}.`);
            } else if (TOWER_KEYS[Number(input) - 1]) {
                setTowerType(TOWER_KEYS[Number(input) - 1]);
                setMessage("");
            } else if (input === "u") {
                const result = engine.upgradeTower(cursor.x, cursor.y);
                setMessage(result.ok ? "Torre melhorada." : `Não dá para melhorar: ${result.reason}.`);
            } else if (input === "v") {
                const result = engine.sellTower(cursor.x, cursor.y);
                setMessage(result.ok ? "Torre vendida." : `Não dá para vender: ${result.reason}.`);
            }
        },
        { isActive: Boolean(isRawModeSupported) }
    );

    const selected = snapshot.towers.find((t) => t.x === cursor.x && t.y === cursor.y);
    const statusColor = { defeat: "red", victory: "green", playing: undefined }[snapshot.outcome];

    return (
        <Box flexDirection="column">
            <Hud snapshot={snapshot} />
            <Box>
                <MapView snapshot={snapshot} cursor={cursor} />
                <Box flexDirection="column" marginLeft={1} width={44}>
                    <Shop shop={snapshot.shop} selected={towerType} money={snapshot.money} />
                    <TowerPanel tower={selected} money={snapshot.money} />
                </Box>
            </Box>
            <Text bold={statusColor !== undefined} color={statusColor}>
                {statusText(snapshot)}
            </Text>
            <Text>
                Cursor: coluna {cursor.x}, linha {cursor.y}
                {message && ` · ${message}`}
            </Text>
            <Text dimColor>[setas] mover [1-3] tipo [enter] colocar [u] melhorar [v] vender</Text>
            <Text dimColor>[espaço] pausar [r] nova partida [q] sair</Text>
        </Box>
    );
}
