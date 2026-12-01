import { Card } from "@/lib/types";

export function PromptCard({ card }: { card: Card }) {
  const blankEl = (
    <span className="inline-block min-w-[2.5em] border-b-4 border-white/30 align-bottom">
      &nbsp;
    </span>
  );
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl bg-black/20 px-6 py-8 text-center text-3xl font-black tracking-wide sm:text-4xl">
      {card.blank === "prefix" ? (
        <>
          {blankEl}
          <span>{card.word}</span>
        </>
      ) : (
        <>
          <span>{card.word}</span>
          {blankEl}
        </>
      )}
    </div>
  );
}
