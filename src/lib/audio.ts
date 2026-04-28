import type { RevealDuration } from "@/types/game";

export function getClipLength(duration: RevealDuration): number | null {
  if (duration === "full") {
    return null;
  }

  return duration;
}
