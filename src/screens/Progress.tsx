import { useMemo, useState } from 'react'
import { Bouquet } from '../components/Bouquet'
import { Heatmap, HeatLegend } from '../components/Heatmap'
import { Rose } from '../components/Rose'
import { addDays, daysInMonth, longDate, monthName, shortDate, weekday, weekStart } from '../lib/date'
import { useApplications, useBigDays, useDays, useSettings, useToday } from '../lib/hooks'
import { dayScore, isLogged, weekNumbers, type WeekNumbers } from '../lib/logic'

export default function Progress() {
  const today = useToday()
  const days = useDays()
  const apps = useApplications()
  const bigDays = useBigDays()
  const { targets } = useSettings()

  const byId = useMemo(() => new Map(days.map((d) => [d.id, d])), [days])
  const scoreOf = (k: string) => dayScore(byId.get(k), targets)
  const logged = days.filter(isLogged).sort((a, b) => (a.id < b.id ? -1 : 1))

  const thisMonth = today.slice(0, 7)
  const pastMonths = [...new Set(logged.map((d) => d.id.slice(0, 7)))].filter((m) => m < thisMonth).reverse()

  const years = [...new Set([today.slice(0, 4), ...logged.map((d) => d.id.slice(0, 4))])].sort()
  const [year, setYear] = useState(Number(today.slice(0, 4)))

  const thisWeek = weekNumbers(days, apps, weekStart(today))
  const lastWeek = weekNumbers(days, apps, addDays(weekStart(today), -7))

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">Progress</h1>

      <section className="card flex items-baseline gap-3">
        <span className="text-4xl font-semibold text-primary num">{logged.length}</span>
        <span className="text-base">days logged{logged[0] && <span className="text-muted"> since {shortDate(logged[0].id)}</span>}</span>
      </section>

      <section className="card">
        <h2 className="text-base font-medium mb-2">{monthName(thisMonth)}</h2>
        <div className="grid grid-cols-7 gap-y-1 text-center text-xs text-muted">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <div key={i}>{x}</div>)}
          {Array.from({ length: weekday(`${thisMonth}-01`) }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysInMonth(thisMonth) }, (_, i) => {
            const k = `${thisMonth}-${String(i + 1).padStart(2, '0')}`
            return (
              <div key={k} className={`flex flex-col items-center ${k === today ? 'font-semibold text-primary' : ''}`}>
                {k > today ? <div className="h-10" /> : <Rose openness={scoreOf(k)} size={40} label={longDate(k)} />}
                <span className="num">{i + 1}</span>
              </div>
            )
          })}
        </div>
      </section>

      {pastMonths.length > 0 && (
        <section className="card">
          <h2 className="text-base font-medium mb-2">Bouquets</h2>
          <div className="grid grid-cols-2 gap-2">
            {pastMonths.map((m) => {
              const scores = logged.filter((d) => d.id.startsWith(m)).map((d) => dayScore(d, targets) ?? 0)
              return (
                <div key={m} className="flex flex-col items-center">
                  <Bouquet scores={scores} />
                  <div className="text-sm">{monthName(m)}</div>
                  <div className="text-xs text-muted num">{scores.length} roses</div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="card">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-medium">Year {year}</h2>
          {years.length > 1 && (
            <div className="flex gap-1">
              {years.map((y) => (
                <button key={y} onClick={() => setYear(Number(y))}
                  className={`px-3 min-h-9 rounded-full text-sm ${Number(y) === year ? 'bg-btn text-btn-ink' : 'text-muted border border-line'}`}>{y}</button>
              ))}
            </div>
          )}
        </div>
        <Heatmap year={year} scoreOf={scoreOf} today={today} />
        <div className="mt-2"><HeatLegend /></div>
      </section>

      <WeekTable a={thisWeek} b={lastWeek} />

      <section className="card">
        <h2 className="text-base font-medium mb-2">Big days</h2>
        {bigDays.length === 0 ? (
          <p className="text-sm text-muted">Add one from Menu → Big day.</p>
        ) : (
          <ol className="border-l-2 border-line ml-1">
            {bigDays.map((b, i) => {
              const y = b.date.slice(0, 4)
              const newYear = i === 0 || bigDays[i - 1].date.slice(0, 4) !== y
              return (
                <li key={b.id} className="pl-4 pb-3 relative">
                  {newYear && <div className="text-sm font-semibold text-primary -ml-4 pl-4 mb-1">{y}</div>}
                  <span className="absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full bg-btn" />
                  <div className="text-xs text-muted">{shortDate(b.date)}</div>
                  <div className="text-base">{b.text}</div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}

const ROWS: [keyof WeekNumbers, string][] = [
  ['apps', 'Applications sent'],
  ['steps', 'Case study steps'],
  ['exercises', 'Design exercises'],
  ['posts', 'Posts'],
  ['logged', 'Days logged'],
  ['replies', 'Replies'],
  ['interviews', 'Interviews'],
]

function WeekTable({ a, b }: { a: WeekNumbers; b: WeekNumbers }) {
  return (
    <section className="card">
      <table className="w-full text-base">
        <thead>
          <tr className="text-xs text-muted text-right">
            <th className="text-left font-normal">Week</th>
            <th className="font-normal">This</th>
            <th className="font-normal">Last</th>
          </tr>
        </thead>
        <tbody className="num">
          {ROWS.map(([k, l]) => (
            <tr key={k} className="border-t border-line">
              <td className="py-2">{l}</td>
              <td className="text-right font-semibold">
                {a[k] > b[k] && <span className="text-primary text-sm mr-1" aria-label="up">▲</span>}
                {a[k]}
              </td>
              <td className="text-right text-muted">{b[k]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
