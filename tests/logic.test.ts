import { describe, expect, it } from 'vitest'
import {
  currentCaseStudy,
  dayScore,
  funnel,
  heatLevel,
  nextDeadline,
  postsThisWeek,
  readyToHire,
  targetsHit,
  weekNumbers,
  withStageDates,
  backupDue,
} from '../src/lib/logic'
import { DEFAULT_SETTINGS, type Application, type CaseStudy, type Day } from '../src/lib/types'

const T = DEFAULT_SETTINGS.targets // 3 apps, 1 step, exercise
const day = (id: string, p: Partial<Day> = {}): Day => ({
  id, apps_sent: 0, cs_steps: 0, exercise: false, posted: false, updated_at: '', deleted: false, ...p,
})
const app = (p: Partial<Application> = {}): Application => ({
  id: Math.random().toString(), company: 'Acme', role: 'UX intern', url: '', stage: 'applied', closes_on: null,
  applied_on: null, replied_on: null, interview_on: null, offer_on: null, rejected_on: null, updated_at: '', deleted: false, ...p,
})
const cs = (position: number, done: boolean[], p: Partial<CaseStudy> = {}): CaseStudy => ({
  id: `cs${position}`, title: `CS ${position}`, position, updated_at: '', deleted: false,
  steps: done.map((d, i) => ({ id: `s${i}`, label: `Step ${i}`, done_on: d ? '2026-12-01' : null })), ...p,
})

describe('rose / day score', () => {
  it('no log is an empty spot (null), never zero', () => {
    expect(dayScore(undefined, T)).toBeNull()
    expect(dayScore(day('2026-12-03'), T)).toBeNull() // row exists but nothing in it
    expect(dayScore(day('2026-12-03', { apps_sent: 5, deleted: true }), T)).toBeNull()
  })
  it('opens fully when all daily targets are hit', () => {
    expect(dayScore(day('d', { apps_sent: 3, cs_steps: 1, exercise: true }), T)).toBe(1)
  })
  it('extra work does not go above fully open', () => {
    expect(dayScore(day('d', { apps_sent: 9, cs_steps: 4, exercise: true }), T)).toBe(1)
  })
  it('opens partly for partial progress', () => {
    expect(dayScore(day('d', { apps_sent: 3 }), T)).toBeCloseTo(1 / 3)
    expect(dayScore(day('d', { apps_sent: 1, exercise: true }), T)).toBeCloseTo((1 / 3 + 1) / 3)
  })
  it('posting alone logs the day as a closed bud (posting is weekly)', () => {
    expect(dayScore(day('d', { posted: true }), T)).toBe(0)
  })
  it('counts targets hit', () => {
    expect(targetsHit(day('d', { apps_sent: 3, exercise: true }), T)).toBe(2)
  })
  it('a target set to 0 counts as hit', () => {
    expect(dayScore(day('d', { exercise: true }), { ...T, apps_per_day: 0, steps_per_day: 0 })).toBe(1)
  })
  it('maps scores to heat levels', () => {
    expect([null, 0, 0.2, 0.34, 0.7, 1].map(heatLevel)).toEqual([-1, 0, 1, 2, 3, 4])
  })
})

describe('ready to hire', () => {
  it('sums applications, counts finished case studies, days left', () => {
    const r = readyToHire(
      [day('2026-12-01', { apps_sent: 4 }), day('2026-12-02', { apps_sent: 2 }), day('x', { apps_sent: 9, deleted: true })],
      [cs(1, [true, true]), cs(2, [true, false]), cs(3, [true], { deleted: true }), cs(4, [])],
      DEFAULT_SETTINGS,
      '2026-12-03',
    )
    expect(r).toMatchObject({ appsSent: 6, appsGoal: 90, caseStudiesDone: 1, caseStudiesGoal: 3, daysLeft: 35 })
    expect(r.appsPerDayNeeded).toBe(2.4) // 84 / 35
  })
  it('never shows negative days left', () => {
    expect(readyToHire([], [], DEFAULT_SETTINGS, '2027-02-01').daysLeft).toBe(0)
  })
})

describe('case studies', () => {
  it('current = first by position with an open step', () => {
    expect(currentCaseStudy([cs(2, [false]), cs(1, [true]), cs(3, [false])])?.id).toBe('cs2')
  })
})

describe('weeks', () => {
  const days = [
    day('2026-11-30', { posted: true, apps_sent: 2 }),
    day('2026-12-02', { posted: true, exercise: true }),
    day('2026-11-29', { posted: true, apps_sent: 5 }), // last week
  ]
  it('counts posts Monday–Sunday', () => {
    expect(postsThisWeek(days, '2026-12-03')).toBe(2)
  })
  it('compares weeks, with replies and interviews from Jobs', () => {
    const apps = [app({ replied_on: '2026-12-01', interview_on: '2026-12-02' }), app({ replied_on: '2026-11-25' })]
    expect(weekNumbers(days, apps, '2026-11-30')).toEqual({
      apps: 2, steps: 0, exercises: 1, posts: 2, logged: 2, replies: 1, interviews: 1,
    })
    expect(weekNumbers(days, apps, '2026-11-23')).toMatchObject({ apps: 5, replies: 1, interviews: 0 })
  })
})

describe('applications', () => {
  it('reaching Applied the first time counts as sent, once', () => {
    const a = withStageDates(app({ stage: 'applied' }), '2026-12-03')
    expect(a.newlyApplied).toBe(true)
    expect(a.app.applied_on).toBe('2026-12-03')
    expect(withStageDates({ ...a.app, stage: 'replied' }, '2026-12-05').newlyApplied).toBe(false)
  })
  it('wishlist does not count', () => {
    expect(withStageDates(app({ stage: 'wishlist' }), '2026-12-03').newlyApplied).toBe(false)
  })
  it('an interview implies a reply', () => {
    const { app: a } = withStageDates(app({ stage: 'interview', applied_on: '2026-12-01' }), '2026-12-03')
    expect(a).toMatchObject({ replied_on: '2026-12-03', interview_on: '2026-12-03' })
  })
  it('warns at 40 applications with no interviews', () => {
    const many = (n: number, p: Partial<Application> = {}) =>
      Array.from({ length: n }, () => app({ applied_on: '2026-12-01', ...p }))
    expect(funnel(many(39)).warn).toBe(false)
    expect(funnel(many(40)).warn).toBe(true)
    expect(funnel([...many(40), app({ applied_on: 'x', interview_on: 'y' })]).warn).toBe(false)
    expect(funnel([...many(40), app({ stage: 'wishlist' })]).applied).toBe(40)
  })
  it('next deadline is the nearest wishlist closing date or the offer deadline', () => {
    const apps = [app({ stage: 'wishlist', company: 'Figma', closes_on: '2026-12-10' }), app({ stage: 'wishlist', closes_on: '2026-12-01' })]
    expect(nextDeadline(apps, DEFAULT_SETTINGS, '2026-12-03')).toEqual({ what: 'Figma closes', date: '2026-12-10', days: 7 })
    expect(nextDeadline([], DEFAULT_SETTINGS, '2026-12-03')).toMatchObject({ what: 'Offer deadline', days: 35 })
  })
})

describe('backup reminder', () => {
  it('asks monthly, only once there is data', () => {
    const now = new Date('2026-12-03T00:00:00Z')
    expect(backupDue(DEFAULT_SETTINGS, false, now)).toBe(false)
    expect(backupDue(DEFAULT_SETTINGS, true, now)).toBe(true)
    expect(backupDue({ ...DEFAULT_SETTINGS, last_export_at: '2026-11-20T00:00:00Z' }, true, now)).toBe(false)
    expect(backupDue({ ...DEFAULT_SETTINGS, last_export_at: '2026-10-20T00:00:00Z' }, true, now)).toBe(true)
  })
})
