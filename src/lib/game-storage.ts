import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyAction, createInitialState } from "@/lib/game-store";
import { getSharedGameState, updateSharedGameState } from "@/lib/shared-game-storage";
import { getAudioSrcForQuestionId, getPromptForQuestionId, migrateChronologyQuestion, TRANSMOGRIF_ANSWERS, XYLOPHONE_SONGS } from "@/lib/quiz-data";
import type { GameState, HostAction } from "@/types/game";

const dataDir = path.join(process.cwd(), ".data");
const stateFilePath = path.join(dataDir, "game-state.json");
export const isSharedStorageEnabled = Boolean(process.env.QUIZ_LOCAL_REDIS_URL) ||
  (process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development");

async function ensureStateFile(): Promise<void> {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(stateFilePath, "utf8");
  } catch {
    const initialState = createInitialState();
    await writeFile(stateFilePath, JSON.stringify(initialState, null, 2), "utf8");
  }
}

/** Reads saved state and writes back any defaults that older saves need. */
export async function getStoredGameState(): Promise<GameState> {
  if (isSharedStorageEnabled) {
    const state = await getSharedGameState();
    return migrateGameState(state) === state ? state : updateSharedGameState(migrateGameState);
  }

  await ensureStateFile();
  const rawState = await readFile(stateFilePath, "utf8");
  const parsedState = JSON.parse(rawState) as GameState;
  const migratedState = migrateGameState(parsedState);
  if (migratedState !== parsedState) {
    await writeFile(stateFilePath, JSON.stringify(migratedState, null, 2), "utf8");
  }
  return migratedState;
}

/** Applies defaults to older saves and preserves the input when no changes are needed. */
function migrateGameState(parsedState: GameState): GameState {
  const migratedQuestions = parsedState.questions.map((savedQuestion) => {
    const question = migrateChronologyQuestion(savedQuestion);
    const expectedAudioSrc = getAudioSrcForQuestionId(question.id);
    const xylophoneSong = XYLOPHONE_SONGS[question.id];
    const answer = xylophoneSong?.title ?? TRANSMOGRIF_ANSWERS[question.id] ?? question.answer;
    const prompt = xylophoneSong ? getPromptForQuestionId(question.id) : question.prompt;
    return question.audioSrc === expectedAudioSrc && question.answer === answer && question.prompt === prompt
      ? question
      : { ...question, audioSrc: expectedAudioSrc, answer, prompt };
  });

  const hasMigrationChanges = migratedQuestions.some(
    (question, index) => question !== parsedState.questions[index],
  );
  const migratedAudioStopNonce =
    typeof parsedState.audioStopNonce === "number" ? parsedState.audioStopNonce : 0;
  const migratedAudioControlNonce =
    typeof parsedState.audioControlNonce === "number" ? parsedState.audioControlNonce : 0;
  const migratedAudioControlCommand =
    parsedState.audioControlCommand === "pause" || parsedState.audioControlCommand === "resume" ||
    parsedState.audioControlCommand === "normal" || parsedState.audioControlCommand === "original"
      ? parsedState.audioControlCommand
      : null;
  const migratedIsAudioPaused =
    typeof parsedState.isAudioPaused === "boolean" ? parsedState.isAudioPaused : false;

  const needsAudioStopMigration = parsedState.audioStopNonce !== migratedAudioStopNonce;
  const needsAudioControlMigration =
    parsedState.audioControlNonce !== migratedAudioControlNonce ||
    parsedState.audioControlCommand !== migratedAudioControlCommand ||
    parsedState.isAudioPaused !== migratedIsAudioPaused;

  if (!hasMigrationChanges && !needsAudioStopMigration && !needsAudioControlMigration) {
    return parsedState;
  }

  return {
    ...parsedState,
    audioStopNonce: migratedAudioStopNonce,
    audioControlNonce: migratedAudioControlNonce,
    audioControlCommand: migratedAudioControlCommand,
    isAudioPaused: migratedIsAudioPaused,
    questions: migratedQuestions,
    updatedAt: Date.now(),
  };
}

/** Saves the result of a host action in the active game store. */
export async function dispatchStoredAction(action: HostAction): Promise<GameState> {
  if (isSharedStorageEnabled) {
    return updateSharedGameState((state) => applyAction(migrateGameState(state), action));
  }
  const currentState = await getStoredGameState();
  const nextState = applyAction(currentState, action);
  await writeFile(stateFilePath, JSON.stringify(nextState, null, 2), "utf8");
  return nextState;
}
