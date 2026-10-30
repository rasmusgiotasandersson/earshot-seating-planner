import type { ReactNode } from 'react'
import { useStore, useStep } from '../model/store'
import type { Step } from '../model/types'

export const STEPS: { id: Step; label: string }[] = [
  { id: 'event', label: 'Event' },
  { id: 'guests', label: 'Guests' },
  { id: 'floor', label: 'Floor plan' },
  { id: 'rules', label: 'Seat rules' },
  { id: 'seating', label: 'Seating' },
]

export function StepNav({ next, nextLabel, onNext, disabled }: { next?: boolean; nextLabel?: string; onNext?: () => void; disabled?: boolean }) {
  const step = useStep()
  const setStep = useStore((s) => s.setStep)
  const i = STEPS.findIndex((s) => s.id === step)
  const prev = STEPS[i - 1]
  const nxt = STEPS[i + 1]
  return (
    <div className="stepnav">
      {prev ? <button className="btn" onClick={() => setStep(prev.id)}>← {prev.label}</button> : <span />}
      {next !== false && nxt && (
        <button className="btn primary" disabled={disabled} onClick={() => (onNext ? onNext() : setStep(nxt.id))}>{nextLabel ?? `${nxt.label} →`}</button>
      )}
    </div>
  )
}

/** "46 of 52 guests · room for 6 more" / "3 too many". */
export function CapStatus({ count, cap }: { count: number; cap: number | null }) {
  if (cap === null) return <span className="pill">{count} {count === 1 ? 'guest' : 'guests'}</span>
  const diff = cap - count
  if (diff < 0) return <span className="pill bad">{count} of {cap} guests · {-diff} too many</span>
  return <span className={'pill' + (diff === 0 ? ' warn' : '')}>{count} of {cap} guests · {diff === 0 ? 'full' : `room for ${diff} more`}</span>
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="page">{children}</div>
}
