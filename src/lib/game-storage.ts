import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyAction, createInitialState } from "@/lib/game-store";
import type { GameState, HostAction } from "@/types/game";

const dataDir = path.join(process.cwd(), ".data");
const stateFilePath = path.join(dataDir, "game-state.json");

async function ensureStateFile(): Promise<void> {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(stateFilePath, "utf8");
  } catch {
    const initialState = createInitialState();
    await writeFile(stateFilePath, JSON.stringify(initialState, null, 2), "utf8");
  }
}

export async function getStoredGameState(): Promise<GameState> {
  await ensureStateFile();
  const rawState = await readFile(stateFilePath, "utf8");
  return JSON.parse(rawState) as GameState;
}

export async function dispatchStoredAction(action: HostAction): Promise<GameState> {
  const currentState = await getStoredGameState();
  const nextState = applyAction(currentState, action);
  await writeFile(stateFilePath, JSON.stringify(nextState, null, 2), "utf8");
  return nextState;
}
