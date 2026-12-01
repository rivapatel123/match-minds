import { NextRequest, NextResponse } from "next/server";
import { startNextRound, GameError } from "@/lib/game";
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

    const meta = await store.getMeta(upperCode);
    if (!meta) throw new GameError("Game not found", 404);
    if (meta.hostId !== body.playerId) {
      throw new GameError("Only the host can advance rounds", 403);
    }
    if (meta.status !== "playing") {
      throw new GameError("Game is not in progress", 409);
    }
    if (meta.roundPhase !== "revealed") {
      throw new GameError("Current round hasn't been revealed yet", 409);
    }

    const updated = await startNextRound(upperCode);
    await broadcast(upperCode, "round-started", {
      round: updated.currentRound,
      card: updated.currentCard,
      roundEndsAt: updated.roundEndsAt,
    });
    return NextResponse.json({ meta: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
