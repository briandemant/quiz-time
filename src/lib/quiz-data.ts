import { POINT_VALUES, type QuizQuestion } from "@/types/game";

export const CATEGORY_NAMES = [
  "One-hit wonders",
  "Filmsoundtracks",
  "90'er bangers",
  "Syng-med hits",
  "Gaet introen",
] as const;

const defaultAnswers = [
  "Eksempelsvar 100",
  "Eksempelsvar 200",
  "Eksempelsvar 300",
  "Eksempelsvar 400",
  "Eksempelsvar 500",
] as const;

export function createInitialQuestions(): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  CATEGORY_NAMES.forEach((categoryName, categoryIndex) => {
    const categoryId = `cat-${categoryIndex + 1}`;

    POINT_VALUES.forEach((points, pointIndex) => {
      const questionId = `${categoryId}-${points}`;
      questions.push({
        id: questionId,
        categoryId,
        categoryName,
        points,
        audioSrc: `/audio/${questionId}.mp3`,
        answer: `${categoryName}: ${defaultAnswers[pointIndex]}`,
        asked: false,
      });
    });
  });

  return questions;
}
