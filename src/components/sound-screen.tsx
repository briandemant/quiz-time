"use client";

import { useState } from "react";
import { AudioClipPlayer } from "@/components/audio-clip-player";
import { useGameState } from "@/hooks/use-game-state";
import { formatRevealDuration } from "@/lib/audio";
import { getAudioSrcForQuestionId, getDefaultRevealDurationForQuestion, getKaraokeOriginalAudioSrc, getSpeedrunClipDurationsForPoints } from "@/lib/quiz-data";
import { getQuestionById } from "@/lib/selectors";
import type { GameState } from "@/types/game";

type SoundScreenProps = {
  initialState: GameState;
  streamUpdates: boolean;
};

const PLAYBACK_RATES = [0.25, 0.5, 1, 1.5, 2];
const PLAY_MS = [200, 400, 800, 1000];
const SKIP_RATIOS = [1, 2, 3, 4];
const SOUND_POLL_INTERVAL_MS = 250;

/** Plays quiz audio from the server and keeps Broken Karaoke settings on the sound screen. */
export function SoundScreen({ initialState, streamUpdates }: SoundScreenProps) {
  const { state } = useGameState(initialState, SOUND_POLL_INTERVAL_MS, streamUpdates);
  const round = state.activeQuestion;
  const activeQuestion = getQuestionById(state, round?.questionId);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [rate, setRate] = useState(1);
  const [playMs, setPlayMs] = useState(1000);
  const [skipRatio, setSkipRatio] = useState(1);
  const originalSrc = activeQuestion && getKaraokeOriginalAudioSrc(activeQuestion.id);
  const firstSpeedrunClip = activeQuestion?.categoryId === "cat-1"
    ? getSpeedrunClipDurationsForPoints(activeQuestion.points)[0]
    : undefined;
  const playOnReveal = activeQuestion?.categoryId === "cat-1" || Boolean(originalSrc);
  const speedrunDefault = getDefaultRevealDurationForQuestion("cat-1", 100);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-6 text-center md:p-10">
      <section className="panel w-full p-6 md:p-8">
        <h1 className="font-display text-4xl uppercase md:text-6xl">Lydafspiller</h1>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            className="quiz-button px-4 py-2"
            onClick={() => setAudioEnabled(true)}
          >
            Aktiver lyd
          </button>
          <button
            type="button"
            className="quiz-button bg-[var(--panel)] px-4 py-2"
            onClick={() => setAudioEnabled(false)}
          >
            Mute
          </button>
          <span className="text-sm font-semibold uppercase md:text-base">
            {audioEnabled ? "Lyd aktiv" : "Klik Aktiver lyd"}
          </span>
        </div>

        {activeQuestion ? (
          <div className="mt-4 space-y-2">
            <p className="text-lg font-black md:text-2xl">
              {activeQuestion.categoryName} - {activeQuestion.points}
            </p>
            {activeQuestion.audioSrc && (
              <p className="text-base font-semibold md:text-lg">
                Aktiv kliplaengde: {formatRevealDuration(state.activeQuestion?.revealDuration)}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-lg font-semibold md:text-2xl">
            Venter pa at vaerten vaelger et spoergsmaal
          </p>
        )}
      </section>

      <fieldset className="panel flex w-full flex-wrap justify-center gap-3 p-4">
        <legend className="font-bold">Broken Karaoke</legend>
        <label className="flex items-center gap-2">
          Hastighed
          <select className="quiz-button px-3 py-2" value={rate} onChange={(event) => setRate(Number(event.target.value))}>
            {PLAYBACK_RATES.map((option) => <option key={option} value={option}>{option}×</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Afspil (lydtid)
          <select className="quiz-button px-3 py-2" value={playMs} onChange={(event) => setPlayMs(Number(event.target.value))}>
            {PLAY_MS.map((option) => <option key={option} value={option}>{option} ms</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Spring over
          <select className="quiz-button px-3 py-2" value={skipRatio} onChange={(event) => setSkipRatio(Number(event.target.value))}>
            {SKIP_RATIOS.map((option) => <option key={option} value={option}>{option}×</option>)}
          </select>
        </label>
      </fieldset>

      <AudioClipPlayer
        questionId={round?.questionId}
        selectionId={round?.selectionId}
        src={round ? activeQuestion?.audioSrc : getAudioSrcForQuestionId("cat-1-100")}
        originalSrc={originalSrc}
        firstSpeedrunClip={firstSpeedrunClip}
        revealDuration={round?.revealDuration}
        answerRevealed={playOnReveal && round?.isAnswerRevealed}
        playbackNonce={round?.playbackNonce}
        hostPaused={state.isAudioPaused}
        enabled={audioEnabled}
        stopNonce={state.audioStopNonce}
        controlNonce={state.audioControlNonce}
        controlCommand={state.audioControlCommand}
        karaoke={originalSrc ? { rate, playSeconds: playMs / 1000, skipSeconds: playMs * skipRatio / 1000 } : undefined}
        testDuration={firstSpeedrunClip ?? (originalSrc ? 8 : speedrunDefault)}
      />
    </main>
  );
}
