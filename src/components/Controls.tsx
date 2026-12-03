import type { ReactNode } from 'react'
import { tap } from '../lib/hooks'

export function Counter(props: { label: string; hint: ReactNode; value: number; target: number; onChange: (d: 1 | -1) => void }) {
  const hit = props.value >= props.target
  return (
    <div className="card flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-base font-medium">{props.label}</div>
        <div className="text-sm text-muted">{props.hint}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button className="btn-line w-14 h-14 text-2xl px-0" aria-label={`${props.label} minus one`}
          disabled={props.value === 0} onClick={() => (tap(), props.onChange(-1))}>−</button>
        <span className={`num text-2xl w-9 text-center ${hit ? 'text-primary font-semibold' : ''}`} aria-live="polite">
          {props.value}
        </span>
        <button className="btn w-14 h-14 text-2xl px-0" aria-label={`${props.label} plus one`}
          onClick={() => (tap(), props.onChange(1))}>+</button>
      </div>
    </div>
  )
}

export function YesNo(props: { label: string; hint: ReactNode; value: boolean; yes: string; no: string; onChange: (v: boolean) => void }) {
  return (
    <div className="card flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-base font-medium">{props.label}</div>
        <div className="text-sm text-muted">{props.hint}</div>
      </div>
      <button aria-pressed={props.value} className={`${props.value ? 'btn' : 'btn-line'} min-w-28 h-14 shrink-0`}
        onClick={() => (tap(), props.onChange(!props.value))}>
        {props.value ? `✓ ${props.yes}` : props.no}
      </button>
    </div>
  )
}

export function Back({ onClick }: { onClick: () => void }) {
  return <button className="text-primary min-h-12 pr-4 -ml-1 text-base" onClick={onClick}>‹ Menu</button>
}
