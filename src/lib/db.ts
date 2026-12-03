import Dexie, { type Table } from 'dexie'
import { currentCaseStudy, withStageDates } from './logic'
import {
  DEFAULT_SETTINGS,
  DEFAULT_STEPS,
  type Application,
  type BigDay,
  type CaseStudy,
  type Day,
  type Row,
  type Settings,
} from './types'

export class LifeLogDB extends Dexie {
  days!: Table<Day, string>
  applications!: Table<Application, string>
  case_studies!: Table<CaseStudy, string>
  big_days!: Table<BigDay, string>
  settings!: Table<Settings, string>
  meta!: Table<{ key: string; value: string }, string>

  constructor(name = 'life-log') {
    super(name)
    this.version(1).stores({
      days: 'id, dirty',
      applications: 'id, dirty',
      case_studies: 'id, dirty',
      big_days: 'id, dirty',
      settings: 'id, dirty',
      meta: 'key',
    })
  }
}

export const db = new LifeLogDB()

/** Tables that are synced and backed up. */
export const SYNCED = ['days', 'applications', 'case_studies', 'big_days', 'settings'] as const
export type SyncedTable = (typeof SYNCED)[number]

// ---- change notifications (sync listens) ----
const listeners = new Set<() => void>()
export function onLocalChange(f: () => void) {
  listeners.add(f)
  return () => void listeners.delete(f)
}
const changed = () => listeners.forEach((f) => f())

export const newId = () => crypto.randomUUID()
const stamp = <T extends Row>(r: T): T => ({ ...r, updated_at: new Date().toISOString(), dirty: 1 })

export const emptyDay = (id: string): Day => ({
  id,
  apps_sent: 0,
  cs_steps: 0,
  exercise: false,
  posted: false,
  updated_at: '',
  deleted: false,
})

/** Must run inside a transaction that includes db.days. */
async function patchDay(date: string, patch: (d: Day) => Partial<Day>) {
  const d = (await db.days.get(date)) ?? emptyDay(date)
  await db.days.put(stamp({ ...d, ...patch(d), deleted: false }))
}

export async function addApps(date: string, n: number) {
  await db.transaction('rw', db.days, () =>
    patchDay(date, (d) => ({ apps_sent: Math.max(0, d.apps_sent + n) })),
  )
  changed()
}

export async function setYesNo(date: string, field: 'exercise' | 'posted', value: boolean) {
  await db.transaction('rw', db.days, () => patchDay(date, () => ({ [field]: value })))
  changed()
}

// ---- case study steps: the Today counter and the checklist stay in step ----

/** "+" on Today: ticks the next open step of the current case study and counts it. */
export async function stepPlus(date: string) {
  await db.transaction('rw', db.days, db.case_studies, async () => {
    const cs = currentCaseStudy(await db.case_studies.toArray())
    if (cs) {
      const i = cs.steps.findIndex((s) => !s.done_on)
      cs.steps[i] = { ...cs.steps[i], done_on: date }
      await db.case_studies.put(stamp(cs))
    }
    await patchDay(date, (d) => ({ cs_steps: d.cs_steps + 1 }))
  })
  changed()
}

/** "−" on Today: unticks the last step ticked that day, if any, and uncounts it. */
export async function stepMinus(date: string) {
  await db.transaction('rw', db.days, db.case_studies, async () => {
    const d = await db.days.get(date)
    if (!d || d.cs_steps <= 0) return
    const studies = (await db.case_studies.toArray()).filter((c) => !c.deleted).sort((a, b) => b.position - a.position)
    for (const cs of studies) {
      const i = cs.steps.map((s) => s.done_on).lastIndexOf(date)
      if (i >= 0) {
        cs.steps[i] = { ...cs.steps[i], done_on: null }
        await db.case_studies.put(stamp(cs))
        break
      }
    }
    await patchDay(date, (x) => ({ cs_steps: Math.max(0, x.cs_steps - 1) }))
  })
  changed()
}

/** Ticking in the checklist counts on the day it is done; unticking uncounts that day. */
export async function toggleStep(csId: string, stepId: string, today: string) {
  await db.transaction('rw', db.days, db.case_studies, async () => {
    const cs = await db.case_studies.get(csId)
    const step = cs?.steps.find((s) => s.id === stepId)
    if (!cs || !step) return
    if (step.done_on) {
      const was = step.done_on
      step.done_on = null
      await patchDay(was, (d) => ({ cs_steps: Math.max(0, d.cs_steps - 1) }))
    } else {
      step.done_on = today
      await patchDay(today, (d) => ({ cs_steps: d.cs_steps + 1 }))
    }
    await db.case_studies.put(stamp(cs))
  })
  changed()
}

export async function addCaseStudy(title: string) {
  const all = await db.case_studies.toArray()
  const position = all.reduce((m, c) => Math.max(m, c.position), 0) + 1
  await db.case_studies.put(
    stamp({
      id: newId(),
      title,
      position,
      steps: DEFAULT_STEPS.map((label) => ({ id: newId(), label, done_on: null })),
      updated_at: '',
      deleted: false,
    }),
  )
  changed()
}

export async function saveCaseStudy(cs: CaseStudy) {
  await db.case_studies.put(stamp(cs))
  changed()
}

/** Make this the case study that "+ step" on Today works on. */
export async function makeCurrent(csId: string) {
  const all = await db.case_studies.toArray()
  const cs = all.find((c) => c.id === csId)
  if (!cs) return
  cs.position = all.reduce((m, c) => Math.min(m, c.position), 0) - 1
  await saveCaseStudy(cs)
}

// ---- applications ----

export const blankApplication = (): Application => ({
  id: newId(),
  company: '',
  role: '',
  url: '',
  stage: 'applied',
  closes_on: null,
  applied_on: null,
  replied_on: null,
  interview_on: null,
  offer_on: null,
  rejected_on: null,
  updated_at: '',
  deleted: false,
})

/** Saves a new or edited application. The first time it reaches Applied (or later), today's count goes up by 1. */
export async function saveApplication(a: Application, today: string) {
  await db.transaction('rw', db.applications, db.days, async () => {
    const prev = await db.applications.get(a.id)
    const { app, newlyApplied } = withStageDates({ ...a, applied_on: prev?.applied_on ?? a.applied_on }, today)
    await db.applications.put(stamp(app))
    if (newlyApplied) await patchDay(today, (d) => ({ apps_sent: d.apps_sent + 1 }))
  })
  changed()
}

// ---- generic ----

export async function softDelete(table: 'applications' | 'case_studies' | 'big_days', id: string) {
  const t = db.table(table)
  const r = await t.get(id)
  if (r) await t.put(stamp({ ...r, deleted: true }))
  changed()
}

export async function addBigDay(date: string, text: string) {
  await db.big_days.put(stamp({ id: newId(), date, text, updated_at: '', deleted: false }))
  changed()
}

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('me')) ?? DEFAULT_SETTINGS
}

export async function saveSettings(patch: Partial<Settings>) {
  const s = await getSettings()
  await db.settings.put(stamp({ ...s, ...patch, id: 'me' }))
  changed()
}

/** Ask the browser not to clear our storage when space is low. */
export function askPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {})
}
