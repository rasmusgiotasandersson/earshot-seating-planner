import { useReadOnly, useStore } from '../model/store'
import { Num } from '../panels/ui'
import { Page, StepNav } from './common'

export function StepEvent() {
  const doc = useStore((s) => s.doc)
  const title = useStore((s) => s.events.find((e) => e.id === s.currentId)?.title ?? '')
  const setTitle = useStore((s) => s.setTitle)
  const update = useStore((s) => s.update)
  const readOnly = useReadOnly()

  return (
    <Page>
      <fieldset disabled={readOnly} className="plain-fieldset">
        <h1>Let's plan your event</h1>
        <label className="field big-field">
          <span>What is it called?</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Anna & Jonas' wedding" />
        </label>
        <div className="field">
          <span>Is there a limit on how many people you can invite?</span>
          <label className="row checks"><input type="checkbox" checked={doc.cap !== null} onChange={(e) => update((d) => { d.cap = e.target.checked ? Math.max(d.guests.length, 50) : null })} /> Yes, at most
            <div className="narrow"><Num value={doc.cap ?? 50} min={1} max={2000} onChange={(v) => update((d) => { d.cap = v })} /></div> guests
          </label>
          <small>Optional. While you add guests you'll see how many places are left, or how many you're over by.</small>
        </div>
      </fieldset>
      <StepNav nextLabel="Add guests →" />
    </Page>
  )
}
