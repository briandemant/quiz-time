import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const AUDIO_DIR = path.join(process.cwd(), ".data", "audio");
const DOWNLOAD_DIR = path.join(process.cwd(), ".data", "quiz-downloads");
const DOWNLOADED_TRACK = /^cat-(?:(?:1-[1-5]00|2-[1-5]00-(?:karaoke|original))\.mp3|1-[1-5]00-clip-\d{1,5}\.wav)$/;

function guessContentType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();

  if (ext === ".mp3") {
    return "audio/mpeg";
  }

  if (ext === ".wav") {
    return "audio/wav";
  }

  if (ext === ".m4a") {
    return "audio/mp4";
  }

  return "application/octet-stream";
}

/** Serves local audio, with single byte ranges for browser playback and seeking. */
export async function GET(
  request: Request,
  context: { params: Promise<{ fileName: string }> },
) {
  const { fileName } = await context.params;

  if (!fileName || fileName.includes("/") || fileName.includes("..")) {
    return NextResponse.json({ error: "Invalid audio file name" }, { status: 400 });
  }

  const audioDir = DOWNLOADED_TRACK.test(fileName) ? DOWNLOAD_DIR : AUDIO_DIR;
  const resolvedFilePath = path.resolve(audioDir, fileName);

  if (!resolvedFilePath.startsWith(`${audioDir}${path.sep}`)) {
    return NextResponse.json({ error: "Invalid audio file path" }, { status: 400 });
  }

  try {
    const fileBuffer = await readFile(resolvedFilePath);
    const headers = new Headers({
      "Content-Type": guessContentType(fileName),
      "Cache-Control": "no-store",
      "Accept-Ranges": "bytes",
    });
    const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
    if (range && (range[1] || range[2])) {
      const lastByte = fileBuffer.length - 1;
      const start = range[1] ? Number(range[1]) : Math.max(0, fileBuffer.length - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(lastByte, Number(range[2])) : lastByte;
      if (start > end) {
        headers.set("Content-Range", `bytes */${fileBuffer.length}`);
        return new NextResponse(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${fileBuffer.length}`);
      headers.set("Content-Length", String(end - start + 1));
      return new NextResponse(fileBuffer.subarray(start, end + 1), { status: 206, headers });
    }

    headers.set("Content-Length", String(fileBuffer.length));
    return new NextResponse(fileBuffer, { headers });
  } catch {
    return NextResponse.json({ error: "Audio file not found" }, { status: 404 });
  }
}
