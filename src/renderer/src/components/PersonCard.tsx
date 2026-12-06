import { forwardRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Cake, CalendarPlus, ChevronDown, Pencil, Trash2 } from 'lucide-react'
import { formatYMD } from '@shared/date'
import { BirthdayForm } from './BirthdayForm'
import { countdownLabel, plural, type PersonView } from '../lib/people'

interface Props {
  person: PersonView
  highlighted: boolean
  editing: boolean
  isDuplicate(name: string, birthdate: string, exceptId?: string): boolean
  onEdit(): void
  onCancelEdit(): void
  onSave(values: { name: string; birthdate: string }): void
  onDelete(): void
  onCalendar(): void
  onHover(hovering: boolean): void
}

export const PersonCard = forwardRef<HTMLLIElement, Props>(function PersonCard(
  { person, highlighted, editing, isDuplicate, onEdit, onCancelEdit, onSave, onDelete, onCalendar, onHover },
  ref
) {
  const reduce = useReducedMotion()
  const [confirming, setConfirming] = useState(false)
  const [open, setOpen] = useState(false)
  const { age, next } = person
  const soon = next.daysUntil <= 14
  const isToday = next.daysUntil === 0
  const detailsId = `details-${person.id}`

  return (
    <motion.li
      ref={ref}
      id={`person-${person.id}`}
      layout={!reduce}
      className={`card person${highlighted ? ' is-highlighted' : ''}${isToday ? ' is-today' : ''}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 26 } }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: 0.16 } }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      {editing ? (
        <BirthdayForm
          mode="edit"
          initial={{ name: person.name, birthdate: person.birthdate }}
          isDuplicate={(n, d) => isDuplicate(n, d, person.id)}
          onSubmit={onSave}
          onCancel={onCancelEdit}
        />
      ) : (
        <>
          <div className="person__main">
            <div className="person__age" aria-label={`${age.years} years old`}>
              <span className="mono person__age-num">{age.years}</span>
              <span className="person__age-unit">yrs</span>
            </div>
            <div className="person__id">
              <h3 className="person__name">{person.name}</h3>
              <p className="mono person__date">{person.birthdate}</p>
            </div>
            <span className={`chip${soon ? ' chip--soon' : ''}`}>
              {isToday && <Cake size={13} aria-hidden />}
              <span className="mono">{isToday ? 'today!' : countdownLabel(next.daysUntil)}</span>
            </span>
          </div>

          <div className="person__toolbar">
            <button
              type="button"
              className="disclosure"
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => setOpen((o) => !o)}
            >
              <ChevronDown size={14} aria-hidden className="disclosure__icon" />
              Details
            </button>
            {confirming ? (
              <div className="confirm" role="group" aria-label={`Delete ${person.name}?`}>
                <span>Delete?</span>
                <button type="button" className="btn btn--danger btn--xs" onClick={onDelete} autoFocus>
                  Delete
                </button>
                <button type="button" className="btn btn--ghost btn--xs" onClick={() => setConfirming(false)}>
                  Keep
                </button>
              </div>
            ) : (
              <div className="person__actions">
                <button type="button" className="icon-btn" aria-label={`Add ${person.name} to iOS Calendar`} title="Add to iOS Calendar" onClick={onCalendar}>
                  <CalendarPlus size={17} aria-hidden />
                </button>
                <button type="button" className="icon-btn" aria-label={`Edit ${person.name}`} title="Edit" onClick={onEdit}>
                  <Pencil size={16} aria-hidden />
                </button>
                <button type="button" className="icon-btn icon-btn--danger" aria-label={`Delete ${person.name}`} title="Delete" onClick={() => setConfirming(true)}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            )}
          </div>

          <dl id={detailsId} className={`person__details${open ? ' is-open' : ''}`}>
            <div>
              <dt>Exact age</dt>
              <dd className="mono">
                {age.years}y {age.months}m {age.days}d
              </dd>
            </div>
            <div>
              <dt>Days on Earth</dt>
              <dd className="mono">{age.totalDays.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Next birthday</dt>
              <dd className="mono">
                {formatYMD(next.date)} · turning {next.turning}
              </dd>
            </div>
            <div>
              <dt>Countdown</dt>
              <dd className="mono">{isToday ? 'Happy birthday!' : plural(next.daysUntil, 'day')}</dd>
            </div>
          </dl>
        </>
      )}
    </motion.li>
  )
})
