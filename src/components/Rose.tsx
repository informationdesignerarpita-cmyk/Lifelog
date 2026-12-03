// One rose per day. openness 0 = closed bud, 1 = fully open, null = empty spot (no log).
const petal = (L: number, w: number) =>
  `M0 0 C${-w * L} ${-0.2 * L} ${-0.8 * w * L} ${-L} 0 ${-L} C${0.8 * w * L} ${-L} ${w * L} ${-0.2 * L} 0 0Z`

const clamp = (x: number) => Math.min(1, Math.max(0, x))

const LAYERS = [
  // drawn back to front
  { n: 7, len: 34, w: 0.62, rot: 10, fill: 'var(--petal-outer)', open: (o: number) => clamp((o - 0.4) / 0.6), min: 0.2 },
  { n: 5, len: 25, w: 0.66, rot: 36, fill: 'var(--petal-mid)', open: (o: number) => clamp(o / 0.6), min: 0.45 },
  { n: 4, len: 14, w: 0.75, rot: 0, fill: 'var(--petal-inner)', open: () => 1, min: 1 },
]

export function RoseShape({ openness, animate = true }: { openness: number; animate?: boolean }) {
  return (
    <g>
      {LAYERS.map((l, li) => {
        const t = l.open(openness)
        const s = l.min + (1 - l.min) * t
        return (
          <g
            key={li}
            style={{
              transform: `rotate(${l.rot + 25 * t}deg) scale(${s})`,
              transformOrigin: '0 0',
              transformBox: 'view-box',
              opacity: li === 0 && t === 0 ? 0 : 1,
              transition: animate ? 'transform 600ms cubic-bezier(.2,.8,.2,1.2), opacity 300ms' : undefined,
            }}
          >
            {Array.from({ length: l.n }, (_, i) => (
              <path
                key={i}
                d={petal(l.len, l.w)}
                transform={`rotate(${(i * 360) / l.n})`}
                style={{ fill: l.fill, stroke: 'var(--petal-edge)', strokeWidth: 0.8, strokeOpacity: 0.5 }}
              />
            ))}
          </g>
        )
      })}
      <circle r={3.5} style={{ fill: 'var(--petal-edge)' }} />
    </g>
  )
}

export function Rose({ openness, size = 40, label }: { openness: number | null; size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="-40 -40 80 80" role="img" aria-label={label}>
      {openness === null ? (
        <circle r={14} fill="none" style={{ stroke: 'var(--empty)' }} strokeWidth={3} strokeDasharray="4 5" />
      ) : (
        <RoseShape openness={openness} />
      )}
    </svg>
  )
}
