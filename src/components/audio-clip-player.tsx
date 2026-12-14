"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getClipLength, getSpeedrunClipSrc } from "@/lib/audio";
import type { GameState, RevealDuration } from "@/types/game";

type KaraokeSettings = { rate: number; playSeconds: number; skipSeconds: number };

const SELECTION_CUES = [
  "/audio/christmas-reveal.mp3",
  "/audio/happy-bells-notification.mp3",
  "/audio/magic-festive-melody.mp3",
  "/audio/magic-wand-sparkle.mp3",
  "/audio/relaxing-bell-chime.mp3",
];

type AudioClipPlayerProps = {
  questionId?: string;
  selectionId?: string;
  src: string | undefined;
  originalSrc?: string;
  firstSpeedrunClip?: number;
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
  selectionId,
  src,
  originalSrc,
  firstSpeedrunClip,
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
  const selectionCuesRef = useRef<HTMLDivElement | null>(null);
  const lastCueIndex = useRef(-1);
  const preloadedSrc = questionId && firstSpeedrunClip !== undefined
    ? getSpeedrunClipSrc(questionId, firstSpeedrunClip)
    : src;
  const timer = useRef<number>(undefined);
  const playingClip = useRef(false);
  const [error, setError] = useState<string>();
  const previous = useRef({
    questionId,
    selectionId,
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
    selectionCuesRef.current?.querySelectorAll("audio").forEach((cue) => cue.pause());
  }

  /** Starts a track and counts only time spent playing toward the clip limit. */
  function start(file: string, duration: RevealDuration, settings?: KaraokeSettings, offset = 0) {
    const audio = audioRef.current;
    if (!audio) return;

    stop();
    setError(undefined);
    const clipLimit = getClipLength(duration);
    if (audio.getAttribute("src") !== file) audio.src = file;
    else if (audio.error) audio.load();
    audio.currentTime = offset;
    audio.playbackRate = settings?.rate ?? 1;
    playingClip.current = true;
    play(audio);

    if (clipLimit === null && !settings) return;

    let listened = 0;
    let previousPosition = 0;
    let nextJump = settings?.playSeconds ?? Infinity;
    timer.current = window.setInterval(() => {
      if (audio.paused || audio.seeking) return;
      const position = audio.currentTime;
      listened += Math.max(0, position - previousPosition) / audio.playbackRate;
      previousPosition = position;
      if (clipLimit !== null && listened >= clipLimit) {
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

  /** Uses a file that ends on its own for each timed Speedrun play. */
  function startClue(file: string, duration: RevealDuration) {
    if (questionId && firstSpeedrunClip !== undefined && typeof duration === "number") {
      start(getSpeedrunClipSrc(questionId, duration), "full");
    } else {
      start(file, duration, karaoke);
    }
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
    previous.current = { questionId, selectionId, playbackNonce, stopNonce, controlNonce, answerRevealed };
    const questionChanged = questionId !== last.questionId;
    const selectionChanged = selectionId !== last.selectionId;
    const justRevealed = answerRevealed && (questionChanged || selectionChanged || !last.answerRevealed);
    const command = controlNonce !== last.controlNonce ? controlCommand : null;

    const stoppedByHost = stopNonce !== last.stopNonce;
    if (questionChanged || selectionChanged || stoppedByHost || !enabled) stop();
    if (questionChanged || selectionChanged) {
      setError(undefined);
      if (audio && preloadedSrc && audio.getAttribute("src") !== preloadedSrc) audio.src = preloadedSrc;
      else if (audio?.currentTime) audio.currentTime = 0;
    }
    if (enabled && selectionId && selectionChanged && !stoppedByHost && !playbackNonce && !answerRevealed && !command) {
      const cues = selectionCuesRef.current?.querySelectorAll("audio");
      if (cues?.length) {
        const previousIndex = lastCueIndex.current;
        const excludePrevious = cues.length > 1 && previousIndex >= 0;
        const draw = Math.floor(Math.random() * (cues.length - Number(excludePrevious)));
        const index = excludePrevious && draw >= previousIndex ? draw + 1 : draw;
        const cue = cues[index];
        lastCueIndex.current = index;
        cue.currentTime = 0;
        play(cue);
      }
    }
    if (!audio || !src || !enabled) return;

    const currentFile = audio.getAttribute("src");
    const onSpeedrunClip = firstSpeedrunClip !== undefined && currentFile !== src;
    if (command === "original" && originalSrc) {
      start(originalSrc, "full");
    } else if (justRevealed || command === "normal") {
      window.clearInterval(timer.current);
      audio.playbackRate = 1;
      if (audio.ended && justRevealed && !onSpeedrunClip) return;
      const file = justRevealed && currentFile === originalSrc ? originalSrc : src;
      if (audio.error || audio.ended || currentFile !== file) {
        const offset = justRevealed && onSpeedrunClip ? audio.currentTime : 0;
        start(file, "full", undefined, offset);
      } else {
        playingClip.current = true;
        if (audio.paused && !hostPaused) play(audio);
      }
    } else if (playbackNonce && (questionChanged || selectionChanged || playbackNonce !== last.playbackNonce) && revealDuration) {
      startClue(src, revealDuration);
    }

    if (playingClip.current) {
      if (hostPaused) audio.pause();
      if (command === "resume") play(audio);
    }
  });

  useEffect(() => {
    applyHostCommand();
  }, [enabled, questionId, selectionId, preloadedSrc, src, stopNonce, controlNonce, playbackNonce, answerRevealed, hostPaused]);

  useEffect(() => {
    const audio = audioRef.current;
    const selectionCues = selectionCuesRef.current?.querySelectorAll("audio");
    return () => {
      window.clearInterval(timer.current);
      audio?.pause();
      selectionCues?.forEach((cue) => cue.pause());
      playingClip.current = false;
      // A development effect remount can reapply the first play command.
      previous.current.playbackNonce = undefined;
    };
  }, []);

  return (
    <>
      <div ref={selectionCuesRef} hidden>
        {SELECTION_CUES.map((cue) => <audio key={cue} src={cue} preload="auto" />)}
      </div>
      <audio
        ref={audioRef}
        src={preloadedSrc}
        preload={firstSpeedrunClip === undefined ? "metadata" : "auto"}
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
          onClick={() => startClue(src, testDuration)}
        >
          Test lyd{karaoke && " (8 s)"}
        </button>
      )}
      {error && <p role="status">{error}</p>}
    </>
  );
}
