"use client"

import { useState, useEffect, useCallback, useRef } from "react"

type Position = { x: number; y: number }
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT"
type Difficulty = "EASY" | "MEDIUM" | "HARD"
type LeaderboardEntry = { name: string; score: number; date: string }
type PowerUpType = "SPEED" | "INVINCIBLE" | "MULTIPLIER"
type PowerUpSpawn = { type: PowerUpType; position: Position; expiresAt: number }
type SnakeCharacter = {
  id: "neon-viper" | "pixel-kitty" | "cosmic-dragon"
  name: string
  icon: string
  headColor: string
  bodyColor: string
  glowColor: string
}
type ActiveEffects = {
  speedBoostUntil: number
  invincibleUntil: number
  multiplierUntil: number
}

const GRID_SIZE = 20
const CELL_SIZE = 16
const LEADERBOARD_KEY = "snakey-leaderboard-v1"
const MAX_LEADERBOARD_ENTRIES = 8
const POWER_UP_DURATION_MS = 8000
const POWER_UP_SPAWN_LIFETIME_MS = 9000
const POWER_UP_SPAWN_CHANCE = 0.18
const SPEED_BOOST_DELTA = 45
const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; initialSpeed: number; initialObstacles: number; growthPerFood: number; maxObstacles: number }
> = {
  EASY: { label: "EASY", initialSpeed: 185, initialObstacles: 0, growthPerFood: 1, maxObstacles: 0 },
  MEDIUM: { label: "MEDIUM", initialSpeed: 145, initialObstacles: 0, growthPerFood: 1, maxObstacles: 9 },
  HARD: { label: "HARD", initialSpeed: 110, initialObstacles: 10, growthPerFood: 2, maxObstacles: 18 },
}
const SNAKE_CHARACTERS: SnakeCharacter[] = [
  {
    id: "neon-viper",
    name: "NEON VIPER",
    icon: "🐍",
    headColor: "oklch(0.7 0.22 350)",
    bodyColor: "oklch(0.75 0.18 350)",
    glowColor: "oklch(0.85 0.15 350 / 0.5)",
  },
  {
    id: "pixel-kitty",
    name: "PIXEL KITTY",
    icon: "🐱",
    headColor: "oklch(0.8 0.2 35)",
    bodyColor: "oklch(0.78 0.16 20)",
    glowColor: "oklch(0.88 0.14 30 / 0.5)",
  },
  {
    id: "cosmic-dragon",
    name: "COSMIC DRAGON",
    icon: "🐉",
    headColor: "oklch(0.74 0.2 260)",
    bodyColor: "oklch(0.69 0.16 250)",
    glowColor: "oklch(0.82 0.14 255 / 0.5)",
  },
]

export function SnakeGame() {
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }])
  const [food, setFood] = useState<Position>({ x: 15, y: 10 })
  const [direction, setDirection] = useState<Direction>("RIGHT")
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM")
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [speed, setSpeed] = useState(DIFFICULTY_CONFIG.MEDIUM.initialSpeed)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [playerName, setPlayerName] = useState("")
  const [scoreSaved, setScoreSaved] = useState(false)
  const [powerUp, setPowerUp] = useState<PowerUpSpawn | null>(null)
  const [selectedCharacterId, setSelectedCharacterId] = useState<SnakeCharacter["id"]>("neon-viper")
  const [obstacles, setObstacles] = useState<Position[]>([])
  const [effects, setEffects] = useState<ActiveEffects>({
    speedBoostUntil: 0,
    invincibleUntil: 0,
    multiplierUntil: 0,
  })
  
  const directionRef = useRef(direction)
  const gameAreaRef = useRef<HTMLDivElement>(null)
  const activeCharacter =
    SNAKE_CHARACTERS.find((character) => character.id === selectedCharacterId) ?? SNAKE_CHARACTERS[0]
  const difficultyConfig = DIFFICULTY_CONFIG[difficulty]

  const isLeaderboardScore = useCallback(
    (candidateScore: number, board: LeaderboardEntry[]) => {
      if (candidateScore <= 0) return false
      if (board.length < MAX_LEADERBOARD_ENTRIES) return true
      return candidateScore > board[board.length - 1].score
    },
    []
  )

  const rankLeaderboard = useCallback((entries: LeaderboardEntry[]) => {
    return [...entries]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_LEADERBOARD_ENTRIES)
  }, [])

  const generateObstacles = useCallback(
    (count: number, currentSnake: Position[], currentFood: Position, currentPowerUp?: Position | null) => {
      const newObstacles: Position[] = []
      if (count <= 0) return newObstacles

      let attempts = 0
      while (newObstacles.length < count && attempts < count * 40) {
        attempts += 1
        const candidate = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE),
        }
        const occupiedBySnake = currentSnake.some((segment) => segment.x === candidate.x && segment.y === candidate.y)
        const occupiedByFood = currentFood.x === candidate.x && currentFood.y === candidate.y
        const occupiedByPowerUp = currentPowerUp
          ? currentPowerUp.x === candidate.x && currentPowerUp.y === candidate.y
          : false
        const occupiedByObstacle = newObstacles.some(
          (obstacle) => obstacle.x === candidate.x && obstacle.y === candidate.y
        )

        if (!occupiedBySnake && !occupiedByFood && !occupiedByPowerUp && !occupiedByObstacle) {
          newObstacles.push(candidate)
        }
      }

      return newObstacles
    },
    []
  )

  const generatePowerUp = useCallback((currentSnake: Position[], currentFood: Position, currentObstacles: Position[]): PowerUpSpawn => {
    let newPosition: Position
    do {
      newPosition = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      }
    } while (
      currentSnake.some((segment) => segment.x === newPosition.x && segment.y === newPosition.y) ||
      (currentFood.x === newPosition.x && currentFood.y === newPosition.y) ||
      currentObstacles.some((obstacle) => obstacle.x === newPosition.x && obstacle.y === newPosition.y)
    )

    const types: PowerUpType[] = ["SPEED", "INVINCIBLE", "MULTIPLIER"]
    const type = types[Math.floor(Math.random() * types.length)]

    return {
      type,
      position: newPosition,
      expiresAt: Date.now() + POWER_UP_SPAWN_LIFETIME_MS,
    }
  }, [])

  const generateFood = useCallback((currentSnake: Position[], currentObstacles: Position[]): Position => {
    let newFood: Position
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      }
    } while (
      currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y) ||
      currentObstacles.some((obstacle) => obstacle.x === newFood.x && obstacle.y === newFood.y)
    )
    return newFood
  }, [])

  const resetGame = useCallback(() => {
    const initialSnake = [{ x: 10, y: 10 }]
    const fallbackFood = { x: 15, y: 10 }
    const generatedObstacles = generateObstacles(
      difficultyConfig.initialObstacles,
      initialSnake,
      fallbackFood,
      null
    )
    const initialFood = generateFood(initialSnake, generatedObstacles)
    setSnake(initialSnake)
    setFood(initialFood)
    setObstacles(generatedObstacles)
    setDirection("RIGHT")
    directionRef.current = "RIGHT"
    setGameOver(false)
    setScore(0)
    setSpeed(difficultyConfig.initialSpeed)
    setIsPaused(false)
    setGameStarted(true)
    setPlayerName("")
    setScoreSaved(false)
    setPowerUp(null)
    setEffects({
      speedBoostUntil: 0,
      invincibleUntil: 0,
      multiplierUntil: 0,
    })
  }, [difficultyConfig.initialObstacles, difficultyConfig.initialSpeed, generateFood, generateObstacles])

  const saveScore = useCallback(() => {
    const trimmed = playerName.trim()
    if (scoreSaved || score <= 0 || !trimmed) return

    const newEntry: LeaderboardEntry = {
      name: trimmed.slice(0, 12).toUpperCase(),
      score,
      date: new Date().toISOString(),
    }

    setLeaderboard(prev => {
      const updated = rankLeaderboard([...prev, newEntry])
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated))
      return updated
    })
    setScoreSaved(true)
  }, [playerName, rankLeaderboard, score, scoreSaved])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as LeaderboardEntry[]
      const normalized = rankLeaderboard(
        parsed.filter(
          (entry) =>
            typeof entry?.name === "string" &&
            typeof entry?.score === "number" &&
            typeof entry?.date === "string"
        )
      )
      setLeaderboard(normalized)
    } catch {
      setLeaderboard([])
    }
  }, [rankLeaderboard])

  useEffect(() => {
    if (gameStarted && !gameOver) return

    const baseSnake = snake.length > 0 ? snake : [{ x: 10, y: 10 }]
    const rebuiltObstacles = generateObstacles(
      difficultyConfig.initialObstacles,
      baseSnake,
      food,
      powerUp?.position ?? null
    )
    const rebuiltFood = generateFood(baseSnake, rebuiltObstacles)
    setObstacles(rebuiltObstacles)
    setFood(rebuiltFood)
    setPowerUp(null)
    setSpeed(difficultyConfig.initialSpeed)
  }, [
    difficultyConfig.initialObstacles,
    difficultyConfig.initialSpeed,
    food,
    gameOver,
    gameStarted,
    generateFood,
    generateObstacles,
    powerUp?.position,
    snake,
  ])

  const moveSnake = useCallback(() => {
    if (gameOver || isPaused || !gameStarted) return

    const now = Date.now()
    const isInvincibleActive = now < effects.invincibleUntil
    const isMultiplierActive = now < effects.multiplierUntil

    if (powerUp && now > powerUp.expiresAt) {
      setPowerUp(null)
    }

    setSnake(prevSnake => {
      const head = { ...prevSnake[0] }
      const currentDirection = directionRef.current

      switch (currentDirection) {
        case "UP": head.y -= 1; break
        case "DOWN": head.y += 1; break
        case "LEFT": head.x -= 1; break
        case "RIGHT": head.x += 1; break
      }

      // Check wall collision (invincible wraps around edges)
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        if (isInvincibleActive) {
          if (head.x < 0) head.x = GRID_SIZE - 1
          if (head.x >= GRID_SIZE) head.x = 0
          if (head.y < 0) head.y = GRID_SIZE - 1
          if (head.y >= GRID_SIZE) head.y = 0
        } else {
          setGameOver(true)
          setHighScore(prev => Math.max(prev, score))
          return prevSnake
        }
      }

      // Check self collision (ignored while invincible)
      if (!isInvincibleActive && prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true)
        setHighScore(prev => Math.max(prev, score))
        return prevSnake
      }

      // Check obstacle collision (ignored while invincible)
      if (!isInvincibleActive && obstacles.some((obstacle) => obstacle.x === head.x && obstacle.y === head.y)) {
        setGameOver(true)
        setHighScore(prev => Math.max(prev, score))
        return prevSnake
      }

      const newSnake = [head, ...prevSnake]

      // Check food collision
      if (head.x === food.x && head.y === food.y) {
        setScore(prev => {
          const pointsGained = isMultiplierActive ? 20 : 10
          const newScore = prev + pointsGained
          // Speed up each time crossing a 50-point threshold
          if (Math.floor(prev / 50) < Math.floor(newScore / 50) && speed > 80) {
            setSpeed(s => s - 10)
          }
          return newScore
        })
        const growthBonus = Math.max(0, difficultyConfig.growthPerFood - 1)
        for (let i = 0; i < growthBonus; i += 1) {
          const tail = newSnake[newSnake.length - 1]
          newSnake.push({ ...tail })
        }
        const nextFood = generateFood(newSnake, obstacles)
        setFood(nextFood)
        if (!powerUp && Math.random() < POWER_UP_SPAWN_CHANCE) {
          setPowerUp(generatePowerUp(newSnake, nextFood, obstacles))
        }
        if (
          difficulty === "MEDIUM" &&
          obstacles.length < DIFFICULTY_CONFIG.MEDIUM.maxObstacles &&
          Math.random() < 0.35
        ) {
          const [newObstacle] = generateObstacles(1, newSnake, nextFood, powerUp?.position ?? null)
          if (newObstacle) {
            setObstacles((prev) => [...prev, newObstacle])
          }
        }
        if (
          difficulty === "HARD" &&
          obstacles.length < DIFFICULTY_CONFIG.HARD.maxObstacles &&
          Math.random() < 0.6
        ) {
          const [newObstacle] = generateObstacles(1, newSnake, nextFood, powerUp?.position ?? null)
          if (newObstacle) {
            setObstacles((prev) => [...prev, newObstacle])
          }
        }
      } else {
        newSnake.pop()
      }

      // Check power-up pickup
      if (powerUp && head.x === powerUp.position.x && head.y === powerUp.position.y) {
        const expiresAt = Date.now() + POWER_UP_DURATION_MS
        setEffects(prev => {
          if (powerUp.type === "SPEED") return { ...prev, speedBoostUntil: expiresAt }
          if (powerUp.type === "INVINCIBLE") return { ...prev, invincibleUntil: expiresAt }
          return { ...prev, multiplierUntil: expiresAt }
        })
        setPowerUp(null)
      }

      return newSnake
    })
  }, [difficulty, difficultyConfig.growthPerFood, effects.invincibleUntil, effects.multiplierUntil, food, gameOver, generateFood, generateObstacles, generatePowerUp, gameStarted, isPaused, obstacles, powerUp, score, speed])

  // Game loop
  const now = Date.now()
  const isSpeedBoostActive = now < effects.speedBoostUntil
  const isInvincibleActive = now < effects.invincibleUntil
  const isMultiplierActive = now < effects.multiplierUntil
  const effectiveSpeed = isSpeedBoostActive ? Math.max(60, speed - SPEED_BOOST_DELTA) : speed

  useEffect(() => {
    if (!gameStarted || gameOver || isPaused) return

    const interval = setInterval(moveSnake, effectiveSpeed)
    return () => clearInterval(interval)
  }, [effectiveSpeed, gameOver, gameStarted, isPaused, moveSnake])

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Escape") {
        e.preventDefault()
        if (gameOver) {
          resetGame()
        } else if (gameStarted) {
          setIsPaused(prev => !prev)
        } else {
          setGameStarted(true)
        }
        return
      }

      if (gameOver || isPaused || !gameStarted) return

      const currentDir = directionRef.current

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          if (currentDir !== "DOWN") {
            setDirection("UP")
            directionRef.current = "UP"
          }
          break
        case "ArrowDown":
        case "s":
        case "S":
          if (currentDir !== "UP") {
            setDirection("DOWN")
            directionRef.current = "DOWN"
          }
          break
        case "ArrowLeft":
        case "a":
        case "A":
          if (currentDir !== "RIGHT") {
            setDirection("LEFT")
            directionRef.current = "LEFT"
          }
          break
        case "ArrowRight":
        case "d":
        case "D":
          if (currentDir !== "LEFT") {
            setDirection("RIGHT")
            directionRef.current = "RIGHT"
          }
          break
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [gameOver, isPaused, gameStarted, resetGame])

  // Touch controls
  const handleDirectionButton = (newDirection: Direction) => {
    if (gameOver || isPaused || !gameStarted) return
    
    const currentDir = directionRef.current
    
    if (
      (newDirection === "UP" && currentDir !== "DOWN") ||
      (newDirection === "DOWN" && currentDir !== "UP") ||
      (newDirection === "LEFT" && currentDir !== "RIGHT") ||
      (newDirection === "RIGHT" && currentDir !== "LEFT")
    ) {
      setDirection(newDirection)
      directionRef.current = newDirection
    }
  }

  const qualifiesForLeaderboard =
    gameOver && !scoreSaved && isLeaderboardScore(score, leaderboard)

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Score Display */}
      <div className="flex justify-between w-full max-w-[340px] font-mono text-xs">
        <div className="flex flex-col items-center bg-card/80 px-4 py-2 rounded-lg border-2 border-primary/30">
          <span className="text-muted-foreground text-[10px]">SCORE</span>
          <span className="text-primary retro-glow">{score.toString().padStart(5, "0")}</span>
        </div>
        <div className="flex flex-col items-center bg-card/80 px-4 py-2 rounded-lg border-2 border-accent/30">
          <span className="text-muted-foreground text-[10px]">HI-SCORE</span>
          <span className="text-accent">{highScore.toString().padStart(5, "0")}</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 w-full max-w-[340px] font-mono text-[9px]">
        {isSpeedBoostActive && (
          <span className="rounded border border-primary/50 bg-primary/15 px-2 py-1 text-primary">⚡ SPEED BOOST</span>
        )}
        {isInvincibleActive && (
          <span className="rounded border border-accent/50 bg-accent/15 px-2 py-1 text-accent">🛡 INVINCIBLE</span>
        )}
        {isMultiplierActive && (
          <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-emerald-300">✦ 2X POINTS</span>
        )}
      </div>

      {/* Game Area */}
      <div 
        ref={gameAreaRef}
        className="relative arcade-border rounded-lg crt-effect"
        style={{
          width: GRID_SIZE * CELL_SIZE + 8,
          height: GRID_SIZE * CELL_SIZE + 8,
          background: "oklch(0.18 0.04 330)",
        }}
      >
        {/* Grid background */}
        <div 
          className="absolute inset-1 pixel-perfect"
          style={{
            backgroundImage: `
              linear-gradient(oklch(0.25 0.06 330) 1px, transparent 1px),
              linear-gradient(90deg, oklch(0.25 0.06 330) 1px, transparent 1px)
            `,
            backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`,
          }}
        />

        {/* Obstacles */}
        {obstacles.map((obstacle, index) => (
          <div
            key={`obstacle-${index}-${obstacle.x}-${obstacle.y}`}
            className="absolute rounded-sm"
            style={{
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
              left: obstacle.x * CELL_SIZE + 5,
              top: obstacle.y * CELL_SIZE + 5,
              background: "oklch(0.62 0.03 300)",
              boxShadow: "inset 0 0 2px oklch(0.75 0.05 310 / 0.6), 0 0 4px oklch(0.6 0.02 300 / 0.8)",
            }}
          />
        ))}

        {/* Snake */}
        {snake.map((segment, index) => (
          <div
            key={index}
            className="absolute rounded-sm transition-all duration-75"
            style={{
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
              left: segment.x * CELL_SIZE + 5,
              top: segment.y * CELL_SIZE + 5,
              background: index === 0 
                ? activeCharacter.headColor
                : activeCharacter.bodyColor,
              boxShadow: index === 0 
                ? `0 0 8px ${activeCharacter.glowColor}, inset 0 0 4px ${activeCharacter.glowColor}`
                : `0 0 4px ${activeCharacter.glowColor}, inset 0 0 2px ${activeCharacter.glowColor}`,
              borderRadius: index === 0 ? "4px" : "2px",
            }}
          >
            {/* Snake face on head */}
            {index === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] leading-none">{activeCharacter.icon}</span>
              </div>
            )}
          </div>
        ))}

        {/* Food (cute heart/cherry) */}
        <div
          className="absolute bounce-food"
          style={{
            width: CELL_SIZE - 2,
            height: CELL_SIZE - 2,
            left: food.x * CELL_SIZE + 5,
            top: food.y * CELL_SIZE + 5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div 
            className="text-accent"
            style={{
              fontSize: CELL_SIZE - 4,
              filter: "drop-shadow(0 0 4px oklch(0.75 0.2 20))",
            }}
          >
            ♥
          </div>
        </div>

        {/* Power-up */}
        {powerUp && (
          <div
            className="absolute animate-pulse"
            style={{
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
              left: powerUp.position.x * CELL_SIZE + 5,
              top: powerUp.position.y * CELL_SIZE + 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: CELL_SIZE - 5,
              filter: "drop-shadow(0 0 6px oklch(0.85 0.18 80))",
            }}
          >
            {powerUp.type === "SPEED" ? "⚡" : powerUp.type === "INVINCIBLE" ? "🛡" : "✦"}
          </div>
        )}

        {/* Start Screen Overlay */}
        {!gameStarted && !gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/80 rounded-lg z-20">
            <div className="text-center space-y-4">
              <h2 className="font-mono text-lg text-primary retro-glow">SNAKEY</h2>
              <div className="text-3xl">{activeCharacter.icon}💕</div>
              <p className="font-mono text-[10px] text-primary-foreground blink">
                PRESS SPACE TO START
              </p>
              <p className="font-mono text-[8px] text-primary-foreground/70 mt-2">
                USE ARROW KEYS OR WASD
              </p>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {isPaused && !gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/80 rounded-lg z-20">
            <div className="text-center space-y-4">
              <h2 className="font-mono text-sm text-primary retro-glow">PAUSED</h2>
              <p className="font-mono text-[10px] text-primary-foreground blink">
                PRESS SPACE TO CONTINUE
              </p>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/80 rounded-lg z-20">
            <div className="text-center space-y-4">
              <h2 className="font-mono text-sm text-destructive">GAME OVER</h2>
              <div className="text-2xl">💔</div>
              <p className="font-mono text-xs text-primary-foreground">
                SCORE: {score}
              </p>
              {score === highScore && score > 0 && (
                <p className="font-mono text-[10px] text-accent">NEW HIGH SCORE!</p>
              )}
              {qualifiesForLeaderboard && (
                <div className="space-y-2 rounded-md border border-accent/40 bg-background/70 p-3">
                  <p className="font-mono text-[10px] text-accent">TOP SCORE! ENTER YOUR NAME</p>
                  <input
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={12}
                    placeholder="PLAYER"
                    className="w-full rounded border border-primary/50 bg-card px-2 py-1 text-center font-mono text-[10px] uppercase tracking-wider text-foreground outline-none ring-primary/40 placeholder:text-muted-foreground focus:ring-2"
                  />
                  <button
                    type="button"
                    onClick={saveScore}
                    className="w-full rounded bg-accent px-2 py-1 font-mono text-[10px] text-accent-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={playerName.trim().length === 0}
                  >
                    SAVE SCORE
                  </button>
                </div>
              )}
              {scoreSaved && (
                <p className="font-mono text-[10px] text-accent">SCORE SAVED TO LEADERBOARD</p>
              )}
              <p className="font-mono text-[10px] text-primary-foreground blink mt-2">
                PRESS SPACE TO RETRY
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Touch Controls */}
      <div className="grid grid-cols-3 gap-2 w-36">
        <div />
        <button
          onClick={() => handleDirectionButton("UP")}
          className="aspect-square bg-primary/80 hover:bg-primary active:scale-95 rounded-lg flex items-center justify-center text-primary-foreground font-mono text-lg transition-all shadow-lg border-2 border-primary/50"
          aria-label="Move up"
        >
          ▲
        </button>
        <div />
        <button
          onClick={() => handleDirectionButton("LEFT")}
          className="aspect-square bg-primary/80 hover:bg-primary active:scale-95 rounded-lg flex items-center justify-center text-primary-foreground font-mono text-lg transition-all shadow-lg border-2 border-primary/50"
          aria-label="Move left"
        >
          ◄
        </button>
        <button
          onClick={() => {
            if (gameOver) resetGame()
            else if (gameStarted) setIsPaused(p => !p)
            else setGameStarted(true)
          }}
          className="aspect-square bg-accent/80 hover:bg-accent active:scale-95 rounded-lg flex items-center justify-center text-accent-foreground font-mono text-[10px] transition-all shadow-lg border-2 border-accent/50"
        >
          {gameOver ? "↺" : isPaused ? "▶" : gameStarted ? "❚❚" : "▶"}
        </button>
        <button
          onClick={() => handleDirectionButton("RIGHT")}
          className="aspect-square bg-primary/80 hover:bg-primary active:scale-95 rounded-lg flex items-center justify-center text-primary-foreground font-mono text-lg transition-all shadow-lg border-2 border-primary/50"
          aria-label="Move right"
        >
          ►
        </button>
        <div />
        <button
          onClick={() => handleDirectionButton("DOWN")}
          className="aspect-square bg-primary/80 hover:bg-primary active:scale-95 rounded-lg flex items-center justify-center text-primary-foreground font-mono text-lg transition-all shadow-lg border-2 border-primary/50"
          aria-label="Move down"
        >
          ▼
        </button>
        <div />
      </div>

      <div className="w-full max-w-[340px] rounded-lg border-2 border-primary/30 bg-card/80 px-3 py-2">
        <p className="mb-2 text-center font-mono text-[10px] tracking-wider text-muted-foreground">CHOOSE HEAD</p>
        <div className="grid grid-cols-3 gap-2">
          {SNAKE_CHARACTERS.map((character) => (
            <button
              key={character.id}
              type="button"
              onClick={() => setSelectedCharacterId(character.id)}
              className={`rounded-md border px-2 py-1.5 font-mono text-[9px] transition ${
                selectedCharacterId === character.id
                  ? "border-accent bg-accent/20 text-accent"
                  : "border-primary/40 bg-background/60 text-primary-foreground hover:border-primary/70"
              }`}
            >
              <div className="text-sm leading-none">{character.icon}</div>
              <div className="mt-1 truncate">{character.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="w-full max-w-[340px] rounded-lg border-2 border-accent/30 bg-card/80 px-3 py-2">
        <p className="mb-2 text-center font-mono text-[10px] tracking-wider text-muted-foreground">DIFFICULTY</p>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficulty(level)}
              className={`rounded-md border px-2 py-1.5 font-mono text-[9px] transition ${
                difficulty === level
                  ? "border-primary bg-primary/20 text-primary"
                  : "border-accent/40 bg-background/60 text-primary-foreground hover:border-accent/70"
              }`}
            >
              {DIFFICULTY_CONFIG[level].label}
            </button>
          ))}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="w-full max-w-[340px] rounded-lg border-2 border-primary/30 bg-card/80 px-4 py-3 shadow-lg">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-mono text-[11px] tracking-wider text-primary">LEADERBOARD</h3>
          <span className="font-mono text-[9px] text-muted-foreground">TOP {MAX_LEADERBOARD_ENTRIES}</span>
        </div>
        {leaderboard.length === 0 ? (
          <p className="font-mono text-[10px] text-muted-foreground">No scores yet. Be the first legend.</p>
        ) : (
          <div className="space-y-1.5">
            {leaderboard.map((entry, index) => (
              <div
                key={`${entry.name}-${entry.score}-${entry.date}-${index}`}
                className="grid grid-cols-[20px_1fr_auto] items-center gap-2 rounded bg-background/50 px-2 py-1 font-mono text-[10px]"
              >
                <span className="text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <span className="truncate text-primary-foreground">{entry.name}</span>
                <span className="text-accent">{entry.score.toString().padStart(5, "0")}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="font-mono text-[8px] text-muted-foreground text-center space-y-1">
        <p>KEYBOARD: ARROW KEYS OR WASD</p>
        <p>SPACE TO PAUSE/START</p>
        <p>HEAD: {activeCharacter.name}</p>
        <p>MODE: {difficultyConfig.label}</p>
        <p>POWER-UPS: ⚡ SPEED, 🛡 INVINCIBLE, ✦ 2X POINTS</p>
      </div>
    </div>
  )
}
