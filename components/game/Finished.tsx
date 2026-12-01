import Link from "next/link";
import { Button, Panel, Logo } from "@/components/ui";
import { GameState } from "@/lib/types";

export function Finished({ state, playerId }: { state: GameState; playerId: string }) {
  const sortedPlayers = [...state.players].sort(
    (a, b) => (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0)
  );

  return (
    <div className="w-full max-w-md">
      <Logo size="md" />
      <Panel className="mt-4">
        <p className="text-center text-sm text-white/50">🏆 Winner</p>
        <p className="mb-6 text-center text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-fuchsia-300">
          {state.winner?.name ?? "—"}
        </p>

        <ul className="flex flex-col gap-1.5">
          {sortedPlayers.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                i === 0 ? "bg-amber-400/10 ring-1 ring-amber-300/30" : "bg-white/5"
              }`}
            >
              <span className={p.id === playerId ? "font-semibold text-fuchsia-200" : "text-white/80"}>
                {i + 1}. {p.name}
                {p.id === playerId && " (you)"}
              </span>
              <span className="font-bold">{state.scores[p.id] ?? 0}</span>
            </li>
          ))}
        </ul>

        <Link href="/" className="mt-6 block">
          <Button variant="ghost">Back to home</Button>
        </Link>
      </Panel>
    </div>
  );
}
