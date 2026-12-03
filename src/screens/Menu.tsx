import Account from './menu/Account'
import Backup from './menu/Backup'
import BigDays from './menu/BigDays'
import CaseStudies from './menu/CaseStudies'
import SettingsScreen from './menu/Settings'
import { useSyncState } from '../lib/sync'

const ITEMS = [
  { id: 'big-day', label: 'Big day', hint: 'Add a date to remember' },
  { id: 'case-studies', label: 'Case studies', hint: 'Steps for each case study' },
  { id: 'settings', label: 'Settings', hint: 'Targets, deadline, name' },
  { id: 'backup', label: 'Backup', hint: 'Download or load your data' },
  { id: 'account', label: 'Sync', hint: '' },
]

export default function Menu({ sub, go }: { sub?: string; go: (h: string) => void }) {
  const sync = useSyncState()
  const back = () => go('menu')
  if (sub === 'big-day') return <BigDays back={back} />
  if (sub === 'case-studies') return <CaseStudies back={back} />
  if (sub === 'settings') return <SettingsScreen back={back} />
  if (sub === 'backup') return <Backup back={back} />
  if (sub === 'account') return <Account back={back} />
  const syncHint = {
    off: 'Off: this phone only',
    'signed-out': 'Sign in to sync',
    offline: 'Offline: saved on this device',
    syncing: 'Syncing…',
    ok: 'Up to date',
    error: 'Could not sync, will try again',
  }[sync.kind]
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">Menu</h1>
      <ul className="card p-0 divide-y divide-line">
        {ITEMS.map((i) => (
          <li key={i.id}>
            <button className="w-full text-left px-4 py-3 min-h-16 flex items-center justify-between" onClick={() => go(`menu/${i.id}`)}>
              <span>
                <span className="block text-base">{i.label}</span>
                <span className="block text-sm text-muted">{i.id === 'account' ? syncHint : i.hint}</span>
              </span>
              <span className="text-muted text-xl">›</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
