import { NextRequest, NextResponse } from "next/server";
import { revealRound, GameError } from "@/lib/game";
import { broadcast } from "@/lib/pusherServer";
import { store } from "@/lib/store";
import { errorResponse } from "@/lib/apiError";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const upperCode = code.toUpperCase();
    const body = await req.json();

    const existing = await store.getMeta(upperCode);
    if (!existing) throw new GameError("Game not found", 404);
    if (existing.hostId !== body.playerId) {
      throw new GameError("Only the host can reveal the round", 403);
    }
    // Idempotent: if someone already revealed this round, just return state.
    if (existing.roundPhase === "revealed") {
      const scores = await store.getScores(upperCode);
      return NextResponse.json({ alreadyRevealed: true, scores });
    }

    const { result, finished } = await revealRound(upperCode);
    const scores = await store.getScores(upperCode);
    await broadcast(upperCode, "round-revealed", { result, scores, finished });
    return NextResponse.json({ result, scores, finished });
  } catch (err) {
    return errorResponse(err);
  }
}
