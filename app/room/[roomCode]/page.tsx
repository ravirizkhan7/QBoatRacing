'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getRoom, setPlayerReady, startGame } from '@/lib/websocket-server';

interface Player {
  id: string;
  name: string;
  isReady: boolean;
  isHost: boolean;
}

export default function LobbyPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.roomCode as string;
  
  const [isDark, setIsDark] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayerId, setCurrentPlayerId] = useState('');
  const [currentPlayerName, setCurrentPlayerName] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [roomLevel, setRoomLevel] = useState('easy');
  const [error, setError] = useState('');
  const [gameStarting, setGameStarting] = useState(false);

  // Initialize room and player data
  useEffect(() => {
    const playerId = sessionStorage.getItem('playerId');
    const playerName = sessionStorage.getItem('playerName');
    const storedRoomCode = sessionStorage.getItem('roomCode');

    if (!playerId || !playerName || storedRoomCode !== roomCode) {
      setError('Invalid room access');
      router.push('/');
      return;
    }

    setCurrentPlayerId(playerId);
    setCurrentPlayerName(playerName);

    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);

    // Load room data
    const room = getRoom(roomCode);
    if (!room) {
      setError('Room not found');
      router.push('/');
      return;
    }

    setRoomLevel(room.level);

    // Convert room players to array
    const playerArray = Array.from(room.players.values()).map(p => ({
      id: p.id,
      name: p.name,
      isReady: p.isReady,
      isHost: p.isHost,
    }));
    setPlayers(playerArray);
  }, [roomCode, router]);

  // Simulate real-time updates with polling
  useEffect(() => {
    const interval = setInterval(() => {
      const room = getRoom(roomCode);
      if (room) {
        const playerArray = Array.from(room.players.values()).map(p => ({
          id: p.id,
          name: p.name,
          isReady: p.isReady,
          isHost: p.isHost,
        }));
        setPlayers(playerArray);

        // Check if game has started
        if (room.started) {
          router.push(`/game/${roomCode}`);
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [roomCode, router]);

  const toggleDarkMode = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

  const handleReady = () => {
    const newReadyStatus = !isReady;
    setIsReady(newReadyStatus);
    setPlayerReady(roomCode, currentPlayerId, newReadyStatus);

    // Update local player list
    const room = getRoom(roomCode);
    if (room) {
      const playerArray = Array.from(room.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        isReady: p.isReady,
        isHost: p.isHost,
      }));
      setPlayers(playerArray);
    }
  };

  const handleStartGame = () => {
    // Check if both players are ready
    const allReady = players.every(p => p.isReady);
    if (!allReady) {
      setError('Both players must be ready to start');
      return;
    }

    setGameStarting(true);
    startGame(roomCode);

    // Simulate a small delay for better UX
    setTimeout(() => {
      router.push(`/game/${roomCode}`);
    }, 300);
  };

  const isHost = players.find(p => p.id === currentPlayerId)?.isHost || false;
  const otherPlayer = players.find(p => p.id !== currentPlayerId);
  const currentPlayer = players.find(p => p.id === currentPlayerId);
  const bothReady = players.length === 2 && players.every(p => p.isReady);

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen bg-gradient-to-b from-background to-background/95 p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/" className="text-foreground font-bold text-xl hover:opacity-80">
            ← Back
          </Link>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors"
            aria-label="Toggle dark mode"
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>

        {/* Error state */}
        {error && (
          <div className="max-w-2xl mx-auto mb-6 bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <p className="text-destructive text-center">{error}</p>
          </div>
        )}

        {/* Main container */}
        <div className="max-w-2xl mx-auto">
          {/* Room info */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-2">Waiting for Players</h1>
            <div className="flex items-center justify-center gap-3 mt-4">
              <div className="px-4 py-2 bg-card border border-border rounded-lg">
                <p className="text-xs text-muted-foreground">Room Code</p>
                <p className="text-2xl font-mono font-bold text-primary">{roomCode}</p>
              </div>
              <div className="px-4 py-2 bg-card border border-border rounded-lg">
                <p className="text-xs text-muted-foreground">Difficulty</p>
                <p className="text-lg font-semibold text-accent capitalize">{roomLevel}</p>
              </div>
            </div>
          </div>

          {/* Players display */}
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            {/* Player 1 */}
            <div className={`p-6 rounded-xl border-2 transition-all ${
              currentPlayer?.isReady
                ? 'bg-accent/10 border-accent'
                : 'bg-card border-border'
            }`}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
                  {currentPlayerName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{currentPlayerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {isHost ? 'Host' : 'Player'}
                  </p>
                </div>
              </div>

              <div className={`flex items-center gap-2 mb-4 ${
                currentPlayer?.isReady ? 'text-accent' : 'text-muted-foreground'
              }`}>
                <div className={`w-3 h-3 rounded-full ${
                  currentPlayer?.isReady ? 'bg-accent' : 'bg-muted'
                }`} />
                <span className="text-sm font-medium">
                  {currentPlayer?.isReady ? 'Ready' : 'Not Ready'}
                </span>
              </div>

              {!isHost && (
                <Button
                  onClick={handleReady}
                  className={`w-full ${
                    isReady
                      ? 'bg-accent hover:bg-accent/90 text-accent-foreground'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  {isReady ? 'Cancel' : 'Ready'}
                </Button>
              )}
            </div>

            {/* Player 2 */}
            <div className={`p-6 rounded-xl border-2 transition-all ${
              otherPlayer?.isReady && otherPlayer
                ? 'bg-accent/10 border-accent'
                : 'bg-card border-border'
            }`}>
              {otherPlayer ? (
                <>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-bold text-lg">
                      {otherPlayer.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{otherPlayer.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {otherPlayer.isHost ? 'Host' : 'Player'}
                      </p>
                    </div>
                  </div>

                  <div className={`flex items-center gap-2 ${
                    otherPlayer.isReady ? 'text-accent' : 'text-muted-foreground'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      otherPlayer.isReady ? 'bg-accent' : 'bg-muted'
                    }`} />
                    <span className="text-sm font-medium">
                      {otherPlayer.isReady ? 'Ready' : 'Not Ready'}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3 animate-pulse">
                    <span className="text-muted-foreground">?</span>
                  </div>
                  <p className="text-muted-foreground font-medium">Waiting for opponent...</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Share the room code above
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Start button (Host only) */}
          {isHost && (
            <Button
              onClick={handleStartGame}
              disabled={!bothReady || gameStarting}
              className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {gameStarting ? 'Starting Game...' : bothReady ? 'Start Game' : 'Waiting for Player 2'}
            </Button>
          )}

          {/* Status message (Player 2) */}
          {!isHost && (
            <div className="p-4 bg-muted/50 rounded-lg border border-border text-center">
              <p className="text-sm text-muted-foreground">
                {isReady ? 'You are ready. Waiting for host to start...' : 'Click Ready when you are prepared to play'}
              </p>
            </div>
          )}

          {/* Player count indicator */}
          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              Players Connected: {players.length}/2
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
