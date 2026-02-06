import { GameState, User } from '@card-clash/shared';
import { gameEngine } from '../game/GameEngine';

export class GameManager {
  private games: Map<string, GameState> = new Map();

  createGame(user: User): GameState {
    const game = gameEngine.createGame(user);
    this.games.set(game.id, game);
    return game;
  }

  getGame(gameId: string): GameState | undefined {
    return this.games.get(gameId);
  }

  getAllGames(): GameState[] {
    return Array.from(this.games.values());
  }

  getLobbyGames(): GameState[] {
      // Return games that are waiting and have < 2 players
      return this.getAllGames().filter(g => g.status === 'waiting' && g.playerIds.length < 2);
  }

  joinGame(gameId: string, user: User): GameState {
      const game = this.getGame(gameId);
      if (!game) throw new Error('Game not found');

      // If user is already in the game, just return the game (reconnect logic-ish)
      if (game.playerIds.includes(user.id)) return game;

      return gameEngine.joinGame(game, user);
  }
}

export const gameManager = new GameManager();
