import { useCallback, useRef, useState } from 'react'

export type ToastTone = 'success' | 'info' | 'danger'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
  action?: { label: string; onAction: () => void }
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((all) => all.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (toast: Omit<Toast, 'id'>, duration = toast.action ? 5000 : 2600) => {
      const id = nextId.current++
      setToasts((all) => [...all.slice(-2), { ...toast, id }])
      timers.current.set(id, window.setTimeout(() => dismiss(id), duration))
      return id
    },
    [dismiss]
  )

  return { toasts, push, dismiss }
}
