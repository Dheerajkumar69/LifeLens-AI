import { useEffect, useState, memo } from 'react'

interface Props {
  lifeScore: number
  components: {
    sleep: number
    productivity: number
    health: number
    finance: number
    mood_adjustment: number
  }
}

const SIZE = 200
const CX = SIZE / 2        // 100
const CY = SIZE / 2        // 100
const RADIUS = 80
const STROKE_WIDTH = 12
const CIRCUMFERENCE = 2 * Math.PI * RADIUS  // ~502.65

const SEGMENTS = [
  { key: 'sleep',        label: 'Sleep',        color: '#14b8a6', weight: 0.30 },
  { key: 'productivity', label: 'Prod.',         color: '#3b82f6', weight: 0.25 },
  { key: 'health',       label: 'Health',        color: '#22c55e', weight: 0.25 },
  { key: 'finance',      label: 'Finance',       color: '#f59e0b', weight: 0.20 },
]

function scoreColor(score: number) {
  if (score >= 85) return '#22c55e'
  if (score >= 70) return '#14b8a6'
  if (score >= 55) return '#eab308'
  if (score >= 40) return '#f97316'
  return '#ef4444'
}

function LifeScoreRing({ lifeScore, components }: Props) {
  const [displayed, setDisplayed] = useState(0)
  const [mounted, setMounted]     = useState(false)

  useEffect(() => {
    setMounted(true)
    let frame = 0
    const total = 60
    const step  = lifeScore / total
    const id = setInterval(() => {
      frame++
      setDisplayed(Math.min(Math.round(step * frame), lifeScore))
      if (frame >= total) clearInterval(id)
    }, 1200 / total)
    return () => clearInterval(id)
  }, [lifeScore])

  // Build arc segments — rotate so top = 0°
  // SVG arcs use -90° rotation on the group
  let accumAngle = 0  // degrees accumulated (0 = 12-o'clock after rotation)

  const arcs = SEGMENTS.map((seg) => {
    const filledFraction   = (lifeScore / 100) * seg.weight
    const segAngleDeg      = seg.weight * 360
    const filledArcLength  = filledFraction * CIRCUMFERENCE
    const segArcLength     = seg.weight * CIRCUMFERENCE
    const dashOffset       = -accumAngle / 360 * CIRCUMFERENCE
    accumAngle += segAngleDeg
    return { ...seg, filledArcLength, segArcLength, dashOffset }
  })

  const color = scoreColor(lifeScore)

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Ring + overlaid score */}
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="transform -rotate-90"
        >
          {/* Track */}
          <circle cx={CX} cy={CY} r={RADIUS}
            fill="none" stroke="#1e293b" strokeWidth={STROKE_WIDTH} />

          {/* Filled arcs */}
          {mounted && arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={CX} cy={CY} r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="butt"
              strokeDasharray={`${arc.filledArcLength} ${CIRCUMFERENCE - arc.filledArcLength}`}
              strokeDashoffset={arc.dashOffset}
              style={{ transition: 'stroke-dasharray 1.2s ease-out' }}
            />
          ))}
        </svg>

        {/* Center text — positioned over the SVG */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold leading-none" style={{ color }}>
            {displayed}
          </span>
          <span className="text-sm text-slate-500 mt-0.5">/ 100</span>
        </div>
      </div>

      {/* Component legend */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-1">
        {SEGMENTS.map((seg) => {
          const val = components[seg.key as keyof typeof components] ?? 0
          return (
            <div key={seg.key} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: seg.color }} />
              <span className="text-xs text-slate-400">
                {seg.label}&nbsp;
                <span className="text-slate-300 font-medium">{Number(val).toFixed(0)}</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default memo(LifeScoreRing)
