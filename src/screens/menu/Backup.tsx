import { useState } from 'react'
import { Back } from '../../components/Controls'
import { buildBackup, daysCsv, importBackup, parseBackup } from '../../lib/backup'
import { addDays, todayKey } from '../../lib/date'
import { saveSettings } from '../../lib/db'
import { icsEvent, saveFile } from '../../lib/files'
import { useDays, useSettings } from '../../lib/hooks'

export default function Backup({ back }: { back: () => void }) {
  const s = useSettings()
  const days = useDays()
  const [msg, setMsg] = useState('')
  const stamp = todayKey()

  const exportJson = async () => {
    const b = await buildBackup()
    await saveFile(`life-log-${stamp}.json`, 'application/json', JSON.stringify(b, null, 1))
    await saveSettings({ last_export_at: new Date().toISOString() })
    setMsg('Backup saved.')
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const b = parseBackup(await f.text())
      if (!confirm(`Load backup from ${b.exported_at.slice(0, 10)}? Newer changes on this device are kept.`)) return
      const r = await importBackup(b)
      setMsg(`Loaded ${r.taken} items. Kept ${r.kept} newer items already here.`)
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  return (
    <div className="space-y-3">
      <Back onClick={back} />
      <h1 className="text-2xl font-semibold">Backup</h1>
      <p className="text-sm text-muted">
        Last backup: {s.last_export_at ? new Date(s.last_export_at).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : 'never'}
      </p>
      <button className="btn w-full" onClick={exportJson}>Download full backup (JSON)</button>
      <button className="btn-line w-full" onClick={() => saveFile(`life-log-days-${stamp}.csv`, 'text/csv', daysCsv(days, s.targets))}>
        Download daily numbers (CSV)
      </button>
      <label className="btn-line w-full flex items-center justify-center">
        Load a backup (JSON)
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      <button className="btn-line w-full"
        onClick={() => saveFile('life-log-backup-reminder.ics', 'text/calendar',
          icsEvent({ uid: 'monthly-backup', date: addDays(stamp, 1), title: 'Life Log: download a backup', monthly: true }))}>
        Add a monthly reminder to my calendar
      </button>
      {msg && <p className="card text-base" role="status">{msg}</p>}
    </div>
  )
}
