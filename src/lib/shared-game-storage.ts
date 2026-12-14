import Redis from "ioredis";
import { createInitialState } from "@/lib/game-store";
import type { GameState } from "@/types/game";

const stateKey = `quiz-time:game-state:${process.env.VERCEL_ENV || "local"}:${process.env.VERCEL_GIT_COMMIT_REF || "manual"}`;
const stateChannel = `${stateKey}:updates`;

/** Creates a Redis client for either the disposable local store or the hosted store. */
function createRedisClient() {
  const localUrl = process.env.QUIZ_LOCAL_REDIS_URL;
  const url = localUrl || process.env.REDIS_URL;
  if (!url?.startsWith(localUrl ? "redis://127.0.0.1:" : "rediss://")) {
    throw new Error("Shared game storage has no valid connection URL");
  }
  const client = new Redis(url, {
    lazyConnect: true,
    connectTimeout: 5000,
    commandTimeout: 5000,
    autoResendUnfulfilledCommands: false,
    maxRetriesPerRequest: 1,
  });
  client.on("error", () => {
    // Command failures and closed subscriptions are handled by their callers.
  });
  return client;
}

let commandClient: Redis | undefined;

/** Reuses a Redis connection for state reads and writes. */
async function redis<T>(...command: string[]): Promise<T> {
  commandClient ??= createRedisClient();
  return await commandClient.call(command[0], ...command.slice(1)) as T;
}

/** Watches saves on a dedicated Redis connection until it fails or the browser disconnects. */
export async function subscribeToGameState(signal: AbortSignal, onUpdate: () => void, onHeartbeat: () => void) {
  signal.throwIfAborted();
  const subscriber = createRedisClient();
  const disconnect = () => subscriber.disconnect();
  const heartbeat = setInterval(() => {
    void subscriber.ping().then(onHeartbeat).catch(disconnect);
  }, 15_000);

  try {
    signal.addEventListener("abort", disconnect, { once: true });
    const closed = new Promise<void>((resolve) => subscriber.once("close", resolve));
    subscriber.on("message", onUpdate);
    await subscriber.subscribe(stateChannel);
    onUpdate();
    await closed;
  } finally {
    clearInterval(heartbeat);
    signal.removeEventListener("abort", disconnect);
    disconnect();
  }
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
redis.call("PUBLISH", KEYS[2], "changed")
return 1
`;

/** Writes a game update to Redis and retries if another request updated it first. */
export async function updateSharedGameState(update: (state: GameState) => GameState): Promise<GameState> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const saved = await readSharedState();
    const current = JSON.parse(saved) as GameState;
    const next = update(current);
    if (next === current) return current;

    const written = await redis<number>("EVAL", replaceIfUnchanged, "2", stateKey, stateChannel, saved, JSON.stringify(next));
    if (written === 1) return next;
  }

  throw new Error("Shared game state changed too often to save this update");
}
