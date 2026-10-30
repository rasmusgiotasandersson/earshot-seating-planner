import { PlanCanvas } from '../plan/PlanCanvas'
import { useReadOnly, useStep, useStore } from '../model/store'
import { StepEvent } from './StepEvent'
import { StepFloor } from './StepFloor'
import { StepGuests } from './StepGuests'
import { StepRules } from './StepRules'
import { StepSeating } from './StepSeating'
import { STEPS } from './common'

export function EventView() {
  const step = useStep()
  const readOnly = useReadOnly()
  const title = useStore((s) => s.events.find((e) => e.id === s.currentId)?.title ?? '')
  const { setTitle, setStep, goHome, undo, redo, copyEvent } = useStore.getState()
  const currentId = useStore((s) => s.currentId)!
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const stepIdx = STEPS.findIndex((s) => s.id === step)
  const sidebar = step === 'floor' || step === 'rules' || step === 'seating'

  return (
    <div className="app">
      <header className="top">
        <button className="back" onClick={goHome} title="All events">←</button>
        <input className="title" value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} placeholder="Name your event" />
        <nav>
          {STEPS.map((s, i) => (
            <button key={s.id} className={(step === s.id ? 'on ' : '') + (i < stepIdx ? 'done' : '')} onClick={() => setStep(s.id)}>
              <b>{i + 1}</b> {s.label}
            </button>
          ))}
        </nav>
        <div className="actions">
          {!readOnly && <button disabled={!canUndo} onClick={undo} title="Undo (⌘Z)">↶</button>}
          {!readOnly && <button disabled={!canRedo} onClick={redo} title="Redo (⇧⌘Z)">↷</button>}
        </div>
      </header>
      {readOnly && (
        <div className="banner">
          This is an example, so it can't be edited. You can still generate seating arrangements and look around.
          <button className="btn" onClick={() => copyEvent(currentId)}>Make a copy to edit</button>
        </div>
      )}
      {sidebar ? (
        <main>
          <aside>
            {step === 'floor' && <StepFloor />}
            {step === 'rules' && <StepRules />}
            {step === 'seating' && <StepSeating />}
          </aside>
          <PlanCanvas />
        </main>
      ) : (
        <div className="fullpage">
          {step === 'event' && <StepEvent />}
          {step === 'guests' && <StepGuests />}
        </div>
      )}
    </div>
  )
}
