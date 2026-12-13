"use client";

import { useState } from "react";
import { AudioClipPlayer } from "@/components/audio-clip-player";
import { YouTubeSpeedrunSpike } from "@/components/youtube-speedrun-spike";
import { useGameState } from "@/hooks/use-game-state";
import { formatRevealDuration } from "@/lib/audio";
import { getDefaultRevealDurationForQuestion, KARAOKE_ORIGINAL_VIDEOS, KARAOKE_YOUTUBE_VIDEOS } from "@/lib/quiz-data";
import { getQuestionById } from "@/lib/selectors";
import type { GameState } from "@/types/game";

type SoundScreenProps = {
  initialState: GameState;
};

const LAST_CHRISTMAS_VIDEO_ID = "E8gmARGvPlI";
const YOUTUBE_VIDEOS: Partial<Record<string, string>> = {
  "cat-1-100": LAST_CHRISTMAS_VIDEO_ID,
  "cat-1-200": "yXQViqx6GMY",
  "cat-1-300": "InirRv-mJOs",
  "cat-1-400": "dlfo7DnTE2Y",
  "cat-1-500": "5w9Vv_US_xE",
  ...KARAOKE_YOUTUBE_VIDEOS,
};

/** Routes the mapped questions to YouTube instead of their old MP3s. */
export function SoundScreen({ initialState }: SoundScreenProps) {
  const { state } = useGameState(initialState);
  const round = state.activeQuestion;
  const activeQuestion = getQuestionById(state, round?.questionId);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [youtubeMuted, setYouTubeMuted] = useState(false);
  const youtubeVideoId = round && YOUTUBE_VIDEOS[round.questionId];
  const youtubeRound = youtubeVideoId ? round : null;
  const speedrunDefault = getDefaultRevealDurationForQuestion("cat-1", 100);
  const spikeDuration = youtubeRound?.revealDuration ?? speedrunDefault;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-6 text-center md:p-10">
      <section className="panel w-full p-6 md:p-8">
        <h1 className="font-display text-4xl uppercase md:text-6xl">Lydafspiller</h1>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            className="quiz-button px-4 py-2"
            onClick={() => {
              setAudioEnabled(true);
              setYouTubeMuted(false);
            }}
          >
            Aktiver lyd
          </button>
          <button
            type="button"
            className="quiz-button bg-[var(--panel)] px-4 py-2"
            onClick={() => {
              setAudioEnabled(false);
              setYouTubeMuted(true);
            }}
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

      <YouTubeSpeedrunSpike
        videoId={youtubeVideoId ?? LAST_CHRISTMAS_VIDEO_ID}
        originalVideoId={youtubeRound ? KARAOKE_ORIGINAL_VIDEOS[youtubeRound.questionId] : undefined}
        karaoke={Boolean(youtubeRound && activeQuestion?.categoryId === "cat-2")}
        duration={spikeDuration}
        testDuration={speedrunDefault}
        playbackNonce={youtubeRound?.playbackNonce}
        stopNonce={state.audioStopNonce}
        controlNonce={state.audioControlNonce}
        controlCommand={state.audioControlCommand}
        enabled={!youtubeMuted}
        allowManualPlay={!round || Boolean(youtubeRound)}
      />

      <AudioClipPlayer
        src={youtubeRound ? undefined : activeQuestion?.audioSrc}
        revealDuration={state.activeQuestion?.revealDuration}
        playbackNonce={state.activeQuestion?.playbackNonce}
        enabled={audioEnabled}
        stopNonce={state.audioStopNonce}
        controlNonce={state.audioControlNonce}
        controlCommand={state.audioControlCommand === "pause" || state.audioControlCommand === "resume" ? state.audioControlCommand : null}
      />
    </main>
  );
}
