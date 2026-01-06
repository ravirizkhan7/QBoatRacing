'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getRoom } from '@/lib/websocket-server';
import { questions } from '@/data/questions';

interface AnswerRecord {
  questionIndex: number;
  selected: string;
  correct: string;
  isCorrect: boolean;
}

interface PlayerResult {
  name: string;
  progress: number;
  answers: AnswerRecord[];
  isWinner: boolean;
}

export default function FinishPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.roomCode as string;

  const [isDark, setIsDark] = useState(false);
  const [currentPlayerId, setCurrentPlayerId] = useState('');
  const [currentPlayerName, setCurrentPlayerName] = useState('');
  const [results, setResults] = useState<{ [key: string]: PlayerResult }>({});
  const [selectedTab, setSelectedTab] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    const playerId = sessionStorage.getItem('playerId');
    const playerName = sessionStorage.getItem('playerName');
    const storedRoomCode = sessionStorage.getItem('roomCode');

    if (!playerId || !playerName || storedRoomCode !== roomCode) {
      setError('Invalid access');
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
      setError('Game data not found');
      router.push('/');
      return;
    }

    // Build results from room players
    const resultData: { [key: string]: PlayerResult } = {};
    let maxProgress = 0;

    room.players.forEach(player => {
      const correctCount = player.answers.filter(a => a.isCorrect).length;
      resultData[player.id] = {
        name: player.name,
        progress: player.progress,
        answers: player.answers,
        isWinner: false,
      };
      maxProgress = Math.max(maxProgress, player.progress);
    });

    // Mark winner(s)
    Object.values(resultData).forEach(result => {
      if (result.progress >= maxProgress && maxProgress >= 100) {
        result.isWinner = true;
      }
    });

    setResults(resultData);
    setSelectedTab(playerId);
  }, [roomCode, router]);

  const toggleDarkMode = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

  const handlePlayAgain = () => {
    sessionStorage.clear();
    router.push('/');
  };

  if (error) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <main className="min-h-screen bg-gradient-to-b from-background to-background/95 flex flex-col items-center justify-center p-4">
          <p className="text-destructive mb-6">{error}</p>
          <Link href="/">
            <Button>Back to Home</Button>
          </Link>
        </main>
      </div>
    );
  }

  const currentResult = results[selectedTab];
  const playerIds = Object.keys(results);
  const winner = Object.values(results).find(r => r.isWinner);

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen bg-gradient-to-b from-background to-background/95 p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div />
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors"
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>

        {/* Winner announcement */}
        <div className="max-w-2xl mx-auto mb-8 text-center">
          <div className="mb-4 text-6xl animate-bounce">🏆</div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Game Finished!</h1>
          {winner && (
            <p className="text-xl text-accent font-semibold">
              {winner.name} won with {Math.round(winner.progress)}% progress!
            </p>
          )}
        </div>

        {/* Results tabs */}
        <div className="max-w-4xl mx-auto">
          {/* Tab buttons */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {playerIds.map(playerId => {
              const result = results[playerId];
              return (
                <button
                  key={playerId}
                  onClick={() => setSelectedTab(playerId)}
                  className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                    selectedTab === playerId
                      ? 'bg-primary text-primary-foreground ring-2 ring-primary/50'
                      : 'bg-card border border-border text-foreground hover:border-primary/50'
                  }`}
                >
                  {result.name}
                  {result.isWinner && ' 👑'}
                </button>
              );
            })}
          </div>

          {/* Summary stats */}
          {currentResult && (
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="p-4 bg-card border border-border rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">Progress</p>
                <p className="text-3xl font-bold text-primary">
                  {Math.round(currentResult.progress)}%
                </p>
              </div>
              <div className="p-4 bg-card border border-border rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">Correct</p>
                <p className="text-3xl font-bold text-accent">
                  {currentResult.answers.filter(a => a.isCorrect).length}
                </p>
              </div>
              <div className="p-4 bg-card border border-border rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">Accuracy</p>
                <p className="text-3xl font-bold text-secondary">
                  {currentResult.answers.length > 0
                    ? Math.round(
                        (currentResult.answers.filter(a => a.isCorrect).length /
                          currentResult.answers.length) *
                          100
                      )
                    : 0}
                  %
                </p>
              </div>
            </div>
          )}

          {/* Answer review */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-4">Answer Review</h2>
            <div className="space-y-3">
              {currentResult?.answers.map((answer, idx) => {
                const question = questions[answer.questionIndex];
                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-lg border-l-4 ${
                      answer.isCorrect
                        ? 'bg-accent/10 border-l-accent'
                        : 'bg-destructive/10 border-l-destructive'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">
                        {answer.isCorrect ? '✓' : '✗'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground mb-2">
                          {question.question}
                        </p>
                        <div className="space-y-1 text-sm">
                          <p>
                            <span className="text-muted-foreground">Your answer: </span>
                            <span
                              className={
                                answer.isCorrect
                                  ? 'text-accent font-semibold'
                                  : 'text-destructive font-semibold'
                              }
                            >
                              {answer.selected}
                            </span>
                          </p>
                          {!answer.isCorrect && (
                            <p>
                              <span className="text-muted-foreground">Correct: </span>
                              <span className="text-accent font-semibold">
                                {answer.correct}
                              </span>
                            </p>
                          )}
                          <p className="text-muted-foreground italic mt-2">
                            {question.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 mb-8">
            <Button
              onClick={handlePlayAgain}
              className="flex-1 h-12 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg"
            >
              Play Again
            </Button>
            <Link href="/" className="flex-1">
              <Button
                variant="outline"
                className="w-full h-12 text-lg font-semibold border-2 border-foreground text-foreground hover:bg-foreground"
              >
                Home
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
