import { useState } from 'react'
import { shortDate } from '../lib/date'
import { blankApplication, saveApplication, softDelete } from '../lib/db'
import { useApplications, useToday } from '../lib/hooks'
import { funnel } from '../lib/logic'
import { STAGES, STAGE_LABEL, type Application, type Stage } from '../lib/types'

export default function Jobs() {
  const today = useToday()
  const apps = useApplications()
  const [filter, setFilter] = useState<Stage | 'all'>('all')
  const [editing, setEditing] = useState<Application | null>(null)
  const f = funnel(apps)
  const count = (s: Stage) => apps.filter((a) => a.stage === s).length
  const list = apps
    .filter((a) => filter === 'all' || a.stage === filter)
    .sort((a, b) => ((b.applied_on ?? b.updated_at) > (a.applied_on ?? a.updated_at) ? 1 : -1))

  if (editing) return <AppForm app={editing} today={today} done={() => setEditing(null)} />

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Jobs</h1>
        <button className="btn" onClick={() => setEditing(blankApplication())}>+ Add</button>
      </div>

      {f.warn && (
        <section className="card border-2 border-primary">
          <div className="text-base font-medium">Fix portfolio and resume before sending more.</div>
          <div className="text-sm text-muted num">{f.applied} applications, 0 interviews so far.</div>
        </section>
      )}

      <div className="grid grid-cols-3 gap-2">
        {STAGES.map((s) => (
          <button key={s} onClick={() => setFilter(filter === s ? 'all' : s)} aria-pressed={filter === s}
            className={`rounded-xl py-2 ${filter === s ? 'bg-btn text-btn-ink' : 'bg-surface'}`}>
            <div className="text-xl font-semibold num">{count(s)}</div>
            <div className={`text-xs ${filter === s ? '' : 'text-muted'}`}>{STAGE_LABEL[s]}</div>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="text-muted text-center py-8">{apps.length ? 'None at this stage.' : 'No applications yet.'}</p>
      ) : (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="card flex items-center gap-3 py-3">
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(a)}>
                <div className="text-base font-medium truncate">{a.company || 'Untitled'}</div>
                <div className="text-sm text-muted line-clamp-2">
                  {a.role}
                  {a.applied_on ? ` · applied ${shortDate(a.applied_on)}` : a.closes_on ? ` · closes ${shortDate(a.closes_on)}` : ''}
                </div>
              </button>
              {a.url && (
                <a href={a.url} target="_blank" rel="noreferrer noopener" className="text-primary text-xl px-2 min-h-12 flex items-center"
                  aria-label={`Open ${a.company} job post`}>↗</a>
              )}
              <select value={a.stage} aria-label={`Stage for ${a.company}`}
                onChange={(e) => saveApplication({ ...a, stage: e.target.value as Stage }, today)}
                className="field w-auto min-h-12 pr-2 text-sm">
                {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AppForm({ app, today, done }: { app: Application; today: string; done: () => void }) {
  const [a, setA] = useState(app)
  const isNew = !app.updated_at
  const set = (p: Partial<Application>) => setA({ ...a, ...p })
  const save = async () => {
    const url = a.url.trim() && !/^https?:\/\//i.test(a.url.trim()) ? `https://${a.url.trim()}` : a.url.trim()
    await saveApplication({ ...a, url, company: a.company.trim(), role: a.role.trim() }, today)
    done()
  }
  return (
    <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save())}>
      <div className="flex items-center justify-between">
        <button type="button" className="text-primary min-h-12 text-base" onClick={done}>‹ Jobs</button>
        <h1 className="text-lg font-semibold">{isNew ? 'New application' : 'Edit application'}</h1>
        <span className="w-12" />
      </div>
      <div className="card space-y-3">
        <label className="block"><span className="label">Company</span>
          <input className="field" required autoFocus={isNew} value={a.company} onChange={(e) => set({ company: e.target.value })} /></label>
        <label className="block"><span className="label">Role</span>
          <input className="field" value={a.role} onChange={(e) => set({ role: e.target.value })} /></label>
        <label className="block"><span className="label">Link</span>
          <input className="field" inputMode="url" value={a.url} onChange={(e) => set({ url: e.target.value })} /></label>
        <div>
          <span className="label">Stage</span>
          <div className="grid grid-cols-3 gap-2">
            {STAGES.map((s) => (
              <button type="button" key={s} onClick={() => set({ stage: s })} aria-pressed={a.stage === s}
                className={a.stage === s ? 'btn text-sm' : 'btn-line text-sm'}>{STAGE_LABEL[s]}</button>
            ))}
          </div>
        </div>
        {a.stage === 'wishlist' && (
          <label className="block"><span className="label">Closing date (optional)</span>
            <input type="date" className="field" value={a.closes_on ?? ''} onChange={(e) => set({ closes_on: e.target.value || null })} /></label>
        )}
        {isNew && a.stage !== 'wishlist' && <p className="text-sm text-muted">Saving adds 1 to today's applications sent.</p>}
      </div>
      <button className="btn w-full">Save</button>
      {!isNew && (
        <button type="button" className="btn-line w-full"
          onClick={async () => { if (confirm(`Delete ${a.company}?`)) { await softDelete('applications', a.id); done() } }}>
          Delete
        </button>
      )}
    </form>
  )
}
