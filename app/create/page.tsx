'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { generateRoomCode, generatePlayerId } from '@/lib/room-utils';
import { createRoom } from '@/lib/websocket-server';
import { useDarkMode } from '@/components/dark-mode-provider';

export default function CreateRoomPage() {
  const router = useRouter();
  const { isDark, toggleDarkMode } = useDarkMode();
  const [playerName, setPlayerName] = useState('');
  const [level, setLevel] = useState('easy');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: string[] = [];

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
    
    const roomCode = generateRoomCode();
    const playerId = generatePlayerId();
    
    try {
      createRoom(roomCode, level, playerName.trim(), playerId);
      
      sessionStorage.setItem('playerId', playerId);
      sessionStorage.setItem('playerName', playerName.trim());
      sessionStorage.setItem('roomCode', roomCode);
      
      router.push(`/room/${roomCode}`);
    } catch (error) {
      setErrors(['Failed to create room. Please try again.']);
      setIsLoading(false);
    }
  };

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen lobby-bg p-4 relative overflow-hidden transition-colors duration-300">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 relative z-10">
          <Link href="/" className="text-foreground font-bold text-xl hover:opacity-80 transition-opacity drop-shadow-lg">
            ← Back
          </Link>
          <button
            onClick={toggleDarkMode}
            className="absolute top-4 right-4 p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors duration-200"
            aria-label="Toggle dark mode"
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>

        {/* Form container */}
        <div className="max-w-md mx-auto relative z-10">
          <div className="mb-8 text-center animate-slide-in">
            <h1 className="text-4xl font-bold text-foreground mb-2 drop-shadow-lg">🎮 Create Room</h1>
            <p className="text-muted-foreground font-medium drop-shadow-lg">Set up a new game and wait for an opponent</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error messages */}
            {errors.length > 0 && (
              <div className="bg-destructive-500/20 backdrop-blur-sm border border-destructive-400/50 rounded-lg p-4 animate-slide-in">
                <ul className="text-sm text-destructive-200 space-y-1 drop-shadow-lg">
                  {errors.map((error, idx) => (
                    <li key={idx}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Player name input */}
            <div>
              <label className="block text-sm font-bold text-foreground mb-2 drop-shadow-lg">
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
              <p className="text-xs text-foreground mt-1 drop-shadow-lg">
                {playerName.length}/20
              </p>
            </div>

            {/* Level selector */}
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 drop-shadow-lg">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['easy', 'medium', 'hard'].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setLevel(lv)}
                    className={`py-3 px-4 rounded-lg font-bold transition-all duration-200 capitalize drop-shadow-lg ${
                      level === lv
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-foreground ring-2 ring-white/50 scale-105 shadow-lg'
                        : 'bg-card border border-border text-foreground hover:border-white/50 hover:bg-white/20'
                    }`}
                  >
                    {lv === 'easy' ? '🟢' : lv === 'medium' ? '🟡' : '🔴'} {lv}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-foreground rounded-lg transition-all duration-300 hover:shadow-2xl disabled:opacity-50 drop-shadow-lg"
            >
              {isLoading ? '⏳ Creating...' : '✨ Create & Host'}
            </Button>
          </form>

          {/* Info box */}
          <div className="mt-8 p-4 bg-muted/50 backdrop-blur-sm rounded-lg border drop-shadow-lg">
            <p className="text-xs text-foreground/80 text-center font-medium">
              👑 You'll be the host. Your opponent can join using the room code displayed next.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
