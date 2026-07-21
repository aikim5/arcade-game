import type { CSSProperties } from "react"
import { SnakeGame } from "@/components/snake-game"

function Sparkle({
  size,
  color = "#ffffff",
  style,
}: {
  size: number
  color?: string
  style?: CSSProperties
}) {
  return (
    <svg
      className="sparkle-svg"
      style={{ width: size, height: size, ...style }}
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M12 0C12 6 14 10 24 12C14 14 12 18 12 24C12 18 10 14 0 12C10 10 12 6 12 0Z"
        fill={color}
      />
    </svg>
  )
}

export default function Home() {
  return (
    <main className="y2k-sky relative min-h-screen flex flex-col items-center justify-center p-4">
      {/* Gradient swoosh ribbons sweeping across the page, classic early-2000s style */}
      <div
        className="swoosh"
        style={{
          width: "170%",
          height: 240,
          left: "-35%",
          top: "0%",
          transform: "rotate(-11deg)",
          background:
            "linear-gradient(90deg, transparent 0%, rgba(90,150,255,0.55) 28%, rgba(150,190,255,0.5) 52%, transparent 92%)",
        }}
      />
      <div
        className="swoosh"
        style={{
          width: "160%",
          height: 200,
          left: "-30%",
          top: "24%",
          transform: "rotate(7deg)",
          background:
            "linear-gradient(90deg, transparent 0%, rgba(175,120,255,0.5) 32%, rgba(215,165,255,0.45) 56%, transparent 92%)",
        }}
      />
      <div
        className="swoosh"
        style={{
          width: "160%",
          height: 190,
          left: "-30%",
          top: "48%",
          transform: "rotate(-8deg)",
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,130,205,0.5) 30%, rgba(255,180,220,0.45) 55%, transparent 92%)",
        }}
      />
      <div
        className="swoosh"
        style={{
          width: "150%",
          height: 170,
          left: "-25%",
          top: "70%",
          transform: "rotate(10deg)",
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 38%, rgba(220,232,248,0.55) 62%, transparent 92%)",
        }}
      />
      <div
        className="swoosh"
        style={{
          width: "140%",
          height: 36,
          left: "-20%",
          top: "38%",
          transform: "rotate(-11deg)",
          filter: "blur(10px)",
          background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.9) 45%, transparent 85%)",
        }}
      />

      {/* Scattered diamond-star sparkle accents */}
      <Sparkle size={28} style={{ left: "16%", top: "6%", animationDelay: "-0.3s" }} />
      <Sparkle size={16} style={{ left: "72%", top: "22%", animationDelay: "-1s" }} />
      <Sparkle size={20} style={{ left: "8%", top: "78%", animationDelay: "-0.6s" }} />
      <Sparkle size={14} style={{ left: "84%", top: "84%", animationDelay: "-1.4s" }} />
      <Sparkle size={18} style={{ left: "45%", top: "4%", animationDelay: "-2s" }} />
      <Sparkle size={12} style={{ left: "94%", top: "55%", animationDelay: "-0.8s" }} />
      <Sparkle size={22} style={{ left: "4%", top: "40%", animationDelay: "-1.2s" }} />
      <Sparkle size={16} style={{ left: "70%", top: "76%", animationDelay: "-1.8s" }} />
      <Sparkle size={12} style={{ left: "3%", top: "15%", animationDelay: "-0.4s" }} />
      <Sparkle size={20} style={{ left: "90%", top: "10%", animationDelay: "-2.2s" }} />
      <Sparkle size={14} style={{ left: "60%", top: "8%", animationDelay: "-1.6s" }} />
      <Sparkle size={16} style={{ left: "12%", top: "55%", animationDelay: "-0.9s" }} />
      <Sparkle size={10} style={{ left: "25%", top: "45%", animationDelay: "-2.5s" }} />
      <Sparkle size={18} style={{ left: "88%", top: "68%", animationDelay: "-0.5s" }} />
      <Sparkle size={12} style={{ left: "55%", top: "92%", animationDelay: "-1.9s" }} />
      <Sparkle size={16} style={{ left: "35%", top: "85%", animationDelay: "-1.1s" }} />
      <Sparkle size={10} style={{ left: "65%", top: "45%", animationDelay: "-2.8s" }} />
      <Sparkle size={14} style={{ left: "20%", top: "25%", animationDelay: "-0.2s" }} />
      <Sparkle size={22} style={{ left: "95%", top: "38%", animationDelay: "-1.5s" }} />
      <Sparkle size={10} style={{ left: "40%", top: "62%", animationDelay: "-2.1s" }} />

      {/* Cabinet: glossy chrome-edged bubble console */}
      <div className="relative z-10 max-w-md w-full">
        <div className="glossy relative bg-card border-2 border-white/70 rounded-[2rem] p-6 shadow-2xl bubble-shadow w-full">
          {/* Title */}
          <header className="relative z-10 text-center mb-6">
            <h1 className="font-display holo-text text-4xl font-extrabold tracking-wide">
              Snakey <span className="sparkle">✦</span>
            </h1>
            <p className="font-mono text-[10px] text-muted-foreground mt-1 tracking-wide uppercase">
              ✧ y2k arcade edition ✧
            </p>
          </header>

          {/* Game */}
          <div className="relative z-10">
            <SnakeGame />
          </div>

          {/* Bottom label row */}
          <div className="relative z-10 flex justify-center gap-3 mt-6">
            <div className="flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1 border border-white/60">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span className="font-mono text-[8px] text-secondary-foreground tracking-wide">1 PLAYER</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1 border border-white/60">
              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span className="font-mono text-[8px] text-secondary-foreground tracking-wide">FREE PLAY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Credit line */}
      <p className="relative z-10 font-mono text-[8px] text-foreground/60 mt-6 tracking-wide">
        © 2026 RETRO ARCADE GAMES
      </p>
    </main>
  )
}
