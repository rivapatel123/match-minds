"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Panel, Button, TextInput, Label, ErrorText, PageShell, Logo } from "@/components/ui";
import { saveIdentity } from "@/lib/clientStore";

function JoinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code")?.toUpperCase() ?? "");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedCode = code.trim().toUpperCase();
    if (trimmedCode.length < 4) {
      setError("Enter the 4-letter game code");
      return;
    }
    if (!name.trim()) {
      setError("Enter your name");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${trimmedCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not join game");
        setLoading(false);
        return;
      }
      saveIdentity(trimmedCode, { playerId: data.playerId, name: name.trim() });
      router.push(`/game/${trimmedCode}`);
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
            <Label>Game code</Label>
            <TextInput
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABCD"
              maxLength={4}
              className="text-center text-2xl tracking-[0.3em] font-bold uppercase"
              autoFocus
            />
          </div>
          <div>
            <Label>Your name</Label>
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Riva"
              maxLength={24}
            />
          </div>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={loading}>
            {loading ? "Joining…" : "Join Game"}
          </Button>
        </form>
      </Panel>
    </PageShell>
  );
}

export default function JoinPage() {
  return (
    <Suspense>
      <JoinForm />
    </Suspense>
  );
}
