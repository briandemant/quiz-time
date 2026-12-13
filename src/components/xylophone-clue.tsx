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

/** Shows each pipe-delimited bar as a group of toy xylophone keys. */
export function XylophoneClue({ notes }: { notes: string }) {
  const bars = notes.split("|").filter(Boolean);

  return (
    <div className="xylophone-clue" role="img" aria-label="To takter med farvede xylofontoner">
      {bars.map((bar, barIndex) => (
        <div className="xylophone-bar" key={barIndex}>
          {Array.from(bar, (note, noteIndex) => (
            <span
              key={noteIndex}
              className={note === "X" ? "xylophone-key xylophone-key-unplayable" : "xylophone-key"}
              style={{ backgroundColor: NOTE_COLORS[note] }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
