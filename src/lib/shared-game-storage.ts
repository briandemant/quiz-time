import { createInitialState } from "@/lib/game-store";
import type { GameState } from "@/types/game";

const stateKey = `quiz-time:game-state:${process.env.VERCEL_ENV}:${process.env.VERCEL_GIT_COMMIT_REF || "manual"}`;

/** Sends a Redis REST command without caching game state across requests. */
async function redis<T>(...command: string[]): Promise<T> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Shared game storage is not configured");

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Shared game storage returned HTTP ${response.status}`);

  const { result, error } = (await response.json()) as { result: T; error?: string };
  if (error) throw new Error("Shared game storage rejected the command");
  return result;
}

/** Creates the first saved game only if another request has not already created it. */
async function readSharedState(): Promise<string> {
  const saved = await redis<string | null>("GET", stateKey);
  if (saved !== null) return saved;

  const initial = JSON.stringify(createInitialState());
  if (await redis<string | null>("SET", stateKey, initial, "NX")) return initial;

  const existing = await redis<string | null>("GET", stateKey);
  if (existing === null) throw new Error("Shared game state was removed during initialization");
  return existing;
}

export async function getSharedGameState(): Promise<GameState> {
  return JSON.parse(await readSharedState()) as GameState;
}

const replaceIfUnchanged = `
if redis.call("GET", KEYS[1]) ~= ARGV[1] then return 0 end
redis.call("SET", KEYS[1], ARGV[2])
return 1
`;

/** Writes a game update to Redis and retries if another request updated it first. */
export async function updateSharedGameState(update: (state: GameState) => GameState): Promise<GameState> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const saved = await readSharedState();
    const current = JSON.parse(saved) as GameState;
    const next = update(current);
    if (next === current) return current;

    const written = await redis<number>("EVAL", replaceIfUnchanged, "1", stateKey, saved, JSON.stringify(next));
    if (written === 1) return next;
  }

  throw new Error("Shared game state changed too often to save this update");
}
