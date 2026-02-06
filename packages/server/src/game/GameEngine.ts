import {
  GameState, Player, User, Card,
  ALL_CARD_TEMPLATES,
  MAX_HEALTH, MAX_MANA, DECK_SIZE, MAX_HAND_SIZE, STARTING_MANA
} from '@card-clash/shared';

// Helper to generate a random deck
function generateDeck(): Card[] {
  const deck: Card[] = [];
  for (let i = 0; i < DECK_SIZE; i++) {
    const template = ALL_CARD_TEMPLATES[Math.floor(Math.random() * ALL_CARD_TEMPLATES.length)];
    deck.push({
      id: crypto.randomUUID(),
      templateId: template.id,
      name: template.name,
      cost: template.cost,
      description: template.description
    });
  }
  return deck;
}

function shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

export class GameEngine {

  createGame(host: User): GameState {
    const player: Player = {
      id: host.id,
      username: host.username,
      health: MAX_HEALTH,
      maxHealth: MAX_HEALTH,
      mana: STARTING_MANA,
      maxMana: 0,
      deck: [], // Will generate when game starts
      hand: [],
      isDead: false
    };

    return {
      id: crypto.randomUUID(),
      players: { [host.id]: player },
      playerIds: [host.id],
      currentTurnPlayerId: '',
      turn: 0,
      status: 'waiting',
      winnerId: null,
      log: [`Game created by ${host.username}`]
    };
  }

  joinGame(game: GameState, user: User): GameState {
    if (game.status !== 'waiting') throw new Error('Game is not waiting for players');
    if (game.playerIds.length >= 2) throw new Error('Game is full');

    const player: Player = {
      id: user.id,
      username: user.username,
      health: MAX_HEALTH,
      maxHealth: MAX_HEALTH,
      mana: STARTING_MANA,
      maxMana: 0,
      deck: [],
      hand: [],
      isDead: false
    };

    game.players[user.id] = player;
    game.playerIds.push(user.id);
    game.log.push(`${user.username} joined the game`);

    return this.startGame(game);
  }

  startGame(game: GameState): GameState {
    game.status = 'playing';
    game.turn = 1;

    // Randomize starting player
    // const startingIndex = Math.floor(Math.random() * 2);
    // Let's just say host starts for simplicity, or random.
    if (Math.random() > 0.5) {
        game.playerIds.reverse();
    }
    game.currentTurnPlayerId = game.playerIds[0];

    // Initialize decks and hands
    for (const pid of game.playerIds) {
      const p = game.players[pid];
      p.deck = shuffle(generateDeck());
      // Draw initial hand (e.g. 3 cards? Rules didn't specify initial hand size, just max hand size 5)
      // Hearthstone is 3 cards for first, 4 for second. Let's do 3 for both.
      this.drawCards(game, pid, 3);
    }

    // Start turn for first player
    this.startTurn(game, game.currentTurnPlayerId);

    return game;
  }

  startTurn(game: GameState, playerId: string) {
    const player = game.players[playerId];
    if (player.maxMana < MAX_MANA) {
      player.maxMana += 1;
    }
    player.mana = player.maxMana;

    this.drawCards(game, playerId, 1);
    game.log.push(`Turn ${game.turn}: ${player.username}'s turn`);
  }

  drawCards(game: GameState, playerId: string, count: number) {
    const player = game.players[playerId];
    for (let i = 0; i < count; i++) {
      if (player.deck.length === 0) {
        // Fatigue logic or instant loss? Rules: "If a player runs out of cards first, then they lose."
        // Interpreted as: If you need to draw and can't, you lose.
        this.endGame(game, game.playerIds.find(id => id !== playerId)!); // Opponent wins
        return;
      }

      if (player.hand.length < MAX_HAND_SIZE) {
        const card = player.deck.pop()!;
        player.hand.push(card);
      } else {
        // Burn card
        const card = player.deck.pop()!;
        game.log.push(`${player.username}'s hand is full! Burned ${card.name}.`);
      }
    }
  }

  endTurn(game: GameState, playerId: string) {
    if (game.status !== 'playing') return;
    if (game.currentTurnPlayerId !== playerId) throw new Error('Not your turn');

    const nextPlayerId = game.playerIds.find(id => id !== playerId)!;
    game.currentTurnPlayerId = nextPlayerId;
    game.turn += 1; // Increment turn counter every switch? Or every round?
    // Usually turn is a round. But let's just increment "turn count" on every switch for simplicity of logging.

    this.startTurn(game, nextPlayerId);
  }

  playCard(game: GameState, playerId: string, cardId: string) {
    if (game.status !== 'playing') return;
    if (game.currentTurnPlayerId !== playerId) throw new Error('Not your turn');

    const player = game.players[playerId];
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) throw new Error('Card not in hand');

    const card = player.hand[cardIndex];
    if (player.mana < card.cost) throw new Error('Not enough mana');

    // Pay cost
    player.mana -= card.cost;
    // Remove from hand
    player.hand.splice(cardIndex, 1);

    game.log.push(`${player.username} played ${card.name}`);

    // Execute Effect
    this.executeCardEffect(game, playerId, card.templateId);

    // Check win condition after effect
    this.checkWinCondition(game);
  }

  executeCardEffect(game: GameState, playerId: string, templateId: string) {
    const player = game.players[playerId];
    const opponentId = game.playerIds.find(id => id !== playerId)!;
    const opponent = game.players[opponentId];

    switch (templateId) {
        case 'zap':
            opponent.health -= 2;
            break;
        case 'intellect':
            this.drawCards(game, playerId, 2);
            break;
        case 'fireball':
            opponent.health -= 5;
            break;
        case 'barrage':
            const damage = player.hand.length;
            opponent.health -= damage;
            break;
        case 'recharge':
            player.mana = Math.min(player.mana + 1, player.maxMana);
            break;
        case 'holy_light':
            player.health = Math.min(player.health + 5, player.maxHealth);
            break;
        case 'cantrip':
            this.drawCards(game, playerId, 1);
            break;
        case 'snipe':
            opponent.health -= 3;
            break;
        case 'drain_life':
            opponent.health -= 2;
            player.health = Math.min(player.health + 2, player.maxHealth);
            break;
        case 'mind_blast':
            player.health -= 2;
            opponent.health -= 2;
            break;
    }
  }

  checkWinCondition(game: GameState) {
      for (const pid of game.playerIds) {
          if (game.players[pid].health <= 0) {
              game.players[pid].isDead = true;
          }
      }

      const p1 = game.players[game.playerIds[0]];
      const p2 = game.players[game.playerIds[1]];

      if (p1.isDead && p2.isDead) {
          // Draw? Or current player wins/loses? Usually active player loses if they kill themselves, or draw.
          // Let's say draw logic not fully specced, but if both dead, game over.
          // If p1 dies, p2 wins.
          // If both die, it's a draw?
          // Requirements: "reduce your opponent's health to 0".
          // If I kill opponent, I win. If I kill myself, I lose.
          // If Mind Blast kills both, it's a draw.
           game.status = 'finished';
           // Handle draw? winnerId = null is fine.
           game.log.push('Game ended in a draw!');
      } else if (p1.isDead) {
          this.endGame(game, p2.id);
      } else if (p2.isDead) {
          this.endGame(game, p1.id);
      }
  }

  endGame(game: GameState, winnerId: string) {
      game.status = 'finished';
      game.winnerId = winnerId;
      game.log.push(`${game.players[winnerId].username} wins!`);
  }
}

export const gameEngine = new GameEngine();
