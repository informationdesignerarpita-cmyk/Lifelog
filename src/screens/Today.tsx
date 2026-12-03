import { useState } from 'react'
import { Counter, YesNo } from '../components/Controls'
import { Rose } from '../components/Rose'
import { addDays, longDate, shortDate } from '../lib/date'
import { addApps, setYesNo, stepMinus, stepPlus } from '../lib/db'
import { useApplications, useCaseStudies, useDays, useSettings, useToday } from '../lib/hooks'
import { backupDue, currentCaseStudy, dayScore, nextDeadline, postsThisWeek, readyToHire, targetsHit } from '../lib/logic'
import { promptFor } from '../lib/prompts'

export default function Today({ go }: { go: (h: string) => void }) {
  const today = useToday()
  const [yesterday, setYesterday] = useState(false)
  const date = yesterday ? addDays(today, -1) : today
  const days = useDays()
  const apps = useApplications()
  const studies = useCaseStudies()
  const s = useSettings()
  const t = s.targets

  const d = days.find((x) => x.id === date)
  const r = readyToHire(days, studies, s, today)
  const score = dayScore(d, t)
  const hit = targetsHit(d, t)
  const cs = currentCaseStudy(studies)
  const nextStep = cs?.steps.find((x) => !x.done_on)
  const posts = postsThisWeek(days, date)
  const prompt = promptFor(date)
  const next = nextDeadline(apps, s, today)

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{longDate(date)}</h1>
          <div className="flex gap-1 mt-1" role="group" aria-label="Day to log">
            {[false, true].map((y) => (
              <button key={String(y)} onClick={() => setYesterday(y)}
                className={`px-3 min-h-9 rounded-full text-sm ${yesterday === y ? 'bg-btn text-btn-ink' : 'text-muted border border-line'}`}>
                {y ? 'Yesterday' : 'Today'}
              </button>
            ))}
          </div>
        </div>
        <div className="text-center">
          <Rose openness={score ?? 0} size={72} label={`${hit} of 3 daily targets done`} />
          <div className="text-xs text-muted num">{hit} of 3 done</div>
        </div>
      </header>

      <section className="card grid grid-cols-3 text-center py-3" aria-label="Ready to hire">
        <div className="col-span-3 text-xs text-muted text-left mb-1">Ready to hire</div>
        <Stat big={`${r.caseStudiesDone}/${r.caseStudiesGoal}`} small="case studies" />
        <Stat big={`${r.appsSent}/${r.appsGoal}`} small="applications" />
        <Stat big={String(r.daysLeft)} small={`days to ${shortDate(s.deadline)}`} />
        {r.appsPerDayNeeded > 0 && r.daysLeft > 0 && (
          <div className="col-span-3 text-xs text-muted mt-1 num">{r.appsPerDayNeeded} applications a day reaches {r.appsGoal}</div>
        )}
      </section>

      <Counter label="Applications sent" hint={`target ${t.apps_per_day}`} value={d?.apps_sent ?? 0}
        target={t.apps_per_day} onChange={(n) => addApps(date, n)} />
      <Counter label="Case study steps" value={d?.cs_steps ?? 0} target={t.steps_per_day}
        hint={nextStep ? <>next: {nextStep.label} <span className="opacity-70">· {cs!.title}</span></> : `target ${t.steps_per_day}`}
        onChange={(n) => (n > 0 ? stepPlus(date) : stepMinus(date))} />
      <YesNo label="Design exercise" hint={`today: ${prompt.skill.toLowerCase()}`} value={!!d?.exercise}
        yes="Done" no="Not yet" onChange={(v) => setYesNo(date, 'exercise', v)} />
      <YesNo label="Posted work publicly" hint={`${posts} of ${t.posts_per_week} this week`} value={!!d?.posted}
        yes="Posted" no="Not yet" onChange={(v) => setYesNo(date, 'posted', v)} />

      <section className="card">
        <div className="text-xs text-muted">Today's design exercise · {prompt.skill}</div>
        <p className="mt-1 text-base">{prompt.text}</p>
      </section>

      {next && (
        <section className="card flex items-baseline justify-between">
          <div>
            <div className="text-xs text-muted">Next deadline</div>
            <div className="text-base">{next.what} · {shortDate(next.date)}</div>
          </div>
          <div className="text-2xl font-semibold text-primary num">{next.days === 0 ? 'today' : `${next.days} d`}</div>
        </section>
      )}

      {backupDue(s, days.length > 0) && (
        <button className="card w-full text-left" onClick={() => go('menu/backup')}>
          <div className="text-base">Monthly backup</div>
          <div className="text-sm text-muted">Download a copy of your data ›</div>
        </button>
      )}
    </div>
  )
}

function Stat({ big, small }: { big: string; small: string }) {
  return (
    <div>
      <div className="text-2xl font-semibold text-primary num">{big}</div>
      <div className="text-xs text-muted">{small}</div>
    </div>
  )
}
