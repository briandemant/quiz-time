const NOTE_COLORS: Record<string, string> = {
  c: "#C81018",
  d: "#E86200",
  e: "#F5C800",
  f: "#5EA00D",
  g: "#006AA6",
  a: "#5EB4D1",
  b: "#6E237E",
  C: "#BC8EC5",
  X: "#000000",
};

const NOTE_FREQUENCIES: Partial<Record<string, number>> = {
  c: 261.63, d: 293.66, e: 329.63, f: 349.23,
  g: 392, a: 440, b: 493.88, C: 523.25,
};

let audioContext: AudioContext | undefined;

/** Plays a short test tone at the key's pitch using the browser's audio output. */
async function playNote(note: string) {
  const frequency = NOTE_FREQUENCIES[note];
  if (!frequency || typeof AudioContext === "undefined") return;

  const context = audioContext ??= new AudioContext();
  if (context.state === "suspended") await context.resume();
  const now = context.currentTime;
  const tone = context.createOscillator();
  const gain = context.createGain();
  tone.type = "triangle";
  tone.frequency.value = frequency;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  tone.connect(gain).connect(context.destination);
  tone.onended = () => gain.disconnect();
  tone.start(now);
  tone.stop(now + 0.28);
}

/** Shows each pipe-delimited bar as a group of playable toy xylophone keys. */
export function XylophoneClue({ notes }: { notes: string }) {
  const bars = notes.split("|").filter(Boolean);

  return (
    <div className="xylophone-clue" role="group" aria-label="To takter med farvede xylofontoner">
      {bars.map((bar, barIndex) => (
        <div className="xylophone-bar" key={barIndex}>
          {Array.from(bar, (note, noteIndex) => (
            <button
              key={noteIndex}
              type="button"
              disabled={!NOTE_FREQUENCIES[note]}
              aria-label={NOTE_FREQUENCIES[note]
                ? `Afspil tone ${noteIndex + 1} i takt ${barIndex + 1}`
                : `Tone ${noteIndex + 1} i takt ${barIndex + 1} kan ikke spilles`}
              onClick={() => void playNote(note).catch(console.error)}
              className={note === "X" ? "xylophone-key xylophone-key-unplayable" : "xylophone-key"}
              style={{ backgroundColor: NOTE_COLORS[note] }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
