import { POINT_VALUES, type GameState } from "@/types/game";
import { getQuestionForCell } from "@/lib/selectors";

type QuizGridProps = {
  state: GameState;
  onPickQuestion?: (questionId: string) => void;
};

export function QuizGrid({ state, onPickQuestion }: QuizGridProps) {
  return (
    <div className="grid grid-cols-5 gap-2 md:gap-3">
      {state.categories.map((category, categoryIndex) => (
        <div
          key={category}
          className="panel flex min-h-24 items-center justify-center px-2 py-3 text-center text-2xl font-bold uppercase leading-tight md:min-h-28 md:px-3 md:py-4 md:text-4xl"
          style={{
            background:
              categoryIndex % 2 === 0
                ? "color-mix(in oklab, var(--blue) 18%, white)"
                : "color-mix(in oklab, var(--orange) 22%, white)",
          }}
        >
          <span>{category}</span>
        </div>
      ))}

      {POINT_VALUES.map((points) =>
        state.categories.map((category) => {
          const question = getQuestionForCell(state, category, points);

          if (!question) {
            return (
              <div key={`${category}-${points}`} className="panel min-h-20 opacity-40" />
            );
          }

          const isDisabled = question.asked;

          return (
            <button
              key={question.id}
              type="button"
              disabled={isDisabled || !onPickQuestion}
              onClick={() => onPickQuestion?.(question.id)}
              className={`quiz-button min-h-20 text-2xl font-black md:min-h-24 md:text-4xl ${
                isDisabled ? "cursor-not-allowed opacity-35" : ""
              }`}
            >
              {question.asked ? "X" : points}
            </button>
          );
        }),
      )}
    </div>
  );
}
