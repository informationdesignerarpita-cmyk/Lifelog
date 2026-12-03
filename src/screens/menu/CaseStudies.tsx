import { useState } from 'react'
import { Back } from '../../components/Controls'
import { shortDate } from '../../lib/date'
import { addCaseStudy, makeCurrent, newId, saveCaseStudy, softDelete, toggleStep } from '../../lib/db'
import { tap, useCaseStudies, useToday } from '../../lib/hooks'
import { currentCaseStudy, isCaseStudyDone } from '../../lib/logic'
import type { CaseStudy } from '../../lib/types'

export default function CaseStudies({ back }: { back: () => void }) {
  const list = useCaseStudies()
  const today = useToday()
  const [title, setTitle] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const current = currentCaseStudy(list)

  return (
    <div className="space-y-3">
      <Back onClick={back} />
      <h1 className="text-2xl font-semibold">Case studies</h1>
      <p className="text-sm text-muted">"+" on Today ticks the next step of the current case study.</p>
      {list.map((cs) => {
        const done = cs.steps.filter((s) => s.done_on).length
        const isOpen = open === cs.id || (open === null && cs.id === current?.id)
        return (
          <section key={cs.id} className="card">
            <button className="w-full flex items-center justify-between text-left min-h-12" onClick={() => setOpen(isOpen ? '' : cs.id)}>
              <span>
                <span className="block text-base font-medium">{cs.title}</span>
                <span className="block text-sm text-muted num">
                  {isCaseStudyDone(cs) ? 'Finished' : `${done} of ${cs.steps.length} steps`}
                  {cs.id === current?.id && ' · current'}
                </span>
              </span>
              <span className="text-muted">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen && editing !== cs.id && (
              <>
                <ul className="mt-2">
                  {cs.steps.map((s) => (
                    <li key={s.id}>
                      <button className="w-full flex items-center gap-3 min-h-12 text-left" aria-pressed={!!s.done_on}
                        onClick={() => (tap(), toggleStep(cs.id, s.id, today))}>
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${s.done_on ? 'bg-btn text-btn-ink' : 'border-2 border-line'}`}>
                          {s.done_on && '✓'}
                        </span>
                        <span className={s.done_on ? 'text-muted' : ''}>{s.label}</span>
                        {s.done_on && <span className="ml-auto text-xs text-muted">{shortDate(s.done_on)}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 mt-2">
                  {cs.id !== current?.id && !isCaseStudyDone(cs) && (
                    <button className="btn-line flex-1 text-sm" onClick={() => makeCurrent(cs.id)}>Make current</button>
                  )}
                  <button className="btn-line flex-1 text-sm" onClick={() => setEditing(cs.id)}>Edit</button>
                </div>
              </>
            )}
            {editing === cs.id && <EditCaseStudy cs={cs} done={() => setEditing(null)} />}
          </section>
        )
      })}
      <form className="card flex gap-2" onSubmit={async (e) => {
        e.preventDefault()
        if (!title.trim()) return
        await addCaseStudy(title.trim())
        setTitle('')
      }}>
        <input className="field" placeholder="New case study title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn shrink-0">Add</button>
      </form>
    </div>
  )
}

function EditCaseStudy({ cs, done }: { cs: CaseStudy; done: () => void }) {
  const [c, setC] = useState(cs)
  const setStep = (i: number, label: string) => setC({ ...c, steps: c.steps.map((s, j) => (j === i ? { ...s, label } : s)) })
  return (
    <div className="mt-3 space-y-2">
      <input className="field" value={c.title} aria-label="Title" onChange={(e) => setC({ ...c, title: e.target.value })} />
      {c.steps.map((s, i) => (
        <div key={s.id} className="flex gap-2">
          <input className="field" value={s.label} aria-label={`Step ${i + 1}`} onChange={(e) => setStep(i, e.target.value)} />
          <button className="btn-line px-3" aria-label={`Remove ${s.label}`}
            onClick={() => setC({ ...c, steps: c.steps.filter((_, j) => j !== i) })}>✕</button>
        </div>
      ))}
      <button className="btn-line w-full text-sm"
        onClick={() => setC({ ...c, steps: [...c.steps, { id: newId(), label: 'New step', done_on: null }] })}>+ Add step</button>
      <div className="flex gap-2">
        <button className="btn flex-1" onClick={async () => {
          await saveCaseStudy({ ...c, steps: c.steps.filter((s) => s.label.trim()) })
          done()
        }}>Save</button>
        <button className="btn-line flex-1" onClick={done}>Cancel</button>
      </div>
      <button className="text-sm text-muted min-h-12 w-full"
        onClick={async () => { if (confirm(`Delete "${cs.title}"?`)) { await softDelete('case_studies', cs.id); done() } }}>
        Delete case study
      </button>
    </div>
  )
}
