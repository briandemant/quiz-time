import { POINT_VALUES, type QuizQuestion } from "@/types/game";
import speedrunDurations from "./speedrun-durations.json";

export const REVEAL_DURATIONS = [0.5, 0.75, 1, 2,3,5, 10] as const;

export const SPEEDRUN_CLIP_DURATIONS: Record<number, number[]> = speedrunDurations;

const SPEEDRUN_DEFAULT_CLIP_DURATION_BY_POINTS: Record<number, number> = {
  100: 0.5,
  200: 0.2,
  300: 0.5,
  400: 0.5,
  500: 0.5,
};
 
const AUDIO_FILE_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-2-100": "cat-2-100-karaoke.mp3",
  "cat-2-200": "cat-2-200-karaoke.mp3",
  "cat-2-300": "cat-2-300-karaoke.mp3",
  "cat-2-400": "cat-2-400-karaoke.mp3",
  "cat-2-500": "cat-2-500-karaoke.mp3",
};

const ANSWER_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-1-100": "<i>Wham!</i><br>Last Christmas",
  "cat-1-200": "<i>Mariah Carey</i><br>All I Want for Christmas Is You",
  "cat-1-300": "<i>Brenda Lee</i><br>Rockin’ Around the Christmas Tree",
  "cat-1-400": "<i>Chris Rea</i><br>Driving Home for Christmas",
  "cat-1-500": "<i>Shakin’ Stevens</i><br>Merry Christmas Everyone",

  "cat-2-100": "<i>Bobby Helms</i><br>Jingle Bell Rock",
  "cat-2-200": "<i>Ariana Grande</i><br>Santa Tell Me",
  "cat-2-300": "<i>Michael Bublé</i><br>It’s Beginning to Look a Lot Like Christmas",
  "cat-2-400": "<i>Justin Bieber</i><br>Mistletoe",
  "cat-2-500": "<i>Kelly Clarkson</i><br>Underneath the Tree",
};

export const TRANSMOGRIF_ANSWERS: Partial<Record<string, string>> = {
  "cat-4-100": "<i>The Jackson 5</i><br>Santa Claus Is Comin’ to Town",
  "cat-4-200": "<i>MC Einar</i><br>Jul, det’ cool",
  "cat-4-300": "<i>Jullerup Færgeby</i><br>Fire strømper uden fod",
  "cat-4-400": "<i>Shu-bi-dua</i><br>Den Himmelblå",
  "cat-4-500": "<i>Rasmus Seebach</i><br>Der’ noget i december",
};

export const XYLOPHONE_SONGS: Partial<Record<string, { title: string; notes: string }>> = {
  "cat-5-100": { title: "Højt fra træets grønne top", notes: "|egfdeCg|agecde|" },
  "cat-5-200": { title: "Bjælleklang", notes: "|cagfc|ccagfd|" },
  "cat-5-300": { title: "Et barn er født i Bethelem", notes: "|cfcfg|aXagf|" },
  "cat-5-400": { title: "Glade jul", notes: "|gage|gage|" },
  "cat-5-500": { title: "Jeg så julemanden kysse mor", notes: "|cdegaC|bge|" },
};

const PROMPT_BY_QUESTION_ID: Partial<Record<string, string>> = {
  "cat-3-100": "Hvilken rækkefølge?",
  "cat-3-200": "Hvilken rækkefølge?",
  "cat-3-300": "Hvilken rækkefølge?",
  "cat-3-400": "Hvilken rækkefølge?",
  "cat-3-500": "Hvilken rækkefølge?",
};

const christmasTime = { title: "Christmas Time - Bryan Adams", release: "1985" };

const CHRONOLOGY_SONGS_BY_QUESTION_ID: Partial<
  Record<string, { title: string; release: string }[]>
> = {
  "cat-3-100": [
    { title: "White Christmas - Bing Crosby", release: "1942" },
    { title: "Do They Know It’s Christmas? - Band Aid", release: "1984" },
    { title: "Snowman - Sia", release: "2017" },
  ],
  "cat-3-200": [
    { title: "Let It Snow! Let It Snow! Let It Snow! - Dean Martin", release: "1959" },
    { title: "Happy Xmas (War Is Over) - John Lennon & Yoko Ono", release: "1971" },
    { title: "Merry Christmas - Ed Sheeran & Elton John", release: "2021" },
  ],
  "cat-3-300": [
    { title: "Blue Christmas - Elvis Presley", release: "1957" },
    { title: "Thank God It’s Christmas - Queen", release: "1984" },
    { title: "My Only Wish (This Year) - Britney Spears", release: "2000" },
  ],
  "cat-3-400": [
    { title: "It’s the Most Wonderful Time of the Year - Andy Williams", release: "1963" },
    { title: "Mary’s Boy Child / Oh My Lord - Boney M.", release: "1978" },
    christmasTime,
  ],
  "cat-3-500": [
    { title: "Rudolph the Red-Nosed Reindeer - Gene Autry", release: "1949" },
    { title: "Feliz Navidad - José Feliciano", release: "1970" },
    { title: "Wonderful Christmastime - Paul McCartney", release: "1979" },
  ],
};

function getReleaseSortValue(release: string): number {
  const yearMatch = release.match(/\b(19|20)\d{2}\b/);
  if (!yearMatch) {
    return Number.MAX_SAFE_INTEGER;
  }

  return Number.parseInt(yearMatch[0], 10);
}

type ChronologySongs = NonNullable<QuizQuestion["chronologySongs"]>;

/** Checks whether the songs are ordered from oldest to newest. */
function isChronological(songs: ChronologySongs): boolean {
  return songs.every((song, index) => index === 0 ||
    getReleaseSortValue(songs[index - 1].release) <= getReleaseSortValue(song.release));
}

function hasDifferentReleaseYears(songs: ChronologySongs): boolean {
  return songs.some((song) => getReleaseSortValue(song.release) !== getReleaseSortValue(songs[0].release));
}

/** Shuffles the clue list while excluding the answer order whenever the years differ. */
function shuffleSongs(songs: ChronologySongs): ChronologySongs {
  const randomized = [...songs];
  if (!hasDifferentReleaseYears(songs)) return randomized;

  do {
    for (let i = randomized.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [randomized[i], randomized[j]] = [randomized[j], randomized[i]];
    }
  } while (isChronological(randomized));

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

/** Updates the old Kronologi 400 song and fixes any saved clues that give away the answer. */
export function migrateChronologyQuestion(question: QuizQuestion): QuizQuestion {
  if (question.categoryId !== "cat-3" || !question.chronologySongs?.length) return question;

  const songs = question.chronologySongs;
  const oldTitle = "Fairytale of New York - The Pogues feat. Kirsty MacColl";
  const needsReplacement = question.id === "cat-3-400" && songs.some((song) => song.title === oldTitle);
  const updatedSongs = needsReplacement ? songs.map((song) => song.title === oldTitle ? christmasTime : song) : songs;
  const needsShuffle = isChronological(updatedSongs) && hasDifferentReleaseYears(updatedSongs);
  if (!needsReplacement && !needsShuffle) return question;

  return {
    ...question,
    chronologySongs: needsShuffle ? shuffleSongs(updatedSongs) : updatedSongs,
    answer: needsReplacement ? getChronologyAnswer(question.id) ?? question.answer : question.answer,
  };
}

/** Returns the clip URL for questions that can use recorded audio. */
export function getAudioSrcForQuestionId(questionId: string): string | undefined {
  if (!/^cat-[12]-[1-5]00$/.test(questionId)) return undefined;

  return `/api/audio/${AUDIO_FILE_BY_QUESTION_ID[questionId] ?? `${questionId}.mp3`}`;
}

export function getKaraokeOriginalAudioSrc(questionId: string): string | undefined {
  if (!Object.hasOwn(AUDIO_FILE_BY_QUESTION_ID, questionId)) return undefined;

  return `/api/audio/${questionId}-original.mp3`;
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
          XYLOPHONE_SONGS[questionId]?.title ??
          getChronologyAnswer(questionId) ??
          ANSWER_BY_QUESTION_ID[questionId] ??
          TRANSMOGRIF_ANSWERS[questionId] ??
          `${categoryName}: ${defaultAnswers[pointIndex]}`,
        prompt: getPromptForQuestionId(questionId),
        asked: false,
      });
    });
  });

  return questions;
}
