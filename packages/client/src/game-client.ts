import { ActionType, GameState, User } from '@card-clash/shared';

const API_BASE = '/api';

export const api = {
  async login(username: string): Promise<User> {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async getLobbyGames(): Promise<GameState[]> {
    const res = await fetch(`${API_BASE}/games`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async createGame(userId: string): Promise<GameState> {
    const res = await fetch(`${API_BASE}/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async joinGame(gameId: string, userId: string): Promise<GameState> {
    const res = await fetch(`${API_BASE}/games/${gameId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async performAction(gameId: string, userId: string, action: ActionType): Promise<GameState> {
    const res = await fetch(`${API_BASE}/games/${gameId}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }
};

type WSListener = (data: any) => void;

export class GameWebSocket {
  private ws: WebSocket | null = null;
  private listeners: Set<WSListener> = new Set();

  connect(userId: string) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host; // Vite proxy handles /ws
    // In dev: localhost:5173 -> proxy -> localhost:3000
    // But proxy only handles /ws path if I configure it. I did.
    // However, `new WebSocket('/ws')` is not valid. Needs full URL.
    // Or `new WebSocket('ws://' + host + '/ws')`.
    // Wait, Vite proxy forwards `http://localhost:5173/ws` to `ws://localhost:3000`.
    // So I should use `ws://localhost:5173/ws`.

    this.ws = new WebSocket(`${protocol}//${host}/ws`);

    this.ws.onopen = () => {
      console.log('WS Connected');
      this.ws?.send(JSON.stringify({ type: 'LOGIN', userId }));
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.notify(data);
      } catch (e) {
        console.error('WS Parse Error', e);
      }
    };

    this.ws.onclose = () => {
      console.log('WS Closed');
    };
  }

  subscribe(listener: WSListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(data: any) {
    this.listeners.forEach(l => l(data));
  }
}

export const gameWS = new GameWebSocket();
