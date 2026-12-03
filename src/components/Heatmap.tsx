import { daysInMonth } from '../lib/date'
import { heatLevel } from '../lib/logic'

const M = 'JFMAMJJASOND'
/** One row per month, one square per day. Colour = share of daily targets hit. */
export function Heatmap({ year, scoreOf, today }: { year: number; scoreOf: (date: string) => number | null; today: string }) {
  const cell = 9
  const gap = 2
  return (
    <svg viewBox={`0 0 ${14 + 31 * (cell + gap)} ${12 * (cell + gap)}`} className="w-full" role="img"
      aria-label={`Year ${year}: colour shows share of daily targets hit`}>
      {Array.from({ length: 12 }, (_, m) => {
        const ym = `${year}-${String(m + 1).padStart(2, '0')}`
        return (
          <g key={m} transform={`translate(0 ${m * (cell + gap)})`}>
            <text x={0} y={cell - 1} fontSize={8} style={{ fill: 'var(--muted)' }}>{M[m]}</text>
            {Array.from({ length: daysInMonth(ym) }, (_, d) => {
              const k = `${ym}-${String(d + 1).padStart(2, '0')}`
              const lvl = k > today ? -2 : heatLevel(scoreOf(k))
              const fill = lvl === -2 ? 'transparent' : lvl === -1 ? 'var(--empty)' : `var(--heat-${lvl})`
              return (
                <rect key={d} x={14 + d * (cell + gap)} width={cell} height={cell} rx={2}
                  style={{ fill, opacity: lvl === -1 ? 0.45 : 1, stroke: lvl === -2 ? 'var(--line)' : undefined }}
                  strokeWidth={0.5} />
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

export function HeatLegend() {
  return (
    <div className="flex items-center gap-1 text-xs text-muted">
      <span className="mr-1">none</span>
      {[0, 1, 2, 3, 4].map((l) => (
        <span key={l} className="inline-block w-3 h-3 rounded-sm" style={{ background: `var(--heat-${l})` }} />
      ))}
      <span className="ml-1">all targets</span>
    </div>
  )
}
