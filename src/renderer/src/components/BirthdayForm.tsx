import { useId, useRef, useState, type FormEvent } from 'react'
import { Check, Plus } from 'lucide-react'
import { maskDateInput, validateBirthdate } from '@shared/date'

interface Props {
  mode: 'add' | 'edit'
  initial?: { name: string; birthdate: string }
  isDuplicate?: (name: string, birthdate: string) => boolean
  onSubmit(values: { name: string; birthdate: string }): void
  onCancel?(): void
}

export function BirthdayForm({ mode, initial, isDuplicate, onSubmit, onCancel }: Props) {
  const id = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [date, setDate] = useState(initial?.birthdate ?? '')
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({})
  const [touchedDate, setTouchedDate] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  const validate = () => {
    const next: typeof errors = {}
    if (!name.trim()) next.name = 'Who are we celebrating?'
    else if (name.trim().length > 120) next.name = 'Keep names under 120 characters.'
    const result = validateBirthdate(date)
    if (!result.ok) next.date = result.error
    if (!next.name && !next.date && isDuplicate?.(name.trim(), date)) next.name = `${name.trim()} is already on this date.`
    return next
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    setTouchedDate(true)
    if (next.name) return nameRef.current?.focus()
    if (next.date) return dateRef.current?.focus()
    onSubmit({ name: name.trim(), birthdate: date })
    if (mode === 'add') {
      setName('')
      setDate('')
      setTouchedDate(false)
      nameRef.current?.focus()
    }
  }

  const onDateBlur = () => {
    if (!date) return
    setTouchedDate(true)
    const result = validateBirthdate(date)
    setErrors((e) => ({ ...e, date: result.ok ? undefined : result.error }))
  }

  return (
    <form className={`bday-form bday-form--${mode}`} onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          ref={nameRef}
          id={`${id}-name`}
          className="input input--name"
          value={name}
          maxLength={120}
          autoComplete="off"
          placeholder="Ada Lovelace"
          autoFocus={mode === 'edit'}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${id}-name-err` : undefined}
          onChange={(e) => {
            setName(e.target.value)
            if (errors.name) setErrors((er) => ({ ...er, name: undefined }))
          }}
          onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        />
        {errors.name && (
          <p className="field-error" id={`${id}-name-err`} role="alert">
            {errors.name}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${id}-date`}>
          Birthdate <span className="label-hint">YYYY/MM/DD</span>
        </label>
        <input
          ref={dateRef}
          id={`${id}-date`}
          className="input input--date"
          value={date}
          inputMode="numeric"
          autoComplete="off"
          placeholder="1996/04/21"
          maxLength={10}
          aria-invalid={!!errors.date}
          aria-describedby={errors.date ? `${id}-date-err` : `${id}-date-help`}
          onChange={(e) => {
            const masked = maskDateInput(e.target.value)
            setDate(masked)
            if (touchedDate || masked.length === 10) {
              const result = validateBirthdate(masked)
              setErrors((er) => ({ ...er, date: masked.length === 10 && !result.ok ? result.error : undefined }))
            }
          }}
          onBlur={onDateBlur}
          onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        />
        {errors.date ? (
          <p className="field-error" id={`${id}-date-err`} role="alert">
            {errors.date}
          </p>
        ) : (
          mode === 'add' && (
            <p className="field-help" id={`${id}-date-help`}>
              Type digits; slashes fill in for you.
            </p>
          )
        )}
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary">
          {mode === 'add' ? <Plus size={16} aria-hidden /> : <Check size={16} aria-hidden />}
          {mode === 'add' ? 'Add birthday' : 'Save'}
        </button>
      </div>
    </form>
  )
}
