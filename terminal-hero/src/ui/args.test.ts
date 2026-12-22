import { describe, expect, it } from "vitest";
import { parseSeed } from "./args";

describe("parseSeed", () => {
    it("aceita as duas formas e a ausência", () => {
        expect(parseSeed(["--seed", "42"])).toBe(42);
        expect(parseSeed(["--seed=0"])).toBe(0);
        expect(parseSeed([])).toBeUndefined();
    });

    it.each([["--seed"], ["--seed="], ["--seed=abc"], ["--seed=-1"], ["--seed=1.5"], ["--seed=1000000"]])(
        "recusa %s",
        (arg) => {
            expect(() => parseSeed([arg])).toThrow("--seed precisa ser");
        }
    );
});
