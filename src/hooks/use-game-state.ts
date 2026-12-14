"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GameState, HostAction } from "@/types/game";

const POLL_INTERVAL_MS = 1000;

/** Keeps a screen in sync, using polling whenever its optional state stream is unavailable. */
export function useGameState(initialState: GameState, pollIntervalMs = POLL_INTERVAL_MS, streamUpdates = false) {
  const [state, setState] = useState<GameState>(initialState);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let connected = false;
    let pending: AbortController | undefined;
    let stream: EventSource | undefined;
    let reconnect: number | undefined;
    let heartbeat: number | undefined;

    /** Opens the stream and retries while polling covers any interruption. */
    function connect() {
      const source = new EventSource("/api/state/stream");
      stream = source;
      const retry = () => {
        if (stream !== source) return;
        stream = undefined;
        connected = false;
        source.close();
        window.clearTimeout(heartbeat);
        reconnect = window.setTimeout(connect, 1000);
      };
      const expectHeartbeat = () => {
        window.clearTimeout(heartbeat);
        heartbeat = window.setTimeout(retry, 25_000);
      };
      source.onerror = retry;
      source.addEventListener("heartbeat", expectHeartbeat);
      source.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as GameState;
          connected = true;
          pending?.abort();
          setState(data);
          expectHeartbeat();
        } catch {
          retry();
        }
      };
      expectHeartbeat();
    }

    if (streamUpdates) connect();

    /** Fetches the latest state without overlapping requests or overwriting streamed state. */
    async function poll() {
      if (connected || pending) return;
      const request = new AbortController();
      pending = request;
      try {
        const response = await fetch("/api/state", { cache: "no-store", signal: request.signal });
        if (!response.ok) return;
        const data = (await response.json()) as GameState;
        if (!request.signal.aborted) setState(data);
      } catch {
        // Keep the last state and retry on the next check.
      } finally {
        pending = undefined;
      }
    }

    const timer = window.setInterval(poll, pollIntervalMs);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(reconnect);
      window.clearTimeout(heartbeat);
      stream?.close();
      pending?.abort();
    };
  }, [pollIntervalMs, streamUpdates]);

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
      sendAction,
    }),
    [isSaving, sendAction, state],
  );
}
