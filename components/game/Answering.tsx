"use client";

import { useState } from "react";
import { Button, ErrorText, Panel, TextInput } from "@/components/ui";
import { PromptCard } from "@/components/PromptCard";
import { Timer } from "@/components/Timer";
import { GameState } from "@/lib/types";

export function Answering({
  code,
  state,
  playerId,
}: {
  code: string;
  state: GameState;
  playerId: string;
}) {
  const [word, setWord] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasAnswered = state.answeredPlayerIds.includes(playerId);
  const { meta } = state;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!word.trim()) {
      setError("Type a word first");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${code}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, round: meta.currentRound, word }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit answer");
        setSubmitting(false);
      }
    } catch {
      setError("Could not reach the server");
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <Panel>
        <p className="mb-3 text-center text-xs font-medium uppercase tracking-wider text-white/40">
          Round {meta.currentRound}
        </p>
        {meta.currentCard && <PromptCard card={meta.currentCard} />}
        <div className="mt-5">
          {meta.roundEndsAt && <Timer endsAt={meta.roundEndsAt} totalSeconds={meta.config.timerSeconds} />}
        </div>

        {hasAnswered ? (
          <div className="mt-6 flex flex-col items-center gap-2 py-4 text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-fuchsia-300" />
            <p className="text-sm text-white/60">
              Waiting for others — {state.answeredPlayerIds.length}/{state.players.length} answered
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
            <TextInput
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Your word…"
              maxLength={40}
              autoFocus
            />
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit"}
            </Button>
          </form>
        )}
      </Panel>
    </div>
  );
}
