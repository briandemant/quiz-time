"use client";

import { AudioClipPlayer } from "@/components/audio-clip-player";
import { QuizGrid } from "@/components/quiz-grid";
import { ScoreBoard } from "@/components/score-board";
import { useGameState } from "@/hooks/use-game-state";
import { getQuestionById } from "@/lib/selectors";
import { POINT_VALUES, type GameState, type Team } from "@/types/game";
import { useEffect, useState, type CSSProperties } from "react";

type AudienceScreenProps = {
  initialState: GameState;
};

export function AudienceScreen({ initialState }: AudienceScreenProps) {
  const { state } = useGameState(initialState);
  const activeQuestion = getQuestionById(state, state.activeQuestion?.questionId);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(interval);
  }, []);

  const isScoreCelebrationActive =
    state.latestScoreEvent !== null && now - state.latestScoreEvent.at < 2400;
  const highlightedTeamId: Team["id"] | undefined = isScoreCelebrationActive
    ? state.latestScoreEvent?.teamId
    : undefined;
  const highlightPoints = isScoreCelebrationActive ? state.latestScoreEvent?.points ?? 0 : 0;
  const categoryIndex = activeQuestion
    ? state.categories.findIndex((category) => category === activeQuestion.categoryName)
    : -1;
  const levelIndex = activeQuestion
    ? POINT_VALUES.findIndex((value) => value === activeQuestion.points)
    : -1;
  const overlayOriginX =
    categoryIndex >= 0 ? ((categoryIndex + 0.5) / state.categories.length) * 100 : 50;
  const totalGridRows = POINT_VALUES.length + 1;
  const activeGridRow = levelIndex >= 0 ? levelIndex + 1 : Math.floor(totalGridRows / 2);
  const overlayOriginY = ((activeGridRow + 0.5) / totalGridRows) * 100;

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 md:gap-6 md:p-8">
      <section className="panel p-4 text-center md:p-5">
        <h1 className="font-display text-4xl uppercase md:text-6xl">Musikquiz-aften</h1>
      </section>

      <section className="relative">
        <QuizGrid state={state} />

        {activeQuestion && (
          <div
            className="audience-reveal-overlay absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-2xl p-4 md:p-8"
            style={
              {
                "--origin-x": `${overlayOriginX}%`,
                "--origin-y": `${overlayOriginY}%`,
              } as CSSProperties
            }
          >
            <div className="audience-question-modal panel w-full max-w-4xl text-center text-[var(--ink)] p-5 md:p-10">
              <p className="font-display text-3xl uppercase md:text-6xl">Spiller nu</p>
              <p className="mt-3 text-xl font-black md:text-4xl">
                {activeQuestion.categoryName} - {activeQuestion.points}
              </p>
              <p className="mt-3 text-lg font-bold md:text-2xl">
                Klip: {state.activeQuestion?.revealDuration === "full" ? "Hele sangen" : `${state.activeQuestion?.revealDuration}s`}
              </p>
              {state.activeQuestion?.isAnswerRevealed ? (
                <p className="mt-5 text-3xl font-black md:text-5xl">Svar: {activeQuestion.answer}</p>
              ) : (
                <p className="mt-5 text-xl font-black md:text-3xl">Hvilken sang er det?</p>
              )}
            </div>
          </div>
        )}
      </section>

      <section>
        <ScoreBoard
          teams={state.teams}
          highlightedTeamId={highlightedTeamId}
          highlightPoints={highlightPoints}
        />
      </section>

      <AudioClipPlayer
        src={activeQuestion?.audioSrc}
        revealDuration={state.activeQuestion?.revealDuration}
        playbackNonce={state.activeQuestion?.playbackNonce}
      />
    </main>
  );
}
