"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GameState, HostAction } from "@/types/game";

const POLL_INTERVAL_MS = 1000;

export function useGameState(initialState: GameState) {
  const [state, setState] = useState<GameState>(initialState);
  const [isSaving, setIsSaving] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (!response.ok) {
      return;
    }

    const data = (await response.json()) as GameState;
    setState(data);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [refresh]);

  const sendAction = useCallback(async (action: HostAction) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/state", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(action),
      });

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as GameState;
      setState(data);
    } finally {
      setIsSaving(false);
    }
  }, []);

  return useMemo(
    () => ({
      state,
      isSaving,
      refresh,
      sendAction,
    }),
    [isSaving, refresh, sendAction, state],
  );
}
