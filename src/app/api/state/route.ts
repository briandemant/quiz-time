import { NextResponse } from "next/server";
import { dispatchStoredAction, getStoredGameState } from "@/lib/game-storage";
import type { HostAction } from "@/types/game";

export const dynamic = "force-dynamic";

function isHostAction(value: unknown): value is HostAction {
  if (!value || typeof value !== "object" || !("type" in value)) {
    return false;
  }

  const type = (value as { type: unknown }).type;
  return typeof type === "string";
}

export async function GET() {
  const state = await getStoredGameState();

  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export async function POST(request: Request) {
  const body = (await request.json()) as unknown;

  if (!isHostAction(body)) {
    return NextResponse.json({ error: "Invalid host action payload" }, { status: 400 });
  }

  const nextState = await dispatchStoredAction(body);
  return NextResponse.json(nextState);
}
