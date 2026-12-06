import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Cake, CalendarPlus } from 'lucide-react'
import { AgeGraph } from './components/AgeGraph/AgeGraph'
import { BirthdayForm } from './components/BirthdayForm'
import { CalendarSheet, type CalendarTarget } from './components/CalendarSheet'
import { PeopleList } from './components/PeopleList'
import { Toasts } from './components/Toasts'
import { useStore } from './hooks/useStore'
import { useToasts, type ToastTone } from './hooks/useToasts'
import { useToday } from './hooks/useToday'
import { countdownLabel, viewPeople } from './lib/people'

export function App() {
  const store = useStore()
  const today = useToday()
  const { toasts, push, dismiss } = useToasts()
  const [calendarTarget, setCalendarTarget] = useState<CalendarTarget | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [listHoverId, setListHoverId] = useState<string | null>(null)
  const highlightTimer = useRef<number>()

  const people = useMemo(() => viewPeople(store.people, today), [store.people, today])
  const upcoming = useMemo(
    () => [...people].sort((a, b) => a.next.daysUntil - b.next.daysUntil)[0],
    [people]
  )

  const notify = useCallback((message: string, tone: ToastTone = 'success') => push({ message, tone }), [push])

  const isDuplicate = useCallback(
    (name: string, birthdate: string, exceptId?: string) =>
      store.people.some(
        (p) => p.id !== exceptId && p.birthdate === birthdate && p.name.toLowerCase() === name.toLowerCase()
      ),
    [store.people]
  )

  const select = useCallback((id: string) => {
    setHighlightId(id)
    window.clearTimeout(highlightTimer.current)
    highlightTimer.current = window.setTimeout(() => setHighlightId(null), 1800)
  }, [])

  useEffect(() => () => window.clearTimeout(highlightTimer.current), [])

  const handleDelete = (id: string) => {
    const removed = store.removePerson(id)
    if (!removed) return
    push({
      message: `Removed ${removed.person.name}`,
      tone: 'info',
      action: { label: 'Undo', onAction: () => store.restorePerson(removed.person, removed.index) }
    })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden>
            <Cake size={18} />
          </span>
          <div>
            <h1 className="brand__name">Birthday Counter</h1>
            <p className="brand__tag">every birthday, counted</p>
          </div>
        </div>
        <div className="topbar__right">
          {upcoming && (
            <p className="next-up">
              <span className="next-up__label">Next up</span>
              <strong>{upcoming.name}</strong>
              <span className="mono">{countdownLabel(upcoming.next.daysUntil)}</span>
            </p>
          )}
          <button
            type="button"
            className="btn btn--ghost"
            disabled={people.length === 0}
            onClick={() => setCalendarTarget({ kind: 'all', people: store.people })}
          >
            <CalendarPlus size={16} aria-hidden /> Export all (.ics)
          </button>
        </div>
      </header>

      {store.error && (
        <p className="banner" role="alert">
          {store.error}
        </p>
      )}

      <main className="layout">
        <aside className="sidebar">
          <section className="card card--form" aria-labelledby="add-heading">
            <h2 id="add-heading" className="section-title">
              Add a birthday
            </h2>
            <BirthdayForm
              mode="add"
              isDuplicate={isDuplicate}
              onSubmit={(values) => {
                const person = store.addPerson(values)
                notify(`Saved ${person.name}`)
                select(person.id)
              }}
            />
          </section>

          {store.ready && (
            <PeopleList
              people={people}
              highlightId={highlightId}
              isDuplicate={isDuplicate}
              onUpdate={(id, values) => {
                store.updatePerson(id, values)
                notify('Changes saved')
              }}
              onDelete={handleDelete}
              onCalendar={(p) => setCalendarTarget({ kind: 'one', person: p })}
              onHover={setListHoverId}
            />
          )}
        </aside>

        <AgeGraph people={people} externalActiveId={listHoverId} onSelect={select} />
      </main>

      <Toasts toasts={toasts} onDismiss={dismiss} />

      {calendarTarget && (
        <CalendarSheet
          target={calendarTarget}
          defaultAlarm={store.settings.defaultAlarm}
          onAlarmChange={(defaultAlarm) => store.updateSettings({ defaultAlarm })}
          onClose={() => setCalendarTarget(null)}
          onNotify={notify}
        />
      )}
    </div>
  )
}
