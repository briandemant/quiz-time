"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GameState, HostAction } from "@/types/game";

const POLL_INTERVAL_MS = 1000;

/** Keeps a screen in sync and lets audio playback check for host commands more often. */
export function useGameState(initialState: GameState, pollIntervalMs = POLL_INTERVAL_MS) {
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
    let refreshing = false;
    const timer = window.setInterval(() => {
      if (refreshing) return;
      refreshing = true;
      void refresh().catch(() => {
        // Keep the last state and retry on the next check.
      }).finally(() => {
        refreshing = false;
      });
    }, pollIntervalMs);

    return () => window.clearInterval(timer);
  }, [pollIntervalMs, refresh]);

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
