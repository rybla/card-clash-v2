export type CardId = string;

export interface Card {
  id: CardId; // Unique instance ID
  templateId: string; // ID of the card type (e.g., 'fireball')
  name: string;
  cost: number;
  description: string;
}

export interface Player {
  id: string;
  username: string;
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  deck: Card[];
  hand: Card[];
  isDead: boolean;
}

export type GameStatus = 'waiting' | 'playing' | 'finished';

export interface GameState {
  id: string;
  players: Record<string, Player>; // Map playerId -> Player
  playerIds: string[]; // Order of turns [p1, p2]
  currentTurnPlayerId: string;
  turn: number;
  status: GameStatus;
  winnerId: string | null;
  log: string[];
}

export interface User {
  id: string;
  username: string;
}

// Action Types for RPC/WS
export type ActionType =
  | { type: 'PLAY_CARD'; cardId: string }
  | { type: 'END_TURN' };
