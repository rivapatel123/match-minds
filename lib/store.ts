import { Redis } from "@upstash/redis";
import { GameMeta, Player, RoundResult } from "./types";

const hasUpstash =
  !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = hasUpstash
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

// In-memory fallback for local dev without an Upstash account yet.
// Works fine for `next dev` (single process). Not safe across serverless
// instances, so production deploys on Vercel need the real Upstash env vars.
const mem = {
  meta: new Map<string, GameMeta>(),
  players: new Map<string, Map<string, Player>>(),
  scores: new Map<string, Map<string, number>>(),
  answers: new Map<string, Map<string, string>>(), // key: `${code}:${round}`
  lastResult: new Map<string, RoundResult>(),
};

const TTL_SECONDS = 60 * 60 * 6; // games expire after 6 hours of inactivity

function playersKey(code: string) {
  return `game:${code}:players`;
}
function scoresKey(code: string) {
  return `game:${code}:scores`;
}
function metaKey(code: string) {
  return `game:${code}:meta`;
}
function lastResultKey(code: string) {
  return `game:${code}:lastResult`;
}
function answersKey(code: string, round: number) {
  return `game:${code}:answers:${round}`;
}

export const store = {
  usingRedis: hasUpstash,

  async getMeta(code: string): Promise<GameMeta | null> {
    if (redis) return (await redis.get<GameMeta>(metaKey(code))) ?? null;
    return mem.meta.get(code) ?? null;
  },

  async setMeta(code: string, meta: GameMeta): Promise<void> {
    if (redis) {
      await redis.set(metaKey(code), meta, { ex: TTL_SECONDS });
      return;
    }
    mem.meta.set(code, meta);
  },

  async getPlayers(code: string): Promise<Player[]> {
    if (redis) {
      const map = await redis.hgetall<Record<string, Player>>(playersKey(code));
      return map ? Object.values(map) : [];
    }
    return Array.from(mem.players.get(code)?.values() ?? []);
  },

  async setPlayer(code: string, player: Player): Promise<void> {
    if (redis) {
      await redis.hset(playersKey(code), { [player.id]: player });
      await redis.expire(playersKey(code), TTL_SECONDS);
      return;
    }
    if (!mem.players.has(code)) mem.players.set(code, new Map());
    mem.players.get(code)!.set(player.id, player);
  },

  async getScores(code: string): Promise<Record<string, number>> {
    if (redis) {
      const map = await redis.hgetall<Record<string, number>>(scoresKey(code));
      return map ?? {};
    }
    const map = mem.scores.get(code);
    return map ? Object.fromEntries(map.entries()) : {};
  },

  async addScore(code: string, playerId: string, delta: number): Promise<void> {
    if (redis) {
      await redis.hincrby(scoresKey(code), playerId, delta);
      await redis.expire(scoresKey(code), TTL_SECONDS);
      return;
    }
    if (!mem.scores.has(code)) mem.scores.set(code, new Map());
    const map = mem.scores.get(code)!;
    map.set(playerId, (map.get(playerId) ?? 0) + delta);
  },

  async ensureScore(code: string, playerId: string): Promise<void> {
    if (redis) {
      await redis.hsetnx(scoresKey(code), playerId, 0);
      return;
    }
    if (!mem.scores.has(code)) mem.scores.set(code, new Map());
    const map = mem.scores.get(code)!;
    if (!map.has(playerId)) map.set(playerId, 0);
  },

  async setAnswer(code: string, round: number, playerId: string, word: string): Promise<void> {
    if (redis) {
      await redis.hset(answersKey(code, round), { [playerId]: word });
      await redis.expire(answersKey(code, round), TTL_SECONDS);
      return;
    }
    const key = `${code}:${round}`;
    if (!mem.answers.has(key)) mem.answers.set(key, new Map());
    mem.answers.get(key)!.set(playerId, word);
  },

  async getAnswers(code: string, round: number): Promise<Record<string, string>> {
    if (redis) {
      const map = await redis.hgetall<Record<string, string>>(answersKey(code, round));
      return map ?? {};
    }
    const key = `${code}:${round}`;
    const map = mem.answers.get(key);
    return map ? Object.fromEntries(map.entries()) : {};
  },

  async gameExists(code: string): Promise<boolean> {
    return (await this.getMeta(code)) !== null;
  },

  async setLastResult(code: string, result: RoundResult): Promise<void> {
    if (redis) {
      await redis.set(lastResultKey(code), result, { ex: TTL_SECONDS });
      return;
    }
    mem.lastResult.set(code, result);
  },

  async getLastResult(code: string): Promise<RoundResult | null> {
    if (redis) return (await redis.get<RoundResult>(lastResultKey(code))) ?? null;
    return mem.lastResult.get(code) ?? null;
  },
};
