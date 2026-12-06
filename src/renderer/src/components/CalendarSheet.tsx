import { useEffect, useRef, useState } from 'react'
import { CalendarCheck, Download, FolderOpen, Info, Send, Smartphone, X } from 'lucide-react'
import { ALARM_LABELS } from '@shared/ics'
import type { AlarmOption, Person } from '@shared/types'

export type CalendarTarget = { kind: 'one'; person: Person } | { kind: 'all'; people: Person[] }

interface Props {
  target: CalendarTarget
  defaultAlarm: AlarmOption
  onAlarmChange(alarm: AlarmOption): void
  onClose(): void
  onNotify(message: string, tone?: 'success' | 'info' | 'danger'): void
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthDay = (birthdate: string) => {
  const [, m, d] = birthdate.split('/').map(Number)
  return m === 2 && d === 29 ? 'February 29 (Feb 28 in non-leap years)' : `${MONTHS[m - 1]} ${d}`
}

export function CalendarSheet({ target, defaultAlarm, onAlarmChange, onClose, onNotify }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [alarm, setAlarm] = useState<AlarmOption>(defaultAlarm)
  const [busy, setBusy] = useState(false)
  const [filePath, setFilePath] = useState<string | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const people = target.kind === 'one' ? [target.person] : target.people
  const title = target.kind === 'one' ? `${target.person.name}'s birthday` : `All ${people.length} birthdays`

  const save = async () => {
    setBusy(true)
    try {
      const result = await window.api.exportIcs({
        people,
        alarm,
        suggestedName: target.kind === 'one' ? `${target.person.name} Birthday` : 'Birthdays'
      })
      if (result.status === 'saved' && result.filePath) {
        setFilePath(result.filePath)
        onNotify('Calendar file saved')
      } else if (result.status === 'error') onNotify(result.error ?? 'Export failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      const out = await action()
      if (typeof out === 'string' && out) onNotify(out, 'danger')
      else if (success) onNotify(success, 'info')
    } catch {
      onNotify('That didn’t work. Try Download again instead.', 'danger')
    }
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <div className="sheet__inner">
        <header className="sheet__header">
          <div className="sheet__icon" aria-hidden>
            <Smartphone size={20} />
          </div>
          <div>
            <h2 id="sheet-title">Add to iOS Calendar</h2>
            <p className="sheet__sub">{title}</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()}>
            <X size={18} aria-hidden />
          </button>
        </header>

        {!filePath ? (
          <>
            <div className="sheet__summary">
              <p>
                Creates a <strong>yearly, all-day</strong> event
                {target.kind === 'one' ? (
                  <>
                    {' '}on <strong>{monthDay(target.person.birthdate)}</strong>
                  </>
                ) : (
                  <> for each person</>
                )}
                . Works with Apple Calendar on iPhone, iPad, Mac and iCloud.
              </p>
            </div>

            <fieldset className="alarm-options">
              <legend>Reminder alert</legend>
              {(Object.keys(ALARM_LABELS) as AlarmOption[]).map((key) => (
                <label key={key} className={`radio${alarm === key ? ' is-checked' : ''}`}>
                  <input
                    type="radio"
                    name="alarm"
                    value={key}
                    checked={alarm === key}
                    onChange={() => {
                      setAlarm(key)
                      onAlarmChange(key)
                    }}
                  />
                  <span>{ALARM_LABELS[key]}</span>
                </label>
              ))}
            </fieldset>

            <div className="sheet__actions">
              <button type="button" className="btn btn--ghost" onClick={() => ref.current?.close()}>
                Cancel
              </button>
              <button type="button" className="btn btn--primary" onClick={save} disabled={busy} autoFocus>
                <Download size={16} aria-hidden />
                {busy ? 'Saving…' : 'Save .ics file'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="sheet__saved">
              <CalendarCheck size={16} aria-hidden /> Saved <span className="mono path" title={filePath}>{filePath.split('/').pop()}</span>
            </p>
            <h3 className="sheet__h3">Get it onto your iPhone or iPad</h3>
            <ol className="routes">
              <li className="route">
                <div>
                  <p className="route__title">1. AirDrop to iPhone</p>
                  <p className="route__desc">
                    Choose your iPhone in the share sheet. On the phone, tap the file, then <strong>Add All</strong>.
                  </p>
                </div>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => run(() => window.api.shareFile(filePath))}>
                  <Send size={15} aria-hidden /> Share…
                </button>
              </li>
              <li className="route">
                <div>
                  <p className="route__title">2. Open with Calendar</p>
                  <p className="route__desc">
                    Open the downloaded file and pick an <strong>iCloud</strong> calendar. It then syncs to your iPhone and iPad on its own.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => run(() => window.api.openInCalendar(filePath), 'Downloaded again')}
                >
                  <CalendarCheck size={15} aria-hidden /> Download again
                </button>
              </li>
              <li className="route">
                <div>
                  <p className="route__title">3. Messages or Mail</p>
                  <p className="route__desc">Attach the file to a message to yourself, then tap it on your iPhone to import.</p>
                </div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => run(() => window.api.showInFolder(filePath))}>
                  <FolderOpen size={15} aria-hidden /> Download again
                </button>
              </li>
            </ol>
            <p className="sheet__note">
              <Info size={14} aria-hidden />
              <span>
                Importing the same file again updates the existing events instead of adding duplicates. A one-tap
                <span className="mono"> webcal://</span> subscription link would need a server, so Birthday Counter leaves it out and keeps
                everything in this browser.
              </span>
            </p>
            <div className="sheet__actions">
              <button type="button" className="btn btn--ghost" onClick={() => ref.current?.close()}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
