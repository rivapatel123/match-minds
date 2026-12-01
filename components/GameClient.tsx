"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { loadIdentity, StoredIdentity } from "@/lib/clientStore";
import { useGameState } from "@/lib/useGameState";
import { PageShell } from "@/components/ui";
import { Lobby } from "@/components/game/Lobby";
import { Answering } from "@/components/game/Answering";
import { Reveal } from "@/components/game/Reveal";
import { Finished } from "@/components/game/Finished";

const ADVANCE_DELAY_MS = 6000;

export function GameClient({ code }: { code: string }) {
  const router = useRouter();
  const { state, error, refetch } = useGameState(code);

  const [identity, setIdentity] = useState<StoredIdentity | null>(null);
  const [identityChecked, setIdentityChecked] = useState(false);

  const revealedRoundRef = useRef<number | null>(null);
  const advancedRoundRef = useRef<number | null>(null);

  // Identity lives in localStorage, which only exists client-side — load it
  // after mount so the server-rendered HTML and first client render match.
  useEffect(() => {
    // localStorage only exists client-side, so identity can't be read during
    // render without a server/client mismatch — this effect is the sync point.
    const found = loadIdentity(code);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIdentity(found);
    setIdentityChecked(true);
    if (!found) router.replace(`/join?code=${code}`);
  }, [code, router]);

  const isHost = !!identity && state?.meta.hostId === identity.playerId;
  const playerId = identity?.playerId;

  // Primitive values pulled out of `state` on purpose: `state` is a brand new
  // object every poll tick (every few seconds) even when nothing meaningful
  // changed, so depending on it directly would tear down and restart these
  // timers before they ever get a chance to fire.
  const status = state?.meta.status;
  const roundPhase = state?.meta.roundPhase;
  const currentRound = state?.meta.currentRound;
  const roundEndsAt = state?.meta.roundEndsAt ?? null;
  const answeredCount = state?.answeredPlayerIds.length ?? 0;
  const totalPlayers = state?.players.length ?? 0;

  // Host-only: watch the clock / answer count and trigger the reveal once.
  useEffect(() => {
    if (!isHost || !playerId) return;
    if (status !== "playing" || roundPhase !== "answering" || currentRound === undefined) return;

    const round = currentRound;
    const allAnswered = answeredCount >= totalPlayers;
    const timeUp = !!roundEndsAt && Date.now() >= roundEndsAt;

    function triggerReveal() {
      if (revealedRoundRef.current === round) return;
      revealedRoundRef.current = round;
      fetch(`/api/games/${code}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      }).then(refetch);
    }

    if (allAnswered || timeUp) {
      triggerReveal();
      return;
    }

    const msLeft = roundEndsAt ? roundEndsAt - Date.now() : 0;
    const timeout = setTimeout(triggerReveal, Math.max(250, msLeft));
    return () => clearTimeout(timeout);
  }, [isHost, playerId, status, roundPhase, currentRound, roundEndsAt, answeredCount, totalPlayers, code, refetch]);

  // Host-only: after a short pause on the reveal screen, start the next round.
  useEffect(() => {
    if (!isHost || !playerId) return;
    if (status !== "playing" || roundPhase !== "revealed" || currentRound === undefined) return;

    const round = currentRound;
    if (advancedRoundRef.current === round) return;
    advancedRoundRef.current = round;

    const timeout = setTimeout(() => {
      fetch(`/api/games/${code}/round`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      }).then(refetch);
    }, ADVANCE_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [isHost, playerId, status, roundPhase, currentRound, code, refetch]);

  if (!identityChecked || !identity) {
    return (
      <PageShell>
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-fuchsia-300" />
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell>
        <p className="text-center text-rose-300">{error}</p>
      </PageShell>
    );
  }

  if (!state) {
    return (
      <PageShell>
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-fuchsia-300" />
      </PageShell>
    );
  }

  return (
    <PageShell>
      {state.meta.status === "lobby" && (
        <Lobby code={code} state={state} playerId={identity.playerId} isHost={isHost} />
      )}
      {state.meta.status === "playing" && state.meta.roundPhase === "answering" && (
        <Answering key={state.meta.currentRound} code={code} state={state} playerId={identity.playerId} />
      )}
      {state.meta.status === "playing" && state.meta.roundPhase === "revealed" && (
        <Reveal state={state} playerId={identity.playerId} />
      )}
      {state.meta.status === "finished" && <Finished state={state} playerId={identity.playerId} />}
    </PageShell>
  );
}
