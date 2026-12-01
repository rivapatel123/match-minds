import Pusher from "pusher";

const hasPusher =
  !!process.env.PUSHER_APP_ID &&
  !!process.env.PUSHER_KEY &&
  !!process.env.PUSHER_SECRET &&
  !!process.env.PUSHER_CLUSTER;

const pusher = hasPusher
  ? new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.PUSHER_CLUSTER!,
      useTLS: true,
    })
  : null;

let warned = false;

export function channelFor(code: string) {
  return `game-${code}`;
}

// No-ops with a one-time warning if Pusher isn't configured yet, so the
// app still works end-to-end locally (clients fall back to polling /state).
export async function broadcast(code: string, event: string, data: unknown) {
  if (!pusher) {
    if (!warned) {
      console.warn(
        "[match-minds] Pusher env vars not set — realtime push is disabled, relying on client polling only."
      );
      warned = true;
    }
    return;
  }
  await pusher.trigger(channelFor(code), event, data);
}
