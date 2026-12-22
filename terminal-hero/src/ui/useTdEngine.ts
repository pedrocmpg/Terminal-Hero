import { useEffect, useState } from "react";
import type { TdEngine, TdSnapshot } from "../core/tdEngine";

/** Assina o engine e o mantém rodando enquanto o componente estiver montado. */
export function useTdEngine(engine: TdEngine): TdSnapshot {
    const [snapshot, setSnapshot] = useState<TdSnapshot>(() => engine.getSnapshot());

    useEffect(() => {
        const unsubscribe = engine.subscribe(setSnapshot);
        engine.start();
        return () => {
            unsubscribe();
            engine.stop();
        };
    }, [engine]);

    return snapshot;
}
