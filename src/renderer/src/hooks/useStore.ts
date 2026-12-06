import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_SETTINGS, type Person, type Settings } from '@shared/types'

export interface StoreApi {
  ready: boolean
  people: Person[]
  settings: Settings
  error: string | null
  addPerson(input: { name: string; birthdate: string }): Person
  updatePerson(id: string, input: { name: string; birthdate: string }): void
  removePerson(id: string): { person: Person; index: number } | null
  restorePerson(person: Person, index: number): void
  updateSettings(patch: Partial<Settings>): void
}

export function useStore(): StoreApi {
  const [ready, setReady] = useState(false)
  const [people, setPeople] = useState<Person[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [error, setError] = useState<string | null>(null)
  const peopleRef = useRef<Person[]>([])
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS)

  useEffect(() => {
    window.api
      .load()
      .then((data) => {
        peopleRef.current = data.people
        settingsRef.current = data.settings
        setPeople(data.people)
        setSettings(data.settings)
      })
      .catch(() => setError("Couldn't read your saved birthdays."))
      .finally(() => setReady(true))
  }, [])

  const commitPeople = useCallback((next: Person[]) => {
    peopleRef.current = next
    setPeople(next)
    window.api.savePeople(next).catch(() => setError("Couldn't save to disk. Your last change may be lost."))
  }, [])

  const addPerson = useCallback<StoreApi['addPerson']>(
    ({ name, birthdate }) => {
      const person: Person = { id: crypto.randomUUID(), name: name.trim(), birthdate, createdAt: new Date().toISOString() }
      commitPeople([...peopleRef.current, person])
      return person
    },
    [commitPeople]
  )

  const updatePerson = useCallback<StoreApi['updatePerson']>(
    (id, { name, birthdate }) =>
      commitPeople(peopleRef.current.map((p) => (p.id === id ? { ...p, name: name.trim(), birthdate } : p))),
    [commitPeople]
  )

  const removePerson = useCallback<StoreApi['removePerson']>(
    (id) => {
      const index = peopleRef.current.findIndex((p) => p.id === id)
      if (index < 0) return null
      const person = peopleRef.current[index]
      commitPeople(peopleRef.current.filter((p) => p.id !== id))
      return { person, index }
    },
    [commitPeople]
  )

  const restorePerson = useCallback<StoreApi['restorePerson']>(
    (person, index) => {
      if (peopleRef.current.some((p) => p.id === person.id)) return
      const next = [...peopleRef.current]
      next.splice(Math.min(index, next.length), 0, person)
      commitPeople(next)
    },
    [commitPeople]
  )

  const updateSettings = useCallback<StoreApi['updateSettings']>((patch) => {
    const next = { ...settingsRef.current, ...patch }
    settingsRef.current = next
    setSettings(next)
    window.api.saveSettings(next).catch(() => {})
  }, [])

  return { ready, people, settings, error, addPerson, updatePerson, removePerson, restorePerson, updateSettings }
}
