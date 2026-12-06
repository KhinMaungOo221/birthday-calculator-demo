import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { PersonCard } from './PersonCard'
import type { PersonView } from '../lib/people'

type SortKey = 'upcoming' | 'name' | 'age'

interface Props {
  people: PersonView[]
  highlightId: string | null
  isDuplicate(name: string, birthdate: string, exceptId?: string): boolean
  onUpdate(id: string, values: { name: string; birthdate: string }): void
  onDelete(id: string): void
  onCalendar(person: PersonView): void
  onHover(id: string | null): void
}

const sorters: Record<SortKey, (a: PersonView, b: PersonView) => number> = {
  upcoming: (a, b) => a.next.daysUntil - b.next.daysUntil || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
  age: (a, b) => b.exactAge - a.exactAge
}

export function PeopleList({ people, highlightId, isDuplicate, onUpdate, onDelete, onCalendar, onHover }: Props) {
  const [sort, setSort] = useState<SortKey>('upcoming')
  const [editingId, setEditingId] = useState<string | null>(null)
  const refs = useRef(new Map<string, HTMLLIElement>())
  const sorted = useMemo(() => [...people].sort(sorters[sort]), [people, sort])

  useEffect(() => {
    if (highlightId) refs.current.get(highlightId)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [highlightId])

  return (
    <section className="list-section" aria-labelledby="list-heading">
      <div className="list-header">
        <h2 id="list-heading" className="section-title">
          Your people <span className="mono count">{people.length}</span>
        </h2>
        <label className="sort">
          <span className="sr-only">Sort by</span>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="upcoming">Upcoming</option>
            <option value="name">Name</option>
            <option value="age">Age</option>
          </select>
        </label>
      </div>

      {people.length === 0 ? (
        <p className="empty-note">No birthdays yet. Add someone above and they'll appear on the graph.</p>
      ) : (
        <ul className="people">
          <AnimatePresence initial={false}>
            {sorted.map((p) => (
              <PersonCard
                key={p.id}
                ref={(el) => {
                  if (el) refs.current.set(p.id, el)
                  else refs.current.delete(p.id)
                }}
                person={p}
                highlighted={highlightId === p.id}
                editing={editingId === p.id}
                isDuplicate={isDuplicate}
                onEdit={() => setEditingId(p.id)}
                onCancelEdit={() => setEditingId(null)}
                onSave={(values) => {
                  onUpdate(p.id, values)
                  setEditingId(null)
                }}
                onDelete={() => onDelete(p.id)}
                onCalendar={() => onCalendar(p)}
                onHover={(h) => onHover(h ? p.id : null)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  )
}
