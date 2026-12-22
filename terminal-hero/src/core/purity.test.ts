import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = readdirSync(import.meta.dirname, { recursive: true, encoding: "utf-8" }).filter(
    (f) => f.endsWith(".ts") && !f.endsWith(".test.ts")
);

describe("src/core é lógica pura", () => {
    it.each(files)("%s não usa Ink, React, fs, relógio nem aleatoriedade global", (file) => {
        const source = readFileSync(join(import.meta.dirname, file), "utf-8");
        expect(source).not.toMatch(/from "(ink|react|node:|fs)|Math\.random|Date\.now|new Date|process\./);
    });
});
