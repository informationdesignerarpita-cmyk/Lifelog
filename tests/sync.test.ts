import { beforeEach, describe, expect, it, vi } from 'vitest'

// In-memory stand-in for Supabase: upsert stamps server_updated_at like the database trigger does.
const fake = vi.hoisted(() => {
  const server: Record<string, Record<string, unknown>[]> = {}
  let clock = 0
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: (t: string) => ({
      upsert: async (rows: Record<string, unknown>[]) => {
        const list = (server[t] ??= [])
        for (const r of rows) {
          const row = { ...r, server_updated_at: new Date(Date.UTC(2026, 0, 1, 0, 0, ++clock)).toISOString() }
          const i = list.findIndex((x) => x.id === r.id)
          if (i >= 0) list[i] = row
          else list.push(row)
        }
        return { error: null }
      },
      select: () => {
        let since = ''
        const q = {
          gt: (_c: string, v: string) => ((since = v), q),
          order: () => q,
          limit: async (n: number) => ({
            error: null,
            data: (server[t] ?? [])
              .filter((r) => (r.server_updated_at as string) > since)
              .sort((a, b) => ((a.server_updated_at as string) < (b.server_updated_at as string) ? -1 : 1))
              .slice(0, n),
          }),
        }
        return q
      },
    }),
  }
  return { server, client }
})
vi.mock('../src/lib/supabase', () => ({ supabase: fake.client }))

import { addApps, db, setYesNo } from '../src/lib/db'
import { syncNow } from '../src/lib/sync'

/** A fresh device: empty local database, same account. */
const newDevice = () => Promise.all(db.tables.map((t) => t.clear()))

beforeEach(async () => {
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
  for (const k of Object.keys(fake.server)) delete fake.server[k]
  await newDevice()
})

describe('sync', () => {
  it('a day logged on the phone shows up on the laptop', async () => {
    await addApps('2026-12-03', 2) // phone, offline
    await syncNow() // phone reconnects
    expect(fake.server.days).toHaveLength(1)
    expect(fake.server.days[0]).toMatchObject({ user_id: 'u1', id: '2026-12-03', apps_sent: 2 })
    expect(fake.server.days[0]).not.toHaveProperty('dirty')
    expect((await db.days.get('2026-12-03'))?.dirty).toBe(0)

    await newDevice() // laptop
    await syncNow()
    expect(await db.days.get('2026-12-03')).toMatchObject({ apps_sent: 2, dirty: 0 })
  })

  it('a tap made while a sync is running is not lost', async () => {
    await addApps('2026-12-03', 1)
    await syncNow()
    await db.meta.clear() // force the next pull to bring the day back
    const real = fake.client.from
    fake.client.from = ((t: string) => {
      const q = real(t)
      return {
        ...q,
        select: () => {
          const sel = q.select()
          const limit = sel.limit
          sel.limit = async (n: number) => {
            if (t === 'days') {
              await new Promise((r) => setTimeout(r, 5))
              await setYesNo('2026-12-03', 'exercise', true) // tap lands mid-sync
            }
            return limit(n)
          }
          return sel
        },
      }
    }) as typeof real
    await syncNow()
    fake.client.from = real
    expect(await db.days.get('2026-12-03')).toMatchObject({ exercise: true, apps_sent: 1, dirty: 1 })
    await syncNow() // and it is sent next time
    expect(fake.server.days[0]).toMatchObject({ exercise: true })
  })

  it('later edits from another device win', async () => {
    await addApps('2026-12-03', 1)
    await syncNow()
    // laptop edits the same day later
    const row = fake.server.days[0]
    await fake.client.from('days').upsert([{ ...row, apps_sent: 5, updated_at: new Date(Date.now() + 1000).toISOString() }])
    await syncNow()
    expect((await db.days.get('2026-12-03'))?.apps_sent).toBe(5)
  })
})
