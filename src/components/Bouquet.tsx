import { RoseShape } from './Rose'

/** A month's roses tied together. Arranged as a sunflower spiral so any count looks full. */
export function Bouquet({ scores, size = 150 }: { scores: number[]; size?: number }) {
  const n = scores.length
  const pts = scores
    .map((o, i) => {
      const r = 13 * Math.sqrt(i + 0.5)
      const a = i * 2.39996 // golden angle
      return { x: r * Math.cos(a), y: r * Math.sin(a) * 0.8, o }
    })
    .sort((a, b) => a.y - b.y)
  const R = 13 * Math.sqrt(n + 0.5) + 16
  const tieY = R + 40
  const bottom = tieY + 40
  return (
    <svg width={size} height={size * 1.2} viewBox={`${-R - 4} ${-R - 4} ${2 * R + 8} ${bottom + R + 8}`} role="img"
      aria-label={`${n} roses`}>
      {pts.map((p, i) => (
        <path key={`s${i}`} d={`M${p.x} ${p.y} Q${p.x * 0.3} ${tieY - 15} 0 ${tieY} L${p.x * 0.08} ${bottom}`}
          fill="none" style={{ stroke: 'var(--stem)' }} strokeWidth={2} />
      ))}
      <path d={`M-12 ${tieY - 4} L12 ${tieY + 4} M-12 ${tieY + 4} L12 ${tieY - 4}`} style={{ stroke: 'var(--primary)' }}
        strokeWidth={5} strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(0.42)`}>
          <RoseShape openness={p.o} animate={false} />
        </g>
      ))}
    </svg>
  )
}
