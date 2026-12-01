"use client";

import { useState } from "react";
import { Button, ErrorText, Panel, Logo } from "@/components/ui";
import { GameState } from "@/lib/types";

export function Lobby({
  code,
  state,
  playerId,
  isHost,
}: {
  code: string;
  state: GameState;
  playerId: string;
  isHost: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  async function handleStart() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${code}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start game");
        setStarting(false);
      }
    } catch {
      setError("Could not reach the server");
      setStarting(false);
    }
  }

  const { config } = state.meta;
  const canStart = state.players.length >= 3;

  return (
    <div className="flex w-full max-w-md flex-col items-center">
      <Logo size="md" />
      <Panel className="mt-4">
        <p className="text-center text-sm text-white/50">Game code</p>
        <p className="mb-6 text-center text-5xl font-black tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-300 to-violet-300">
          {code}
        </p>

        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs text-white/50">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            {config.endMode === "rounds"
              ? `${config.roundsTarget} rounds`
              : `First to ${config.scoreTarget} pts`}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            {config.timerSeconds}s per round
          </span>
        </div>

        <p className="mb-2 text-sm font-medium text-white/60">
          Players ({state.players.length}/8)
        </p>
        <ul className="mb-6 flex flex-col gap-1.5">
          {state.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm"
            >
              <span className={p.id === playerId ? "font-semibold text-fuchsia-200" : "text-white/80"}>
                {p.name}
                {p.id === playerId && " (you)"}
              </span>
              {p.isHost && <span className="text-xs uppercase text-white/40">Host</span>}
            </li>
          ))}
        </ul>

        {isHost ? (
          <>
            <Button onClick={handleStart} disabled={!canStart || starting}>
              {starting ? "Starting…" : canStart ? "Start Game" : "Need 3+ players"}
            </Button>
            <ErrorText>{error}</ErrorText>
          </>
        ) : (
          <p className="text-center text-sm text-white/50">Waiting for the host to start…</p>
        )}
      </Panel>
      <p className="mt-4 text-center text-xs text-white/30">
        Share the code <span className="font-semibold text-white/50">{code}</span> with friends
        so they can join.
      </p>
    </div>
  );
}
