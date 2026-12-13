"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getClipLength } from "@/lib/audio";
import type { GameState, RevealDuration } from "@/types/game";

type KaraokeSettings = { rate: number; playSeconds: number; skipSeconds: number };

type AudioClipPlayerProps = {
  questionId?: string;
  src: string | undefined;
  originalSrc?: string;
  revealDuration: RevealDuration | undefined;
  answerRevealed?: boolean;
  hostPaused?: boolean;
  playbackNonce: number | undefined;
  enabled?: boolean;
  stopNonce?: number;
  controlNonce?: number;
  controlCommand?: GameState["audioControlCommand"];
  karaoke?: KaraokeSettings;
  testDuration?: RevealDuration;
};

/** Plays local clues and applies host commands without reloading on settings changes. */
export function AudioClipPlayer({
  questionId,
  src,
  originalSrc,
  revealDuration,
  answerRevealed,
  hostPaused,
  playbackNonce,
  enabled = true,
  stopNonce,
  controlNonce,
  controlCommand,
  karaoke,
  testDuration,
}: AudioClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number>(undefined);
  const playingClip = useRef(false);
  const clipLimit = useRef<number | null>(null);
  const [error, setError] = useState<string>();
  const previous = useRef({
    questionId,
    playbackNonce: undefined as number | undefined,
    stopNonce,
    controlNonce,
    answerRevealed,
  });

  /** Stops playback and cancels the clip cutoff and any pending jumps. */
  function stop() {
    window.clearInterval(timer.current);
    playingClip.current = false;
    audioRef.current?.pause();
  }

  /** Starts a track and counts only time spent playing toward the clip limit. */
  function start(file: string, duration: RevealDuration, settings?: KaraokeSettings) {
    const audio = audioRef.current;
    if (!audio) return;

    stop();
    setError(undefined);
    clipLimit.current = getClipLength(duration);
    if (audio.getAttribute("src") !== file) audio.src = file;
    else if (audio.error) audio.load();
    audio.currentTime = 0;
    audio.playbackRate = settings?.rate ?? 1;
    playingClip.current = true;
    play(audio);

    if (clipLimit.current === null && !settings) return;

    let listened = 0;
    let previousPosition = 0;
    let nextJump = settings?.playSeconds ?? Infinity;
    timer.current = window.setInterval(() => {
      if (audio.paused || audio.seeking) return;
      const position = audio.currentTime;
      listened += Math.max(0, position - previousPosition) / audio.playbackRate;
      previousPosition = position;
      if (clipLimit.current !== null && listened >= clipLimit.current) {
        stop();
        return;
      }
      if (settings && position >= nextJump) {
        const target = Math.min(position + settings.skipSeconds, audio.duration);
        audio.currentTime = target;
        previousPosition = target;
        nextJump = target + settings.playSeconds;
      }
    }, 25);
  }

  /** Reports rejected playback without treating a cancelled play as an error. */
  function play(audio: HTMLAudioElement) {
    void audio.play().catch((failure: DOMException) => {
      if (failure.name === "NotAllowedError") {
        setError("Browseren blokerede afspilning. Brug Test lyd, og prøv igen fra værten.");
      }
    });
  }

  // Local settings apply to the next play, rather than restarting the current track.
  const applyHostCommand = useEffectEvent(() => {
    const audio = audioRef.current;
    const last = previous.current;
    previous.current = { questionId, playbackNonce, stopNonce, controlNonce, answerRevealed };
    const questionChanged = questionId !== last.questionId;
    const justRevealed = answerRevealed && (questionChanged || !last.answerRevealed);
    const command = controlNonce !== last.controlNonce ? controlCommand : null;

    if (questionChanged || stopNonce !== last.stopNonce || !enabled) stop();
    if (questionChanged) {
      setError(undefined);
      if (audio && src && audio.getAttribute("src") !== src) audio.src = src;
      else if (audio?.currentTime) audio.currentTime = 0;
    }
    if (!audio || !src || !enabled) return;

    if (command === "original" && originalSrc) {
      start(originalSrc, "full");
    } else if (playbackNonce && (questionChanged || playbackNonce !== last.playbackNonce) && revealDuration) {
      start(src, justRevealed ? "full" : revealDuration, karaoke);
    } else if (justRevealed) {
      clipLimit.current = null;
      if (!audio.ended && audio.paused) {
        if (audio.currentTime === 0) {
          start(audio.getAttribute("src") === originalSrc ? originalSrc : src, "full");
        } else {
          playingClip.current = true;
          play(audio);
        }
      }
    }

    if (playingClip.current) {
      if (hostPaused) audio.pause();
      if (command === "resume") play(audio);
      if (command === "normal" && audio.getAttribute("src") === src) {
        window.clearInterval(timer.current);
        audio.playbackRate = 1;
        play(audio);
      }
    }
  });

  useEffect(() => {
    applyHostCommand();
  }, [enabled, questionId, src, stopNonce, controlNonce, playbackNonce, answerRevealed, hostPaused]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      window.clearInterval(timer.current);
      audio?.pause();
      playingClip.current = false;
      // A development effect remount can reapply the first play command.
      previous.current.playbackNonce = undefined;
    };
  }, []);

  return (
    <>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onEnded={stop}
        onError={(event) => {
          stop();
          const file = event.currentTarget.getAttribute("src")?.split("/").pop();
          if (file) setError(`Kan ikke afspille ${file}. Kontrollér lydfilen på serveren.`);
        }}
      />
      {src && testDuration && (
        <button
          type="button"
          className="quiz-button px-4 py-2"
          disabled={!enabled}
          onClick={() => start(src, testDuration, karaoke)}
        >
          Test lyd{karaoke && " (8 s)"}
        </button>
      )}
      {error && <p role="status">{error}</p>}
    </>
  );
}
