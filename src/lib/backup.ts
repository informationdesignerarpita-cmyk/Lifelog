import { db, SYNCED, type LifeLogDB, type SyncedTable } from './db'
import { dayScore } from './logic'
import type { Day, Row, Targets } from './types'

export const BACKUP_FORMAT = 'life-log'
export const BACKUP_VERSION = 2

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: number
  exported_at: string
  data: Record<SyncedTable, Row[]>
}

const strip = ({ dirty: _d, ...r }: Row) => r

export async function buildBackup(database: LifeLogDB = db): Promise<Backup> {
  const data = {} as Record<SyncedTable, Row[]>
  for (const t of SYNCED) data[t] = (await database.table(t).toArray()).map(strip)
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exported_at: new Date().toISOString(), data }
}

export function daysCsv(days: Day[], t: Targets): string {
  const head = 'date,applications_sent,case_study_steps,design_exercise,posted_work,share_of_daily_targets'
  const rows = days
    .filter((d) => !d.deleted)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((d) => {
      const s = dayScore(d, t)
      return [d.id, d.apps_sent, d.cs_steps, d.exercise ? 'yes' : 'no', d.posted ? 'yes' : 'no', s === null ? '' : s.toFixed(2)].join(',')
    })
  return [head, ...rows].join('\n') + '\n'
}

/** Reads a backup file. Throws an Error with a plain message if it is not one. */
export function parseBackup(text: string): Backup {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('This file is not a backup (it is not JSON).')
  }
  const b = json as Partial<Backup>
  if (b?.format !== BACKUP_FORMAT || typeof b.data !== 'object' || b.data === null) {
    // TODO: read the v1 format once a sample file is available.
    throw new Error('This is not a Life Log v2 backup. v1 files can be read once a sample is added.')
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new Error('This backup is from a newer version of the app. Update the app first.')
  }
  for (const t of SYNCED) {
    const rows = (b.data as Record<string, unknown>)[t] ?? []
    if (!Array.isArray(rows)) throw new Error(`The backup's "${t}" part is damaged.`)
    for (const r of rows as Row[]) {
      if (typeof r?.id !== 'string' || typeof r.updated_at !== 'string') {
        throw new Error(`The backup's "${t}" part has a row without an id or date.`)
      }
    }
    ;(b.data as Record<string, unknown>)[t] = rows
  }
  return b as Backup
}

/** Keep whichever copy was changed last. Ties go to the backup. */
export const shouldTake = (existing: Row | undefined, incoming: Row) =>
  !existing || incoming.updated_at >= existing.updated_at

export async function importBackup(b: Backup, database: LifeLogDB = db) {
  let taken = 0
  let kept = 0
  await database.transaction('rw', SYNCED.map((t) => database.table(t)), async () => {
    for (const t of SYNCED) {
      const table = database.table(t)
      for (const row of b.data[t]) {
        if (shouldTake(await table.get(row.id), row)) {
          // dirty = 1 so imported rows are sent to the server on the next sync.
          await table.put({ ...strip(row), deleted: !!row.deleted, dirty: 1 })
          taken++
        } else kept++
      }
    }
  })
  return { taken, kept }
}
