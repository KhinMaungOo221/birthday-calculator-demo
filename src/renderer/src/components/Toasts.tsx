import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Info, X } from 'lucide-react'
import type { Toast } from '../hooks/useToasts'

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss(id: number): void }) {
  const reduce = useReducedMotion()
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduce}
            className={`toast toast--${t.tone}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 28 } }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
          >
            {t.tone === 'success' ? <Check size={16} aria-hidden /> : <Info size={16} aria-hidden />}
            <span className="toast__msg">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  t.action!.onAction()
                  onDismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="icon-btn icon-btn--sm" aria-label="Dismiss" onClick={() => onDismiss(t.id)}>
              <X size={14} aria-hidden />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
