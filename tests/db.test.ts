import { beforeEach, describe, expect, it } from 'vitest'
import {
  addApps, addCaseStudy, blankApplication, db, saveApplication, setYesNo, stepMinus, stepPlus, toggleStep,
} from '../src/lib/db'

const D = '2026-12-03'
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('logging a day', () => {
  it('counts never go below zero and every write is marked for sync', async () => {
    await addApps(D, 1)
    await addApps(D, -1)
    await addApps(D, -1)
    await setYesNo(D, 'exercise', true)
    expect(await db.days.get(D)).toMatchObject({ apps_sent: 0, exercise: true, dirty: 1 })
  })

  it('adding an Applied application counts once; a wishlist one does not', async () => {
    const a = { ...blankApplication(), company: 'Acme' }
    await saveApplication(a, D)
    await saveApplication({ ...a, stage: 'interview' }, D) // editing later does not count again
    await saveApplication({ ...blankApplication(), stage: 'wishlist' }, D)
    expect((await db.days.get(D))?.apps_sent).toBe(1)
  })

  it('moving from Wishlist to Applied counts on that day', async () => {
    const a = { ...blankApplication(), stage: 'wishlist' as const }
    await saveApplication(a, '2026-12-01')
    await saveApplication({ ...a, stage: 'applied' }, D)
    expect((await db.days.get(D))?.apps_sent).toBe(1)
    expect(await db.days.get('2026-12-01')).toBeUndefined()
  })
})

describe('case study steps: Today counter and checklist agree', () => {
  it('+ ticks the next step, − unticks it', async () => {
    await addCaseStudy('Bill splitting')
    await stepPlus(D)
    await stepPlus(D)
    let [cs] = await db.case_studies.toArray()
    expect(cs.steps.filter((s) => s.done_on === D)).toHaveLength(2)
    expect((await db.days.get(D))?.cs_steps).toBe(2)
    await stepMinus(D)
    ;[cs] = await db.case_studies.toArray()
    expect(cs.steps.map((s) => !!s.done_on).slice(0, 3)).toEqual([true, false, false])
    expect((await db.days.get(D))?.cs_steps).toBe(1)
  })

  it('unticking in the checklist uncounts the day it was done', async () => {
    await addCaseStudy('A')
    await stepPlus('2026-12-01')
    const [cs] = await db.case_studies.toArray()
    await toggleStep(cs.id, cs.steps[0].id, D)
    expect((await db.days.get('2026-12-01'))?.cs_steps).toBe(0)
    await toggleStep(cs.id, cs.steps[0].id, D)
    expect((await db.days.get(D))?.cs_steps).toBe(1)
  })

  it('+ with no case study still counts', async () => {
    await stepPlus(D)
    expect((await db.days.get(D))?.cs_steps).toBe(1)
  })
})
