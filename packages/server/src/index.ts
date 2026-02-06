import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { WebSocketServer, WebSocket } from 'ws';
import { userManager } from './managers/UserManager';
import { gameManager } from './managers/GameManager';
import { gameEngine } from './game/GameEngine';
import { GameState } from '@card-clash/shared';

const app = new Hono();

app.use('/*', cors());

// --- API Routes ---

// Login
app.post('/api/login',
  zValidator('json', z.object({
    username: z.string().min(1)
  })),
  (c) => {
    const { username } = c.req.valid('json');
    const user = userManager.createUser(username);
    return c.json(user);
  }
);

// Get Lobby Games
app.get('/api/games', (c) => {
  const games = gameManager.getLobbyGames();
  return c.json(games);
});

// Create Game
app.post('/api/games',
  zValidator('json', z.object({
    userId: z.string()
  })),
  (c) => {
    const { userId } = c.req.valid('json');
    const user = userManager.getUser(userId);
    if (!user) return c.json({ error: 'User not found' }, 404);

    const game = gameManager.createGame(user);
    broadcastLobbyUpdate();
    return c.json(game);
  }
);

// Join Game
app.post('/api/games/:id/join',
  zValidator('json', z.object({
    userId: z.string()
  })),
  (c) => {
    const gameId = c.req.param('id');
    const { userId } = c.req.valid('json');

    const user = userManager.getUser(userId);
    if (!user) return c.json({ error: 'User not found' }, 404);

    try {
      const game = gameManager.joinGame(gameId, user);
      broadcastGameUpdate(game);
      broadcastLobbyUpdate();
      return c.json(game);
    } catch (e: any) {
      return c.json({ error: e.message }, 400);
    }
  }
);

// Game Action
app.post('/api/games/:id/action',
  zValidator('json', z.object({
    userId: z.string(),
    action: z.union([
        z.object({ type: z.literal('PLAY_CARD'), cardId: z.string() }),
        z.object({ type: z.literal('END_TURN') })
    ])
  })),
  (c) => {
    const gameId = c.req.param('id');
    const { userId, action } = c.req.valid('json');

    const game = gameManager.getGame(gameId);
    if (!game) return c.json({ error: 'Game not found' }, 404);

    try {
        if (action.type === 'PLAY_CARD') {
            gameEngine.playCard(game, userId, action.cardId);
        } else if (action.type === 'END_TURN') {
            gameEngine.endTurn(game, userId);
        }

        broadcastGameUpdate(game);
        return c.json(game);
    } catch (e: any) {
        return c.json({ error: e.message }, 400);
    }
  }
);

// --- WebSocket Server ---

const port = 3000;
console.log(`Server starting on port ${port}`);

const server = serve({
  fetch: app.fetch,
  port
});

const wss = new WebSocketServer({ server: server as any, path: '/ws' });

const clients = new Map<string, WebSocket>(); // userId -> WebSocket

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      if (data.type === 'LOGIN') {
        const userId = data.userId;
        if (userId) {
          clients.set(userId, ws);
          console.log(`User ${userId} connected via WS`);
        }
      }
    } catch (e) {
      console.error('Invalid WS message', e);
    }
  });

  ws.on('close', () => {
    // Remove client
    for (const [uid, clientWs] of clients.entries()) {
        if (clientWs === ws) {
            clients.delete(uid);
            break;
        }
    }
  });
});

function broadcastLobbyUpdate() {
    const games = gameManager.getLobbyGames();
    const message = JSON.stringify({ type: 'LOBBY_UPDATE', games });
    for (const client of clients.values()) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

function broadcastGameUpdate(game: GameState) {
    const message = JSON.stringify({ type: 'GAME_UPDATE', game });
    for (const pid of game.playerIds) {
        const client = clients.get(pid);
        if (client && client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}
