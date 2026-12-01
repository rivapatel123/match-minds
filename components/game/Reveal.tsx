import { Panel } from "@/components/ui";
import { PromptCard } from "@/components/PromptCard";
import { GameState, Player } from "@/lib/types";

function nameFor(players: Player[], id: string) {
  return players.find((p) => p.id === id)?.name ?? "???";
}

export function Reveal({ state, playerId }: { state: GameState; playerId: string }) {
  const result = state.lastResult;
  if (!result) {
    return (
      <div className="w-full max-w-md">
        <Panel>
          <p className="text-center text-sm text-white/50">Tallying answers…</p>
        </Panel>
      </div>
    );
  }

  const myPoints = result.pointsAwarded[playerId] ?? 0;
  const sortedPlayers = [...state.players].sort(
    (a, b) => (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0)
  );

  return (
    <div className="w-full max-w-md">
      <Panel>
        <p className="mb-3 text-center text-xs font-medium uppercase tracking-wider text-white/40">
          Round {result.round} results
        </p>
        <PromptCard card={result.card} />

        <div className="mt-5 text-center">
          <p
            className={`text-3xl font-black ${
              myPoints > 0 ? "text-emerald-300" : "text-white/40"
            }`}
          >
            +{myPoints} {myPoints === 1 ? "point" : "points"}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-1.5">
          {result.groups.map((group) => (
            <div
              key={group.word}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                group.playerIds.includes(playerId)
                  ? "bg-fuchsia-500/15 ring-1 ring-fuchsia-400/30"
                  : "bg-white/5"
              }`}
            >
              <div>
                <span className="font-semibold text-white/90">&ldquo;{group.word}&rdquo;</span>
                <span className="ml-2 text-white/40">
                  {group.playerIds.map((id) => nameFor(state.players, id)).join(", ")}
                </span>
              </div>
              <span
                className={`font-bold ${group.points > 0 ? "text-emerald-300" : "text-white/30"}`}
              >
                +{group.points}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
            Scoreboard
          </p>
          <ul className="flex flex-col gap-1">
            {sortedPlayers.map((p, i) => (
              <li
                key={p.id}
                className="flex items-center justify-between text-sm text-white/70"
              >
                <span>
                  {i + 1}. {p.name}
                  {p.id === playerId && " (you)"}
                </span>
                <span className="font-semibold">{state.scores[p.id] ?? 0}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-center text-xs text-white/30">Next round starting soon…</p>
      </Panel>
    </div>
  );
}
