import type { RevealDuration } from "@/types/game";

export function getSpeedrunClipSrc(questionId: string, seconds: number): string {
  return `/api/audio/${questionId}-clip-${Math.round(seconds * 1000)}.wav`;
}

export function getClipLength(duration: RevealDuration): number | null {
  if (duration === "full") {
    return null;
  }

  return duration;
}

export function formatRevealDuration(duration: RevealDuration | undefined): string {
  if (!duration) {
    return "-";
  }

  if (duration === "full") {
    return "For evigt";
  }

  if (duration < 1) {
    return `${Math.round(duration * 1000)}ms`;
  }

  if (duration === 1) {
    return "1s";
  }

  return `${duration}s`;
}
