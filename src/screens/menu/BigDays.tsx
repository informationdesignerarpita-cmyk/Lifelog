import { useState } from 'react'
import { Back } from '../../components/Controls'
import { shortDate } from '../../lib/date'
import { addBigDay, softDelete } from '../../lib/db'
import { useBigDays, useToday } from '../../lib/hooks'

export default function BigDays({ back }: { back: () => void }) {
  const today = useToday()
  const list = useBigDays()
  const [date, setDate] = useState(today)
  const [text, setText] = useState('')
  return (
    <div className="space-y-3">
      <Back onClick={back} />
      <h1 className="text-2xl font-semibold">Big day</h1>
      <form className="card space-y-3" onSubmit={async (e) => {
        e.preventDefault()
        if (!text.trim()) return
        await addBigDay(date, text.trim())
        setText('')
      }}>
        <label className="block"><span className="label">Date</span>
          <input type="date" className="field" value={date} required onChange={(e) => setDate(e.target.value)} /></label>
        <label className="block"><span className="label">What happened (one line)</span>
          <input className="field" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} /></label>
        <button className="btn w-full">Add big day</button>
      </form>
      <ul className="space-y-2">
        {list.map((b) => (
          <li key={b.id} className="card flex items-center justify-between py-2">
            <span><span className="text-sm text-muted">{shortDate(b.date)} {b.date.slice(0, 4)}</span><br />{b.text}</span>
            <button className="text-muted min-h-12 px-3" aria-label={`Delete ${b.text}`}
              onClick={() => confirm('Delete this big day?') && softDelete('big_days', b.id)}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
