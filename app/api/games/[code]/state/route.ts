import { NextRequest, NextResponse } from "next/server";
import { buildGameState } from "@/lib/game";
import { errorResponse } from "@/lib/apiError";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const state = await buildGameState(code.toUpperCase());
    return NextResponse.json(state);
  } catch (err) {
    return errorResponse(err);
  }
}
