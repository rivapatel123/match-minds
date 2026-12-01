import { NextRequest, NextResponse } from "next/server";
import { joinGame } from "@/lib/game";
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
    const { playerId } = await joinGame(upperCode, body.name ?? "");
    const players = await store.getPlayers(upperCode);
    await broadcast(upperCode, "player-joined", { players });
    return NextResponse.json({ playerId, code: upperCode });
  } catch (err) {
    return errorResponse(err);
  }
}
