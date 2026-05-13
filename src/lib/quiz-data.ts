import { POINT_VALUES, type QuizQuestion } from "@/types/game";

export const REVEAL_DURATIONS = [0.5, 0.75, 1, 2,3,5, 10] as const;

export const SPEEDRUN_CLIP_DURATIONS: Record<number, number[]> = {
  100: [0.2, 0.5, 0.75, 1, 1.8],
  200: [0.4, 0.6, 0.8,  1.4,1.6],
  300: [0.3,0.5,  1, 2,  4,4.8],
  400: [0.5,   1, 2, 3, 4.3, 8],
  500: [0.5, 0.8, 1.1, 2,3.65, 4.5],
};

const SPEEDRUN_DEFAULT_CLIP_DURATION_BY_POINTS: Record<number, number> = {
  100: 0.5,
  200: 0.2,
  300: 0.5,
  400: 0.5,
  500: 0.5,
};
 
const AUDIO_FILE_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-1-100": "sweet.mp3",
  "cat-1-200": "rick.mp3",
  "cat-1-300": "eye.mp3",
  "cat-1-400": "black.mp3",
  "cat-1-500": "take.mp3",

  "cat-2-100": "alive.mp3",
  "cat-2-200": "november.mp3",
  "cat-2-300": "trans.mp3",
  "cat-2-400": "love.mp3",
  "cat-2-500": "walkman.mp3",
};

const ANSWER_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-1-100": "<i>Guns N’ Roses</i><br>Sweet Child O’ Mine",
  "cat-1-200": "<i>Rick Ashley</i><br>Never Gonna Give You Up",
  "cat-1-300": "<i>Survivor</i><br>Eye of the Tiger",
  "cat-1-400": "<i>AC/DC</i><br>Back in Black", 
  "cat-1-500": "<i>a-ha</i><br>Take On Me", 

  "cat-2-100": "<i>Bee Gees</i><br>Stayin' Alive",
  "cat-2-200": "<i>Nik & Jay</i><br>Novembervej",
  "cat-2-300": "<i>Transparent & Glasslike</i><br>Carpark North",
  "cat-2-400": "<i>Love Will Keep You Warm</i><br>Swan Lee", 
  "cat-2-500": "<i>Hej Matematik</i><br>Walkman",

  "cat-4-100": "<i>Anne Linet</i><br>Smuk og Dejlig",
  "cat-4-200": "<i>Thomas Helmig</i><br>Det er mig der står herude og banker på",
  "cat-4-300": "<i>Avril Lavigne</i><br>Skater Boy",
  "cat-4-400": "<i>Lex og Klatten</i><br>For Kendt til Det Her Sted", 
  "cat-4-500": "<i>De Eneste To</i><br>Jeg har ikke lyst til at dø", 
 
  "cat-5-200": "Temaet fra Pippi Langstrømpe",
  "cat-5-100": "Old Macdonald had a farm",
  "cat-5-300": "Oh when the saints go marching in",
  "cat-5-400": "Love me tender", 
  "cat-5-500": "<i>Meget laaang liste</i>",
};

const PROMPT_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-3-100": "Hvilken rækkefølge?",
  "cat-3-200": "Hvilken rækkefølge?",
  "cat-3-300": "Hvilken rækkefølge?",
  "cat-3-400": "Hvilken rækkefølge?",
  "cat-3-500": "Hvilken rækkefølge?",
  "cat-5-500": "Hvilke sange er det?",
};

const CHRONOLOGY_SONGS_BY_QUESTION_ID: Partial<
  Record<string, { title: string; release: string }[]>
> = {
  "cat-3-100": [
    { title: "Isn't She Lovely - Stevie Wonder", release: "1976" },
    { title: "Hit Me Baby One More Time - Britney Spears", release: "1999" },
    { title: "Baby - Justin Bieber", release: "2010" },
  ],
  "cat-3-200": [
    { title: "Its Raining Men - Weather Girls", release: "1982" },
    { title: "Umbrella - Rihanna", release: "2007" },
    { title: "Thunder - Imagine Dragons", release: "2017" },
  ],
  "cat-3-300": [
    { title: "Midt om natten - Kim Larsen", release: "1983" },
    { title: "Drunk in the morning - Lukas Graham", release: "2012" },
    { title: "Tidligt op - Gilli", release: "2016" },
  ],
  "cat-3-400": [
    { title: "From Paris to Berlin - Infernal", release: "2004" },
    { title: "Barcelona - George Ezra", release: "2015" },
    { title: "Amsterdam - Nephew", release: "2018" },
  ],
  "cat-3-500": [
    { title: "Does your mother know - ABBA", release: "1979" },
    { title: "Girls just wanna have fun - Cindy Lauper", release: "1983" },
    { title: "Smells Like Teen Spirit", release: "1991" },
  ],
};

function getReleaseSortValue(release: string): number {
  const yearMatch = release.match(/\b(19|20)\d{2}\b/);
  if (!yearMatch) {
    return Number.MAX_SAFE_INTEGER;
  }

  return Number.parseInt(yearMatch[0], 10);
}

function shuffleSongs(songs: { title: string; release: string }[]): {
  title: string;
  release: string;
}[] {
  const randomized = [...songs];

  for (let i = randomized.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [randomized[i], randomized[j]] = [randomized[j], randomized[i]];
  }

  return randomized;
}

function getChronologyAnswer(questionId: string): string | null {
  const songs = CHRONOLOGY_SONGS_BY_QUESTION_ID[questionId];
  if (!songs || songs.length === 0) {
    return null;
  }

  const sortedSongs = [...songs].sort(
    (a, b) => getReleaseSortValue(a.release) - getReleaseSortValue(b.release),
  );

  return sortedSongs
    .map((song) => `${song.title}, ${song.release}`)
    .join("<br>");
}

export function getAudioSrcForQuestionId(questionId: string): string {
  return `/api/audio/${AUDIO_FILE_BY_QUESTION_ID[questionId] ?? `${questionId}.mp3`}`;
}

export function getPromptForQuestionId(questionId: string): string {
  return PROMPT_BY_QUESTION_ID[questionId] ?? "Hvilken sang er det?";
}

export function getDefaultRevealDurationForQuestion(
  categoryId: string,
  points: number,
): number | "full" {
  if (categoryId !== "cat-1") {
    return "full";
  }

  return SPEEDRUN_DEFAULT_CLIP_DURATION_BY_POINTS[points] ?? 1;
}

export function getSpeedrunClipDurationsForPoints(points: number): number[] {
  return SPEEDRUN_CLIP_DURATIONS[points] ?? REVEAL_DURATIONS;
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
        chronologySongs: CHRONOLOGY_SONGS_BY_QUESTION_ID[questionId]
          ? shuffleSongs(CHRONOLOGY_SONGS_BY_QUESTION_ID[questionId])
          : undefined,
        answer:
          getChronologyAnswer(questionId) ??
          ANSWER_BY_QUESTION_ID[questionId] ??
          `${categoryName}: ${defaultAnswers[pointIndex]}`,
        prompt: getPromptForQuestionId(questionId),
        asked: false,
      });
    });
  });

  return questions;
}
