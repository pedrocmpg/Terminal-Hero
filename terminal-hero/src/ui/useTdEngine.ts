import { useEffect, useState } from "react";
import { TdEngine, type TdSnapshot } from "../core/tdEngine";

export function useTdEngine(): { snapshot: TdSnapshot; engine: TdEngine } {
    const [engine] = useState(() => new TdEngine());
    const [snapshot, setSnapshot] = useState<TdSnapshot>(() => engine.getSnapshot());

    useEffect(() => {
        const unsubscribe = engine.subscribe(setSnapshot);
        engine.start();
        return () => {
            unsubscribe();
            engine.stop();
        };
    }, [engine]);

    return { snapshot, engine };
}
