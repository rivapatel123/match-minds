import { NextRequest, NextResponse } from "next/server";
import { startGame } from "@/lib/game";
import { broadcast } from "@/lib/pusherServer";
import { errorResponse } from "@/lib/apiError";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const upperCode = code.toUpperCase();
    const body = await req.json();
    const meta = await startGame(upperCode, body.playerId ?? "");
    await broadcast(upperCode, "round-started", {
      round: meta.currentRound,
      card: meta.currentCard,
      roundEndsAt: meta.roundEndsAt,
    });
    return NextResponse.json({ meta });
  } catch (err) {
    return errorResponse(err);
  }
}
