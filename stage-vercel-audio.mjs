import { copyFile, mkdir, readdir, readFile, stat } from "node:fs/promises";

const downloads = new URL(".data/quiz-downloads/", import.meta.url);
const destination = new URL("public/audio/quiz/", import.meta.url);
const durations = JSON.parse(await readFile(new URL("src/lib/speedrun-durations.json", import.meta.url), "utf8"));

const fileNames = Object.entries(durations).flatMap(([points, clips]) => [
  `cat-1-${points}.mp3`,
  ...clips.map((seconds) => `cat-1-${points}-clip-${Math.round(seconds * 1000)}.wav`),
  `cat-2-${points}-karaoke.mp3`,
  `cat-2-${points}-original.mp3`,
]);

for (const fileName of fileNames) {
  const file = await stat(new URL(fileName, downloads)).catch(() => null);
  if (!file?.isFile() || !file.size) throw new Error(`Missing quiz audio: ${fileName}`);
}

await mkdir(destination, { recursive: true });
const unexpectedFile = (await readdir(destination)).find((fileName) => !fileNames.includes(fileName));
if (unexpectedFile) throw new Error(`Unexpected file in public/audio/quiz/: ${unexpectedFile}`);

for (const fileName of fileNames) {
  await copyFile(new URL(fileName, downloads), new URL(fileName, destination));
}
console.log(`Staged ${fileNames.length} quiz audio files for Vercel.`);
