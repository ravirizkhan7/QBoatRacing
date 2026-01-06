'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { questions } from '@/data/questions';
import { getRoom, updatePlayerProgress, getWinner } from '@/lib/websocket-server';

interface GameQuestion {
  level: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface PlayerState {
  name: string;
  progress: number;
  answers: Array<{ isCorrect: boolean }>;
  streak: number;
}

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.roomCode as string;

  const [isDark, setIsDark] = useState(false);
  const [currentPlayerId, setCurrentPlayerId] = useState('');
  const [currentPlayerName, setCurrentPlayerName] = useState('');
  const [roomLevel, setRoomLevel] = useState('easy');
  const [gameQuestions, setGameQuestions] = useState<GameQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [playerStates, setPlayerStates] = useState<{ [key: string]: PlayerState }>({});
  const audioRef = useRef<HTMLAudioElement>(null);
  const [winner, setWinner] = useState<string | null>(null);

  // Initialize game
  useEffect(() => {
    const playerId = sessionStorage.getItem('playerId');
    const playerName = sessionStorage.getItem('playerName');
    const storedRoomCode = sessionStorage.getItem('roomCode');

    if (!playerId || !playerName || storedRoomCode !== roomCode) {
      router.push('/');
      return;
    }

    setCurrentPlayerId(playerId);
    setCurrentPlayerName(playerName);

    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);

    // Load room and initialize game
    const room = getRoom(roomCode);
    if (!room) {
      router.push('/');
      return;
    }

    setRoomLevel(room.level);

    // Get questions for this level and shuffle
    const levelQuestions = questions
      .filter(q => q.level === room.level)
      .sort(() => Math.random() - 0.5);
    setGameQuestions(levelQuestions);

    // Initialize player states
    const states: { [key: string]: PlayerState } = {};
    room.players.forEach(player => {
      states[player.id] = {
        name: player.name,
        progress: 0,
        answers: [],
        streak: 0,
      };
    });
    setPlayerStates(states);

    // Play ambient audio
    if (audioRef.current) {
      audioRef.current.volume = 0.3;
      audioRef.current.play().catch(() => {
        // Audio play might be blocked by browser
      });
    }
  }, [roomCode, router]);

  // Polling loop to fetch updated room data and sync player progress
  useEffect(() => {
    if (!roomCode) return;
    
    const pollInterval = setInterval(() => {
      const room = getRoom(roomCode);
      if (!room) return;

      // Update player states from room data
      setPlayerStates(prevStates => {
        const updatedStates: { [key: string]: PlayerState } = {};
        room.players.forEach(player => {
          updatedStates[player.id] = {
            name: player.name,
            progress: player.progress,
            answers: player.answers,
            streak: prevStates[player.id]?.streak || 0, // Streak is only for local calculation
          };
        });
        return updatedStates;
      });
    }, 300);

    return () => clearInterval(pollInterval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check for winner
  useEffect(() => {
    const checkWinner = setInterval(() => {
      const gameWinner = getWinner(roomCode);
      if (gameWinner) {
        setWinner(gameWinner.id);
        clearInterval(checkWinner);
      }
    }, 300);

    return () => clearInterval(checkWinner);
  }, [roomCode]);

  // Redirect when winner is found
  useEffect(() => {
    if (winner) {
      setTimeout(() => {
        router.push(`/finish/${roomCode}`);
      }, 1500);
    }
  }, [winner, roomCode, router]);

  const toggleDarkMode = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

  const handleAnswerSelect = (option: string) => {
    if (answered) return;
    setSelectedAnswer(option);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer || answered) return;

    const currentQuestion = gameQuestions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.answer;

    // Update answer record
    const currentState = playerStates[currentPlayerId];
    const newAnswers = [...currentState.answers, { isCorrect }];

    // Calculate streak BEFORE updating
    const currentStreak = currentState.streak;
    const newStreak = isCorrect ? currentStreak + 1 : 0;

    // Calculate progress and streak bonus
    let progressIncrease = 0;

    if (isCorrect) {
      // Base point untuk jawaban benar
      progressIncrease = 10;
      
      // Bonus streak: jika sudah 3x atau lebih berturut-turut benar, dapat bonus 2x (total jadi 20)
      if (newStreak >= 3) {
        progressIncrease = 20; // Bonus x2 terus berlanjut
        setFeedback('Correct! 🔥 STREAK BONUS x2!');
      } else {
        setFeedback('Correct!');
      }
    } else {
      setFeedback('Wrong!');
      
      // Penalty: jika salah 2x berturut-turut (streak = 0 dan jawaban sebelumnya juga salah)
      if (currentStreak === 0 && newAnswers.length >= 2) {
        const prevAnswer = newAnswers[newAnswers.length - 2];
        if (!prevAnswer.isCorrect) {
          progressIncrease = -5;
        }
      }
    }

    const newProgress = Math.max(0, Math.min(100, currentState.progress + progressIncrease));

    // Update player state dengan streak yang baru
    const updatedStates = {
      ...playerStates,
      [currentPlayerId]: {
        ...currentState,
        progress: newProgress,
        answers: newAnswers,
        streak: newStreak, // Update streak dengan nilai baru
      },
    };
    setPlayerStates(updatedStates);

    // Update game data - this saves to localStorage
    updatePlayerProgress(roomCode, currentPlayerId, newProgress, {
      questionIndex: currentQuestionIndex,
      selected: selectedAnswer,
      correct: currentQuestion.answer,
      isCorrect: isCorrect,
    });

    // Show feedback
    setAnswered(true);

    // Move to next question
    setTimeout(() => {
      if (currentQuestionIndex < gameQuestions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        setSelectedAnswer(null);
        setAnswered(false);
        setFeedback('');
      } else {
        // Loop back to start
        setCurrentQuestionIndex(0);
        setSelectedAnswer(null);
        setAnswered(false);
        setFeedback('');
      }
    }, 1500);
  };

  if (winner) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <main className="min-h-screen bg-gradient-to-b from-background to-background/95 flex items-center justify-center p-4">
          <div className="text-center">
            <div className="mb-6 text-6xl animate-bounce">🎉</div>
            <h1 className="text-4xl font-bold text-foreground mb-2">
              {winner === currentPlayerId ? 'You Won!' : 'Game Over'}
            </h1>
            <p className="text-muted-foreground mb-6">
              {winner === currentPlayerId
                ? playerStates[currentPlayerId]?.name
                : Object.values(playerStates).find(p => p.name !== currentPlayerName)?.name}{' '}
              finished first!
            </p>
            <p className="text-sm text-muted-foreground">Redirecting to results...</p>
          </div>
        </main>
      </div>
    );
  }

  if (gameQuestions.length === 0) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <main className="min-h-screen bg-gradient-to-b from-background to-background/95 flex items-center justify-center p-4">
          <p className="text-muted-foreground">Loading game...</p>
        </main>
      </div>
    );
  }

  const currentQuestion = gameQuestions[currentQuestionIndex];
  const currentState = playerStates[currentPlayerId];
  const otherPlayerId = Object.keys(playerStates).find(id => id !== currentPlayerId);
  const otherState = otherPlayerId ? playerStates[otherPlayerId] : null;

  return (
    <div className={isDark ? 'dark' : ''}>
      <audio ref={audioRef} src="/sounds/ocean.mp3" loop />
      <main className="min-h-screen game-bg-animated p-4 relative">
        {/* Animated blob elements */}
        
        {/* Content overlay */}
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-foreground font-bold text-lg">Room: {roomCode}</div>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors"
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>

        {/* Race track visualization */}
        <div className="max-w-4xl mx-auto mb-8">
          {/* Player 1 track */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-foreground">{currentPlayerName}</p>
              <p className="text-sm font-bold text-primary">{Math.round(currentState?.progress || 0)}%</p>
            </div>
            <div className="relative h-16 bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 border-2 border-primary rounded-lg overflow-hidden">
              {/* Gelombang laut animasi */}
              <div
                className={cn(
                  "absolute left-0 top-1/2 w-full h-8 pointer-events-none",
                  feedback.includes('Correct') ? "animate-wave-correct" : "animate-wave-static"
                )}
                style={{
                  background: "url('data:image/svg+xml;utf8,<svg width='100%' height='32' xmlns='http://www.w3.org/2000/svg'><path d='M0 16 Q 25 32 50 16 T 100 16 T 150 16 T 200 16 T 250 16 T 300 16 T 350 16 T 400 16 T 450 16 T 500 16' stroke='white' stroke-width='4' fill='none'/></svg>') repeat-x",
                  backgroundSize: '200px 32px',
                  height: '32px',
                  zIndex: 1,
                }}
              />
              {/* Kapal di atas gelombang */}
              <div
                className="absolute top-0 h-12 flex items-center"
                style={{
                  left: `calc(${currentState?.progress || 0}% - 24px)`,
                  zIndex: 2,
                  transition: 'left 0.5s cubic-bezier(.4,2,.3,1)',
                }}
              >
                <span className="text-4xl animate-float drop-shadow-glow">🚤</span>
              </div>
            </div>
          </div>

          {/* Player 2 track */}
          {otherState && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-foreground">{otherState.name}</p>
                <p className="text-sm font-bold text-secondary">{Math.round(otherState.progress)}%</p>
              </div>
              <div className="relative h-16 bg-gradient-to-r from-blue-200 via-blue-300 to-blue-400 border-2 border-secondary rounded-lg overflow-hidden">
                {/* Gelombang laut animasi */}
                <div
                  className={cn(
                    "absolute left-0 top-1/2 w-full h-8 pointer-events-none",
                    feedback.includes('Correct') ? "animate-wave-correct" : "animate-wave-static"
                  )}
                  style={{
                    background: "url('data:image/svg+xml;utf8,<svg width='100%' height='32' xmlns='http://www.w3.org/2000/svg'><path d='M0 16 Q 25 32 50 16 T 100 16 T 150 16 T 200 16 T 250 16 T 300 16 T 350 16 T 400 16 T 450 16 T 500 16' stroke='white' stroke-width='4' fill='none'/></svg>') repeat-x",
                    backgroundSize: '200px 32px',
                    height: '32px',
                    zIndex: 1,
                  }}
                />
                {/* Kapal di atas gelombang */}
                <div
                  className="absolute top-0 h-12 flex items-center"
                  style={{
                    left: `calc(${otherState.progress}% - 24px)`,
                    zIndex: 2,
                    transition: 'left 0.5s cubic-bezier(.4,2,.3,1)',
                  }}
                >
                  <span className="text-4xl animate-float drop-shadow-glow">🚤</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Question section */}
        <div className="max-w-2xl mx-auto">
          <div className="mb-6 p-6 bg-card border-2 border-primary/30 rounded-xl animate-slide-in">
            {/* Question counter */}
            <p className="text-xs text-muted-foreground mb-3 animate-float">
              Question {currentQuestionIndex + 1} of {gameQuestions.length}
            </p>

            {/* Question text */}
            <h2 className="text-2xl font-bold text-foreground mb-6 text-balance animate-wave">
              {currentQuestion.question}
            </h2>

            {/* Streak indicator */}
            {currentState?.streak > 0 && (
              <div className={cn(
                "mb-4 inline-block px-3 py-1 border rounded-full animate-float",
                currentState.streak >= 3 ? "bg-orange-500/20 border-orange-500" : "bg-accent/20 border-accent"
              )}>
                <p className={cn(
                  "text-sm font-semibold",
                  currentState.streak >= 3 ? "text-orange-500" : "text-accent"
                )}>
                  🔥 {currentState.streak} Streak 
                  {currentState.streak === 2 && ' - One more for BONUS!'}
                  {currentState.streak >= 3 && ' - BONUS ACTIVE!'}
                </p>
              </div>
            )}

            {/* Feedback message */}
            {feedback && (
              <div
                className={`mb-4 p-3 rounded-lg text-center font-semibold animate-scale-pulse ${
                  feedback.includes('Correct')
                    ? 'bg-accent/20 text-accent'
                    : 'bg-destructive/20 text-destructive'
                }`}
              >
                {feedback}
                {feedback.includes('Correct') && (
                  <span className="ml-2 animate-bounce">{feedback.includes('BONUS') ? '🎉🔥' : '🎉'}</span>
                )}
                {feedback === 'Wrong!' && (
                  <span className="ml-2 animate-shake">❌</span>
                )}
              </div>
            )}
          </div>

          {/* Answer options */}
          <div className="space-y-3 mb-6">
            {currentQuestion.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswerSelect(option)}
                disabled={answered}
                className={cn(
                  "w-full p-4 text-left rounded-lg border-2 font-semibold transition-all relative",
                  selectedAnswer === option
                    ? answered
                      ? option === currentQuestion.answer
                        ? "border-accent bg-accent/20 text-accent animate-scale-pulse"
                        : "border-destructive bg-destructive/20 text-destructive animate-shake"
                      : "border-primary bg-primary/10 text-foreground animate-shimmer"
                    : answered && option === currentQuestion.answer
                    ? "border-accent bg-accent/20 text-accent animate-scale-pulse"
                    : "border-border bg-card text-foreground hover:border-primary/50 hover:animate-float"
                )}
                style={{
                  boxShadow:
                    selectedAnswer === option && answered && option === currentQuestion.answer
                      ? '0 0 16px 4px var(--accent)' :
                    selectedAnswer === option && answered && option !== currentQuestion.answer
                      ? '0 0 16px 4px var(--destructive)' : 'none',
                }}
              >
                {option}
                {/* Confetti for correct answer */}
                {selectedAnswer === option && answered && option === currentQuestion.answer && (
                  <span className="absolute right-4 top-2 text-2xl animate-bounce">🎉</span>
                )}
                {/* Shake for wrong answer */}
                {selectedAnswer === option && answered && option !== currentQuestion.answer && (
                  <span className="absolute right-4 top-2 text-2xl animate-shake">❌</span>
                )}
              </button>
            ))}
          </div>

          {/* Explanation (shown after answer) */}
          {answered && (
            <div className="mb-6 p-4 bg-muted/50 rounded-lg border border-border">
              <p className="text-xs text-muted-foreground font-semibold mb-1">Explanation</p>
              <p className="text-sm text-foreground">{currentQuestion.explanation}</p>
            </div>
          )}

          {/* Submit button */}
          <Button
            onClick={handleSubmitAnswer}
            disabled={!selectedAnswer || answered}
            className="w-full h-12 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {answered ? 'Next Question...' : 'Submit Answer'}
          </Button>
        </div>
      </main>
    </div>
  );
}