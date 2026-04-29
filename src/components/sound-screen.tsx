"use client";

import { useState } from "react";
import { AudioClipPlayer } from "@/components/audio-clip-player";
import { useGameState } from "@/hooks/use-game-state";
import { formatRevealDuration } from "@/lib/audio";
import { getQuestionById } from "@/lib/selectors";
import type { GameState } from "@/types/game";

type SoundScreenProps = {
  initialState: GameState;
};

export function SoundScreen({ initialState }: SoundScreenProps) {
  const { state } = useGameState(initialState);
  const activeQuestion = getQuestionById(state, state.activeQuestion?.questionId);
  const [audioEnabled, setAudioEnabled] = useState(false);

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
            className="quiz-button bg-white px-4 py-2"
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
            <p className="text-base font-semibold md:text-lg">
              Aktiv kliplaengde: {formatRevealDuration(state.activeQuestion?.revealDuration)}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-lg font-semibold md:text-2xl">
            Venter pa at vaerten vaelger et spoergsmaal
          </p>
        )}
      </section>

      <AudioClipPlayer
        src={activeQuestion?.audioSrc}
        revealDuration={state.activeQuestion?.revealDuration}
        playbackNonce={state.activeQuestion?.playbackNonce}
        enabled={audioEnabled}
        stopNonce={state.audioStopNonce}
        controlNonce={state.audioControlNonce}
        controlCommand={state.audioControlCommand}
      />
    </main>
  );
}
