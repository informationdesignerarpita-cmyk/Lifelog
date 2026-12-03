import { useEffect, useState } from 'react'
import { Back } from '../../components/Controls'
import { supabase } from '../../lib/supabase'
import { syncNow, useSyncState } from '../../lib/sync'

export default function Account({ back }: { back: () => void }) {
  const sync = useSyncState()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [user, setUser] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase?.auth.getSession().then(({ data }) => setUser(data.session?.user.email ?? null))
    const sub = supabase?.auth.onAuthStateChange((_e, session) => setUser(session?.user.email ?? null))
    return () => sub?.data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <div className="space-y-3">
        <Back onClick={back} />
        <h1 className="text-2xl font-semibold">Sync</h1>
        <p className="card">Sync is off in this build. Everything is saved on this device. See README to turn it on.</p>
      </div>
    )
  }

  const status = {
    off: '', 'signed-out': 'Not signed in', offline: 'Offline. Changes are saved here and will sync when you are back online.',
    syncing: 'Syncing…', ok: 'Up to date', error: `Could not sync: ${sync.kind === 'error' ? sync.message : ''}`,
  }[sync.kind]

  return (
    <div className="space-y-3">
      <Back onClick={back} />
      <h1 className="text-2xl font-semibold">Sync</h1>
      {user ? (
        <>
          <div className="card">
            <div className="text-sm text-muted">Signed in as</div>
            <div className="text-base break-all">{user}</div>
            <div className="text-sm mt-2" role="status">
              {status}{sync.kind === 'ok' && ` · ${sync.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
            </div>
          </div>
          <button className="btn w-full" onClick={() => syncNow()}>Sync now</button>
          <button className="btn-line w-full" onClick={() => supabase!.auth.signOut()}>Sign out</button>
          <p className="text-sm text-muted">Signing out keeps the data on this device.</p>
        </>
      ) : !sent ? (
        <form className="card space-y-3" onSubmit={async (e) => {
          e.preventDefault()
          setMsg('')
          const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
          if (error) setMsg(error.message)
          else setSent(true)
        }}>
          <label className="block"><span className="label">Email</span>
            <input type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="btn w-full">Email me a sign-in code</button>
          {msg && <p className="text-sm" role="alert">{msg}</p>}
        </form>
      ) : (
        <form className="card space-y-3" onSubmit={async (e) => {
          e.preventDefault()
          setMsg('')
          const { error } = await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
          if (error) setMsg(error.message)
        }}>
          <p className="text-base">A code was sent to {email}.</p>
          <label className="block"><span className="label">Code</span>
            <input className="field text-2xl tracking-widest num" inputMode="numeric" autoComplete="one-time-code" required
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></label>
          <button className="btn w-full">Sign in</button>
          <button type="button" className="text-sm text-muted min-h-12 w-full" onClick={() => setSent(false)}>Use another email</button>
          {msg && <p className="text-sm" role="alert">{msg}</p>}
        </form>
      )}
    </div>
  )
}
