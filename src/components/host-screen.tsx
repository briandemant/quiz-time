"use client";

import { useState } from "react";
import { AudioClipPlayer } from "@/components/audio-clip-player";
import { QuizGrid } from "@/components/quiz-grid";
import { useGameState } from "@/hooks/use-game-state";
import { getQuestionById } from "@/lib/selectors";
import { REVEAL_DURATIONS, type GameState, type Team } from "@/types/game";

type HostScreenProps = {
  initialState: GameState;
};

function TeamControl({
  team,
  onRename,
  onAdjust,
}: {
  team: Team;
  onRename: (name: string) => void;
  onAdjust: (delta: number) => void;
}) {
  const [nameInput, setNameInput] = useState(team.name);

  return (
    <div
      className="panel p-4"
      style={{ background: `color-mix(in oklab, ${team.color} 25%, white)` }}
    >
      <label className="text-sm font-bold uppercase">Holdnavn</label>
      <div className="mt-2 flex gap-2">
        <input
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
          className="w-full rounded-lg border-2 border-[var(--ink)] bg-white px-3 py-2 font-semibold"
        />
        <button
          type="button"
          className="quiz-button px-3 py-2"
          onClick={() => onRename(nameInput)}
        >
          Gem
        </button>
      </div>
      <p className="mt-3 text-3xl font-black">{team.score}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="quiz-button flex-1 py-2" onClick={() => onAdjust(100)}>
          +100
        </button>
        <button type="button" className="quiz-button flex-1 py-2" onClick={() => onAdjust(-100)}>
          -100
        </button>
      </div>
    </div>
  );
}

export function HostScreen({ initialState }: HostScreenProps) {
  const { state, isSaving, sendAction } = useGameState(initialState);
  const activeQuestion = getQuestionById(state, state.activeQuestion?.questionId);

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 md:gap-6 md:p-6">
      <section className="panel p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl uppercase md:text-5xl">Vaertskontrol</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold uppercase">{isSaving ? "Gemmer..." : "Synkroniseret"}</span>
            <button
              type="button"
              className="quiz-button bg-[var(--danger)] px-4 py-2"
              onClick={() => sendAction({ type: "reset-game" })}
            >
              Nulstil spil
            </button>
          </div>
        </div>
      </section>

      <section>
        <QuizGrid
          state={state}
          onPickQuestion={(questionId) => sendAction({ type: "select-question", questionId })}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="panel p-4 md:p-5">
          <h2 className="font-display text-2xl uppercase md:text-3xl">Rundekontrol</h2>
          {activeQuestion ? (
            <>
              <p className="mt-2 text-lg font-bold md:text-xl">
                {activeQuestion.categoryName} - {activeQuestion.points}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {REVEAL_DURATIONS.map((duration) => (
                  <button
                    key={duration}
                    type="button"
                    className="quiz-button px-4 py-2"
                    onClick={() =>
                      sendAction({
                        type: "set-reveal-duration",
                        revealDuration: duration,
                      })
                    }
                  >
                    Afspil {duration}s
                  </button>
                ))}
                <button
                  type="button"
                  className="quiz-button bg-[var(--teal)] px-4 py-2"
                  onClick={() =>
                    sendAction({
                      type: "set-reveal-duration",
                      revealDuration: "full",
                    })
                  }
                >
                  Afspil hele
                </button>
                <button
                  type="button"
                  className="quiz-button bg-[var(--pink)] px-4 py-2"
                  onClick={() => sendAction({ type: "reveal-answer" })}
                >
                  Vis svar
                </button>
                <button
                  type="button"
                  className="quiz-button bg-white px-4 py-2"
                  onClick={() => sendAction({ type: "cancel-question" })}
                >
                  Annuller
                </button>
                {state.teams.map((team) => (
                  <button
                    key={`winner-${team.id}`}
                    type="button"
                    className="quiz-button px-4 py-2"
                    style={{ background: `color-mix(in oklab, ${team.color} 65%, white)` }}
                    onClick={() =>
                      sendAction({
                        type: "award-question",
                        teamId: team.id,
                      })
                    }
                  >
                    Winner: {team.name}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-base font-semibold">
                Aktivt klip: {state.activeQuestion?.revealDuration === "full" ? "Hele sangen" : `${state.activeQuestion?.revealDuration}s`}
              </p>
              {state.activeQuestion?.isAnswerRevealed && (
                <p className="mt-2 text-lg font-black">Svar: {activeQuestion.answer}</p>
              )}
            </>
          ) : (
            <p className="mt-2 text-lg font-semibold">Vaelg en rute for at starte en runde.</p>
          )}
        </div>

        <div className="grid gap-4">
          {state.teams.map((team) => (
            <TeamControl
              key={team.id}
              team={team}
              onRename={(name) =>
                sendAction({ type: "rename-team", teamId: team.id, name })
              }
              onAdjust={(delta) =>
                sendAction({ type: "adjust-score", teamId: team.id, delta })
              }
            />
          ))}
        </div>
      </section>

      <AudioClipPlayer
        src={activeQuestion?.audioSrc}
        revealDuration={state.activeQuestion?.revealDuration}
        playbackNonce={state.activeQuestion?.playbackNonce}
      />
    </main>
  );
}
