import { NextRequest, NextResponse } from "next/server";
import { submitAnswer } from "@/lib/game";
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
    const { answeredCount, totalPlayers } = await submitAnswer(
      upperCode,
      body.playerId ?? "",
      Number(body.round),
      body.word ?? ""
    );
    await broadcast(upperCode, "player-answered", { answeredCount, totalPlayers });
    return NextResponse.json({ answeredCount, totalPlayers });
  } catch (err) {
    return errorResponse(err);
  }
}
