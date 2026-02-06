import { useState, useEffect } from 'react';
import { User, GameState } from '@card-clash/shared';
import { api, gameWS } from './game-client';
import LoginScreen from './components/LoginScreen';
import LobbyScreen from './components/LobbyScreen';
import GameScreen from './components/GameScreen';

type Screen = 'LOGIN' | 'LOBBY' | 'GAME';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>('LOGIN');
  const [activeGame, setActiveGame] = useState<GameState | null>(null);

  useEffect(() => {
    if (user) {
      gameWS.connect(user.id);

      const unsubscribe = gameWS.subscribe((data) => {
        if (data.type === 'GAME_UPDATE') {
          setActiveGame(data.game);
          setScreen('GAME');
        }
      });
      return unsubscribe;
    }
  }, [user]);

  const handleLogin = async (username: string) => {
    try {
      const u = await api.login(username);
      setUser(u);
      setScreen('LOBBY');
    } catch (e) {
      alert('Login failed');
    }
  };

  const handleCreateGame = async () => {
    if (!user) return;
    try {
      const game = await api.createGame(user.id);
      setActiveGame(game);
      setScreen('GAME');
    } catch (e) {
      alert('Failed to create game');
    }
  };

  const handleJoinGame = async (gameId: string) => {
    if (!user) return;
    try {
      const game = await api.joinGame(gameId, user.id);
      setActiveGame(game);
      setScreen('GAME');
    } catch (e) {
      alert('Failed to join game');
    }
  };

  const handleLeaveGame = () => {
      // For now just clear state, maybe need API call if we want to handle forfeits
      setActiveGame(null);
      setScreen('LOBBY');
  };

  if (!user || screen === 'LOGIN') {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (screen === 'GAME' && activeGame && user) {
    return (
      <GameScreen
        game={activeGame}
        myPlayerId={user.id}
        onLeave={handleLeaveGame}
      />
    );
  }

  return (
    <LobbyScreen
      user={user}
      onCreateGame={handleCreateGame}
      onJoinGame={handleJoinGame}
    />
  );
}

export default App;
