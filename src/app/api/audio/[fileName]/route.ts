import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const AUDIO_DIR = path.join(process.cwd(), ".data", "audio");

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

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileName: string }> },
) {
  const { fileName } = await context.params;

  if (!fileName || fileName.includes("/") || fileName.includes("..")) {
    return NextResponse.json({ error: "Invalid audio file name" }, { status: 400 });
  }

  const requestedPath = path.join(AUDIO_DIR, fileName);
  const resolvedAudioDir = path.resolve(AUDIO_DIR);
  const resolvedFilePath = path.resolve(requestedPath);

  if (!resolvedFilePath.startsWith(`${resolvedAudioDir}${path.sep}`)) {
    return NextResponse.json({ error: "Invalid audio file path" }, { status: 400 });
  }

  try {
    const fileBuffer = await readFile(resolvedFilePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": guessContentType(fileName),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Audio file not found" }, { status: 404 });
  }
}
