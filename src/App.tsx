import { useHash } from './lib/hooks'
import Jobs from './screens/Jobs'
import Menu from './screens/Menu'
import Progress from './screens/Progress'
import Today from './screens/Today'

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'progress', label: 'Progress' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'menu', label: 'Menu' },
] as const

export default function App() {
  const [hash, go] = useHash()
  const [tab, sub] = hash.split('/')
  return (
    <div className="mx-auto max-w-md min-h-dvh pb-24" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
      <main className="px-4">
        {tab === 'progress' ? <Progress /> : tab === 'jobs' ? <Jobs /> : tab === 'menu' ? <Menu sub={sub} go={go} /> : <Today go={go} />}
      </main>
      <nav className="fixed bottom-0 inset-x-0 bg-surface border-t border-line"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto max-w-md grid grid-cols-4">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={`h-16 text-base ${tab === t.id || (!tab && t.id === 'today') ? 'text-primary font-semibold' : 'text-muted'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
