/** Saves a file. On phones, opens the share sheet ("Save to Files") when it can. */
export async function saveFile(name: string, type: string, text: string) {
  const file = new File([text], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const esc = (s: string) => s.replace(/[\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n')

/** A calendar file with one all-day event at 10:00 India time, optionally repeating monthly. */
export function icsEvent(o: { uid: string; date: string; title: string; note?: string; monthly?: boolean }): string {
  const d = o.date.replace(/-/g, '')
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life Log//EN',
    'BEGIN:VEVENT',
    `UID:${o.uid}@life-log`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=Asia/Kolkata:${d}T100000`,
    `DTEND;TZID=Asia/Kolkata:${d}T101500`,
    ...(o.monthly ? ['RRULE:FREQ=MONTHLY'] : []),
    `SUMMARY:${esc(o.title)}`,
    ...(o.note ? [`DESCRIPTION:${esc(o.note)}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(o.title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
