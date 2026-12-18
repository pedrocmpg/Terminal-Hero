import React, { useState } from "react";
import { Box, Text, useApp, useInput, useStdin } from "ink";
import { Bar } from "./Bar";
import { MapView } from "./MapView";
import { useTdEngine } from "./useTdEngine";

const clamp = (value: number, max: number) => Math.max(0, Math.min(max - 1, value));

export function App() {
    const { exit } = useApp();
    const { isRawModeSupported } = useStdin();
    const { snapshot, engine } = useTdEngine();
    const [cursor, setCursor] = useState({ x: 3, y: 2 });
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
                engine.restart();
                setMessage("");
            } else if (key.upArrow) move(0, -1);
            else if (key.downArrow) move(0, 1);
            else if (key.leftArrow) move(-1, 0);
            else if (key.rightArrow) move(1, 0);
            else if (key.return) {
                const result = engine.placeTower(cursor.x, cursor.y);
                setMessage(result.ok ? "Torre colocada." : `Não dá para colocar: ${result.reason}.`);
            }
        },
        { isActive: Boolean(isRawModeSupported) }
    );

    const status = {
        victory: "VITÓRIA! A base resistiu. [r] reinicia",
        defeat: "DERROTA! A base caiu. [r] reinicia",
        playing: snapshot.paused ? "PAUSADO" : "Onda em andamento...",
    }[snapshot.outcome];

    return (
        <Box flexDirection="column">
            <Text bold color="cyan">
                TERMINAL HERO
            </Text>
            <Text>
                Dinheiro: <Text color="yellow">${snapshot.money}</Text> · Onda {snapshot.wave.number} · Inimigos
                restantes: {snapshot.wave.remaining}/{snapshot.wave.total}
            </Text>
            <Box>
                <Text>Base: </Text>
                <Bar current={snapshot.baseHp} max={snapshot.maxBaseHp} width={10} color="green" />
            </Box>
            <MapView snapshot={snapshot} cursor={cursor} />
            <Text>{status}</Text>
            <Text>{message || " "}</Text>
            <Text dimColor>[setas] mover [enter] torre [espaço] pausar [r] reiniciar [q] sair</Text>
        </Box>
    );
}
