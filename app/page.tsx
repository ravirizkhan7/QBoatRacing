'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useDarkMode } from '@/components/dark-mode-provider';

export default function HomePage() {
  const { isDark, toggleDarkMode } = useDarkMode();

  return (
    <div className={isDark ? 'dark' : ''}>
      <main className="min-h-screen lobby-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
        
        {/* Dark mode toggle */}
        <button
          onClick={toggleDarkMode}
          className="absolute top-4 right-4 p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors duration-200"
          aria-label="Toggle dark mode"
        >
          {isDark ? '🌙' : '☀️'}
        </button>

        <div className="w-full max-w-2xl text-center relative z-10">
          {/* Header with glow effect */}
          <div className="mb-16 animate-slide-in">
            <div className="mb-8 inline-block float-3d">
              <div className="text-7xl md:text-8xl drop-shadow-2xl">🚤</div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-3 text-balance leading-tight">
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                QBoat
              </span>
              <span className="text-foreground">&nbsp;Racing</span>
            </h1>
            <p className="text-xl md:text-2xl drop-shadow-lg text-lg text-muted-foreground font-medium">
              Race against friends by answering quiz questions
            </p>
          </div>

          {/* 3D Boat animation */}
          <div className="mb-16 flex justify-center">
            <div className="w-32 h-32 animate-float drop-shadow-2xl relative">
              <svg viewBox="0 0 200 200" className="w-full h-full filter drop-shadow-lg">
                {/* Water waves with depth */}
                <defs>
                  <linearGradient id="waterGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" style={{ stopColor: 'rgba(79, 172, 254, 0.6)', stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: 'rgba(79, 172, 254, 0.2)', stopOpacity: 1 }} />
                  </linearGradient>
                  <filter id="shadow">
                    <feDropShadow dx="2" dy="2" stdDeviation="3" floodOpacity="0.3" />
                  </filter>
                </defs>
                
                {/* Water waves */}
                <path d="M0 150 Q50 140 100 150 T200 150" stroke="url(#waterGradient)" strokeWidth="3" fill="none" className="animate-wave" filter="url(#shadow)" />
                <path d="M0 165 Q50 155 100 165 T200 165" stroke="rgba(79, 172, 254, 0.3)" strokeWidth="2" fill="none" opacity="0.6" />
                
                {/* Boat hull */}
                <ellipse cx="100" cy="130" rx="50" ry="18" fill="rgba(240, 147, 251, 0.9)" filter="url(#shadow)" />
                <path d="M50 130 L100 150 L150 130" fill="rgba(240, 147, 251, 0.7)" />
                
                {/* Boat sail */}
                <polygon points="100,130 75,70 125,70" fill="rgba(99, 102, 241, 0.95)" filter="url(#shadow)" />
                
                {/* Mast */}
                <rect x="98" y="55" width="4" height="80" fill="rgba(200, 200, 200, 0.8)" />
              </svg>
            </div>
          </div>

          {/* Main buttons with 3D hover effect */}
          <div className="space-y-4 mb-12 max-w-sm mx-auto">
            <div className="lobby-card-3d">
              <div className="lobby-card-inner">
                <Link href="/create" className="block">
                  <Button className="w-full h-16 text-xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-2xl transition-all duration-300 hover:scale-110 hover:shadow-2xl transform hover:-translate-y-2 drop-shadow-lg">
                    ✨ Create Room
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lobby-card-3d">
              <div className="lobby-card-inner">
                <Link href="/join" className="block">
                  <Button className="w-full h-16 text-xl font-bold bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 text-white rounded-2xl transition-all duration-300 hover:scale-110 hover:shadow-2xl transform hover:-translate-y-2 drop-shadow-lg border-0">
                    🎮 Join Room
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Features showcase */}
          <div className="grid grid-cols-3 gap-4 mb-12 max-w-sm mx-auto">
            <div className="p-4 bg-card backdrop-blur-sm rounded-xl border hover:border-white/40 transition-all duration-300 hover:bg-white/20">
              <div className="text-3xl mb-2">⚡</div>
              <p className="text-sm text-muted-foreground font-semibold">Real-time</p>
            </div>
            <div className="p-4 bg-card backdrop-blur-sm rounded-xl border hover:border-white/40 transition-all duration-300 hover:bg-white/20">
              <div className="text-3xl mb-2">🏆</div>
              <p className="text-sm text-muted-foreground font-semibold">Competitive</p>
            </div>
            <div className="p-4 bg-card backdrop-blur-sm rounded-xl border hover:border-white/40 transition-all duration-300 hover:bg-white/20">
              <div className="text-3xl mb-2">🎯</div>
              <p className="text-sm text-muted-foreground font-semibold">Fun</p>
            </div>
          </div>

          {/* Footer info */}
          <div className="pt-8 border-t border-white/20">
            <p className="text-sm text-white/80 font-medium drop-shadow-lg">
              Challenge friends in real-time quiz racing for all ages 🚀
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
