import { POINT_VALUES, type QuizQuestion } from "@/types/game";

export const REVEAL_DURATIONS = [0.5, 0.75, 1, 2,3,5, 10] as const;

const AUDIO_FILE_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-1-100": "rick.mp3",
  "cat-1-200": "black.mp3",
  "cat-1-300": "eye.mp3",
  "cat-1-400": "sweet.mp3",
  "cat-1-500": "take.mp3",
};

const ANSWER_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-1-100": "<i>Rick Ashley</i><br>Never Gonna Give You Up",
  "cat-1-200": "<i>AC/DC</i><br>Back in Black", 
  "cat-1-300": "<i>Survivor</i><br>Eye of the Tiger",
  "cat-1-400": "<i>Guns N’ Roses</i><br>Sweet Child O’ Mine",
  "cat-1-500": "<i>a-ha</i><br>Take On Me",
};

export function getAudioSrcForQuestionId(questionId: string): string {
  return `/api/audio/${AUDIO_FILE_BY_QUESTION_ID[questionId] ?? `${questionId}.mp3`}`;
}

export const CATEGORY_NAMES = [
  "Speedrun",
  "Karaoke",
  "Kronologi",
  "Transmogrif",
  "Hits",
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
        audioSrc: getAudioSrcForQuestionId(questionId),
        answer:
          ANSWER_BY_QUESTION_ID[questionId] ??
          `${categoryName}: ${defaultAnswers[pointIndex]}`,
        asked: false,
      });
    });
  });

  return questions;
}
