'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { generatePlayerId } from '@/lib/room-utils';
import { addPlayerToRoom, getRoom } from '@/lib/websocket-server';
import { useDarkMode } from '@/components/dark-mode-provider';

export default function JoinRoomPage() {
  const router = useRouter();
  const { isDark, toggleDarkMode } = useDarkMode();
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: string[] = [];

    if (!roomCode.trim()) {
      newErrors.push('Room code is required');
    } else if (roomCode.trim().length !== 6) {
      newErrors.push('Room code must be 6 characters');
    }

    if (!playerName.trim()) {
      newErrors.push('Player name is required');
    }
    if (playerName.trim().length > 20) {
      newErrors.push('Player name must be 20 characters or less');
    }

    if (newErrors.length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    const room = getRoom(roomCode.toUpperCase());
    if (!room) {
      setErrors(['Room not found. Check the code and try again.']);
      setIsLoading(false);
      return;
    }

    if (room.players.size >= 2) {
      setErrors(['This room is already full.']);
      setIsLoading(false);
      return;
    }

    const playerId = generatePlayerId();
    const success = addPlayerToRoom(roomCode.toUpperCase(), playerId, playerName.trim());

    if (success) {
      sessionStorage.setItem('playerId', playerId);
      sessionStorage.setItem('playerName', playerName.trim());
      sessionStorage.setItem('roomCode', roomCode.toUpperCase());

      router.push(`/room/${roomCode.toUpperCase()}`);
    } else {
      setErrors(['Failed to join room. Please try again.']);
      setIsLoading(false);
    }
  };

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen bg-gradient-to-b from-background to-background/95 p-4 transition-colors duration-300">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/" className="text-foreground font-bold text-xl hover:opacity-80 transition-opacity">
            ← Back
          </Link>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors duration-200"
            aria-label="Toggle dark mode"
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>

        {/* Form container */}
        <div className="max-w-md mx-auto">
          <div className="mb-8 text-center animate-slide-in">
            <h1 className="text-4xl font-bold text-foreground mb-2">🎮Join Room</h1>
            <p className="text-muted-foreground">Enter a room code to join an opponent</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error messages */}
            {errors.length > 0 && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 animate-slide-in">
                <ul className="text-sm text-destructive space-y-1">
                  {errors.map((error, idx) => (
                    <li key={idx}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Room code input */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g., ABC123"
                className="w-full px-4 py-3 bg-card border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono text-center text-xl tracking-wider transition-all duration-200"
                maxLength={6}
              />
              <p className="text-xs text-muted-foreground mt-1 text-center">
                {roomCode.length}/6
              </p>
            </div>

            {/* Player name input */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Your Name
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-4 py-3 bg-card border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all duration-200"
                maxLength={20}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {playerName.length}/20
              </p>
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-all duration-200 hover:shadow-lg disabled:opacity-50"
            >
              {isLoading ? 'Joining...' : 'Join Game'}
            </Button>
          </form>

          {/* Info box */}
          <div className="mt-8 p-4 bg-muted/50 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground text-center">
              🎮Get the room code from your opponent to join their game.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
