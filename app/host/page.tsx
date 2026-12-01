"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel, Button, TextInput, Label, ErrorText, PageShell, Logo } from "@/components/ui";
import { saveIdentity } from "@/lib/clientStore";
import { EndMode } from "@/lib/types";

export default function HostPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [endMode, setEndMode] = useState<EndMode>("rounds");
  const [roundsTarget, setRoundsTarget] = useState(10);
  const [scoreTarget, setScoreTarget] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter your name first");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostName: name,
          endMode,
          roundsTarget,
          scoreTarget,
          timerSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create game");
        setLoading(false);
        return;
      }
      saveIdentity(data.code, { playerId: data.playerId, name: name.trim() });
      router.push(`/game/${data.code}`);
    } catch {
      setError("Could not reach the server");
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <Logo size="md" />
      <Panel className="mt-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <Label>Your name</Label>
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Riva"
              maxLength={24}
              autoFocus
            />
          </div>

          <div>
            <Label>Game ends when…</Label>
            <div className="grid grid-cols-2 gap-2">
              <ModeButton active={endMode === "rounds"} onClick={() => setEndMode("rounds")}>
                Fixed rounds
              </ModeButton>
              <ModeButton active={endMode === "target"} onClick={() => setEndMode("target")}>
                First to score
              </ModeButton>
            </div>
          </div>

          {endMode === "rounds" ? (
            <Stepper
              label="Number of rounds"
              value={roundsTarget}
              onChange={setRoundsTarget}
              min={3}
              max={30}
            />
          ) : (
            <Stepper
              label="Points to win"
              value={scoreTarget}
              onChange={setScoreTarget}
              min={10}
              max={100}
              step={5}
            />
          )}

          <Stepper
            label="Seconds per round"
            value={timerSeconds}
            onChange={setTimerSeconds}
            min={15}
            max={120}
            step={5}
          />

          <ErrorText>{error}</ErrorText>

          <Button type="submit" disabled={loading}>
            {loading ? "Creating…" : "Create Game"}
          </Button>
        </form>
      </Panel>
    </PageShell>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
        active
          ? "border-fuchsia-400/60 bg-fuchsia-500/20 text-white"
          : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - step))}
          className="h-10 w-10 shrink-0 rounded-lg border border-white/15 bg-white/5 text-lg text-white/70 hover:bg-white/10 cursor-pointer"
        >
          −
        </button>
        <span className="flex-1 text-center text-xl font-semibold tabular-nums">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + step))}
          className="h-10 w-10 shrink-0 rounded-lg border border-white/15 bg-white/5 text-lg text-white/70 hover:bg-white/10 cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  );
}
