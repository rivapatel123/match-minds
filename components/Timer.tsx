"use client";

import { useEffect, useState } from "react";

export function Timer({ endsAt, totalSeconds }: { endsAt: number; totalSeconds: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, endsAt - now);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / (totalSeconds * 1000)) * 100));
  const urgent = remainingSeconds <= 10;

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="text-white/50">Time left</span>
        <span className={`font-bold tabular-nums ${urgent ? "text-rose-300" : "text-white/80"}`}>
          {remainingSeconds}s
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${
            urgent ? "bg-rose-400" : "bg-gradient-to-r from-fuchsia-400 to-violet-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
