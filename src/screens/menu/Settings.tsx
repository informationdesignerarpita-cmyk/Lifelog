import { useEffect, useState } from 'react'
import { Back } from '../../components/Controls'
import { saveSettings } from '../../lib/db'
import { useSettings } from '../../lib/hooks'
import type { Targets } from '../../lib/types'

const NUMBERS: [keyof Targets, string][] = [
  ['apps_per_day', 'Applications a day'],
  ['steps_per_day', 'Case study steps a day'],
  ['posts_per_week', 'Posts a week'],
  ['apps_goal', 'Applications in total'],
  ['case_studies_goal', 'Finished case studies'],
]

export default function SettingsScreen({ back }: { back: () => void }) {
  const s = useSettings()
  const [form, setForm] = useState(s)
  const [saved, setSaved] = useState(false)
  useEffect(() => setForm(s), [s])
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault()
      await saveSettings({ name: form.name.trim(), deadline: form.deadline, targets: form.targets })
      setSaved(true)
    }}>
      <Back onClick={back} />
      <h1 className="text-2xl font-semibold">Settings</h1>
      <div className="card space-y-3">
        <label className="block"><span className="label">Name</span>
          <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="block"><span className="label">Offer deadline</span>
          <input type="date" required className="field" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
      </div>
      <div className="card space-y-3">
        <div className="text-sm text-muted">Targets (the design exercise target is "done" each day)</div>
        {NUMBERS.map(([k, l]) => (
          <label key={k} className="flex items-center justify-between gap-3">
            <span>{l}</span>
            <input type="number" inputMode="numeric" min={0} max={999} required className="field w-24 text-right num"
              value={form.targets[k]}
              onChange={(e) => setForm({ ...form, targets: { ...form.targets, [k]: Math.max(0, Number(e.target.value)) } })} />
          </label>
        ))}
      </div>
      <button className="btn w-full">{saved ? 'Saved ✓' : 'Save'}</button>
    </form>
  )
}
