"use client";

import { useEffect, useRef } from "react";
import { getClipLength } from "@/lib/audio";
import type { RevealDuration } from "@/types/game";

type AudioClipPlayerProps = {
  src: string | undefined;
  revealDuration: RevealDuration | undefined;
  playbackNonce: number | undefined;
  enabled?: boolean;
  stopNonce?: number;
  controlNonce?: number;
  controlCommand?: "pause" | "resume" | null;
};

export function AudioClipPlayer({
  src,
  revealDuration,
  playbackNonce,
  enabled = true,
  stopNonce,
  controlNonce,
  controlCommand,
}: AudioClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.pause();
    audio.currentTime = 0;
  }, [stopNonce]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled || !controlCommand) {
      return;
    }

    if (controlCommand === "pause") {
      audio.pause();
      return;
    }

    if (controlCommand === "resume") {
      void audio.play();
    }
  }, [controlNonce, controlCommand, enabled]);

  useEffect(() => {
    const audio = audioRef.current;
    if (
      !enabled ||
      !audio ||
      !src ||
      !revealDuration ||
      playbackNonce === undefined ||
      playbackNonce <= 0
    ) {
      return;
    }

    const clipLength = getClipLength(revealDuration);
    audio.pause();
    audio.currentTime = 0;
    void audio.play();

    if (clipLength === null) {
      return;
    }

    const timeout = window.setTimeout(() => {
      audio.pause();
      audio.currentTime = 0;
    }, clipLength * 1000);

    return () => window.clearTimeout(timeout);
  }, [src, revealDuration, playbackNonce]);

  if (!src) {
    return null;
  }

  return <audio ref={audioRef} src={src} preload="metadata" />;
}
