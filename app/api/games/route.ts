import { NextRequest, NextResponse } from "next/server";
import { createGame } from "@/lib/game";
import { errorResponse, clamp } from "@/lib/apiError";
import { GameConfig } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const hostName: string = body.hostName ?? "";
    const endMode = body.endMode === "target" ? "target" : "rounds";
    const roundsTarget = clamp(Number(body.roundsTarget) || 10, 3, 30);
    const scoreTarget = clamp(Number(body.scoreTarget) || 25, 10, 100);
    const timerSeconds = clamp(Number(body.timerSeconds) || 45, 15, 120);

    const config: GameConfig = { endMode, roundsTarget, scoreTarget, timerSeconds };

    const { code, playerId } = await createGame(hostName, config);
    return NextResponse.json({ code, playerId });
  } catch (err) {
    return errorResponse(err);
  }
}
