import React from "react";
import { Text } from "ink";

export function Bar({ current, max, width = 20, color }: { current: number; max: number; width?: number; color: string }) {
    const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
    const filled = Math.round(ratio * width);
    const bar = "█".repeat(filled) + "░".repeat(width - filled);
    return (
        <Text>
            <Text color={color}>{bar}</Text> {Math.floor(current)}/{Math.floor(max)}
        </Text>
    );
}
