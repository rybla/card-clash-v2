import { GameState, Card } from '@card-clash/shared';
import { api } from '../game-client';

interface Props {
  game: GameState;
  myPlayerId: string;
  onLeave: () => void;
}

export default function GameScreen({ game, myPlayerId, onLeave }: Props) {
  const me = game.players[myPlayerId];
  const opponentId = game.playerIds.find(id => id !== myPlayerId);
  const opponent = opponentId ? game.players[opponentId] : null;

  const isMyTurn = game.currentTurnPlayerId === myPlayerId;
  const winner = game.winnerId ? game.players[game.winnerId].username : null;

  const handlePlayCard = async (card: Card) => {
    if (!isMyTurn) return;
    if (me.mana < card.cost) {
      alert("Not enough mana!");
      return;
    }
    try {
      await api.performAction(game.id, myPlayerId, { type: 'PLAY_CARD', cardId: card.id });
    } catch (e: any) {
        alert(e.message);
    }
  };

  const handleEndTurn = async () => {
    if (!isMyTurn) return;
    try {
      await api.performAction(game.id, myPlayerId, { type: 'END_TURN' });
    } catch (e: any) {
        alert(e.message);
    }
  };

  if (game.status === 'finished') {
      return (
          <div style={{ textAlign: 'center', marginTop: '50px' }}>
              <h1>Game Over</h1>
              <h2>{winner ? `${winner} Wins!` : 'Draw!'}</h2>
              <button onClick={onLeave}>Back to Lobby</button>
          </div>
      );
  }

  if (game.status === 'waiting') {
      return (
          <div style={{ textAlign: 'center', marginTop: '50px' }}>
              <h1>Waiting for opponent...</h1>
              <button onClick={onLeave}>Leave</button>
          </div>
      );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '20px' }}>

      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div>Turn: {game.turn}</div>
          <button onClick={onLeave}>Leave Game</button>
      </div>

      {/* Opponent Area */}
      <div style={{ border: '1px solid red', padding: '20px', margin: '10px 0', textAlign: 'center', backgroundColor: '#c0392b' }}>
          {opponent ? (
              <>
                <h3>{opponent.username}</h3>
                <div>Health: {opponent.health}/{opponent.maxHealth}</div>
                <div>Mana: {opponent.mana}/{opponent.maxMana}</div>
                <div>Hand: {opponent.hand.length} cards</div>
                <div>Deck: {opponent.deck.length} cards</div>
              </>
          ) : (
              <h3>Opponent Disconnected?</h3>
          )}
      </div>

      {/* Game Log / Middle */}
      <div style={{ flex: 1, border: '1px solid #7f8c8d', overflowY: 'auto', padding: '10px', backgroundColor: '#34495e' }}>
          <h4>Game Log</h4>
          {game.log.map((entry, i) => <div key={i}>{entry}</div>)}
      </div>

      {/* My Area */}
      <div style={{ border: '1px solid green', padding: '20px', margin: '10px 0', backgroundColor: '#27ae60' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
                <h3>{me.username} (You)</h3>
                <div>Health: {me.health}/{me.maxHealth}</div>
                <div>Mana: {me.mana}/{me.maxMana}</div>
                <div>Deck: {me.deck.length} cards</div>
            </div>
            <div>
                {isMyTurn ? (
                    <button onClick={handleEndTurn} style={{ fontSize: '20px', padding: '10px 20px', backgroundColor: '#f1c40f', color: 'black' }}>
                        End Turn
                    </button>
                ) : (
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>Opponent's Turn</div>
                )}
            </div>
          </div>

          {/* Hand */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px', overflowX: 'auto' }}>
              {me.hand.map(card => (
                  <CardView
                    key={card.id}
                    card={card}
                    canPlay={isMyTurn && me.mana >= card.cost}
                    onPlay={() => handlePlayCard(card)}
                  />
              ))}
          </div>
      </div>
    </div>
  );
}

function CardView({ card, canPlay, onPlay }: { card: Card, canPlay: boolean, onPlay: () => void }) {
    return (
        <div
            onClick={canPlay ? onPlay : undefined}
            style={{
                width: '120px',
                height: '180px',
                border: '2px solid white',
                borderRadius: '8px',
                padding: '10px',
                backgroundColor: canPlay ? '#ecf0f1' : '#bdc3c7',
                color: 'black',
                cursor: canPlay ? 'pointer' : 'not-allowed',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flexShrink: 0,
                opacity: canPlay ? 1 : 0.7
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span>{card.name}</span>
                <span style={{ backgroundColor: '#3498db', color: 'white', borderRadius: '50%', width: '20px', height: '20px', textAlign: 'center', lineHeight: '20px' }}>
                    {card.cost}
                </span>
            </div>
            <div style={{ fontSize: '12px', flex: 1, display: 'flex', alignItems: 'center' }}>
                {card.description}
            </div>
        </div>
    );
}
