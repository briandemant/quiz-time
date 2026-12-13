import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyAction, createInitialState } from "@/lib/game-store";
import { getAudioSrcForQuestionId, getPromptForQuestionId, XYLOPHONE_SONGS } from "@/lib/quiz-data";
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

/** Reads saved state and writes back any defaults that older saves need. */
export async function getStoredGameState(): Promise<GameState> {
  await ensureStateFile();
  const rawState = await readFile(stateFilePath, "utf8");
  const parsedState = JSON.parse(rawState) as GameState;

  const migratedQuestions = parsedState.questions.map((question) => {
    const expectedAudioSrc = getAudioSrcForQuestionId(question.id);
    const xylophoneSong = XYLOPHONE_SONGS[question.id];
    const answer = xylophoneSong?.title ?? question.answer;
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

  const migratedState: GameState = {
    ...parsedState,
    audioStopNonce: migratedAudioStopNonce,
    audioControlNonce: migratedAudioControlNonce,
    audioControlCommand: migratedAudioControlCommand,
    isAudioPaused: migratedIsAudioPaused,
    questions: migratedQuestions,
    updatedAt: Date.now(),
  };

  await writeFile(stateFilePath, JSON.stringify(migratedState, null, 2), "utf8");
  return migratedState;
}

export async function dispatchStoredAction(action: HostAction): Promise<GameState> {
  const currentState = await getStoredGameState();
  const nextState = applyAction(currentState, action);
  await writeFile(stateFilePath, JSON.stringify(nextState, null, 2), "utf8");
  return nextState;
}
