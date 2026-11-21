import type { Team } from "@/types/game";

type ScoreBoardProps = {
  teams: Team[];
  highlightedTeamId?: Team["id"];
  highlightPoints?: number;
};

export function ScoreBoard({
  teams,
  highlightedTeamId,
  highlightPoints,
}: ScoreBoardProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {teams.map((team) => {
        const isHighlighted = highlightedTeamId === team.id;

        return (
          <div
            key={team.id}
            className={`panel relative overflow-hidden p-4 md:p-5 ${isHighlighted ? "score-highlight" : ""}`}
            style={{ background: `color-mix(in oklab, ${team.color} 50%, var(--panel))` }}
          >
            {isHighlighted && (
              <>
                <div className="fireworks" aria-hidden="true">
                  <span className="firework firework-a" />
                  <span className="firework firework-b" />
                  <span className="firework firework-c" />
                </div>
                <p className="absolute right-3 top-2 text-sm font-black uppercase md:text-base">
                  +{highlightPoints ?? 0}
                </p>
              </>
            )}

            <p className="font-display text-xl uppercase md:text-2xl">{team.name}</p>
            <p className="mt-2 text-4xl font-extrabold md:text-5xl">{team.score}</p>
          </div>
        );
      })}
    </div>
  );
}
