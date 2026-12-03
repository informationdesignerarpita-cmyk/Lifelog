import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { todayKey } from './date'
import { db } from './db'
import { DEFAULT_SETTINGS, type Application, type BigDay, type CaseStudy, type Day, type Settings } from './types'

const live = <T extends { deleted: boolean }>(rows: T[]) => rows.filter((r) => !r.deleted)

export const useDays = () => useLiveQuery(() => db.days.toArray().then(live), [], [] as Day[])
export const useApplications = () => useLiveQuery(() => db.applications.toArray().then(live), [], [] as Application[])
export const useCaseStudies = () =>
  useLiveQuery(() => db.case_studies.toArray().then((r) => live(r).sort((a, b) => a.position - b.position)), [], [] as CaseStudy[])
export const useBigDays = () =>
  useLiveQuery(() => db.big_days.toArray().then((r) => live(r).sort((a, b) => (a.date < b.date ? 1 : -1))), [], [] as BigDay[])
export const useSettings = (): Settings =>
  useLiveQuery(() => db.settings.get('me'), [], undefined) ?? DEFAULT_SETTINGS

/** Today's India date; updates at midnight and when the app comes back to the front. */
export function useToday(): string {
  const [t, setT] = useState(todayKey)
  useEffect(() => {
    const tick = () => setT(todayKey())
    const id = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return t
}

export function useHash(): [string, (h: string) => void] {
  const [h, setH] = useState(() => location.hash.slice(1) || 'today')
  useEffect(() => {
    const f = () => setH(location.hash.slice(1) || 'today')
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return [h, (x) => (location.hash = x)]
}

export const tap = () => navigator.vibrate?.(8)
