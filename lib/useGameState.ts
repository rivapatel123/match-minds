"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPusherClient } from "./pusherClient";
import { GameState } from "./types";

const POLL_MS = 4000;

export function useGameState(code: string) {
  const [state, setState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fetchingRef = useRef(false);

  const refetch = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch(`/api/games/${code}/state`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load game");
        return;
      }
      setError(null);
      setState(data);
    } catch {
      setError("Connection lost — retrying…");
    } finally {
      fetchingRef.current = false;
    }
  }, [code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount
    refetch();
    const interval = setInterval(refetch, POLL_MS);

    const pusher = getPusherClient();
    let channel: ReturnType<NonNullable<typeof pusher>["subscribe"]> | null = null;
    if (pusher) {
      channel = pusher.subscribe(`game-${code}`);
      const handler = () => refetch();
      channel.bind("player-joined", handler);
      channel.bind("round-started", handler);
      channel.bind("player-answered", handler);
      channel.bind("round-revealed", handler);
    }

    return () => {
      clearInterval(interval);
      if (pusher && channel) {
        pusher.unsubscribe(`game-${code}`);
      }
    };
  }, [code, refetch]);

  return { state, error, refetch };
}
