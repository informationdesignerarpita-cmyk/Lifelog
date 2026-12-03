import { useSyncExternalStore } from 'react'
import { db, onLocalChange, SYNCED } from './db'
import { supabase } from './supabase'
import type { Row } from './types'

// Simple two-way sync. Each row: last write wins by updated_at.
// Push: rows marked dirty. Pull: rows the server changed since the last pull
// (server_updated_at is set by a database trigger, so device clocks don't matter for this).

export type SyncState =
  | { kind: 'off' } // no Supabase settings in this build
  | { kind: 'signed-out' }
  | { kind: 'offline' }
  | { kind: 'syncing' }
  | { kind: 'ok'; at: Date }
  | { kind: 'error'; message: string }

let state: SyncState = supabase ? { kind: 'signed-out' } : { kind: 'off' }
const subs = new Set<() => void>()
const set = (s: SyncState) => {
  state = s
  subs.forEach((f) => f())
}
export const useSyncState = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => state,
  )

let running = false
let again = false

export async function syncNow(): Promise<void> {
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return set({ kind: 'signed-out' })
  if (!navigator.onLine) return set({ kind: 'offline' })
  if (running) {
    again = true
    return
  }
  running = true
  set({ kind: 'syncing' })
  try {
    await push(uid)
    await pull()
    set({ kind: 'ok', at: new Date() })
  } catch (e) {
    set({ kind: 'error', message: e instanceof Error ? e.message : String(e) })
  } finally {
    running = false
    if (again) {
      again = false
      void syncNow()
    }
  }
}

async function push(uid: string) {
  for (const t of SYNCED) {
    const table = db.table<Row, string>(t)
    const rows = await table.where('dirty').equals(1).toArray()
    if (!rows.length) continue
    const payload = rows.map(({ dirty: _d, ...r }) => ({ ...r, user_id: uid }))
    const { error } = await supabase!.from(t).upsert(payload, { onConflict: 'user_id,id' })
    if (error) throw new Error(error.message)
    await db.transaction('rw', table, async () => {
      for (const r of rows) {
        const cur = await table.get(r.id)
        // Only clear the mark if nothing changed while we were sending.
        if (cur && cur.updated_at === r.updated_at) await table.update(r.id, { dirty: 0 })
      }
    })
  }
}

const PAGE = 1000

async function pull() {
  for (const t of SYNCED) {
    const table = db.table<Row, string>(t)
    const metaKey = `pulled:${t}`
    const last = (await db.meta.get(metaKey))?.value
    // Re-read the last 10 s each time, in case a write committed late. Merging twice is harmless.
    let since = last ? new Date(new Date(last).getTime() - 10_000).toISOString() : '1970-01-01T00:00:00Z'
    let newest = last ?? since
    for (;;) {
      const { data, error } = await supabase!
        .from(t)
        .select('*')
        .gt('server_updated_at', since)
        .order('server_updated_at')
        .limit(PAGE)
      if (error) throw new Error(error.message)
      if (!data.length) break
      await db.transaction('rw', table, async () => {
        for (const { user_id: _u, server_updated_at: _s, ...row } of data) {
          const local = await table.get(row.id)
          if (!local || !local.dirty || row.updated_at >= local.updated_at) await table.put({ ...row, dirty: 0 } as Row)
        }
      })
      since = data[data.length - 1].server_updated_at
      if (since > newest) newest = since
      if (data.length < PAGE) break
    }
    await db.meta.put({ key: metaKey, value: newest })
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
const soon = (ms = 2000) => {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), ms)
}

/** Call once at start-up. */
export function startSync() {
  if (!supabase) return
  onLocalChange(() => soon())
  addEventListener('online', () => soon(0))
  addEventListener('offline', () => set({ kind: 'offline' }))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && soon(0))
  setInterval(() => document.visibilityState === 'visible' && void syncNow(), 60_000)
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN') soon(0)
    if (event === 'SIGNED_OUT') set({ kind: 'signed-out' })
  })
  soon(0)
}
