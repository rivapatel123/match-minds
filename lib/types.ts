export type EndMode = "rounds" | "target";

export type RoundPhase = "answering" | "revealed";

export type GameStatus = "lobby" | "playing" | "finished";

export interface Card {
  word: string;
  blank: "prefix" | "suffix"; // prefix: "___ WORD", suffix: "WORD ___"
}

export interface Player {
  id: string;
  name: string;
  connected: boolean;
  isHost: boolean;
  joinedAt: number;
}

export interface GameConfig {
  endMode: EndMode;
  roundsTarget: number; // used when endMode === "rounds"
  scoreTarget: number; // used when endMode === "target"
  timerSeconds: number;
}

export interface GameMeta {
  code: string;
  hostId: string;
  status: GameStatus;
  config: GameConfig;
  currentRound: number;
  currentCard: Card | null;
  roundPhase: RoundPhase | null;
  roundEndsAt: number | null; // epoch ms
  usedCardIndices: number[];
  createdAt: number;
}

export interface RevealGroup {
  word: string;
  playerIds: string[];
  points: number;
}

export interface RoundResult {
  round: number;
  card: Card;
  answers: { playerId: string; word: string | null }[];
  groups: RevealGroup[];
  pointsAwarded: Record<string, number>;
}

export interface GameState {
  meta: GameMeta;
  players: Player[];
  scores: Record<string, number>;
  answeredPlayerIds: string[]; // who has answered the current round
  lastResult: RoundResult | null;
  winner: Player | null;
}
