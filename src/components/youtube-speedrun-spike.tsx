"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/types/game";

const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const BUFFERING = 3;
const PLAYBACK_RATES = [0.25, 0.5, 1, 1.5, 2];
const PLAY_MS = [200, 400, 800, 1000];
const SKIP_RATIOS = [1, 2, 3, 4];

type Player = {
  loadVideoById(clip: { videoId: string; startSeconds: number }): void;
  stopVideo(): void;
  pauseVideo(): void;
  playVideo(): void;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  destroy(): void;
};

type YouTubeWindow = Window & {
  onYouTubeIframeAPIReady?: () => void;
  YT?: {
    Player?: new (container: HTMLElement, options: {
      width: string;
      height: string;
      videoId: string;
      playerVars: { origin: string };
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onPlaybackRateChange: (event: { data: number }) => void;
        onError: (event: { data: number }) => void;
        onAutoplayBlocked: () => void;
      };
    }) => Player;
  };
};

type SpikeProps = {
  videoId: string;
  originalVideoId?: string;
  karaoke: boolean;
  duration: number | "full";
  testDuration: number | "full";
  playbackNonce: number | undefined;
  stopNonce: number;
  controlNonce: number;
  controlCommand: GameState["audioControlCommand"];
  enabled: boolean;
  allowManualPlay: boolean;
};

/** Plays the selected clip from host commands, with a local button for browser autoplay fallback. */
export function YouTubeSpeedrunSpike({ videoId, originalVideoId, karaoke, duration, testDuration, playbackNonce, stopNonce, controlNonce, controlCommand, enabled, allowManualPlay }: SpikeProps) {
  const container = useRef<HTMLDivElement>(null);
  const player = useRef<Player>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();
  const [selectedRate, setSelectedRate] = useState(1);
  const [selectedPlayMs, setSelectedPlayMs] = useState(1000);
  const [skipRatio, setSkipRatio] = useState(1);
  const playSeconds = karaoke ? selectedPlayMs / 1000 : 0;
  const skipSeconds = playSeconds * skipRatio;
  const [rate, setRate] = useState(1);
  const initialVideoId = useRef(videoId);
  const loadedVideoId = useRef<string>(undefined);
  const previous = useRef({ videoId, playbackNonce, stopNonce, controlNonce, enabled, allowManualPlay });
  const cutoff = useRef<number>(undefined);
  const skipTimer = useRef<number>(undefined);
  const request = useRef<{ duration: number | "full"; rate: number; play: number; skip: number }>(undefined);
  const canResume = useRef(false);

  useEffect(() => {
    const youtube = window as YouTubeWindow;
    const root = container.current;
    if (!root) return;
    let disposed = false;

    /** Mounts a visible player; YouTube replaces this temporary DOM node with its iframe. */
    function mountPlayer() {
      const PlayerConstructor = youtube.YT?.Player;
      if (!PlayerConstructor || !root || disposed || player.current) return;
      const mount = document.createElement("div");
      root.appendChild(mount);
      player.current = new PlayerConstructor(mount, {
        width: "100%",
        height: "270",
        videoId: initialVideoId.current,
        playerVars: { origin: window.location.origin },
        events: {
          onReady: () => { if (!disposed) setReady(true); },
          onStateChange: ({ data }) => {
            if (disposed) return;
            if (data === ENDED) {
              window.clearInterval(skipTimer.current);
              canResume.current = false;
            }
            if (data !== PLAYING) return;
            setError(undefined);
            const clip = request.current;
            const activePlayer = player.current;
            if (!clip || !activePlayer) return;
            request.current = undefined;
            if (clip.rate === 1 || activePlayer.getAvailablePlaybackRates().includes(clip.rate)) {
              activePlayer.setPlaybackRate(clip.rate);
            } else {
              activePlayer.setPlaybackRate(1);
              setError(`Denne video understøtter ikke ${clip.rate}×.`);
            }
            if (clip.play) {
              let nextJump = activePlayer.getCurrentTime() + clip.play;
              skipTimer.current = window.setInterval(() => {
                const position = activePlayer.getCurrentTime();
                if (activePlayer.getPlayerState() !== PLAYING || position < nextJump) return;
                const target = position + clip.skip;
                nextJump = target + clip.play;
                activePlayer.seekTo(target, true);
              }, 50);
            }
            if (clip.duration !== "full") {
              cutoff.current = window.setTimeout(() => {
                window.clearInterval(skipTimer.current);
                canResume.current = false;
                activePlayer.pauseVideo();
              }, clip.duration * 1000);
            }
          },
          onPlaybackRateChange: ({ data }) => { if (!disposed) setRate(data); },
          onError: ({ data }) => {
            if (disposed) return;
            window.clearTimeout(cutoff.current);
            window.clearInterval(skipTimer.current);
            request.current = undefined;
            canResume.current = false;
            setError(`YouTube-fejl (${data}).`);
          },
          onAutoplayBlocked: () => {
            if (disposed) return;
            request.current = undefined;
            canResume.current = false;
            setError("Browseren blokerede afspilning. Tryk på Afspil i YouTube-afspilleren, sæt på pause, og prøv igen fra værten.");
          },
        },
      });
    }

    if (youtube.YT?.Player) mountPlayer();
    else youtube.onYouTubeIframeAPIReady = mountPlayer;

    return () => {
      disposed = true;
      window.clearTimeout(cutoff.current);
      window.clearInterval(skipTimer.current);
      request.current = undefined;
      canResume.current = false;
      if (youtube.onYouTubeIframeAPIReady === mountPlayer) delete youtube.onYouTubeIframeAPIReady;
      player.current?.destroy();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const last = previous.current;
    previous.current = { videoId, playbackNonce, stopNonce, controlNonce, enabled, allowManualPlay };
    const videoChanged = videoId !== last.videoId;
    const playOriginal = controlNonce !== last.controlNonce && controlCommand === "original" ? originalVideoId : undefined;

    // Discard old plays when the question closes, sound is muted, or the host stops playback.
    if (stopNonce !== last.stopNonce || (last.enabled && !enabled)
      || (last.allowManualPlay && !allowManualPlay)
      || (last.playbackNonce !== undefined && playbackNonce === undefined)
      || (playbackNonce === 0 && last.playbackNonce !== 0)) {
      window.clearTimeout(cutoff.current);
      window.clearInterval(skipTimer.current);
      request.current = undefined;
      canResume.current = false;
      loadedVideoId.current = undefined;
      player.current?.stopVideo();
      if (!playOriginal) return;
    }

    if (enabled && (playOriginal || (playbackNonce && (videoChanged || playbackNonce !== last.playbackNonce)))) {
      const nextVideoId = playOriginal || videoId;
      window.clearTimeout(cutoff.current);
      window.clearInterval(skipTimer.current);
      request.current = playOriginal
        ? { duration: "full", rate: 1, play: 0, skip: 0 }
        : { duration, rate: karaoke ? selectedRate : 1, play: playSeconds, skip: skipSeconds };
      canResume.current = true;
      loadedVideoId.current = nextVideoId;
      player.current?.loadVideoById({
        videoId: nextVideoId,
        startSeconds: 0,
      });
    } else if (enabled && karaoke && controlNonce !== last.controlNonce) {
      const activePlayer = player.current;
      if (controlCommand === "normal" && activePlayer) {
        const playerState = activePlayer.getPlayerState();
        if (loadedVideoId.current !== videoId || ![PLAYING, PAUSED, BUFFERING].includes(playerState)) return;
        // Leave the playback position alone when clearing the Broken Karaoke effects.
        window.clearTimeout(cutoff.current);
        window.clearInterval(skipTimer.current);
        request.current = undefined;
        canResume.current = true;
        activePlayer.setPlaybackRate(1);
        activePlayer.playVideo();
      } else if (canResume.current) {
        if (controlCommand === "pause") activePlayer?.pauseVideo();
        if (controlCommand === "resume") activePlayer?.playVideo();
      }
    }
  }, [allowManualPlay, controlCommand, controlNonce, duration, enabled, karaoke, originalVideoId, playbackNonce, playSeconds, ready, selectedRate, skipSeconds, stopNonce, videoId]);

  return (
    <section className="panel w-full space-y-3 p-4">
      <Script src="https://www.youtube.com/iframe_api" onError={() => setError("Kunne ikke indlæse YouTube.")} />
      <h2 className="text-lg font-bold">YouTube-test</h2>
      <div ref={container} />
      <fieldset className="flex flex-wrap justify-center gap-2">
        <legend className="font-bold">Broken Karaoke</legend>
        <label className="flex items-center gap-2">
          Hastighed
          <select className="quiz-button px-3 py-2" value={selectedRate} onChange={(event) => setSelectedRate(Number(event.target.value))}>
            {PLAYBACK_RATES.map((option) => <option key={option} value={option}>{option.toFixed(option === 0.25 ? 2 : 1)}×</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Afspil (videotid)
          <select className="quiz-button px-3 py-2" value={selectedPlayMs} onChange={(event) => setSelectedPlayMs(Number(event.target.value))}>
            {PLAY_MS.map((option) => <option key={option} value={option}>{option === 1000 ? "1 s" : `${option} ms`}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Spring over
          <select className="quiz-button px-3 py-2" value={skipRatio} onChange={(event) => setSkipRatio(Number(event.target.value))}>
            {SKIP_RATIOS.map((option) => <option key={option} value={option}>{option}×</option>)}
          </select>
        </label>
      </fieldset>
      <p>Næste karaokeafspilning: {selectedPlayMs} ms afspil / {selectedPlayMs * skipRatio} ms spring over · Faktisk hastighed: {rate}×</p>
      <button
        type="button"
        className="quiz-button px-4 py-2"
        disabled={!ready || !allowManualPlay || !enabled}
        onClick={() => {
          setError(undefined);
          window.clearTimeout(cutoff.current);
          window.clearInterval(skipTimer.current);
          request.current = { duration: karaoke ? 8 : testDuration, rate: karaoke ? selectedRate : 1, play: playSeconds, skip: skipSeconds };
          canResume.current = true;
          loadedVideoId.current = videoId;
          player.current?.loadVideoById({
            videoId,
            startSeconds: 0,
          });
        }}
      >
        Test YouTube-afspilning{karaoke && " (8 s)"}
      </button>
      {error ? <p role="status">{error}</p> : !ready && <p role="status">Indlæser YouTube…</p>}
    </section>
  );
}
