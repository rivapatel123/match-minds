import Link from "next/link";
import { Panel, Button, PageShell, Logo } from "@/components/ui";

export default function HomePage() {
  return (
    <PageShell>
      <div className="mb-8 text-center">
        <Logo />
        <p className="text-white/60">
          Fill in the blank. Try to think like everyone else — but not{" "}
          <em>too</em> like everyone else.
        </p>
      </div>
      <Panel className="flex flex-col gap-3">
        <Link href="/host">
          <Button variant="primary">Host a Game</Button>
        </Link>
        <Link href="/join">
          <Button variant="ghost">Join a Game</Button>
        </Link>
      </Panel>
      <p className="mt-6 max-w-md text-center text-xs text-white/30">
        3–8 players. Match exactly one other person for max points — match
        everyone and you both score nothing.
      </p>
    </PageShell>
  );
}
