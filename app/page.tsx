import { SnakeGame } from "@/components/snake-game"

export default function Home() {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Arcade Cabinet Frame */}
      <div className="relative bg-card border-4 border-primary rounded-2xl p-6 shadow-2xl max-w-md w-full">
        {/* Cabinet Top Decoration */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex gap-2">
          <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
          <div className="w-3 h-3 rounded-full bg-accent animate-pulse" style={{ animationDelay: "0.3s" }} />
          <div className="w-3 h-3 rounded-full bg-primary animate-pulse" style={{ animationDelay: "0.6s" }} />
        </div>

        {/* Title */}
        <header className="text-center mb-6">
          <h1 className="font-mono text-2xl text-primary retro-glow tracking-wider">
            SNAKEY
          </h1>
          <p className="font-mono text-[10px] text-muted-foreground mt-1">
            A CUTE ARCADE ADVENTURE
          </p>
        </header>

        {/* Game */}
        <SnakeGame />

        {/* Cabinet Bottom Decoration */}
        <div className="flex justify-center gap-4 mt-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary/50" />
            <span className="font-mono text-[8px] text-muted-foreground">1 PLAYER</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent/50" />
            <span className="font-mono text-[8px] text-muted-foreground">FREE PLAY</span>
          </div>
        </div>

        {/* Speaker Grille Effect */}
        <div className="absolute bottom-2 left-2 right-2 flex justify-between">
          <div className="flex gap-0.5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="w-0.5 h-4 bg-border rounded-full" />
            ))}
          </div>
          <div className="flex gap-0.5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="w-0.5 h-4 bg-border rounded-full" />
            ))}
          </div>
        </div>
      </div>

      {/* Credit Line */}
      <p className="font-mono text-[8px] text-muted-foreground mt-6 opacity-60">
        © 2026 RETRO ARCADE GAMES
      </p>
    </main>
  )
}
