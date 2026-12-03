import { beforeEach, describe, expect, it } from 'vitest'
import { buildBackup, daysCsv, importBackup, parseBackup, shouldTake } from '../src/lib/backup'
import { addApps, addBigDay, addCaseStudy, blankApplication, db, saveApplication, saveSettings, setYesNo } from '../src/lib/db'
import { DEFAULT_SETTINGS, type Day } from '../src/lib/types'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

async function seed() {
  await addApps('2026-12-01', 2)
  await setYesNo('2026-12-02', 'exercise', true)
  await saveApplication({ ...blankApplication(), company: 'Acme, Inc', role: 'UX intern' }, '2026-12-02')
  await addCaseStudy('Bill splitting')
  await addBigDay('2026-11-15', 'First portfolio review')
  await saveSettings({ name: 'Arpita', deadline: '2027-01-07' })
}

describe('export / import', () => {
  it('round-trips everything', async () => {
    await seed()
    const before = await buildBackup()
    const text = JSON.stringify(before)
    await Promise.all(db.tables.map((t) => t.clear()))

    const res = await importBackup(parseBackup(text))
    const after = await buildBackup()
    expect(after.data).toEqual(before.data)
    expect(res.taken).toBe(Object.values(before.data).flat().length)
    // imported rows go to the server on next sync
    expect((await db.days.toArray()).every((d) => d.dirty === 1)).toBe(true)
  })

  it('export has no local-only fields', async () => {
    await seed()
    const b = await buildBackup()
    expect(b).toMatchObject({ format: 'life-log', version: 2 })
    expect(JSON.stringify(b)).not.toContain('"dirty"')
  })

  it('keeps newer local changes over an older backup', async () => {
    await seed()
    const old = JSON.stringify(await buildBackup())
    await new Promise((r) => setTimeout(r, 5))
    await addApps('2026-12-01', 1) // now 3, newer than the backup
    const res = await importBackup(parseBackup(old))
    expect((await db.days.get('2026-12-01'))?.apps_sent).toBe(3)
    expect(res.kept).toBe(1)
  })

  it('newest copy wins, ties go to the backup', () => {
    const r = (updated_at: string) => ({ id: 'a', updated_at, deleted: false })
    expect(shouldTake(undefined, r('2026'))).toBe(true)
    expect(shouldTake(r('2026-12-02'), r('2026-12-01'))).toBe(false)
    expect(shouldTake(r('2026-12-01'), r('2026-12-01'))).toBe(true)
  })

  it('refuses files that are not backups, with plain messages', () => {
    expect(() => parseBackup('hello')).toThrow(/not JSON/)
    expect(() => parseBackup('{"days":[]}')).toThrow(/not a Life Log v2 backup/)
    expect(() => parseBackup('{"format":"life-log","version":9,"data":{}}')).toThrow(/newer version/)
    expect(() => parseBackup('{"format":"life-log","version":2,"data":{"days":[{"apps_sent":1}]}}')).toThrow(/without an id/)
  })

  it('accepts a backup with missing tables', () => {
    const b = parseBackup('{"format":"life-log","version":2,"exported_at":"x","data":{}}')
    expect(b.data.days).toEqual([])
  })
})

describe('CSV of daily numbers', () => {
  it('one row per day in date order, with share of targets', () => {
    const d = (id: string, p: Partial<Day>): Day => ({ id, apps_sent: 0, cs_steps: 0, exercise: false, posted: false, updated_at: '', deleted: false, ...p })
    const csv = daysCsv(
      [d('2026-12-02', { apps_sent: 3, cs_steps: 1, exercise: true, posted: true }), d('2026-12-01', { apps_sent: 1 }), d('2026-11-01', { deleted: true })],
      DEFAULT_SETTINGS.targets,
    )
    expect(csv).toBe(
      'date,applications_sent,case_study_steps,design_exercise,posted_work,share_of_daily_targets\n' +
        '2026-12-01,1,0,no,no,0.11\n' +
        '2026-12-02,3,1,yes,yes,1.00\n',
    )
  })
})
