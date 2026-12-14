import { getStoredGameState, isSharedStorageEnabled } from "@/lib/game-storage";
import { subscribeToGameState } from "@/lib/shared-game-storage";

export const maxDuration = 300;

/** Streams fresh snapshots after Redis confirms the subscription and after each save. */
export function GET(request: Request) {
  if (!isSharedStorageEnabled) return new Response(null, { status: 204 });

  const abort = new AbortController();
  const signal = AbortSignal.any([request.signal, abort.signal, AbortSignal.timeout(240_000)]);
  const encoder = new TextEncoder();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let updates = Promise.resolve();
      let lastSnapshot = "";
      const disconnect = () => {
        if (!cancelled) controller.close();
      };
      if (signal.aborted) return disconnect();
      signal.addEventListener("abort", disconnect, { once: true });
      controller.enqueue(encoder.encode("retry: 1000\n\n"));

      const onUpdate = () => {
        updates = updates.then(async () => {
          if (!signal.aborted) {
            const snapshot = JSON.stringify(await getStoredGameState());
            if (!signal.aborted && snapshot !== lastSnapshot) controller.enqueue(encoder.encode(`data: ${snapshot}\n\n`));
            lastSnapshot = snapshot;
          }
        }).catch(() => abort.abort());
      };
      const onHeartbeat = () => {
        if (!signal.aborted) controller.enqueue(encoder.encode("event: heartbeat\ndata: ok\n\n"));
      };
      void subscribeToGameState(signal, onUpdate, onHeartbeat).then(
        () => abort.abort(),
        () => abort.abort(),
      );
    },
    cancel() {
      cancelled = true;
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform" },
  });
}
