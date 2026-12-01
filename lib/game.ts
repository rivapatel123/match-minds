import { customAlphabet, nanoid } from "nanoid";
import { store } from "./store";
import { DECK } from "./deck";
import { computeRoundScoring } from "./scoring";
import {
  GameConfig,
  GameMeta,
  GameState,
  Player,
  RoundResult,
} from "./types";

// Avoid visually ambiguous characters (0/O, 1/I/L).
const generateCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 4);

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function createGame(hostName: string, config: GameConfig) {
  let code = generateCode();
  let attempts = 0;
  while (await store.gameExists(code)) {
    code = generateCode();
    if (++attempts > 10) throw new GameError("Could not allocate a game code", 500);
  }

  const hostId = nanoid(10);
  const meta: GameMeta = {
    code,
    hostId,
    status: "lobby",
    config,
    currentRound: 0,
    currentCard: null,
    roundPhase: null,
    roundEndsAt: null,
    usedCardIndices: [],
    createdAt: Date.now(),
  };

  const host: Player = {
    id: hostId,
    name: hostName.trim().slice(0, 24) || "Host",
    connected: true,
    isHost: true,
    joinedAt: Date.now(),
  };

  await store.setMeta(code, meta);
  await store.setPlayer(code, host);
  await store.ensureScore(code, hostId);

  return { code, playerId: hostId };
}

export async function joinGame(code: string, name: string) {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);
  if (meta.status !== "lobby") {
    throw new GameError("This game has already started", 409);
  }

  const players = await store.getPlayers(code);
  if (players.length >= 8) throw new GameError("This game is full (8 players max)", 409);

  const trimmed = name.trim().slice(0, 24);
  if (!trimmed) throw new GameError("Name is required", 400);
  if (players.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new GameError("That name is already taken in this game", 409);
  }

  const playerId = nanoid(10);
  const player: Player = {
    id: playerId,
    name: trimmed,
    connected: true,
    isHost: false,
    joinedAt: Date.now(),
  };

  await store.setPlayer(code, player);
  await store.ensureScore(code, playerId);

  return { playerId, meta };
}

function pickNextCard(meta: GameMeta) {
  let pool = DECK.map((_, i) => i).filter((i) => !meta.usedCardIndices.includes(i));
  if (pool.length === 0) {
    // Reshuffle: everyone has seen every card, start over.
    pool = DECK.map((_, i) => i);
    meta.usedCardIndices = [];
  }
  const index = pool[Math.floor(Math.random() * pool.length)];
  meta.usedCardIndices.push(index);
  return DECK[index];
}

export async function startGame(code: string, hostId: string) {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);
  if (meta.hostId !== hostId) throw new GameError("Only the host can start the game", 403);
  if (meta.status !== "lobby") throw new GameError("Game already started", 409);

  const players = await store.getPlayers(code);
  if (players.length < 3) throw new GameError("Need at least 3 players to start", 400);

  meta.status = "playing";
  await store.setMeta(code, meta);
  return startNextRound(code);
}

export async function startNextRound(code: string) {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);

  meta.currentRound += 1;
  meta.currentCard = pickNextCard(meta);
  meta.roundPhase = "answering";
  meta.roundEndsAt = Date.now() + meta.config.timerSeconds * 1000;
  await store.setMeta(code, meta);
  return meta;
}

export async function submitAnswer(
  code: string,
  playerId: string,
  round: number,
  word: string
) {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);
  if (meta.status !== "playing" || meta.roundPhase !== "answering") {
    throw new GameError("This round is not accepting answers", 409);
  }
  if (round !== meta.currentRound) {
    throw new GameError("That round has already ended", 409);
  }
  const clean = word.trim().slice(0, 40);
  if (!clean) throw new GameError("Answer cannot be empty", 400);

  const players = await store.getPlayers(code);
  if (!players.some((p) => p.id === playerId)) {
    throw new GameError("You're not a player in this game", 403);
  }

  await store.setAnswer(code, round, playerId, clean);
  const answers = await store.getAnswers(code, round);
  const validAnswerCount = players.filter((p) => answers[p.id] !== undefined).length;
  return { answeredCount: validAnswerCount, totalPlayers: players.length };
}

export async function revealRound(code: string): Promise<{
  meta: GameMeta;
  result: RoundResult;
  finished: boolean;
}> {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);
  if (meta.roundPhase !== "answering") {
    throw new GameError("Round already revealed", 409);
  }

  const players = await store.getPlayers(code);
  const answersMap = await store.getAnswers(code, meta.currentRound);
  const answers = players.map((p) => ({
    playerId: p.id,
    word: answersMap[p.id] ?? null,
  }));

  const { groups, pointsAwarded } = computeRoundScoring(answers, players.length);

  for (const player of players) {
    const points = pointsAwarded[player.id] ?? 0;
    if (points > 0) await store.addScore(code, player.id, points);
  }

  meta.roundPhase = "revealed";
  meta.roundEndsAt = null;

  const scores = await store.getScores(code);
  let finished = false;
  if (meta.config.endMode === "rounds" && meta.currentRound >= meta.config.roundsTarget) {
    finished = true;
  } else if (
    meta.config.endMode === "target" &&
    Object.values(scores).some((s) => s >= meta.config.scoreTarget)
  ) {
    finished = true;
  }
  if (finished) meta.status = "finished";

  await store.setMeta(code, meta);

  const result: RoundResult = {
    round: meta.currentRound,
    card: meta.currentCard!,
    answers,
    groups,
    pointsAwarded,
  };
  await store.setLastResult(code, result);

  return { meta, result, finished };
}

export async function buildGameState(code: string): Promise<GameState> {
  const meta = await store.getMeta(code);
  if (!meta) throw new GameError("Game not found", 404);

  const players = await store.getPlayers(code);
  const scores = await store.getScores(code);

  let answeredPlayerIds: string[] = [];
  if (meta.status === "playing" && meta.roundPhase === "answering") {
    const answers = await store.getAnswers(code, meta.currentRound);
    answeredPlayerIds = players.filter((p) => answers[p.id] !== undefined).map((p) => p.id);
  }

  let winner: Player | null = null;
  if (meta.status === "finished" && players.length > 0) {
    winner = players.reduce((best, p) =>
      (scores[p.id] ?? 0) > (scores[best.id] ?? 0) ? p : best
    );
  }

  const lastResult =
    meta.roundPhase === "revealed" ? await store.getLastResult(code) : null;

  return {
    meta,
    players: players.sort((a, b) => a.joinedAt - b.joinedAt),
    scores,
    answeredPlayerIds,
    lastResult,
    winner,
  };
}
