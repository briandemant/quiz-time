"use client";

import { QuizGrid } from "@/components/quiz-grid";
import { ScoreBoard } from "@/components/score-board";
import { XylophoneClue } from "@/components/xylophone-clue";
import { useGameState } from "@/hooks/use-game-state";
import { XYLOPHONE_SONGS } from "@/lib/quiz-data";
import { getQuestionById } from "@/lib/selectors";
import { POINT_VALUES, type GameState, type Team } from "@/types/game";
import { useEffect, useState, type CSSProperties } from "react";

type AudienceScreenProps = {
  initialState: GameState;
};

/** Spreads flakes unevenly while keeping the server and browser markup identical. */
function snowVariation(seed: number) {
  const value = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return (Math.imul(value ^ (value >>> 16), 0x45d9f3b) >>> 0) / 0x100000000;
}

const snowflakes = Array.from({ length: 84 }, (_, index) => {
  const seed = index * 6 + 1;
  const duration = 8 + snowVariation(seed + 1) * 15;
  const size = 2 + snowVariation(seed + 2) * 4;
  return {
    left: `${snowVariation(seed) * 100}%`,
    animationDuration: `${duration}s`,
    animationDelay: `${-snowVariation(seed + 3) * duration}s`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: 0.2 + snowVariation(seed + 4) * 0.55,
    "--snow-drift": `${snowVariation(seed + 5) * 100 - 50}px`,
  } as CSSProperties;
});

/** Keeps the board and question reveal in sync with the host. */
export function AudienceScreen({ initialState }: AudienceScreenProps) {
  const { state } = useGameState(initialState);
  const activeQuestion = getQuestionById(state, state.activeQuestion?.questionId);
  const xylophoneSong = activeQuestion && XYLOPHONE_SONGS[activeQuestion.id];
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
  const overlayOrigin = {
    "--origin-x": `${overlayOriginX}%`,
    "--origin-y": `${overlayOriginY}%`,
  } as CSSProperties;

  return (
    <main className="mx-auto flex w-full max-w-[1690px] flex-1 flex-col gap-5 p-4 md:gap-6 md:p-8">
      {activeQuestion && (
        <div aria-hidden="true" className="audience-reveal-overlay audience-question-backdrop fixed inset-0 z-[110]" style={overlayOrigin} />
      )}
      <div aria-hidden="true" className="audience-snow pointer-events-none fixed inset-0 z-[115] overflow-hidden">
        {snowflakes.map((style, index) => <span key={index} style={style} />)}
      </div>
      <section className="panel p-4 text-center md:p-5">
        <p aria-hidden="true" className="mb-1 tracking-[0.4em] text-[var(--gold)]">✦ ❄ ✦</p>
        <h1 className="font-display text-4xl uppercase md:text-6xl">Julemusikquiz</h1>
      </section>

      <section className="relative">
        <QuizGrid state={state} />
      </section>

      {activeQuestion && (
        <div
          className="audience-reveal-overlay fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8"
          style={overlayOrigin}
        >
          <div className="audience-question-modal panel w-full max-w-4xl p-5 text-center text-[var(--ink)] md:p-10">
            <p className="font-display text-3xl uppercase md:text-6xl">Spiller nu</p>
            <p className="mt-3 pb-[10px] text-xl font-black md:text-4xl">
              {activeQuestion.categoryName} - {activeQuestion.points}
            </p>
            {activeQuestion.categoryId === "cat-3" && !state.activeQuestion?.isAnswerRevealed && (
              <div
                className="mt-2 text-xl font-black leading-relaxed md:text-3xl"
                dangerouslySetInnerHTML={{
                  __html: (activeQuestion.chronologySongs ?? [])
                    .map((song) => song.title)
                    .join("<br>"),
                }}
              />
            )}
            {state.activeQuestion?.isAnswerRevealed ? (
              <div
                className="mt-5 text-3xl font-black md:text-5xl"
                dangerouslySetInnerHTML={{ __html: activeQuestion.answer }}
              />
            ) : xylophoneSong ? (
              <XylophoneClue notes={xylophoneSong.notes} />
            ) : (
              <p className="mt-5 text-xl font-black md:text-3xl">
                {activeQuestion.prompt ?? "Hvilken sang er det?"}
              </p>
            )}
          </div>
        </div>
      )}

      <section>
        <ScoreBoard
          teams={state.teams}
          highlightedTeamId={highlightedTeamId}
          highlightPoints={highlightPoints}
        />
      </section>
    </main>
  );
}
