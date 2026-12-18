import React from "react";
import { Box, Text, useApp, useInput, useStdin } from "ink";
import { MapView } from "./MapView";
import { useTdEngine } from "./useTdEngine";

export function App() {
    const { exit } = useApp();
    const { isRawModeSupported } = useStdin();
    const { snapshot, togglePause } = useTdEngine();

    useInput(
        (input) => {
            if (input === "q") exit();
            if (input === " ") togglePause();
        },
        { isActive: Boolean(isRawModeSupported) }
    );

    const status = snapshot.reachedBase
        ? "O invasor chegou à base."
        : snapshot.paused
          ? "PAUSADO"
          : "Invasor a caminho...";

    return (
        <Box flexDirection="column">
            <Text bold color="cyan">
                TERMINAL HERO
            </Text>
            <MapView snapshot={snapshot} />
            <Text>
                Tick {snapshot.tick} · {status}
            </Text>
            <Text dimColor>[espaço] pausar/retomar [q] sair</Text>
        </Box>
    );
}
