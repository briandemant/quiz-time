import type { GameState, QuizQuestion } from "@/types/game";

export function getQuestionById(
  state: GameState,
  questionId: string | null | undefined,
): QuizQuestion | undefined {
  if (!questionId) {
    return undefined;
  }

  return state.questions.find((question) => question.id === questionId);
}

export function getQuestionForCell(
  state: GameState,
  category: string,
  points: number,
): QuizQuestion | undefined {
  return state.questions.find(
    (question) => question.categoryName === category && question.points === points,
  );
}
