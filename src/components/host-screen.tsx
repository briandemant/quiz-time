"use client";

import { useEffect, useState } from "react";
import { QuizGrid } from "@/components/quiz-grid";
import { useGameState } from "@/hooks/use-game-state";
import { formatRevealDuration } from "@/lib/audio";
import { getSpeedrunClipDurationsForPoints } from "@/lib/quiz-data";
import { getQuestionById } from "@/lib/selectors";
import { type GameState, type Team } from "@/types/game";

type HostScreenProps = {
  initialState: GameState;
};

const TRANSMOGRIF_100_CLUE = [
  "Du må hellere passe på (Pas på), du må hellere lade være med at græde (Woohoo)",
  "Du må hellere lade være med at surmule, jeg skal fortælle dig hvorfor",
  "",
  "Julemanden kommer til byen",
  "Julemanden kommer til byen",
  "Julemanden kommer til byen",
].join("\n");

const TRANSMOGRIF_CLUES: Partial<Record<string, string>> = {
  "cat-4-100": TRANSMOGRIF_100_CLUE,
  "cat-4-200": [
    "Look, there’s the new Santa Claus.\nI wonder if he’s brought any Christmas pastries.\nHe waves to us from his reindeer sleigh\nAs he flies away.",
    "Jesus is born on the second floor\nAt the Magasin du Nord department store.\nHe laughs when you press a foot pedal\nAnd says hello to his mother.",
    "It’s Christmas, and the tree lights up again.\nIt’s Christmas in town and country.\nAnd God’s little angels put on their festive clothes\nIn the blue heavens.\nIt’s Christmas, and the tree lights up again.\nIt’s Christmas in town and country.\nAnd God’s little angels put on their festive clothes\nAnd sing high in the sky.",
  ].join("\n\n"),
  "cat-4-300": [
    "We’re the generation that won’t make each other any promises.\nWe say we believe in love, but we still won’t reach for it.\nWe’ve been beating around the bush for far too long,\nFar too long now, uh-uh.",
    "I know I said I wasn’t ready.",
    "But there’s something about December\nThat somehow reminds me what really matters.\nI’m just young and naïve, but you get older and start to understand.\nTime goes by, hearts beat.\nIt’s as if, in December…",
  ].join("\n\n"),
  "cat-4-400": [
    "It happened one November, way back when,\nThat the first shopping catalogues got the cosy season going.",
    "It’s Christmas, it’s cool; this is when we have the best time.\nIt’s the Christmas ball in Elf Land, a party for the whole family.\nWith a merry twinkle in their eyes, people pull on their winter clothes\nFor the annual mass migration up and down the street.",
    "People shop and wrap gifts; things get bought and sold.\nSlushy snow, runny noses; it’s bloody freezing.\nIt’s winter; you’d expect a bit of cold and snow.\nBut of course that sort of thing catches the Danish railways by surprise.",
    "“No trouble at all,” they swore. They were absolutely sure.\nBut at the first hint of frost on the tracks, the whole thing grinds to a halt.\nPeople fidget, swear, and check their watches,\nAnd take kicks at poor, limping pigeons.",
    "There’s nothing you can do, and the grumpy bus drivers\nMake it hard to keep up the Christmas cheer.\n“Move the hell back!” the bastard yells hoarsely.\nBut it’s Christmas, it’s cool; this is when we have the best time.",
  ].join("\n\n"),
  "cat-4-500": [
    "Four stockings with no feet,\na tomato as red as blood,\nand an old carrot\nyou can get for a dime.",
    "Pirate Olsen’s black cat,\na little packet of cotton wool,\nand the secret treasure\nyou can get for a dime.",
    "A pair of blue mittens,\na steak with pepper on it,\nand a piece and a half of ladies’ chewing tobacco\nyou can get for a dime.",
    "Break a leg, with a chest and some lard,\nseven potatoes in a sack,\nand an inkwell without ink\nyou can get for a dime.",
  ].join("\n\n"),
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
      style={{ background: `color-mix(in oklab, ${team.color} 50%, var(--panel))` }}
    >
      <label className="text-sm font-bold uppercase">Holdnavn</label>
      <div className="mt-2 flex gap-2">
        <input
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
          className="w-full rounded-lg border-2 border-[var(--border)] bg-[var(--bg-base)] px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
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

/** Renders the host controls and registers the Escape shortcut while a question is open. */
export function HostScreen({ initialState }: HostScreenProps) {
  const { state, isSaving, sendAction } = useGameState(initialState);
  const activeQuestion = getQuestionById(state, state.activeQuestion?.questionId);
  const clue = activeQuestion ? TRANSMOGRIF_CLUES[activeQuestion.id] : undefined;
  const hasActiveQuestion = Boolean(activeQuestion);
  const karaoke = activeQuestion?.categoryId === "cat-2";
  const audioStarted = state.activeQuestion?.audioStarted ?? Boolean(state.activeQuestion?.playbackNonce);

  useEffect(() => {
    if (!hasActiveQuestion || isSaving) return;

    /** Uses the same cancel action as Annuller, which saves the change to the shared game. */
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.isComposing) return;
      event.preventDefault();
      void sendAction({ type: "cancel-question" });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasActiveQuestion, isSaving, sendAction]);

  return (
    <main className="mx-auto flex w-full max-w-[1690px] flex-1 flex-col gap-5 p-4 md:gap-6 md:p-6">
      <section className="panel p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl uppercase md:text-5xl">Værtskontrol</h1>
          <div className="flex items-center gap-2">
            <a
              href="/sound"
              target="_blank"
              rel="noopener noreferrer"
              className="quiz-button px-4 py-2"
            >
              Sound
            </a>
            <button
              type="button"
              className="quiz-button bg-[var(--danger)] px-4 py-2"
              onClick={() => sendAction({ type: "stop-audio" })}
            >
              NODSTOP LYD
            </button>
            <span className="text-sm font-semibold uppercase">{isSaving ? "Gemmer..." : "Synkroniseret"}</span>
            <button
              type="button"
              className="quiz-button bg-[var(--bronze)] px-4 py-2"
              onClick={() => {
                const confirmed = window.confirm(
                  "Er du sikker på, at du vil nulstille spillet?",
                );

                if (!confirmed) {
                  return;
                }

                void sendAction({ type: "reset-game" });
              }}
            >
              Nulstil spil
            </button>
          </div>
        </div>
      </section>

      <section className="relative">
        <QuizGrid
          state={state}
          onPickQuestion={(questionId) => sendAction({ type: "select-question", questionId })}
        />

        {activeQuestion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-[color:color-mix(in_oklab,var(--shadow)_72%,transparent)] p-4 backdrop-blur-[2px] md:p-6">
            <div className="panel w-full max-w-4xl p-5 text-center md:p-8">
              <p className="font-display text-3xl uppercase md:text-5xl">Fasit</p>
              <div
                className="mt-4 text-2xl font-black md:text-4xl"
                dangerouslySetInnerHTML={{ __html: activeQuestion.answer }}
              />
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="panel p-4 md:p-5">
          <h2 className="font-display text-2xl uppercase md:text-3xl">Rundekontrol</h2>
          {activeQuestion ? (
            <>
              <p className="mt-2 text-lg font-bold md:text-xl">
                {activeQuestion.categoryName} - {activeQuestion.points}
              </p>
              {clue && (
                <div className="mt-4">
                  <p className="font-bold">Ledetråd til værten</p>
                  <p className="mt-1 whitespace-pre-line">{clue}</p>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {activeQuestion.categoryId === "cat-1" && (
                  <>
                    {getSpeedrunClipDurationsForPoints(activeQuestion.points).map((duration) => (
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
                        Afspil {formatRevealDuration(duration)}
                      </button>
                    ))}
                  </>
                )}

                {karaoke && (
                  <button
                    type="button"
                    className="quiz-button bg-[var(--teal)] px-4 py-2"
                    disabled={isSaving}
                    onClick={() => sendAction(audioStarted
                      ? { type: state.isAudioPaused ? "resume-audio" : "pause-audio" }
                      : { type: "set-reveal-duration", revealDuration: "full" })}
                  >
                    {!audioStarted ? "Play" : state.isAudioPaused ? "Genoptag" : "Pause"}
                  </button>
                )}

                {karaoke && (
                  <button
                    type="button"
                    className="quiz-button bg-[var(--teal)] px-4 py-2"
                    onClick={() => sendAction({ type: "play-audio-normally" })}
                  >
                    Afspil normalt
                  </button>
                )}
                {karaoke && (
                  <button
                    type="button"
                    className="quiz-button bg-[var(--teal)] px-4 py-2"
                    onClick={() => sendAction({ type: "play-original-audio" })}
                  >
                    Afspil original
                  </button>
                )}
                {activeQuestion.audioSrc && !karaoke && (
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
                    Afspil for evigt
                  </button>
                )}
                <button
                  type="button"
                  className="quiz-button bg-[var(--evergreen)] px-4 py-2"
                  onClick={() => sendAction({ type: "reveal-answer" })}
                >
                  Vis svar
                </button>
                <button
                  type="button"
                  className="quiz-button bg-[var(--panel)] px-4 py-2"
                  aria-keyshortcuts="Escape"
                  onClick={() => sendAction({ type: "cancel-question" })}
                >
                  Annuller (Esc)
                </button>
                <button
                  type="button"
                  className="quiz-button bg-[var(--bronze)] px-4 py-2"
                  onClick={() => sendAction({ type: "close-question" })}
                >
                  Fail (0 point)
                </button>
                {state.teams.map((team) => (
                  <button
                    key={`winner-${team.id}`}
                    type="button"
                    className="quiz-button px-4 py-2"
                    style={{ background: `color-mix(in oklab, ${team.color} 70%, var(--panel))` }}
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
              {activeQuestion.audioSrc && (
                <p className="mt-4 text-base font-semibold">
                  Aktivt klip: {formatRevealDuration(state.activeQuestion?.revealDuration)}
                </p>
              )}
              {state.activeQuestion?.isAnswerRevealed && (
                <div
                  className="mt-2 text-lg font-black"
                  dangerouslySetInnerHTML={{ __html: activeQuestion.answer }}
                />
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

    </main>
  );
}
