import { User } from '@card-clash/shared';
import { useEffect, useState } from 'react';
import { api, gameWS } from '../game-client';
import { GameState } from '@card-clash/shared';

interface Props {
  user: User;
  onCreateGame: () => void;
  onJoinGame: (gameId: string) => void;
}

export default function LobbyScreen({ user, onCreateGame, onJoinGame }: Props) {
  const [games, setGames] = useState<GameState[]>([]);

  useEffect(() => {
    // Fetch initial games
    api.getLobbyGames().then(setGames).catch(console.error);

    const unsubscribe = gameWS.subscribe((data) => {
      if (data.type === 'LOBBY_UPDATE') {
        setGames(data.games);
      }
    });
    return unsubscribe;
  }, []);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Lobby</h1>
      <p>Welcome, {user.username}</p>
      <div style={{ marginBottom: '20px' }}>
        <button onClick={onCreateGame}>Create New Game</button>
      </div>

      <h2>Open Games</h2>
      {games.length === 0 ? <p>No games available.</p> : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {games.map(game => (
            <li key={game.id} style={{ border: '1px solid #ccc', padding: '10px', marginBottom: '10px' }}>
               Game {game.id.slice(0, 8)} - {game.players && Object.values(game.players)[0]?.username}'s Game
               <button onClick={() => onJoinGame(game.id)} style={{ marginLeft: '10px' }}>Join</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
