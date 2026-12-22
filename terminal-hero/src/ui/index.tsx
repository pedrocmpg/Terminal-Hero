import React from "react";
import { render } from "ink";
import { MAX_SEED } from "../core/rng";
import { TdEngine } from "../core/tdEngine";
import { App } from "./App";
import { parseSeed } from "./args";

try {
    const seed = parseSeed(process.argv.slice(2)) ?? Date.now() % (MAX_SEED + 1);
    render(<App engine={new TdEngine({}, seed)} />);
} catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
}
