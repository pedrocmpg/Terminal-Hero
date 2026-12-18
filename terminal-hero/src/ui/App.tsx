import React from "react";
import { Box, Text, useApp, useInput, useStdin } from "ink";

export function App() {
    const { exit } = useApp();
    const { isRawModeSupported } = useStdin();

    useInput(
        (input) => {
            if (input === "q") exit();
        },
        { isActive: Boolean(isRawModeSupported) }
    );

    return (
        <Box flexDirection="column" borderStyle="round" borderColor="cyan" paddingX={1}>
            <Text bold color="cyan">
                TERMINAL HERO
            </Text>
            <Text>Tower defense em construção.</Text>
            <Text dimColor>[q] sair</Text>
        </Box>
    );
}
