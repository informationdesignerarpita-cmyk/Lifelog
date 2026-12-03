import { addDays, daysBetween, weekStart } from './date'
import type { Application, CaseStudy, Day, Settings, Targets } from './types'

const ratio = (v: number, target: number) => (target <= 0 ? 1 : Math.min(Math.max(v, 0) / target, 1))

/** A day counts as logged once anything on it is above zero or ticked. */
export function isLogged(d: Day | undefined): d is Day {
  return !!d && !d.deleted && (d.apps_sent > 0 || d.cs_steps > 0 || d.exercise || d.posted)
}

/** Each daily target as a share 0–1. Posting is weekly, so it is not one of them. */
export function dayParts(d: Day, t: Targets): number[] {
  return [ratio(d.apps_sent, t.apps_per_day), ratio(d.cs_steps, t.steps_per_day), d.exercise ? 1 : 0]
}

/** Share of daily targets hit, 0–1. null = nothing logged (an empty spot, never a "miss"). */
export function dayScore(d: Day | undefined, t: Targets): number | null {
  if (!isLogged(d)) return null
  const p = dayParts(d, t)
  return p.reduce((a, b) => a + b, 0) / p.length
}

export function targetsHit(d: Day | undefined, t: Targets): number {
  return d ? dayParts(d, t).filter((x) => x >= 1).length : 0
}

export const isCaseStudyDone = (c: CaseStudy) => c.steps.length > 0 && c.steps.every((s) => s.done_on)

/** The case study that "+ step" works on: first by position with a step still open. */
export function currentCaseStudy(list: CaseStudy[]): CaseStudy | undefined {
  return list
    .filter((c) => !c.deleted && c.steps.some((s) => !s.done_on))
    .sort((a, b) => a.position - b.position)[0]
}

export function readyToHire(days: Day[], studies: CaseStudy[], s: Settings, today: string) {
  const appsSent = days.filter((d) => !d.deleted).reduce((n, d) => n + d.apps_sent, 0)
  const daysLeft = Math.max(0, daysBetween(today, s.deadline))
  const remaining = Math.max(0, s.targets.apps_goal - appsSent)
  return {
    caseStudiesDone: studies.filter((c) => !c.deleted && isCaseStudyDone(c)).length,
    caseStudiesGoal: s.targets.case_studies_goal,
    appsSent,
    appsGoal: s.targets.apps_goal,
    daysLeft,
    appsPerDayNeeded: remaining === 0 ? 0 : daysLeft === 0 ? remaining : Math.ceil((remaining / daysLeft) * 10) / 10,
  }
}

export function postsThisWeek(days: Day[], today: string): number {
  const start = weekStart(today)
  const end = addDays(start, 6)
  return days.filter((d) => !d.deleted && d.posted && d.id >= start && d.id <= end).length
}

const inRange = (k: string | null, a: string, b: string) => !!k && k >= a && k <= b

export interface WeekNumbers {
  apps: number
  steps: number
  exercises: number
  posts: number
  logged: number
  replies: number
  interviews: number
}

export function weekNumbers(days: Day[], apps: Application[], start: string): WeekNumbers {
  const end = addDays(start, 6)
  const wd = days.filter((d) => !d.deleted && d.id >= start && d.id <= end)
  const wa = apps.filter((a) => !a.deleted)
  return {
    apps: wd.reduce((n, d) => n + d.apps_sent, 0),
    steps: wd.reduce((n, d) => n + d.cs_steps, 0),
    exercises: wd.filter((d) => d.exercise).length,
    posts: wd.filter((d) => d.posted).length,
    logged: wd.filter(isLogged).length,
    replies: wa.filter((a) => inRange(a.replied_on, start, end)).length,
    interviews: wa.filter((a) => inRange(a.interview_on, start, end)).length,
  }
}

/** Sets the date of the stage it moves to. `newlyApplied` = first time it counts as sent. */
export function withStageDates(a: Application, today: string): { app: Application; newlyApplied: boolean } {
  const app = { ...a }
  const s = app.stage
  let newlyApplied = false
  if (s !== 'wishlist' && !app.applied_on) {
    app.applied_on = today
    newlyApplied = true
  }
  if ((s === 'replied' || s === 'interview' || s === 'offer') && !app.replied_on) app.replied_on = today
  if (s === 'interview' && !app.interview_on) app.interview_on = today
  if (s === 'offer' && !app.offer_on) app.offer_on = today
  if (s === 'rejected' && !app.rejected_on) app.rejected_on = today
  return { app, newlyApplied }
}

export const FUNNEL_LIMIT = 40

export function funnel(apps: Application[]) {
  const live = apps.filter((a) => !a.deleted)
  const applied = live.filter((a) => a.applied_on).length
  const interviews = live.filter((a) => a.interview_on || a.offer_on).length
  return { applied, interviews, warn: applied >= FUNNEL_LIMIT && interviews === 0 }
}

/** Nearest future closing date of a wishlist job, or the offer deadline if that is sooner. */
export function nextDeadline(apps: Application[], s: Settings, today: string) {
  const options = [
    { what: 'Offer deadline', date: s.deadline },
    ...apps
      .filter((a) => !a.deleted && a.stage === 'wishlist' && a.closes_on && a.closes_on >= today)
      .map((a) => ({ what: `${a.company} closes`, date: a.closes_on as string })),
  ].filter((o) => o.date >= today)
  options.sort((a, b) => (a.date < b.date ? -1 : 1))
  const next = options[0]
  return next ? { ...next, days: daysBetween(today, next.date) } : null
}

/** Heat level 0–4 for a score; -1 = no log. */
export function heatLevel(score: number | null): number {
  if (score === null) return -1
  if (score >= 1) return 4
  if (score >= 2 / 3) return 3
  if (score >= 1 / 3) return 2
  return score > 0 ? 1 : 0
}

export function backupDue(s: Settings, hasData: boolean, now: Date = new Date()): boolean {
  if (!hasData) return false
  if (!s.last_export_at) return true
  return now.getTime() - new Date(s.last_export_at).getTime() > 30 * 86_400_000
}
